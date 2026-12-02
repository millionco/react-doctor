import { hasSupportedDelegatedIntervalManifest } from "oxlint-plugin-react-doctor/core";
import { SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES } from "./constants.js";
import * as fs from "node:fs";
import * as path from "node:path";
import { mayContainDelegatedClassInterval } from "@react-doctor/core";

export const canHaveDelegatedIntervalEvidence = (root: string): boolean => {
  try {
    const manifest = path.join(root, "package.json");
    const info = fs.lstatSync(manifest);
    return (
      info.isFile() &&
      (info.size > SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES ||
        hasSupportedDelegatedIntervalManifest(fs.readFileSync(manifest, "utf8")))
    );
  } catch {
    return false;
  }
};

export const hasDelegatedIntervalEvidenceCandidate = (
  root: string,
  files: ReadonlyArray<string>,
): boolean =>
  canHaveDelegatedIntervalEvidence(root) &&
  files.some((file) => {
    const filename = path.resolve(root, file);
    if (!filename.endsWith(".jsx") || path.dirname(filename) !== root) return false;
    try {
      return mayContainDelegatedClassInterval(fs.readFileSync(filename, "utf8"));
    } catch {
      return true;
    }
  });
