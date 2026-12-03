import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS } from "../constants/thresholds.js";
import {
  recordContentProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./cross-file-probe-recorder.js";
import {
  hasExpectedNpmLauncher,
  hasStockNodeNpmCompilerEnvironment,
} from "./has-stock-node-npm-compiler-environment.js";
import { hasStockTypeScriptLaunchMembers } from "./has-stock-typescript-launch-members.js";
import { parseTsconfigFile } from "./resolve-tsconfig-alias.js";

const DIRECT_TSC_BUILD = /^tsc (?:-p|--project) tsconfig\.json$/;
const EXACT_TYPESCRIPT_VERSION = /^(\d+)\.(\d+)\.\d+$/;
const TSX_SOURCE_GLOB = /^([\w/-]+)\/\*\*\/\*\.tsx$/;
const NON_SOURCE_DIRECTORIES = new Set(["node_modules", "bower_components", "jspm_packages"]);
const LEADING_AUTOMATIC_PRAGMA = /^\s*\/\*\*?\s*@jsxRuntime[ \t]+automatic[ \t]+\*\//;
const CLASSIC_FACTORY_PRAGMA = /@jsx(?:Frag|Factory)?\s/i;

// A source file can belong to several compiler projects with different
// default JSX modes. Require the file to select the automatic runtime.
export const hasAutomaticTypeScriptJsxPragma = (source: string): boolean =>
  LEADING_AUTOMATIC_PRAGMA.test(source) &&
  !CLASSIC_FACTORY_PRAGMA.test(source) &&
  source.match(/@jsxRuntime\b/gi)?.length === 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const tsconfigIncludesFile = (config: Record<string, unknown>, relativeFile: string): boolean => {
  if (Array.isArray(config.files) && config.files.includes(relativeFile)) return true;
  if (config.exclude !== undefined || !Array.isArray(config.include)) return false;
  if (
    relativeFile
      .split("/")
      .some((component) => component.startsWith(".") || NON_SOURCE_DIRECTORIES.has(component))
  )
    return false;
  return config.include.some((entry: unknown) => {
    if (typeof entry !== "string") return false;
    const prefix = TSX_SOURCE_GLOB.exec(entry)?.[1];
    return Boolean(prefix && relativeFile.startsWith(prefix + "/"));
  });
};

const packageDeclaresDirectTypeScriptEmit = (
  manifest: unknown,
  requiresProductionRoleBuild: boolean,
): boolean => {
  if (
    !isRecord(manifest) ||
    !isRecord(manifest.scripts) ||
    Object.keys(manifest.scripts).length !== (requiresProductionRoleBuild ? 2 : 1) ||
    typeof manifest.scripts.build !== "string" ||
    (requiresProductionRoleBuild
      ? manifest.scripts.build !== "tsc" ||
        manifest.scripts.start !== "node src/main.js" ||
        manifest.type !== "commonjs" ||
        manifest.browser !== undefined ||
        manifest.module !== undefined ||
        manifest.exports !== undefined ||
        manifest.imports !== undefined ||
        manifest["react-native"] !== undefined
      : !DIRECT_TSC_BUILD.test(manifest.scripts.build)) ||
    manifest.overrides !== undefined ||
    manifest.resolutions !== undefined ||
    manifest.pnpm !== undefined ||
    manifest.workspaces !== undefined
  )
    return false;
  const dependencies = isRecord(manifest.dependencies) ? manifest.dependencies : {};
  const devDependencies = isRecord(manifest.devDependencies) ? manifest.devDependencies : {};
  const optionalDependencies = isRecord(manifest.optionalDependencies)
    ? manifest.optionalDependencies
    : {};
  const peerDependencies = isRecord(manifest.peerDependencies) ? manifest.peerDependencies : {};
  if (
    [dependencies, devDependencies, optionalDependencies, peerDependencies].some(
      (dependencyGroup) => dependencyGroup.tsc !== undefined,
    ) ||
    optionalDependencies.typescript !== undefined ||
    peerDependencies.typescript !== undefined ||
    (dependencies.typescript !== undefined && devDependencies.typescript !== undefined)
  )
    return false;

  const typescript = devDependencies.typescript ?? dependencies.typescript;
  if (typeof typescript !== "string") return false;
  if (requiresProductionRoleBuild) return typescript === "5.9.3";
  const version = EXACT_TYPESCRIPT_VERSION.exec(typescript);
  if (!version) return false;
  const major = Number(version[1]);
  return major > 5 || (major === 5 && Number(version[2]) >= 6);
};

const readPackageIfPresent = (directory: string): Record<string, unknown> | null => {
  const manifestPath = join(directory, "package.json");
  recordExistenceProbe(manifestPath);
  if (!existsSync(manifestPath)) return null;
  recordContentProbe(manifestPath);
  const parsed: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (!isRecord(parsed)) throw new Error("Invalid package manifest");
  return parsed;
};

const hasPnpmWorkspace = (directory: string): boolean => {
  const workspace = join(directory, "pnpm-workspace.yaml");
  recordExistenceProbe(workspace);
  return existsSync(workspace);
};

const hasCompetingAncestorBuild = (
  directory: string,
  requiresProductionRoleBuild = false,
): boolean => {
  if (hasPnpmWorkspace(directory)) return true;
  let current = dirname(directory);
  for (let depth = 0; depth < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; depth++) {
    if (current === directory) return false;
    const manifest = readPackageIfPresent(current);
    if (manifest) {
      const scripts = isRecord(manifest.scripts) ? Object.values(manifest.scripts) : [];
      if (
        manifest.workspaces !== undefined ||
        (requiresProductionRoleBuild && scripts.length !== 0) ||
        scripts.some(
          (command) => typeof command === "string" && /(?:^|[\s/\\])tsc(?:[.\s]|$)/.test(command),
        )
      )
        return true;
    }
    if (hasPnpmWorkspace(current)) return true;
    const parent = dirname(current);
    if (parent === current) return false;
    current = parent;
  }
  return true;
};

const resolveDirectTypeScriptJsxBuild = (
  filename: string,
  requiresProductionRoleBuild: boolean,
): string | null => {
  if (!filename.endsWith(".tsx")) return null;
  const file = resolve(filename);
  let directory = dirname(file);
  try {
    for (let depth = 0; depth < CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS; depth++) {
      const manifest = readPackageIfPresent(directory);
      if (!manifest) {
        const parent = dirname(directory);
        if (parent === directory) return null;
        directory = parent;
        continue;
      }
      if (
        !packageDeclaresDirectTypeScriptEmit(manifest, requiresProductionRoleBuild) ||
        hasCompetingAncestorBuild(directory, requiresProductionRoleBuild)
      )
        return null;
      const config = parseTsconfigFile(
        join(directory, "tsconfig.json"),
        [],
        requiresProductionRoleBuild ? "jsonc" : "legacy",
      );
      if (
        !config ||
        config.extends !== undefined ||
        config.references !== undefined ||
        !isRecord(config.compilerOptions)
      )
        return null;
      const options = config.compilerOptions;
      if (
        options.noEmit ||
        options.emitDeclarationOnly ||
        options.outDir !== undefined ||
        options.jsxFactory !== undefined ||
        options.jsxFragmentFactory !== undefined ||
        !tsconfigIncludesFile(config, relative(directory, file).split(sep).join("/"))
      )
        return null;
      const mode = options.jsx;
      if (requiresProductionRoleBuild) {
        return mode === "react-jsx" &&
          options.target === "ES2022" &&
          options.module === "NodeNext" &&
          !options.noResolve &&
          !options.allowJs &&
          (options.verbatimModuleSyntax === undefined || options.verbatimModuleSyntax === false) &&
          (options.moduleResolution === undefined || options.moduleResolution === "NodeNext") &&
          ![
            "jsxImportSource",
            "baseUrl",
            "paths",
            "plugins",
            "outFile",
            "rootDirs",
            "moduleSuffixes",
            "customConditions",
            "importHelpers",
          ].some((key) => Object.hasOwn(options, key))
          ? directory
          : null;
      }
      return mode === "react" || mode === "react-jsx" || mode === "react-jsxdev" ? directory : null;
    }
  } catch {
    return null;
  }
  return null;
};

export const resolveDirectTypeScriptJsxRoot = (filename: string): string | null =>
  resolveDirectTypeScriptJsxBuild(filename, false);

export const resolveDirectTypeScriptProductionRoleBuild = (filename: string): string | null =>
  resolveDirectTypeScriptJsxBuild(filename, true);

export const hasInstalledDirectTypeScriptRoleCompiler = (directory: string): boolean => {
  const launcher = join(directory, "node_modules", ".bin", "tsc");
  recordExistenceProbe(launcher);
  recordRealpathProbe(launcher);
  try {
    return (
      lstatSync(directory, { throwIfNoEntry: false })?.isDirectory() === true &&
      realpathSync.native(directory) === directory &&
      !hasCompetingAncestorBuild(directory, true) &&
      hasStockNodeNpmCompilerEnvironment(directory) &&
      hasExpectedNpmLauncher(launcher, "../typescript/bin/tsc") &&
      hasStockTypeScriptLaunchMembers(join(directory, "node_modules", "typescript"))
    );
  } catch {
    return false;
  }
};
