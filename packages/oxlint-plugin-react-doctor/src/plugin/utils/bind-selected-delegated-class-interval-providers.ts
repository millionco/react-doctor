import { lstatSync, realpathSync } from "node:fs";
import * as path from "node:path";
import {
  REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  RUNTIME_BUILD_CONFIG_FILENAMES,
} from "../constants/fast-refresh.js";
import { recordDirectoryProbe, recordRealpathProbe } from "./cross-file-probe-recorder.js";
import { readStockDelegatedClassIntervalProviders } from "./has-stock-delegated-class-interval-providers.js";
import { readProviderMember } from "./stock-vite-providers/resolve-stock-physical-entry.js";

export const DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS: readonly string[] = [
  "package.json",
  "pnpm-workspace.yaml",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  ".npmrc",
  "tsconfig.json",
  "jsconfig.json",
  ...new Set([...RUNTIME_BUILD_CONFIG_FILENAMES, ...REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES]),
];

const MANIFEST_FIELDS = new Set([
  "name",
  "private",
  "type",
  "description",
  "version",
  "license",
  "dependencies",
]);
const BARE_FILE_SUFFIXES = [".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".json", ".node"];

interface SelectedDelegatedIntervalBindingInput {
  readonly originalRoot: string;
  readonly emittedRoot: string;
  readonly sourceBasename: string;
  // Only trusted CLI materialization may supply these facts. A missing map entry
  // means absent in the selected view; an explicit null means ambiguous or unreadable.
  readonly selectedRootConfig: ReadonlyMap<string, string | null> | null;
  readonly selectedUsesStockBrowserResolver: boolean;
  readonly untrackedAndExternalRuntimeConfigExcluded: boolean;
}

export const hasSupportedDelegatedIntervalManifest = (text: string): boolean => {
  try {
    const value = JSON.parse(text) as Record<string, unknown> | null;
    if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value) ||
      Object.keys(value).some((key) => !MANIFEST_FIELDS.has(key))
    )
      return false;
    const dependencies = value.dependencies as Record<string, unknown> | null;
    return Boolean(
      dependencies &&
      typeof dependencies === "object" &&
      Object.keys(dependencies).length === 3 &&
      dependencies.react === "18.3.1" &&
      dependencies["react-dom"] === "18.3.1" &&
      dependencies.scheduler === "0.23.2",
    );
  } catch {
    return false;
  }
};

const isRegularPhysicalFile = (filename: string): boolean => {
  recordRealpathProbe(filename);
  return Boolean(
    lstatSync(filename, { throwIfNoEntry: false })?.isFile() && realpathSync(filename) === filename,
  );
};

const matchingProjectedPackage = (
  emittedModules: string,
  packageName: string,
  expectedDirectory: string,
): boolean => {
  const lexical = path.join(emittedModules, packageName);
  recordRealpathProbe(lexical);
  return Boolean(
    lstatSync(lexical, { throwIfNoEntry: false })?.isSymbolicLink() &&
    realpathSync(lexical) === expectedDirectory &&
    !BARE_FILE_SUFFIXES.some((suffix) => lstatSync(lexical + suffix, { throwIfNoEntry: false })),
  );
};

/** First qualified snapshot slice: one regular file at the physical project root. */
export const bindSelectedDelegatedClassIntervalProviders = ({
  originalRoot,
  emittedRoot,
  sourceBasename,
  selectedRootConfig,
  selectedUsesStockBrowserResolver,
  untrackedAndExternalRuntimeConfigExcluded,
}: SelectedDelegatedIntervalBindingInput): boolean => {
  if (
    !selectedUsesStockBrowserResolver ||
    !untrackedAndExternalRuntimeConfigExcluded ||
    !selectedRootConfig ||
    !path.isAbsolute(originalRoot) ||
    !path.isAbsolute(emittedRoot) ||
    originalRoot === emittedRoot ||
    !/^[\w.-]+\.jsx$/u.test(sourceBasename)
  ) {
    return false;
  }
  const selectedManifest = selectedRootConfig.get("package.json");
  if (
    typeof selectedManifest !== "string" ||
    DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS.some(
      (name) => name !== "package.json" && selectedRootConfig.has(name),
    )
  ) {
    return false;
  }
  try {
    recordRealpathProbe(originalRoot);
    recordRealpathProbe(emittedRoot);
    if (
      !hasSupportedDelegatedIntervalManifest(selectedManifest) ||
      realpathSync(originalRoot) !== originalRoot ||
      realpathSync(emittedRoot) !== emittedRoot ||
      !isRegularPhysicalFile(path.join(originalRoot, sourceBasename)) ||
      !isRegularPhysicalFile(path.join(emittedRoot, sourceBasename)) ||
      readProviderMember(path.join(originalRoot, "package.json"))?.toString("utf8") !==
        selectedManifest ||
      readProviderMember(path.join(emittedRoot, "package.json"))?.toString("utf8") !==
        selectedManifest
    ) {
      return false;
    }
    recordDirectoryProbe(emittedRoot);
    if (
      DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS.some(
        (name) =>
          name !== "package.json" &&
          lstatSync(path.join(emittedRoot, name), { throwIfNoEntry: false }),
      )
    ) {
      return false;
    }
    const emittedModules = path.join(emittedRoot, "node_modules");
    recordDirectoryProbe(emittedModules);
    recordRealpathProbe(emittedModules);
    if (realpathSync(emittedModules) !== emittedModules || !lstatSync(emittedModules).isDirectory())
      return false;
    const original = readStockDelegatedClassIntervalProviders(originalRoot, originalRoot);
    // ReactDOM's checked closure searches for React and Scheduler from the same
    // physical renderer directory that both original and projected clients reach.
    const originalModules = path.join(originalRoot, "node_modules");
    return Boolean(
      original &&
      original.react === path.join(originalModules, "react") &&
      original.reactDom === path.join(originalModules, "react-dom") &&
      original.scheduler === path.join(originalModules, "scheduler") &&
      matchingProjectedPackage(emittedModules, "react", original.react) &&
      matchingProjectedPackage(emittedModules, "react-dom", original.reactDom),
    );
  } catch {
    return false;
  }
};
