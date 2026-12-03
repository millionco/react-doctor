import * as fs from "node:fs";
import os from "node:os";
import * as path from "node:path";
import { createDelegatedClassIntervalEvidence } from "./runners/oxlint/create-delegated-class-interval-evidence.js";
import { createR3fPointerNativeEvidence } from "./runners/oxlint/create-r3f-pointer-native-evidence.js";
import {
  APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS,
  CROSS_FILE_DEPENDENCY_COLLECTORS,
  CROSS_FILE_RULE_IDS,
  captureJsxRuntimeConfigSnapshot,
  captureReactStateProviderSnapshot,
  collectCrossFileDependencyProbes,
  resetManifestCaches,
} from "oxlint-plugin-react-doctor/core";
import type { Diagnostic } from "./types/index.js";
import { batchIncludePaths } from "./batch-include-paths.js";
import {
  COOPERATIVE_YIELD_BUDGET_MS,
  MIN_SCAN_CONCURRENCY,
  OXLINT_OUTPUT_MAX_BYTES,
  OXLINT_POOLED_MIN_FILES_PER_BATCH,
  OXLINT_SPAWN_TIMEOUT_MS,
} from "./constants.js";
import { buildRuleSeverityControls } from "./build-rule-severity-controls.js";
import { canOxlintExtendConfig } from "./can-oxlint-extend-config.js";
import { collectLintIgnorePolicy } from "./collect-lint-ignore-policy.js";
import { collectGitLinguistIgnoredPathsCooperative } from "./utils/collect-git-linguist-ignored-paths.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";
import { toCanonicalPath } from "./utils/to-canonical-path.js";
import { toRelativePath } from "./utils/to-relative-path.js";
import { detectUserLintConfigPaths } from "./detect-user-lint-config.js";
import { snapshotAdoptedLintConfigs } from "./utils/snapshot-adopted-lint-configs.js";
import { readAdoptedLintConfigSettings } from "./read-adopted-lint-config-settings.js";
import { ReactDoctorError } from "./errors.js";
import { neutralizeDisableDirectives } from "./neutralize-disable-directives.js";
import { computeRulesetHash } from "./runners/oxlint/compute-ruleset-hash.js";
import { createOxlintConfig } from "./runners/oxlint/config.js";
import { internWorkerSidecarProbeIds } from "./runners/oxlint/intern-worker-sidecar-probe-ids.js";
import { isOxlintWorkerPoolAvailable, runOxlintProbeJob } from "./runners/oxlint/run-oxlint-job.js";
import type { RunOxlintProbeJobInput } from "./runners/oxlint/run-oxlint-job.js";
import { collectUnpluginAutoImportGlobalScopes } from "./runners/oxlint/collect-unplugin-auto-import-global-scopes.js";
import type { UnpluginAutoImportGlobalScope } from "./runners/oxlint/collect-unplugin-auto-import-global-scopes.js";
import { createFileLintCache } from "./runners/oxlint/file-lint-cache.js";
import { createSidecarProbeAnswerResolver } from "./runners/oxlint/resolve-sidecar-probe-answer.js";
import type { SidecarProbeAnswerResolver } from "./runners/oxlint/resolve-sidecar-probe-answer.js";
import { createSidecarLintCache } from "./runners/oxlint/sidecar-lint-cache.js";
import type {
  SidecarDependencyProbe,
  SidecarLintCache,
} from "./runners/oxlint/sidecar-lint-cache.js";
import { resolveUserPlugins } from "./runners/oxlint/plugin-resolution.js";
import { resolveOxlintToolchainVersions } from "./runners/oxlint/resolve-toolchain-versions.js";
import {
  resolveOxlintBinary,
  resolvePluginPath,
  resolveTsConfigRelativePath,
} from "./runners/oxlint/resolve-paths.js";
import { spawnLintBatches } from "./runners/oxlint/spawn-batches.js";
import { validateRuleRegistration } from "./runners/oxlint/validate-rule-registration.js";
import { dedupeDiagnostics } from "./utils/dedupe-diagnostics.js";
import { collectProjectIndexModuleSources } from "./utils/collect-project-index-module-sources.js";
import { hashFileContents } from "./utils/hash-file-contents.js";
import { listSourceFilesWithSize } from "./utils/list-source-files.js";
import { planLintBatches } from "./utils/plan-lint-batches.js";
import { resolvePooledBatchCount } from "./utils/resolve-pooled-batch-count.js";
import { createDeferred } from "./utils/create-deferred.js";
import type { OxlintWorkerProbeResult } from "./start-oxlint-worker.js";
import { collectFileProbeTrace } from "./utils/collect-file-probe-trace.js";
import { prepareLintSources } from "./utils/prepare-lint-sources.js";
import { resolveOxlintThreadCount } from "./utils/resolve-oxlint-thread-count.js";
import { resolveReactDoctorCacheDir } from "./utils/resolve-react-doctor-cache-dir.js";
import { resolveScanConcurrency } from "./utils/resolve-scan-concurrency.js";
import { yieldToEventLoop } from "./utils/yield-to-event-loop.js";

export type { LintFileCoverage as RunOxlintFileCoverage } from "./types/run-oxlint.js";
import type { RunOxlintOptions } from "./types/run-oxlint.js";

/**
 * Atomically (re)writes the generated oxlintrc.json. Used twice in
 * the runner: once for the primary scan, once for the
 * extends-stripped retry fallback. Re-creates the file via
 * `open(wx)` after `fs.rm` so a stale config at the path is treated
 * as a failure rather than silently overwritten — the only
 * legitimate overwriter is `this` runner inside the same temp dir.
 */
const writeOxlintConfig = (
  configPath: string,
  configToWrite: ReturnType<typeof createOxlintConfig>,
): void => {
  fs.rmSync(configPath, { force: true });
  const fileHandle = fs.openSync(configPath, "wx", 0o600);
  try {
    fs.writeFileSync(fileHandle, JSON.stringify(configToWrite));
  } finally {
    fs.closeSync(fileHandle);
  }
};

/**
 * Attributes diagnostics back to the file that produced them by the
 * normalized path oxlint echoes. Returns `null` when ANY diagnostic can't be
 * attributed — the path forms don't align, so the caller must skip its cache
 * store rather than risk caching a wrong empty result for a file that
 * actually had diagnostics.
 */
const attributeDiagnosticsToFiles = (
  diagnostics: ReadonlyArray<Diagnostic>,
  files: ReadonlyArray<string>,
): Map<string, Diagnostic[]> | null => {
  const fileByNormalizedPath = new Map<string, string>();
  for (const file of files) {
    fileByNormalizedPath.set(file.replaceAll("\\", "/"), file);
  }
  const diagnosticsByFile = new Map<string, Diagnostic[]>();
  for (const diagnostic of diagnostics) {
    const file = fileByNormalizedPath.get(diagnostic.filePath);
    if (file === undefined) return null;
    const fileDiagnostics = diagnosticsByFile.get(file) ?? [];
    fileDiagnostics.push(diagnostic);
    diagnosticsByFile.set(file, fileDiagnostics);
  }
  return diagnosticsByFile;
};

interface SidecarStorablePass {
  readonly files: ReadonlyArray<string>;
  /** Cross-file BOUNDED-rule diagnostics this pass produced for `files`. */
  readonly diagnostics: ReadonlyArray<Diagnostic>;
  /** False when the pass had a partial failure or a config fallback — its
   * output may be incomplete, so nothing from it is stored. */
  readonly isTrusted: boolean;
  /** Each file's interned probe ids (from `collectSidecarProbesForFiles`). */
  readonly probeIdsByFile: ReadonlyMap<string, ReadonlyArray<number> | null>;
}

/**
 * Collects each file's cross-file dependency probes (via the plugin's
 * collectors) with their current answers. Fail-open per file: an unreadable /
 * unparseable / collector-failing file maps to `null` (no entry stored — it
 * re-lints next scan). The filesystem is frozen for the scan, so this can run
 * CONCURRENTLY with an oxlint child-process await — the caller starts it
 * unawaited before a lint pass and awaits it at store time, hiding the
 * in-process parse + resolution cost under the subprocess wait. The loop
 * yields on the cooperative time budget so the child's stdout handling (and
 * sibling fibers) keep flowing; each per-file collection is synchronous, so
 * the module-level probe recorder never sees interleaved use. Never rejects.
 */
interface PooledProbeCollection {
  /** Everything but `rootDirectory` / `probeRequest`, shared by every batch job. */
  readonly job: Omit<RunOxlintProbeJobInput, "rootDirectory" | "probeRequest">;
  readonly workerCount: number;
  readonly runInSlot: <Result>(task: () => Promise<Result>) => Promise<Result>;
  /** Resolves once every lint batch has been handed to a worker (or the pass ended). */
  readonly allLintBatchesStarted: Promise<void>;
}

const collectSidecarProbesForFiles = async (input: {
  files: ReadonlyArray<string>;
  rootDirectory: string;
  boundedSidecarRuleIds: ReadonlyArray<string>;
  probeAnswers: SidecarProbeAnswerResolver;
  sidecarCache: SidecarLintCache;
  /** Set when a warm worker pool can collect instead of the parent thread. */
  pooled: PooledProbeCollection | null;
}): Promise<Map<string, ReadonlyArray<number> | null>> => {
  const internRelativeProbe = (
    kind: SidecarDependencyProbe["kind"],
    relativePath: string,
    knownAnswer: string | null,
  ): number =>
    input.sidecarCache.internProbe(
      kind,
      relativePath,
      knownAnswer ?? input.probeAnswers.answerFor(kind, relativePath),
    );
  const internProbe = (kind: SidecarDependencyProbe["kind"], absolutePath: string): number =>
    internRelativeProbe(kind, input.probeAnswers.toRelativePath(absolutePath), null);
  const buildProbeIds = (file: string): number[] | null => {
    const trace = collectFileProbeTrace(
      collectCrossFileDependencyProbes,
      path.resolve(input.rootDirectory, file),
      input.boundedSidecarRuleIds,
    );
    if (trace === null) return null;
    const probeIds: number[] = [];
    for (const contentPath of trace.contentPaths) {
      probeIds.push(internProbe("content", contentPath));
    }
    // A path can carry BOTH probe kinds (e.g. a package.json probed for
    // existence during the ancestor walk and then read): keep both — the
    // content answer can't distinguish a directory from a missing file, but
    // the resolvers can (`"dir"` vs `"none"`).
    for (const existencePath of trace.existencePaths) {
      probeIds.push(internProbe("exists", existencePath));
    }
    for (const directoryPath of trace.directoryPaths) {
      probeIds.push(internProbe("directory", directoryPath));
    }
    for (const realpathPath of trace.realpathPaths) {
      probeIds.push(internProbe("realpath", realpathPath));
    }
    return probeIds;
  };

  const probeIdsByFile = new Map<string, ReadonlyArray<number> | null>();
  const collectInProcess = async (files: ReadonlyArray<string>): Promise<void> => {
    let collectSliceStartedAt = performance.now();
    for (const file of files) {
      probeIdsByFile.set(file, buildProbeIds(file));
      if (performance.now() - collectSliceStartedAt >= COOPERATIVE_YIELD_BUDGET_MS) {
        await yieldToEventLoop();
        collectSliceStartedAt = performance.now();
      }
    }
  };

  // Warm pool workers hold the plugin (whose collectors these are) and its
  // filesystem memos, so the probe walk is sharded across them like lint
  // batches; the parent only interns the returned traces. The parent starts
  // on the chunks at once, and pool workers join only after every lint batch
  // has been handed out, so a probe job never takes a slot a lint batch is
  // waiting for. A chunk whose job fails for any reason is collected
  // in-process instead, so the stored probe sets are identical either way —
  // only where the work ran differs.
  const pooled = input.pooled;
  if (pooled === null || input.files.length < OXLINT_POOLED_MIN_FILES_PER_BATCH) {
    await collectInProcess(input.files);
    return probeIdsByFile;
  }
  const chunkCount = resolvePooledBatchCount(input.files.length, pooled.workerCount);
  const chunkSize = Math.ceil(input.files.length / chunkCount);
  const chunks: ReadonlyArray<string>[] = [];
  for (let start = 0; start < input.files.length; start += chunkSize) {
    chunks.push(input.files.slice(start, start + chunkSize));
  }
  let nextChunkIndex = 0;
  const takeChunk = (): ReadonlyArray<string> | null =>
    nextChunkIndex < chunks.length ? chunks[nextChunkIndex++] : null;
  const internWorkerTraces = (
    chunk: ReadonlyArray<string>,
    result: OxlintWorkerProbeResult,
  ): void => {
    for (const [fileIndex, file] of chunk.entries()) {
      const trace = result.traces[fileIndex];
      if (trace === null || trace === undefined) {
        probeIdsByFile.set(file, null);
        continue;
      }
      probeIdsByFile.set(file, internWorkerSidecarProbeIds(result, trace, internRelativeProbe));
    }
  };
  const runParentLane = async (): Promise<void> => {
    for (let chunk = takeChunk(); chunk !== null; chunk = takeChunk()) {
      await collectInProcess(chunk);
    }
  };
  const runPoolLane = async (): Promise<void> => {
    for (let chunk = takeChunk(); chunk !== null; chunk = takeChunk()) {
      if (pooled.job.abortSignal?.aborted === true) {
        for (const file of chunk) probeIdsByFile.set(file, null);
        continue;
      }
      const result = await pooled
        .runInSlot(() =>
          runOxlintProbeJob({
            ...pooled.job,
            rootDirectory: input.rootDirectory,
            probeRequest: { files: chunk, ruleIds: input.boundedSidecarRuleIds },
          }),
        )
        .catch(() => null);
      if (result === null) {
        await collectInProcess(chunk);
      } else {
        internWorkerTraces(chunk, result);
      }
    }
  };
  const parentLane = runParentLane();
  await pooled.allLintBatchesStarted;
  await Promise.all([parentLane, ...Array.from({ length: pooled.workerCount }, runPoolLane)]);
  return probeIdsByFile;
};

/**
 * Stores each freshly-linted file's probe set + cross-file diagnostics so
 * the next scan can replay instead of re-linting.
 */
const storeSidecarEntries = (input: {
  sidecarCache: SidecarLintCache;
  cacheKeyByFile: ReadonlyMap<string, string>;
  storablePasses: ReadonlyArray<SidecarStorablePass>;
}): void => {
  let didStoreAnyEntry = false;
  for (const pass of input.storablePasses) {
    if (!pass.isTrusted) continue;
    const diagnosticsByFile = attributeDiagnosticsToFiles(pass.diagnostics, pass.files);
    if (diagnosticsByFile === null) continue;
    for (const file of pass.files) {
      const cacheKey = input.cacheKeyByFile.get(file);
      if (cacheKey === undefined) continue;
      const probeIds = pass.probeIdsByFile.get(file);
      if (probeIds === undefined || probeIds === null) continue;
      input.sidecarCache.store(cacheKey, {
        probeIds,
        diagnostics: diagnosticsByFile.get(file) ?? [],
      });
      didStoreAnyEntry = true;
    }
  }
  if (didStoreAnyEntry) input.sidecarCache.persist();
};

const REACT_HOOKS_JS_DROP_PREFIX =
  "React Compiler rules (react-hooks-js/*) skipped — eslint-plugin-react-hooks failed to load in this environment";

/**
 * Detects an oxlint config-load crash caused by the optional
 * `react-hooks-js` (eslint-plugin-react-hooks) React Compiler plugin and
 * builds the partial-failure note for it; returns `null` when the failure
 * was anything else.
 *
 * oxlint prints a framed error to stdout (not stderr) and exits non-zero
 * when a `jsPlugins` entry can't be imported; that non-JSON stdout
 * surfaces as `OxlintOutputUnparseable`. Because oxlint fails the WHOLE
 * config load on it, leaving the plugin in would drop every curated
 * react-doctor diagnostic too — so the caller retries with the plugin
 * stripped (issue #833). Both markers sit at the start of oxlint's
 * message, so they survive the `preview` slice even for deep pnpm paths.
 */
export const reactHooksJsPluginDropNote = (error: unknown): string | null => {
  if (!(error instanceof ReactDoctorError) || error.reason._tag !== "OxlintOutputUnparseable") {
    return null;
  }
  const { preview } = error.reason;
  if (
    !preview.includes("Failed to load JS plugin") ||
    !preview.includes("eslint-plugin-react-hooks")
  ) {
    return null;
  }
  // Surface oxlint's underlying reason ("Error: Cannot find module …")
  // instead of echoing its whole framed dump; omit it if the line didn't
  // survive the preview slice.
  const underlyingReason = preview.match(/Error:[^\n]*/)?.[0]?.trim();
  const reasonSuffix = underlyingReason ? `: ${underlyingReason}` : "";
  return `${REACT_HOOKS_JS_DROP_PREFIX}${reasonSuffix}. Other rules ran normally.`;
};

/**
 * The oxlint runner. Composed of three pieces in `runners/oxlint/`:
 *
 *   - `resolve-paths.ts`    — oxlint binary + plugin + tsconfig resolution
 *   - `spawn-oxlint.ts`     — one subprocess invocation with hard ceilings
 *   - `spawn-batches.ts`    — the batching loop with binary-split retry
 *   - `parse-output.ts`     — oxlint stdout → `Diagnostic[]`
 *   - `validate-rule-registration.ts` — one-time metadata-drift check
 *
 * This file owns the orchestration:
 *
 *   1. resolve plugins / extends / ignore patterns / tsconfig path
 *   2. build the oxlintrc.json via `createOxlintConfig`
 *   3. neutralize inline disable directives in audit mode
 *   4. spawn `spawnLintBatches` against the file batches
 *   5. on extends-related crashes, retry once with extends stripped
 *   6. always restore disable directives + clean up the temp dir
 */
export const runOxlint = async (options: RunOxlintOptions): Promise<Diagnostic[]> => {
  const {
    rootDirectory,
    project,
    includePaths,
    nodeBinaryPath = process.execPath,
    customRulesOnly = false,
    respectInlineDisables = true,
    adoptExistingLintConfig = true,
    ignoredTags = new Set<string>(),
    includedTags = new Set<string>(),
    includeTagDefaults = false,
    userConfig,
    configSourceDirectory = rootDirectory,
    onPartialFailure,
    onFileCoverage,
    perFileLintCacheEnabled = false,
    sidecarLintCacheEnabled = false,
    onCacheStats,
    onSidecarStats,
    spawnTimeoutMs,
    outputMaxBytes,
    lintBatchOrdering = "cost",
  } = options;

  const serverAuthFunctionNames = Array.isArray(userConfig?.serverAuthFunctionNames)
    ? userConfig.serverAuthFunctionNames.filter(
        (entry): entry is string => typeof entry === "string" && entry.length > 0,
      )
    : undefined;
  const runtimeGlobals = Array.isArray(userConfig?.runtimeGlobals)
    ? userConfig.runtimeGlobals.filter(
        (entry): entry is string => typeof entry === "string" && entry.length > 0,
      )
    : undefined;
  let unpluginAutoImportGlobalScopes: ReadonlyArray<UnpluginAutoImportGlobalScope> = [];
  const severityControls = buildRuleSeverityControls(userConfig);

  validateRuleRegistration();

  // A new scan starts here: drop the plugin's filesystem-derived memos so
  // the in-process sidecar probe collection (`collectSidecarProbesForFiles`)
  // never replays a previous scan's package-directory or tsconfig walk in a
  // long-lived host. Within this scan the memos are sound — the filesystem is
  // treated as frozen while the scan runs.
  resetManifestCaches();

  if (includePaths !== undefined && includePaths.length === 0) {
    onFileCoverage?.({ candidateFiles: [], analyzedFiles: [] });
    return [];
  }

  const pluginPath = resolvePluginPath();
  // HACK: pass user lint configs to oxlint as absolute paths. oxlint's
  // docs say `extends` is "resolved relative to the configuration
  // file that declares extends," but a literal `path.relative(configDir, ...)`
  // breaks when the OS resolves symlinked tmp dirs (e.g. macOS's
  // `/var/folders/.../T/...` actually lives under `/private/var/...`,
  // so a `../../../...` walk from the symlink view doesn't equal the
  // same walk from the canonical view and oxlint's NotFound errors
  // out). Absolute paths sidestep the whole symlink dance. We skip
  // extends entirely under `customRulesOnly` because that mode opts
  // out of every rule outside the react-doctor plugin.
  const detectedConfigPaths =
    adoptExistingLintConfig && !customRulesOnly ? detectUserLintConfigPaths(rootDirectory) : [];
  // HACK: filter out `.eslintrc.json` files whose `extends` lists only
  // bare-package refs (`"next"`, `"airbnb"`, `"plugin:foo/bar"`).
  // oxlint's resolver can't follow those — adopting them guarantees
  // the parser crash + misleading warning. Drop them up front so the
  // scan starts in the same state the fallback would land in.
  const adoptableConfigPaths = detectedConfigPaths.filter(canOxlintExtendConfig);
  const adoptedSettings =
    detectedConfigPaths.length > 0 ? readAdoptedLintConfigSettings(detectedConfigPaths) : {};
  const userPlugins =
    includedTags.size > 0 ? [] : resolveUserPlugins(userConfig?.plugins, configSourceDirectory);
  const lintIgnorePolicy = collectLintIgnorePolicy(rootDirectory);

  // HACK: only neutralize disable comments in audit mode. Default
  // behavior respects the user's existing `// eslint-disable*` /
  // `// oxlint-disable*` directives — we let oxlint apply them.
  const restoreDisableDirectives = await neutralizeDisableDirectives(
    rootDirectory,
    includePaths ?? options.precomputedSourceFiles?.map((sourceFile) => sourceFile.path),
    { recoverOnly: respectInlineDisables, includesFile: lintIgnorePolicy.includesFile },
  );

  // Created last so any throw in the setup above (plugin resolution,
  // user-plugin loading) happens before the temp dir exists — nothing
  // between here and the try can throw, so the finally always owns
  // cleanup.
  const configDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-oxlintrc-"));
  const configPath = path.join(configDirectory, "oxlintrc.json");
  const workingDirectory = fs.existsSync(path.join(rootDirectory, "oxlint-suppressions.json"))
    ? configDirectory
    : undefined;

  try {
    const extendsPaths = snapshotAdoptedLintConfigs({
      configPaths: adoptableConfigPaths,
      rootDirectory,
      snapshotDirectory: configDirectory,
    });
    const diagnosticContextDirectory = path.join(configDirectory, "contexts");
    fs.mkdirSync(diagnosticContextDirectory);
    const oxlintBinary = resolveOxlintBinary();
    // Args shared by every batch regardless of which oxlintrc is active, so
    // the cache path can point separate `-c` configs at the same tsconfig +
    // ignore inputs.
    const sharedArgs: string[] = [];

    // Captured for the ruleset hash: oxlint parses with this tsconfig, so a
    // tsconfig edit must bust the per-file cache even when source content is
    // unchanged.
    let tsconfigContent: string | null = null;
    if (project.hasTypeScript) {
      const tsconfigRelativePath = resolveTsConfigRelativePath(rootDirectory);
      if (tsconfigRelativePath) {
        sharedArgs.push("--tsconfig", path.resolve(rootDirectory, tsconfigRelativePath));
        try {
          tsconfigContent = fs.readFileSync(
            path.resolve(rootDirectory, tsconfigRelativePath),
            "utf8",
          );
        } catch {
          tsconfigContent = null;
        }
      }
    }

    // HACK: explicit oxlint file arguments can bypass directory ignores.
    // Match the original source paths before batching, and give oxlint an
    // empty ignore file so it does not apply .eslintignore a second time.
    const combinedPatterns = lintIgnorePolicy.patterns;
    if (combinedPatterns.length > 0) {
      const combinedIgnorePath = path.join(configDirectory, "combined.ignore");
      fs.writeFileSync(combinedIgnorePath, "");
      sharedArgs.push("--ignore-path", combinedIgnorePath);
    }

    const lintWorkerCount = resolveScanConcurrency(options.concurrency ?? MIN_SCAN_CONCURRENCY);
    sharedArgs.push("--threads", String(resolveOxlintThreadCount(lintWorkerCount)));
    const pooledWorkerCount = isOxlintWorkerPoolAvailable(nodeBinaryPath, lintWorkerCount)
      ? lintWorkerCount
      : undefined;

    const makeBaseArgs = (oxlintConfigPath: string): string[] => [
      oxlintBinary,
      "-c",
      oxlintConfigPath,
      "--format",
      "json",
      ...sharedArgs,
    ];

    // HACK: when `includePaths` is undefined we used to pass `["."]`
    // and let oxlint walk the tree itself. That defeated batching
    // entirely — verified on supabase/studio (3567 source files)
    // that JS-plugin rules hit the 5-min `OXLINT_SPAWN_TIMEOUT_MS`
    // in a single batch, leaving `skippedChecks: ["lint"]` and zero
    // diagnostics. Materializing the file list ahead of time and
    // feeding it through the batch planner keeps each spawn under
    // the timeout and recovers the diagnostics we were dropping.
    // Hand the event loop back once before the synchronous discovery walk +
    // cache-hash burst below. The orchestrator forked the security-scan and
    // supply-chain fibers just before lint, but a forked fiber only runs when
    // the current one suspends — this is their first chance to start (fire the
    // Socket.dev requests, begin the scan walk) instead of stalling until the
    // first oxlint spawn.
    await yieldToEventLoop();
    // Only a full scan pays the walk — diff / staged scans pass
    // explicit paths.
    const sizedScanFiles =
      options.precomputedSourceFiles ??
      (includePaths === undefined ? listSourceFilesWithSize(rootDirectory) : null);
    const discoveredFiles =
      sizedScanFiles === null ? (includePaths ?? []) : sizedScanFiles.map((entry) => entry.path);
    const filesInIgnorePolicy =
      lintIgnorePolicy.patterns.length > 0
        ? discoveredFiles.filter(lintIgnorePolicy.includesFile)
        : discoveredFiles;
    const projectIndexModuleSources =
      includePaths === undefined && options.deadlineEpochMs === undefined
        ? await collectProjectIndexModuleSources(rootDirectory, discoveredFiles)
        : undefined;
    unpluginAutoImportGlobalScopes = collectUnpluginAutoImportGlobalScopes({
      rootDirectory,
      candidateFiles: discoveredFiles,
    });
    const linguistIgnoredPaths = await collectGitLinguistIgnoredPathsCooperative(
      rootDirectory,
      filesInIgnorePolicy.map((filePath) => toRelativePath(filePath, rootDirectory)),
      options.signal,
      lintIgnorePolicy.ancestorLinguistFiles,
    );
    const candidateFiles = filesInIgnorePolicy.filter(
      (filePath) => !linguistIgnoredPaths.has(toRelativePath(filePath, rootDirectory)),
    );
    const preparedLintSources = prepareLintSources(rootDirectory, configDirectory, candidateFiles);
    const lintFiles = preparedLintSources.lintFiles;
    const reactStateProviderSnapshot = captureReactStateProviderSnapshot(
      rootDirectory,
      candidateFiles,
      options.reactStateProviderScope,
    );
    const stockReactStateProviders = new Set(
      reactStateProviderSnapshot.filter(({ stock }) => stock).map(({ filename }) => filename),
    );
    const stockJsxRuntimeFiles = (dialect: "automatic" | "classic") =>
      new Set(
        reactStateProviderSnapshot
          .filter(({ jsxDialect }) => jsxDialect === dialect)
          .map(({ filename }) => filename),
      );
    const canonicalRootDirectory = toCanonicalPath(rootDirectory);
    const stockProviderLintFiles = (originalFiles: ReadonlySet<string>) => {
      const selected = lintFiles
        .map((filename) => path.resolve(rootDirectory, filename))
        .filter((filename) => {
          const original = preparedLintSources.sourcePathByLintPath.get(filename) ?? filename;
          return originalFiles.has(path.resolve(rootDirectory, original));
        });
      if (canonicalRootDirectory === rootDirectory) return selected.sort();
      const filenames = new Set(selected);
      for (const filename of selected) {
        if (isPathInsideDirectory(filename, rootDirectory)) {
          filenames.add(
            path.resolve(canonicalRootDirectory, path.relative(rootDirectory, filename)),
          );
        }
      }
      return [...filenames].sort();
    };
    const stockReactStateProviderFiles = stockProviderLintFiles(stockReactStateProviders);
    const appendOnlyExternalStoreStockFiles = Object.fromEntries(
      Object.entries(APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS).map(([source, setting]) => [
        setting,
        stockProviderLintFiles(
          new Set(
            reactStateProviderSnapshot.flatMap((decision) =>
              decision.externalStoreProviders?.some(
                (provider) => provider.stock && provider.source === source,
              )
                ? [decision.filename]
                : [],
            ),
          ),
        ),
      ]),
    );
    const stockFluentClassProviderFiles = stockProviderLintFiles(
      new Set(
        reactStateProviderSnapshot
          .filter(({ fluentClassStock }) => fluentClassStock)
          .map(({ filename }) => filename),
      ),
    );
    const stockReactStateJsxRuntimeFiles = stockProviderLintFiles(
      stockJsxRuntimeFiles("automatic"),
    );
    const stockReactStateJsxRuntimeClassicFiles = stockProviderLintFiles(
      stockJsxRuntimeFiles("classic"),
    );
    const stencilSnapshotFiles = options.reactStateProviderScope?.stencilClassicJsxFiles;
    const stencilClassicJsxFiles =
      stencilSnapshotFiles && stockProviderLintFiles(stencilSnapshotFiles);
    options.onReactStateProviderSnapshot?.(reactStateProviderSnapshot);
    const hasPreparedFiles = preparedLintSources.sourcePathByLintPath.size > 0;
    const lintProject =
      !project.hasThree && preparedLintSources.hasThreeModuleImport
        ? { ...project, hasThree: true }
        : project;
    // Use one compiler decision for native workers and both cache layers. A
    // later ignored-config edit cannot relabel an earlier lint result.
    const jsxRuntimeConfigSnapshot = captureJsxRuntimeConfigSnapshot(
      rootDirectory,
      candidateFiles,
      options.jsxRuntimeConfigRoot,
    );
    const jsxRuntimeStockDirectories = jsxRuntimeConfigSnapshot
      .filter(({ stock }) => stock)
      .map(({ directory }) => directory);
    options.onJsxRuntimeConfigSnapshot?.(jsxRuntimeConfigSnapshot);
    const preparedOriginalPaths = new Set(
      [...preparedLintSources.sourcePathByLintPath.values()].map((filename) =>
        path.resolve(rootDirectory, filename),
      ),
    );
    const nativeEvidenceInput = {
      rootDirectory,
      configDirectory,
      files: candidateFiles.filter(
        (filename) => !preparedOriginalPaths.has(path.resolve(rootDirectory, filename)),
      ),
      selectedRoot: options.jsxRuntimeConfigRoot,
    };
    const buildConfig = (overrides: {
      extendsPaths: string[];
      disableReactHooksJsPlugin?: boolean;
      ruleSelection?: "cacheable" | "sidecar";
      sidecarRuleIdFilter?: ReadonlySet<string>;
    }) =>
      createOxlintConfig({
        pluginPath,
        diagnosticContextDirectory,
        project: lintProject,
        customRulesOnly,
        extendsPaths: overrides.extendsPaths,
        ignoredTags,
        includedTags,
        includeTagDefaults,
        runtimeGlobals,
        automaticJsxRuntimeFiles: userConfig?.automaticJsxRuntimeFiles,
        fixedIndexKeyLists: userConfig?.fixedIndexKeyLists,
        unpluginAutoImportGlobalScopes,
        serverAuthFunctionNames,
        onlyExportComponents: userConfig?.onlyExportComponents,
        projectIndexModuleSources,
        jsxRuntimeStockDirectories,
        stockReactStateProviderFiles,
        appendOnlyExternalStoreStockFiles,
        stockFluentClassProviderFiles,
        stockReactStateJsxRuntimeFiles,
        stockReactStateJsxRuntimeClassicFiles,
        stencilClassicJsxFiles,
        browserHtmlLintFiles: preparedLintSources.browserHtmlLintFiles,
        severityControls,
        adoptedSettings,
        userPlugins,
        disableReactHooksJsPlugin: overrides.disableReactHooksJsPlugin,
        ruleSelection: overrides.ruleSelection,
        sidecarRuleIdFilter: overrides.sidecarRuleIdFilter,
      });
    const nativeLintEvidence =
      createDelegatedClassIntervalEvidence(nativeEvidenceInput) ??
      createR3fPointerNativeEvidence({
        ...nativeEvidenceInput,
        isRuleEnabled: () =>
          Object.hasOwn(
            buildConfig({ extendsPaths: [] }).rules,
            "react-doctor/r3f-no-state-in-pointer-move",
          ),
      });

    // `"cost"` (the default) plans size-balanced LPT batches — the size is
    // the discovery walk's existing stat, captured rather than re-paid.
    // `"arrival"` (the `REACT_DOCTOR_LINT_BATCH_ORDERING` rollback hatch) and
    // every explicit-`includePaths` scan keep the plain greedy chunking.
    const sizeByFile =
      sizedScanFiles !== null && lintBatchOrdering === "cost"
        ? new Map(sizedScanFiles.map((entry) => [entry.path, entry.sizeBytes]))
        : null;
    if (sizeByFile !== null) {
      for (const [lintPath, sizeBytes] of preparedLintSources.sizeByLintPath) {
        sizeByFile.set(lintPath, sizeBytes);
      }
    }
    const buildFileBatches = (passBaseArgs: string[], passFiles: string[]): string[][] =>
      sizeByFile !== null
        ? planLintBatches({
            baseArgs: passBaseArgs,
            files: passFiles,
            sizeByFile,
            pooledWorkerCount,
          })
        : batchIncludePaths(passBaseArgs, passFiles);

    // Runs one oxlintrc over a file list, retrying once with the optional
    // react-hooks-js plugin stripped if it fails to import (issue #833).
    // Shared by the cacheable + sidecar passes; the sidecar carries no
    // react-hooks-js plugin, so its fallback never fires.
    const runConfigOverFiles = async (
      buildConfigForPass: (overrides: {
        disableReactHooksJsPlugin?: boolean;
      }) => ReturnType<typeof createOxlintConfig>,
      configFileName: string,
      files: string[],
      fileProgress: ((scannedFileCount: number, totalFileCount: number) => void) | undefined,
      onAllBatchesStarted?: () => void,
    ): Promise<{
      diagnostics: Diagnostic[];
      analyzedFiles: ReadonlyArray<string>;
      didDropReactHooksJsPlugin: boolean;
      hadPartialFailure: boolean;
    }> => {
      if (files.length === 0) {
        return {
          diagnostics: [],
          analyzedFiles: [],
          didDropReactHooksJsPlugin: false,
          hadPartialFailure: false,
        };
      }
      // A file dropped by the binary-split retry (timeout / OOM) produces no
      // diagnostics — indistinguishable from a clean file by output alone. Track
      // it so the caller never caches a dropped file as a zero-finding hit.
      let hadPartialFailure = false;
      const reportPartialFailure = (reason: string): void => {
        hadPartialFailure = true;
        onPartialFailure?.(reason);
      };
      const passConfigPath = path.join(configDirectory, configFileName);
      const passBaseArgs = makeBaseArgs(passConfigPath);
      const passFileBatches = buildFileBatches(passBaseArgs, files);
      let analyzedFiles: ReadonlyArray<string> = [];
      const spawnPass = () => {
        analyzedFiles = [];
        return spawnLintBatches({
          baseArgs: passBaseArgs,
          fileBatches: passFileBatches,
          workingDirectory,
          rootDirectory,
          nodeBinaryPath,
          project: lintProject,
          sourcePathByLintPath: preparedLintSources.sourcePathByLintPath,
          sourceMapByLintPath: preparedLintSources.sourceMapByLintPath,
          diagnosticContextDirectory,
          onPartialFailure: reportPartialFailure,
          onAnalyzedFiles: (filePaths) => {
            analyzedFiles = filePaths;
          },
          onFileProgress: fileProgress,
          onAllBatchesStarted,
          spawnTimeoutMs,
          outputMaxBytes,
          concurrency: options.concurrency,
          spawnSlots: options.spawnSlots,
          signal: options.signal,
          deadlineEpochMs: options.deadlineEpochMs,
        });
      };
      writeOxlintConfig(passConfigPath, buildConfigForPass({}));
      try {
        const diagnostics = await spawnPass();
        return {
          diagnostics,
          analyzedFiles,
          didDropReactHooksJsPlugin: false,
          hadPartialFailure,
        };
      } catch (error) {
        const reactHooksJsDropNote = reactHooksJsPluginDropNote(error);
        if (reactHooksJsDropNote === null) throw error;
        writeOxlintConfig(passConfigPath, buildConfigForPass({ disableReactHooksJsPlugin: true }));
        const diagnostics = await spawnPass();
        reportPartialFailure(reactHooksJsDropNote);
        return {
          diagnostics,
          analyzedFiles,
          didDropReactHooksJsPlugin: true,
          hadPartialFailure,
        };
      }
    };

    // The cache is sound only when nothing rewrites file content out from
    // under the content hash in a way the key can't see, and every linted rule
    // is one we can analyze:
    //   - adopted `extends` and user plugins carry opaque rules that may read
    //     other files, which a content-of-self key can't invalidate;
    //   - React Compiler (`react-hooks-js`) can fail to LOAD at lint time
    //     (issue #833) and get stripped mid-run. A warm scan with zero misses
    //     never spawns the cacheable pass, so that load failure would never
    //     trigger while stale React Compiler diagnostics keep replaying —
    //     breaking the byte-identical guarantee. Bypass entirely instead.
    // Any of those falls back to the original single-config path. Audit mode
    // (`!respectInlineDisables`) is NOT a bypass: its neutralize pass rewrites
    // disable directives on disk BEFORE the content is hashed (see the
    // `restoreDisableDirectives` HACK above), so the key already reflects what
    // oxlint saw, and `respectInlineDisables` is folded into the ruleset hash
    // so audit and default runs never share a cache entry.
    const useFileLintCache =
      nativeLintEvidence === undefined &&
      perFileLintCacheEnabled &&
      !project.hasReactCompiler &&
      project.hasReactCompilerLintPlugin !== true &&
      extendsPaths.length === 0 &&
      userPlugins.length === 0 &&
      !hasPreparedFiles;

    if (useFileLintCache) {
      const rulesetHash = computeRulesetHash({
        config: buildConfig({ extendsPaths: [], ruleSelection: "cacheable" }),
        toolchainVersions: resolveOxlintToolchainVersions(nodeBinaryPath),
        ignorePatterns: combinedPatterns,
        tsconfigContent,
        respectInlineDisables,
      });
      const cache = createFileLintCache(resolveReactDoctorCacheDir(rootDirectory), rulesetHash);

      // Partition candidates by content hash. An unreadable file (no hash) is
      // treated as a miss and re-linted. Hashing reads every candidate's whole
      // content, so the loop yields on the cooperative time budget — otherwise
      // this pre-spawn burst starves the forked security-scan / supply-chain
      // fibers (and sibling projects) until the first oxlint spawn.
      const cacheKeyByFile = new Map<string, string>();
      // Canonical relative path → content hash, reused by the sidecar cache's
      // probe-answer resolver so verifying a source-file dependency is a map
      // lookup instead of a re-read.
      const contentHashByRelativePath = new Map<string, string>();
      const missFiles: string[] = [];
      const replayedDiagnostics: Diagnostic[] = [];
      let hashSliceStartedAt = performance.now();
      for (const candidateFile of candidateFiles) {
        const absoluteCandidatePath = path.resolve(rootDirectory, candidateFile);
        const contentHash = hashFileContents(absoluteCandidatePath);
        if (contentHash === null) {
          missFiles.push(candidateFile);
          continue;
        }
        contentHashByRelativePath.set(
          path.relative(rootDirectory, absoluteCandidatePath).replaceAll("\\", "/"),
          contentHash,
        );
        const cacheKey = `${candidateFile.replaceAll("\\", "/")}\u0000${contentHash}`;
        cacheKeyByFile.set(candidateFile, cacheKey);
        const cachedDiagnostics = cache.lookup(cacheKey);
        if (cachedDiagnostics === null) missFiles.push(candidateFile);
        else replayedDiagnostics.push(...cachedDiagnostics);
        if (performance.now() - hashSliceStartedAt >= COOPERATIVE_YIELD_BUDGET_MS) {
          await yieldToEventLoop();
          hashSliceStartedAt = performance.now();
        }
      }
      const cacheHitFileCount = candidateFiles.length - missFiles.length;

      // The cross-file sidecar over the cache hits. The enabled sidecar rules
      // split by whether the plugin ships a dependency collector for them:
      //
      //   - BOUNDED rules replay from the sidecar cache: a hit file whose
      //     stored dependency probes all still match the tree replays its
      //     stored cross-file diagnostics; only mismatching (or unknown)
      //     files re-lint, in a sidecar pass narrowed to the bounded rules.
      //   - UNBOUNDED rules (no collector — see the plugin's
      //     `UNBOUNDED_CROSS_FILE_RULE_IDS`) can't be
      //     fingerprinted, so they run always-fresh over EVERY hit file in a
      //     second narrowed pass. The degradation is per-rule, not global.
      //
      // With the sidecar cache off (or no bounded rule enabled) the split
      // collapses to the pre-cache behavior: one always-fresh sidecar pass,
      // all cross-file rules, every hit file.
      const enabledSidecarRuleIds = Object.keys(
        buildConfig({ extendsPaths: [], ruleSelection: "sidecar" }).rules,
      )
        .map((ruleKey) => ruleKey.slice(ruleKey.lastIndexOf("/") + 1))
        .filter((ruleId) => CROSS_FILE_RULE_IDS.has(ruleId));
      const boundedSidecarRuleIds = enabledSidecarRuleIds.filter((ruleId) =>
        CROSS_FILE_DEPENDENCY_COLLECTORS.has(ruleId),
      );
      const boundedSidecarRuleIdSet: ReadonlySet<string> = new Set(boundedSidecarRuleIds);
      const unboundedSidecarRuleIds = enabledSidecarRuleIds.filter(
        (ruleId) => !CROSS_FILE_DEPENDENCY_COLLECTORS.has(ruleId),
      );
      const useSidecarCache = sidecarLintCacheEnabled && boundedSidecarRuleIds.length > 0;

      const sidecarCache = useSidecarCache
        ? createSidecarLintCache(
            resolveReactDoctorCacheDir(rootDirectory),
            computeRulesetHash({
              config: buildConfig({
                extendsPaths: [],
                ruleSelection: "sidecar",
                sidecarRuleIdFilter: boundedSidecarRuleIdSet,
              }),
              toolchainVersions: resolveOxlintToolchainVersions(nodeBinaryPath),
              ignorePatterns: combinedPatterns,
              tsconfigContent,
              respectInlineDisables,
            }),
          )
        : null;
      const probeAnswers = createSidecarProbeAnswerResolver({
        rootDirectory,
        projectRootDirectory: project.rootDirectory,
        contentHashByRelativePath,
      });
      const allMissLintBatchesStarted = createDeferred<void>();
      const pooledProbeCollection: PooledProbeCollection | null =
        pooledWorkerCount === undefined
          ? null
          : {
              job: {
                nodeBinaryPath,
                spawnTimeoutMs: spawnTimeoutMs ?? OXLINT_SPAWN_TIMEOUT_MS,
                outputMaxBytes: outputMaxBytes ?? OXLINT_OUTPUT_MAX_BYTES,
                maxWorkers: lintWorkerCount,
                filesystemCacheEpoch: options.spawnSlots?.filesystemCacheEpoch ?? null,
                abortSignal: options.signal,
              },
              workerCount: pooledWorkerCount,
              runInSlot: (task) =>
                options.spawnSlots === undefined
                  ? task()
                  : options.spawnSlots.run(task, options.signal),
              allLintBatchesStarted: allMissLintBatchesStarted.promise,
            };
      // Started UNAWAITED so the probe collection interleaves with the full
      // pass's child-process await below (the filesystem is frozen for the
      // scan, so collecting before/during/after the pass is equivalent). Never
      // rejects — a failing file maps to `null`.
      const missProbesTask =
        sidecarCache === null
          ? null
          : collectSidecarProbesForFiles({
              files: missFiles,
              rootDirectory,
              boundedSidecarRuleIds,
              probeAnswers,
              sidecarCache,
              pooled: pooledProbeCollection,
            });

      // Miss files run the FULL config in one pass — cacheable and cross-file
      // rules together — and the cross-file sidecar covers only the cache
      // HITS. The previous shape (cacheable pass over misses, then sidecar
      // over every file) parsed and spawned over each miss twice, doubling
      // the lint cost of a cold-cache scan — every CI run. The fresh output
      // is partitioned by rule id below so only cacheable-rule diagnostics
      // are stored; cache contents and reported diagnostics are unchanged,
      // and a stale cross-file verdict still can't be served (hits replay
      // only behind matching dependency probes, misses ran the cross-file
      // rules in the full pass).
      let fullResult: Awaited<ReturnType<typeof runConfigOverFiles>>;
      try {
        fullResult = await runConfigOverFiles(
          (overrides) =>
            buildConfig({
              extendsPaths: [],
              disableReactHooksJsPlugin: overrides.disableReactHooksJsPlugin,
            }),
          "oxlintrc.full.json",
          missFiles,
          options.onFileProgress &&
            ((scannedFileCount) =>
              options.onFileProgress?.(scannedFileCount, candidateFiles.length)),
          allMissLintBatchesStarted.resolve,
        );
      } finally {
        allMissLintBatchesStarted.resolve();
      }
      const missFileSet = new Set(missFiles);
      const hitFiles = candidateFiles.filter((candidateFile) => !missFileSet.has(candidateFile));

      // Split the hit files into replays and sidecar re-lints by re-answering
      // each stored probe against the current tree. Source-file answers are
      // map lookups over the hashes computed above; the loop still stats
      // package.json / tsconfig probes, so it shares the cooperative budget.
      const sidecarReplayedDiagnostics: Diagnostic[] = [];
      const sidecarReplayedFiles: string[] = [];
      const sidecarLintFiles: string[] = [];
      if (sidecarCache === null) {
        sidecarLintFiles.push(...hitFiles);
      } else {
        let verifySliceStartedAt = performance.now();
        for (const hitFile of hitFiles) {
          const cacheKey = cacheKeyByFile.get(hitFile);
          const entry = cacheKey === undefined ? null : sidecarCache.lookup(cacheKey);
          const isReplayable =
            entry !== null && sidecarCache.isReplayable(entry, probeAnswers.answerFor);
          if (isReplayable) {
            sidecarReplayedFiles.push(hitFile);
            sidecarReplayedDiagnostics.push(...entry.diagnostics);
          } else sidecarLintFiles.push(hitFile);
          if (performance.now() - verifySliceStartedAt >= COOPERATIVE_YIELD_BUDGET_MS) {
            await yieldToEventLoop();
            verifySliceStartedAt = performance.now();
          }
        }
      }

      // Same overlap as `missProbesTask`: collect the re-lint set's probes
      // while the bounded sidecar pass awaits its child processes.
      const sidecarProbesTask =
        sidecarCache === null
          ? null
          : collectSidecarProbesForFiles({
              files: sidecarLintFiles,
              rootDirectory,
              boundedSidecarRuleIds,
              probeAnswers,
              sidecarCache,
              pooled: pooledProbeCollection,
            });
      // Replayed files are completed work: without them in the numerator the
      // spinner stalls at missFiles + sidecarLintFiles of candidateFiles, and
      // an all-replayed pass (empty sidecarLintFiles) would never tick at all.
      const sidecarReplayedFileCount = hitFiles.length - sidecarLintFiles.length;
      if (sidecarReplayedFileCount > 0) {
        options.onFileProgress?.(
          missFiles.length + sidecarReplayedFileCount,
          candidateFiles.length,
        );
      }
      const boundedSidecarResult = await runConfigOverFiles(
        () =>
          buildConfig({
            extendsPaths: [],
            ruleSelection: "sidecar",
            ...(useSidecarCache ? { sidecarRuleIdFilter: boundedSidecarRuleIdSet } : {}),
          }),
        "oxlintrc.sidecar.json",
        sidecarLintFiles,
        options.onFileProgress &&
          ((scannedFileCount) =>
            options.onFileProgress?.(
              missFiles.length + sidecarReplayedFileCount + scannedFileCount,
              candidateFiles.length,
            )),
      );
      const unboundedSidecarResult =
        useSidecarCache && unboundedSidecarRuleIds.length > 0
          ? await runConfigOverFiles(
              () =>
                buildConfig({
                  extendsPaths: [],
                  ruleSelection: "sidecar",
                  sidecarRuleIdFilter: new Set(unboundedSidecarRuleIds),
                }),
              "oxlintrc.sidecar-unbounded.json",
              hitFiles,
              undefined,
            )
          : {
              diagnostics: [],
              analyzedFiles: [],
              didDropReactHooksJsPlugin: false,
              hadPartialFailure: false,
            };

      const freshCacheableDiagnostics: Diagnostic[] = [];
      for (const diagnostic of fullResult.diagnostics) {
        if (!CROSS_FILE_RULE_IDS.has(diagnostic.rule)) freshCacheableDiagnostics.push(diagnostic);
      }

      // Reported only after every pass succeeds — if lint throws, the run
      // fails and no cache ratio is attached to a failed scan's telemetry.
      onCacheStats?.(cacheHitFileCount, candidateFiles.length);
      if (sidecarCache !== null) {
        onSidecarStats?.(hitFiles.length - sidecarLintFiles.length, hitFiles.length);
      }

      const freshDiagnosticsByFile = attributeDiagnosticsToFiles(
        freshCacheableDiagnostics,
        missFiles,
      );

      // Skip the store when this run can't be trusted to represent a clean,
      // complete lint of the miss files:
      //   - a react-hooks-js fallback rewrote the cacheable config, so its
      //     output no longer matches `rulesetHash`;
      //   - a partial failure dropped a file (timeout / OOM) — caching its
      //     empty output would mask the failure as a clean hit next scan;
      //   - the diagnostics couldn't be attributed back to their miss file.
      if (
        !fullResult.didDropReactHooksJsPlugin &&
        !fullResult.hadPartialFailure &&
        freshDiagnosticsByFile !== null
      ) {
        for (const missFile of missFiles) {
          const cacheKey = cacheKeyByFile.get(missFile);
          if (cacheKey !== undefined) {
            cache.store(cacheKey, freshDiagnosticsByFile.get(missFile) ?? []);
          }
        }
        cache.persist();
      }

      if (sidecarCache !== null && missProbesTask !== null && sidecarProbesTask !== null) {
        storeSidecarEntries({
          sidecarCache,
          cacheKeyByFile,
          storablePasses: [
            {
              files: sidecarLintFiles,
              diagnostics: boundedSidecarResult.diagnostics,
              isTrusted: !boundedSidecarResult.hadPartialFailure,
              probeIdsByFile: await sidecarProbesTask,
            },
            {
              files: missFiles,
              diagnostics: fullResult.diagnostics.filter((diagnostic) =>
                boundedSidecarRuleIdSet.has(diagnostic.rule),
              ),
              isTrusted: !fullResult.didDropReactHooksJsPlugin && !fullResult.hadPartialFailure,
              probeIdsByFile: await missProbesTask,
            },
          ],
        });
      }

      const analyzedFileSet = new Set(fullResult.analyzedFiles);
      const boundedSidecarAnalyzedFileSet = new Set(boundedSidecarResult.analyzedFiles);
      const unboundedSidecarAnalyzedFileSet = new Set(unboundedSidecarResult.analyzedFiles);
      const sidecarReplayedFileSet = new Set(sidecarReplayedFiles);
      for (const hitFile of hitFiles) {
        const didAnalyzeSidecar = useSidecarCache
          ? (sidecarReplayedFileSet.has(hitFile) || boundedSidecarAnalyzedFileSet.has(hitFile)) &&
            (unboundedSidecarRuleIds.length === 0 || unboundedSidecarAnalyzedFileSet.has(hitFile))
          : boundedSidecarAnalyzedFileSet.has(hitFile);
        if (didAnalyzeSidecar) analyzedFileSet.add(hitFile);
      }
      onFileCoverage?.({
        candidateFiles,
        analyzedFiles: candidateFiles.filter((candidateFile) => analyzedFileSet.has(candidateFile)),
      });

      // Dedupe the merged result to match the non-cached path (which dedupes
      // at the end of `spawnLintBatches`): a duplicate path in `includePaths`
      // replays the same cached set twice, which dedupe collapses — so warm
      // output stays equal to a cache-off scan of the same inputs.
      return dedupeDiagnostics([
        ...replayedDiagnostics,
        ...fullResult.diagnostics,
        ...sidecarReplayedDiagnostics,
        ...boundedSidecarResult.diagnostics,
        ...unboundedSidecarResult.diagnostics,
      ]);
    }

    const baseArgs = makeBaseArgs(configPath);
    const fileBatches = buildFileBatches(baseArgs, lintFiles);
    let analyzedFiles: ReadonlyArray<string> = [];

    const runBatches = () =>
      spawnLintBatches({
        baseArgs,
        nativeLintEvidence,
        fileBatches,
        workingDirectory,
        rootDirectory,
        nodeBinaryPath,
        project: lintProject,
        sourcePathByLintPath: preparedLintSources.sourcePathByLintPath,
        sourceMapByLintPath: preparedLintSources.sourceMapByLintPath,
        diagnosticContextDirectory,
        onPartialFailure,
        onAnalyzedFiles: (filePaths) => {
          analyzedFiles = filePaths;
        },
        onFileProgress: options.onFileProgress,
        spawnTimeoutMs,
        outputMaxBytes,
        concurrency: options.concurrency,
        spawnSlots: options.spawnSlots,
        signal: options.signal,
        deadlineEpochMs: options.deadlineEpochMs,
      });

    writeOxlintConfig(configPath, buildConfig({ extendsPaths }));
    try {
      const diagnostics = await runBatches();
      onFileCoverage?.({ candidateFiles, analyzedFiles });
      return diagnostics;
    } catch (error) {
      // The optional `react-hooks-js` React Compiler plugin failed to
      // `import()` in this environment. oxlint fails the ENTIRE config
      // load on it, which would otherwise drop every curated
      // react-doctor diagnostic too. Retry once with the plugin stripped
      // so the rest of the scan still runs; the React Compiler rules are
      // the only casualty, and the user is told why via a partial
      // failure (issue #833). Reported only after the retry succeeds, so
      // a still-failing scan surfaces the original error untouched.
      const reactHooksJsDropNote = reactHooksJsPluginDropNote(error);
      if (reactHooksJsDropNote !== null) {
        writeOxlintConfig(
          configPath,
          buildConfig({ extendsPaths, disableReactHooksJsPlugin: true }),
        );
        const diagnostics = await runBatches();
        onPartialFailure?.(reactHooksJsDropNote);
        onFileCoverage?.({ candidateFiles, analyzedFiles });
        return diagnostics;
      }
      // HACK: if the user's adopted lint config is the reason oxlint
      // crashed (broken JSON, missing plugin, unknown rule), failing
      // the entire lint pass would leave the user with a 100/100
      // score off zero diagnostics — a worse outcome than running
      // our curated rules without their extras. Retry once without
      // `extends` and keep the scan useful. The retry is silent:
      // mid-output stderr warning was noisy enough that users took
      // it as react-doctor itself crashing; the curated-rules scan
      // is the graceful path.
      if (extendsPaths.length === 0) throw error;
      // `buildConfig({ extendsPaths: [] })` carries every other option
      // through — most importantly `userPlugins`, so custom rules from
      // `config.plugins` still run on the retry.
      writeOxlintConfig(configPath, buildConfig({ extendsPaths: [] }));
      const diagnostics = await runBatches();
      onFileCoverage?.({ candidateFiles, analyzedFiles });
      return diagnostics;
    }
  } finally {
    restoreDisableDirectives();
    fs.rmSync(configDirectory, { recursive: true, force: true });
  }
};
