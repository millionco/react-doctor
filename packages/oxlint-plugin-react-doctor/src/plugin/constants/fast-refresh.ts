export const FAST_REFRESH_CONFIG_FILENAMES = [
  "vite.config.ts",
  "vite.config.mts",
  "vite.config.cts",
  "vite.config.js",
  "vite.config.mjs",
  "vite.config.cjs",
  "webpack.config.ts",
  "webpack.config.js",
  "webpack.config.mjs",
  "webpack.config.cjs",
  "rsbuild.config.ts",
  "rsbuild.config.js",
  "rspack.config.ts",
  "rspack.config.js",
] as const;

export const RUNTIME_BUILD_CONFIG_FILENAMES = [
  ...FAST_REFRESH_CONFIG_FILENAMES,
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "rollup.config.cjs",
  "rollup.config.js",
  "rollup.config.mjs",
  "rollup.config.ts",
] as const;

export const REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES = [
  "babel.config.json",
  "babel.config.js",
  "babel.config.cjs",
  "babel.config.mjs",
  "babel.config.cts",
  ".babelrc",
  ".babelrc.json",
  ".babelrc.js",
  ".babelrc.cjs",
  ".babelrc.mjs",
  ".babelrc.cts",
  ".swcrc",
  ".parcelrc",
] as const;

export const MINIMUM_FAST_REFRESH_VERSIONS = {
  dumi: { major: 2, minor: 0 },
  expo: { major: 36, minor: 0 },
  gatsby: { major: 2, minor: 31 },
  next: { major: 9, minor: 4 },
  parcel: { major: 2, minor: 0 },
  reactForGatsbyTwo: { major: 17, minor: 0 },
  reactNative: { major: 0, minor: 61 },
  reactScripts: { major: 4, minor: 0 },
  storybookReact: { major: 6, minor: 1 },
} as const;
