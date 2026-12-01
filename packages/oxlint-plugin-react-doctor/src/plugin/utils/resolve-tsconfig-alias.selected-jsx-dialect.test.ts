import * as fs from "node:fs";
import os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import {
  CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS,
  TSCONFIG_EXTENDS_MAX_DEPTH,
} from "../constants/thresholds.js";
import { captureCrossFileProbes } from "./cross-file-probe-recorder.js";
import {
  getSelectedReactJsxConfiguration,
  hasStandardReactJsxConfiguration,
  resetTsconfigAliasCaches,
} from "./resolve-tsconfig-alias.js";
const getSelectedReactJsxDialect = (...args: Parameters<typeof getSelectedReactJsxConfiguration>) =>
  getSelectedReactJsxConfiguration(...args).dialect;

let directory: string;

const write = (relativePath: string, source: string): string => {
  const filename = path.join(directory, relativePath);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, source);
  return filename;
};

const writeOptions = (relativePath: string, options: Record<string, unknown>): string =>
  write(relativePath, JSON.stringify({ compilerOptions: options }));

beforeEach(() => {
  directory = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "selected-jsx-dialect-")),
  );
  resetTsconfigAliasCaches();
});

afterEach(() => {
  fs.rmSync(directory, { recursive: true, force: true });
});

it.each([
  ["react-jsx", "automatic", true],
  ["react-jsxdev", "automatic", true],
  ["react", "classic", true],
  ["preserve", "unknown", true],
  ["react-native", "unknown", false],
  [undefined, "unknown", true],
] as const)(
  "classifies JSX option %s without changing the signed helper",
  (jsx, dialect, legacy) => {
    const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
    writeOptions("tsconfig.json", { jsx });
    expect(getSelectedReactJsxDialect(file)).toBe(dialect);
    expect(hasStandardReactJsxConfiguration(file)).toBe(legacy);
  },
);

it("requires present, absolute JSX source and a project that declares a mode", () => {
  const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
  expect(getSelectedReactJsxDialect(file, directory)).toBe("unknown");
  writeOptions("tsconfig.json", { jsx: "react-jsx" });
  expect(getSelectedReactJsxDialect(undefined)).toBe("unknown");
  expect(getSelectedReactJsxDialect("src/Panel.tsx")).toBe("unknown");
  expect(getSelectedReactJsxDialect(path.join(directory, "absent.tsx"))).toBe("unknown");
  expect(getSelectedReactJsxDialect(file, path.join(directory, "other"))).toBe("unknown");
});

it("inherits a JSONC TypeScript config across a Git boundary in a live scan", () => {
  const file = write("nested/repo/src/Panel.tsx", "export const Panel = () => <output />;\n");
  fs.mkdirSync(path.join(directory, "nested/repo/.git"));
  const ancestor = write(
    "tsconfig.json",
    '{ // project options\n"compilerOptions": { "jsx": "react-jsx", }, }',
  );
  expect(getSelectedReactJsxDialect(file)).toBe("automatic");
  expect(getSelectedReactJsxDialect(file, path.join(directory, "nested/repo"))).toBe("unknown");
  expect(getSelectedReactJsxDialect(file, undefined, new Set([ancestor]))).toBe("unknown");
});

it("honors exact selected-base omissions among competing nearby configs", () => {
  const file = write("repo/src/Panel.tsx", "export const Panel = () => <output />;\n");
  const root = path.join(directory, "repo");
  writeOptions("repo/tsconfig.json", { jsx: "react-jsx" });
  const omitted = writeOptions("repo/src/tsconfig.json", { jsx: "react" });
  expect(getSelectedReactJsxDialect(file, root)).toBe("unknown");
  expect(getSelectedReactJsxDialect(file, root, new Set([omitted]))).toBe("automatic");
  expect(getSelectedReactJsxDialect(file, root, new Set(["src/tsconfig.json"]))).toBe("unknown");
});

it("requires one nearest config and agrees across present ancestor configs", () => {
  const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
  writeOptions("src/tsconfig.json", { jsx: "react-jsx" });
  writeOptions("tsconfig.json", { jsx: "react-jsxdev" });
  expect(getSelectedReactJsxDialect(file, directory)).toBe("automatic");
  writeOptions("src/jsconfig.json", { jsx: "react-jsx" });
  expect(getSelectedReactJsxDialect(file, directory)).toBe("unknown");
});

it("resolves bounded, relative JSONC extends and gives the child mode precedence", () => {
  const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
  const base = write(
    "config/build/jsx.json",
    '{ /* stock */ "compilerOptions": {"jsx": "react-jsx",} }',
  );
  write("config/base.json", '{"extends":"./build/jsx.json"}');
  write("tsconfig.json", '{"extends":"./config/base.json"}');
  expect(getSelectedReactJsxDialect(file, directory)).toBe("automatic");
  expect(getSelectedReactJsxDialect(file, directory, new Set([base]))).toBe("unknown");
  write("tsconfig.json", '{"extends":"./config/base.json","compilerOptions":{"jsx":"react"}}');
  expect(getSelectedReactJsxDialect(file, directory)).toBe("classic");
});

it("refuses an extends target outside the selected tree and the same remap in a parent", () => {
  const file = write("repo/src/Panel.tsx", "export const Panel = () => <output />;\n");
  const root = path.join(directory, "repo");
  write("repo/tsconfig.json", '{"extends":"../child/base.json"}');
  writeOptions("child/base.json", { jsx: "react-jsx" });
  expect(getSelectedReactJsxDialect(file)).toBe("automatic");
  expect(getSelectedReactJsxDialect(file, root)).toBe("unknown");
  writeOptions("child/base.json", { jsx: "react-jsx", paths: { "react/*": ["./other/*"] } });
  expect(getSelectedReactJsxDialect(file)).toBe("unknown");
});

it.each([
  { jsxImportSource: "another-runtime" },
  { jsxFactory: "ambient.createElement" },
  { jsxFragmentFactory: "ambient.Fragment" },
  { paths: { "react/jsx-dev-runtime": ["./test-dev-runtime.ts"] } },
  { paths: { "": [] } },
  { baseUrl: "." },
  { moduleSuffixes: [".custom", ""] },
  { customConditions: ["react-server"] },
] satisfies Record<string, unknown>[])("refuses configured resolver ambiguity %j", (options) => {
  const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
  writeOptions("tsconfig.json", { jsx: "react-jsx", ...options });
  expect(getSelectedReactJsxDialect(file, directory)).toBe("unknown");
});

it.each([
  '{"extends":["./first.json", "./second.json"],"compilerOptions":{"jsx":"react-jsx"}}',
  '{"extends":"./missing.json","compilerOptions":{"jsx":"react-jsx"}}',
  '{"extends":"stock-package/tsconfig.json","compilerOptions":{"jsx":"react-jsx"}}',
  '{"extends":"./tsconfig.json","compilerOptions":{"jsx":"react-jsx"}}',
  '{"references":[],"compilerOptions":{"jsx":"react-jsx"}}',
  '{"compilerOptions":["react-jsx"]}',
  '{"compilerOptions":{"jsx":"react-jsx"}} /* unterminated',
])("refuses open, malformed, or cyclic compiler inputs %s", (config) => {
  const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
  write("tsconfig.json", config);
  expect(getSelectedReactJsxDialect(file, directory)).toBe("unknown");
});

it("retains probes across a same-process nearer config add/edit/omit and extends read", () => {
  const file = write("src/Panel.tsx", "export const Panel = () => <output />;\n");
  const nearer = path.join(directory, "src/tsconfig.json");
  const inherited = writeOptions("settings/react.json", { jsx: "react-jsx" });
  write("tsconfig.json", '{"extends":"./settings/react.json"}');
  const read = (omitted?: ReadonlySet<string>) =>
    captureCrossFileProbes(() => getSelectedReactJsxDialect(file, directory, omitted));
  const before = read();
  expect(before.value).toBe("automatic");
  expect(before.trace.existencePaths.has(nearer)).toBe(true);
  expect(before.trace.contentPaths.has(nearer)).toBe(true);
  expect(before.trace.directoryPaths.has(path.dirname(nearer))).toBe(true);
  expect(before.trace.contentPaths.has(inherited)).toBe(true);
  expect(before.trace.realpathPaths.has(inherited)).toBe(true);
  writeOptions("src/tsconfig.json", { jsx: "react" });
  expect(read().value).toBe("unknown");
  expect(read(new Set([nearer])).value).toBe("automatic");
  expect(read(new Set([nearer])).trace.contentPaths.has(nearer)).toBe(false);
  fs.rmSync(nearer);
  fs.symlinkSync("missing.json", nearer);
  expect(read().value).toBe("unknown");
  fs.rmSync(nearer);
  expect(read().value).toBe("automatic");
});

it("bounds ancestor and extends walks", () => {
  writeOptions("tsconfig.json", { jsx: "react-jsx" });
  const depth = Array.from({ length: CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS }, () => "deep");
  const file = write([...depth, "Panel.tsx"].join("/"), "export const Panel = () => <output />;\n");
  expect(getSelectedReactJsxDialect(file, directory)).toBe("unknown");
  const shallow = write("Panel.tsx", "export const Panel = () => <output />;\n");
  write("tsconfig.json", '{"extends":"./extended-0.json"}');
  for (let level = 0; level < TSCONFIG_EXTENDS_MAX_DEPTH; level++) {
    write(`extended-${level}.json`, JSON.stringify({ extends: `./extended-${level + 1}.json` }));
  }
  writeOptions(`extended-${TSCONFIG_EXTENDS_MAX_DEPTH}.json`, { jsx: "react-jsx" });
  expect(getSelectedReactJsxDialect(shallow, directory)).toBe("unknown");
});

it("attests exactly the inherited JSON files including extensionless references", () => {
  const file = write("src/Panel.tsx", "export const Panel = () => <div />;");
  const primary = write("tsconfig.json", '{"extends":"./tsconfig.base"}');
  const base = write("tsconfig.base.json", '{"extends":"./config/stock"}');
  const leaf = writeOptions("config/stock.json", { jsx: "react-jsx" });
  writeOptions("tsconfig.build.json", { jsx: "react-jsx" });
  const selected = getSelectedReactJsxConfiguration(file, directory);
  expect(selected.dialect).toBe("automatic");
  expect(selected.verifiedCompilerConfigs).toEqual(new Set([primary, base, leaf]));
});
