import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { jsxPropsNoSpreadMulti } from "./jsx-props-no-spread-multi.js";

describe("jsx-props-no-spread-multi property paths", () => {
  it.each([
    ['values["data.label"]', "values.data.label"],
    ["(values.data).label", '(values)["data.label"]'],
    ['values["data.group"].label', 'values.data["group.label"]'],
    ['values[".data"]', 'values[""].data'],
  ])("distinguishes %s from %s", (first, second) => {
    const result = runRule(jsxPropsNoSpreadMulti, `<div {...${first}} {...${second}} />`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ['values["data.label"]', '(values)["data.label"]'],
    ["(values.data).label", 'values["data"]["label"]'],
  ])("reports the same path in %s and %s", (first, second) => {
    const result = runRule(jsxPropsNoSpreadMulti, `<div {...${first}} {...${second}} />`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("reports the repeated path at its actual second spread", () => {
    const result = runRule(
      jsxPropsNoSpreadMulti,
      `<div
  {...values["data.label"]}
  {...values.data.label}
  {...values["data.label"]}
/>`,
      { includeLocations: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ line }) => line)).toEqual([4]);
  });

  it("reports two repeated paths even if their display names are identical", () => {
    const result = runRule(
      jsxPropsNoSpreadMulti,
      `<div
  {...values["data.label"]}
  {...values.data.label}
  {...values.data["label"]}
  {...values["data.label"]}
/>`,
      { includeLocations: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ line }) => line)).toEqual([4, 5]);
  });
});
