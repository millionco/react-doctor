import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noRenderReturnValue } from "./no-render-return-value.js";

describe("react-builtins/no-render-return-value — regressions", () => {
  it("still flags when the `ReactDOM` receiver is wrapped in `as any`", () => {
    const result = runRule(
      noRenderReturnValue,
      `const instance = (ReactDOM as any).render(<App />, root);`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    [
      "method returning a string",
      '{ render(_child, _container) { return "preview"; } }',
      "ReactDOM",
      "",
      0,
    ],
    ["arrow returning a number", "{ render: () => 17 }", "(ReactDOM as any)", "", 0],
    [
      "outward delegation",
      "{ render() { return LegacyReactDOM.render(child, root); } }",
      "ReactDOM",
      "",
      1,
    ],
    ["a getter", "{ get render() { return legacyRender; } }", "ReactDOM", "", 1],
    [
      "later member replacement",
      "{ render: () => 17 }",
      "ReactDOM",
      "ReactDOM.render = legacyRender;",
      1,
    ],
    ["receiver escape", "{ render: () => 17 }", "ReactDOM", "observe(ReactDOM);", 1],
    ["an executable default", "{ render(_child = prepare()) { return 17; } }", "ReactDOM", "", 1],
    ["an exported receiver", "{ render: () => 17 }", "ReactDOM", "export { ReactDOM };", 1],
  ] as const)(
    "checks a local ReactDOM with %s",
    (_label, literal, receiver, otherCode, expected) => {
      const result = runRule(
        noRenderReturnValue,
        `
        const ReactDOM = ${literal};
        ${otherCode}
        export const preview = ${receiver}.render(<App />, root);
      `,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(expected);
    },
  );
});
