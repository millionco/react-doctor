import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import {
  mayUseReactStateProvider,
  REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING,
  REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING,
} from "../../utils/react-state-provider-snapshot.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

const filename = "/fixtures/fixed-literal-reduction.tsx";
const fixedReduction = `export function ToneLegend() {
  return ["light", "dark"].reduce((elements, tone, index) => {
    elements.push(<span key={index}>{tone}</span>);
    return elements;
  }, []);
}`;

describe("fixed literal JSX reduction keys", () => {
  it.each(["curated", "upstream"] as const)(
    "accepts only the fixed leaf when the automatic runtime is selected in %s",
    (portedRuleMode) => {
      const result = runRule(noArrayIndexAsKey, fixedReduction, {
        filename,
        settings: {
          "react-doctor": {
            portedRuleMode,
            [REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING]: [filename],
          },
        },
      });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it("collects provider evidence for an automatic-runtime source without a React import", () => {
    expect(mayUseReactStateProvider(fixedReduction)).toBe(true);
    expect(mayUseReactStateProvider("export function Legend() { return <span />; }")).toBe(false);
  });

  it("accepts an explicitly typed JSX accumulator without a runtime React import", () => {
    const source = fixedReduction.replace(".reduce(", '.reduce<import("react").ReactNode[]>(');
    const result = runRule(noArrayIndexAsKey, source, {
      filename,
      settings: {
        "react-doctor": {
          [REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING]: [filename],
        },
      },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    [
      "the array comes from props",
      fixedReduction
        .replace("ToneLegend()", "ToneLegend(tones: string[])")
        .replace('["light", "dark"]', "tones"),
    ],
    [
      "the returned intrinsic leaf owns uncontrolled state",
      fixedReduction.replace(
        "<span key={index}>{tone}</span>",
        "<input key={index} defaultValue={tone} />",
      ),
    ],
    [
      "a custom wrapper owns reconciliation",
      fixedReduction.replace("<span key={index}>{tone}</span>", "<Tone key={index}>{tone}</Tone>"),
    ],
    [
      "the callback exposes its accumulator",
      fixedReduction.replace("return elements;", "inspect(elements); return elements;"),
    ],
    [
      "the module writes an array prototype method",
      "Array.prototype.reduce = alternateReduce;\n" + fixedReduction,
    ],
    [
      "the source selects another automatic runtime",
      "/** @jsxImportSource custom-jsx */\n" + fixedReduction,
    ],
  ] as const)("keeps the warning when %s", (_case, source) => {
    const result = runRule(noArrayIndexAsKey, source, {
      filename,
      settings: {
        "react-doctor": {
          [REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING]: [filename],
        },
      },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "another file owns the automatic-runtime proof",
    "the selected runtime is classic",
    "the selected runtime is ambiguous",
  ] as const)("keeps the warning when %s", (caseName) => {
    const automaticFiles =
      caseName === "the selected runtime is ambiguous" ? [filename] : ["/fixtures/other.tsx"];
    const classicFiles =
      caseName === "another file owns the automatic-runtime proof" ? [] : [filename];
    const result = runRule(noArrayIndexAsKey, fixedReduction, {
      filename,
      settings: {
        "react-doctor": {
          [REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING]: automaticFiles,
          [REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING]: classicFiles,
        },
      },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
