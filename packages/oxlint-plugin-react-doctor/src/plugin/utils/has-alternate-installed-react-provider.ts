import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";
import {
  REACT_18_DOM_CLIENT_FILES,
  REACT_19_DOM_CLIENT_FILES,
  REACT_DOM_CLIENT_RUNTIME_DIGESTS,
} from "../constants/react-dom-client-runtime-digests.js";
import { REACT_RUNTIME_DIGESTS } from "../constants/react-runtime-digests.js";
import { CROSS_FILE_PARSE_MAX_BYTES } from "../constants/thresholds.js";
import {
  recordContentProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./cross-file-probe-recorder.js";
import { hasConfiguredReactImportOverride } from "./has-configured-react-import-override.js";
import { readPackageManifest } from "./read-nearest-package-manifest.js";

const usesStockConditionalEntry = (
  entry: unknown,
  defaultFile: string,
  serverFile: string,
): boolean => {
  if (typeof entry !== "object" || entry === null) return false;
  const conditions = Object.keys(entry);
  return (
    conditions.length === 2 &&
    conditions[0] === "react-server" &&
    conditions[1] === "default" &&
    "react-server" in entry &&
    entry["react-server"] === serverFile &&
    "default" in entry &&
    entry.default === defaultFile
  );
};

const usesStockDomBrowserEntries = (browser: unknown, isReact18: boolean): boolean =>
  typeof browser === "object" &&
  browser !== null &&
  Object.keys(browser).length === (isReact18 ? 1 : 2) &&
  "./server.js" in browser &&
  browser["./server.js"] === "./server.browser.js" &&
  (isReact18 || ("./static.js" in browser && browser["./static.js"] === "./static.browser.js"));

const hasStockRuntime = (directory: string, packageName: "react" | "react-dom"): boolean => {
  recordRealpathProbe(directory);
  const manifest = readPackageManifest(directory);
  if (
    !manifest ||
    manifest.name !== packageName ||
    typeof manifest.version !== "string" ||
    manifest.main !== "index.js" ||
    manifest.module !== undefined ||
    manifest["react-native"] !== undefined ||
    typeof manifest.exports !== "object" ||
    manifest.exports === null ||
    !("." in manifest.exports)
  ) {
    return false;
  }

  const isReact18 = manifest.version.startsWith("18.");
  const isDom = packageName === "react-dom";
  const expected = (isDom ? REACT_DOM_CLIENT_RUNTIME_DIGESTS : REACT_RUNTIME_DIGESTS).get(
    manifest.version,
  );
  if (!expected) return false;

  let files: readonly string[];
  if (isDom) {
    if (
      !("./client" in manifest.exports) ||
      !usesStockDomBrowserEntries(manifest.browser, isReact18)
    )
      return false;
    const rootEntry = manifest.exports["."];
    const clientEntry = manifest.exports["./client"];
    if (
      isReact18
        ? rootEntry !== "./index.js" || clientEntry !== "./client.js"
        : !usesStockConditionalEntry(rootEntry, "./index.js", "./react-dom.react-server.js") ||
          !usesStockConditionalEntry(clientEntry, "./client.js", "./client.react-server.js")
    ) {
      return false;
    }
    files = isReact18 ? REACT_18_DOM_CLIENT_FILES : REACT_19_DOM_CLIENT_FILES;
  } else {
    const serverEntry = isReact18 ? "react.shared-subset.js" : "react.react-server.js";
    if (
      manifest.browser !== undefined ||
      !usesStockConditionalEntry(manifest.exports["."], "./index.js", `./${serverEntry}`)
    ) {
      return false;
    }
    files = [
      "index.js",
      "cjs/react.development.js",
      isReact18 ? "cjs/react.production.min.js" : "cjs/react.production.js",
      serverEntry,
      ...(isReact18
        ? ["cjs/react.shared-subset.development.js", "cjs/react.shared-subset.production.min.js"]
        : ["cjs/react.react-server.development.js", "cjs/react.react-server.production.js"]),
    ];
  }

  const physicalDirectory = fs.realpathSync.native(directory);
  const combined = createHash("sha256");
  for (const relative of [...files].sort()) {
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

const hasAlternateProviderNear = (
  filename: string,
  packageName: "react" | "react-dom",
): boolean => {
  let directory = path.dirname(filename);
  while (true) {
    const candidate = path.join(directory, "node_modules", packageName);
    for (const suffix of [".js", ".json", ".node"]) {
      const standaloneEntry = candidate + suffix;
      recordExistenceProbe(standaloneEntry);
      if (fs.existsSync(standaloneEntry)) return true;
    }
    recordExistenceProbe(candidate);
    if (fs.existsSync(candidate)) return !hasStockRuntime(candidate, packageName);
    const parent = path.dirname(directory);
    if (parent === directory) return false;
    directory = parent;
  }
};

export const hasAlternateInstalledReactProvider = (
  filename: string | undefined,
  packageName: "react" | "react-dom" = "react",
): boolean => {
  if (!filename || !path.isAbsolute(filename)) return true;
  try {
    if (hasAlternateProviderNear(filename, packageName)) return true;
    const file = fs.lstatSync(filename, { throwIfNoEntry: false });
    if (!file) return false;
    recordRealpathProbe(filename);
    const target = fs.realpathSync.native(filename);
    const source = packageName === "react-dom" ? "react-dom/client" : "react";
    return (
      target !== filename &&
      (hasConfiguredReactImportOverride(target, source) ||
        hasAlternateProviderNear(target, packageName))
    );
  } catch {
    return true;
  }
};
