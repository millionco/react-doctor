import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = (declaration: string, handler = "await actions.subscribe();") => `${declaration}
export function Panel({ source }) {
  return <button onClick={async () => {
    ${handler}
  }}>Toggle</button>;
}`;

const privateCommand = "const actions = { async subscribe() { return true; } };";

describe("closed primitive subscribe commands", () => {
  it("accepts an own async method that only returns a primitive", () => {
    const result = runRule(effectNeedsCleanup, fixture(privateCommand));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    {
      name: "the receiver escapes",
      declaration: `${privateCommand}\nretain(actions);`,
    },
    {
      name: "the method is overwritten",
      declaration: `${privateCommand}\nactions.subscribe = subscribeToEvents;`,
    },
    {
      name: "the receiver is exported",
      declaration: `${privateCommand}\nexport { actions as commands };`,
    },
    {
      name: "the property is a getter",
      declaration: "const actions = { get subscribe() { return subscribeToEvents; } };",
    },
    {
      name: "the method registers an actual listener",
      declaration: `const listeners = new Set();
const actions = { async subscribe() { listeners.add(() => {}); return true; } };`,
    },
    {
      name: "a default parameter can register a listener",
      declaration: "const actions = { async subscribe(ignored = register()) { return true; } };",
    },
    {
      name: "the receiver is opaque",
      declaration: "const actions = makeActions();",
    },
  ])("retains the warning when $name", ({ declaration }) => {
    const result = runRule(effectNeedsCleanup, fixture(declaration));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("continues to report a genuine subscription in the same callback", () => {
    const result = runRule(
      effectNeedsCleanup,
      fixture(privateCommand, "await actions.subscribe();\n    source.subscribe(() => {});"),
      { includeLocations: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ line: 5, nodeType: "CallExpression" }),
    ]);
  });
});
