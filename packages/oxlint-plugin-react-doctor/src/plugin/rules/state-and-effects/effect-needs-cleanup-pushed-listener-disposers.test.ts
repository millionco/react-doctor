import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { collectCrossFileDependencyProbes } from "../../cross-file-dependencies.js";
import { UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME } from "../../utils/has-configured-react-import-override.js";
import { captureReactStateProviderSnapshot } from "../../utils/react-state-provider-snapshot.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `import { useEffect } from "react";
export function Panel() {
  useEffect(() => {
    const events = ["resize", "orientationchange"];
    const listener = () => {};
    const disposers = [];
    const attach = (event) => {
      window.addEventListener(event, listener);
      return () => window.removeEventListener(event, listener);
    };
    for (const event of events) {
      disposers.push(attach(event));
    }
    return () => disposers.forEach((dispose) => dispose());
  }, []);
  return null;
}`;

describe.each(["curated", "upstream"] as const)(
  "private loop listener disposers in %s mode",
  (portedRuleMode) => {
    const analyze = (source: string, filename = "/authored/Panel.tsx") => {
      const result = runRule(effectNeedsCleanup, source, {
        filename,
        settings: { "react-doctor": { portedRuleMode } },
      });
      expect(result.parseErrors).toEqual([]);
      return result.diagnostics;
    };

    it.each([
      fixture,
      fixture
        .replace("event of events", 'event of ["resize", "resize"]')
        .replace('    const events = ["resize", "orientationchange"];\n', ""),
    ])("accepts a closed loop that stores every matching disposer", (source) => {
      expect(analyze(source)).toEqual([]);
    });

    it.each([
      [
        "missing cleanup",
        fixture.replace("return () => disposers.forEach((dispose) => dispose());", "return;"),
      ],
      [
        "changed capture",
        fixture.replace(
          "removeEventListener(event, listener)",
          "removeEventListener(event, listener, true)",
        ),
      ],
      [
        "discarded disposer",
        fixture.replace(
          "    return () => disposers",
          "    disposers.pop();\n    return () => disposers",
        ),
      ],
      [
        "escaped storage",
        fixture.replace(
          "    return () => disposers",
          "    expose(disposers);\n    return () => disposers",
        ),
      ],
      [
        "extra allocator reference",
        fixture.replace("    for (const event", "    expose(attach);\n    for (const event"),
      ],
      [
        "call in setup prefix",
        fixture.replace(
          "    for (const event",
          "    const extra = updateRuntime();\n    for (const event",
        ),
      ],
      ["replaced array push", "Array.prototype.push = () => 0;\n" + fixture],
      [
        "conditional replay",
        fixture.replace(
          "return () => disposers.forEach((dispose) => dispose());",
          "return () => { if (active) disposers.forEach((dispose) => dispose()); };",
        ),
      ],
      ["different allocation input", fixture.replace("attach(event)", 'attach("elsewhere")')],
    ])("keeps the warning for %s", (_name, source) => {
      expect(analyze(source)).toHaveLength(1);
    });

    it("tracks the React provider and retains the warning after a selected provider veto", () => {
      const directory = mkdtempSync(join(tmpdir(), "rd-pushed-native-disposers-"));
      try {
        const relative = "Panel.tsx";
        const filename = join(directory, relative);
        const marker = join(directory, UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME);
        writeFileSync(filename, fixture);
        expect(captureReactStateProviderSnapshot(directory, [relative])).toEqual([
          { filename, stock: true },
        ]);
        expect(analyze(fixture, filename)).toEqual([]);
        const trace = collectCrossFileDependencyProbes({
          absoluteFilePath: filename,
          sourceText: fixture,
          ruleIds: ["effect-needs-cleanup"],
        });
        expect(trace?.existencePaths.has(marker)).toBe(true);

        writeFileSync(marker, "");
        expect(captureReactStateProviderSnapshot(directory, [relative])).toEqual([
          { filename, stock: false },
        ]);
        expect(analyze(fixture, filename)).toHaveLength(1);
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    });
  },
);
