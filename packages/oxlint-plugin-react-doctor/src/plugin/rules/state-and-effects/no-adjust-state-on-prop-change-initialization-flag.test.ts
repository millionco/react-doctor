import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noAdjustStateOnPropChange } from "./no-adjust-state-on-prop-change.js";

const fixture = `
import { useEffect, useState } from "react";

export function usePreset({ preset }: { preset?: string }) {
  const [ready, setReady] = useState(false);
  const [label, setLabel] = useState("");
  const [pending, setPending] = useState(true);

  useEffect(() => {
    if (preset && !ready) {
      setReady(true);
      setLabel(preset);
    }
  }, [preset]);

  const select = (next: string) => {
    !ready && setReady(true);
    setLabel(next);
  };
  return { label, select, pending, setPending };
}
`;

const analyze = (code: string, mode: "curated" | "upstream") => {
  const result = runRule(noAdjustStateOnPropChange, code, {
    filename: "/project/use-preset.ts",
    includeLocations: true,
    settings: { "react-doctor": { portedRuleMode: mode } },
  });
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

describe.each(["curated", "upstream"] as const)(
  "private initialization flags in %s mode",
  (mode) => {
    it("recognizes the private flag", () => {
      expect(analyze(fixture, mode)).toEqual([]);
    });

    it("recognizes a deferred handler returned by the hook", () => {
      const code = fixture
        .replace('from "react";', 'from "react";\nimport debounce from "lodash/debounce";')
        .replace(
          "const select = (next: string) => {",
          "const select = debounce((next: string) => {",
        )
        .replace("  };\n  return", "  }, 100);\n  return");
      expect(analyze(code, mode)).toEqual([]);
      expect(analyze(code.replace("lodash/debounce", "custom-debounce"), mode)).toHaveLength(1);
    });

    it("keeps a sibling prop-driven reset", () => {
      const code = fixture.replace("setLabel(preset);", "setPending(false);");
      const diagnostics = analyze(code, mode);
      expect(diagnostics).toHaveLength(1);
      const resetLine = code.split("\n").findIndex((line) => line.includes("setPending(false)"));
      expect(diagnostics[0].line).toBe(resetLine + 1);
    });

    it("preserves the stock result for dynamic lexical access", () => {
      const code = fixture.replace(
        "    setLabel(next);",
        '    eval("setReady(false)");\n    setLabel(next);',
      );
      expect(analyze(code, mode)).toEqual([]);
    });

    it.each([
      ["an exposed flag", fixture.replace("return { label", "return { ready, label")],
      ["an exposed setter", fixture.replace("return { label", "return { setReady, label")],
      [
        "a render guard",
        fixture.replace(
          "  return { label",
          '  if (!ready) return { label: "Loading" };\n  return { label',
        ),
      ],
      [
        "a returned guard value",
        fixture.replace("    !ready && setReady(true);", "    return !ready && setReady(true);"),
      ],
      ["a disjunctive guard", fixture.replace("preset && !ready", "preset || !ready")],
      [
        "a second writer that resets the flag",
        fixture.replace("    setLabel(next);", "    setReady(false);\n    setLabel(next);"),
      ],
      [
        "a second writer called in render",
        fixture.replace("  return { label", "  select('now');\n  return { label"),
      ],
      [
        "an immediately invoked writer",
        fixture
          .replace("    !ready && setReady(true);\n", "")
          .replace(
            "  return { label",
            "  (() => { !ready && setReady(true); })();\n  return { label",
          ),
      ],
      [
        "a writer in another effect",
        fixture
          .replace("    !ready && setReady(true);\n", "")
          .replace(
            "  return { label",
            "  useEffect(() => { !ready && setReady(true); }, [preset]);\n  return { label",
          ),
      ],
      [
        "an unguarded second writer",
        fixture.replace("!ready && setReady(true);", "setReady(true);"),
      ],
      [
        "an effect without another guarded writer",
        fixture.replace("    !ready && setReady(true);\n", ""),
      ],
      [
        "a provider replacement",
        fixture.replace(
          'import { useEffect, useState } from "react";',
          'import React, { useEffect, useState } from "react"; React.useState = alternate;',
        ),
      ],
    ])("keeps the warning for %s", (_name, code) => {
      const markerLine = code.split("\n").findIndex((line) => line.trim() === "setReady(true);");
      expect(analyze(code, mode)).toContainEqual(expect.objectContaining({ line: markerLine + 1 }));
    });
  },
);
