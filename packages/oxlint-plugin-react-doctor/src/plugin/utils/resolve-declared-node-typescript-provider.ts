import * as fs from "node:fs";
import * as path from "node:path";
import {
  captureCrossFileProbes,
  recordExistenceProbe,
  recordRealpathProbe,
  replayCrossFileProbes,
  type CapturedCrossFileProbes,
} from "./cross-file-probe-recorder.js";
import { hasConfiguredReactImportOverride } from "./has-configured-react-import-override.js";
import { hasExpectedNpmLauncher } from "./has-stock-node-npm-compiler-environment.js";
import { hasStockTypeScriptLaunchMembers } from "./has-stock-typescript-launch-members.js";
import { isPathInside } from "./is-path-inside.js";
import {
  findNearestPackageDirectory,
  readPackageManifest,
  type PackageManifest,
} from "./read-nearest-package-manifest.js";
import { resolveUniqueRelativeFileImportPath } from "./resolve-relative-import-path.js";
import { parseTsconfigFile } from "./resolve-tsconfig-alias.js";

const isUnlinkedRegularFile = (filename: string): boolean => {
  recordExistenceProbe(filename);
  recordRealpathProbe(filename);
  try {
    return Boolean(
      fs.lstatSync(filename, { throwIfNoEntry: false })?.isFile() &&
      fs.realpathSync.native(filename) === filename,
    );
  } catch {
    return false;
  }
};

const hasUnconfiguredCompilerAncestry = (root: string): boolean => {
  // npm scripts prioritize node_modules/.bin from the package and its ancestors.
  for (let directory = root; ; directory = path.dirname(directory)) {
    const nodeShadow = path.join(directory, "node_modules", ".bin", "node");
    const npmConfiguration = path.join(directory, ".npmrc");
    recordExistenceProbe(nodeShadow);
    recordExistenceProbe(npmConfiguration);
    if (
      fs.lstatSync(nodeShadow, { throwIfNoEntry: false }) !== undefined ||
      fs.lstatSync(npmConfiguration, { throwIfNoEntry: false }) !== undefined
    ) {
      return false;
    }
    if (directory === path.dirname(directory)) return true;
  }
};

const compilerByManifest = new WeakMap<PackageManifest, CapturedCrossFileProbes<boolean>>();

const hasVerifiedCompiler = (directory: string, manifest: PackageManifest): boolean => {
  const cached = compilerByManifest.get(manifest);
  if (cached) {
    replayCrossFileProbes(cached.trace);
    return cached.value;
  }
  const checked = captureCrossFileProbes(() => {
    const tsc = path.join(directory, "node_modules", ".bin", "tsc");
    recordExistenceProbe(tsc);
    recordRealpathProbe(tsc);
    try {
      return (
        hasUnconfiguredCompilerAncestry(directory) &&
        hasExpectedNpmLauncher(tsc, "../typescript/bin/tsc") &&
        hasStockTypeScriptLaunchMembers(path.join(directory, "node_modules", "typescript"))
      );
    } catch {
      return false;
    }
  });
  compilerByManifest.set(manifest, checked);
  return checked.value;
};

export const resolveDeclaredNodeTypescriptProvider = (
  importer: string,
  specifier: string,
): string | null => {
  if (
    !path.isAbsolute(importer) ||
    path.extname(importer) !== ".ts" ||
    importer.endsWith(".d.ts") ||
    (!specifier.startsWith("./") && !specifier.startsWith("../")) ||
    /[!?#\\]/u.test(specifier) ||
    path.extname(specifier) !== ".js"
  ) {
    return null;
  }

  const packageDirectory = findNearestPackageDirectory(importer);
  if (!packageDirectory || packageDirectory.split(path.sep).includes("node_modules")) return null;
  const manifest = readPackageManifest(packageDirectory);
  if (
    !manifest ||
    manifest.type !== "module" ||
    typeof manifest.engines?.node !== "string" ||
    !/\d/u.test(manifest.engines.node) ||
    manifest.devDependencies?.typescript !== "5.9.3" ||
    manifest.scripts?.prebuild !== undefined ||
    manifest.scripts?.postbuild !== undefined ||
    manifest.browser !== undefined ||
    manifest.module !== undefined ||
    manifest["react-native"] !== undefined ||
    (manifest.scripts?.build !== "tsc" && manifest.scripts?.build !== "tsc -p tsconfig.json")
  ) {
    return null;
  }

  const tsconfig = path.join(packageDirectory, "tsconfig.json");
  if (!isUnlinkedRegularFile(tsconfig)) return null;
  const config = parseTsconfigFile(tsconfig, undefined, "jsonc");
  const options = config?.compilerOptions;
  if (
    !config ||
    ["extends", "files", "include", "exclude", "references"].some((key) =>
      Object.hasOwn(config, key),
    ) ||
    typeof options !== "object" ||
    options === null ||
    !("module" in options) ||
    options.module !== "NodeNext" ||
    !("moduleResolution" in options) ||
    options.moduleResolution !== "NodeNext" ||
    ("noEmit" in options && options.noEmit !== false) ||
    ("emitDeclarationOnly" in options && options.emitDeclarationOnly !== false) ||
    ["outFile", "paths", "baseUrl", "plugins", "rootDirs", "moduleSuffixes"].some((key) =>
      Object.hasOwn(options, key),
    )
  ) {
    return null;
  }

  const provider = resolveUniqueRelativeFileImportPath(importer, specifier);
  return provider &&
    path.extname(provider) === ".ts" &&
    !provider.endsWith(".d.ts") &&
    isPathInside(provider, packageDirectory) &&
    findNearestPackageDirectory(provider) === packageDirectory &&
    isUnlinkedRegularFile(importer) &&
    isUnlinkedRegularFile(provider) &&
    !hasConfiguredReactImportOverride(importer, "react") &&
    !hasConfiguredReactImportOverride(importer, specifier) &&
    !hasConfiguredReactImportOverride(provider, "react") &&
    !hasConfiguredReactImportOverride(provider, specifier) &&
    hasVerifiedCompiler(packageDirectory, manifest)
    ? provider
    : null;
};
