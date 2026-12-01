import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const source = (body: string) => `
import { useEffect } from "react";
export function Panel({ model, other, onRead, choose, createModel, key }) {
  ${body}
}`;

describe.each(["curated", "upstream"] as const)("declared effect alias in %s mode", (mode) => {
  const diagnose = (body: string) => {
    const result = runRule(exhaustiveDeps, source(body), {
      filename: "/authored-app/panel.jsx",
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics.map(({ message }) => message);
  };

  it.each([
    "const view = model; useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = model; useEffect(() => onRead(view.row.name), [model, onRead]);",
    "const view = model; useEffect(() => onRead(view.get(key)), [model, key, onRead]);",
    "const view = model; useEffect(() => onRead(view.name), [model, onRead]); return String(view.name);",
  ])("accepts a member read through an exact alias", (body) => {
    expect(diagnose(body)).toEqual([]);
  });

  it.each([
    "const view = createModel(model); useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = choose ? model : other; useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = model; model = other; useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = model; [model] = [other]; useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = model; ({ value: model } = { value: other }); useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = model; eval('model = other'); useEffect(() => onRead(view.name), [model, onRead]);",
    "const view = model; useEffect(() => onRead(view.name), [model.other, onRead]);",
    "const view = model; { const model = other; useEffect(() => onRead(view.name), [model, onRead]); }",
  ])("keeps the original uncovered capture", (body) => {
    expect(diagnose(body).join("\n")).toContain("view.name");
  });

  it("still reports an uncovered companion capture", () => {
    const warnings = diagnose(
      "const view = model; useEffect(() => onRead(view.name + other.name), [model, onRead]);",
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("other.name");
    expect(warnings[0]).not.toContain("view.name");
  });
});
