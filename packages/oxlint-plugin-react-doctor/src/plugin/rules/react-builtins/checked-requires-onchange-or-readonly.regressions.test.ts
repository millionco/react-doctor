import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { checkedRequiresOnchangeOrReadonly } from "./checked-requires-onchange-or-readonly.js";

describe("react-builtins/checked-requires-onchange-or-readonly — regressions", () => {
  // A spread can supply `onChange`/`readOnly` at runtime, so the
  // missing-handler report must be suppressed when one is present.
  it("stays silent when onChange/readOnly may arrive via spread", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const C = ({ checked, ...rest }) => <input type="checkbox" checked={checked} {...rest} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  // React's controlled-checkbox runtime warning exempts `disabled`
  // inputs — users can't toggle them, so no `onChange` is needed.
  it("stays silent for a statically disabled checkbox without onChange", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const C = ({ checked }) => <input type="checkbox" checked={checked} disabled />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a dynamically disabled checkbox (it can be enabled at runtime)", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const C = ({ checked, locked }) => <input type="checkbox" checked={checked} disabled={locked} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags checked + defaultChecked used together even with a spread", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const C = (props) => <input type="checkbox" checked defaultChecked {...props} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  // Docs-validation FP (ebay/innovaccer design-system radios): forwarding
  // BOTH `checked` and `defaultChecked` as pass-through props is the
  // standard wrapper pattern — consumers supply exactly one, the other is
  // `undefined` at runtime, so no controlled/uncontrolled ambiguity exists.
  it("stays silent when checked and defaultChecked are both forwarded props", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const Radio = ({ checked, defaultChecked, onChange }) => <input type="radio" checked={checked} defaultChecked={defaultChecked} onChange={onChange} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent when checked and defaultChecked are forwarded member reads", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const Radio = (props) => <input type="radio" checked={props.checked} defaultChecked={props.defaultChecked} onChange={props.onChange} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent for the forwarded pair in createElement props", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `import React from "react";
      const Radio = ({ checked, defaultChecked, onChange }) => React.createElement("input", { type: "radio", checked, defaultChecked, onChange });`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags when checked is a literal alongside defaultChecked", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const C = ({ defaultChecked, onChange }) => <input type="checkbox" checked={true} defaultChecked={defaultChecked} onChange={onChange} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags a forwarded pair whose defaultChecked is hard-wired", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `const C = ({ checked, onChange }) => <input type="checkbox" checked={checked} defaultChecked onChange={onChange} />;`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });
});

const checkedInputFilename = path.resolve("stock-checked-input-fixture.tsx");
const checkedInputStockFixture = {
  filename: checkedInputFilename,
  settings: {
    "react-doctor": { jsxRuntimeStockDirectories: [path.dirname(checkedInputFilename)] },
  },
};

describe("nullish checked values", () => {
  it.each([
    ["<input checked={undefined} />", []],
    ["<input checked={null} />", []],
    ["<input checked={void 0} defaultChecked />", []],
    ["<input checked={null} defaultChecked />", ["mixed"]],
    ["<input checked defaultChecked={undefined} />", ["missing"]],
    ["<input checked defaultChecked={undefined} onChange={() => {}} />", []],
    ["<input checked defaultChecked={null} />", ["mixed", "missing"]],
    ["<input checked={false} />", ["missing"]],
    ["<input checked={undefined} defaultChecked {...props} />", ["mixed"]],
    ["<input checked defaultChecked checked={undefined} />", ["mixed", "missing"]],
    ['createElement("input", { checked: undefined, defaultChecked: true })', []],
    ['createElement("input", { checked: null, defaultChecked: true })', ["mixed"]],
    ['createElement("input", { checked: true, defaultChecked: undefined })', ["missing"]],
    ['createElement("input", { checked: void props.notify(), defaultChecked: true })', []],
    [
      'createElement("input", { checked: undefined, defaultChecked: true, [props.key]: true })',
      ["mixed", "missing"],
    ],
    [
      'createElement("input", { get readOnly() { this.checked = true; return false; }, checked: undefined, defaultChecked: true })',
      ["mixed"],
    ],
    [
      'createElement("input", { checked: true, defaultChecked: undefined, defaultChecked: true })',
      ["mixed", "missing"],
    ],
  ])("handles %s", (input, expected) => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      `import React, { createElement } from "react"; function Field(props) { return ${input}; }`,
      checkedInputStockFixture,
    );
    expect(result.parseErrors).toEqual([]);
    expect(
      result.diagnostics.map(({ message }) => (message.includes("mixes") ? "mixed" : "missing")),
    ).toEqual(expected);
  });

  it("retains diagnostics when undefined resolves to a parameter", () => {
    const result = runRule(
      checkedRequiresOnchangeOrReadonly,
      "function Field({ undefined }) { return <input checked={undefined} defaultChecked />; }",
      checkedInputStockFixture,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(2);
  });
});

describe("nullish values through alternate element factories", () => {
  it.each([
    [
      "a local createElement lookalike",
      `import { createElement as reactElement } from "react";
      function createElement(type, props) {
        return reactElement(type, { ...props, checked: props.checked ?? true });
      }
      function Field() { return createElement("input", { checked: undefined }); }`,
    ],
    [
      "a local JSX pragma",
      `/** @jsx localElement */
      import { createElement } from "react";
      function localElement(type, props) {
        return createElement(type, { ...props, checked: props.checked ?? true });
      }
      function Field() { return <input checked={undefined} />; }`,
    ],
    [
      "a replaced React createElement method",
      `import React from "react";
      const original = React.createElement;
      React.createElement = (tag, props) => original(tag, { ...props, checked: props.checked ?? true });
      function Field() { return React.createElement("input", { checked: undefined }); }`,
    ],
  ])("keeps the warning for %s", (_name, input) => {
    const result = runRule(checkedRequiresOnchangeOrReadonly, input, checkedInputStockFixture);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

it("keeps nullish input warnings when tsconfig selects another JSX factory", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-checked-input-"));
  const filename = path.join(directory, "Field.tsx");
  const code =
    'import React from "react"; export default function Field() { return <input checked={null} />; }';
  try {
    fs.writeFileSync(filename, code);
    fs.writeFileSync(
      path.join(directory, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { jsx: "react", jsxFactory: "configuredElement" } }),
    );
    const result = runRule(checkedRequiresOnchangeOrReadonly, code, { filename });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

it("keeps a checked input warning with a shadowed classic React receiver", () => {
  const input = `
    import React, { createElement } from "react";
    function Field() {
      const React = { createElement(type, props) {
        return createElement(type, { ...props, checked: true });
      }};
      return <input checked={null} />;
    }
  `;
  const result = runRule(checkedRequiresOnchangeOrReadonly, input, checkedInputStockFixture);
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics).toHaveLength(1);
});

it.each([
  'createElement("input", { __proto__: props.base, checked: undefined, defaultChecked: true })',
  "<input __proto__={props.base} checked={undefined} defaultChecked />",
])("keeps checked warnings for a prototype-setting prop in %s", (input) => {
  const result = runRule(
    checkedRequiresOnchangeOrReadonly,
    `import React, { createElement } from "react"; function Field(props) { return ${input}; }`,
    checkedInputStockFixture,
  );
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics).toHaveLength(2);
});
