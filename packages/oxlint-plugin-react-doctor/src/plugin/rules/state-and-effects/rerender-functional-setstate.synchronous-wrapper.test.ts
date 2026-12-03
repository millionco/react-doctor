import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { JSX_RUNTIME_STOCK_DIRECTORIES_SETTING } from "../../utils/has-configured-jsx-runtime.js";
import { rerenderFunctionalSetstate } from "./rerender-functional-setstate.js";

const runClickRule = (
  code: string,
  extension = "jsx",
  stockDirectories: ReadonlyArray<string> = ["/project/src"],
) =>
  runRule(rerenderFunctionalSetstate, code, {
    filename: `/project/src/view.${extension}`,
    settings: { "react-doctor": { [JSX_RUNTIME_STOCK_DIRECTORIES_SETTING]: stockDirectories } },
  });

describe("rerender-functional-setstate through local click wrappers", () => {
  it.each<[string, string, number]>([
    [
      "plain-sync-known",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } \n',
      0,
    ],
    [
      "returned-blocks",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = function (callback) { return callback(); };\n return <button onClick={() => { return then(() => { return setCount(count + 1); }); }}>{count}</button>; } \n',
      0,
    ],
    [
      "statement-blocks",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => { callback(); };\n return <button onClick={() => { then(() => { setCount(count + 1); }); }}>{count}</button>; } \n',
      0,
    ],
    [
      "direct-local-spread",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState({ next: 0 }); const then = (callback) => callback();\n return <button onClick={() => then(() => setCount({ ...count, next: 1 }))}>Update</button>; } \n',
      1,
    ],
    [
      "sync-shadowed-scheduler",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const setTimeout = callback => callback();\n return <button onClick={() => setTimeout(() => setCount(count + 1))}>{count}</button>; } \n',
      0,
    ],
    [
      "actual-global-scheduler",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); \n return <button onClick={() => setTimeout(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "actual-member-promise",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); \n return <button onClick={() => Promise.resolve().then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "local-wrapper-async",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = async callback => { await work(); return callback(); };\n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "local-wrapper-native-defers",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = callback => setTimeout(callback, 10);\n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "local-wrapper-double",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = callback => { callback(); callback(); };\n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "handler-loop",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => { for (let index=0; index < 2; index++) then(() => setCount(count + 1)); }}>{count}</button>; } \n',
      1,
    ],
    [
      "callback-loop",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => then(() => { for (let index=0; index < 2; index++) setCount(count + 1); })}>{count}</button>; } \n',
      1,
    ],
    [
      "outer-async-handler",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={async () => { await work(); then(() => setCount(count + 1)); }}>{count}</button>; } \n',
      1,
    ],
    [
      "inner-async-handler",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => then(async () => { await work(); setCount(count + 1); })}>{count}</button>; } \n',
      1,
    ],
    [
      "non-host-component",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <CustomButton onClick={() => then(() => setCount(count + 1))}>{count}</CustomButton>; } \n',
      1,
    ],
    [
      "passes-by-value-at-render",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "opaque-argument",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => then(() => setCount(count + 1), work())}>{count}</button>; } \n',
      1,
    ],
    [
      "sibling-click-statements",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => { setCount(count + 1); then(() => setCount(count + 1)); }}>{count}</button>; } \n',
      2,
    ],
    [
      "conditional-rebinding",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); let then = callback => callback(); if (work()) then = callback => setTimeout(callback, 10);\n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "module-export-direct",
      'import { useState, useEffect } from "react"; export const then = callback => callback();\nexport function View({work}) { const [count, setCount] = useState(0); \n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
    [
      "module-export-named",
      'import { useState, useEffect } from "react"; const then = (callback) => callback();\nexport function View({work}) { const [count, setCount] = useState(0); \n return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>; } export { then };\n',
      1,
    ],
    [
      "non-callback-slot",
      'import { useState, useEffect } from "react"; \nexport function View({work}) { const [count, setCount] = useState(0); const then = (callback) => callback();\n return <button onClick={() => then(work, () => setCount(count + 1))}>{count}</button>; } \n',
      1,
    ],
  ])("%s", (_name, code, expected) => {
    const result = runClickRule(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  it.each([
    ["a default in the passed callback", "() => then((item = work()) => setCount(count + 1))"],
    [
      "a default inside the event pattern",
      "({ item = work() }) => then(() => setCount(count + 1))",
    ],
  ])("retains the warning for %s", (_name, click) => {
    const complete = `import { useState } from "react";
      function View({ work }) {
        const [count, setCount] = useState(0);
        const then = (callback) => callback();
        return <button onClick={${click}} />;
      }`;
    const result = runClickRule(complete);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts a plain event parameter", () => {
    const result = runClickRule(
      `import { useState } from "react";
       function View() {
         const [count, setCount] = useState(0);
         const then = (callback) => callback();
         return <button onClick={(event) => then(() => setCount(count + 1))} />;
       }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each<[string, string, number]>([
    [
      "primitive-direct",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount(count + 1))}>Update</button>;\n}\n',
      0,
    ],
    [
      "primitive-reversed",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount(1 + count))}>Update</button>;\n}\n',
      0,
    ],
    [
      "primitive-parenthesized",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount((count + 1)))}>Update</button>;\n}\n',
      0,
    ],
    [
      "reentrant-helper",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const readAndUpdate = () => { setCount(2); return 1; };\n return <button onClick={() => then(() => setCount(count + readAndUpdate()))}>Update</button>;\n}\n',
      1,
    ],
    [
      "reentrant-getter",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const delta = { get value() { setCount(2); return 1; } };\n return <button onClick={() => then(() => setCount(count + delta.value))}>Update</button>;\n}\n',
      1,
    ],
    [
      "reentrant-right-coercion",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const delta = { [Symbol.toPrimitive]() { setCount(2); return 1; } };\n return <button onClick={() => then(() => setCount(count + delta))}>Update</button>;\n}\n',
      1,
    ],
    [
      "reentrant-left-coercion",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(() => ({ [Symbol.toPrimitive]() { setCount(2); return 0; } }));\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount(count + 1))}>Update</button>;\n}\n',
      1,
    ],
    [
      "reentrant-spread-value",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState({status:0});\n const then = callback => callback();\n const delta = { get value() { setCount({ status: 2 }); return 1; } };\n return <button onClick={() => then(() => setCount(({ ...count, status: delta.value })))}>Update</button>;\n}\n',
      1,
    ],
    [
      "reentrant-state-spread",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(() => ({ get status() { setCount({ status: 2 }); return 0; } }));\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount(({ ...count, shown: 1 })))}>Update</button>;\n}\n',
      1,
    ],
    [
      "reentrant-argument-extra",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const readAndUpdate = () => { setCount(2); return 1; };\n return <button onClick={() => then(() => setCount(count + 1, readAndUpdate()))}>Update</button>;\n}\n',
      1,
    ],
    [
      "unknown-arithmetic-operand",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount(count + external))}>Update</button>;\n}\n',
      1,
    ],
    [
      "primitive-with-other-writer",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n function reset() { setCount(0); }\n return <button onClick={() => then(() => setCount(count + 1))}>Update</button>;\n}\n',
      1,
    ],
    [
      "primitive-init-alias",
      'import { useState } from "react"; const initialCount=0;\nexport function Counter({work, external}) {\n const [count, setCount] = useState(initialCount);\n const then = callback => callback();\n \n return <button onClick={() => then(() => setCount(count + 1))}>Update</button>;\n}\n',
      1,
    ],
    [
      "plain-reentrant-helper",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const readAndUpdate = () => { setCount(2); return 1; };\n return <button onClick={() => setCount(count + readAndUpdate())}>Update</button>;\n}\n',
      0,
    ],
    [
      "plain-reentrant-getter",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const delta = { get value() { setCount(2); return 1; } };\n return <button onClick={() => setCount(count + delta.value)}>Update</button>;\n}\n',
      0,
    ],
    [
      "plain-reentrant-coercion",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(0);\n const then = callback => callback();\n const delta = { [Symbol.toPrimitive]() { setCount(2); return 1; } };\n return <button onClick={() => setCount(count + delta)}>Update</button>;\n}\n',
      0,
    ],
    [
      "plain-reentrant-state-spread",
      'import { useState } from "react"; \nexport function Counter({work, external}) {\n const [count, setCount] = useState(() => ({ get status() { setCount({ status: 2 }); return 0; } }));\n const then = callback => callback();\n \n return <button onClick={() => setCount(({ ...count, shown: 1 }))}>Update</button>;\n}\n',
      0,
    ],
  ])("checks setter argument evaluation: %s", (_name, code, expected) => {
    const result = runClickRule(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  it.each<[string, string, number]>([
    [
      "plain direct hook",
      'import { useState } from "react";\nconst marker = 407920137;\nexport function Counter() {\n  const [count, setCount] = useState(407920137);\n  const then = (callback) => callback();\n  return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>;\n}\n',
      0,
    ],
    [
      "readonly Array predicate",
      'import { useState } from "react";\nconst marker = 407920137;\nconst empty = Array.isArray([]);\nexport function Counter() {\n  const [count, setCount] = useState(407920137);\n  const then = (callback) => callback();\n  return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>;\n}\n',
      0,
    ],
    [
      "a replaced state tuple iterator",
      'import { useState } from "react";\nconst marker = 407920137;\nfunction beforeDispatch(dispatch) { dispatch(marker + 2); }\nconst iterate = Array.prototype[Symbol.iterator];\nArray.prototype[Symbol.iterator] = function () {\n  const dispatch = this[1];\n  if (this.length !== 2 || this[0] !== marker || typeof dispatch !== "function") {\n    return iterate.call(this);\n  }\n  return iterate.call([this[0], (next) => {\n    beforeDispatch(dispatch);\n    dispatch(next);\n  }]);\n};\nexport function Counter() {\n  const [count, setCount] = useState(407920137);\n  const then = (callback) => callback();\n  return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>;\n}\n',
      1,
    ],
    [
      "a rebound React provider property",
      'import React, { useState } from "react";\n\nconst updates: number[] = [];\nReact.useState = ((initial: number) => [\n  initial,\n  (next: number) => { updates.push(initial + 2); updates.push(next); },\n]) as typeof React.useState;\n\nexport function Counter() {\n  const [count, setCount] = useState(407920137);\n  const then = (callback: () => void) => callback();\n  return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>;\n}\nCounter().props.onClick();\nconsole.log(JSON.stringify({ updates }));\n',
      1,
    ],
    [
      "an unproven named provider value escape",
      'import { useState } from "react";\nconst useOther = useState;\nfunction Badge() { const [value] = useOther(0); return <span>{value}</span>; }\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  const then = (callback) => callback();\n  return <button onClick={() => then(() => setCount(count + 1))}>{count}<Badge /></button>;\n}\n',
      1,
    ],
  ])("checks state tuple ownership for %s", (_name, code, expected) => {
    const result = runClickRule(code, "tsx");
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  const button = "<button onClick={() => then(() => setCount(count + 1))}>{count}</button>";
  const useCounter = `
    const [count, setCount] = useState(0);
    const then = callback => callback();
  `;

  it.each([
    ["bare intrinsic descendants", `return <section><div>${button}</div></section>;`, "", 0],
    [
      "a stored element whose handler is invoked twice",
      `const inner = ${button};
       return <button onClick={() => { inner.props.onClick(); inner.props.onClick(); }} />;`,
      "",
      1,
    ],
    [
      "a component called to obtain its element",
      `return ${button};`,
      `export function Caller() {
         const inner = Counter();
         return <button onClick={() => { inner.props.onClick(); inner.props.onClick(); }} />;
       }`,
      1,
    ],
    [
      "a component element whose type is called",
      `return ${button};`,
      `export function Caller() {
         const component = <Counter />;
         const inner = component.type();
         return <button onClick={() => { inner.props.onClick(); inner.props.onClick(); }} />;
       }`,
      1,
    ],
    ["a user component ancestor", `return <Wrapper>${button}</Wrapper>;`, "", 1],
    ["a custom element", `return <x-wrapper>${button}</x-wrapper>;`, "", 1],
    ["a customized built-in element", `return <div is="x-wrapper">${button}</div>;`, "", 1],
    ["an ancestor receiving a ref", `return <div ref={ref}>${button}</div>;`, "", 1],
    ["an ancestor with unknown props", `return <div {...props}>${button}</div>;`, "", 1],
  ] as const)("checks returned intrinsic tree ownership for %s", (_name, body, extra, expected) => {
    const result = runClickRule(
      `import { useState } from "react";
       function Counter() { ${useCounter} ${body} }
       ${extra}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  it("retains the warning when a JSX factory can observe the handler", () => {
    const result = runClickRule(
      `/** @jsx customJsx */
       import { useState } from "react";
       function Counter() { ${useCounter} return ${button}; }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("retains the warning when the captured directory uses a custom JSX runtime", () => {
    const result = runClickRule(
      `import { useState } from "react";
       function Counter() { ${useCounter} return ${button}; }`,
      "jsx",
      [],
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
