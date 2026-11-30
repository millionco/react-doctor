import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { collectCrossFileDependencyProbes } from "../../cross-file-dependencies.js";
import { resetManifestCaches } from "../../utils/read-nearest-package-manifest.js";
import { resetTsconfigAliasCaches } from "../../utils/resolve-tsconfig-alias.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const schedulerImport = 'import { setInterval } from "node:timers";';
const effectImport = 'import { useEffect } from "react";';
const makeSource = (
  setup: string,
  imports = schedulerImport,
  reactImport = effectImport,
  effect = "useEffect",
): string => `${imports}
${reactImport}
export const Clock = ({ refresh }) => {
  ${effect}(() => { ${setup} }, [refresh]);
  return null;
};`;

describe("effect-needs-cleanup — native Node Timeout disposal", () => {
  let directory: string;
  let filename: string;
  let manifestPath: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "react-doctor-timer-disposal-"));
    filename = join(directory, "Clock.mjs");
    manifestPath = join(directory, "package.json");
    resetManifestCaches();
    resetTsconfigAliasCaches();
  });

  afterEach(() => {
    resetManifestCaches();
    rmSync(directory, { force: true, recursive: true });
  });

  const check = (
    source: string,
    nodeRange: string | undefined,
    reportCount: number,
    manifestFields: Readonly<Record<string, unknown>> = {},
  ): void => {
    writeFileSync(
      manifestPath,
      JSON.stringify({ ...manifestFields, engines: { node: nodeRange } }),
    );
    resetManifestCaches();
    const result = runRule(effectNeedsCleanup, source, { filename });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(reportCount);
  };

  const intervalAndDisposal = `
    const timer = setInterval(() => refresh(), 1000);
    return () => timer[Symbol.dispose]();
  `;

  it.each(["20.5.0", "^20.5.0 || >=22", ">=18.18 <19 || >=20.5", "^18.18", ">=24.2"])(
    "accepts the owned synchronous disposer with Node %s",
    (range) => {
      check(makeSource(intervalAndDisposal), range, 0);
    },
  );

  it.each([undefined, ">=18.18", ">=20.4", "^20.5 || ^18.17", ">=22.0.0-rc.1", "<22", "*"])(
    "keeps the warning when Node %s may lack disposal support",
    (range) => {
      check(makeSource(intervalAndDisposal), range, 1);
    },
  );

  it("accepts the matching timeout cleanup from a named React alias", () => {
    check(
      makeSource(
        "const timer = setTimeout(() => refresh(), 1000); return () => { timer[Symbol.dispose](); };",
        'import { setTimeout } from "node:timers";',
        'import { useEffect as useClockEffect } from "react";',
        "useClockEffect",
      ),
      ">=22",
      0,
    );
  });

  it.each([
    ["cleanup absent", "const timer = setInterval(() => refresh(), 1000);"],
    [
      "cleanup is conditional",
      "const timer = setInterval(() => refresh(), 1000); if (refresh.enabled) return; return () => timer[Symbol.dispose]();",
    ],
    [
      "optional disposer",
      "const timer = setInterval(() => refresh(), 1000); return () => timer[Symbol.dispose]?.();",
    ],
    [
      "handle escapes",
      "const timer = setInterval(() => refresh(), 1000); remember(timer); return () => timer[Symbol.dispose]();",
    ],
    [
      "wrong handle",
      "const timer = setInterval(() => refresh(), 1000); return () => previous[Symbol.dispose]();",
    ],
  ])("keeps the warning when %s", (_, setup) => {
    check(makeSource(setup), ">=22", 1);
  });

  it("keeps the warning for a browser handle with a supporting Node manifest", () => {
    check(
      makeSource(intervalAndDisposal.replace("setInterval", "window.setInterval"), ""),
      ">=22",
      1,
    );
  });

  it("keeps the warning when a React namespace owns the call", () => {
    check(
      makeSource(
        intervalAndDisposal,
        schedulerImport,
        'import React from "react";',
        "React.useEffect",
      ),
      ">=22",
      1,
    );
  });

  it("keeps the warning when React setup is also called directly", () => {
    check(
      `${schedulerImport}
       ${effectImport}
       export const Clock = ({ refresh }) => {
         const setup = () => { ${intervalAndDisposal} };
         setup();
         useEffect(setup, [refresh]);
         return null;
       };`,
      ">=22",
      1,
    );
  });

  it("keeps the warning when a React namespace can bypass cleanup", () => {
    check(
      makeSource(
        intervalAndDisposal,
        schedulerImport,
        'import React from "react"; React.useEffect = (setup) => { setup(); };',
        "React.useEffect",
      ),
      ">=22",
      1,
    );
  });

  it.each([
    { browser: { "node:timers": "./browser-timers.mjs" } },
    { dependencies: { react: "npm:preact@10" } },
    { name: "react", exports: "./local-effect.mjs" },
    { scripts: { build: "rollup --config config/runtime.mjs" } },
  ])("keeps the warning for a configured module replacement (%j)", (manifestFields) => {
    check(makeSource(intervalAndDisposal), ">=22", 1, manifestFields);
  });

  it("tracks a BOM-prefixed ancestor manifest that remaps the Node timer provider", () => {
    const ancestorManifest = manifestPath;
    writeFileSync(ancestorManifest, '\uFEFF{"browser":{"node:timers":"./browser-timers.mjs"}}');
    const sourceDirectory = join(directory, "src");
    mkdirSync(sourceDirectory);
    filename = join(sourceDirectory, "Clock.mjs");
    manifestPath = join(sourceDirectory, "package.json");
    const source = makeSource(intervalAndDisposal);
    check(source, ">=22", 1);
    expect(
      collectCrossFileDependencyProbes({
        absoluteFilePath: filename,
        sourceText: source,
        ruleIds: ["effect-needs-cleanup"],
      })?.contentPaths,
    ).toContain(ancestorManifest);
  });

  it("keeps the warning for a configured timer path alias and tracks the config", () => {
    const sourceDirectory = join(directory, "src");
    mkdirSync(sourceDirectory);
    filename = join(sourceDirectory, "Clock.mjs");
    const configPath = join(sourceDirectory, "tsconfig.json");
    writeFileSync(
      configPath,
      JSON.stringify({ compilerOptions: { paths: { "node:timers": ["./local-timers.mjs"] } } }),
    );
    const source = makeSource(intervalAndDisposal);
    check(source, ">=22", 1);
    expect(
      collectCrossFileDependencyProbes({
        absoluteFilePath: filename,
        sourceText: source,
        ruleIds: ["effect-needs-cleanup"],
      })?.contentPaths,
    ).toContain(configPath);
  });

  it("keeps the warning when a Rollup config selects the timer provider", () => {
    writeFileSync(join(directory, "rollup.config.mjs"), "export default {};");
    check(makeSource(intervalAndDisposal), ">=22", 1);
  });

  it("keeps the warning when a TypeScript module import can run initialization", () => {
    filename = join(directory, "Clock.ts");
    check(
      makeSource(
        intervalAndDisposal,
        schedulerImport + '\nimport setup = require("./setup"); setup();',
      ),
      ">=22",
      1,
    );
  });

  it("records the engine manifest and revisits the warning after a manifest-only change", () => {
    const source = makeSource(intervalAndDisposal);
    check(source, ">=22", 0);
    const collect = () =>
      collectCrossFileDependencyProbes({
        absoluteFilePath: filename,
        sourceText: source,
        ruleIds: ["effect-needs-cleanup"],
      });
    expect(collect()?.contentPaths).toContain(manifestPath);
    check(source, ">=22 || ^18.17", 1);
    expect(collect()?.contentPaths).toContain(manifestPath);
  });
});
