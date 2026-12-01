import * as fs from "node:fs";
import * as path from "node:path";
import {
  FAST_REFRESH_CONFIG_FILENAMES,
  REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  REACT_TEST_PROVIDER_CONFIG_FILENAMES,
  RUNTIME_BUILD_CONFIG_FILENAMES,
} from "../constants/fast-refresh.js";
import { CROSS_FILE_PARSE_MAX_BYTES } from "../constants/thresholds.js";
import { recordContentProbe, recordExistenceProbe } from "./cross-file-probe-recorder.js";
import {
  findNearestPackageDirectory,
  readPackageManifest,
} from "./read-nearest-package-manifest.js";
import { hasConfiguredTsconfigImportResolution } from "./resolve-tsconfig-alias.js";

const VITE_CONFIG_FILENAMES = FAST_REFRESH_CONFIG_FILENAMES.filter((name) =>
  name.startsWith("vite."),
);
const REACT_RUNTIME_CONFIG_FILENAMES = [
  ...RUNTIME_BUILD_CONFIG_FILENAMES,
  ...REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
];
const REACT_REPLACEMENT_SPECIFIER =
  /^(?:[a-z][a-z\d+.-]*:|(?:\.{1,2})?[/\\]|[\w.-]+\/[\w.-]+(?:#|$))/i;
const VITE_CONFIG_SCRIPT = /\bvite\b[^\r\n]*\s(?:--config|-c)(?:\s|=)/;
const WORKSPACE_OVERRIDES_KEY = /(?:^|[,{\n])[ \t]*(?:overrides|"overrides"|'overrides')[ \t]*:/;
const RUNTIME_BUILD_CONFIG_SCRIPT =
  /\b(?:rollup|webpack|rspack|rsbuild)\b[^\r\n]*\s(?:--config|-c)(?:\s|=|$)/;
const TEST_PROVIDER_CONFIG_SCRIPT =
  /\b(?:vitest|jest)\b[^\r\n]*\s(?:--config|-c|--workspace|--root|--rootDir|--projects)(?:\s|=|$)/;
const WORKSPACE_PROVIDER_KEY =
  /(?:^|[,{\n])[ \t]*(?:"|')?(?:overrides|patchedDependencies)(?:"|')?[ \t]*:/;

const isNonemptyMap = (value: unknown): boolean =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length > 0;

const hasWorkspaceOverrides = (directory: string, checkPatches: boolean): boolean => {
  const filename = path.join(directory, "pnpm-workspace.yaml");
  recordContentProbe(filename);
  try {
    const stat = fs.statSync(filename, { throwIfNoEntry: false });
    if (stat === undefined || !stat.isFile()) return false;
    return (
      stat.size > CROSS_FILE_PARSE_MAX_BYTES ||
      (checkPatches ? WORKSPACE_PROVIDER_KEY : WORKSPACE_OVERRIDES_KEY).test(
        fs.readFileSync(filename, "utf8").trimStart(),
      )
    );
  } catch {
    return true;
  }
};

const hasManifestOverride = (
  directory: string,
  additionalSource: string | undefined,
  checkTestProviders: boolean,
): boolean => {
  const manifest = readPackageManifest(directory);
  const pnpm = manifest?.pnpm;
  const checkSelfReference = additionalSource !== undefined;
  const packageNames = additionalSource === "react-dom/client" ? ["react", "react-dom"] : ["react"];
  const dependencies = [
    manifest?.dependencies,
    manifest?.devDependencies,
    manifest?.optionalDependencies,
    manifest?.peerDependencies,
  ];
  return (
    (checkSelfReference &&
      typeof manifest?.name === "string" &&
      packageNames.includes(manifest.name) &&
      manifest.exports !== undefined) ||
    [manifest?.browser, manifest?.overrides, manifest?.resolutions].some(isNonemptyMap) ||
    (checkTestProviders && [manifest?.jest, manifest?.vitest].some(isNonemptyMap)) ||
    (additionalSource === "react" &&
      [manifest?.alias, manifest?.babel, manifest?.source].some(isNonemptyMap)) ||
    (typeof pnpm === "object" &&
      pnpm !== null &&
      (("overrides" in pnpm && isNonemptyMap(pnpm.overrides)) ||
        (checkSelfReference &&
          "patchedDependencies" in pnpm &&
          isNonemptyMap(pnpm.patchedDependencies)))) ||
    dependencies.some((entries) =>
      packageNames.some((name) => {
        const dependency = entries?.[name];
        return (
          typeof dependency === "string" && REACT_REPLACEMENT_SPECIFIER.test(dependency.trim())
        );
      }),
    ) ||
    Object.values(manifest?.scripts ?? {}).some(
      (script) =>
        typeof script === "string" &&
        (VITE_CONFIG_SCRIPT.test(script) ||
          (checkSelfReference && RUNTIME_BUILD_CONFIG_SCRIPT.test(script)) ||
          (checkTestProviders && TEST_PROVIDER_CONFIG_SCRIPT.test(script))),
    )
  );
};

export const hasConfiguredReactImportOverride = (
  filename: string | undefined,
  additionalSource?: string,
  checkJsxFactory = false,
  checkTestProviders = false,
): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  const packageDirectory = findNearestPackageDirectory(filename);
  if (!packageDirectory) return false;
  // HACK: a Vite config may replace React through its resolver without changing the import.
  const runtimeFilenames =
    additionalSource === "react"
      ? REACT_RUNTIME_CONFIG_FILENAMES
      : additionalSource
        ? RUNTIME_BUILD_CONFIG_FILENAMES
        : VITE_CONFIG_FILENAMES;
  const configFilenames = checkTestProviders
    ? [...runtimeFilenames, ...REACT_TEST_PROVIDER_CONFIG_FILENAMES]
    : runtimeFilenames;
  let directory = additionalSource === undefined ? packageDirectory : path.dirname(filename);
  while (true) {
    if (
      hasConfiguredTsconfigImportResolution(directory, "react", checkJsxFactory) ||
      (checkJsxFactory &&
        (hasConfiguredTsconfigImportResolution(directory, "react/jsx-runtime") ||
          hasConfiguredTsconfigImportResolution(directory, "react/jsx-dev-runtime"))) ||
      (additionalSource !== undefined &&
        additionalSource !== "react" &&
        hasConfiguredTsconfigImportResolution(directory, additionalSource)) ||
      hasManifestOverride(directory, additionalSource, checkTestProviders) ||
      hasWorkspaceOverrides(directory, additionalSource !== undefined) ||
      configFilenames.some((name) => {
        const configPath = path.join(directory, name);
        recordExistenceProbe(configPath);
        return fs.existsSync(configPath);
      })
    ) {
      return true;
    }
    const parent = path.dirname(directory);
    if (parent === directory) return false;
    const repositoryBoundary = path.join(directory, ".git");
    recordExistenceProbe(repositoryBoundary);
    if (fs.existsSync(repositoryBoundary)) return false;
    directory = parent;
  }
};

export const hasConfiguredReactJsxOverride = (filename: string | undefined): boolean =>
  hasConfiguredReactImportOverride(filename, "react", true);

export const mayUseConciseObserverCleanup = (sourceText: string): boolean =>
  (sourceText.includes("MutationObserver") && sourceText.includes("ResizeObserver")) ||
  /\\u(?:\{|[0-9a-f])/iu.test(sourceText);

export const mayUseClosedLocalWatchCleanup = (sourceText: string): boolean =>
  (sourceText.includes("watch") && sourceText.includes("class")) || sourceText.includes("\\");

export const hasConfiguredReactHookOverride = (filename: string | undefined): boolean =>
  hasConfiguredReactImportOverride(filename, "react", false, true);

export const mayUseGuardedRefCallback = (sourceText: string): boolean =>
  sourceText.includes("null") &&
  ((sourceText.includes("useRef") &&
    sourceText.includes("useCallback") &&
    sourceText.includes("current")) ||
    sourceText.includes("\\"));
