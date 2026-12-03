import * as fs from "node:fs";
import * as path from "node:path";
import {
  FAST_REFRESH_CONFIG_FILENAMES,
  MOTION_PROVIDER_CONFIG_FILENAMES,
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
import { isPathInside } from "./is-path-inside.js";
import { hasConfiguredTsconfigImportResolution } from "./resolve-tsconfig-alias.js";

export const UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME = ".react-doctor-unverified-react-import";
export const REACT_IMPORT_SNAPSHOT_COMPILER_NAMES = [
  "tsconfig.json",
  "tsconfig.base.json",
  "jsconfig.json",
] as const;
export const getUnverifiedReactCompilerSnapshotFilename = (compilerName: string): string =>
  `${UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME}.${compilerName}`;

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
const PATCH_PACKAGE_SCRIPT = /(?:^|[;&|\s])patch-package(?:[;&|\s]|$)/;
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
  const alias = manifest?.alias;
  const checkSelfReference = additionalSource !== undefined;
  const packageNames = [
    "react",
    ...(additionalSource !== undefined && additionalSource !== "react"
      ? [additionalSource.split("/")[0]]
      : []),
  ];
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
    ((additionalSource === "react" || additionalSource === "react-dom/client") &&
      [manifest?.babel, manifest?.source].some(isNonemptyMap)) ||
    (checkSelfReference &&
      typeof alias === "object" &&
      alias !== null &&
      ["react", additionalSource].some((name) => Object.hasOwn(alias, name))) ||
    (checkTestProviders && [manifest?.jest, manifest?.vitest].some(isNonemptyMap)) ||
    (MOTION_SCROLL_IMPORT_SOURCES.some((source) => source === additionalSource) &&
      (dependencies.some((entries) => entries?.["patch-package"] !== undefined) ||
        Object.values(manifest?.scripts ?? {}).some(
          (script) => typeof script === "string" && PATCH_PACKAGE_SCRIPT.test(script),
        ))) ||
    (additionalSource !== undefined &&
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

const hasConfiguredReactImportOverrideInDirectory = (
  initialDirectory: string,
  additionalSource?: string,
  configurationRoot?: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  verifiedCompilerConfigs?: ReadonlySet<string>,
  checkJsxFactory = false,
  checkTestProviders = false,
): boolean => {
  // HACK: a Vite config may replace React through its resolver without changing the import.
  const rejectUnreadableConfig = MOTION_SCROLL_IMPORT_SOURCES.some(
    (source) => source === additionalSource,
  );
  const runtimeFilenames =
    additionalSource === "react" || additionalSource === "react-dom/client"
      ? REACT_RUNTIME_CONFIG_FILENAMES
      : additionalSource
        ? RUNTIME_BUILD_CONFIG_FILENAMES
        : VITE_CONFIG_FILENAMES;
  const configFilenames = [
    ...runtimeFilenames,
    ...(checkTestProviders ? REACT_TEST_PROVIDER_CONFIG_FILENAMES : []),
    ...(rejectUnreadableConfig ? MOTION_PROVIDER_CONFIG_FILENAMES : []),
  ];
  let directory = initialDirectory;
  while (true) {
    const unverifiedSnapshot = path.join(directory, UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME);
    if (additionalSource === "react") {
      recordExistenceProbe(unverifiedSnapshot);
      if (fs.existsSync(unverifiedSnapshot)) return true;
      if (configurationRoot !== undefined) {
        for (const name of REACT_IMPORT_SNAPSHOT_COMPILER_NAMES) {
          if (verifiedCompilerConfigs?.has(path.join(directory, name))) continue;
          const marker = path.join(directory, getUnverifiedReactCompilerSnapshotFilename(name));
          recordExistenceProbe(marker);
          if (fs.existsSync(marker)) return true;
        }
      }
    }
    if (
      hasConfiguredTsconfigImportResolution(
        directory,
        "react",
        omittedRuntimeConfigs,
        verifiedCompilerConfigs,
        checkJsxFactory,
        rejectUnreadableConfig,
      ) ||
      (checkJsxFactory &&
        (hasConfiguredTsconfigImportResolution(directory, "react/jsx-runtime") ||
          hasConfiguredTsconfigImportResolution(directory, "react/jsx-dev-runtime"))) ||
      (additionalSource !== undefined &&
        additionalSource !== "react" &&
        hasConfiguredTsconfigImportResolution(
          directory,
          additionalSource,
          omittedRuntimeConfigs,
          undefined,
          false,
          rejectUnreadableConfig,
        )) ||
      hasManifestOverride(directory, additionalSource, checkTestProviders) ||
      hasWorkspaceOverrides(directory, additionalSource !== undefined) ||
      configFilenames.some((name) => {
        const configPath = path.join(directory, name);
        if (omittedRuntimeConfigs?.has(configPath)) return false;
        recordExistenceProbe(configPath);
        return fs.existsSync(configPath);
      })
    ) {
      return true;
    }
    if (directory === configurationRoot) return false;
    const parent = path.dirname(directory);
    if (parent === directory) return false;
    const repositoryBoundary = path.join(directory, ".git");
    recordExistenceProbe(repositoryBoundary);
    if (fs.existsSync(repositoryBoundary)) return false;
    directory = parent;
  }
};

export const hasConfiguredReactImportOverride = (
  filename: string | undefined,
  additionalSource?: string,
  configurationRoot?: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  verifiedCompilerConfigs?: ReadonlySet<string>,
  checkJsxFactory = false,
): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  const sourceDirectory = path.dirname(filename);
  if (additionalSource === "react") {
    if (configurationRoot && !isPathInside(sourceDirectory, configurationRoot)) return true;
    return hasConfiguredReactImportOverrideInDirectory(
      sourceDirectory,
      additionalSource,
      configurationRoot,
      omittedRuntimeConfigs,
      verifiedCompilerConfigs,
      checkJsxFactory,
    );
  }
  const packageDirectory = findNearestPackageDirectory(filename);
  if (!packageDirectory) return false;
  return hasConfiguredReactImportOverrideInDirectory(
    additionalSource === undefined ? packageDirectory : sourceDirectory,
    additionalSource,
  );
};

export const hasConfiguredReactImportOverrideAbove = (
  directory: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  source = "react",
  checkTestProviders = false,
): boolean => {
  try {
    const lexicalRoot = path.resolve(directory);
    const roots = new Set([lexicalRoot, fs.realpathSync.native(lexicalRoot)]);
    return [...roots].some((root) => {
      const parent = path.dirname(root);
      return (
        parent !== root &&
        !fs.existsSync(path.join(root, ".git")) &&
        hasConfiguredReactImportOverrideInDirectory(
          parent,
          source,
          undefined,
          omittedRuntimeConfigs,
          undefined,
          false,
          checkTestProviders,
        )
      );
    });
  } catch {
    return true;
  }
};

export const MOTION_SCROLL_IMPORT_SOURCES = ["motion/react", "framer-motion"] as const;

export const hasStockMotionScrollProvider = (
  filename: string | undefined,
  source: string,
): boolean => {
  if (
    !filename ||
    !path.isAbsolute(filename) ||
    !MOTION_SCROLL_IMPORT_SOURCES.some((provider) => provider === source)
  )
    return false;
  const directory = findNearestPackageDirectory(filename);
  if (!directory) return false;
  const manifest = readPackageManifest(directory);
  const packageName = source === "motion/react" ? "motion" : source;
  const version = manifest?.dependencies?.[packageName] ?? manifest?.devDependencies?.[packageName];
  return (
    typeof version === "string" &&
    /^[~^]?(?:11|12)\.\d+\.\d+$/u.test(version) &&
    !hasConfiguredReactHookOverride(filename) &&
    !hasConfiguredReactImportOverride(filename, source)
  );
};

export const mayUseGuardedMotionScrollDisposer = (sourceText: string): boolean =>
  MOTION_SCROLL_IMPORT_SOURCES.some((source) => sourceText.includes(source)) ||
  sourceText.includes("\\");

export const hasConfiguredReactJsxOverride = (filename: string | undefined): boolean =>
  hasConfiguredReactImportOverride(filename, "react", undefined, undefined, undefined, true);

export const mayUseConciseObserverCleanup = (sourceText: string): boolean =>
  (sourceText.includes("MutationObserver") && sourceText.includes("ResizeObserver")) ||
  /\\u(?:\{|[0-9a-f])/iu.test(sourceText);

export const mayUseClosedFluentClassCleanup = (sourceText: string): boolean =>
  sourceText.includes("class") &&
  sourceText.includes("new") &&
  ((sourceText.includes("Map") && sourceText.includes("destroy")) || sourceText.includes("\\u"));

export const mayUseClosedLocalWatchCleanup = (sourceText: string): boolean =>
  (sourceText.includes("watch") && sourceText.includes("class")) || sourceText.includes("\\");

export const hasConfiguredReactHookOverride = (
  filename: string | undefined,
  configurationRoot?: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  const directory = path.dirname(filename);
  if (configurationRoot && !isPathInside(directory, configurationRoot)) return true;
  return hasConfiguredReactImportOverrideInDirectory(
    directory,
    "react",
    configurationRoot,
    omittedRuntimeConfigs,
    undefined,
    false,
    true,
  );
};

export const mayUseGuardedRefCallback = (sourceText: string): boolean =>
  sourceText.includes("null") &&
  ((sourceText.includes("useRef") &&
    sourceText.includes("useCallback") &&
    sourceText.includes("current")) ||
    sourceText.includes("\\"));

export const mayUseClosedExternalStoreCleanup = (sourceText: string): boolean =>
  (sourceText.includes("useSyncExternalStore") &&
    sourceText.includes("subscribe") &&
    sourceText.includes("Set")) ||
  sourceText.includes("\\");

export const mayUseClosedContextualCollectionCleanup = (sourceText: string): boolean =>
  sourceText.includes("import") &&
  sourceText.includes("new") &&
  sourceText.includes("return") &&
  ((sourceText.includes("Set") && sourceText.includes("forEach") && sourceText.includes("off")) ||
    sourceText.includes("\\u"));

export const mayUseClosedSetCleanup = (sourceText: string): boolean =>
  (sourceText.includes("watch") && sourceText.includes("class")) ||
  mayUseClosedExternalStoreCleanup(sourceText) ||
  mayUseClosedContextualCollectionCleanup(sourceText);

export const mayUseSharedWindowTimeoutCleanup = (sourceText: string): boolean =>
  (sourceText.includes("useEffect") &&
    sourceText.includes("setTimeout") &&
    sourceText.includes("clearTimeout") &&
    sourceText.includes("addEventListener") &&
    sourceText.includes("removeEventListener")) ||
  sourceText.includes("\\");

export const mayUseReturnedMemoListenerCleanup = (sourceText: string): boolean =>
  (sourceText.includes("useCallback") &&
    sourceText.includes("useEffect") &&
    sourceText.includes("Set") &&
    sourceText.includes("off")) ||
  sourceText.includes("\\");

export const mayUseQualifiedSharedWindowTimeoutCleanup = (sourceText: string): boolean =>
  mayUseSharedWindowTimeoutCleanup(sourceText) &&
  ((sourceText.includes("react-dom/client") &&
    sourceText.includes("createRoot") &&
    sourceText.includes("useState")) ||
    sourceText.includes("\\"));

export const mayUseClosedLoadingDismissal = (sourceText: string): boolean =>
  sourceText.includes("finally") &&
  sourceText.includes("import") &&
  ((sourceText.includes("react-dom/client") &&
    sourceText.includes("createRoot") &&
    sourceText.includes("createElement") &&
    sourceText.includes("useRef") &&
    sourceText.includes("useState") &&
    sourceText.includes("onClick")) ||
    sourceText.includes("\\"));

export const mayUsePrivateMappedTimeoutCleanup = (sourceText: string): boolean =>
  (sourceText.includes("useEffect") &&
    sourceText.includes("setTimeout") &&
    sourceText.includes("clearTimeout") &&
    sourceText.includes("map") &&
    sourceText.includes("forEach")) ||
  sourceText.includes("\\");

export const mayUseTokenizedStringDependency = (sourceText: string): boolean =>
  (sourceText.includes("useMemo") && sourceText.includes("split") && sourceText.includes("Set")) ||
  sourceText.includes("\\");
