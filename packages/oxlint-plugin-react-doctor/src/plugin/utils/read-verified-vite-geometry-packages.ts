import * as fs from "node:fs";
import { hash } from "node:crypto";
import * as path from "node:path";
import { recordExistenceProbe } from "./cross-file-probe-recorder.js";
import { verifyStockNpmCompilerPackages } from "./verify-stock-npm-compiler-packages.js";
import {
  resolveStockPhysicalEntry,
  resolveStockPhysicalPackage,
  readProviderMember,
} from "./stock-vite-providers/resolve-stock-physical-entry.js";
import profile from "./geometry-stock-packages.json" with { type: "json" };
import contracts from "./geometry-stock-bindings.json" with { type: "json" };
// JSON array inference represents absent members as optional properties.
const stockProfile = {
  ...profile,
  packages: profile.packages.map(({ entryMembers, ...packageFields }) => ({
    ...packageFields,
    entryMembers: Object.fromEntries(
      Object.entries(entryMembers).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ),
  })),
};

interface ObservedSourceIssuer {
  readonly filename: string;
  readonly requests: readonly string[];
}

const STOCK_LOCK_DIGEST = "82d402f04f2a3681dbcc953f206cfedef8441bbcebb44c3e49123b59abd8b28f";
const STOCK_LOCK_PACKAGES = [
  ...stockProfile.packages.map(({ directory, version }) => ({ directory, version })),
  { directory: "node_modules/typescript", version: "5.9.3" },
].sort(({ directory: left }, { directory: right }) => (left < right ? -1 : left > right ? 1 : 0));

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const readRecord = (filename: string): Record<string, unknown> | undefined => {
  const bytes = readProviderMember(filename);
  return bytes ? asRecord(JSON.parse(bytes.toString("utf8"))) : undefined;
};

const matchesStockPackageLock = (lock: Record<string, unknown> | undefined): boolean => {
  const packages = asRecord(lock?.packages);
  if (!packages || lock?.lockfileVersion !== 3) return false;
  const records = [];
  for (const { directory, version } of STOCK_LOCK_PACKAGES) {
    const entry = asRecord(packages[directory]);
    if (!entry || entry.version !== version || entry.link !== undefined) return false;
    records.push([directory, version, entry.resolved, entry.integrity]);
  }
  return hash("sha256", JSON.stringify(records)) === STOCK_LOCK_DIGEST;
};

export const hasSelectedStockGeometryInstallation = (
  sourceRoot: string,
  installedRoot: string,
): boolean => {
  try {
    const manifest = readRecord(path.join(sourceRoot, "package.json"));
    const lock = readRecord(path.join(sourceRoot, "package-lock.json"));
    const selectedRoot = asRecord(asRecord(lock?.packages)?.[""]);
    if (!manifest || !selectedRoot || manifest.workspaces !== undefined) return false;
    const localModules = path.join(sourceRoot, "node_modules");
    if (sourceRoot !== installedRoot) {
      recordExistenceProbe(localModules);
      if (fs.lstatSync(localModules, { throwIfNoEntry: false })) return false;
    }
    for (const key of [
      "name",
      "version",
      "dependencies",
      "devDependencies",
      "optionalDependencies",
      "peerDependencies",
    ]) {
      const selected = asRecord(manifest[key]);
      const locked = asRecord(selectedRoot[key]);
      if (selected && locked) {
        if (
          JSON.stringify(Object.entries(selected).sort()) !==
          JSON.stringify(Object.entries(locked).sort())
        )
          return false;
      } else if (manifest[key] !== selectedRoot[key]) return false;
    }
    return (
      matchesStockPackageLock(lock) &&
      matchesStockPackageLock(
        readRecord(path.join(installedRoot, "node_modules", ".package-lock.json")),
      )
    );
  } catch {
    return false;
  }
};

const hasNoNearerInstallation = (relativeIssuer: string, installedRoot: string): boolean => {
  for (
    let directory = path.dirname(relativeIssuer);
    directory !== ".";
    directory = path.dirname(directory)
  ) {
    const nested = path.join(installedRoot, directory, "node_modules");
    recordExistenceProbe(nested);
    if (fs.lstatSync(nested, { throwIfNoEntry: false })) return false;
  }
  return true;
};

export const hasVerifiedViteGeometryPackages = (
  root: string,
  observedSourceIssuers: readonly ObservedSourceIssuer[],
  installedRoot = root,
): boolean => {
  try {
    if (
      !path.isAbsolute(root) ||
      fs.realpathSync(root) !== root ||
      observedSourceIssuers.length === 0 ||
      !path.isAbsolute(installedRoot) ||
      fs.realpathSync(installedRoot) !== installedRoot ||
      !verifyStockNpmCompilerPackages(installedRoot, stockProfile)
    )
      return false;

    for (const issuer of observedSourceIssuers) {
      if (
        !path.isAbsolute(issuer.filename) ||
        !issuer.filename.startsWith(root + path.sep) ||
        issuer.filename.includes(path.sep + "node_modules" + path.sep) ||
        !readProviderMember(issuer.filename) ||
        issuer.requests.length === 0 ||
        (installedRoot !== root &&
          (!hasNoNearerInstallation(path.relative(root, issuer.filename), installedRoot) ||
            !hasNoNearerInstallation(path.relative(root, issuer.filename), root)))
      )
        return false;

      for (const specifier of issuer.requests) {
        const packageName = specifier.startsWith("@")
          ? specifier.split("/").slice(0, 2).join("/")
          : specifier.split("/")[0];
        if (!packageName || !Object.hasOwn(contracts, packageName)) return false;
        const contract = contracts[packageName as keyof typeof contracts];
        const packageDirectory = path.join(installedRoot, "node_modules", packageName);
        const request = {
          specifier,
          profile: "vite-production-import" as const,
          contract,
        };
        const selected =
          installedRoot === root
            ? resolveStockPhysicalEntry({
                ...request,
                projectRoot: root,
                importerDirectory: path.dirname(issuer.filename),
              })
            : resolveStockPhysicalPackage(packageDirectory, request);
        if (!selected || selected.packageDirectory !== packageDirectory) {
          return false;
        }
      }
    }
    return true;
  } catch {
    return false;
  }
};
