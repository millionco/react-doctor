import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `
  import { useEffect } from "react";
  export function useDeferredReport(report: (kind: string) => void) {
    useEffect(() => {
      let handle: ReturnType<typeof setTimeout>;
      const handleFocus = () => {
        clearTimeout(handle);
        handle = setTimeout(() => report("focus"), 25);
      };
      const handleBlur = () => {
        clearTimeout(handle);
        handle = setTimeout(() => report("blur"), 25);
      };
      window.addEventListener("focus", handleFocus);
      window.addEventListener("blur", handleBlur);
      return () => {
        clearTimeout(handle);
        window.removeEventListener("focus", handleFocus);
        window.removeEventListener("blur", handleBlur);
      };
    }, [report]);
  }
`;

describe("effect-needs-cleanup effect-owned shared window timeout", () => {
  let project: string;

  beforeEach(() => {
    project = fs.mkdtempSync(path.join(os.tmpdir(), "rd-shared-window-timeout-"));
    fs.mkdirSync(path.join(project, ".git"));
    fs.mkdirSync(path.join(project, "src"));
    fs.writeFileSync(
      path.join(project, "package.json"),
      '{"name":"fixture","dependencies":{"react":"19.2.7"}}',
    );
    resetFilesystemCaches();
  });

  afterEach(() => {
    fs.rmSync(project, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (
    source: string,
    mode: "curated" | "upstream" = "curated",
    filename = path.join(project, "src", "Tracker.tsx"),
  ) => {
    const result = runRule(effectNeedsCleanup, source, {
      filename,
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics.map(({ message }) => message);
  };

  it.each(["curated", "upstream"] as const)("recognizes the shared timer in %s mode", (mode) => {
    expect(lint(fixture, mode)).toEqual([]);
  });

  it.each([
    [
      "a listener that can do work before clearing",
      fixture.replace(
        "const handleFocus = () => {",
        'const handleFocus = () => { report("setup");',
      ),
    ],
    [
      "a custom delay expression",
      fixture.replace('report("focus"), 25', 'report("focus"), Number(input)') +
        "declare const input: object;",
    ],
    [
      "an additional registration argument",
      fixture.replace(
        'window.addEventListener("focus", handleFocus);',
        'window.addEventListener("focus", handleFocus, { get capture() { report("options"); return false; } });',
      ),
    ],
    ["an omitted removal", fixture.replace('window.removeEventListener("blur", handleBlur);', "")],
    [
      "an escaped handler",
      fixture.replace(
        'window.addEventListener("focus", handleFocus);',
        'reportHandler(handleFocus); window.addEventListener("focus", handleFocus);',
      ) + "declare function reportHandler(handler: () => void): void;",
    ],
    ["an opaque import", 'import "./polyfills";' + fixture],
    ["a replaced clearer", "window.clearTimeout = () => {};" + fixture],
    [
      "a replaced listener prototype",
      "EventTarget.prototype.removeEventListener = () => {};" + fixture,
    ],
  ])("keeps a timer warning for %s", (_reason, source) => {
    expect(lint(source).some((message) => message.includes("creates a timer"))).toBe(true);
  });

  it.each(["curated", "upstream"] as const)(
    "keeps the warning for a relative filename in %s mode",
    (mode) => {
      expect(
        lint(fixture, mode, "src/Tracker.tsx").some((message) =>
          message.includes("creates a timer"),
        ),
      ).toBe(true);
    },
  );

  it("keeps a timer warning for a project with a React path override", () => {
    const config = path.join(project, "src", "tsconfig.json");
    expect(lint(fixture)).toEqual([]);
    fs.writeFileSync(
      config,
      JSON.stringify({ compilerOptions: { paths: { react: ["./react-provider"] } } }),
    );
    expect(lint(fixture).some((message) => message.includes("creates a timer"))).toBe(true);
    fs.unlinkSync(config);
    expect(lint(fixture)).toEqual([]);
  });
});
