import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noIsMounted } from "./no-is-mounted.js";

describe("react-builtins/no-is-mounted — regressions", () => {
  // A plain class that exposes an `isMounted` method is not a React
  // component, so `this.isMounted()` inside it must not be flagged.
  it("stays silent on a non-component class with an isMounted method", () => {
    const result = runRule(
      noIsMounted,
      `class ConnectionPool { active = false; isMounted() { return this.active; } send(m) { if (!this.isMounted()) return; this.write(m); } }`,
      { filename: "pool.ts" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags this.isMounted() inside a React.Component class", () => {
    const result = runRule(
      noIsMounted,
      `class Hello extends React.Component { method() { if (!this.isMounted()) return; } render() { return <div />; } }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags isMounted when the `this` receiver is wrapped in `as any`", () => {
    const result = runRule(
      noIsMounted,
      `class Hello extends React.Component { method() { if (!(this as any).isMounted()) return; } render() { return <div />; } }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });
});

const withinClassMethod = (body: string): string =>
  `class Panel extends React.Component { render() { ${body} } }`;

describe("no-is-mounted ordinary record receivers", () => {
  it.each([
    "return ({ isMounted() { return true; }, status() { return this.isMounted(); } }).status();",
    "return ({ isMounted: () => true, status() { return this.isMounted(); } }).status();",
    "return ({ mounted: true, isMounted() { return this.mounted; }, status() { return this.isMounted(); } }).status();",
    "const record = { mounted: false, isMounted() { return this.mounted; }, status: function() { return this.isMounted(); } }; return record.status();",
  ])("keeps ordinary own method calls quiet: %s", (body) => {
    const result = runRule(noIsMounted, withinClassMethod(body));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    "return this.isMounted();",
    "return (() => this.isMounted())();",
    "function status() { return this.isMounted(); } return status.call(this);",
    "const record = { status() { return this.isMounted(); } }; return record.status.call(this);",
    "const record = { isMounted() { return false; }, status() { return this.isMounted(); } }; mutate(record); return record.status();",
    "const record = { isMounted() { return false; }, status() { return this.isMounted(); } }; record.isMounted = oldMethod; return record.status();",
    "const record = { isMounted() { return false; }, status() { return this.isMounted(); } }; eval('record.isMounted = oldMethod'); return record.status();",
    "return ({ isMounted() { return true; }, status(x = this.isMounted = oldMethod) { return this.isMounted(); } }).status();",
    "return ({ get isMounted() { return oldMethod; }, status() { return this.isMounted(); } }).status();",
    "return ({ isMounted() { return true; }, status() { return this.isMounted(); }, ...extra }).status();",
    "return ({ isMounted() { return true; }, status() { return this.isMounted(); }, status() { return false; } }).status();",
    "return ({ get mounted() { return read(); }, isMounted() { return this.mounted; }, status() { return this.isMounted(); } }).status();",
    "return ({ isMounted: oldMethod, status() { return this.isMounted(); } }).status();",
    "return ({ isMounted() { return true; }, status() { return this[isMounted](); } }).status();",
    "return ({ isMounted() { return true; }, __proto__: function() { return this.isMounted(); } }).__proto__();",
  ])("keeps unqualified receivers or methods reportable: %s", (body) => {
    const result = runRule(noIsMounted, withinClassMethod(body));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("no-is-mounted receiver during argument evaluation", () => {
  it.each([
    "const component = this; return ({ isMounted() { return false; }, status() { return this.isMounted(this === component ? undefined : this.status.call(component)); } }).status();",
    "const component = this; const record = { isMounted() { return false; }, status() { return this.isMounted(this === component ? undefined : this.status.call(component)); } }; return record.status();",
    "const component = this; return ({ isMounted() { return false; }, status() { return this.isMounted?.(this === component ? undefined : this.status.call(component)); } }).status();",
    "return ({ isMounted() { return false; }, status() { return this.isMounted(...[true]); } }).status();",
    "return ({ isMounted() { return false; }, status() { return this.isMounted(data.value); } }).status();",
  ])("retains the warning when the argument is not a primitive literal: %s", (body) => {
    const result = runRule(noIsMounted, withinClassMethod(body));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the own method quiet with inert literal arguments", () => {
    const result = runRule(
      noIsMounted,
      withinClassMethod(
        'return ({ isMounted() { return false; }, status() { return this.isMounted((true), "ready", 0, null); } }).status();',
      ),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });
});
