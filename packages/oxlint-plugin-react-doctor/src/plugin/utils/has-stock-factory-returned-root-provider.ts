import * as fs from "node:fs";
import * as path from "node:path";
import { recordRealpathProbe } from "./cross-file-probe-recorder.js";
import { hasConfiguredReactImportOverrideInDirectory } from "./has-configured-react-import-override.js";
import { readStockDelegatedClassIntervalProviders } from "./has-stock-delegated-class-interval-providers.js";
import { findNearestPackageDirectory } from "./read-nearest-package-manifest.js";
import { hasStockNodeNpmCompilerEnvironment } from "./has-stock-node-npm-compiler-environment.js";
import { readProjectHtmlScripts } from "./read-project-html-scripts.js";
import { readScanOwnedStockViteRoute } from "./read-scan-owned-stock-vite-route.js";

import { createRequire } from "node:module";
import geometryProfile from "./geometry-stock-packages.json" with { type: "json" };
import { readPackageManifest } from "./read-nearest-package-manifest.js";
import { STOCK_TSUP_MEMO_COMPILER_PROFILE } from "./stock-tsup-memo-compiler-profile.js";
import { STOCK_VITE8_CALLBACK_PROFILE } from "./stock-vite8-callback-profile.js";
import { verifyStockNpmCompilerPackages } from "./verify-stock-npm-compiler-packages.js";
import type { StockNpmCompilerProfile } from "./verify-stock-npm-compiler-packages.js";

const RUNTIME_PACKAGE_NAMES = new Set(["react", "react-dom", "scheduler"]);
const STOCK_MODERN_ROOT_PROFILES: ReadonlyArray<StockNpmCompilerProfile> = [
  {
    ...geometryProfile,
    packages: geometryProfile.packages.map(({ entryMembers, ...packageFields }) => ({
      ...packageFields,
      entryMembers: Object.fromEntries(
        Object.entries(entryMembers).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      ),
    })),
  },
  STOCK_TSUP_MEMO_COMPILER_PROFILE,
  STOCK_VITE8_CALLBACK_PROFILE,
];

const hasStockModernRootProvider = (project: string, filename: string): boolean => {
  const importer = path.relative(project, path.dirname(filename));
  const client = "node_modules/react-dom";
  const manifest = readPackageManifest(path.join(project, client));
  if (!manifest) return false;
  const profile = STOCK_MODERN_ROOT_PROFILES.find(({ packages }) =>
    packages.some((entry) => entry.name === "react-dom" && entry.version === manifest.version),
  );
  if (!profile) return false;
  const schedulers = profile.packages.filter(({ name }) => name === "scheduler");
  const scheduler =
    schedulers.find(({ directory }) => directory === client + "/node_modules/scheduler") ??
    schedulers[0];
  if (!scheduler) return false;
  const packages = profile.packages.filter(
    (item) =>
      RUNTIME_PACKAGE_NAMES.has(item.name) && (item.name !== "scheduler" || item === scheduler),
  );
  if (packages.length !== 3) return false;
  const edges = [
    { issuer: importer, specifier: "react", target: "node_modules/react" },
    { issuer: importer, specifier: "react-dom", target: client },
    { issuer: client, specifier: "react", target: "node_modules/react" },
    { issuer: client + "/cjs", specifier: "react", target: "node_modules/react" },
    { issuer: client, specifier: "scheduler", target: scheduler.directory },
    { issuer: client + "/cjs", specifier: "scheduler", target: scheduler.directory },
  ];
  const resolve = createRequire(filename).resolve;
  return (
    verifyStockNpmCompilerPackages(project, { packages, edges, missing: [] }) &&
    resolve("react") === path.join(project, "node_modules/react/index.js") &&
    resolve("react-dom/client") === path.join(project, client, "client.js")
  );
};

const hasOnlySelectedHtml = (project: string, selected: string): boolean => {
  const directories = [project];
  let remainingEntries = 1024;
  for (const directory of directories) {
    const entries = fs.readdirSync(directory, { withFileTypes: true });
    remainingEntries -= entries.length;
    if (remainingEntries < 0) return false;
    for (const entry of entries) {
      // Vite's build proof uses dist as its output and selects the other
      // project directories as potential source and public inputs.
      if (directory === project && [".git", "dist", "node_modules"].includes(entry.name)) continue;
      const entryPath = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) return false;
      if (entry.isDirectory()) directories.push(entryPath);
      else if (/\.html?$/iu.test(entry.name) && entryPath !== selected) return false;
    }
  }
  return true;
};

const hasSelectedStockViteEntry = (project: string, filename: string): boolean => {
  if (!hasStockNodeNpmCompilerEnvironment(project)) return false;
  const route = readScanOwnedStockViteRoute({
    filename,
    targetDirectory: project,
    relevantSources: [filename],
    runtime: {
      platform: "linux",
      architecture: "x64",
      libc: "glibc",
      esbuildBinaryOverride: false,
    },
  });
  if (
    !route ||
    route.selected.moduleEntry !== filename ||
    route.profile.aliases.length !== 0 ||
    route.profile.effects.length !== 1 ||
    !hasOnlySelectedHtml(project, route.selected.htmlFile)
  ) {
    return false;
  }
  const verifiedConfig = new Set([route.selected.configFile]);
  if (
    ["react", "react-dom/client", "scheduler"].some((source) =>
      hasConfiguredReactImportOverrideInDirectory(
        path.dirname(filename),
        source,
        undefined,
        verifiedConfig,
        verifiedConfig,
        source === "react",
      ),
    )
  ) {
    return false;
  }
  const scripts = readProjectHtmlScripts(project, route.selected.htmlFile, {
    onlyLocalModuleScripts: true,
    rejectHtmlTemplates: true,
  });
  return (
    scripts !== null &&
    scripts.inlinePrograms.length === 0 &&
    scripts.localEntrypoints.length === 1 &&
    scripts.localEntrypoints[0] === filename
  );
};

export const hasStockFactoryReturnedRootProvider = (filename: string | undefined): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  try {
    recordRealpathProbe(filename);
    if (fs.realpathSync.native(filename) !== filename) return false;
    const project = findNearestPackageDirectory(filename);
    if (!project || !hasSelectedStockViteEntry(project, filename)) return false;
    return (
      readStockDelegatedClassIntervalProviders(project, path.dirname(filename)) !== null ||
      hasStockModernRootProvider(project, filename)
    );
  } catch {
    return false;
  }
};
