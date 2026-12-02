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

const instanceRender = "createRoot(document.body).render(createElement(provider.render, {}));";
const instanceSource = `
  import { createElement, use, useState } from "react";
  import { createRoot } from "react-dom/client";

  class Provider {
    render = () => {
      const [size] = useState(12);
      return createElement("svg", { width: size });
    };
  }

  const provider = new Provider();
  ${instanceRender}
`;

describe("rules-of-hooks for privately mounted instance fields", () => {
  it("recognizes a private class field passed as an element type to an owned root", () => {
    expect(messages(instanceSource)).toEqual([]);
  });

  it.each([
    ["a direct field call", instanceSource + "provider.render();"],
    ["an exported class", instanceSource.replace("class Provider", "export class Provider")],
    ["an exported instance", instanceSource + "export { provider };"],
    [
      "an escaped element",
      instanceSource.replace(
        instanceRender,
        "export const element = createElement(provider.render, {});",
      ),
    ],
    [
      "a reassigned field",
      instanceSource.replace(instanceRender, `provider.render = () => null; ${instanceRender}`),
    ],
    [
      "an observable prototype",
      instanceSource.replace(
        "const provider",
        'Reflect.set(Object.prototype, "render", () => null); const provider',
      ),
    ],
    [
      "a factory-selected instance",
      instanceSource.replace(
        "const provider = new Provider();",
        "const pick = () => new Provider(); const provider = pick();",
      ),
    ],
    ["a published receiver", instanceSource.replace("const [size]", "publish(this); const [size]")],
    [
      "an unproven renderer",
      instanceSource.replace(
        instanceRender,
        "anotherRenderer(createElement(provider.render, {}));",
      ),
    ],
  ])("retains the class diagnostic for %s", (_label, example) => {
    expect(messages(example)).toEqual([expect.stringContaining("in a class component")]);
  });

  it("still verifies Hook order within the mounted field", () => {
    const conditional = instanceSource.replace(
      "const [size]",
      "if (hidden) return null; const [size]",
    );
    expect(messages(conditional)).toEqual([expect.stringContaining("called conditionally")]);
  });

  it("retains the async Hook warning", () => {
    expect(messages(instanceSource.replace("render = ()", "render = async ()"))).toEqual([
      expect.stringContaining("inside an async function"),
    ]);
  });

  it("reports Hooks in a callback nested inside the mounted field", () => {
    const nested = instanceSource.replace(
      "const [size] = useState(12);",
      "const size = 12; [size].forEach(() => useState(size));",
    );
    expect(messages(nested)).toEqual([expect.stringContaining("runs inside a nested callback")]);
  });
});
