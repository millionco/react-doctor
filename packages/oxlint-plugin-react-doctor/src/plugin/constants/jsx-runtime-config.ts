import { FAST_REFRESH_CONFIG_FILENAMES } from "./fast-refresh.js";

export const JSX_COMPILER_CONFIG_FILENAMES = [
  "tsconfig.json",
  "tsconfig.app.json",
  "tsconfig.base.json",
  "tsconfig.build.json",
  "jsconfig.json",
] as const;

export const JSX_BUILD_CONFIG_FILENAMES = [
  ...FAST_REFRESH_CONFIG_FILENAMES,
  "babel.config.js",
  "babel.config.cjs",
  "babel.config.mjs",
  "babel.config.json",
  "babel.config.cts",
  "babel.config.ts",
  "babel.config.mts",
  ".babelrc",
  ".babelrc.js",
  ".babelrc.cjs",
  ".babelrc.mjs",
  ".babelrc.json",
  ".babelrc.cts",
  ".babelrc.ts",
  ".babelrc.mts",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "rollup.config.cjs",
  "rollup.config.js",
  "rollup.config.mjs",
  "rollup.config.ts",
  ".swcrc",
] as const;

export const JSX_COMPILER_MANIFEST_FILENAME = "package.json";

export const JSX_RUNTIME_CONFIG_FILENAMES: ReadonlySet<string> = new Set([
  ...JSX_COMPILER_CONFIG_FILENAMES,
  ...JSX_BUILD_CONFIG_FILENAMES,
  JSX_COMPILER_MANIFEST_FILENAME,
]);

export const UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME = ".react-doctor-unverified-jsx-config";
