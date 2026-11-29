import { hash } from "node:crypto";
import * as fs from "node:fs";

// Shared by the sidecar resolver and pooled collectors. The location of a
// directory can affect package boundaries, and a link to a file can change
// how that file's imports resolve even when its contents stay equal.
export const classifyExistenceAnswer = (absolutePath: string): string => {
  try {
    const entry = fs.lstatSync(absolutePath);
    if (entry.isFile()) return "file";
    const target = entry.isSymbolicLink() ? fs.statSync(absolutePath) : entry;
    const kind = target.isDirectory() ? "dir" : target.isFile() ? "file" : null;
    if (!kind) return "none";

    try {
      const locationHash = hash("sha256", fs.realpathSync(absolutePath));
      return `${kind}:${locationHash}`;
    } catch {
      return `${kind}:unresolved`;
    }
  } catch {
    return "none";
  }
};
