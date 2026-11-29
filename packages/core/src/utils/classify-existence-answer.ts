import * as fs from "node:fs";
import * as path from "node:path";

export const classifyExistenceAnswer = (absolutePath: string): string => {
  try {
    const entry = fs.lstatSync(absolutePath);
    if (entry.isSymbolicLink()) {
      const target = fs.realpathSync(absolutePath);
      const kind = classifyExistenceAnswer(target);
      return `link:${kind}:${path.relative(path.dirname(absolutePath), target)}`;
    }
    if (entry.isFile()) return "file";
    if (entry.isDirectory()) return "dir";
    return "none";
  } catch {
    return "none";
  }
};
