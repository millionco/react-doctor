import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const source = (
  producer: string,
  result = "card.label",
  dependencies = "[large, primary, alternate, rank]",
  statement = "",
  callback = "()",
) => `import { useMemo as memo, useRef } from "react";

export function useCard(large: boolean, primary: string, alternate: string, rank: number, extra: unknown[], observe: (card: object) => void) {
  const current = useRef(primary);
  const card = ${producer};
  ${statement}
  return memo(${callback} => ${result}, ${dependencies});
}`;

const plainRecord = "large ? { label: primary, rank } : { label: alternate, rank: 0 }";

describe.each(["curated", "upstream"] as const)(
  "private conditional record reads in %s mode",
  (mode) => {
    const diagnose = (code: string) =>
      runRule(exhaustiveDeps, code, {
        filename: "/authored-app/use-card.tsx",
        settings: { "react-doctor": { portedRuleMode: mode } },
      });

    it.each([
      ["own field", source(plainRecord, "card.label", "[large, primary, alternate]")],
      [
        "quoted own field",
        source(
          'large ? { "display label": primary } : { "display label": alternate }',
          'card["display label"]',
          "[large, primary, alternate]",
        ),
      ],
      ["packed own fields", source(plainRecord, '[card.label, card.rank, "card"]')],
      [
        "shorthand own field",
        source(
          "large ? { primary } : { primary: alternate }",
          "card.primary",
          "[large, primary, alternate]",
        ),
      ],
    ])("accepts complete inputs for %s", (_name, code) => {
      const result = diagnose(code);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it.each([
      ["omitted branch value", source(plainRecord, "card.label", "[large, primary]")],
      ["omitted branch selector", source(plainRecord, "card.label", "[primary, alternate]")],
      [
        "accessor",
        source("large ? { label: primary } : { get label() { return current.current; } }"),
      ],
      ["missing own field", source("large ? { label: primary } : { other: alternate }")],
      ["computed producer field", source('large ? { ["label"]: primary } : { label: alternate }')],
      [
        "prototype setter",
        source("large ? { label: primary } : { __proto__: { label: alternate } }"),
      ],
      [
        "duplicate key across spellings",
        source('large ? { label: primary, "label": alternate } : { label: alternate }'),
      ],
      ["spread field", source("large ? { label: primary } : { ...{ label: alternate } }")],
      ["write to the record", source(plainRecord, undefined, undefined, "card.label = primary;")],
      ["record escape", source(plainRecord, undefined, undefined, "observe(card);")],
      ["carrier identity in pack", source(plainRecord, "[card, card.label]")],
      ["mutable companion in pack", source(plainRecord, "[card.label, current.current]")],
      [
        "callback default",
        source(plainRecord, undefined, undefined, undefined, "(initial = current.current)"),
      ],
      [
        "spread dependencies",
        source(plainRecord, undefined, "[...extra, large, primary, alternate]"),
      ],
      ["mixed array and record", source("large ? [primary] : { label: alternate }")],
    ])("keeps a dependency warning for %s", (_name, code) => {
      const result = diagnose(code);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.some(({ message }) => message.includes("card"))).toBe(true);
    });
  },
);
