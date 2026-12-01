import fs from "node:fs";
import path from "node:path";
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

export const materializeReactProviderLinks = (
  directory: string,
  snapshotDirectory: string,
  subdirectories: ReadonlySet<string>,
): void => {
  const originalRoot = path.resolve(directory);
  for (const subdirectory of subdirectories) {
    const original = path.resolve(originalRoot, subdirectory);
    if (original !== originalRoot && !isPathInsideDirectory(original, originalRoot)) continue;
    const snapshot = path.resolve(snapshotDirectory, subdirectory);
    if (snapshot !== snapshotDirectory && !isPathInsideDirectory(snapshot, snapshotDirectory)) {
      continue;
    }
    const directories =
      original === originalRoot
        ? ancestorDirectories(original, { includeStart: true })
        : [original];
    for (const packageName of PROVIDER_PACKAGES) {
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
