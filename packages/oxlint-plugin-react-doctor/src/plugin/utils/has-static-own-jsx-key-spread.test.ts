import { describe, expect, it } from "vite-plus/test";
import path from "node:path";
import { runRule } from "../../test-utils/run-rule.js";
import { motionAnimatePresenceRequiresKey } from "../rules/correctness/motion-animate-presence-requires-key.js";
import { jsxNoUselessFragment } from "../rules/react-builtins/jsx-no-useless-fragment.js";

const filename = path.resolve("fixture.tsx");
const stockReactJsx = {
  filename,
  settings: { "react-doctor": { reactStateJsxRuntimeStockFiles: [filename] } },
};

describe("own keys in JSX object spreads", () => {
  it.each([
    ["direct key", 'key="alpha"', 0],
    ["own literal", '{...{ key: "alpha" }}', 0],
    ["computed literal", '{...{ ["key"]: 4 }}', 0],
    ["last own data write", '{...{ key: null, key: "last" }}', 0],
    ["static template", "{...{ key: `alpha` }}", 0],
    ["missing key", '{...{ title: "alpha" }}', 1],
    ["inherited key", '{...{ __proto__: { key: "alpha" } }}', 1],
    ["getter", '{...{ get key() { return "alpha"; } }}', 1],
    ["undefined key", "{...{ key: undefined }}", 1],
    ["overwrite", '{...{ key: "alpha", key: undefined }}', 1],
    ["later unknown spread", '{...{ key: "alpha" }} {...others}', 1],
    ["opaque computed name", '{...{ key: "alpha", [name]: undefined }}', 1],
  ] as const)("checks a %s", (_name, attributes, expected) => {
    const fragment = runRule(
      jsxNoUselessFragment,
      `import { Fragment } from "react"; const Example = () => <div><Fragment ${attributes}><span /></Fragment></div>;`,
      stockReactJsx,
    );
    const motion = runRule(
      motionAnimatePresenceRequiresKey,
      `import { AnimatePresence } from "motion/react"; const Example = () => <AnimatePresence><span ${attributes} /><span key="second" /></AnimatePresence>;`,
      stockReactJsx,
    );
    expect(fragment.parseErrors).toEqual([]);
    expect(motion.parseErrors).toEqual([]);
    expect(fragment.diagnostics).toHaveLength(expected);
    expect(motion.diagnostics).toHaveLength(expected);
  });

  it("preserves warnings when the automatic React JSX runtime is not selected", () => {
    const code =
      'import { Fragment } from "react"; const Example = () => <Fragment {...{ key: "alpha" }}><span /></Fragment>;';
    const unknown = runRule(jsxNoUselessFragment, code, {
      filename,
      settings: { "react-doctor": { reactStateJsxRuntimeStockFiles: [] } },
    });
    const pragma = runRule(
      jsxNoUselessFragment,
      "/* @jsxImportSource authored-jsx */\n" + code,
      stockReactJsx,
    );
    expect(unknown.diagnostics).toHaveLength(1);
    expect(pragma.diagnostics).toHaveLength(1);
  });
});
