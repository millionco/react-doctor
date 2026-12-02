import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import launchMembers from "./stock-typescript59-launch-members.json" with { type: "json" };
import {
  recordContentProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./cross-file-probe-recorder.js";

export const hasStockTypeScriptLaunchMembers = (packageRoot: string): boolean => {
  recordExistenceProbe(packageRoot);
  recordRealpathProbe(packageRoot);
  if (
    !fs.lstatSync(packageRoot, { throwIfNoEntry: false })?.isDirectory() ||
    fs.realpathSync(packageRoot) !== packageRoot
  ) {
    return false;
  }
  for (const [member, expected] of Object.entries(launchMembers)) {
    const filename = path.join(packageRoot, member);
    recordExistenceProbe(filename);
    recordRealpathProbe(filename);
    const stat = fs.lstatSync(filename, { throwIfNoEntry: false });
    if (!stat?.isFile() || fs.realpathSync(filename) !== filename) return false;
    recordContentProbe(filename);
    if (createHash("sha256").update(fs.readFileSync(filename)).digest("hex") !== expected) {
      return false;
    }
  }
  return true;
};
