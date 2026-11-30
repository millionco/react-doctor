import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";
import { REACT_RUNTIME_DIGESTS } from "../constants/react-runtime-digests.js";
import { CROSS_FILE_PARSE_MAX_BYTES } from "../constants/thresholds.js";
import { recordContentProbe, recordExistenceProbe } from "./cross-file-probe-recorder.js";
import { hasConfiguredReactImportOverride } from "./has-configured-react-import-override.js";
import { readPackageManifest } from "./read-nearest-package-manifest.js";

const usesStockReactEntries = (exports: unknown, serverEntry: string): boolean => {
  if (typeof exports !== "object" || exports === null || !("." in exports)) return false;
  const root = exports["."];
  if (typeof root !== "object" || root === null) return false;
  const conditions = Object.keys(root);
  return (
    conditions.length === 2 &&
    conditions[0] === "react-server" &&
    conditions[1] === "default" &&
    "react-server" in root &&
    root["react-server"] === `./${serverEntry}` &&
    "default" in root &&
    root.default === "./index.js"
  );
};

const hasStockReactRuntime = (directory: string): boolean => {
  const manifest = readPackageManifest(directory);
  if (
    !manifest ||
    manifest.name !== "react" ||
    typeof manifest.version !== "string" ||
    manifest.main !== "index.js" ||
    manifest.module !== undefined ||
    manifest.browser !== undefined ||
    manifest["react-native"] !== undefined
  ) {
    return false;
  }
  const expected = REACT_RUNTIME_DIGESTS.get(manifest.version);
  if (!expected) return false;
  const isReact18 = manifest.version.startsWith("18.");
  const serverEntry = isReact18 ? "react.shared-subset.js" : "react.react-server.js";
  if (!usesStockReactEntries(manifest.exports, serverEntry)) return false;

  const files = [
    "index.js",
    "cjs/react.development.js",
    isReact18 ? "cjs/react.production.min.js" : "cjs/react.production.js",
    serverEntry,
    ...(isReact18
      ? ["cjs/react.shared-subset.development.js", "cjs/react.shared-subset.production.min.js"]
      : ["cjs/react.react-server.development.js", "cjs/react.react-server.production.js"]),
  ];
  const physicalDirectory = fs.realpathSync.native(directory);
  const combined = createHash("sha256");
  for (const relative of files.sort()) {
    const file = path.join(physicalDirectory, relative);
    recordContentProbe(path.join(directory, relative));
    const info = fs.statSync(file, { throwIfNoEntry: false });
    if (
      !info?.isFile() ||
      info.size > CROSS_FILE_PARSE_MAX_BYTES ||
      fs.realpathSync.native(file) !== file
    ) {
      return false;
    }
    combined.update(
      relative + ":" + createHash("sha256").update(fs.readFileSync(file)).digest("hex") + "\n",
    );
  }
  return combined.digest("hex") === expected;
};

const hasAlternateReactNear = (filename: string): boolean => {
  let directory = path.dirname(filename);
  while (true) {
    const candidate = path.join(directory, "node_modules", "react");
    for (const suffix of [".js", ".json", ".node"]) {
      const standaloneEntry = candidate + suffix;
      recordExistenceProbe(standaloneEntry);
      if (fs.existsSync(standaloneEntry)) return true;
    }
    recordExistenceProbe(candidate);
    if (fs.existsSync(candidate)) return !hasStockReactRuntime(candidate);
    const parent = path.dirname(directory);
    if (parent === directory) return false;
    directory = parent;
  }
};

export const hasAlternateInstalledReactProvider = (filename: string): boolean => {
  if (!path.isAbsolute(filename)) return true;
  try {
    if (hasAlternateReactNear(filename)) return true;
    const file = fs.lstatSync(filename, { throwIfNoEntry: false });
    if (!file) return false;
    const target = fs.realpathSync.native(filename);
    return (
      target !== filename &&
      (hasConfiguredReactImportOverride(target, "react") || hasAlternateReactNear(target))
    );
  } catch {
    return true;
  }
};

export const hasAlternateReactHookProvider = (filename: string | undefined): boolean =>
  filename === undefined ||
  hasConfiguredReactImportOverride(filename, "react") ||
  hasAlternateInstalledReactProvider(filename);
