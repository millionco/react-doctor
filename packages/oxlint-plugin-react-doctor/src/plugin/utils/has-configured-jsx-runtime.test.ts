import { expect, it } from "vite-plus/test";
import { hasConfiguredJsxRuntimeInManifest } from "./has-configured-jsx-runtime.js";

const selectsRuntime = (build: string): boolean =>
  hasConfiguredJsxRuntimeInManifest(JSON.stringify({ scripts: { build } }));

it.each([
  "esbuild src/Panel.tsx --jsx=automatic --jsx-import-source=local-jsx",
  "node ./node_modules/typescript/bin/tsc --jsx react --jsxFactory duplicate",
  '"./tools with spaces/node_modules/.bin/tsc" -p config/alternate.json',
  "node ./node_modules/typescript/lib/tsc.js -b config/",
  'vite "--config" tools/ui-build.mjs',
  "npm run compile -- --jsxFactory duplicate",
  "node ./node_modules/esbuild/bin/esbuild --tsconfig=config/alternate.json",
  'esbuild --tsconfig-raw=\'{"compilerOptions":{"jsxImportSource":"local|jsx"}}\' src/Panel.tsx',
  "echo start && ./node_modules/.bin/babel src --config-file ./compiler.json",
])("retains the warning when a build selects JSX via %s", (script) => {
  expect(selectsRuntime(script)).toBe(true);
});

it.each([
  "tsc --noEmit",
  "esbuild src/Panel.tsx --bundle --minify",
  "npm run compile -- --minify",
  "alpha --project config/unrelated.json && tsc --noEmit",
  "babel-tools --plugins unrelated",
  "vite --host",
])("leaves an ordinary script eligible: %s", (script) => {
  expect(selectsRuntime(script)).toBe(false);
});
