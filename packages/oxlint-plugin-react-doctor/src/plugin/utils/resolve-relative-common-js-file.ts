import * as fs from "node:fs";
import * as path from "node:path";
import { recordExistenceProbe } from "./cross-file-probe-recorder.js";
import { readNearestPackageManifest } from "./read-nearest-package-manifest.js";

const isOrdinaryCommonJsFile = (filename: string): boolean => {
  recordExistenceProbe(filename);
  if (!fs.statSync(filename, { throwIfNoEntry: false })?.isFile()) return false;
  if (fs.realpathSync(filename) !== filename) return false;
  if (path.extname(filename) === ".cjs") return true;
  const manifest = readNearestPackageManifest(filename, { fresh: true });
  return manifest !== null && (manifest.type === undefined || manifest.type === "commonjs");
};

export const resolveRelativeCommonJsFile = (filename: string, source: string): string | null => {
  if (
    !path.isAbsolute(filename) ||
    !/\.(?:cjs|js)$/.test(filename) ||
    !/^(?:\.\.?\/)+[\w./-]+$/.test(source) ||
    source.endsWith("/")
  ) {
    return null;
  }
  const extension = path.extname(source);
  if (extension && extension !== ".js" && extension !== ".cjs") return null;
  const requested = path.resolve(path.dirname(filename), source);
  try {
    if (!isOrdinaryCommonJsFile(path.resolve(filename))) return null;
    if (!extension) {
      recordExistenceProbe(requested);
      if (fs.statSync(requested, { throwIfNoEntry: false })?.isFile()) return null;
    }
    const provider = extension ? requested : `${requested}.js`;
    return provider !== filename && isOrdinaryCommonJsFile(provider) ? provider : null;
  } catch {
    return null;
  }
};
