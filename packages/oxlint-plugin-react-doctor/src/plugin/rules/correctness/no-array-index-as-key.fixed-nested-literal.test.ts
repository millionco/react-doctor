import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

const base = `const entries = [
  { title: "February", changes: ["Updated the menu", "Added controls"] },
  { title: "January", changes: ["Added the menu"] },
];
const Changes = () => (
  <section>
    {entries.map(({ title, changes }) => (
      <article key={title}>
        <h2>{title}</h2>
        {changes.map((change, index) => <p key={index}>{change}</p>)}
      </article>
    ))}
  </section>
);
export function App() { return <Changes />; }
`;

const cases = [
  { name: "fixed literal arrays under unique outer keys", source: base, reportsInner: false },
  {
    name: "fixed numeric and text entries under fixed outer index",
    source: base
      .replace("entries.map(({ title, changes })", "entries.map(({ title, changes }, row)")
      .replace("key={title}", "key={row}")
      .replace('"Added the menu"', "2024"),
    reportsInner: false,
  },
  {
    name: "destructured field alias",
    source: base
      .replace("title, changes })", "title, changes: messages })")
      .replace("changes.map(", "messages.map("),
    reportsInner: false,
  },
  {
    name: "outer key coercion gives two rows the same key",
    source: base.replace('"February"', '"9"').replace('"January"', "9"),
    reportsInner: true,
  },
  {
    name: "opaque parent can switch the sibling key pool",
    source: base
      .replace("<article key={title}>", "<Switch key={title}>")
      .replace("</article>", "</Switch>"),
    reportsInner: true,
  },
  {
    name: "dynamic children share the outer key pool",
    source: base.replace("<section>", "<section>{extraChildren}"),
    reportsInner: true,
  },
  {
    name: "the mapped array can escape",
    source: base.replace("<h2>{title}</h2>", "<h2>{inspect(changes)}</h2>"),
    reportsInner: true,
  },
  {
    name: "a nested entry comes from outside the fixed records",
    source: base.replace('"Added the menu"', "dynamicText"),
    reportsInner: true,
  },
  {
    name: "a record uses a getter",
    source: base.replace(
      'changes: ["Added the menu"]',
      'get changes() { return ["Added the menu"]; }',
    ),
    reportsInner: true,
  },
  {
    name: "a record repeats its array field",
    source: base.replace('title: "January",', 'title: "January", changes: [],'),
    reportsInner: true,
  },
  {
    name: "a JSX alias can reassign keys",
    source: "/* @jsxImportSource custom-jsx */\n" + base,
    reportsInner: true,
  },
  {
    name: "a lowercase JSX pragma can select an alternate runtime",
    source: "/** @jsximportsource custom-jsx */\n" + base,
    reportsInner: true,
  },
  {
    name: "an uppercase JSX pragma can select an alternate runtime",
    source: "/** @JSXIMPORTSOURCE custom-jsx */\n" + base,
    reportsInner: true,
  },
  {
    name: "array mapper is replaced",
    source: "Array.prototype.map = customMap;\n" + base,
    reportsInner: true,
  },
  {
    name: "outer host can replace a native child tag",
    source: base.replace("<section>", '<section is="alternate-layout">'),
    reportsInner: true,
  },
  {
    name: "inner key can be overwritten by a JSX spread",
    source: base.replace("<p key={index}>", "<p key={index} {...attributes}>"),
    reportsInner: true,
  },
];

describe("fixed nested literal list keys", () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-jsx-options-"));
  afterAll(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const filename = path.join(temporary, "fixture.tsx");
  it.each(cases)("$name", ({ source, reportsInner }) => {
    const result = runRule(noArrayIndexAsKey, source, { filename });
    expect(result.parseErrors).toEqual([]);
    const reports = result.diagnostics.filter((diagnostic) =>
      diagnostic.message.endsWith('array index "index".'),
    );
    expect(reports).toHaveLength(reportsInner ? 1 : 0);
  });

  it.each([
    ["tsconfig.json", '{"compilerOptions":{"jsxImportSource":"other-jsx"}}', 1],
    ["tsconfig.app.json", '{"extends":"./missing-options.json"}', 1],
    ["tsconfig.build.json", '{"references":[{"path":"./another-project"}]}', 1],
    ["tsconfig.base.json", '{"compilerOptions":{"baseUrl":"./packages"}}', 1],
    ["tsconfig.json", '{"compilerOptions":{"jsx":"react-jsx"}}', 0],
    [".babelrc.cts", "unknown config", 1],
    ["babel.config.mts", "export default {}", 1],
    ["package.json", '{"name":"ordinary-project"}', 0],
    ["package.json", '{"dependencies":{"react":"^19.2.5"}}', 0],
    ["package.json", '{"dependencies":{"react":"npm:alternate-jsx@1.0.0"}}', 1],
    ["package.json", '{"optionalDependencies":{"react":"file:./local-renderer"}}', 1],
    ["package.json", '{"peerDependencies":{"react":"workspace:*"}}', 1],
    ["package.json", '{"browser":{"react/jsx-runtime":false}}', 1],
    ["package.json", '{"alias":{"react/*":"alternate-jsx"}}', 1],
    ["package.json", '{"alias":{"react/jsx-dev-runtime":"alternate-jsx/dev"}}', 1],
    ["package.json", '{"name":"react","exports":{"./jsx-runtime":"./local.js"}}', 1],
    ["package.json", '{"resolutions":{"**/react":"npm:alternate-jsx@1.0.0"}}', 1],
    ["package.json", '{"overrides":{"some-package":{"react":"file:./local-renderer"}}}', 1],
    ["package.json", '{"pnpm":{"overrides":{"some-package>react":"workspace:*"}}}', 1],
    ["package.json", '{"browser":{"lodash":"./shim.js"},"overrides":{"react-query":"^5"}}', 0],
    [
      "package.json",
      '{"babel":{"presets":[["@babel/preset-react",{"importSource":"other-jsx"}]]}}',
      1,
    ],
    ["package.json", '{"scripts":{"compile":"babel src --config-file ./options.json"}}', 1],
    ["package.json", '{"scripts":{"compile":"tsc --jsxImportSource other-jsx"}}', 1],
    ["package.json", '{"scripts":{"compile":"tsc -p ./options.json"}}', 1],
    ["package.json", '{"scripts":{"build":"tsc -b ./options.json"}}', 1],
    ["package.json", '{"scripts":{"build":"tsc --build ./options.json"}}', 1],
    ["package.json", '{"scripts":{"test":"vitest --project browser"}}', 0],
    ["package.json", '{"babel":', 1],
    [".react-doctor-unverified-jsx-config", "", 1],
  ])("uses ancestor JSX config %s", (configName, content, expected) => {
    const project = fs.mkdtempSync(path.join(temporary, "project-"));
    const sourceDirectory = path.join(project, "src");
    fs.mkdirSync(sourceDirectory);
    fs.writeFileSync(path.join(project, configName), content);
    const result = runRule(noArrayIndexAsKey, base, {
      filename: path.join(sourceDirectory, "app.tsx"),
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});
