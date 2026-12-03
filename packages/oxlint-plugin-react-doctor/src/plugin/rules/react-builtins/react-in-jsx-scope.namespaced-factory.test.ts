import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { collectCrossFileDependencyProbes } from "../../cross-file-dependencies.js";
import { reactInJsxScope } from "./react-in-jsx-scope.js";

const pragmas = "/** @jsx Canvas.paint */\n/** @jsxFrag Canvas.Group */\n";
const namespace = `namespace Canvas {
  export namespace JSX {
    export interface IntrinsicElements { output: unknown }
  }
  export function paint(name: string | symbol, attrs: null, ...children: unknown[]) {
    return { name, attrs, children };
  }
  export const Group = Symbol("group");
}`;
const render = "export const View = () => <><output /></>;";
const source = `${pragmas}${namespace}\n${render}`;

const withProject = (
  code: string,
  callback: (root: string, filename: string) => void,
  options: { build?: string; jsx?: string } = {},
) => {
  const root = mkdtempSync(join(tmpdir(), "namespace-jsx-factory-"));
  const filename = join(root, "src", "View.tsx");
  try {
    mkdirSync(join(root, "src"));
    writeFileSync(filename, code);
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({
        scripts: { build: options.build ?? "tsc --project tsconfig.json" },
        devDependencies: { typescript: "6.0.3" },
      }),
    );
    writeFileSync(
      join(root, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { jsx: options.jsx ?? "react" },
        include: ["src/**/*.tsx"],
      }),
    );
    callback(root, filename);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

describe.each(["curated", "upstream"])(
  "react-in-jsx-scope with a TypeScript namespace factory (%s)",
  (portedRuleMode) => {
    const lint = (
      code: string,
      project?: { build?: string; jsx?: string; otherRoot?: boolean },
    ): ReadonlyArray<string> => {
      const types: string[] = [];
      withProject(
        code,
        (root, filename) => {
          const result = runRule(reactInJsxScope, code, {
            filename,
            settings: {
              "react-doctor": {
                rootDirectory: project?.otherRoot ? join(root, "src") : root,
                portedRuleMode,
              },
            },
          });
          expect(result.parseErrors).toEqual([]);
          types.push(...result.diagnostics.map(({ nodeType }) => nodeType));
        },
        project,
      );
      return types;
    };

    it.each([
      ["named namespace fragment", source],
      [
        "direct post-namespace eager initializer",
        source.replace(render, "export const rendered = <><output /></>;"),
      ],
      [
        "post-namespace immediately invoked initializer",
        source.replace(render, "export const rendered = (() => <><output /></>)();"),
      ],
      [
        "nested callbacks allocated after the namespace",
        source.replace(
          render,
          "export const render = () => { function nested() { return <><output /></>; } return nested; };",
        ),
      ],
      [
        "erased qualified type query",
        source.replace(
          render,
          `type Paint = typeof Canvas.paint;
${render}`,
        ),
      ],
      [
        "type-only import-equals",
        source.replace(
          render,
          `import type Marker = require("./marker"); type Paint = typeof Canvas.paint;
${render}`,
        ),
      ],
      [
        "type-only import-equals makes the namespace module-private",
        source.replace("export const View", "const View") +
          '\nimport type Marker = require("./marker");',
      ],
      [
        "empty export makes the namespace module-private",
        source.replace("export const View", "const View") + "\nexport {};",
      ],
      [
        "type-only import makes the namespace module-private",
        source.replace("export const View", "const View") +
          '\nimport type { Marker } from "./marker";',
      ],
      [
        "exported arrow factory",
        source.replace(
          "export function paint(name: string | symbol, attrs: null, ...children: unknown[]) {",
          "export const paint = (name: string | symbol, attrs: null, ...children: unknown[]) => {",
        ),
      ],
      [
        "named local fragment",
        source
          .replace("Canvas.Group", "Wrapper")
          .replace(render, `const Wrapper = Symbol("wrapper");\n${render}`),
      ],
      [
        "erased lexical shadow",
        source.replace(
          "() => <><output /></>",
          "() => { type Canvas = string; return <><output /></>; }",
        ),
      ],
      [
        "caller-supplied factory",
        source.replace(
          "() => <><output /></>",
          "({ Canvas }: { Canvas: { paint(): unknown; Group: symbol } }) => <><output /></>",
        ),
      ],
    ])("accepts %s", (_, code) => {
      expect(lint(code)).toEqual([]);
    });

    it.each([
      [
        "ambient namespace",
        source.replace(
          namespace,
          "declare namespace Canvas { export function paint(): unknown; export const Group: symbol; }",
        ),
      ],
      [
        "type-only namespace",
        source.replace(
          namespace,
          "namespace Canvas { export type paint = Function; export type Group = symbol; }",
        ),
      ],
      ["private member", source.replace("export function paint", "function paint")],
      [
        "non-callable element member",
        source.replace(
          /export function paint[\s\S]+?(?=  export const Group)/,
          "export const paint = 0;\n",
        ),
      ],
      [
        "reassigned function export",
        source.replace("  export const Group", "  paint = invalidFactory;\n  export const Group"),
      ],
      ["legacy module syntax", source.replace("namespace Canvas", "module Canvas")],
      [
        "hoisted function invoked before namespace initialization",
        `${pragmas}export const rendered = View();
${namespace}
function View() { return <><output /></>; }`,
      ],
      [
        "early invocation through another hoisted function",
        `${pragmas}export const rendered = render();
${namespace}
function render() { return View(); }
function View() { return <><output /></>; }`,
      ],
      [
        "early immediately invoked callback",
        `${pragmas}export const rendered = (() => View())();
${namespace}
function View() { return <><output /></>; }`,
      ],
      [
        "nested callback inside a hoisted declaration",
        `${pragmas}export const rendered = render();
${namespace}
function render() { const draw = () => <><output /></>; return draw(); }`,
      ],
      [
        "hoisted exported default render",
        source.replace(render, "export default function View() { return <><output /></>; }"),
      ],
      [
        "hoisted function with a later call and no closed entry-point proof",
        `${pragmas}${namespace}
function View() { return <><output /></>; }
export const rendered = View();`,
      ],
      [
        "runtime import-equals alias",
        source.replace(
          render,
          `import Mutable = Canvas; Reflect.set(Mutable, "paint", undefined);
${render}`,
        ),
      ],
      [
        "qualified runtime import-equals alias",
        source.replace(
          render,
          `import Mutable = Canvas.paint;
${render}`,
        ),
      ],
      [
        "runtime export assignment",
        source.replace(render, "const View = () => <><output /></>; export = Canvas;"),
      ],
      [
        "runtime enum initializer",
        source.replace(
          render,
          `enum Alias { item = Canvas }
${render}`,
        ),
      ],
      ["external script visibility", source.replace("export const View", "const View")],
      [
        "opaque lexical evaluation",
        source.replace(
          render,
          `eval("");
${render}`,
        ),
      ],
      ["missing element member", source.replace("Canvas.paint", "Canvas.missing")],
      ["unsupported nested member", source.replace("Canvas.paint", "Canvas.sub.paint")],
      ["late namespace declaration", `${pragmas}${render}\n${namespace}`],
      ["mutable receiver", source.replace(render, `Canvas.paint = () => null;\n${render}`)],
      ["escaped receiver", source.replace(render, `remember(Canvas);\n${render}`)],
      [
        "merged namespace",
        source.replace(render, `namespace Canvas { export const Other = 1; }\n${render}`),
      ],
    ])("retains the warnings for %s", (_, code) => {
      expect(lint(code)).toEqual(["JSXOpeningFragment", "JSXIdentifier"]);
    });

    it.each([
      ["missing named fragment", source.replace("Canvas.Group", "Canvas.missing")],
      ["default React fragment", source.replace("/** @jsxFrag Canvas.Group */\n", "")],
    ])("checks %s independently from the bound element factory", (_, code) => {
      expect(lint(code)).toEqual(["JSXOpeningFragment"]);
    });

    it("retains an explicit React tag and preserves ordinary genuine React bindings", () => {
      const explicit = source.replace("<><output /></>", "<React.Fragment />");
      expect(lint(explicit)).toEqual(["JSXMemberExpression"]);
      expect(lint(explicit.replace(namespace, `import React from "react";\n${namespace}`))).toEqual(
        [],
      );
    });

    it.each([
      { build: "other-compiler" },
      { jsx: "preserve" },
      { jsx: "react-jsx" },
      { otherRoot: true },
    ])("retains the warnings when the classic TypeScript build is unproven (%o)", (project) => {
      expect(lint(source, project)).toEqual(["JSXOpeningFragment", "JSXIdentifier"]);
    });
  },
);

it("records the selected compiler inputs for namespace factory diagnostics", () => {
  withProject(source, (root, filename) => {
    const probes = collectCrossFileDependencyProbes({
      absoluteFilePath: filename,
      sourceText: source,
      ruleIds: ["react-in-jsx-scope"],
    });
    expect(probes?.contentPaths.has(join(root, "package.json"))).toBe(true);
    expect(probes?.contentPaths.has(join(root, "tsconfig.json"))).toBe(true);
  });
});
