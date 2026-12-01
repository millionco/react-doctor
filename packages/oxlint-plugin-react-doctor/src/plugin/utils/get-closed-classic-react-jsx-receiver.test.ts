import { describe, expect, it } from "vite-plus/test";
import { attachParentReferences } from "../../test-utils/attach-parent-references.js";
import { parseFixture } from "../../test-utils/parse-fixture.js";
import { analyzeScopes } from "../semantic/scope-analysis.js";
import { getClosedClassicReactJsxReceiver } from "./get-closed-classic-react-jsx-receiver.js";

const render = "function View() { return <div />; } function App() { return <View />; }";
const stock = 'import React, { useCallback, useRef } from "react";';
const stockNamespace =
  'import * as React from "react"; import { useCallback, useRef } from "react";';

describe("getClosedClassicReactJsxReceiver", () => {
  it.each([
    ["default import", stock + render, "ImportDefaultSpecifier"],
    ["namespace import", stockNamespace + render, "ImportNamespaceSpecifier"],
    [
      "erased type usage",
      stockNamespace + "type ViewElement = React.ReactElement; " + render,
      "ImportNamespaceSpecifier",
    ],
    [
      "a nested type-only declaration",
      stock + "function View() { type React = string; return <div />; }",
      "ImportDefaultSpecifier",
    ],
    [
      "a stock JSX fragment",
      stock + "function View() { return <><div /></>; }",
      "ImportDefaultSpecifier",
    ],
    ["no JSX to qualify", stock + "function View() { return null; }", null],
    ["ambient React", "declare const React: unknown; " + render, null],
    ["a type-only default import", 'import type React from "react";' + render, null],
    ["a type-only namespace import", 'import type * as React from "react";' + render, null],
    ["an alternate default import", 'import React from "./facade";' + render, null],
    ["a renamed default import", 'import StockReact from "react";' + render, null],
    ["a named import", 'import { createElement as React } from "react";' + render, null],
    ["a local facade", "const React = { createElement: renderElement }; " + render, null],
    [
      "a shadowing component parameter",
      stock + "function View(React) { return <div />; } function App() { return <View />; }",
      null,
    ],
    [
      "a lexical alternate in the private component consumer",
      stock +
        "function View() { return <div />; } function App() { const React = factory; return <View />; }",
      null,
    ],
    [
      "a hoisted alternate in an inactive branch",
      stock + "function View() { if (false) { var React = factory; } return <div />; }",
      null,
    ],
    [
      "an ambient declaration at a JSX site",
      stock + "function View() { declare const React: unknown; return <div />; }",
      null,
    ],
    ["a factory replacement", stock + "React.createElement = substitute; " + render, null],
    [
      "a computed factory replacement",
      stock + 'React["createElement"] = substitute; ' + render,
      null,
    ],
    ["an escaped receiver alias", stock + "const receiver = React; " + render, null],
    ["an argument escape", stock + "observe(React); " + render, null],
    ["a destructured receiver", stock + "const { createElement } = React; " + render, null],
    ["a named runtime export", stock + "export { React }; " + render, null],
    ["a JSX receiver escape", stock + "function View() { return <div value={React} />; }", null],
  ])("handles %s", (_name, source, expected) => {
    const parsed = parseFixture(source);
    expect(parsed.errors).toEqual([]);
    attachParentReferences(parsed.program);
    const scopes = analyzeScopes(parsed.program);
    const proven = getClosedClassicReactJsxReceiver(scopes);
    expect(proven?.type ?? null).toBe(expected);
    if (proven) expect(proven.local.name).toBe("React");
  });
});
