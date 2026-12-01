import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const source = (
  result: string,
  dependencies = "[enabled, selected, fallback]",
  callback = "()",
) => `import { useMemo as memo, useRef } from "react";

export function useChoices(enabled: boolean, selected: string, fallback: string, prefix: unknown[]) {
  const service = useRef(0);
  const choices = enabled ? [selected] : [fallback, "another"];
  return memo(${callback} => ${result}, ${dependencies});
}`;

describe.each(["curated", "upstream"] as const)(
  "private conditional array reads in %s mode",
  (mode) => {
    const diagnose = (code: string) =>
      runRule(exhaustiveDeps, code, {
        filename: "/authored-app/use-choices.tsx",
        settings: { "react-doctor": { portedRuleMode: mode } },
      });

    it.each([
      ["length", source("choices.length", "[enabled]")],
      ["in-bounds index", source("choices[0]")],
      ["packed own reads with a primitive", source('[choices.length, choices[0], "item"]')],
    ])("accepts complete inputs for %s", (_name, code) => {
      const result = diagnose(code);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it.each([
      ["missing selector", source("choices[0]", "[selected, fallback]")],
      ["missing element value", source("choices[0]", "[enabled, selected]")],
      ["out-of-bounds index", source("choices[1]")],
      ["carrier identity", source("choices")],
      ["next property read", source("choices[0].length")],
      ["packed companion with mutable value", source("[choices[0], service.current]")],
      ["callback default", source("choices[0]", undefined, "(ignored = service.current)")],
      ["spread dependency", source("choices[0]", "[...prefix, enabled, selected, fallback]")],
      ["elided dependency", source("choices[0]", "[, enabled, selected, fallback]")],
      [
        "unrelated local binding",
        source("choices[0]")
          .replace("  return memo", "  const other = selected;\n  return memo")
          .replace("[enabled, selected, fallback]", "[enabled, other, fallback]"),
      ],
      [
        "mutable React object",
        source("choices[0]")
          .replace("import {", "import React, {")
          .replace("  return memo", "  return React.useMemo"),
      ],
      [
        "named hook with same-file default object",
        source("choices[0]")
          .replace("import {", "import React, {")
          .replace(
            "  return memo",
            "  const defaultMemo = React.useMemo;\n  React.useMemo = (callback) => defaultMemo(callback, []);\n  return memo",
          ),
      ],
    ])("keeps the dependency warning for %s", (_name, code) => {
      const result = diagnose(code);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.some(({ message }) => message.includes("choices"))).toBe(true);
    });
  },
);
