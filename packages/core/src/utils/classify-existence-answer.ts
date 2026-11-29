import { hash } from "node:crypto";
import * as fs from "node:fs";

// Shared by the sidecar resolver and pooled collectors. Directory probes
// include the resolved location because framework gates compare the owning
// package's real directory with the scan root.
export const classifyExistenceAnswer = (absolutePath: string): string => {
  try {
    const stat = fs.statSync(absolutePath);
    if (stat.isFile()) return "file";
    if (stat.isDirectory()) {
      try {
        const locationHash = hash("sha256", fs.realpathSync(absolutePath), "hex");
        return `dir:${locationHash}`;
      } catch {
        return "dir:unresolved";
      }
    }
    return "none";
  } catch {
    return "none";
  }
};
