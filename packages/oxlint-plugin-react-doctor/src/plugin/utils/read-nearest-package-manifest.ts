import * as fs from "node:fs";
import * as path from "node:path";
import {
  isProbeRecorderActive,
  recordContentProbe,
  recordExistenceProbe,
} from "./cross-file-probe-recorder.js";

// The single owner of the nearest-package.json machinery every manifest
// consumer (`classify-package-platform`, `is-inside-node-cli-package`,
// `is-published-library-package`) shares: the ancestor directory walk, the
// probe recording, and the caches. Consolidating here means one cache to
// invalidate per scan instead of one copy per predicate.

// The manifest shape the consumers consult. Only the fields a predicate or
// classifier reads are declared; unread fields stay unknown.
export interface PackageManifest {
  bin?: unknown;
  name?: unknown;
  main?: unknown;
  module?: unknown;
  exports?: unknown;
  workspaces?: unknown;
  browser?: unknown;
  alias?: unknown;
  jest?: unknown;
  vitest?: unknown;
  babel?: unknown;
  overrides?: unknown;
  resolutions?: unknown;
  pnpm?: unknown;
  engines?: Record<string, unknown>;
  private?: unknown;
  dependencies?: Record<string, unknown>;
  devDependencies?: Record<string, unknown>;
  peerDependencies?: Record<string, unknown>;
  optionalDependencies?: Record<string, unknown>;
  scripts?: Record<string, unknown>;
  source?: unknown;
  type?: unknown;
  version?: unknown;
  // Metro's resolution key — libraries that ship an RN-only entry
  // point declare this field at the manifest root (string path) so
  // Metro picks it over `main` / `module`. Treated as a strong
  // RN-only signal for the owning package.
  "react-native"?: unknown;
}

interface ReadPackageManifestOptions {
  readonly fresh?: boolean;
}

// The lookup is read-only: we walk the directory tree from the file's
// location up to the filesystem root, look for the nearest `package.json`,
// and cache by package directory. Memoizing the manifest by directory (NOT
// filename) is essential — every file inside a package shares the same
// answer, and oxlint visits many files per package per run. The walk itself
// is memoized by the file's containing directory for the same reason: sibling
// files share every ancestor probe.
//
// Both memos are sound only within one scan because the filesystem is treated
// as frozen while a scan runs. Reset them at each scan start so a closer or
// edited package manifest is picked up by the next scan.
const cachedPackageDirectoryByContainingDirectory = new Map<string, string | null>();
const cachedManifestByPackageDirectory = new Map<string, PackageManifest | null>();
let manifestCacheGeneration = 0;

export const resetManifestCaches = (): void => {
  cachedPackageDirectoryByContainingDirectory.clear();
  cachedManifestByPackageDirectory.clear();
  manifestCacheGeneration += 1;
};

// Memos derived from manifests (but keyed by directory rather than by a
// manifest object) compare this to notice a reset without importing this
// module's reset into their own.
export const getManifestCacheGeneration = (): number => manifestCacheGeneration;

export const findNearestPackageDirectory = (
  filename: string,
  { fresh = false }: ReadPackageManifestOptions = {},
): string | null => {
  if (!filename) return null;

  const containingDirectory = path.dirname(filename);

  // The walk's outcome depends on EVERY ancestor probe (a package.json
  // appearing closer to the file re-anchors the classification), so a memo
  // hit regenerates the walk's existence probes LEXICALLY — the exact
  // candidate list is derivable from the filename and the memoized stop
  // directory without touching the filesystem
  // (see cross-file-probe-recorder.ts).
  const fromCache = fresh
    ? undefined
    : cachedPackageDirectoryByContainingDirectory.get(containingDirectory);
  if (fromCache !== undefined) {
    if (isProbeRecorderActive()) {
      let probedDirectory = containingDirectory;
      while (true) {
        recordExistenceProbe(path.join(probedDirectory, "package.json"));
        if (probedDirectory === fromCache) break;
        const parentDirectory = path.dirname(probedDirectory);
        if (parentDirectory === probedDirectory) break;
        probedDirectory = parentDirectory;
      }
    }
    return fromCache;
  }

  let currentDirectory = containingDirectory;
  while (true) {
    const candidatePackageJsonPath = path.join(currentDirectory, "package.json");
    recordExistenceProbe(candidatePackageJsonPath);
    let hasPackageJson = false;
    try {
      hasPackageJson =
        fs.statSync(candidatePackageJsonPath, { throwIfNoEntry: false })?.isFile() ?? false;
    } catch {
      hasPackageJson = false;
    }
    if (hasPackageJson) {
      if (!fresh) {
        cachedPackageDirectoryByContainingDirectory.set(containingDirectory, currentDirectory);
      }
      return currentDirectory;
    }
    const parentDirectory = path.dirname(currentDirectory);
    if (parentDirectory === currentDirectory) {
      if (!fresh) cachedPackageDirectoryByContainingDirectory.set(containingDirectory, null);
      return null;
    }
    currentDirectory = parentDirectory;
  }
};

// Parses the nearest `package.json` above `filename`. Returns `null` when no
// package directory exists or the manifest is unreadable / unparseable — no
// consumer distinguishes the two.
export const readNearestPackageManifest = (
  filename: string,
  options?: ReadPackageManifestOptions,
): PackageManifest | null => {
  const packageDirectory = findNearestPackageDirectory(filename, options);
  if (!packageDirectory) return null;
  return readPackageManifest(packageDirectory, options);
};

export const readPackageManifest = (
  packageDirectory: string,
  { fresh = false }: ReadPackageManifestOptions = {},
): PackageManifest | null => {
  const cached = fresh ? undefined : cachedManifestByPackageDirectory.get(packageDirectory);
  if (cached !== undefined && !isProbeRecorderActive()) return cached;

  const packageJsonPath = path.join(packageDirectory, "package.json");

  // Recorded BEFORE the memo lookup — every consumer's verdict is a pure
  // function of this one manifest's content, so the probe alone captures the
  // dependency while the memo stays warm (see cross-file-probe-recorder.ts).
  recordContentProbe(packageJsonPath);
  if (cached !== undefined) return cached;

  let manifest: PackageManifest | null = null;
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8").trimStart());
    if (typeof parsed === "object" && parsed !== null) {
      manifest = parsed as PackageManifest;
    }
  } catch {
    manifest = null;
  }
  if (!fresh) cachedManifestByPackageDirectory.set(packageDirectory, manifest);
  return manifest;
};
