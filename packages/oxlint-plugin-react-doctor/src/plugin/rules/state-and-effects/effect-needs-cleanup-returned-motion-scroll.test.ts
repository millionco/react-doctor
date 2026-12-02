import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `
  import * as React from "react";
  import { useScroll as trackScroll } from "framer-motion";

  export function Tracker() {
    const { scrollY } = trackScroll();
    React.useEffect(() => scrollY.on("change", () => report(scrollY.get())), [scrollY]);
    return null;
  }

  declare function report(value: unknown): void;
`;

describe("effect-needs-cleanup returned Motion scroll disposers", () => {
  let project: string;
  const writeManifest = (motion = "^11.11.1", name = "animation-fixture") => {
    fs.writeFileSync(
      path.join(project, "package.json"),
      JSON.stringify({
        name,
        dependencies: { react: "18.3.1", "framer-motion": motion, motion: "12.4.0" },
      }),
    );
    resetFilesystemCaches();
  };
  beforeEach(() => {
    project = fs.mkdtempSync(path.join(os.tmpdir(), "rd-motion-disposals-"));
    fs.mkdirSync(path.join(project, ".git"));
    fs.mkdirSync(path.join(project, "src"));
    writeManifest();
  });
  afterEach(() => {
    fs.rmSync(project, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (source: string, mode: "curated" | "upstream" = "curated") => {
    const result = runRule(effectNeedsCleanup, source, {
      filename: path.join(project, "src", "Tracker.tsx"),
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics.map(({ message }) => message);
  };

  it.each(["curated", "upstream"] as const)("accepts exact stock cleanup in %s mode", (mode) => {
    expect(lint(fixture, mode)).toEqual([]);
    expect(
      lint(
        fixture
          .replace(
            'import * as React from "react";',
            'import { useEffect as effect } from "react";',
          )
          .replace("React.useEffect", "effect")
          .replace("framer-motion", "motion/react"),
        mode,
      ),
    ).toEqual([]);
    expect(
      lint(
        fixture.replace(
          '() => scrollY.on("change", () => report(scrollY.get()))',
          '() => { return scrollY.on("change", () => report(scrollY.get())); }',
        ),
        mode,
      ),
    ).toEqual([]);
  });

  it.each([
    [
      "a discarded disposer",
      fixture.replace(
        '() => scrollY.on("change", () => report(scrollY.get()))',
        '() => { scrollY.on("change", () => report(scrollY.get())); }',
      ),
    ],
    [
      "a different release",
      fixture.replace(
        '() => scrollY.on("change", () => report(scrollY.get()))',
        '() => { scrollY.on("change", () => report(scrollY.get())); return () => report(0); }',
      ),
    ],
    ["an escaped value", fixture.replace("React.useEffect", "report(scrollY); React.useEffect")],
    ["a side-effect provider import", 'import "./provider-setup";' + fixture],
    [
      "a replaced subscription method",
      fixture.replace("React.useEffect", "scrollY.on = replacement; React.useEffect") +
        "declare const replacement: any;",
    ],
    [
      "a mutable React default receiver alongside the namespace",
      fixture.replace(
        'import * as React from "react";',
        'import * as React from "react"; import RuntimeReact from "react";',
      ) + "RuntimeReact.useEffect = replacement; declare const replacement: any;",
    ],
    [
      "an unrelated hook provider",
      fixture.replace('from "framer-motion"', 'from "./different-scroll-provider"'),
    ],
  ])("keeps one warning for %s", (_reason, source) => {
    expect(lint(source)).toHaveLength(1);
  });

  it.each(["framer-motion", "react"])("keeps the warning with a nested %s remap", (specifier) => {
    const config = path.join(project, "src", "tsconfig.json");
    expect(lint(fixture)).toEqual([]);
    fs.writeFileSync(
      config,
      JSON.stringify({ compilerOptions: { paths: { [specifier]: ["./local"] } } }),
    );
    expect(lint(fixture)).toHaveLength(1);
    fs.unlinkSync(config);
    expect(lint(fixture)).toEqual([]);
  });

  it.each([
    "next.config.mjs",
    "vite.config.mts",
    "vitest.config.ts",
    ".babelrc",
    "gatsby-node.ts",
    "metro.config.js",
    ".pnpmfile.cjs",
  ])("keeps the warning with a provider config in %s", (filename) => {
    fs.writeFileSync(path.join(project, filename), "export default {};");
    expect(lint(fixture)).toHaveLength(1);
  });

  it.each(["npm:custom-scroll@11.11.1", "workspace:*", "^7.1.0"])(
    "keeps the warning for the declared provider version %s",
    (version) => {
      writeManifest(version);
      expect(lint(fixture)).toHaveLength(1);
    },
  );

  it("keeps the warning with a nested invalid tsconfig", () => {
    fs.writeFileSync(path.join(project, "src", "tsconfig.json"), "{");
    expect(lint(fixture)).toHaveLength(1);
  });

  it("keeps the warning when a package patch script can change the provider", () => {
    const manifest = path.join(project, "package.json");
    const metadata = JSON.parse(fs.readFileSync(manifest, "utf8"));
    fs.writeFileSync(
      manifest,
      JSON.stringify({ ...metadata, scripts: { postinstall: "patch-package" } }),
    );
    expect(lint(fixture)).toHaveLength(1);
  });

  it("keeps the warning with a directory at a nested config path", () => {
    const config = path.join(project, "src", "tsconfig.json");
    expect(lint(fixture)).toEqual([]);
    fs.mkdirSync(config);
    expect(lint(fixture)).toHaveLength(1);
    fs.rmdirSync(config);
    expect(lint(fixture)).toEqual([]);
  });

  it("keeps the warning with a workspace package patch", () => {
    fs.writeFileSync(
      path.join(project, "pnpm-workspace.yaml"),
      "patchedDependencies:\n  framer-motion: motion.diff\n",
    );
    expect(lint(fixture)).toHaveLength(1);
  });
});
