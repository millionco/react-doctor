import { lstatSync, realpathSync } from "node:fs";
import * as path from "node:path";
import { recordDirectoryProbe, recordRealpathProbe } from "./cross-file-probe-recorder.js";
import { REACT, REACT_DOM, SCHEDULER } from "./delegated-class-interval-provider-contracts.js";
import { resolveStockPhysicalEntry } from "./stock-vite-providers/resolve-stock-physical-entry.js";

const PROFILES = [
  ["node-import", "node-require"],
  ["vite-production-import", "vite-production-require"],
] as const;

interface DelegatedClassIntervalProviders {
  readonly react: string;
  readonly reactDom: string;
  readonly scheduler: string;
}

// The caller must establish the selected runtime configuration independently.
export const readStockDelegatedClassIntervalProviders = (
  projectRoot: string,
  importerDirectory: string,
): DelegatedClassIntervalProviders | null => {
  try {
    recordRealpathProbe(projectRoot);
    recordRealpathProbe(importerDirectory);
    if (
      realpathSync(projectRoot) !== projectRoot ||
      realpathSync(importerDirectory) !== importerDirectory
    )
      return null;
    recordDirectoryProbe(path.join(projectRoot, "node_modules"));
    let closure: DelegatedClassIntervalProviders | null = null;
    const verified = PROFILES.every(([importProfile, requireProfile]) => {
      const react = resolveStockPhysicalEntry({
        projectRoot,
        importerDirectory,
        specifier: "react",
        profile: importProfile,
        contract: REACT,
      });
      const client = resolveStockPhysicalEntry({
        projectRoot,
        importerDirectory,
        specifier: "react-dom/client",
        profile: importProfile,
        contract: REACT_DOM,
      });
      if (!react || !client) return false;
      // Also reject standalone package-file candidates between the importer
      // and either package. The require profile already models them.
      if (
        resolveStockPhysicalEntry({
          projectRoot,
          importerDirectory,
          specifier: "react",
          profile: "node-require",
          contract: REACT,
        })?.packageDirectory !== react.packageDirectory ||
        resolveStockPhysicalEntry({
          projectRoot,
          importerDirectory,
          specifier: "react-dom/client",
          profile: "node-require",
          contract: REACT_DOM,
        })?.packageDirectory !== client.packageDirectory
      ) {
        return false;
      }
      const dom = resolveStockPhysicalEntry({
        projectRoot,
        importerDirectory: client.packageDirectory,
        specifier: "react-dom",
        profile: requireProfile,
        contract: REACT_DOM,
      });
      if (dom?.packageDirectory !== client.packageDirectory) return false;
      const rendererDirectory = path.join(client.packageDirectory, "cjs");
      for (const scope of [client.packageDirectory, rendererDirectory]) {
        recordDirectoryProbe(scope);
        if (lstatSync(path.join(scope, "node_modules"), { throwIfNoEntry: false })) return false;
      }
      const rendererReact = resolveStockPhysicalEntry({
        projectRoot,
        importerDirectory: rendererDirectory,
        specifier: "react",
        profile: requireProfile,
        contract: REACT,
      });
      const rendererScheduler = resolveStockPhysicalEntry({
        projectRoot,
        importerDirectory: rendererDirectory,
        specifier: "scheduler",
        profile: requireProfile,
        contract: SCHEDULER,
      });
      if (rendererReact?.packageDirectory !== react.packageDirectory || !rendererScheduler)
        return false;
      for (const directory of [
        react.packageDirectory,
        client.packageDirectory,
        rendererScheduler.packageDirectory,
      ]) {
        const nestedManifest = path.join(directory, "cjs", "package.json");
        recordDirectoryProbe(path.dirname(nestedManifest));
        recordRealpathProbe(nestedManifest);
        if (lstatSync(nestedManifest, { throwIfNoEntry: false })) return false;
      }
      const result = {
        react: react.packageDirectory,
        reactDom: client.packageDirectory,
        scheduler: rendererScheduler.packageDirectory,
      };
      if (closure !== null) {
        return (
          result.react === closure.react &&
          result.reactDom === closure.reactDom &&
          result.scheduler === closure.scheduler
        );
      }
      closure = result;
      return true;
    });
    return verified ? closure : null;
  } catch {
    return null;
  }
};
