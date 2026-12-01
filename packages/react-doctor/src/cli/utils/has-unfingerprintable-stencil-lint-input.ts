import fs from "node:fs";
import path from "node:path";
import { collectCrossFileDependencyProbes } from "oxlint-plugin-react-doctor/core";
import { SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES } from "./constants.js";

export const mayUseStencilCompiler = (filename: string, sourceText: string): boolean =>
  filename.endsWith(".tsx") && sourceText.includes("@stencil/core");

export const hasUnfingerprintableStencilLintInput = (
  directory: string,
  analyzedPaths: ReadonlyArray<string>,
): boolean =>
  analyzedPaths.some((relativePath) => {
    if (!relativePath.endsWith(".tsx")) return false;
    const filename = path.resolve(directory, relativePath);
    try {
      const stat = fs.statSync(filename, { throwIfNoEntry: false });
      if (!stat?.isFile() || stat.size > SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES) return true;
      const sourceText = fs.readFileSync(filename, "utf8");
      return (
        mayUseStencilCompiler(filename, sourceText) &&
        collectCrossFileDependencyProbes({
          absoluteFilePath: filename,
          sourceText,
          ruleIds: ["no-unknown-property"],
        }) === null
      );
    } catch {
      return true;
    }
  });
