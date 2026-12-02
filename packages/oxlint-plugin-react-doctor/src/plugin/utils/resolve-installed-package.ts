import * as fs from "node:fs";
import * as path from "node:path";
import { recordExistenceProbe, recordRealpathProbe } from "./cross-file-probe-recorder.js";
import {
  readNearestPackageManifest,
  readPackageManifest,
  type PackageManifest,
} from "./read-nearest-package-manifest.js";

interface InstalledPackage {
  directory: string;
  manifest: PackageManifest;
}

const ALTERNATE_ENTRY_SUFFIXES = [".js", ".json", ".node"] as const;
const PACKAGE_NAME = /^(?:@[a-z\d._-]+\/)?[a-z\d_][a-z\d._-]*$/i;

export const resolveInstalledPackage = (
  importer: string,
  packageName: string,
): InstalledPackage | null => {
  if (!path.isAbsolute(importer) || !PACKAGE_NAME.test(packageName)) return null;

  const importerDirectory = path.dirname(importer);
  recordExistenceProbe(importerDirectory);
  recordExistenceProbe(importer);
  recordRealpathProbe(importer);
  let directory: string;
  try {
    const physicalImporter = fs.realpathSync(importer);
    const scope = readNearestPackageManifest(physicalImporter, { fresh: true });
    if (!scope || (scope.name === packageName && scope.exports != null)) return null;
    directory = path.dirname(physicalImporter);
  } catch {
    return null;
  }

  while (true) {
    if (path.basename(directory) !== "node_modules") {
      const candidate = path.join(directory, "node_modules", packageName);
      recordExistenceProbe(candidate);
      recordRealpathProbe(candidate);
      try {
        // A competing bare file or broken link leaves provider selection
        // ambiguous for the stock CommonJS and browser-resolution profiles.
        for (const suffix of ALTERNATE_ENTRY_SUFFIXES) {
          const alternate = candidate + suffix;
          recordExistenceProbe(alternate);
          if (fs.lstatSync(alternate, { throwIfNoEntry: false })) return null;
        }

        const stat = fs.lstatSync(candidate, { throwIfNoEntry: false });
        if (stat) {
          if (!stat.isDirectory() && !stat.isSymbolicLink()) return null;
          const physicalDirectory = fs.realpathSync(candidate);
          const manifest = readPackageManifest(physicalDirectory, { fresh: true });
          return manifest?.name === packageName ? { directory: physicalDirectory, manifest } : null;
        }
      } catch {
        return null;
      }
    }

    const parent = path.dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
};
