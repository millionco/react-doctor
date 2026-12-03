import {
  createServiceHookClosureSnapshot,
  isCurrentServiceHookClosureSnapshot,
} from "./service-hook-closure-snapshot.js";
import {
  createCrossFileClosureSnapshot,
  isCurrentCrossFileClosureSnapshot,
} from "./cross-file-closure-snapshot.js";
import crypto from "node:crypto";
import { isCurrentReactStateProviderSnapshot } from "oxlint-plugin-react-doctor/core";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import {
  atomicWriteJson,
  canonicalizeUserRuleKey,
  computeConfigFingerprint,
  detectUserLintConfigPaths,
  hashFileContents,
  resolveLintBatchOrdering,
  resolveReactDoctorCacheDir,
} from "@react-doctor/core";
import type { ReactDoctorConfig } from "@react-doctor/core";
import {
  hasConfiguredReactJsxOverride,
  hasConfiguredReactHookOverride,
  hasStockMotionScrollProvider,
  MOTION_SCROLL_IMPORT_SOURCES,
  mayUseGuardedMotionScrollDisposer,
  mayUseConciseObserverCleanup,
  mayUseGuardedRefCallback,
  mayUseSharedWindowTimeoutCleanup,
  mayUsePrivateMappedTimeoutCleanup,
  mayUseTokenizedStringDependency,
  resetManifestCaches,
} from "oxlint-plugin-react-doctor/core";
import {
  HEAD_SHA_GIT_ARGUMENTS,
  REPOSITORY_ROOT_GIT_ARGUMENTS,
  SCAN_RESULT_CACHE_FILENAME,
  SCAN_RESULT_CACHE_MAX_DIRTY_STATUS_ENTRY_COUNT,
  SCAN_RESULT_CACHE_MAX_ENTRY_COUNT,
  SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES,
  SCAN_RESULT_CACHE_SCHEMA_VERSION,
  TRACKED_FILE_FLAGS_GIT_ARGUMENTS,
  WORKTREE_STATUS_GIT_ARGUMENTS,
} from "./constants.js";
import { getPackageJsonPath, isRecord, runGitAsync } from "./git-hook-shared.js";
import { canContainJsx, isCurrentJsxRuntimeConfigSnapshot } from "oxlint-plugin-react-doctor/core";
import {
  canHaveDelegatedIntervalEvidence,
  hasDelegatedIntervalEvidenceCandidate,
} from "./has-delegated-interval-evidence-candidate.js";
import { canUseWorkspaceIndependentScanCache } from "./can-use-workspace-independent-scan-cache.js";
import { hasUnfingerprintableStencilLintInput } from "./has-unfingerprintable-stencil-lint-input.js";
import { isCacheGloballyDisabled } from "./is-cache-globally-disabled.js";
import { mayUseR3fPointerProof } from "./may-use-r3f-pointer-proof.js";
import { resolveMirroredLoadingProviderStamp } from "./resolve-mirrored-loading-provider-stamp.js";
import { decodeCachedScanPayload, type CachedScanPayload } from "./scan-result-cache-payload.js";
import { shouldBypassNamedViteScanResultCache } from "./should-bypass-named-vite-scan-result-cache.js";
import type { ResolvedInspectOptions } from "../../inspect-options.js";

export { shouldStoreScanPayload } from "./scan-result-cache-payload.js";
export type { CachedScanPayload } from "./scan-result-cache-payload.js";

const BASELINE_PROVIDER_CLOSURE_VERSION = 2;

interface PersistedScanResultCacheEntry {
  readonly key: string;
  readonly createdAtMs: number;
  readonly mirroredLoadingProviderStamp?: string;
  readonly reactProviderFingerprint: string;
  readonly reactProviderDirectories: ReadonlyArray<string>;
  readonly payload: CachedScanPayload;
}

interface PersistedScanResultCache {
  readonly version: number;
  readonly entries: ReadonlyArray<PersistedScanResultCacheEntry>;
}

interface ScanResultCache {
  readonly lookup: (key: string) => CachedScanPayload | null;
  readonly store: (key: string, payload: CachedScanPayload) => void;
}

interface ScanResultCacheKeyInput {
  readonly projectDirectory: string;
  readonly baselineHasExternalJsxRuntimeConfig?: boolean;
  readonly version: string;
  readonly nodeBinaryPath: string | null;
  readonly options: ResolvedInspectOptions;
  readonly userConfig: ReactDoctorConfig | null;
  readonly hasConfigOverride: boolean;
  readonly configSourceDirectory: string | null;
  readonly invocationState: ScanResultCacheInvocationState;
}

interface RepositoryCacheIdentity {
  readonly headSha: string;
  readonly worktreeFingerprint: ReadonlyArray<WorktreeDirtyEntry>;
}

export interface ScanResultCacheInvocationState {
  readonly repositoryIdentityByRoot: Map<string, RepositoryCacheIdentity | null>;
  /** The first project's identity resolution, awaited by concurrent siblings before they probe. */
  firstProjectIdentity: Promise<RepositoryCacheIdentity | null> | null;
}

export const createScanResultCacheInvocationState = (): ScanResultCacheInvocationState => ({
  repositoryIdentityByRoot: new Map(),
  firstProjectIdentity: null,
});

const TOOLCHAIN_PACKAGE_SPECIFIERS = [
  "oxlint/package.json",
  "oxlint-plugin-react-doctor/package.json",
  "eslint-plugin-react-hooks/package.json",
] as const;
const bundledRequire = createRequire(import.meta.url);
const RULE_PLUGIN_CONTENT_FINGERPRINT = (() => {
  try {
    const pluginEntryPath = bundledRequire.resolve("oxlint-plugin-react-doctor");
    return `oxlint-plugin-react-doctor#fingerprint=${hashFileContents(pluginEntryPath) ?? "unreadable"}`;
  } catch {
    return "oxlint-plugin-react-doctor#fingerprint=unresolved";
  }
})();

interface PackageVersionView {
  readonly version?: unknown;
}

const normalizeForStableJson = (value: unknown): unknown => {
  if (value === null) return null;
  if (value === undefined) return undefined;
  const valueType = typeof value;
  if (valueType === "string" || valueType === "number" || valueType === "boolean") return value;
  if (valueType === "bigint" || valueType === "function" || valueType === "symbol") {
    throw new Error("Unsupported cache key value");
  }
  if (Array.isArray(value)) {
    return value.map((item) => {
      const normalized = normalizeForStableJson(item);
      return normalized === undefined ? null : normalized;
    });
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error("Unsupported cache key object");
  }
  if (!isRecord(value)) throw new Error("Unsupported cache key object");
  const normalizedRecord: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    const normalized = normalizeForStableJson(value[key]);
    if (normalized !== undefined) normalizedRecord[key] = normalized;
  }
  return normalizedRecord;
};

const stringifyStableJson = (value: unknown): string | null => {
  try {
    return JSON.stringify(normalizeForStableJson(value));
  } catch {
    return null;
  }
};

const hashString = (value: string): string => crypto.createHash("sha1").update(value).digest("hex");

const readHeadSha = (projectDirectory: string): Promise<string | null> =>
  runGitAsync(projectDirectory, HEAD_SHA_GIT_ARGUMENTS);

interface WorktreeStatusEntry {
  readonly statusCode: string;
  readonly path: string;
  readonly originPath?: string;
}

interface WorktreeDirtyEntry extends WorktreeStatusEntry {
  readonly contentFingerprint: string;
}

const parseWorktreeStatusRecords = (statusOutput: string): WorktreeStatusEntry[] | null => {
  const entries: WorktreeStatusEntry[] = [];
  const tokens = statusOutput.split("\0");
  for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex += 1) {
    let record = tokens[tokenIndex];
    if (record.length === 0) continue;
    // HACK: `runGit` trims subprocess output, which strips the leading space
    // of the FIRST record's two-character status code (e.g. " M"). A valid
    // porcelain v1 record always has the separator space at index 2, and X/Y
    // are never both spaces, so a first record missing that separator lost
    // exactly one leading space — restore it. Any later malformed record
    // means the parse desynced: bail rather than fingerprint garbage.
    if (record.length < 3 || record[2] !== " ") {
      if (tokenIndex !== 0) return null;
      record = ` ${record}`;
    }
    if (record.length < 4 || record[2] !== " ") return null;
    const statusCode = record.slice(0, 2);
    const recordPath = record.slice(3);
    if (statusCode.includes("R") || statusCode.includes("C")) {
      // Rename/copy records carry a second NUL-terminated field: the origin
      // path (`XY to NUL from NUL`).
      tokenIndex += 1;
      const originPath: string | undefined = tokens[tokenIndex];
      if (originPath === undefined || originPath.length === 0) return null;
      entries.push({ statusCode, path: recordPath, originPath });
      continue;
    }
    entries.push({ statusCode, path: recordPath });
  }
  return entries;
};

const buildDirtyPathContentFingerprint = (
  absolutePath: string,
  statusCode: string,
): string | null => {
  let stats: fs.Stats;
  try {
    stats = fs.lstatSync(absolutePath);
  } catch {
    // A deleted path has no content to hash; the status code in the entry
    // already distinguishes a deletion from every other state at that path.
    return statusCode.includes("D") ? "deleted" : null;
  }
  if (stats.isSymbolicLink()) {
    try {
      return `link:${fs.readlinkSync(absolutePath)}`;
    } catch {
      return null;
    }
  }
  // A non-regular file (a dirty submodule shows as a directory) has no
  // cheaply-hashable content — bail so the cache stays off rather than risk
  // serving a stale payload for an unfingerprintable state.
  if (!stats.isFile()) return null;
  if (stats.size > SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES) {
    return null;
  }
  return hashFileContents(absolutePath);
};

// Fingerprints every divergence of the worktree from HEAD as
// (status code, path[, origin path], content fingerprint), so identical dirty
// states key identically and any content or index change shifts the key.
// Returns [] for a clean tree and null when the state cannot be fingerprinted
// (git failure, oversized dirty set, unfingerprintable path) — the caller
// treats null exactly like the old dirty-tree bail: cache off.
const buildWorktreeFingerprint = (
  repositoryRoot: string,
  statusOutput: string | null,
): ReadonlyArray<WorktreeDirtyEntry> | null => {
  if (statusOutput === null) return null;
  if (statusOutput.length === 0) return [];
  const statusEntries = parseWorktreeStatusRecords(statusOutput);
  if (statusEntries === null) return null;
  if (statusEntries.length > SCAN_RESULT_CACHE_MAX_DIRTY_STATUS_ENTRY_COUNT) return null;
  // Porcelain paths are relative to the repository root, not the (possibly
  // nested workspace-member) project directory.
  const dirtyEntries: WorktreeDirtyEntry[] = [];
  for (const statusEntry of statusEntries) {
    const contentFingerprint = buildDirtyPathContentFingerprint(
      path.join(repositoryRoot, statusEntry.path),
      statusEntry.statusCode,
    );
    if (contentFingerprint === null) return null;
    dirtyEntries.push({ ...statusEntry, contentFingerprint });
  }
  // Codepoint compare (not localeCompare) so the ordering — and therefore the
  // key — never varies with the process locale or ICU version.
  return dirtyEntries.sort((firstEntry, secondEntry) => {
    const firstSortKey = `${firstEntry.path}${firstEntry.statusCode}`;
    const secondSortKey = `${secondEntry.path}${secondEntry.statusCode}`;
    return firstSortKey < secondSortKey ? -1 : firstSortKey > secondSortKey ? 1 : 0;
  });
};

// The four git commands behind the key are independent, so they run
// concurrently: the trust check and the repository root always, and the
// status + HEAD probes alongside them for the first project of an invocation
// (the only one that cannot hit the per-root memo). Later projects of a
// workspace scan — including ones started while the first is still in
// flight — wait for that first resolution, resolve their root, and only probe
// on a memo miss, so sibling members never pay a speculative `git status`.
const resolveIdentityFromProbes = async (
  repositoryRoot: string,
  statusPromise: Promise<string | null>,
  headShaPromise: Promise<string | null>,
  invocationState: ScanResultCacheInvocationState,
): Promise<RepositoryCacheIdentity | null> => {
  const [statusOutput, headSha] = await Promise.all([statusPromise, headShaPromise]);
  const worktreeFingerprint = buildWorktreeFingerprint(repositoryRoot, statusOutput);
  const identity =
    worktreeFingerprint === null || headSha === null ? null : { headSha, worktreeFingerprint };
  invocationState.repositoryIdentityByRoot.set(repositoryRoot, identity);
  return identity;
};

const resolveSiblingIdentity = async (
  projectDirectory: string,
  invocationState: ScanResultCacheInvocationState,
  repositoryRootPromise: Promise<string | null>,
  firstProjectIdentity: Promise<RepositoryCacheIdentity | null>,
): Promise<RepositoryCacheIdentity | null> => {
  const [repositoryRoot] = await Promise.all([repositoryRootPromise, firstProjectIdentity]);
  if (repositoryRoot === null) return null;
  const cachedIdentity = invocationState.repositoryIdentityByRoot.get(repositoryRoot);
  if (cachedIdentity !== undefined) return cachedIdentity;
  return resolveIdentityFromProbes(
    repositoryRoot,
    runGitAsync(projectDirectory, WORKTREE_STATUS_GIT_ARGUMENTS),
    readHeadSha(repositoryRoot),
    invocationState,
  );
};

const resolveRepositoryCacheIdentity = (
  projectDirectory: string,
  invocationState: ScanResultCacheInvocationState,
  repositoryRootPromise: Promise<string | null>,
): Promise<RepositoryCacheIdentity | null> => {
  if (invocationState.firstProjectIdentity !== null) {
    return resolveSiblingIdentity(
      projectDirectory,
      invocationState,
      repositoryRootPromise,
      invocationState.firstProjectIdentity,
    );
  }
  const speculativeStatus = runGitAsync(projectDirectory, WORKTREE_STATUS_GIT_ARGUMENTS);
  const speculativeHeadSha = readHeadSha(projectDirectory);
  invocationState.firstProjectIdentity = repositoryRootPromise.then((repositoryRoot) =>
    repositoryRoot === null
      ? null
      : resolveIdentityFromProbes(
          repositoryRoot,
          speculativeStatus,
          speculativeHeadSha,
          invocationState,
        ),
  );
  return invocationState.firstProjectIdentity;
};

const DOTENV_FILE_NAME_PATTERN = /^\.env(\.|$)/;

// The security scan reads dotenv files even when they're gitignored — a state
// `git status` can never surface — so their content is keyed explicitly, the
// same coverage `computeConfigFingerprint` gives gitignored config files.
// Content-hashed (dotenv files are tiny) rather than stat-fingerprinted so a
// fresh CI checkout of identical content keys identically.
const resolveDotenvFingerprint = (projectDirectory: string): ReadonlyArray<string> => {
  try {
    return fs
      .readdirSync(projectDirectory)
      .filter((entryName) => DOTENV_FILE_NAME_PATTERN.test(entryName))
      .sort()
      .map(
        (entryName) =>
          `${entryName}=${hashFileContents(path.join(projectDirectory, entryName)) ?? "unreadable"}`,
      );
  } catch {
    return [];
  }
};

// Whether the repository git resolves for the project directory can be
// trusted as cache-key identity. `git ls-files -v` (restricted to the project
// directory by cwd) refutes that two ways: zero entries means the repository
// tracks nothing here — the project directory is a gitignored or untracked
// checkout (e.g. a .git-less clone nested inside an unrelated repository), so
// HEAD and `git status` describe a repository that cannot see the project's
// files and different project contents would key identically; a non-"H"
// entry means assume-unchanged / skip-worktree bits hide tracked-file changes
// from every fingerprint built on `git status`.
const isGitIdentityTrustworthy = async (projectDirectory: string): Promise<boolean> => {
  const output = await runGitAsync(projectDirectory, TRACKED_FILE_FLAGS_GIT_ARGUMENTS);
  if (output === null) return false;
  const entryLines = output.split("\n").filter((line) => line.length > 0);
  return entryLines.length > 0 && entryLines.every((line) => line[0] === "H");
};

// Sits beside the per-file lint and sidecar caches under the shared
// cache root, so the `REACT_DOCTOR_CACHE_DIR` override the GitHub Action sets
// (a `${runner.temp}` path persisted by `actions/cache`) carries the whole-repo
// scan cache across CI runs too — the project-local `node_modules/.cache`
// default never survives a fresh, SHA-scoped checkout.
const resolveCacheFilePath = (projectDirectory: string): string =>
  path.join(resolveReactDoctorCacheDir(projectDirectory), SCAN_RESULT_CACHE_FILENAME);

const readPersistedCache = (cacheFilePath: string): PersistedScanResultCache => {
  try {
    const parsed = JSON.parse(fs.readFileSync(cacheFilePath, "utf8"));
    if (!isRecord(parsed) || parsed.version !== SCAN_RESULT_CACHE_SCHEMA_VERSION) {
      return { version: SCAN_RESULT_CACHE_SCHEMA_VERSION, entries: [] };
    }
    if (!Array.isArray(parsed.entries)) {
      return { version: SCAN_RESULT_CACHE_SCHEMA_VERSION, entries: [] };
    }
    const entries: PersistedScanResultCacheEntry[] = [];
    for (const entry of parsed.entries) {
      if (
        !isRecord(entry) ||
        typeof entry.key !== "string" ||
        typeof entry.createdAtMs !== "number" ||
        typeof entry.reactProviderFingerprint !== "string" ||
        !Array.isArray(entry.reactProviderDirectories) ||
        !entry.reactProviderDirectories.every(
          (directory: unknown) => typeof directory === "string" && path.isAbsolute(directory),
        ) ||
        (entry.mirroredLoadingProviderStamp !== undefined &&
          typeof entry.mirroredLoadingProviderStamp !== "string")
      ) {
        continue;
      }
      const payload = decodeCachedScanPayload(entry.payload);
      if (payload === null) continue;
      entries.push({
        key: entry.key,
        createdAtMs: entry.createdAtMs,
        mirroredLoadingProviderStamp: entry.mirroredLoadingProviderStamp,
        reactProviderFingerprint: entry.reactProviderFingerprint,
        reactProviderDirectories: entry.reactProviderDirectories,
        payload,
      });
    }
    return { version: SCAN_RESULT_CACHE_SCHEMA_VERSION, entries };
  } catch {
    return { version: SCAN_RESULT_CACHE_SCHEMA_VERSION, entries: [] };
  }
};

/**
 * The global cache off-switch (`REACT_DOCTOR_NO_CACHE`), which disables every
 * cache subsystem: this whole-repo scan cache plus core's per-file lint,
 * sidecar caches (their `Context.Reference` defaults read the
 * same variable). Exported for the wide event's `cache.temperature`
 * derivation, which reports `"disabled"` instead of `"cold"` when the switch
 * is on. Granular knobs (`REACT_DOCTOR_NO_FILE_CACHE`, …) are deliberately
 * not consulted — they leave the other subsystems live.
 */

const resolveProjectIdentity = (projectDirectory: string): string => {
  try {
    return fs.realpathSync.native(projectDirectory);
  } catch {
    return path.resolve(projectDirectory);
  }
};

const resolveManifestContentHash = (projectDirectory: string): string | null =>
  hashFileContents(getPackageJsonPath(projectDirectory));

const fileFingerprint = (filePath: string): string | null => {
  try {
    const stat = fs.statSync(filePath);
    return `${filePath}:${stat.mtimeMs}:${stat.size}`;
  } catch {
    return null;
  }
};

export const resolveScanResultToolchainFingerprint = (
  nodeBinaryPath: string | null,
): ReadonlyArray<string> => {
  const fingerprints: string[] = [];
  if (nodeBinaryPath !== null) {
    fingerprints.push(
      nodeBinaryPath === process.execPath
        ? `node=${process.version}`
        : `node=${fileFingerprint(nodeBinaryPath) ?? "unreadable"}`,
    );
  }
  for (const specifier of TOOLCHAIN_PACKAGE_SPECIFIERS) {
    try {
      const packageJson = bundledRequire(specifier) as PackageVersionView;
      const version = typeof packageJson.version === "string" ? packageJson.version : "unknown";
      fingerprints.push(`${specifier}=${version}`);
    } catch {
      fingerprints.push(`${specifier}=missing`);
    }
  }
  fingerprints.push(RULE_PLUGIN_CONTENT_FINGERPRINT);
  return fingerprints;
};

const mayUseStandaloneViteApplicationProof = (input: ScanResultCacheKeyInput): boolean => {
  if (!input.options.lint) return false;
  const indexOverrides = Object.entries(input.userConfig?.rules ?? {}).filter(
    ([ruleKey]) => canonicalizeUserRuleKey(ruleKey) === "react-doctor/no-array-index-as-key",
  );
  const mayUseIndexProof =
    !indexOverrides.length || indexOverrides.some(([, override]) => override !== "off");
  const mayUseR3fProof = mayUseR3fPointerProof(input.projectDirectory, input.userConfig);
  if (!mayUseIndexProof && !mayUseR3fProof) return false;
  // The merge-base build and lock may differ from the working tree.
  if (mayUseR3fProof && input.options.baseline) return true;
  try {
    const hasConfig = [
      "vite.config.js",
      "vite.config.mjs",
      "vite.config.ts",
      "vite.config.cjs",
      "vite.config.mts",
      "vite.config.cts",
    ].some((name) =>
      Boolean(fs.lstatSync(path.join(input.projectDirectory, name), { throwIfNoEntry: false })),
    );
    if (!hasConfig) return false;
    const manifestFile = path.join(input.projectDirectory, "package.json");
    const manifestInfo = fs.lstatSync(manifestFile, { throwIfNoEntry: false });
    if (!manifestInfo) return false;
    if (!manifestInfo.isFile()) return true;
    const manifest: unknown = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    if (!isRecord(manifest) || manifest.private !== true || !isRecord(manifest.scripts))
      return false;
    const build = manifest.scripts.build;
    return (
      typeof build === "string" &&
      ((mayUseIndexProof && /^[ \t]*(?:tsc[ \t]*&&[ \t]*)?vite[ \t]+build[ \t]*$/u.test(build)) ||
        (mayUseR3fProof &&
          /^[ \t]*tsc[ \t]*&&[ \t]*vite[ \t]+build[ \t]*$/u.test(build) &&
          fs.existsSync(path.join(input.projectDirectory, "package-lock.json"))))
    );
  } catch {
    return true;
  }
};

const mayUseProjectJsxRuntimeProof = (input: ScanResultCacheKeyInput): boolean => {
  if (
    !input.options.lint ||
    ![
      "electron.vite.config.mjs",
      "remix.config.js",
      "node_modules/react-scripts",
      ".kktrc.ts",
    ].some((filename) => fs.existsSync(path.join(input.projectDirectory, filename)))
  ) {
    return false;
  }
  if (
    Object.entries(input.userConfig?.rules ?? {}).some(
      ([ruleKey, override]) =>
        override !== "off" &&
        canonicalizeUserRuleKey(ruleKey) === "react-doctor/react-in-jsx-scope",
    ) ||
    (input.options.includeTagDefaults && input.options.includedTags.size > 0)
  ) {
    return true;
  }
  return (
    input.options.adoptExistingLintConfig &&
    !input.options.customRulesOnly &&
    detectUserLintConfigPaths(input.projectDirectory).length > 0
  );
};

export const buildScanResultCacheKey = async (
  input: ScanResultCacheKeyInput,
): Promise<string | null> => {
  if (
    isCacheGloballyDisabled() ||
    (input.options.baseline && canHaveDelegatedIntervalEvidence(input.projectDirectory)) ||
    input.options.baselineReport ||
    input.options.jsxRuntimeConfigRoot ||
    mayUseStandaloneViteApplicationProof(input) ||
    input.options.reactStateProviderScope ||
    mayUseProjectJsxRuntimeProof(input)
  )
    return null;
  if (!canUseWorkspaceIndependentScanCache(input.projectDirectory)) return null;
  const workspaceRoot = path.resolve(input.projectDirectory, "../..");
  if (
    input.options.lint &&
    path.basename(path.dirname(input.projectDirectory)) === "packages" &&
    /^[\w-]+$/u.test(path.basename(input.projectDirectory)) &&
    fs.existsSync(path.join(input.projectDirectory, "vite.config.mts")) &&
    fs.existsSync(path.join(workspaceRoot, "node_modules", "hotkeys-js", "package.json"))
  ) {
    return null;
  }
  if (input.options.lint && fs.existsSync(path.join(input.projectDirectory, "tsup.config.ts")))
    return null;
  if (shouldBypassNamedViteScanResultCache(input.projectDirectory, input.options.lint)) return null;
  if (
    input.options.lint &&
    fs.existsSync(path.join(input.projectDirectory, "node_modules", "vite")) &&
    fs.existsSync(path.join(input.projectDirectory, "jest.config.cjs")) &&
    ["vite.config.js", "vite.config.ts", "vite.config.mjs", "vite.config.mts"].some((filename) =>
      fs.existsSync(path.join(input.projectDirectory, filename)),
    )
  ) {
    return null;
  }
  const isTrustworthyPromise = isGitIdentityTrustworthy(input.projectDirectory);
  const repositoryIdentityPromise = resolveRepositoryCacheIdentity(
    input.projectDirectory,
    input.invocationState,
    runGitAsync(input.projectDirectory, REPOSITORY_ROOT_GIT_ARGUMENTS),
  );
  const [isTrustworthy, repositoryIdentity] = await Promise.all([
    isTrustworthyPromise,
    repositoryIdentityPromise,
  ]);
  if (!isTrustworthy || repositoryIdentity === null) return null;
  const userConfigJson = stringifyStableJson(input.userConfig);
  if (userConfigJson === null) return null;
  const cacheKeyJson = stringifyStableJson({
    schemaVersion: SCAN_RESULT_CACHE_SCHEMA_VERSION,
    projectIdentity: resolveProjectIdentity(input.projectDirectory),
    headSha: repositoryIdentity.headSha,
    worktreeFingerprint: repositoryIdentity.worktreeFingerprint,
    dotenvFingerprint: resolveDotenvFingerprint(input.projectDirectory),
    reactDoctorVersion: input.version,
    nodeVersion: process.version,
    toolchainFingerprint: resolveScanResultToolchainFingerprint(input.nodeBinaryPath),
    configFingerprint: computeConfigFingerprint(input.projectDirectory, input.version),
    hasConfigOverride: input.hasConfigOverride,
    configSourceDirectory: input.configSourceDirectory,
    userConfig: input.userConfig,
    engineOptions: {
      lint: input.options.lint,
      deadCode: input.options.deadCode,
      // Resolved supply-chain enablement (the `--supply-chain` flag over
      // config). Keyed here — not just via `userConfig` — because the flag can
      // flip it without touching the config blob, so a `--no-supply-chain`
      // lookup must not serve a supply-chain-on payload at the same commit.
      supplyChain: input.options.supplyChain,
      includePaths: [...input.options.includePaths].sort(),
      excludedProjectDirectories: [...(input.options.excludedProjectDirectories ?? [])].sort(),
      retainExcludedProjectDeadCodeDiagnostics:
        input.options.retainExcludedProjectDeadCodeDiagnostics ?? false,
      customRulesOnly: input.options.customRulesOnly,
      respectInlineDisables: input.options.respectInlineDisables,
      warnings: input.options.warnings,
      adoptExistingLintConfig: input.options.adoptExistingLintConfig,
      ignoredTags: [...input.options.ignoredTags].sort(),
      includedTags: [...input.options.includedTags].sort(),
      includeTagDefaults: input.options.includeTagDefaults,
      concurrency: input.options.concurrency,
      // Full-scan batch ordering can change which files trip the spawn
      // timeout and get dropped, so — like `concurrency` above — it must key
      // the cache: a `cost` run must not serve its payload to an `arrival`
      // lookup at the same commit.
      lintBatchOrdering: resolveLintBatchOrdering(),
      baselineRef: input.options.baseline?.ref,
      baselineHasExternalJsxRuntimeConfig: input.baselineHasExternalJsxRuntimeConfig,
      baselineProviderClosureVersion: input.options.baseline
        ? BASELINE_PROVIDER_CLOSURE_VERSION
        : undefined,
      // `null` (not a `lines` scope) and an omitted field hash identically, so a
      // non-lines lookup matches a non-lines store; only real ranges shift the key.
      changedLineRanges: input.options.changedLineRanges ?? undefined,
      contextual: input.options.contextual ?? false,
      noScore: input.options.noScore,
      isCi: input.options.isCi,
      suppressRendering: input.options.suppressRendering,
      supplyChainManifestChanged: input.options.supplyChainManifestChanged,
      // `maxDurationMs` is deliberately NOT keyed. It only changes the RESULT
      // when the budget is hit, and every such truncated run (lint partial or
      // maintainability skipped) is barred from the cache by `shouldStoreScanPayload`
      // below. So a stored payload is always COMPLETE, and serving it to a
      // `--max-duration` lookup honors the budget (a cache hit finishes well
      // under any ceiling) with the best possible result. Keying on it would
      // only force needless misses that could downgrade a complete cached
      // result to a freshly-truncated partial one.
    },
  });
  return cacheKeyJson === null ? null : hashString(cacheKeyJson);
};

const collectReactProviderDirectories = (
  payload: CachedScanPayload,
): ReadonlyArray<string> | null => {
  const directories = new Set<string>();
  try {
    for (const source of payload.analyzedFiles ?? payload.scannedFilePaths) {
      if (!/\.[cm]?[jt]sx?$/iu.test(source)) continue;
      const filename = path.resolve(payload.directory, source);
      if (fs.statSync(filename).size > SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES) return null;
      const sourceText = fs.readFileSync(filename, "utf8");
      if (
        mayUseConciseObserverCleanup(sourceText) ||
        mayUseGuardedRefCallback(sourceText) ||
        mayUseGuardedMotionScrollDisposer(sourceText) ||
        mayUseSharedWindowTimeoutCleanup(sourceText) ||
        mayUsePrivateMappedTimeoutCleanup(sourceText) ||
        mayUseTokenizedStringDependency(sourceText)
      ) {
        directories.add(path.dirname(filename));
      }
    }
    return [...directories].sort();
  } catch {
    return null;
  }
};

const computeReactProviderFingerprint = (directories: ReadonlyArray<string>): string => {
  if (directories.length) resetManifestCaches();
  return hashString(
    JSON.stringify(
      directories.map((directory) => {
        const filename = path.join(directory, "probe.tsx");
        return [
          directory,
          hasConfiguredReactJsxOverride(filename),
          hasConfiguredReactHookOverride(filename),
          ...MOTION_SCROLL_IMPORT_SOURCES.map((source) =>
            hasStockMotionScrollProvider(filename, source),
          ),
        ];
      }),
    ),
  );
};

export const createScanResultCache = (
  projectDirectory: string,
  validateLoadingProviders = false,
): ScanResultCache => {
  const cacheFilePath = resolveCacheFilePath(projectDirectory);
  const persistedCache = readPersistedCache(cacheFilePath);
  const entries = new Map<string, PersistedScanResultCacheEntry>();
  for (const entry of persistedCache.entries) entries.set(entry.key, entry);

  const persist = (): void => {
    const mergedEntries = new Map<string, PersistedScanResultCacheEntry>();
    for (const entry of readPersistedCache(cacheFilePath).entries) {
      mergedEntries.set(entry.key, entry);
    }
    for (const entry of entries.values()) mergedEntries.set(entry.key, entry);
    const prunedEntries = [...mergedEntries.values()]
      .sort((firstEntry, secondEntry) => secondEntry.createdAtMs - firstEntry.createdAtMs)
      .slice(0, SCAN_RESULT_CACHE_MAX_ENTRY_COUNT);
    atomicWriteJson(cacheFilePath, {
      version: SCAN_RESULT_CACHE_SCHEMA_VERSION,
      entries: prunedEntries,
    });
  };

  return {
    lookup: (key) => {
      const entry = entries.get(key);
      if (!entry) return null;
      const { payload, mirroredLoadingProviderStamp } = entry;
      // Replay guard, independent of the key: a served payload must describe
      // THIS project — same directory identity and same manifest content as
      // when it was stored — so a keying bug degrades to a miss, never to
      // another project's diagnostics.
      const describesThisProject =
        resolveProjectIdentity(payload.directory) === resolveProjectIdentity(projectDirectory) &&
        (payload.manifestContentHash ?? null) === resolveManifestContentHash(projectDirectory);
      if (!describesThisProject) return null;
      if (
        hasDelegatedIntervalEvidenceCandidate(
          projectDirectory,
          payload.analyzedFiles ?? payload.scannedFilePaths,
        )
      ) {
        return null;
      }
      if (
        (validateLoadingProviders || mirroredLoadingProviderStamp !== undefined) &&
        (mirroredLoadingProviderStamp === undefined ||
          resolveMirroredLoadingProviderStamp(projectDirectory, payload.analyzedFiles) !==
            mirroredLoadingProviderStamp)
      ) {
        return null;
      }
      if (
        computeReactProviderFingerprint(entry.reactProviderDirectories) !==
        entry.reactProviderFingerprint
      ) {
        return null;
      }
      if (
        !payload.reactStateProviderSnapshot ||
        !isCurrentReactStateProviderSnapshot(payload.reactStateProviderSnapshot) ||
        !payload.crossFileClosureSnapshot ||
        !isCurrentCrossFileClosureSnapshot(payload.crossFileClosureSnapshot) ||
        !payload.jsxRuntimeConfigSnapshot ||
        !isCurrentJsxRuntimeConfigSnapshot(payload.jsxRuntimeConfigSnapshot) ||
        !payload.serviceHookClosureSnapshot ||
        !isCurrentServiceHookClosureSnapshot(payload.serviceHookClosureSnapshot)
      ) {
        return null;
      }
      return payload;
    },
    store: (key, payload) => {
      if (
        hasDelegatedIntervalEvidenceCandidate(
          projectDirectory,
          payload.analyzedFiles ?? payload.scannedFilePaths,
        )
      ) {
        return;
      }
      if (
        hasUnfingerprintableStencilLintInput(
          projectDirectory,
          payload.analyzedFiles ?? payload.scannedFilePaths,
        )
      ) {
        return;
      }
      const mirroredLoadingProviderStamp = validateLoadingProviders
        ? resolveMirroredLoadingProviderStamp(projectDirectory, payload.analyzedFiles, {
            checkImportedHostYield: true,
          })
        : undefined;
      if (mirroredLoadingProviderStamp === null) return;
      // The worker used the provider verdict captured before lint.
      if (
        payload.reactStateProviderSnapshot?.some(
          ({ fluentClassStock }) => fluentClassStock !== undefined,
        ) &&
        !isCurrentReactStateProviderSnapshot(payload.reactStateProviderSnapshot)
      )
        return;
      const reactProviderDirectories = collectReactProviderDirectories(payload);
      if (reactProviderDirectories === null) return;
      // Never reconstruct the compiler decision after analysis. An ignored
      // config may have changed since the lint worker received its settings.
      const jsxRuntimeConfigSnapshot = payload.jsxRuntimeConfigSnapshot;
      if (
        jsxRuntimeConfigSnapshot === undefined &&
        (payload.analyzedFiles ?? payload.scannedFilePaths).some(canContainJsx)
      )
        return;
      const serviceHookClosureSnapshot = createServiceHookClosureSnapshot(
        projectDirectory,
        payload.analyzedFiles ?? payload.scannedFilePaths,
      );
      if (serviceHookClosureSnapshot === null) return;
      const crossFileClosureSnapshot = createCrossFileClosureSnapshot(
        projectDirectory,
        payload.analyzedFiles ?? payload.scannedFilePaths,
      );
      if (crossFileClosureSnapshot === null) return;
      entries.set(key, {
        key,
        createdAtMs: Date.now(),
        mirroredLoadingProviderStamp,
        reactProviderDirectories,
        reactProviderFingerprint: computeReactProviderFingerprint(reactProviderDirectories),
        payload: {
          ...payload,
          manifestContentHash: resolveManifestContentHash(projectDirectory),
          jsxRuntimeConfigSnapshot: jsxRuntimeConfigSnapshot ?? [],
          serviceHookClosureSnapshot,
          crossFileClosureSnapshot,
          reactStateProviderSnapshot: payload.reactStateProviderSnapshot ?? [],
        },
      });
      persist();
    },
  };
};
