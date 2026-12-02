import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { hasStockBatchedReactDomClient } from "../../utils/has-alternate-installed-react-provider.js";
import { noSideEffectInStateUpdaterFunction } from "./no-side-effect-in-state-updater-function.js";

vi.mock("../../utils/has-alternate-installed-react-provider.js", () => ({
  hasStockBatchedReactDomClient: vi.fn(),
}));

const initialState = "() => ({ entries: { selected: false } })";
const nestedCopy = "{ ...previous, entries: { ...previous.entries } }";
const write = "next.entries.selected = true;";
const fixture = (copy = nestedCopy, beforeWrite = "", initializer = initialState) =>
  `
import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";

function Panel() {
  const [state, setState] = useState(${initializer});
  const select = () => setState((previous) => {
    let next = previous;
    if (next === previous) next = ${copy};
    ${beforeWrite}
    ${write}
    return next;
  });
  return createElement("button", { onClick: select }, state.entries.selected ? "On" : "Off");
}

export function mount(container: Element) {
  const root = createRoot(container);
  root.render(createElement(Panel, {}));
  return () => root.unmount();
}
`;

describe.each(["curated", "upstream"] as const)("guarded nested copy in %s mode", (mode) => {
  const diagnose = (source: string, stockClient: boolean) => {
    vi.mocked(hasStockBatchedReactDomClient).mockReturnValue(stockClient);
    const result = runRule(noSideEffectInStateUpdaterFunction, source, {
      filename: "/authored-app/panel.tsx",
      includeLocations: true,
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it("accepts a fixed own data write after copying both state layers", () => {
    expect(diagnose(fixture(), true)).toEqual([]);
  });

  it.each([
    ["unknown React client", fixture(), false],
    ["borrowed child", fixture("{ ...previous, entries: previous.entries }"), true],
    ["child reassignment", fixture(nestedCopy, "next.entries = previous.entries;"), true],
    ["escaped draft", fixture(nestedCopy, "globalThis.report(next);"), true],
    [
      "getter in the initial child",
      fixture(undefined, undefined, "() => ({ entries: { get selected() { return false; } } })"),
      true,
    ],
  ])("keeps the leaf warning for %s", (_name, source, stockClient) => {
    const writeLine = source.slice(0, source.indexOf(write)).split("\n").length;
    expect(diagnose(source, stockClient)).toContainEqual(
      expect.objectContaining({ nodeType: "AssignmentExpression", line: writeLine }),
    );
  });
});
