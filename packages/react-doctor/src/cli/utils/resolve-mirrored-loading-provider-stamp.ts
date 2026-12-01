import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  hasAlternateReactHookProvider,
  mayUseClosedLocalWatchCleanup,
  resetManifestCaches,
} from "oxlint-plugin-react-doctor/core";
import { SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES } from "./constants.js";

export const resolveMirroredLoadingProviderStamp = (
  projectDirectory: string,
  analyzedFiles: ReadonlyArray<string> | undefined,
): string | null => {
  if (!analyzedFiles) return null;
  resetManifestCaches();
  const fingerprint = crypto.createHash("sha256");
  const providerByImporterDirectory = new Map<string, boolean>();
  try {
    for (const file of [...new Set(analyzedFiles)].sort()) {
      const filename = path.resolve(projectDirectory, file);
      const relative = path.relative(projectDirectory, filename);
      if (!relative || path.isAbsolute(relative) || relative.split(path.sep)[0] === "..") {
        return null;
      }
      const stat = fs.statSync(filename);
      if (!stat.isFile() || stat.size > SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES) return null;
      const source = fs.readFileSync(filename, "utf8");
      if (
        !source.includes("\\") &&
        !(source.includes("useState") && source.includes("useEffect")) &&
        !mayUseClosedLocalWatchCleanup(source)
      ) {
        continue;
      }
      const importerPair = JSON.stringify([
        path.dirname(filename),
        path.dirname(fs.realpathSync.native(filename)),
      ]);
      let alternate = providerByImporterDirectory.get(importerPair);
      if (alternate === undefined) {
        alternate = hasAlternateReactHookProvider(filename);
        providerByImporterDirectory.set(importerPair, alternate);
      }
      fingerprint.update(JSON.stringify([relative, alternate]) + "\n");
    }
    return fingerprint.digest("hex");
  } catch {
    return null;
  }
};
