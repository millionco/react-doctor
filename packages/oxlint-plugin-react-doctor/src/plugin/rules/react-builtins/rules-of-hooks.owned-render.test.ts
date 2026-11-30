import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { rulesOfHooks } from "./rules-of-hooks.js";

const renderDirectly = "createRoot(document.body).render(createElement(_3D, {}));";
const source = `
  import { createElement, use, useState } from "react";
  import { createRoot } from "react-dom/client";

  function _3D() {
    const [size] = useState(12);
    return createElement("svg", { width: size });
  }

  ${renderDirectly}
`;

const messages = (code: string): string[] => {
  const result = runRule(rulesOfHooks, code);
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics.map((diagnostic) => diagnostic.message);
};

describe("rules-of-hooks for privately mounted components", () => {
  it.each([
    renderDirectly,
    "const root = createRoot(document.body); root.render(createElement(_3D, {}));",
  ])("recognizes a private component passed to an owned React root", (render) => {
    expect(messages(source.replace(renderDirectly, render))).toEqual([]);
  });

  it.each([
    ["a direct call", `${renderDirectly} _3D();`],
    ["an exported component", `${renderDirectly} export { _3D };`],
    [
      "an element outside the owned render call",
      "const element = createElement(_3D, {}); consume(element);",
    ],
    [
      "a root passed to another consumer",
      "const root = createRoot(document.body); consume(root); root.render(createElement(_3D, {}));",
    ],
    [
      "a replaced renderer",
      "const root = createRoot(document.body); root.render = (element) => element.type(); root.render(createElement(_3D, {}));",
    ],
    [
      "a replaced renderer prototype",
      'const sideRoot = createRoot(document.createElement("div")); Object.getPrototypeOf(sideRoot).render = (element) => element.type(); ' +
        renderDirectly,
    ],
    [
      "an unknown factory",
      "const evaluate = (component) => component(); createRoot(document.body).render(evaluate(_3D));",
    ],
  ])("retains the warning for %s", (_label, render) => {
    expect(messages(source.replace(renderDirectly, render))).toEqual([
      expect.stringContaining("which is not a component or Hook"),
    ]);
  });

  it("checks hook order within the mounted component", () => {
    const conditional = source.replace("const [size]", "if (hidden) return null; const [size]");
    expect(messages(conditional)).toEqual([expect.stringContaining("called conditionally")]);
  });

  it("retains the async hook warning", () => {
    expect(messages(source.replace("function _3D", "async function _3D"))).toEqual([
      expect.stringContaining("inside an async function"),
    ]);
  });

  it("allows React use directly in conditional render code", () => {
    const conditionalUse = source.replace(
      "const [size] = useState(12);",
      "const size = resolved ? use(promise) : 12;",
    );
    expect(messages(conditionalUse)).toEqual([]);
  });

  it("retains the try warning for React use", () => {
    const tryUse = source.replace(
      "const [size] = useState(12);",
      "let size; try { size = use(promise); } catch {}",
    );
    expect(messages(tryUse)).toEqual([expect.stringContaining("try/catch/finally")]);
  });

  it("retains effect event warnings for an event passed to a DOM element", () => {
    const effectEvent = source
      .replace("createElement, use, useState", "createElement, use, useEffectEvent, useState")
      .replace(
        'return createElement("svg", { width: size });',
        'const handleClick = useEffectEvent(() => {}); return createElement("svg", { width: size, onClick: handleClick });',
      );
    expect(messages(effectEvent)).toEqual([
      expect.stringContaining("only works when called from Effects in the same component"),
    ]);
  });

  it("retains the warning for React use inside an event callback", () => {
    const nestedUse = source.replace(
      'return createElement("svg", { width: size });',
      'function onClick() { use(promise); } return createElement("svg", { width: size, onClick });',
    );
    expect(messages(nestedUse)).toEqual([
      expect.stringContaining("runs inside `onClick`, which is not a component"),
    ]);
  });
});
