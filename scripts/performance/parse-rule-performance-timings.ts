import { NANOSECONDS_PER_MILLISECOND } from "./constants.ts";
import { isRecordWithFields } from "./is-record-with-fields.ts";
import type { CapturedRulePerformanceTiming, OxlintRuleTiming } from "./types.ts";

const isCapturedRulePerformanceTiming = (value: unknown): value is CapturedRulePerformanceTiming =>
  isRecordWithFields(value, {
    rule: "string",
    selector: "string",
    timeNanoseconds: "string",
    calls: "number",
  });

export const parseRulePerformanceTimings = (output: string): OxlintRuleTiming[] => {
  const parsed: unknown = JSON.parse(output);
  if (!Array.isArray(parsed) || !parsed.every(isCapturedRulePerformanceTiming)) {
    throw new Error("Invalid React Doctor rule timing payload");
  }
  return parsed.map((timing) => ({
    rule: `react-doctor/${timing.rule}:${timing.selector}`,
    timeMilliseconds: Number(BigInt(timing.timeNanoseconds)) / NANOSECONDS_PER_MILLISECOND,
    relativePercent: 0,
    calls: timing.calls,
    source: "javascript",
  }));
};
