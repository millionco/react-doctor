import * as fs from "node:fs";
import * as path from "node:path";
import {
  CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS,
  CROSS_FILE_PARSE_MAX_BYTES,
  TSCONFIG_EXTENDS_MAX_DEPTH,
} from "../constants/thresholds.js";
import {
  captureCrossFileProbes,
  recordContentProbe,
  recordDirectoryProbe,
  recordExistenceProbe,
  recordRealpathProbe,
  replayCrossFileProbes,
} from "./cross-file-probe-recorder.js";
import type { CapturedCrossFileProbes } from "./cross-file-probe-recorder.js";
import { STANDARD_REACT_JSX_MODES } from "../constants/react.js";
import { isPathInside } from "./is-path-inside.js";
import { findNearestPackageDirectory } from "./read-nearest-package-manifest.js";
import {
  resolveModuleFileFromAbsolutePath,
  resolveUniqueDirectModuleFile,
} from "./resolve-relative-import-path.js";
import { getPackageScriptTsconfigPaths } from "./get-package-script-tsconfig-paths.js";

export interface StandardReactJsxConfigurationOptions {
  readonly requireUnaliasedReact?: boolean;
  readonly allowIdentityPathMapping?: boolean;
}

interface ResolvedTsconfig {
  // Directory that bare `baseUrl` imports and `paths` targets resolve
  // against (the configured `baseUrl`, else the tsconfig's own dir).
  readonly baseAbsolutePath: string;
  readonly hasExplicitBaseUrl: boolean;
  readonly paths: ReadonlyMap<string, readonly string[]>;
}

const TSCONFIG_FILE_NAMES = ["tsconfig.json", "jsconfig.json"];
const PROJECT_CONFIG_FILE_NAMES = [...TSCONFIG_FILE_NAMES, "tsconfig.base.json"];

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// Strips `//` line + `/* */` block comments and trailing commas from a
// JSONC document (tsconfig.json is JSONC), while preserving comment-like
// sequences that appear inside string literals.
const stripJsonComments = (text: string, strictJsonc = false): string => {
  let output = "";
  let inString = false;
  let inLineComment = false;
  let inBlockComment = false;
  let pendingCommaOffset: number | null = null;
  const trailingCommaOffsets: number[] = [];
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    const nextCharacter = text[index + 1];
    if (inLineComment) {
      if (character === "\n") {
        inLineComment = false;
        output += character;
      }
      continue;
    }
    if (inBlockComment) {
      if (character === "*" && nextCharacter === "/") {
        inBlockComment = false;
        index++;
      }
      continue;
    }
    if (inString) {
      if (strictJsonc && character === ",") {
        let followingIndex = index + 1;
        while (followingIndex < text.length && text.charAt(followingIndex).trim() === "")
          followingIndex++;
        const followingCharacter = text.charAt(followingIndex);
        if (followingCharacter === "}" || followingCharacter === "]") return "";
      }
      output += character;
      if (character === "\\") {
        output += nextCharacter ?? "";
        index++;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }
    if (character === '"') {
      pendingCommaOffset = null;
      inString = true;
      output += character;
      continue;
    }
    if (character === "/" && nextCharacter === "/") {
      inLineComment = true;
      index++;
      continue;
    }
    if (character === "/" && nextCharacter === "*") {
      inBlockComment = true;
      index++;
      continue;
    }
    if (character === ",") {
      pendingCommaOffset = output.length;
    } else if (character.trim() !== "") {
      if (pendingCommaOffset !== null && (character === "}" || character === "]")) {
        trailingCommaOffsets.push(pendingCommaOffset);
      }
      pendingCommaOffset = null;
    }
    output += character;
  }
  if (strictJsonc && (inString || inBlockComment)) return "";
  if (trailingCommaOffsets.length === 0) return output;
  const chunks: string[] = [];
  let remainingStart = 0;
  for (const offset of trailingCommaOffsets) {
    chunks.push(output.slice(remainingStart, offset));
    remainingStart = offset + 1;
  }
  chunks.push(output.slice(remainingStart));
  return chunks.join("");
};

export const parseTsconfigJson = (
  sourceText: string,
  parseMode: "legacy" | "json" | "jsonc" = "legacy",
): Record<string, unknown> | null => {
  try {
    const normalizedSource = sourceText.trimStart();
    const parsed: unknown = JSON.parse(
      parseMode === "json"
        ? normalizedSource
        : stripJsonComments(normalizedSource, parseMode === "jsonc"),
    );
    return isObjectRecord(parsed) && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const parseTsconfigFile = (
  configFilePath: string,
  probedPaths?: string[],
  parseMode: "legacy" | "json" | "jsonc" = "legacy",
): Record<string, unknown> | null => {
  recordContentProbe(configFilePath);
  probedPaths?.push(configFilePath);
  let sourceText: string;
  try {
    sourceText = fs.readFileSync(configFilePath, "utf8");
  } catch {
    return null;
  }
  return parseTsconfigJson(sourceText, parseMode);
};

const resolveExtendsPath = (extendsValue: string, fromConfigDirectory: string): string | null => {
  const withExtension = extendsValue.endsWith(".json") ? extendsValue : `${extendsValue}.json`;
  if (extendsValue.startsWith("./") || extendsValue.startsWith("../")) {
    return path.resolve(fromConfigDirectory, withExtension);
  }
  // Bare specifier (e.g. `@tsconfig/next/tsconfig.json`): resolve from
  // the config dir's node_modules. Bounded, best-effort.
  return path.join(fromConfigDirectory, "node_modules", withExtension);
};

interface ConfigFileSelection {
  readonly directory: string;
  readonly paths: ReadonlyArray<string>;
}

interface JsxCompilerProject {
  readonly jsx?: string;
  readonly jsxFactory?: string;
  readonly jsxImportSource?: string;
  readonly outDir?: string;
  readonly declarationDir?: string;
  readonly files?: ConfigFileSelection;
  readonly include?: ConfigFileSelection;
  readonly exclude?: ConfigFileSelection;
}

const readFileSelection = (
  value: unknown,
  directory: string,
): ConfigFileSelection | null | undefined => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === "string" && entry !== "")) {
    return null;
  }
  return { directory, paths: value };
};

const readJsxCompilerProject = (
  configFilePath: string,
  extendsDepth = 0,
): JsxCompilerProject | null => {
  if (extendsDepth > TSCONFIG_EXTENDS_MAX_DEPTH) return null;
  const config = parseTsconfigFile(configFilePath, []);
  if (!config || config.references !== undefined) return null;
  const directory = path.dirname(configFilePath);
  let inherited: JsxCompilerProject = {};
  if (config.extends !== undefined) {
    if (
      typeof config.extends !== "string" ||
      (!config.extends.startsWith("./") && !config.extends.startsWith("../"))
    ) {
      return null;
    }
    const parentPath = resolveExtendsPath(config.extends, directory);
    const parent = parentPath && readJsxCompilerProject(parentPath, extendsDepth + 1);
    if (!parent) return null;
    inherited = parent;
  }

  const files = readFileSelection(config.files, directory);
  const include = readFileSelection(config.include, directory);
  const exclude = readFileSelection(config.exclude, directory);
  if (files === null || include === null || exclude === null) return null;

  const compilerOptions = config.compilerOptions === undefined ? {} : config.compilerOptions;
  if (!isObjectRecord(compilerOptions) || Array.isArray(compilerOptions)) return null;
  const { jsx, jsxFactory, jsxImportSource, outDir, declarationDir } = compilerOptions;
  if (
    (jsx !== undefined && typeof jsx !== "string") ||
    (jsxFactory !== undefined && typeof jsxFactory !== "string") ||
    (jsxImportSource !== undefined && typeof jsxImportSource !== "string") ||
    (outDir !== undefined &&
      (typeof outDir !== "string" || outDir === "" || outDir.includes("${"))) ||
    (declarationDir !== undefined &&
      (typeof declarationDir !== "string" ||
        declarationDir === "" ||
        declarationDir.includes("${")))
  ) {
    return null;
  }
  return {
    jsx: jsx ?? inherited.jsx,
    jsxFactory: jsxFactory ?? inherited.jsxFactory,
    jsxImportSource: jsxImportSource ?? inherited.jsxImportSource,
    outDir: outDir === undefined ? inherited.outDir : path.resolve(directory, outDir),
    declarationDir:
      declarationDir === undefined
        ? inherited.declarationDir
        : path.resolve(directory, declarationDir),
    files: files ?? inherited.files,
    include: include ?? inherited.include,
    exclude: exclude ?? inherited.exclude,
  };
};

const FILE_SELECTION_WILDCARD_PATTERN = /[*?]/;
const RECURSIVE_FILE_SELECTION_PATTERN = /^(?:(.*?)\/)?\*\*\/\*(\.tsx?)?$/u;
const JSX_PROJECT_CONFIG_NAME_PATTERN = /^(?:ts|js)config(?:[.-].+)?\.json$/u;
const DEFAULT_EXCLUDED_PROJECT_DIRECTORIES = new Set([
  "node_modules",
  "bower_components",
  "jspm_packages",
]);

const isVisibleFileSelectionDescendant = (filename: string, directory: string): boolean =>
  isPathInside(filename, directory) &&
  !path
    .relative(directory, filename)
    .split(path.sep)
    .some((segment) => segment.startsWith("."));

const matchesSupportedFileSelection = (
  filename: string,
  directory: string,
  selectionPath: string,
  isExclusion = false,
): boolean | null => {
  if (selectionPath.includes("${")) return null;
  const normalizedPath = selectionPath.replaceAll("\\", "/");
  if (!FILE_SELECTION_WILDCARD_PATTERN.test(normalizedPath)) {
    const target = path.resolve(directory, normalizedPath);
    return (
      filename === target ||
      (isExclusion
        ? isPathInside(filename, target)
        : !path.basename(target).includes(".") &&
          isVisibleFileSelectionDescendant(filename, target))
    );
  }
  const recursivePath = RECURSIVE_FILE_SELECTION_PATTERN.exec(normalizedPath);
  const basePath = recursivePath?.[1] ?? "";
  if (!recursivePath || FILE_SELECTION_WILDCARD_PATTERN.test(basePath)) return null;
  const extension = recursivePath[2];
  if (extension && !filename.endsWith(extension)) return false;
  const target = path.resolve(directory, basePath);
  return isExclusion
    ? isPathInside(filename, target)
    : isVisibleFileSelectionDescendant(filename, target);
};

const jsxProjectOwnsFile = (
  filename: string,
  nearestConfigDirectory: string,
  project: JsxCompilerProject,
): boolean => {
  if (
    [project.outDir, project.declarationDir].some(
      (directory) => directory !== undefined && isPathInside(filename, directory),
    ) ||
    path
      .relative(nearestConfigDirectory, filename)
      .split(path.sep)
      .some((segment) => DEFAULT_EXCLUDED_PROJECT_DIRECTORIES.has(segment))
  ) {
    return false;
  }
  const { files, include, exclude } = project;
  if (
    exclude?.paths.some(
      (entry) => matchesSupportedFileSelection(filename, exclude.directory, entry, true) !== false,
    )
  ) {
    return false;
  }
  if (files?.paths.some((entry) => path.resolve(files.directory, entry) === filename)) return true;

  const isSelected = include
    ? include.paths.some(
        (entry) => matchesSupportedFileSelection(filename, include.directory, entry) === true,
      )
    : files === undefined && isVisibleFileSelectionDescendant(filename, nearestConfigDirectory);
  if (!isSelected) return false;

  const sameBasenameTypeScriptFile = filename.replace(/\.tsx$/u, ".ts");
  if (!fs.statSync(sameBasenameTypeScriptFile, { throwIfNoEntry: false })?.isFile()) return true;
  if (
    files?.paths.some(
      (entry) => path.resolve(files.directory, entry) === sameBasenameTypeScriptFile,
    )
  ) {
    return false;
  }
  if (
    exclude?.paths.some(
      (entry) =>
        matchesSupportedFileSelection(
          sameBasenameTypeScriptFile,
          exclude.directory,
          entry,
          true,
        ) === true,
    )
  ) {
    return true;
  }
  return Boolean(
    include &&
    include.paths.every(
      (entry) =>
        matchesSupportedFileSelection(sameBasenameTypeScriptFile, include.directory, entry) ===
        false,
    ),
  );
};

const isClassicJsxFactory = (project: JsxCompilerProject, factory: string): boolean =>
  project.jsx === "react" &&
  project.jsxFactory === factory &&
  project.jsxImportSource === undefined;

const hasConflictingJsxProject = (
  filename: string,
  selectedConfigPath: string,
  factory: string,
): boolean => {
  const inspectedConfigPaths = new Set([selectedConfigPath]);
  let directory = path.dirname(filename);
  for (let level = 0; level < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; level++) {
    const entries = fs.readdirSync(directory);
    const configPaths = entries
      .filter((entry) => JSX_PROJECT_CONFIG_NAME_PATTERN.test(entry))
      .map((entry) => path.join(directory, entry));
    if (entries.includes("package.json")) {
      const scriptConfigPaths = getPackageScriptTsconfigPaths(directory);
      if (!scriptConfigPaths) return true;
      configPaths.push(...scriptConfigPaths);
    }
    for (const configPath of configPaths) {
      if (inspectedConfigPaths.has(configPath)) continue;
      inspectedConfigPaths.add(configPath);
      const project = readJsxCompilerProject(configPath);
      if (!project || (project.jsx !== undefined && !isClassicJsxFactory(project, factory))) {
        return true;
      }
    }
    const parent = path.dirname(directory);
    if (entries.includes(".git") || parent === directory) return false;
    directory = parent;
  }
  return true;
};

export const hasConfiguredClassicJsxFactory = (filename: string, factory: string): boolean => {
  if (!path.isAbsolute(filename) || !filename.endsWith(".tsx")) return false;
  let directory = path.dirname(filename);
  for (let level = 0; level < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; level++) {
    const configPath = path.join(directory, "tsconfig.json");
    try {
      const entry = fs.statSync(configPath, { throwIfNoEntry: false });
      if (entry) {
        if (!entry.isFile()) return false;
        const options = readJsxCompilerProject(configPath);
        return (
          options !== null &&
          isClassicJsxFactory(options, factory) &&
          jsxProjectOwnsFile(filename, directory, options) &&
          !hasConflictingJsxProject(filename, configPath, factory)
        );
      }
    } catch {
      return false;
    }
    const parent = path.dirname(directory);
    if (parent === directory) return false;
    directory = parent;
  }
  return false;
};

const parsePathsField = (pathsField: unknown): Map<string, readonly string[]> => {
  const paths = new Map<string, readonly string[]>();
  if (!isObjectRecord(pathsField)) return paths;
  for (const [pattern, targets] of Object.entries(pathsField)) {
    if (!Array.isArray(targets)) continue;
    const stringTargets = targets.filter((target): target is string => typeof target === "string");
    if (stringTargets.length > 0) paths.set(pattern, stringTargets);
  }
  return paths;
};

// Reads a tsconfig + its `extends` chain into the effective `baseUrl` +
// `paths`. A `paths` field — even empty — REPLACES inherited paths (TS
// does not deep-merge `compilerOptions.paths` across `extends`); a
// config with no `paths` field inherits them (and their anchor) from the
// chain. `paths`/`baseUrl` resolve against the directory of the config
// that declares them, matching how TypeScript anchors them.
const readResolvedTsconfig = (
  configFilePath: string,
  extendsDepth: number,
  probedPaths: string[],
): ResolvedTsconfig | null => {
  const parsed = parseTsconfigFile(configFilePath, probedPaths);
  if (!parsed) return null;

  const configDirectory = path.dirname(configFilePath);
  const compilerOptions = isObjectRecord(parsed.compilerOptions) ? parsed.compilerOptions : {};
  const baseUrlValue = typeof compilerOptions.baseUrl === "string" ? compilerOptions.baseUrl : null;
  const hasExplicitBaseUrl = baseUrlValue !== null;
  const baseAbsolutePath =
    baseUrlValue !== null ? path.resolve(configDirectory, baseUrlValue) : configDirectory;

  if (isObjectRecord(compilerOptions.paths)) {
    return { baseAbsolutePath, hasExplicitBaseUrl, paths: parsePathsField(compilerOptions.paths) };
  }

  if (typeof parsed.extends === "string" && extendsDepth < TSCONFIG_EXTENDS_MAX_DEPTH) {
    const parentPath = resolveExtendsPath(parsed.extends, configDirectory);
    const inherited = parentPath
      ? readResolvedTsconfig(parentPath, extendsDepth + 1, probedPaths)
      : null;
    if (inherited) return inherited;
  }

  return hasExplicitBaseUrl ? { baseAbsolutePath, hasExplicitBaseUrl, paths: new Map() } : null;
};

interface CacheEntry {
  readonly mtimeMs: number;
  readonly config: ResolvedTsconfig | null;
  /** Every tsconfig read while resolving the `extends` chain, in order. */
  readonly probedChainPaths: ReadonlyArray<string>;
}

interface TsconfigLookup {
  readonly config: ResolvedTsconfig | null;
  readonly probedContentPaths: ReadonlySet<string>;
}

interface CachedTsconfigLookup extends TsconfigLookup {
  readonly directoryCount: number;
}

interface DirectoryTsconfigProbes {
  readonly directory: string;
  readonly probedContentPaths: ReadonlySet<string>;
}

const configByFilePath = new Map<string, CacheEntry>();
const nearestTsconfigByDirectory = new Map<string, CachedTsconfigLookup>();

const loadTsconfigCached = (configFilePath: string): TsconfigLookup => {
  // A missing entry config resolves to null without reading anything else,
  // so the entry path itself is always a content dependency (its answer is
  // "absent" when the statSync throws).
  recordContentProbe(configFilePath);
  let fileStat: fs.Stats | undefined;
  try {
    fileStat = fs.statSync(configFilePath, { throwIfNoEntry: false });
  } catch {
    fileStat = undefined;
  }
  if (fileStat === undefined) {
    return { config: null, probedContentPaths: new Set([configFilePath]) };
  }
  // The resolved config depends on the whole `extends` CHAIN, not just this
  // entry file, so each entry remembers the chain paths it read and replays
  // them into an active probe recorder on a memo hit — the fingerprint gets
  // the full chain without re-parsing it per file
  // (see cross-file-probe-recorder.ts).
  const cached = configByFilePath.get(configFilePath);
  if (cached && cached.mtimeMs === fileStat.mtimeMs) {
    for (const probedPath of cached.probedChainPaths) recordContentProbe(probedPath);
    return {
      config: cached.config,
      probedContentPaths: new Set(cached.probedChainPaths),
    };
  }

  const probedChainPaths: string[] = [];
  const config = readResolvedTsconfig(configFilePath, 0, probedChainPaths);
  configByFilePath.set(configFilePath, {
    mtimeMs: fileStat.mtimeMs,
    config,
    probedChainPaths,
  });
  return { config, probedContentPaths: new Set(probedChainPaths) };
};

const cacheVisitedTsconfigDirectories = (
  visitedDirectories: ReadonlyArray<DirectoryTsconfigProbes>,
  resolvedLookup: TsconfigLookup,
  resolvedDirectoryCount: number,
): void => {
  const inheritedContentPaths = new Set(resolvedLookup.probedContentPaths);
  let directoryCount = resolvedDirectoryCount;
  for (let index = visitedDirectories.length - 1; index >= 0; index--) {
    const visitedDirectory = visitedDirectories[index];
    directoryCount++;
    for (const probedContentPath of visitedDirectory.probedContentPaths) {
      inheritedContentPaths.add(probedContentPath);
    }
    nearestTsconfigByDirectory.set(visitedDirectory.directory, {
      config: resolvedLookup.config,
      directoryCount,
      probedContentPaths: new Set(inheritedContentPaths),
    });
  }
};

// Walks up from `fromDirectory` for the nearest tsconfig/jsconfig. Core clears
// the path-compressed directory results at each scan boundary.
const findNearestTsconfig = (fromDirectory: string): ResolvedTsconfig | null => {
  const cached = nearestTsconfigByDirectory.get(fromDirectory);
  if (cached !== undefined) {
    for (const probedContentPath of cached.probedContentPaths) {
      recordContentProbe(probedContentPath);
    }
    return cached.config;
  }

  const visitedDirectories: DirectoryTsconfigProbes[] = [];
  let currentDirectory = fromDirectory;
  for (let level = 0; level < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; level++) {
    const cachedAncestor = nearestTsconfigByDirectory.get(currentDirectory);
    const remainingDirectoryCount = CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS - level;
    if (cachedAncestor !== undefined && cachedAncestor.directoryCount <= remainingDirectoryCount) {
      for (const probedContentPath of cachedAncestor.probedContentPaths) {
        recordContentProbe(probedContentPath);
      }
      cacheVisitedTsconfigDirectories(
        visitedDirectories,
        cachedAncestor,
        cachedAncestor.directoryCount,
      );
      return cachedAncestor.config;
    }

    const directoryContentPaths = new Set<string>();
    for (const fileName of TSCONFIG_FILE_NAMES) {
      const lookup = loadTsconfigCached(path.join(currentDirectory, fileName));
      for (const probedContentPath of lookup.probedContentPaths) {
        directoryContentPaths.add(probedContentPath);
      }
      if (lookup.config) {
        visitedDirectories.push({
          directory: currentDirectory,
          probedContentPaths: directoryContentPaths,
        });
        cacheVisitedTsconfigDirectories(
          visitedDirectories,
          {
            config: lookup.config,
            probedContentPaths: new Set(),
          },
          0,
        );
        return lookup.config;
      }
    }
    visitedDirectories.push({
      directory: currentDirectory,
      probedContentPaths: directoryContentPaths,
    });
    const parentDirectory = path.dirname(currentDirectory);
    if (parentDirectory === currentDirectory) {
      cacheVisitedTsconfigDirectories(
        visitedDirectories,
        {
          config: null,
          probedContentPaths: new Set(),
        },
        0,
      );
      return null;
    }
    currentDirectory = parentDirectory;
  }
  const probedContentPaths = new Set<string>();
  for (const visitedDirectory of visitedDirectories) {
    for (const probedContentPath of visitedDirectory.probedContentPaths) {
      probedContentPaths.add(probedContentPath);
    }
  }
  nearestTsconfigByDirectory.set(fromDirectory, {
    config: null,
    directoryCount: visitedDirectories.length,
    probedContentPaths,
  });
  return null;
};

const findPackageTsconfig = (filename: string): ResolvedTsconfig | null => {
  const packageDirectory = findNearestPackageDirectory(filename);
  if (!packageDirectory) return null;
  let directory = path.dirname(filename);
  while (directory !== packageDirectory) {
    for (const configName of TSCONFIG_FILE_NAMES) {
      const configPath = path.join(directory, configName);
      recordContentProbe(configPath);
      if (fs.existsSync(configPath)) return null;
    }
    directory = path.dirname(directory);
  }

  for (const configName of TSCONFIG_FILE_NAMES) {
    const configPath = path.join(packageDirectory, configName);
    recordContentProbe(configPath);
    if (fs.existsSync(configPath)) return loadTsconfigCached(configPath).config;
  }
  return null;
};

const matchPathPattern = (source: string, pattern: string): string | null => {
  const starIndex = pattern.indexOf("*");
  if (starIndex === -1) return source === pattern ? "" : null;
  const prefix = pattern.slice(0, starIndex);
  const suffix = pattern.slice(starIndex + 1);
  if (
    source.length >= prefix.length + suffix.length &&
    source.startsWith(prefix) &&
    source.endsWith(suffix)
  ) {
    return source.slice(prefix.length, source.length - suffix.length);
  }
  return null;
};

export const hasConfiguredTsconfigImportResolution = (
  directory: string,
  source: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  verifiedCompilerConfigs?: ReadonlySet<string>,
  checkJsxFactory = false,
  rejectUnreadableConfig = false,
): boolean =>
  PROJECT_CONFIG_FILE_NAMES.some((filename) => {
    const configPath = path.join(directory, filename);
    if (omittedRuntimeConfigs?.has(configPath) || verifiedCompilerConfigs?.has(configPath))
      return false;
    const config = parseTsconfigFile(configPath, []);
    if (!config) {
      if (!checkJsxFactory && !rejectUnreadableConfig) return false;
      recordExistenceProbe(configPath);
      return fs.existsSync(configPath);
    }
    if (Object.hasOwn(config, "extends")) return true;
    const options = config.compilerOptions;
    if (!isObjectRecord(options)) return false;
    if (Object.hasOwn(options, "baseUrl")) return true;
    if (
      checkJsxFactory &&
      ((Object.hasOwn(options, "jsxImportSource") && options.jsxImportSource !== "react") ||
        Object.hasOwn(options, "jsxFactory") ||
        Object.hasOwn(options, "jsxFragmentFactory"))
    )
      return true;
    return [...parsePathsField(options.paths).keys()].some(
      (pattern) => matchPathPattern(source, pattern) !== null,
    );
  });

const JSX_RUNTIME_SPECIFIERS = ["react", "react/jsx-runtime", "react/jsx-dev-runtime"];

export const hasConfiguredJsxRuntimeInTsconfig = (filename: string): boolean => {
  const config = parseTsconfigFile(filename, [], "jsonc");
  if (!config || Array.isArray(config) || "extends" in config || "references" in config)
    return true;
  if (config.compilerOptions === undefined) return false;
  const options = config.compilerOptions;
  if (!isObjectRecord(options) || Array.isArray(options)) return true;
  const { baseUrl, jsxImportSource, jsxFactory, jsxFragmentFactory, jsx, paths } = options;
  if (
    baseUrl !== undefined ||
    (jsxImportSource !== undefined && jsxImportSource !== "react") ||
    (jsxFactory !== undefined && jsxFactory !== "React.createElement") ||
    (jsxFragmentFactory !== undefined && jsxFragmentFactory !== "React.Fragment") ||
    (jsx !== undefined &&
      jsx !== "react" &&
      jsx !== "react-jsx" &&
      jsx !== "react-jsxdev" &&
      jsx !== "preserve")
  ) {
    return true;
  }
  return [...parsePathsField(paths).keys()].some((pattern) =>
    JSX_RUNTIME_SPECIFIERS.some((source) => matchPathPattern(source, pattern) !== null),
  );
};

// Resolves a non-relative import `source` (e.g. `@/components/Search`)
// through the nearest tsconfig/jsconfig `paths` + `baseUrl` to a
// concrete file on disk, or null when no alias matches. Relative
// imports are NOT handled here — callers resolve those first.
export const resolveTsconfigAliasPath = (
  fromFilename: string,
  source: string,
  shouldRequireUniqueDirectFile = false,
): string | null => {
  const config = shouldRequireUniqueDirectFile
    ? findPackageTsconfig(fromFilename)
    : findNearestTsconfig(path.dirname(fromFilename));
  if (!config) return null;

  let bestPattern: string | null = null;
  let bestCapture = "";
  let bestPrefixLength = -1;
  for (const pattern of config.paths.keys()) {
    const capture = matchPathPattern(source, pattern);
    if (capture === null) continue;
    if (shouldRequireUniqueDirectFile && bestPattern !== null) return null;
    const starIndex = pattern.indexOf("*");
    if (starIndex === -1 || starIndex > bestPrefixLength) {
      bestPattern = pattern;
      bestCapture = capture;
      if (starIndex === -1) break;
      bestPrefixLength = starIndex;
    }
  }

  if (bestPattern) {
    const targets = config.paths.get(bestPattern) ?? [];
    if (shouldRequireUniqueDirectFile) {
      const [target] = targets;
      return targets.length === 1 && target !== undefined
        ? resolveUniqueDirectModuleFile(
            path.resolve(config.baseAbsolutePath, target.replaceAll("*", bestCapture)),
          )
        : null;
    }
    for (const target of targets) {
      // A tsconfig `paths` target contains at most one `*`; replaceAll
      // keeps the substitution complete (and silences scanners that flag
      // single-occurrence replace as incomplete encoding).
      const substituted = target.replaceAll("*", bestCapture);
      const resolved = resolveModuleFileFromAbsolutePath(
        path.resolve(config.baseAbsolutePath, substituted),
      );
      if (resolved) return resolved;
    }
  }

  // `baseUrl`-relative resolution for bare non-aliased imports
  // (`import "components/Search"` with `baseUrl: "src"`).
  if (!shouldRequireUniqueDirectFile && config.hasExplicitBaseUrl) {
    return resolveModuleFileFromAbsolutePath(path.resolve(config.baseAbsolutePath, source));
  }
  return null;
};

const DIRECT_JSON_CONFIG_REFERENCE = /^\.\.?\/[\w.-]+\.json$/;

const readStrictTsconfig = (configPath: string): Record<string, unknown> | null | undefined => {
  recordExistenceProbe(configPath);
  try {
    const entry = fs.lstatSync(configPath, { throwIfNoEntry: false });
    if (!entry) return undefined;
    if (!entry.isFile()) return null;
    const config = parseTsconfigFile(configPath, [], "json");
    return Array.isArray(config) ? null : config;
  } catch {
    return null;
  }
};

export const hasUnsupportedOrMatchingAlias = (
  config: Record<string, unknown>,
  source: string,
): boolean => {
  const options = config.compilerOptions;
  if (options === undefined) return false;
  if (!isObjectRecord(options) || Array.isArray(options)) return true;
  if (
    options.baseUrl !== undefined ||
    options.moduleSuffixes !== undefined ||
    options.customConditions !== undefined
  ) {
    return true;
  }
  const paths = options.paths;
  if (paths === undefined) return false;
  if (!isObjectRecord(paths) || Array.isArray(paths)) return true;
  return Object.entries(paths).some(
    ([pattern, targets]) =>
      pattern.length === 0 ||
      pattern.indexOf("*") !== pattern.lastIndexOf("*") ||
      !Array.isArray(targets) ||
      targets.length === 0 ||
      targets.some((target) => typeof target !== "string" || target.length === 0) ||
      matchPathPattern(source, pattern) !== null,
  );
};

export const hasUnmappedTsconfigImport = (filename: string, source: string): boolean => {
  let directory = path.dirname(filename);
  for (let level = 0; level < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; level++) {
    let nearestConfig: Record<string, unknown> | undefined;
    for (const configFilename of TSCONFIG_FILE_NAMES) {
      const config = readStrictTsconfig(path.join(directory, configFilename));
      if (config === undefined) continue;
      if (!config || nearestConfig) return false;
      nearestConfig = config;
    }
    if (nearestConfig) {
      if (hasUnsupportedOrMatchingAlias(nearestConfig, source)) return false;
      const extendedConfigPath = nearestConfig.extends;
      if (extendedConfigPath === undefined) return true;
      if (
        typeof extendedConfigPath !== "string" ||
        !DIRECT_JSON_CONFIG_REFERENCE.test(extendedConfigPath)
      ) {
        return false;
      }
      const extendedConfig = readStrictTsconfig(path.resolve(directory, extendedConfigPath));
      return Boolean(
        extendedConfig &&
        extendedConfig.extends === undefined &&
        !hasUnsupportedOrMatchingAlias(extendedConfig, source),
      );
    }
    const parentDirectory = path.dirname(directory);
    if (parentDirectory === directory) return true;
    directory = parentDirectory;
  }
  return false;
};

const standardReactJsxByDirectory = new Map<string, CapturedCrossFileProbes<boolean>>();
const unaliasedReactJsxByDirectory = new Map<string, CapturedCrossFileProbes<boolean>>();
const identityMappedReactJsxByDirectory = new Map<string, CapturedCrossFileProbes<boolean>>();

const hasStandardReactJsxConfigChain = (
  configFilePath: string,
  extendsDepth: number,
  visited: Set<string>,
  configurationOptions: StandardReactJsxConfigurationOptions,
): boolean => {
  if (extendsDepth > TSCONFIG_EXTENDS_MAX_DEPTH || visited.has(configFilePath)) return false;
  visited.add(configFilePath);
  recordExistenceProbe(configFilePath);
  const parsed = parseTsconfigFile(configFilePath, [], "jsonc");
  if (!parsed || Array.isArray(parsed)) return false;
  if (
    Object.hasOwn(parsed, "compilerOptions") &&
    (!isObjectRecord(parsed.compilerOptions) || Array.isArray(parsed.compilerOptions))
  )
    return false;
  const options = isObjectRecord(parsed.compilerOptions) ? parsed.compilerOptions : {};
  if (configurationOptions.requireUnaliasedReact === true) {
    if (Object.hasOwn(options, "baseUrl")) return false;
    if (Object.hasOwn(options, "paths")) {
      if (
        configurationOptions.allowIdentityPathMapping !== true ||
        !isObjectRecord(options.paths) ||
        Array.isArray(options.paths) ||
        Object.keys(options.paths).length !== 1 ||
        !Object.hasOwn(options.paths, "*") ||
        !Array.isArray(options.paths["*"]) ||
        options.paths["*"].length !== 1 ||
        options.paths["*"][0] !== "./*"
      )
        return false;
    }
  }
  if (Object.hasOwn(options, "jsxFactory") || Object.hasOwn(options, "jsxFragmentFactory"))
    return false;
  if (Object.hasOwn(options, "jsxImportSource") && options.jsxImportSource !== "react")
    return false;
  if (
    Object.hasOwn(options, "jsx") &&
    (typeof options.jsx !== "string" || !STANDARD_REACT_JSX_MODES.has(options.jsx))
  )
    return false;
  if (!Object.hasOwn(parsed, "extends")) return true;
  if (
    typeof parsed.extends !== "string" ||
    parsed.extends.length === 0 ||
    path.isAbsolute(parsed.extends) ||
    path.win32.isAbsolute(parsed.extends)
  )
    return false;
  const parentPath = resolveExtendsPath(parsed.extends, path.dirname(configFilePath));
  return Boolean(
    parentPath &&
    hasStandardReactJsxConfigChain(parentPath, extendsDepth + 1, visited, configurationOptions),
  );
};

const findStandardReactJsxConfiguration = (
  fromDirectory: string,
  options: StandardReactJsxConfigurationOptions,
): boolean => {
  let currentDirectory = fromDirectory;
  for (let level = 0; level < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; level++) {
    for (const fileName of TSCONFIG_FILE_NAMES) {
      const configPath = path.join(currentDirectory, fileName);
      recordExistenceProbe(configPath);
      recordContentProbe(configPath);
      let fileStat: fs.Stats | undefined;
      try {
        fileStat = fs.lstatSync(configPath, { throwIfNoEntry: false });
      } catch {
        return false;
      }
      if (fileStat === undefined) continue;
      if (!fileStat.isFile() && !fileStat.isSymbolicLink()) return false;
      return hasStandardReactJsxConfigChain(configPath, 0, new Set(), options);
    }
    const parentDirectory = path.dirname(currentDirectory);
    if (parentDirectory === currentDirectory) return true;
    currentDirectory = parentDirectory;
  }
  return false;
};

export const hasStandardReactJsxConfiguration = (
  fromFilename: string,
  options: StandardReactJsxConfigurationOptions = {},
): boolean => {
  const directory = path.dirname(path.resolve(fromFilename));
  const cacheByDirectory =
    options.requireUnaliasedReact === true
      ? options.allowIdentityPathMapping === true
        ? identityMappedReactJsxByDirectory
        : unaliasedReactJsxByDirectory
      : standardReactJsxByDirectory;
  const cached = cacheByDirectory.get(directory);
  if (cached) {
    replayCrossFileProbes(cached.trace);
    return cached.value;
  }
  const captured = captureCrossFileProbes(() =>
    findStandardReactJsxConfiguration(directory, options),
  );
  cacheByDirectory.set(directory, captured);
  return captured.value;
};

export type SelectedReactJsxDialect = "automatic" | "classic" | "unknown";

export interface SelectedReactJsxConfiguration {
  readonly dialect: SelectedReactJsxDialect;
  readonly verifiedCompilerConfigs: ReadonlySet<string>;
}

const UNKNOWN_REACT_JSX_CONFIGURATION: SelectedReactJsxConfiguration = {
  dialect: "unknown",
  verifiedCompilerConfigs: new Set(),
};

const RELATIVE_JSX_EXTENDS_PATH = /^\.{1,2}\/(?:[\w.-]+\/)*[\w.-]+$/;

// Selected snapshots distinguish a verified missing path from an unavailable read.
export type SelectedJsxCompilerConfigs = ReadonlyMap<string, string | null | undefined>;

const resolveRelativeJsxExtendsPaths = (
  configPath: string,
  reference: unknown,
): ReadonlyArray<string> => {
  if (typeof reference !== "string" || !RELATIVE_JSX_EXTENDS_PATH.test(reference)) return [];
  const parent = path.resolve(path.dirname(configPath), reference);
  return parent.endsWith(".json") ? [parent] : [parent, parent + ".json"];
};

export const getSelectedJsxConfigExtendsPaths = (
  configPath: string,
  source: string,
): ReadonlyArray<string> => {
  if (Buffer.byteLength(source) > CROSS_FILE_PARSE_MAX_BYTES) return [];
  return resolveRelativeJsxExtendsPaths(configPath, parseTsconfigJson(source, "jsonc")?.extends);
};

const readSelectedJsxConfig = (
  configPath: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  selectedCompilerConfigs?: SelectedJsxCompilerConfigs,
): Record<string, unknown> | null | undefined => {
  if (selectedCompilerConfigs) {
    if (!selectedCompilerConfigs.has(configPath)) return null;
    const source = selectedCompilerConfigs.get(configPath);
    if (source === undefined) return undefined;
    if (source === null || Buffer.byteLength(source) > CROSS_FILE_PARSE_MAX_BYTES) return null;
    const selected = parseTsconfigJson(source, "jsonc");
    return Array.isArray(selected) ? null : selected;
  }
  if (omittedRuntimeConfigs?.has(configPath)) return undefined;
  recordExistenceProbe(configPath);
  recordContentProbe(configPath);
  recordRealpathProbe(configPath);
  recordDirectoryProbe(path.dirname(configPath));
  const entry = fs.lstatSync(configPath, { throwIfNoEntry: false });
  if (!entry) return undefined;
  if (
    !entry.isFile() ||
    entry.size > CROSS_FILE_PARSE_MAX_BYTES ||
    fs.realpathSync.native(configPath) !== configPath
  ) {
    return null;
  }
  const config = parseTsconfigFile(configPath, [], "jsonc");
  return Array.isArray(config) ? null : config;
};

const readSelectedJsxConfigDialect = (
  configPath: string,
  config: Record<string, unknown>,
  rootDirectory: string | undefined,
  omittedRuntimeConfigs: ReadonlySet<string> | undefined,
  visited: Set<string>,
  selectedCompilerConfigs?: SelectedJsxCompilerConfigs,
): SelectedReactJsxDialect | undefined => {
  if (
    visited.size > TSCONFIG_EXTENDS_MAX_DEPTH ||
    visited.has(configPath) ||
    Object.hasOwn(config, "references") ||
    JSX_RUNTIME_SPECIFIERS.some((specifier) => hasUnsupportedOrMatchingAlias(config, specifier))
  ) {
    return "unknown";
  }
  visited.add(configPath);
  const options = isObjectRecord(config.compilerOptions) ? config.compilerOptions : {};
  const { jsx, jsxImportSource, jsxFactory, jsxFragmentFactory } = options;
  if (
    (jsxImportSource !== undefined && jsxImportSource !== "react") ||
    (jsxFactory !== undefined && jsxFactory !== "React.createElement") ||
    (jsxFragmentFactory !== undefined && jsxFragmentFactory !== "React.Fragment")
  ) {
    return "unknown";
  }

  let inherited: SelectedReactJsxDialect | undefined;
  if (Object.hasOwn(config, "extends")) {
    const [exact, fallback] = resolveRelativeJsxExtendsPaths(configPath, config.extends);
    if (!exact || (rootDirectory && !isPathInside(exact, rootDirectory))) return "unknown";
    let parentPath = exact;
    let parent = readSelectedJsxConfig(parentPath, omittedRuntimeConfigs, selectedCompilerConfigs);
    if (parent === undefined && fallback) {
      parentPath = fallback;
      parent = readSelectedJsxConfig(parentPath, omittedRuntimeConfigs, selectedCompilerConfigs);
    }
    if (!parent) return "unknown";
    inherited = readSelectedJsxConfigDialect(
      parentPath,
      parent,
      rootDirectory,
      omittedRuntimeConfigs,
      visited,
      selectedCompilerConfigs,
    );
    if (inherited === "unknown") return "unknown";
  }
  if (jsx === undefined) return inherited;
  if (jsx === "react") return "classic";
  if (jsx === "react-jsx" || jsx === "react-jsxdev") return "automatic";
  return "unknown";
};

export const getSelectedReactJsxConfiguration = (
  fromFilename: string | undefined,
  rootDirectory?: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  selectedCompilerConfigs?: SelectedJsxCompilerConfigs,
): SelectedReactJsxConfiguration => {
  if (!fromFilename || !path.isAbsolute(fromFilename)) return UNKNOWN_REACT_JSX_CONFIGURATION;
  const filename = path.normalize(fromFilename);
  const root = rootDirectory === undefined ? undefined : path.resolve(rootDirectory);
  if (root && !isPathInside(filename, root)) return UNKNOWN_REACT_JSX_CONFIGURATION;
  try {
    recordExistenceProbe(filename);
    recordRealpathProbe(filename);
    if (
      !fs.statSync(filename, { throwIfNoEntry: false })?.isFile() ||
      fs.realpathSync.native(filename) !== filename
    ) {
      return UNKNOWN_REACT_JSX_CONFIGURATION;
    }
    // TypeScript does not use a Git boundary when looking for compiler config.
    let directory = path.dirname(filename);
    let dialect: SelectedReactJsxDialect = "unknown";
    const verifiedCompilerConfigs = new Set<string>();
    for (let depth = 0; depth < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; depth++) {
      let hasConfig = false;
      for (const configName of TSCONFIG_FILE_NAMES) {
        const configPath = path.join(directory, configName);
        const config = readSelectedJsxConfig(
          configPath,
          omittedRuntimeConfigs,
          selectedCompilerConfigs,
        );
        if (config === undefined) {
          if (selectedCompilerConfigs) verifiedCompilerConfigs.add(configPath);
          continue;
        }
        if (!config || hasConfig) return UNKNOWN_REACT_JSX_CONFIGURATION;
        hasConfig = true;
        const configChain = new Set<string>();
        const selected = readSelectedJsxConfigDialect(
          configPath,
          config,
          root,
          omittedRuntimeConfigs,
          configChain,
          selectedCompilerConfigs,
        );
        if (!selected || selected === "unknown") return UNKNOWN_REACT_JSX_CONFIGURATION;
        // A surrounding project can also select the source. If its known mode
        // differs, the source alone does not establish which emitter applies.
        if (dialect !== "unknown" && dialect !== selected) return UNKNOWN_REACT_JSX_CONFIGURATION;
        dialect = selected;
        for (const path of configChain) verifiedCompilerConfigs.add(path);
      }
      const parent = path.dirname(directory);
      if (directory === root || parent === directory) return { dialect, verifiedCompilerConfigs };
      directory = parent;
    }
  } catch {
    // Missing or unreadable inputs cannot establish the selected JSX dialect.
  }
  return UNKNOWN_REACT_JSX_CONFIGURATION;
};

let tsconfigAliasCacheGeneration = 0;

export const getTsconfigAliasCacheGeneration = (): number => tsconfigAliasCacheGeneration;

export const resetTsconfigAliasCaches = (): void => {
  tsconfigAliasCacheGeneration++;
  configByFilePath.clear();
  nearestTsconfigByDirectory.clear();
  standardReactJsxByDirectory.clear();
  unaliasedReactJsxByDirectory.clear();
  identityMappedReactJsxByDirectory.clear();
};
