import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseSync } from "oxc-parser";
import {
  collectCrossFileDependencyProbes,
  hasAlternateReactHookProvider,
  mayUseClosedSetCleanup,
  mayUseReturnedMemoListenerCleanup,
  resetManifestCaches,
} from "oxlint-plugin-react-doctor/core";
import { SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES } from "./constants.js";

export const resolveMirroredLoadingProviderStamp = (
  projectDirectory: string,
  analyzedFiles: ReadonlyArray<string> | undefined,
  options: { readonly checkImportedHostYield?: boolean } = {},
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
      const hasEscape = source.includes("\\");
      if (
        source.includes("import") &&
        (source.includes("react-hook-form") || hasEscape) &&
        (source.includes("watch") || hasEscape) &&
        /\.[cm]?[jt]sx?$/iu.test(filename) &&
        parseSync(filename, source).module.staticImports.some(
          ({ moduleRequest, entries }) =>
            moduleRequest.value === "react-hook-form" &&
            entries.some(({ importName, isType }) => !isType && importName.name === "useForm"),
        )
      ) {
        // Whole-result storage runs after lint and cannot attest the provider that lint saw.
        return null;
      }
      if (options.checkImportedHostYield && source.includes("await") && source.includes("import")) {
        // This census runs after lint. Probing now cannot attest which
        // relative provider the lint pass saw, so skip whole-result storage.
        if (!/\.[cm]?[jt]sx?$/i.test(filename)) return null;
        // A relative specifier contains "./" or an escape that spells it.
        if (hasEscape || source.includes("./")) {
          const trace = collectCrossFileDependencyProbes({
            absoluteFilePath: filename,
            sourceText: source,
            ruleIds: ["async-await-in-loop"],
          });
          if (trace === null || trace.existencePaths.size > 0) return null;
        }
      }
      if (
        !hasEscape &&
        !(source.includes("useState") && source.includes("useEffect")) &&
        !mayUseClosedSetCleanup(source) &&
        !mayUseReturnedMemoListenerCleanup(source)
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
