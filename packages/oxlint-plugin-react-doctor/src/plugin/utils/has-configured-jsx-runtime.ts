import * as fs from "node:fs";
import * as path from "node:path";
import { getReactDoctorOptionalStringArraySetting } from "./get-react-doctor-setting.js";
import type { RuleContext } from "./rule-context.js";
import {
  JSX_BUILD_CONFIG_FILENAMES,
  JSX_COMPILER_CONFIG_FILENAMES,
  JSX_COMPILER_MANIFEST_FILENAME,
  UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME,
} from "../constants/jsx-runtime-config.js";
import {
  CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS,
  CROSS_FILE_PARSE_MAX_BYTES,
} from "../constants/thresholds.js";
import { recordContentProbe, recordExistenceProbe } from "./cross-file-probe-recorder.js";
import { isPathInside } from "./is-path-inside.js";
import { hasConfiguredJsxRuntimeInTsconfig } from "./resolve-tsconfig-alias.js";

const BABEL_COMPILER_FLAGS: ReadonlySet<string> = new Set([
  "--config-file",
  "--presets",
  "--plugins",
]);
const TYPESCRIPT_COMPILER_FLAGS: ReadonlySet<string> = new Set([
  "--project",
  "-p",
  "--build",
  "-b",
  "--jsx",
  "--jsximportsource",
  "--jsxfragmentfactory",
  "--jsxfactory",
]);

const maySelectAlternateJsxCompiler = (script: string): boolean =>
  script.split(/[;&|\n]/).some((command) => {
    const tokens = command.trim().split(/\s+/);
    const hasBabel = tokens.includes("babel");
    const hasTypeScript = tokens.includes("tsc");
    return (
      (hasBabel || hasTypeScript) &&
      tokens.some((token) => {
        const flag = token.split("=", 1)[0];
        return (
          (hasBabel && BABEL_COMPILER_FLAGS.has(flag)) ||
          (hasTypeScript && TYPESCRIPT_COMPILER_FLAGS.has(flag.toLowerCase()))
        );
      })
    );
  });

const JSX_MODULE_SPECIFIERS: ReadonlySet<string> = new Set([
  "react",
  "react/*",
  "react/**",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react/jsx-runtime.js",
  "react/jsx-dev-runtime.js",
  "*",
  "**",
]);
const REACT_REPLACEMENT_SPECIFIER = /^(?:[a-z][a-z\d+.-]*:|(?:\.{1,2}|~)?[/\\]|[^/\s]+[/\\])/i;
const REACT_OVERRIDE_SELECTOR = /(?:^|[/>])react(?:$|@)/;

const isManifestRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasJsxModuleAlias = (aliases: unknown): boolean =>
  isManifestRecord(aliases) && Object.keys(aliases).some((key) => JSX_MODULE_SPECIFIERS.has(key));

const hasReactPackageOverride = (overrides: unknown): boolean => {
  if (!isManifestRecord(overrides)) return false;
  const pending = [overrides];
  for (let index = 0; index < pending.length; index++) {
    for (const [selector, value] of Object.entries(pending[index])) {
      if (REACT_OVERRIDE_SELECTOR.test(selector.trim())) return true;
      if (isManifestRecord(value)) pending.push(value);
    }
  }
  return false;
};

const hasReactProviderOverride = (manifest: Record<string, unknown>): boolean =>
  (manifest.name === "react" && Object.hasOwn(manifest, "exports")) ||
  hasJsxModuleAlias(manifest.alias) ||
  hasJsxModuleAlias(manifest.browser) ||
  hasReactPackageOverride(manifest.overrides) ||
  hasReactPackageOverride(manifest.resolutions) ||
  (isManifestRecord(manifest.pnpm) && hasReactPackageOverride(manifest.pnpm.overrides)) ||
  [
    manifest.dependencies,
    manifest.devDependencies,
    manifest.optionalDependencies,
    manifest.peerDependencies,
  ].some((dependencies) => {
    if (!isManifestRecord(dependencies) || !Object.hasOwn(dependencies, "react")) return false;
    const version = dependencies.react;
    return typeof version !== "string" || REACT_REPLACEMENT_SPECIFIER.test(version.trim());
  });

export const hasConfiguredJsxRuntimeInManifest = (source: string): boolean => {
  if (source.length > CROSS_FILE_PARSE_MAX_BYTES) return true;
  try {
    const manifest: unknown = JSON.parse(source);
    if (!isManifestRecord(manifest)) return true;
    if (Object.hasOwn(manifest, "babel") || hasReactProviderOverride(manifest)) return true;
    if (!("scripts" in manifest)) return false;
    const scripts = manifest.scripts;
    if (typeof scripts !== "object" || scripts === null || Array.isArray(scripts)) return true;
    return Object.values(scripts).some(
      (script) => typeof script !== "string" || maySelectAlternateJsxCompiler(script),
    );
  } catch {
    return true;
  }
};

export const mayNeedJsxRuntimeConfiguration = (source: string): boolean =>
  source.includes("<") && (source.includes("map") || source.includes("\\u"));

const hasConfiguredJsxRuntimeFiles = (directory: string): boolean => {
  const unverifiedSnapshot = path.join(directory, UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME);
  recordExistenceProbe(unverifiedSnapshot);
  if (fs.statSync(unverifiedSnapshot, { throwIfNoEntry: false })) return true;
  for (const name of JSX_BUILD_CONFIG_FILENAMES) {
    const config = path.join(directory, name);
    recordExistenceProbe(config);
    if (fs.statSync(config, { throwIfNoEntry: false })) return true;
  }
  for (const name of JSX_COMPILER_CONFIG_FILENAMES) {
    const config = path.join(directory, name);
    recordContentProbe(config);
    recordExistenceProbe(config);
    const stat = fs.statSync(config, { throwIfNoEntry: false });
    if (
      stat &&
      (!stat.isFile() ||
        stat.size > CROSS_FILE_PARSE_MAX_BYTES ||
        hasConfiguredJsxRuntimeInTsconfig(config))
    )
      return true;
  }
  const manifest = path.join(directory, JSX_COMPILER_MANIFEST_FILENAME);
  recordExistenceProbe(manifest);
  recordContentProbe(manifest);
  const manifestStat = fs.statSync(manifest, { throwIfNoEntry: false });
  if (
    manifestStat &&
    (!manifestStat.isFile() ||
      manifestStat.size > CROSS_FILE_PARSE_MAX_BYTES ||
      hasConfiguredJsxRuntimeInManifest(fs.readFileSync(manifest, "utf8")))
  )
    return true;
  return false;
};

const hasConfiguredJsxRuntimeInDirectory = (
  initialDirectory: string,
  configuredByDirectory?: Map<string, boolean>,
  searchRoot?: string,
): boolean => {
  if (searchRoot !== undefined && !isPathInside(initialDirectory, searchRoot)) return true;
  let directory = initialDirectory;
  try {
    for (let level = 0; level < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; level++) {
      const configured =
        configuredByDirectory?.get(directory) ?? hasConfiguredJsxRuntimeFiles(directory);
      configuredByDirectory?.set(directory, configured);
      if (configured) return true;
      if (directory === searchRoot) return false;
      const parent = path.dirname(directory);
      if (parent === directory) return searchRoot !== undefined;
      directory = parent;
    }
  } catch {
    return true;
  }
  return true;
};

export const hasConfiguredJsxRuntime = (filename: string | undefined): boolean =>
  !filename ||
  !path.isAbsolute(filename) ||
  hasConfiguredJsxRuntimeInDirectory(path.dirname(filename));

export const hasConfiguredJsxRuntimeAbove = (directory: string): boolean => {
  try {
    const lexicalRoot = path.resolve(directory);
    const roots = new Set([lexicalRoot, fs.realpathSync(lexicalRoot)]);
    return [...roots].some((root) => {
      const parent = path.dirname(root);
      return parent !== root && hasConfiguredJsxRuntimeInDirectory(parent);
    });
  } catch {
    return true;
  }
};

export const JSX_RUNTIME_STOCK_DIRECTORIES_SETTING = "jsxRuntimeStockDirectories";

export interface JsxRuntimeDirectoryDecision {
  readonly directory: string;
  readonly stock: boolean;
}

export type JsxRuntimeConfigSnapshot = ReadonlyArray<JsxRuntimeDirectoryDecision>;

export const canContainJsx = (filename: string): boolean => /\.[cm]?[jt]sx?$/i.test(filename);

export const captureJsxRuntimeConfigSnapshot = (
  rootDirectory: string,
  filenames: ReadonlyArray<string>,
  jsxRuntimeConfigRoot?: string,
): JsxRuntimeConfigSnapshot => {
  const directories = new Set<string>();
  for (const filename of filenames) {
    if (canContainJsx(filename))
      directories.add(path.dirname(path.resolve(rootDirectory, filename)));
  }
  const configuredByDirectory = new Map<string, boolean>();
  const searchRoot =
    jsxRuntimeConfigRoot === undefined ? undefined : path.resolve(jsxRuntimeConfigRoot);
  return [...directories].sort().map((directory) => ({
    directory,
    stock: !hasConfiguredJsxRuntimeInDirectory(directory, configuredByDirectory, searchRoot),
  }));
};

export const isCurrentJsxRuntimeConfigSnapshot = (snapshot: JsxRuntimeConfigSnapshot): boolean => {
  const configuredByDirectory = new Map<string, boolean>();
  return snapshot.every(
    ({ directory, stock }) =>
      hasConfiguredJsxRuntimeInDirectory(directory, configuredByDirectory) !== stock,
  );
};

export const hasStockJsxRuntime = (context: RuleContext): boolean => {
  const stockDirectories = getReactDoctorOptionalStringArraySetting(
    context.settings,
    JSX_RUNTIME_STOCK_DIRECTORIES_SETTING,
  );
  // Independent Oxlint and ESLint invocations do not have Core's snapshot.
  if (stockDirectories === undefined) return !hasConfiguredJsxRuntime(context.filename);
  return Boolean(
    context.filename &&
    path.isAbsolute(context.filename) &&
    stockDirectories.includes(path.dirname(context.filename)),
  );
};
