import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import {
  REACT_18_DOM_CLIENT_FILES,
  REACT_19_DOM_CLIENT_FILES,
  REACT_DOM_CLIENT_RUNTIME_DIGESTS,
} from "../constants/react-dom-client-runtime-digests.js";
import {
  REACT_18_JSX_RUNTIME_FILES,
  REACT_19_JSX_RUNTIME_FILES,
  REACT_PACKAGE_MANIFEST_DIGESTS,
  REACT_WITH_JSX_RUNTIME_DIGESTS,
} from "../constants/react-jsx-runtime-digests.js";
import { REACT_RUNTIME_DIGESTS } from "../constants/react-runtime-digests.js";
import { CROSS_FILE_PARSE_MAX_BYTES } from "../constants/thresholds.js";
import {
  recordContentProbe,
  recordDirectoryProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./cross-file-probe-recorder.js";
import {
  hasConfiguredReactImportOverride,
  hasConfiguredReactImportOverrideAbove,
  hasConfiguredReactHookOverride,
} from "./has-configured-react-import-override.js";
import { hasConfiguredJsxRuntime } from "./has-configured-jsx-runtime.js";
import { isPathInside } from "./is-path-inside.js";
import {
  findNearestPackageDirectory,
  readPackageManifest,
  resetManifestCaches,
} from "./read-nearest-package-manifest.js";

const usesStockConditionalEntry = (
  entry: unknown,
  defaultFile: string,
  serverFile: string,
): boolean => {
  if (typeof entry !== "object" || entry === null) return false;
  const conditions = Object.keys(entry);
  return (
    conditions.length === 2 &&
    conditions[0] === "react-server" &&
    conditions[1] === "default" &&
    "react-server" in entry &&
    entry["react-server"] === serverFile &&
    "default" in entry &&
    entry.default === defaultFile
  );
};

const usesStockDomBrowserEntries = (browser: unknown, isReact18: boolean): boolean =>
  typeof browser === "object" &&
  browser !== null &&
  Object.keys(browser).length === (isReact18 ? 1 : 2) &&
  "./server.js" in browser &&
  browser["./server.js"] === "./server.browser.js" &&
  (isReact18 || ("./static.js" in browser && browser["./static.js"] === "./static.browser.js"));

const hasDefaultCjsPackageScope = (directory: string): boolean => {
  const cjs = path.join(directory, "cjs");
  // The compiler must see a dangling package.json symlink as a scope ambiguity.
  // Directory membership makes that transition visible to stat-based caches.
  recordDirectoryProbe(cjs);
  return fs.lstatSync(path.join(cjs, "package.json"), { throwIfNoEntry: false }) === undefined;
};

const hasStockRuntime = (
  directory: string,
  packageName: "react" | "react-dom",
  verification: "legacy" | "closed-cjs" | "stock-jsx" = "legacy",
): boolean => {
  recordRealpathProbe(directory);
  const manifest = readPackageManifest(directory);
  if (
    !manifest ||
    manifest.name !== packageName ||
    typeof manifest.version !== "string" ||
    manifest.main !== "index.js" ||
    manifest.module !== undefined ||
    manifest["react-native"] !== undefined ||
    typeof manifest.exports !== "object" ||
    manifest.exports === null ||
    !("." in manifest.exports)
  ) {
    return false;
  }

  const isReact18 = manifest.version.startsWith("18.");
  const isDom = packageName === "react-dom";
  const includeJsxRuntime = verification === "stock-jsx";
  const expected = (
    isDom
      ? REACT_DOM_CLIENT_RUNTIME_DIGESTS
      : includeJsxRuntime
        ? REACT_WITH_JSX_RUNTIME_DIGESTS
        : REACT_RUNTIME_DIGESTS
  ).get(manifest.version);
  if (!expected) return false;

  let files: readonly string[];
  if (isDom) {
    if (
      !("./client" in manifest.exports) ||
      !usesStockDomBrowserEntries(manifest.browser, isReact18)
    )
      return false;
    const rootEntry = manifest.exports["."];
    const clientEntry = manifest.exports["./client"];
    if (
      isReact18
        ? rootEntry !== "./index.js" || clientEntry !== "./client.js"
        : !usesStockConditionalEntry(rootEntry, "./index.js", "./react-dom.react-server.js") ||
          !usesStockConditionalEntry(clientEntry, "./client.js", "./client.react-server.js")
    ) {
      return false;
    }
    files = isReact18 ? REACT_18_DOM_CLIENT_FILES : REACT_19_DOM_CLIENT_FILES;
  } else {
    const serverEntry = isReact18 ? "react.shared-subset.js" : "react.react-server.js";
    if (
      manifest.browser !== undefined ||
      !usesStockConditionalEntry(manifest.exports["."], "./index.js", `./${serverEntry}`)
    ) {
      return false;
    }
    files = [
      "index.js",
      "cjs/react.development.js",
      isReact18 ? "cjs/react.production.min.js" : "cjs/react.production.js",
      serverEntry,
      ...(isReact18
        ? ["cjs/react.shared-subset.development.js", "cjs/react.shared-subset.production.min.js"]
        : ["cjs/react.react-server.development.js", "cjs/react.react-server.production.js"]),
    ];
    if (includeJsxRuntime) {
      const exportEntries = manifest.exports;
      if (!("./jsx-runtime" in exportEntries) || !("./jsx-dev-runtime" in exportEntries))
        return false;
      if (
        isReact18
          ? exportEntries["./jsx-runtime"] !== "./jsx-runtime.js" ||
            exportEntries["./jsx-dev-runtime"] !== "./jsx-dev-runtime.js"
          : !usesStockConditionalEntry(
              exportEntries["./jsx-runtime"],
              "./jsx-runtime.js",
              "./jsx-runtime.react-server.js",
            ) ||
            !usesStockConditionalEntry(
              exportEntries["./jsx-dev-runtime"],
              "./jsx-dev-runtime.js",
              "./jsx-dev-runtime.react-server.js",
            )
      ) {
        return false;
      }
      files = [...files, ...(isReact18 ? REACT_18_JSX_RUNTIME_FILES : REACT_19_JSX_RUNTIME_FILES)];
    }
  }

  const physicalDirectory = fs.realpathSync.native(directory);
  if (verification !== "legacy" && !hasDefaultCjsPackageScope(physicalDirectory)) return false;
  if (includeJsxRuntime) {
    const manifestFile = path.join(physicalDirectory, "package.json");
    recordContentProbe(path.join(directory, "package.json"));
    recordRealpathProbe(manifestFile);
    const info = fs.lstatSync(manifestFile, { throwIfNoEntry: false });
    if (
      !info?.isFile() ||
      info.size > CROSS_FILE_PARSE_MAX_BYTES ||
      createHash("sha256").update(fs.readFileSync(manifestFile)).digest("hex") !==
        REACT_PACKAGE_MANIFEST_DIGESTS.get(manifest.version)
    ) {
      return false;
    }
  }
  const combined = createHash("sha256");
  for (const relative of [...files].sort()) {
    const file = path.join(physicalDirectory, relative);
    recordContentProbe(path.join(directory, relative));
    recordRealpathProbe(file);
    const info = fs.statSync(file, { throwIfNoEntry: false });
    if (
      !info?.isFile() ||
      info.size > CROSS_FILE_PARSE_MAX_BYTES ||
      fs.realpathSync.native(file) !== file
    ) {
      return false;
    }
    combined.update(
      relative + ":" + createHash("sha256").update(fs.readFileSync(file)).digest("hex") + "\n",
    );
  }
  return combined.digest("hex") === expected;
};

// A bare file can win module resolution before the package directory.
const findInstalledProvider = (
  filename: string,
  packageName: "react" | "react-dom" | "scheduler" | "react-hook-form",
  configurationRoot?: string,
  trackPackageSearch = false,
): { readonly path: string; readonly standalone: boolean } | null => {
  let directory = path.dirname(filename);
  while (true) {
    // The ordinary Node package lookup skips node_modules/node_modules. Apply
    // the exact search only to the new JSX proof to preserve existing callers.
    if (!trackPackageSearch || path.basename(directory) !== "node_modules") {
      const modules = path.join(directory, "node_modules");
      if (trackPackageSearch) {
        recordExistenceProbe(modules);
        recordRealpathProbe(modules);
        if (fs.statSync(modules, { throwIfNoEntry: false })?.isDirectory()) {
          recordDirectoryProbe(modules);
        }
      }
      const candidate = path.join(modules, packageName);
      for (const suffix of [".js", ".json", ".node"]) {
        const standaloneEntry = candidate + suffix;
        recordExistenceProbe(standaloneEntry);
        if (fs.existsSync(standaloneEntry)) return { path: standaloneEntry, standalone: true };
      }
      recordExistenceProbe(candidate);
      if (fs.existsSync(candidate)) return { path: candidate, standalone: false };
    }
    if (directory === configurationRoot) return null;
    const parent = path.dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
};

const hasAlternateProviderNear = (
  filename: string,
  packageName: "react" | "react-dom",
  configurationRoot?: string,
): boolean => {
  const installed = findInstalledProvider(filename, packageName, configurationRoot);
  return Boolean(
    installed && (installed.standalone || !hasStockRuntime(installed.path, packageName)),
  );
};

export const hasAlternateInstalledReactProvider = (
  filename: string | undefined,
  packageName: "react" | "react-dom" = "react",
  configurationRoot?: string,
  omittedRuntimeConfigs?: ReadonlySet<string>,
  includeTestProviders = false,
): boolean => {
  if (!filename || !path.isAbsolute(filename)) return true;
  try {
    if (hasAlternateProviderNear(filename, packageName, configurationRoot)) return true;
    const file = fs.lstatSync(filename, { throwIfNoEntry: false });
    if (!file) return false;
    recordRealpathProbe(filename);
    const physicalFilename = fs.realpathSync.native(filename);
    if (physicalFilename === filename) return false;
    if (configurationRoot !== undefined) recordRealpathProbe(configurationRoot);
    const physicalConfigurationRoot =
      configurationRoot === undefined ? undefined : fs.realpathSync.native(configurationRoot);
    if (physicalConfigurationRoot && !isPathInside(physicalFilename, physicalConfigurationRoot)) {
      return true;
    }
    const source = packageName === "react-dom" ? "react-dom/client" : "react";
    return (
      (includeTestProviders &&
        hasConfiguredReactHookOverride(
          physicalFilename,
          physicalConfigurationRoot,
          omittedRuntimeConfigs,
        )) ||
      hasConfiguredReactImportOverride(
        physicalFilename,
        source,
        physicalConfigurationRoot,
        omittedRuntimeConfigs,
      ) ||
      hasAlternateProviderNear(physicalFilename, packageName, physicalConfigurationRoot)
    );
  } catch {
    return true;
  }
};

const resolveStockReactJsxPackage = (
  importer: string,
  configurationRoot?: string,
): string | null => {
  const selected = findInstalledProvider(importer, "react", configurationRoot, true);
  if (!selected || selected.standalone || !hasStockRuntime(selected.path, "react", "stock-jsx")) {
    return null;
  }
  return fs.realpathSync.native(selected.path);
};

// Physical provenance only. The caller separately checks its selected compiler configuration.
export const hasStockInstalledReactJsxRuntime = (
  filename: string | undefined,
  configurationRoot?: string,
): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  try {
    const importer = path.normalize(filename);
    const lexicalRoot =
      configurationRoot === undefined ? undefined : path.resolve(configurationRoot);
    if (lexicalRoot && !isPathInside(importer, lexicalRoot)) return false;
    recordExistenceProbe(importer);
    recordRealpathProbe(importer);
    if (!fs.statSync(importer, { throwIfNoEntry: false })?.isFile()) return false;
    const physicalImporter = fs.realpathSync.native(importer);
    if (lexicalRoot) recordRealpathProbe(lexicalRoot);
    const physicalRoot = lexicalRoot && fs.realpathSync.native(lexicalRoot);
    if (physicalRoot && !isPathInside(physicalImporter, physicalRoot)) return false;
    const selected = resolveStockReactJsxPackage(importer, lexicalRoot);
    return (
      selected !== null &&
      (physicalImporter === importer ||
        resolveStockReactJsxPackage(physicalImporter, physicalRoot) === selected)
    );
  } catch {
    return false;
  }
};

const REACT_HOOK_FORM_PROVIDER = "react-hook-form";
const stockReactHookFormRelease = {
  "package.json": "e3eeb0c1e75cf46c24815a508d14f6aa69e246938b657188fbbc04db00ab3ac8",
  "dist/index.cjs.js": "73de00a9d032954fd4949e917e1598db6d1043c3269b8ac476487f38b3acb8a7",
  "dist/index.esm.mjs": "5448c782912184c88b036e2910c42572dc83b3afe039a3eb600ffcb8a4d506d4",
  "dist/react-server.esm.mjs": "161aae9e5504546b2e1eb6de90e853e62ecb19ba314514fd6f7600493479d2c7",
};

export const hasStockReactHookFormProvider = (filename: string | undefined): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  try {
    recordExistenceProbe(filename);
    recordRealpathProbe(filename);
    if (
      !fs.lstatSync(filename, { throwIfNoEntry: false })?.isFile() ||
      fs.realpathSync.native(filename) !== filename
    )
      return false;
    const root = findNearestPackageDirectory(filename);
    const manifest = root && readPackageManifest(root);
    if (
      !root ||
      !manifest ||
      manifest.dependencies?.[REACT_HOOK_FORM_PROVIDER] !== "7.71.2" ||
      hasConfiguredReactHookOverride(filename) ||
      hasConfiguredJsxRuntime(filename) ||
      hasAlternateInstalledReactProvider(filename, "react-dom", root) ||
      hasConfiguredReactImportOverride(filename, REACT_HOOK_FORM_PROVIDER)
    )
      return false;

    const installed = findInstalledProvider(filename, REACT_HOOK_FORM_PROVIDER, root, true);
    if (!installed || installed.standalone) return false;
    recordRealpathProbe(installed.path);
    const folder = fs.realpathSync.native(installed.path);
    const nestedManifest = path.join(folder, "dist/package.json");
    // Like the React CJS check, directory membership detects dangling manifest links.
    recordDirectoryProbe(path.dirname(nestedManifest));
    recordExistenceProbe(nestedManifest);
    if (fs.lstatSync(nestedManifest, { throwIfNoEntry: false })) return false;

    for (const [member, digest] of Object.entries(stockReactHookFormRelease)) {
      const file = path.join(folder, member);
      recordContentProbe(file);
      recordRealpathProbe(file);
      const info = fs.lstatSync(file, { throwIfNoEntry: false });
      if (
        !info?.isFile() ||
        info.size > CROSS_FILE_PARSE_MAX_BYTES ||
        fs.realpathSync.native(file) !== file ||
        createHash("sha256").update(fs.readFileSync(file)).digest("hex") !== digest
      )
        return false;
    }

    const react = resolveStockReactJsxPackage(filename, root);
    return (
      react !== null &&
      resolveStockReactJsxPackage(path.join(folder, "dist/index.esm.mjs")) === react &&
      resolveStockReactJsxPackage(path.join(folder, "dist/index.cjs.js")) === react
    );
  } catch {
    return false;
  }
};

const REACT_HOST_SOURCES = ["react-dom/client", "scheduler"];

export const hasOmittedReactHostOverride = (directory: string): boolean => {
  resetManifestCaches();
  return REACT_HOST_SOURCES.some((source) =>
    hasConfiguredReactImportOverrideAbove(directory, undefined, source),
  );
};

interface ReactHostProviderDirectories {
  readonly react: string;
  readonly "react-dom": string;
}

const resolveInstalledDirectory = (
  filename: string,
  packageName: keyof ReactHostProviderDirectories,
): string | null => {
  const installed = findInstalledProvider(filename, packageName, undefined, true);
  if (!installed || installed.standalone) return null;
  const directory = fs.realpathSync.native(installed.path);
  return fs.statSync(directory).isDirectory() ? directory : null;
};

export const resolveSnapshotReactHostOrigin = (
  logicalFilename: string,
  physicalRootFilename: string,
): ReactHostProviderDirectories | null => {
  try {
    const current = fs.lstatSync(logicalFilename, { throwIfNoEntry: false });
    const physicalFilename = current
      ? fs.realpathSync.native(logicalFilename)
      : path.join(
          fs.realpathSync.native(path.dirname(logicalFilename)),
          path.basename(logicalFilename),
        );
    // A relocated child importer can carry an original scope that the snapshot cannot mirror.
    if (physicalFilename !== physicalRootFilename) return null;
    const react = resolveInstalledDirectory(logicalFilename, "react");
    const reactDom = resolveInstalledDirectory(logicalFilename, "react-dom");
    if (
      !react ||
      !reactDom ||
      (physicalFilename !== logicalFilename &&
        (resolveInstalledDirectory(physicalFilename, "react") !== react ||
          resolveInstalledDirectory(physicalFilename, "react-dom") !== reactDom))
    ) {
      return null;
    }
    return { react, "react-dom": reactDom };
  } catch {
    return null;
  }
};

// The first batching-dependent proof is covered by the measured 18.3.1 client.
const STOCK_BATCHED_CLIENT_VERSION = "18.3.1";
const STOCK_SCHEDULER_VERSION = "0.23.2";
const STOCK_SCHEDULER_ENTRY_DIGESTS = new Map([
  ["index.js", "b413b3aac7bd209fd82cbe2241fda1467558daaef830744f45ed8396fac9185e"],
  [
    "cjs/scheduler.development.js",
    "22e3d959dc9f9cd59fca4e1fc95fecb9fde4d2cb8ecadbd279137ada995983ac",
  ],
  [
    "cjs/scheduler.production.min.js",
    "f6cb8cf42696980c702f6b879417ab8bd489660485eb012b46f67e92e18a78ee",
  ],
]);

const resolveStockBatchedClientPackage = (
  filename: string,
  packageName: "react" | "react-dom",
): string | null => {
  const installed = findInstalledProvider(filename, packageName);
  const manifest = installed && !installed.standalone ? readPackageManifest(installed.path) : null;
  if (
    !installed ||
    installed.standalone ||
    manifest?.version !== STOCK_BATCHED_CLIENT_VERSION ||
    manifest.type === "module" ||
    !hasStockRuntime(installed.path, packageName, "closed-cjs")
  ) {
    return null;
  }
  const directory = fs.realpathSync.native(installed.path);
  const resolve = createRequire(filename).resolve;
  if (resolve(packageName) !== path.join(directory, "index.js")) return null;
  if (
    packageName === "react-dom" &&
    resolve("react-dom/client") !== path.join(directory, "client.js")
  ) {
    return null;
  }
  return directory;
};

const hasStockScheduler = (filename: string): boolean => {
  const installed = findInstalledProvider(filename, "scheduler");
  if (!installed || installed.standalone) return false;
  const directory = installed.path;
  recordRealpathProbe(directory);
  const manifest = readPackageManifest(directory);
  if (
    manifest?.name !== "scheduler" ||
    manifest.version !== STOCK_SCHEDULER_VERSION ||
    manifest.main !== "index.js" ||
    manifest.exports !== undefined ||
    manifest.module !== undefined ||
    manifest.browser !== undefined ||
    manifest["react-native"] !== undefined ||
    manifest.type === "module"
  ) {
    return false;
  }
  const physicalDirectory = fs.realpathSync.native(directory);
  if (
    createRequire(filename).resolve("scheduler") !== path.join(physicalDirectory, "index.js") ||
    !hasDefaultCjsPackageScope(physicalDirectory)
  ) {
    return false;
  }
  for (const [relative, expected] of STOCK_SCHEDULER_ENTRY_DIGESTS) {
    const file = path.join(physicalDirectory, relative);
    recordContentProbe(path.join(directory, relative));
    recordRealpathProbe(file);
    const info = fs.statSync(file, { throwIfNoEntry: false });
    if (
      !info?.isFile() ||
      info.size > CROSS_FILE_PARSE_MAX_BYTES ||
      fs.realpathSync.native(file) !== file ||
      createHash("sha256").update(fs.readFileSync(file)).digest("hex") !== expected
    ) {
      return false;
    }
  }
  return true;
};

export const hasStockBatchedReactDomClient = (filename: string | undefined): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  try {
    recordRealpathProbe(filename);
    const physicalFile = fs.realpathSync.native(filename);
    if (
      [filename, physicalFile].some(
        (sourceFile) =>
          hasConfiguredReactImportOverride(sourceFile, "react-dom/client") ||
          hasConfiguredReactImportOverride(sourceFile, "scheduler"),
      )
    ) {
      return false;
    }
    const react = resolveStockBatchedClientPackage(filename, "react");
    const reactDom = resolveStockBatchedClientPackage(filename, "react-dom");
    if (!react || !reactDom) return false;
    const rendererEntry = path.join(reactDom, "cjs", "react-dom.development.js");
    return (
      (physicalFile === filename ||
        (resolveStockBatchedClientPackage(physicalFile, "react") === react &&
          resolveStockBatchedClientPackage(physicalFile, "react-dom") === reactDom)) &&
      resolveStockBatchedClientPackage(rendererEntry, "react") === react &&
      hasStockScheduler(rendererEntry)
    );
  } catch {
    return false;
  }
};

export const hasAlternateReactHookProvider = (filename: string | undefined): boolean =>
  filename === undefined ||
  hasConfiguredReactImportOverride(filename, "react") ||
  hasAlternateInstalledReactProvider(filename);

export const mayUseGuardedNestedCopyReactHost = (sourceText: string): boolean =>
  sourceText.includes("...") &&
  ((sourceText.includes("react-dom/client") &&
    sourceText.includes("createRoot") &&
    sourceText.includes("useState")) ||
    sourceText.includes("\\"));
