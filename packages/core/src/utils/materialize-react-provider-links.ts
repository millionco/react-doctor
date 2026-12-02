import fs from "node:fs";
import path from "node:path";
import {
  hasOmittedReactHostOverride,
  resolveSnapshotReactHostOrigin,
} from "oxlint-plugin-react-doctor/core";
import { ancestorDirectories } from "./ancestor-directories.js";
import { isPathInsideDirectory } from "./is-path-inside-directory.js";

const PROVIDER_PACKAGES = ["react", "react-dom"] as const;
const PROVIDER_ENTRY_SUFFIXES = ["", ".js", ".json", ".node"] as const;

const installedEntries = (directory: string, packageName: string): string[] =>
  PROVIDER_ENTRY_SUFFIXES.map((suffix) =>
    path.join(directory, "node_modules", packageName + suffix),
  ).filter((entry) => fs.existsSync(entry));

const materializeEntry = (source: string, target: string): void => {
  if (fs.existsSync(target)) return;
  const sourceStat = fs.statSync(source, { throwIfNoEntry: false });
  if (!sourceStat) return;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  try {
    fs.symlinkSync(source, target, sourceStat.isDirectory() ? "junction" : "file");
  } catch {
    // The installed provider is still present when a filesystem cannot create the link.
    if (sourceStat.isDirectory()) fs.mkdirSync(target, { recursive: true });
    else fs.closeSync(fs.openSync(target, "wx"));
  }
};

const withholdReactDomAt = (snapshot: string): void => {
  const provider = path.join(snapshot, "node_modules", "react-dom");
  // Both forms are inert. The alternate path also stops fallback when the snapshot has a
  // tracked directory at the normal package path.
  const placeholder = fs.existsSync(provider) ? provider + ".js" : provider;
  if (!fs.existsSync(placeholder)) fs.mkdirSync(placeholder, { recursive: true });
};

type ReactHostOrigin = ReturnType<typeof resolveSnapshotReactHostOrigin>;

const getReactHostOrigins = (
  originalRoot: string,
  sourceFiles: ReadonlyArray<string>,
): ReadonlyMap<string, ReactHostOrigin> => {
  const origins = new Map<string, ReactHostOrigin>();
  const physicalRoot = fs.realpathSync.native(originalRoot);
  for (const file of sourceFiles) {
    const logicalFilename = path.resolve(originalRoot, file);
    const relativePath = path.relative(originalRoot, logicalFilename);
    const subdirectory = path.dirname(relativePath);
    const known = origins.get(subdirectory);
    if (known === null) continue;
    const origin = resolveSnapshotReactHostOrigin(
      logicalFilename,
      path.resolve(physicalRoot, relativePath),
    );
    if (
      !origin ||
      (known && (origin.react !== known.react || origin["react-dom"] !== known["react-dom"]))
    ) {
      origins.set(subdirectory, null);
    } else {
      origins.set(subdirectory, origin);
    }
  }
  return origins;
};

export const materializeReactProviderLinks = (
  directory: string,
  snapshotDirectory: string,
  subdirectories: ReadonlySet<string>,
  snapshotProviderConfigUnknown: boolean,
  providerSensitiveSources: ReadonlyArray<string>,
): void => {
  const originalRoot = path.resolve(directory);
  const withholdReactDom =
    providerSensitiveSources.length !== 0 &&
    (snapshotProviderConfigUnknown || hasOmittedReactHostOverride(originalRoot));
  if (withholdReactDom) withholdReactDomAt(snapshotDirectory);
  const reactHostOrigins =
    withholdReactDom || providerSensitiveSources.length === 0
      ? new Map<string, ReactHostOrigin>()
      : getReactHostOrigins(originalRoot, providerSensitiveSources);
  for (const subdirectory of subdirectories) {
    const original = path.resolve(originalRoot, subdirectory);
    if (original !== originalRoot && !isPathInsideDirectory(original, originalRoot)) continue;
    const snapshot = path.resolve(snapshotDirectory, subdirectory);
    if (snapshot !== snapshotDirectory && !isPathInsideDirectory(snapshot, snapshotDirectory)) {
      continue;
    }
    const reactHostOrigin = reactHostOrigins.get(path.relative(originalRoot, original) || ".");
    if (reactHostOrigin === null) withholdReactDomAt(snapshot);
    const directories =
      original === originalRoot
        ? ancestorDirectories(original, { includeStart: true })
        : [original];
    for (const packageName of PROVIDER_PACKAGES) {
      if (packageName === "react-dom" && (withholdReactDom || reactHostOrigin === null)) {
        continue;
      }
      if (reactHostOrigin) {
        materializeEntry(
          reactHostOrigin[packageName],
          path.join(snapshot, "node_modules", packageName),
        );
        continue;
      }
      for (const candidate of directories) {
        const entries = installedEntries(candidate, packageName);
        if (entries.length === 0) continue;
        for (const source of entries) {
          materializeEntry(source, path.join(snapshot, "node_modules", path.basename(source)));
        }
        break;
      }
    }
  }
};
