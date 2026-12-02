import * as fs from "node:fs";
import * as path from "node:path";
import {
  recordContentProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "../../../utils/cross-file-probe-recorder.js";
import { getManifestCacheGeneration } from "../../../utils/read-nearest-package-manifest.js";
import { readProviderMember } from "../../../utils/stock-vite-providers/resolve-stock-physical-entry.js";
import { resolveInstalledPackage } from "../../../utils/resolve-installed-package.js";
import { resolveModulePath } from "../../../utils/resolve-module-path.js";
import { hasOnlyStaticNextCompilerConfig } from "../../../utils/has-only-static-next-compiler-config.js";

export const EXTERNAL_STORE_SHIM_SOURCE = "use-sync-external-store/shim";
const RENDERER_CLIENT_ENTRY = "react-dom/client";
const RENDERER_REACT_ISSUER = "cjs/react-dom.production.min.js";
const SHIM_REACT_ISSUER = "cjs/use-sync-external-store-shim.production.min.js";
const verifiedMembers = new Map<string, { digest: string; stat: fs.BigIntStats }>();
let verifiedGeneration = -1;
const STOCK_SOURCE: Readonly<Record<string, readonly (readonly [string, string, number])[]>> = {
  "use-sync-external-store": [
    ["package.json", "6118c665df636d080bedeeb6ccdf7e7010cee3726eb9e90ba5e61b9dd05754e5", 591],
    ["shim/index.js", "de13b8d45ae134f3dc78a28549be51a0792762c8dd0263ff9a814fd8a3f5a3a4", 238],
    [
      "shim/index.native.js",
      "8178920e3aa5f2393f02e3cc9cc27d00dad92ce19c994574507850843c0198fb",
      252,
    ],
    [
      "cjs/use-sync-external-store-shim.development.js",
      "9501f8489d8fc34b290a17c540491975b2f9061e3d8458bf8d8c6af49f4e0060",
      8420,
    ],
    [SHIM_REACT_ISSUER, "e0b4cf1eb0adc6373b1d269adbbd43fbce896892c00571914fa7077ef81a97cf", 1045],
    [
      "cjs/use-sync-external-store-shim.native.development.js",
      "c6d738757e01aaaa912cf017fadb7bfe2947672ceae2dab8c086668cdd9fb7a0",
      7834,
    ],
    [
      "cjs/use-sync-external-store-shim.native.production.min.js",
      "832d9a567645e17f10e61fdbbcbe5b41c74a4d96b6c9ccb196d4608db0855322",
      897,
    ],
  ],
  react: [
    ["package.json", "74e589ae1dca62bf6f76140b92e60b1c829e8e1b6c9645b39e9d1c0b4008ad80", 999],
    ["index.js", "a216c390bf956cbb906c66d29fdb2e2ad6999464a5ca83e476533a6f25ad0ef3", 190],
    [
      "cjs/react.development.js",
      "27fc0fb02e9574c64f86387f5ad6ce525017470e2dd7d9f2826027b6083fd2de",
      87574,
    ],
    [
      "cjs/react.production.min.js",
      "12a71800adb60f93da6dfe5d40ebdf225101204dd51f5e7266cce243aefd6512",
      6913,
    ],
  ],
  "react-dom": [
    ["package.json", "e9dc152383f08758ce59b7f4a941714643d8e40dd72a41785f2f0620cf041b78", 1353],
    ["index.js", "f26fcb81b5d1dc32c6edea34645c75b60d259916293d3208c8be48ac33e882e4", 1363],
    ["client.js", "a510041dfc40d69b3aa574e5e111864186c711fbeb3db41aa2f27196b27c429f", 619],
    [
      "cjs/react-dom.development.js",
      "ab0fe9b1fa3c428126a7235e30c41b69b3dc9976349788a8d6cba8964105f682",
      1026501,
    ],
    [
      RENDERER_REACT_ISSUER,
      "1404cd9fd1e2ee3ce79fba01957b01c83f88ccd86a3e55e6a51a871d9fe05552",
      131737,
    ],
  ],
};

const sameFile = (left: fs.BigIntStats, right: fs.BigIntStats): boolean =>
  left.dev === right.dev &&
  left.ino === right.ino &&
  left.size === right.size &&
  left.mtimeNs === right.mtimeNs &&
  left.ctimeNs === right.ctimeNs;

const hasStockMember = (
  [member, digest, bytes]: readonly [string, string, number],
  directory: string,
): boolean => {
  const filename = path.join(directory, member);
  recordExistenceProbe(filename);
  recordRealpathProbe(filename);
  recordContentProbe(filename);
  try {
    const stat = fs.lstatSync(filename, { bigint: true });
    if (!stat.isFile() || stat.size !== BigInt(bytes) || fs.realpathSync(filename) !== filename)
      return false;

    // Keep byte verification within a scan. Recheck the named file even on a hit
    // so a same-size replacement or new symlink cannot reuse a previous digest.
    const verified = verifiedMembers.get(filename);
    if (verified?.digest === digest && sameFile(verified.stat, stat)) return true;
    if (
      !readProviderMember(filename, digest) ||
      !sameFile(stat, fs.lstatSync(filename, { bigint: true }))
    )
      return false;

    verifiedMembers.set(filename, { digest, stat });
    return true;
  } catch {
    return false;
  }
};

const matchesStockSource = (directory: string, packageName: string): boolean =>
  STOCK_SOURCE[packageName].every((member) => hasStockMember(member, directory));

const hasNoNestedScopeOrShimOverride = (directory: string, shim = false): boolean => {
  const parts = ["cjs/package.json"];
  if (shim) parts.push("shim/package.json", "shim.js", "shim.json", "shim.node");
  return parts.every((part) => {
    const filename = path.join(directory, part);
    recordExistenceProbe(filename);
    return !fs.lstatSync(filename, { throwIfNoEntry: false });
  });
};

export const hasSupportedExternalStorePhysicalProvider = (
  filename: string,
  source: string,
): boolean => {
  if (!path.isAbsolute(filename) || (source !== "react" && source !== EXTERNAL_STORE_SHIM_SOURCE))
    return false;

  const generation = getManifestCacheGeneration();
  if (verifiedGeneration !== generation) {
    verifiedMembers.clear();
    verifiedGeneration = generation;
  }

  try {
    const shim =
      source === EXTERNAL_STORE_SHIM_SOURCE
        ? resolveInstalledPackage(filename, "use-sync-external-store")
        : null;
    if (source === EXTERNAL_STORE_SHIM_SOURCE && !shim) return false;
    const react = resolveInstalledPackage(filename, "react");
    const renderer = resolveInstalledPackage(filename, "react-dom");
    if (
      !react ||
      !renderer ||
      !hasNoNestedScopeOrShimOverride(react.directory) ||
      !hasNoNestedScopeOrShimOverride(renderer.directory) ||
      !matchesStockSource(react.directory, "react") ||
      !matchesStockSource(renderer.directory, "react-dom")
    )
      return false;

    // The verified react-dom manifest maps ./client to client.js. That entry's
    // self-reference loads the verified index.js, which selects the renderer CJS
    // files. Both modes resolve React from the same CJS directory.
    const rendererReact = resolveInstalledPackage(
      path.join(renderer.directory, RENDERER_REACT_ISSUER),
      "react",
    );
    if (rendererReact?.directory !== react.directory) return false;
    if (!shim) return true;

    if (
      !hasNoNestedScopeOrShimOverride(shim.directory, true) ||
      !matchesStockSource(shim.directory, "use-sync-external-store")
    )
      return false;

    // The shim entry delegates to a CJS member. Resolve its hook from that
    // member's directory, where a separate React copy could otherwise win.
    return (
      resolveInstalledPackage(path.join(shim.directory, SHIM_REACT_ISSUER), "react")?.directory ===
      react.directory
    );
  } catch {
    return false;
  }
};

export const isSupportedExternalStoreProvider = (
  filename: string | undefined,
  source: string,
): boolean =>
  filename !== undefined &&
  path.isAbsolute(filename) &&
  (source === "react" || source === EXTERNAL_STORE_SHIM_SOURCE) &&
  resolveModulePath(filename, source) === null &&
  resolveModulePath(filename, "react") === null &&
  resolveModulePath(filename, "react-dom") === null &&
  resolveModulePath(filename, RENDERER_CLIENT_ENTRY) === null &&
  hasOnlyStaticNextCompilerConfig(filename) &&
  hasSupportedExternalStorePhysicalProvider(filename, source);
