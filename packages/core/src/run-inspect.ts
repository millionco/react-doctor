import * as path from "node:path";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Filter from "effect/Filter";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";
import { REACT_DOCTOR_RULE_REGISTRY } from "oxlint-plugin-react-doctor/core";
import type { Diagnostic, DiagnosticSurface, SourceFileEntry } from "./types/index.js";
import { assignFixGroups } from "./utils/assign-fix-groups.js";
import { dedupeRelatedDiagnostics } from "./utils/dedupe-related-diagnostics.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";
import { scrubSensitivePaths } from "./utils/scrub-sensitive-paths.js";
import { sortDiagnosticsStable } from "./utils/sort-diagnostics-stable.js";
import { stripPropResetGroupContext } from "./utils/strip-prop-reset-group-context.js";
import { buildDiagnosticPipeline } from "./build-diagnostic-pipeline.js";
import { resolveRuleSeverityOverride } from "./resolve-rule-severity-override.js";
import { buildRuleSeverityControls } from "./build-rule-severity-controls.js";
import { checkExpoProject } from "./check-expo-project.js";
import { checkPnpmHardening } from "./check-pnpm-hardening.js";
import { checkReactNativeProject } from "./check-react-native-project.js";
import { checkReactServerComponentsAdvisory } from "./check-react-server-components-advisory.js";
import { runReducedMotionCheck } from "./utils/run-reduced-motion-check.js";
import { checkSecurityScanCooperative } from "./check-security-scan.js";
import {
  DEFAULT_SHOW_WARNINGS,
  MAINTAINABILITY_DUPLICATE_JSX_RULE,
  MILLISECONDS_PER_SECOND,
} from "./constants.js";
import { highlighter } from "./highlighter.js";
import { computeExplicitLintIncludePaths } from "./explicit-lint-include-paths.js";
import {
  projectRuleSelectionsMaySurfaceWhenWarningsAreHidden,
  resolveProjectRuleSelections,
} from "./resolve-project-rule-selections.js";
import {
  NoReactDependency,
  type OxlintUnavailable,
  ReactDoctorError,
  type ReactDoctorErrorReason,
  ScanDeadlineExceeded,
} from "./errors.js";
import { filterDiagnosticsForSurface } from "./filter-for-surface.js";
import { getCapabilities, shouldEnableRule } from "./project-info/capabilities.js";
import { isAnalyzableProject } from "./project-info/index.js";
import {
  DeadCodePhaseTimeoutMs,
  InvocationCaches,
  LintPhaseTimeoutMs,
  OxlintConcurrency,
  ScanDeadlineMs,
  SupplyChainOverlapTimeoutMs,
} from "./refs.js";
import type { GitRepositoryMetadata } from "./utils/create-git-repository-metadata-cache.js";
import { findGitRepositoryRoot } from "./utils/find-git-repository-root.js";
import { remainingDeadlineBudgetMs } from "./utils/remaining-deadline-budget-ms.js";
import { resolveLintIncludePaths } from "./resolve-lint-include-paths.js";
import { filterPathsOutsideDirectories } from "./utils/filter-paths-outside-directories.js";
import { Config, type ResolvedConfig } from "./services/config.js";
import {
  describeMaintainabilityIncompleteness,
  Maintainability,
} from "./services/maintainability.js";
import { Files } from "./services/files.js";
import { Git } from "./services/git.js";
import { type LintFileCoverage, LintPartialFailures, Linter } from "./services/linter.js";
import { Progress } from "./services/progress.js";
import { Project } from "./services/project.js";
import { Reporter } from "./services/reporter.js";
import { Score } from "./services/score.js";
import { SupplyChain } from "./services/supply-chain.js";
import type { ScoreRequestMetadata } from "./calculate-score.js";
import { resolveGithubActionsScoreMetadata } from "./utils/resolve-github-actions-score-metadata.js";
import { resolveScanConcurrency } from "./utils/resolve-scan-concurrency.js";
import { resolveProjectAnalysisTimeout } from "./utils/resolve-project-analysis-timeout.js";
import { toNormalizedRelativePath } from "./utils/to-normalized-relative-path.js";

export type { InspectHooks, InspectInput, InspectOutput } from "./types/run-inspect.js";
import type { InspectHooks, InspectInput, InspectOutput } from "./types/run-inspect.js";

/**
 * The settled result of the background supply-chain fiber: its collected
 * diagnostics, plus whether the fork-relative overlap timeout fired (in which
 * case `diagnostics` is empty — the fail-open outcome).
 */
interface SupplyChainForkResult {
  readonly diagnostics: ReadonlyArray<Diagnostic>;
  readonly timedOut: boolean;
}

const NO_HOOKS: Required<Pick<InspectHooks<never>, "beforeLint" | "afterLint">> = {
  beforeLint: () => Effect.void,
  afterLint: () => Effect.void,
};

const fileReader =
  (filesService: Files["Service"], rootDirectory: string) =>
  (filePath: string): string[] | null => {
    const lines = Effect.runSync(filesService.readLines({ filePath, rootDirectory }));
    return lines === null ? null : [...lines];
  };

const LINT_FAIL_TEXT = "Scanning failed (lint, non-fatal).";
const LINT_NATIVE_BINDING_FAIL_TEXT = (nodeVersion: string): string =>
  `Scanning failed — oxlint native binding not found (Node ${nodeVersion}).`;
const MAINTAINABILITY_FAIL_TEXT = "Scanning failed (maintainability analysis, non-fatal).";

const formatLintFailText = (
  reasonTag: ReactDoctorErrorReason["_tag"] | null,
  nodeVersion: string,
): string => {
  if (reasonTag === "OxlintUnavailable" || reasonTag === "OxlintSpawnFailed") {
    return LINT_NATIVE_BINDING_FAIL_TEXT(nodeVersion);
  }
  return LINT_FAIL_TEXT;
};

/**
 * The full inspect orchestration as a single composable Effect.
 *
 * Phases:
 *
 *   1. Config.resolve(directory) → Project.discover → Git metadata.
 *      The GitHub viewer-permission lookup is forked onto a background
 *      fiber here and joined late (it feeds score metadata, not
 *      diagnostics).
 *   2. beforeLint hook (e.g. CLI records project telemetry)
 *   3. environment checks (reduced-motion + pnpm hardening +
 *      expo/react-native). Reduced-motion analysis runs in a worker;
 *      its fiber and the cooperative content-regex security scan are
 *      joined before the concat, so their CPU overlaps lint rather
 *      than blocking the event loop before it.
 *   4. The supply-chain check (Socket.dev) is forked onto a background
 *      fiber so its ~100% network-bound time overlaps the ~100%
 *      CPU/subprocess-bound lint pass below, collapsing two serial
 *      phases into roughly `max(supplyChain, lint)`. It is capped by
 *      `SupplyChainOverlapTimeoutMs` (measured from fork) so a hung
 *      socket can't drag out its join; on timeout it fails open to no
 *      diagnostics — the same outcome class as a Socket outage.
 *   5. Linter.run completes, then the maintainability pass analyzes the full
 *      React source corpus. Diff scans retain only duplicate families touching
 *      the changed paths while still comparing against unchanged counterparts.
 *      The afterLint hook fires between lint and maintainability.
 *   6. Join the supply-chain fiber, then assemble the diagnostics in a
 *      FIXED order (env, security-scan, supply-chain, lint, maintainability) so the output is
 *      byte-identical regardless of which fiber settled first. The
 *      viewer-permission fiber is joined later, during score-metadata
 *      assembly (it feeds score metadata, not diagnostics). The per-element
 *      `Reporter.emit` side-channel now interleaves supply-chain with lint
 *      emits, so capture-order assertions must target the deterministic
 *      concat below, not emit order (production `Reporter.layerNoop` makes
 *      emit a no-op).
 *   7. Reporter.finalize
 *   8. Score.compute against the surface-filtered diagnostic set
 *
 * The orchestrator owns spinner lifecycle via `Progress`; callers
 * choose `Progress.layerOra(...)` for CLI feedback or
 * `Progress.layerNoop` for silent / programmatic runs.
 */
export const runInspect = <HooksR = never>(
  input: InspectInput,
  hooks: InspectHooks<HooksR> = {},
): Effect.Effect<
  InspectOutput,
  ReactDoctorError,
  | Project
  | Config
  | Maintainability
  | Files
  | Git
  | Linter
  | LintPartialFailures
  | Progress
  | Reporter
  | Score
  | SupplyChain
  | HooksR
> =>
  Effect.gen(function* () {
    const projectService = yield* Project;
    const configService = yield* Config;
    const filesService = yield* Files;
    const linterService = yield* Linter;
    const reporterService = yield* Reporter;
    const scoreService = yield* Score;
    const maintainabilityService = yield* Maintainability;
    const supplyChainService = yield* SupplyChain;
    const gitService = yield* Git;
    const progressService = yield* Progress;
    const partialFailuresRef = yield* LintPartialFailures;

    // Start the React Compiler detection before config resolution so the
    // worker's TypeScript load overlaps as much of the scan preamble as
    // possible; a `rootDir` redirect simply warms the redirected directory too.
    yield* projectService.warm(input.directory);
    const resolvedConfig: ResolvedConfig = yield* configService.resolve(input.directory);
    const scanDirectory = resolvedConfig.resolvedDirectory;
    if (scanDirectory !== input.directory) yield* projectService.warm(scanDirectory);
    const ignoredFilePatterns = Array.isArray(resolvedConfig.config?.ignore?.files)
      ? resolvedConfig.config.ignore.files.filter(
          (pattern): pattern is string => typeof pattern === "string",
        )
      : [];
    const excludedProjectDirectories = (input.excludedProjectDirectories ?? [])
      .map((excludedDirectory) => path.resolve(excludedDirectory))
      .filter((excludedDirectory) => isPathInsideDirectory(excludedDirectory, scanDirectory));
    const excludedProjectRelativePaths = excludedProjectDirectories.map((excludedDirectory) =>
      path.relative(scanDirectory, excludedDirectory).replaceAll("\\", "/"),
    );
    const isExcludedProjectDiagnostic = (diagnostic: Diagnostic): boolean => {
      const relativeFilePath = toNormalizedRelativePath(diagnostic.filePath, scanDirectory);
      return excludedProjectRelativePaths.some(
        (excludedRelativePath) =>
          relativeFilePath === excludedRelativePath ||
          relativeFilePath.startsWith(`${excludedRelativePath}/`),
      );
    };
    // One sized listing serves discovery's source count, the include-path
    // filters, and the lint batch planner; a full scan lists here so neither
    // `discoverProject` nor the linter walks the tree again. Only an explicit
    // include-path scan (diff / staged / positional files) that needs neither
    // the summary's file set nor an exclusion filter skips the listing.
    const shouldListSourceFiles =
      input.precomputedSourceFiles === undefined &&
      (input.includePaths.length === 0 ||
        input.suppressScanSummary === true ||
        excludedProjectDirectories.length > 0);
    const sizedSourceFiles: ReadonlyArray<SourceFileEntry> | null =
      input.precomputedSourceFiles ??
      (shouldListSourceFiles
        ? yield* filesService.listSourceFilesWithSizeCooperative({
            rootDirectory: scanDirectory,
            signal: input.signal,
          })
        : null);
    const precomputedSourceFilePaths =
      sizedSourceFiles?.map((sourceFile) => sourceFile.path) ?? null;
    const includedPrecomputedSourceFilePaths =
      precomputedSourceFilePaths !== null && excludedProjectDirectories.length > 0
        ? filterPathsOutsideDirectories({
            rootDirectory: scanDirectory,
            relativePaths: precomputedSourceFilePaths,
            excludedDirectories: excludedProjectDirectories,
          })
        : precomputedSourceFilePaths;
    const sourceFileCount =
      excludedProjectDirectories.length > 0
        ? includedPrecomputedSourceFilePaths?.length
        : (input.precomputedSourceFiles?.length ??
          input.precomputedSourceFileCount ??
          includedPrecomputedSourceFilePaths?.length);
    const project = yield* projectService.discover({
      directory: scanDirectory,
      sourceFileCount,
    });
    if (!isAnalyzableProject(project)) {
      return yield* new ReactDoctorError({
        reason: new NoReactDependency({ directory: scanDirectory }),
      });
    }
    // The git metadata only feeds the score request + telemetry at the very
    // end, so its four subprocesses run in the background and are joined
    // after lint instead of gating the first oxlint spawn.
    const resolveGitMetadata: Effect.Effect<GitRepositoryMetadata> = Effect.gen(function* () {
      const [repo, sha, defaultBranch] = yield* Effect.all(
        [
          gitService
            .githubRepo(scanDirectory)
            .pipe(Effect.orElseSucceed(() => null as string | null)),
          gitService.headSha(scanDirectory).pipe(Effect.orElseSucceed(() => null as string | null)),
          gitService
            .defaultBranch(scanDirectory)
            .pipe(Effect.orElseSucceed(() => null as string | null)),
        ],
        { concurrency: 3 },
      );
      const githubViewerPermission =
        input.resolveLocalGithubViewerPermission === true && !input.isCi && repo !== null
          ? yield* gitService
              .githubViewerPermission({ directory: scanDirectory, repo })
              .pipe(Effect.orElseSucceed(() => null as string | null))
          : null;
      return { repo, sha, defaultBranch, githubViewerPermission };
    });
    const invocationCaches = yield* InvocationCaches;
    const gitRepositoryRoot =
      invocationCaches === null ? null : findGitRepositoryRoot(scanDirectory);
    const gitMetadataFiber = yield* Effect.forkChild(
      invocationCaches === null || gitRepositoryRoot === null
        ? resolveGitMetadata
        : invocationCaches.gitRepositoryMetadata.getOrResolve(
            gitRepositoryRoot,
            resolveGitMetadata,
          ),
    );
    const githubActionsScoreMetadata = input.isCi ? resolveGithubActionsScoreMetadata() : {};

    const explicitLintIncludePaths = computeExplicitLintIncludePaths([...input.includePaths]);
    let lintIncludePaths =
      explicitLintIncludePaths ??
      resolveLintIncludePaths(
        scanDirectory,
        resolvedConfig.config,
        includedPrecomputedSourceFilePaths ?? undefined,
      );
    if (excludedProjectDirectories.length > 0) {
      const candidatePaths =
        lintIncludePaths ??
        includedPrecomputedSourceFilePaths ??
        (yield* filesService.listSourceFiles(scanDirectory));
      lintIncludePaths = filterPathsOutsideDirectories({
        rootDirectory: scanDirectory,
        relativePaths: candidatePaths,
        excludedDirectories: excludedProjectDirectories,
      });
    }
    const includedPrecomputedSourceFilePathSet =
      sizedSourceFiles === null || input.includePaths.length > 0
        ? null
        : new Set(lintIncludePaths ?? includedPrecomputedSourceFilePaths ?? []);
    const precomputedLintSourceFiles =
      includedPrecomputedSourceFilePathSet === null || sizedSourceFiles === null
        ? undefined
        : sizedSourceFiles.filter((sourceFile) =>
            includedPrecomputedSourceFilePathSet.has(sourceFile.path),
          );

    // Absolute paths of the exact file set the linter scans, captured ONLY
    // for the multi-project summary (the sole consumer), which signals via
    // `suppressScanSummary`. Gating avoids a redundant full-tree walk on
    // every single-project / `diagnose()` run — for a full scan the linter
    // already enumerates the same files, so we'd otherwise list twice.
    const fallbackScannedFilePaths = input.suppressScanSummary
      ? (
          lintIncludePaths ??
          includedPrecomputedSourceFilePaths ??
          (yield* filesService.listSourceFiles(scanDirectory))
        ).map((relativePath) => path.resolve(scanDirectory, relativePath))
      : [];

    const beforeLint = hooks.beforeLint ?? NO_HOOKS.beforeLint;
    const afterLint = hooks.afterLint ?? NO_HOOKS.afterLint;
    yield* beforeLint(project);

    const isDiffMode = input.includePaths.length > 0;

    const showWarnings = input.warnings ?? resolvedConfig.config?.warnings ?? DEFAULT_SHOW_WARNINGS;

    const transform = buildDiagnosticPipeline({
      rootDirectory: scanDirectory,
      userConfig: resolvedConfig.config,
      readFileLinesSync: fileReader(filesService, scanDirectory),
      respectInlineDisables: input.respectInlineDisables,
      showWarnings,
    });

    const filterPerElementPipeline = <ToEnv>(rawStream: Stream.Stream<Diagnostic, never, ToEnv>) =>
      rawStream.pipe(
        Stream.filterMap(
          Filter.fromPredicateOption((diagnostic: Diagnostic) => {
            const filteredDiagnostic = transform.apply(diagnostic);
            return filteredDiagnostic === null ? Option.none() : Option.some(filteredDiagnostic);
          }),
        ),
      );

    const applyPerElementPipeline = <ToEnv>(rawStream: Stream.Stream<Diagnostic, never, ToEnv>) =>
      filterPerElementPipeline(rawStream).pipe(
        Stream.tap((diagnostic) => reporterService.emit(diagnostic)),
      );

    // ── Phase: environment checks ──────────────────────────────────
    // The project-shape checks below are sub-millisecond; the security scan
    // (whole-tree content pass) is heavy and forks separately just below.
    const severityControls = buildRuleSeverityControls(resolvedConfig.config);
    const pnpmHardeningSeverity = resolveRuleSeverityOverride(
      { ruleKey: "react-doctor/require-pnpm-hardening" },
      severityControls,
    );
    const environmentDiagnostics: ReadonlyArray<Diagnostic> = isDiffMode
      ? []
      : [
          ...(pnpmHardeningSeverity === "warn" || pnpmHardeningSeverity === "error"
            ? checkPnpmHardening(scanDirectory)
            : []),
          ...checkReactServerComponentsAdvisory(
            scanDirectory,
            project,
            invocationCaches?.workspaceProbes ?? null,
          ),
          ...checkExpoProject(scanDirectory, project),
          ...checkReactNativeProject(scanDirectory, project),
        ];
    const environmentFiber = yield* Effect.forkChild(
      Effect.gen(function* () {
        const reducedMotionDiagnostics = isDiffMode
          ? []
          : yield* Effect.promise((signal) =>
              runReducedMotionCheck({ rootDirectory: scanDirectory, signal }),
            );
        return yield* Stream.runCollect(
          applyPerElementPipeline(
            Stream.fromIterable([...reducedMotionDiagnostics, ...environmentDiagnostics]),
          ),
        );
      }),
    );

    // ── Phase: security scan (content-regex over the whole tree) ───
    // Registry rules carrying a `scan` run here, not via oxlint — over shipped
    // artifacts / dotenv / SQL that lint never parses. It's the heaviest CPU
    // phase on real repos (~O(rules × files × content)) and previously ran
    // SYNCHRONOUSLY before lint, blocking the event loop the whole time. Fork it
    // here (before lint) and join it just before the concat so its main-thread
    // CPU overlaps the subprocess-bound lint pass; `checkSecurityScanCooperative`
    // hands the event loop back on a per-slice time budget so it can't starve
    // lint's subprocess spawning/draining or sibling projects. Skipped in
    // diff/staged mode like the env checks. The final stable sort makes the
    // concat order irrelevant, so output stays byte-identical to the serial path.
    const securityScanFailedRef = yield* Ref.make(false);
    let didSecurityScanReachDeadline = false;
    const securityScanFiber = yield* Effect.forkChild(
      Stream.runCollect(
        applyPerElementPipeline(
          isDiffMode
            ? (Stream.empty as Stream.Stream<Diagnostic, never>)
            : Stream.unwrap(
                // Fail-open like every other analyzer: a non-ignorable fs
                // error escaping the cooperative walk (fd exhaustion under
                // concurrent oxlint workers, EIO) must skip the pass, not
                // defect through the unconditional `Fiber.join` and sink an
                // otherwise-successful scan. The skip is recorded on
                // `securityScanFailed` so telemetry can tell a failed pass
                // from a clean one — mirroring `supplyChainOverlapTimedOut`.
                Effect.tryPromise((signal) =>
                  checkSecurityScanCooperative(scanDirectory, {
                    project,
                    severityControls,
                    ignoredTags: input.ignoredTags,
                    includedTags: input.includedTags,
                    includeTagDefaults: input.includeTagDefaults,
                    excludedDirectories: new Set(excludedProjectDirectories),
                    deadlineEpochMs: input.deadlineEpochMs,
                    signal,
                    onDeadlineExceeded: () => {
                      didSecurityScanReachDeadline = true;
                    },
                  }),
                ).pipe(
                  Effect.map((diagnostics) => Stream.fromIterable(diagnostics)),
                  Effect.catch(() =>
                    Ref.set(securityScanFailedRef, true).pipe(
                      Effect.as(Stream.empty as Stream.Stream<Diagnostic, never>),
                    ),
                  ),
                ),
              ),
        ),
      ).pipe(Effect.withSpan("SecurityScan.run")),
    );

    // ── Phase: supply-chain score check (Socket.dev, opt-in) ───────
    // Whole-project (package.json) property, so a plain diff/staged scan
    // skips it like the environment checks above — but a diff that edits
    // the scanned project's `package.json` (e.g. a PR adding/bumping a
    // dependency) still runs it via `supplyChainManifestChanged`, so the
    // change is scored where it matters. Enablement is decided by the
    // provided layer (`SupplyChain.layerOf([])` when disabled). The stream
    // is fail-open — per-package timeouts / network failures are recovered
    // to "skip" inside the check — so a Socket API outage never sinks the scan.
    //
    // The check is ~100% network-bound and the lint pass below is ~100%
    // CPU/subprocess-bound, so we fork it onto a child fiber here and join it
    // just before the diagnostic concat — its wall-clock overlaps lint instead
    // of running serially before it. `forkChild` is structured: any
    // error/interrupt in the orchestrator tears this fiber down with it, so it
    // never leaks. The collect can't fail (the stream has no error channel), so
    // the only failure is the `Effect.timeout` deadline, which we fold into a
    // fail-open `[]` + a `timedOut` marker — the same outcome class as a Socket
    // outage. The deadline is measured FROM FORK (before lint), so it bounds a
    // hung undici socket without depending on how long lint takes. (On the rare
    // timeout, a stateful reporter may hold supply-chain emits from before the
    // deadline that the returned `[]` omits; production `Reporter.layerNoop`
    // makes emit a no-op, and the returned diagnostics/score only read the
    // joined value.)
    // When skipped, the fork takes the empty branch so the join below stays
    // unconditional (mirroring the viewer-permission fiber above).
    const capToDeadline = (phaseTimeoutMs: number): number =>
      input.deadlineEpochMs === undefined
        ? phaseTimeoutMs
        : Math.min(phaseTimeoutMs, remainingDeadlineBudgetMs(input.deadlineEpochMs));
    const capOptionalToDeadline = (phaseTimeoutMs: number | null): number | null => {
      if (input.deadlineEpochMs === undefined) return phaseTimeoutMs;
      const remainingBudgetMs = remainingDeadlineBudgetMs(input.deadlineEpochMs);
      return phaseTimeoutMs === null
        ? remainingBudgetMs
        : Math.min(phaseTimeoutMs, remainingBudgetMs);
    };
    const shouldRunSupplyChain = !isDiffMode || (input.supplyChainManifestChanged ?? false);
    const supplyChainOverlapTimeout = capToDeadline(yield* SupplyChainOverlapTimeoutMs);
    const supplyChainFiber = yield* Effect.forkChild(
      shouldRunSupplyChain
        ? Stream.runCollect(
            applyPerElementPipeline(
              supplyChainService.run({
                rootDirectory: scanDirectory,
                userConfig: resolvedConfig.config,
                timeoutMs: supplyChainOverlapTimeout,
              }),
            ),
          ).pipe(
            Effect.map(
              (diagnostics): SupplyChainForkResult => ({
                diagnostics,
                timedOut: false,
              }),
            ),
            Effect.timeout(supplyChainOverlapTimeout),
            Effect.orElseSucceed(
              (): SupplyChainForkResult => ({ diagnostics: [], timedOut: true }),
            ),
          )
        : Effect.succeed<SupplyChainForkResult>({
            diagnostics: [],
            timedOut: false,
          }),
    );

    const lintFailure = yield* Ref.make<{
      didFail: boolean;
      reason: string | null;
      reasonTag: ReactDoctorErrorReason["_tag"] | null;
      reasonKind: OxlintUnavailable["kind"] | null;
    }>({ didFail: false, reason: null, reasonTag: null, reasonKind: null });
    const maintainabilityFailure = yield* Ref.make<{
      didFail: boolean;
      reason: string | null;
    }>({
      didFail: false,
      reason: null,
    });

    // The actual worker count: clamp the Reference through the same
    // spawn-boundary clamp the Linter applies, so the spinner suffix and the
    // `scanConcurrency` we surface for telemetry both reflect the real fan-out
    // (a programmatic `inspect({ concurrency })` override reaches the Reference
    // unclamped). Defaults to the memory-and-core-budgeted auto count.
    const scanConcurrency = resolveScanConcurrency(yield* OxlintConcurrency);
    const lintPhaseTimeoutMs = yield* LintPhaseTimeoutMs;
    const maintainabilityPhaseTimeoutMs = yield* DeadCodePhaseTimeoutMs;
    const workerCountSuffix =
      scanConcurrency > 1 ? ` ${highlighter.dim(`[~${scanConcurrency} workers]`)}` : "";
    const projectCapabilities = getCapabilities(project);
    const projectRuleSelections = resolveProjectRuleSelections(severityControls).filter(
      (selection) => {
        const rule = REACT_DOCTOR_RULE_REGISTRY[selection.ruleId];
        return (
          rule !== undefined &&
          shouldEnableRule(
            rule.requires,
            rule.tags,
            projectCapabilities,
            input.ignoredTags,
            rule.disabledWhen,
            input.includedTags,
          ) &&
          (selection.ruleId === MAINTAINABILITY_DUPLICATE_JSX_RULE
            ? input.runDeadCode
            : !isDiffMode) &&
          (showWarnings || projectRuleSelectionsMaySurfaceWhenWarningsAreHidden([selection]))
        );
      },
    );
    const enabledProjectRuleIds = new Set(
      projectRuleSelections.map((selection) => selection.ruleId),
    );
    const shouldRunMaintainability = enabledProjectRuleIds.size > 0;
    const buildCollectMaintainability = () => {
      let incompleteReason: string | null = null;
      const collectMaintainability = Stream.runCollect(
        applyPerElementPipeline(
          maintainabilityService
            .run({
              rootDirectory: scanDirectory,
              enabledProjectRuleIds,
              focusPaths:
                input.maintainabilityFocusPaths ?? (isDiffMode ? input.includePaths : undefined),
              changedLineRanges: input.changedLineRanges,
              excludedProjectDirectories: input.excludedProjectDirectories,
              ignorePatterns: ignoredFilePatterns,
              workerTimeoutMs: resolveProjectAnalysisTimeout(project.sourceFileCount),
              signal: input.signal,
              // Only the orchestrator's own raw listing is shareable; supplied
              // entries are a per-project assignment the duplicate-JSX pass
              // must not inherit (a family split across nested projects
              // would lose occurrences).
              sourceFiles:
                input.precomputedSourceFiles === undefined && sizedSourceFiles !== null
                  ? sizedSourceFiles
                  : undefined,
              onIncomplete: (reasons) => {
                incompleteReason = describeMaintainabilityIncompleteness(reasons);
              },
            })
            .pipe(
              Stream.filter(
                (diagnostic) =>
                  (input.retainExcludedProjectDeadCodeDiagnostics === true &&
                    diagnostic.rule === MAINTAINABILITY_DUPLICATE_JSX_RULE) ||
                  !isExcludedProjectDiagnostic(diagnostic),
              ),
              Stream.catchTag("ReactDoctorError", (error: ReactDoctorError) =>
                Stream.unwrap(
                  Effect.gen(function* () {
                    yield* Ref.set(maintainabilityFailure, {
                      didFail: true,
                      reason: error.message,
                    });
                    return Stream.empty as Stream.Stream<Diagnostic, never>;
                  }),
                ),
              ),
            ),
        ),
      );
      const collectAndRecordIncomplete = collectMaintainability.pipe(
        Effect.tap(() =>
          incompleteReason === null
            ? Effect.void
            : Ref.set(maintainabilityFailure, { didFail: true, reason: incompleteReason }),
        ),
      );
      const phaseTimeoutMs = capOptionalToDeadline(maintainabilityPhaseTimeoutMs);
      if (phaseTimeoutMs === null) return collectAndRecordIncomplete;
      return collectAndRecordIncomplete.pipe(
        Effect.timeoutOption(phaseTimeoutMs),
        Effect.flatMap(
          Option.match({
            onNone: () =>
              Ref.set(maintainabilityFailure, {
                didFail: true,
                reason: `Maintainability analysis exceeded ${Math.round(
                  phaseTimeoutMs / MILLISECONDS_PER_SECOND,
                )}s and was skipped.`,
              }).pipe(Effect.as<Diagnostic[]>([])),
            onSome: Effect.succeed,
          }),
        ),
      );
    };
    // The maintainability (duplicate-JSX) pass is parent-thread CPU work, so it
    // overlaps the lint wave, whose worker processes leave the parent thread
    // mostly idle. Its result is discarded when lint fails.
    const maintainabilityFiber = yield* Effect.forkChild(
      shouldRunMaintainability
        ? Effect.suspend(buildCollectMaintainability)
        : Effect.succeed<ReadonlyArray<Diagnostic>>([]),
    );
    const scanProgress = yield* progressService.start("Scanning...");
    const scanStartTime = Date.now();
    let lastReportedTotalFileCount = 0;
    // `null` until the cache path reports — stays `null` when the cache is off
    // or bypassed so the wide event can tell "no cache" from "0% hit".
    let lintCacheHitFileCount: number | null = null;
    let lintCacheTotalFileCount: number | null = null;
    let lintSidecarReplayedFileCount: number | null = null;
    let lintSidecarTotalFileCount: number | null = null;
    const lintFileCoverageState: { value: LintFileCoverage | null } = { value: null };

    const baseLintStream = linterService
      .run({
        rootDirectory: scanDirectory,
        project,
        includePaths: lintIncludePaths ?? undefined,
        precomputedSourceFiles: precomputedLintSourceFiles,
        jsxRuntimeConfigRoot: input.jsxRuntimeConfigRoot,
        reactStateProviderScope: input.reactStateProviderScope,
        onReactStateProviderSnapshot: hooks.onReactStateProviderSnapshot,
        nodeBinaryPath: input.nodeBinaryPath,
        customRulesOnly: input.customRulesOnly,
        respectInlineDisables: input.respectInlineDisables,
        adoptExistingLintConfig: input.adoptExistingLintConfig,
        ignoredTags: input.ignoredTags,
        includedTags: input.includedTags,
        includeTagDefaults: input.includeTagDefaults,
        userConfig: resolvedConfig.config ?? undefined,
        configSourceDirectory: resolvedConfig.configSourceDirectory ?? undefined,
        onFileProgress: (scannedFileCount, totalFileCount) => {
          lastReportedTotalFileCount = totalFileCount;
          Effect.runSync(
            scanProgress.update(
              `Scanning files (${scannedFileCount}/${totalFileCount})${workerCountSuffix}...`,
            ),
          );
        },
        onFileCoverage: (coverage) => {
          lintFileCoverageState.value = coverage;
        },
        onJsxRuntimeConfigSnapshot: hooks.onJsxRuntimeConfigSnapshot,
        onCacheStats: (cacheHitFileCount, totalConsideredFileCount) => {
          lintCacheHitFileCount = cacheHitFileCount;
          lintCacheTotalFileCount = totalConsideredFileCount;
        },
        onSidecarStats: (sidecarReplayedFileCount, sidecarConsideredFileCount) => {
          lintSidecarReplayedFileCount = sidecarReplayedFileCount;
          lintSidecarTotalFileCount = sidecarConsideredFileCount;
        },
        deadlineEpochMs: input.deadlineEpochMs,
      })
      .pipe(
        Stream.catchTag("ReactDoctorError", (error: ReactDoctorError) =>
          Stream.unwrap(
            Effect.gen(function* () {
              yield* Ref.set(lintFailure, {
                didFail: true,
                reason: error.message,
                reasonTag: error.reason._tag,
                reasonKind: error.reason._tag === "OxlintUnavailable" ? error.reason.kind : null,
              });
              return Stream.empty as Stream.Stream<Diagnostic, never>;
            }),
          ),
        ),
      );
    const rawLintStream = baseLintStream;

    // Lint phase cap (Effect-side, runtime-independent of the per-batch
    // spawn timeout and the bounded split cascade): on timeout, fold into
    // the existing lint-failure contract (score becomes null) with an
    // `OxlintBatchExceeded`-tagged reason so renderers dispatch on it, and
    // yield an empty chunk so the rest of the scan still completes.
    const collectLintDiagnostics = Stream.runCollect(filterPerElementPipeline(rawLintStream));
    const filteredLintDiagnostics = yield* lintPhaseTimeoutMs === null
      ? collectLintDiagnostics
      : collectLintDiagnostics.pipe(
          Effect.timeoutOption(lintPhaseTimeoutMs),
          Effect.flatMap(
            Option.match({
              onNone: () =>
                Ref.set(lintFailure, {
                  didFail: true,
                  reason: `Lint analysis exceeded ${
                    lintPhaseTimeoutMs / MILLISECONDS_PER_SECOND
                  }s and was skipped.`,
                  reasonTag: "OxlintBatchExceeded",
                  reasonKind: null,
                }).pipe(Effect.as<Diagnostic[]>([])),
              onSome: Effect.succeed,
            }),
          ),
        );
    const lintCollected = dedupeRelatedDiagnostics(filteredLintDiagnostics);
    yield* Effect.forEach(
      lintCollected,
      (diagnostic) => reporterService.emit(stripPropResetGroupContext(diagnostic)),
      { discard: true },
    );
    const lintFailureState = yield* Ref.get(lintFailure);
    yield* afterLint(lintFailureState.didFail);

    if (lintFailureState.didFail) {
      yield* scanProgress.fail(formatLintFailText(lintFailureState.reasonTag, process.version));
    }

    // ora throttles renders to its frame interval, so the final `(N, N)`
    // progress frame the linter emits on its last batch is overwritten by the
    // next phase's text before it ever paints — the live counter looks frozen
    // short of N even though every file was scanned (issue #815). Resolve the
    // full total now and carry it into the maintainability label so
    // "scanned N files" stays visible for the whole scan.
    const lintFileCoverage = lintFileCoverageState.value;
    const candidateFiles =
      lintFileCoverage === null
        ? []
        : [
            ...new Set(
              lintFileCoverage.candidateFiles.map((filePath) =>
                toNormalizedRelativePath(filePath, scanDirectory),
              ),
            ),
          ];
    const analyzedFiles =
      lintFileCoverage === null
        ? []
        : [
            ...new Set(
              lintFileCoverage.analyzedFiles.map((filePath) =>
                toNormalizedRelativePath(filePath, scanDirectory),
              ),
            ),
          ].sort();
    const totalFileCount =
      lintFileCoverage === null
        ? lastReportedTotalFileCount || (lintIncludePaths?.length ?? project.sourceFileCount)
        : candidateFiles.length;
    const scannedFilePaths = input.suppressScanSummary
      ? lintFileCoverage === null
        ? fallbackScannedFilePaths
        : candidateFiles.map((filePath) => path.resolve(scanDirectory, filePath))
      : [];
    const scannedFilesLabel = `${totalFileCount} ${totalFileCount === 1 ? "file" : "files"}`;

    let maintainabilityCollected: ReadonlyArray<Diagnostic> = [];
    if (lintFailureState.didFail) {
      yield* Fiber.interrupt(maintainabilityFiber);
    } else if (shouldRunMaintainability) {
      const isMaintainabilityPending = maintainabilityFiber.pollUnsafe() === undefined;
      const isDeadlineSpent =
        input.deadlineEpochMs !== undefined &&
        remainingDeadlineBudgetMs(input.deadlineEpochMs) === 0;
      if (isDeadlineSpent) {
        yield* Fiber.interrupt(maintainabilityFiber);
        yield* Ref.set(maintainabilityFailure, {
          didFail: true,
          reason: "Maintainability analysis skipped — max scan duration reached.",
        });
      } else {
        if (isMaintainabilityPending) {
          yield* scanProgress.update(`Scanned ${scannedFilesLabel}, analyzing maintainability...`);
        }
        maintainabilityCollected = yield* Fiber.join(maintainabilityFiber);
      }
    }
    const maintainabilityFailureState = lintFailureState.didFail
      ? { didFail: false, reason: null }
      : yield* Ref.get(maintainabilityFailure);

    const scanElapsedMilliseconds = Date.now() - scanStartTime;
    const scanElapsedSeconds = (scanElapsedMilliseconds / MILLISECONDS_PER_SECOND).toFixed(1);

    if (!lintFailureState.didFail) {
      if (maintainabilityFailureState.didFail) {
        yield* scanProgress.fail(MAINTAINABILITY_FAIL_TEXT);
      } else if (input.suppressScanSummary) {
        yield* scanProgress.stop();
      } else {
        yield* scanProgress.succeed(
          `Scanned ${scannedFilesLabel} in ${scanElapsedSeconds}s${workerCountSuffix}`,
        );
      }
    }

    // Join the background supply-chain fiber now that lint + maintainability have
    // run, so its network time overlapped the lint pass. This lands BEFORE
    // `reporterService.finalize` so every supply-chain `Reporter.emit` from the
    // forked stream has flushed before a stateful reporter (e.g. NDJSON) closes
    // its sink. Fail-open + the fork-relative timeout are already folded into
    // the fiber result, so the join never fails; `timedOut` records whether the
    // overlap budget fired (the rare hung-socket guard) for telemetry.
    const supplyChainResult = yield* Fiber.join(supplyChainFiber);
    const supplyChainCollected = supplyChainResult.diagnostics;
    // Join the forked security scan (it overlapped lint). Its diagnostics are
    // kept regardless of lint outcome, mirroring the other environment checks.
    const securityScanCollected = yield* Fiber.join(securityScanFiber);
    const envCollected = yield* Fiber.join(environmentFiber);

    yield* reporterService.finalize;

    // Stamp shared `fixGroupId`s once on the finalized list (post-collection,
    // pre-output), then sort into a total, content-stable order. The score
    // below runs on a surface-filtered COPY and ignores the field + is
    // set-based, so this stays score-neutral while the canonical order rides
    // into the wire report, the on-disk diagnostics dump, the agent handoff,
    // the Sentry wide event, and the scan-result cache — making all of them
    // reproducible run-to-run, independent of the (parallel, cost-reordered)
    // lint arrival order.
    const finalDiagnostics: ReadonlyArray<Diagnostic> = sortDiagnosticsStable(
      assignFixGroups(
        [
          ...envCollected,
          ...securityScanCollected,
          ...supplyChainCollected,
          ...lintCollected,
          ...maintainabilityCollected,
        ],
        scanDirectory,
      ),
    );

    const { repo, sha, defaultBranch, githubViewerPermission } =
      yield* Fiber.join(gitMetadataFiber);
    const scoreMetadata: ScoreRequestMetadata = {
      ...(repo !== null ? { repo } : {}),
      ...(sha !== null ? { sha } : {}),
      framework: project.framework,
      ...(project.reactVersion !== null ? { reactVersion: project.reactVersion } : {}),
      sourceFileCount: project.sourceFileCount,
      ...(defaultBranch !== null ? { defaultBranch } : {}),
      ...(input.doctorVersion !== undefined ? { doctorVersion: input.doctorVersion } : {}),
      ...(input.runId !== undefined ? { runId: input.runId } : {}),
      ...githubActionsScoreMetadata,
      ...(githubViewerPermission !== null ? { githubViewerPermission } : {}),
    };

    const scoreSurface: DiagnosticSurface = input.scoreSurface ?? "score";
    const scoreDiagnostics = filterDiagnosticsForSurface(
      [...finalDiagnostics],
      scoreSurface,
      resolvedConfig.config,
    );
    // Maintainability findings feed the scored set, so an incomplete pass
    // nulls the score rather than overstating project health. The deprecated
    // dead-code-shaped output fields below preserve compatibility for callers.
    const score =
      lintFailureState.didFail || maintainabilityFailureState.didFail
        ? null
        : yield* scoreService.compute({
            diagnostics: scoreDiagnostics,
            isCi: input.isCi,
            metadata: scoreMetadata,
          });
    const lintPartialFailures = yield* Ref.get(partialFailuresRef);
    const didSecurityScanFail = yield* Ref.get(securityScanFailedRef);
    const securityScanFailed = didSecurityScanFail || didSecurityScanReachDeadline;
    let securityScanFailureReason: string | null = null;
    if (didSecurityScanReachDeadline) {
      securityScanFailureReason =
        "Security scan reached the max scan duration; findings collected before the deadline were preserved.";
    } else if (didSecurityScanFail) {
      securityScanFailureReason = "Security scan failed and was skipped.";
    }

    return {
      project,
      userConfig: resolvedConfig.config,
      resolvedDirectory: scanDirectory,
      diagnostics: finalDiagnostics,
      score,
      scoreMetadata,
      didLintFail: lintFailureState.didFail,
      lintFailureReason: lintFailureState.reason,
      lintFailureReasonTag: lintFailureState.reasonTag,
      lintFailureReasonKind: lintFailureState.reasonKind,
      lintPartialFailures,
      didDeadCodeFail: maintainabilityFailureState.didFail,
      deadCodeFailureReason: maintainabilityFailureState.reason,
      deadCodeOverlapped: false,
      scannedFileCount: totalFileCount,
      scannedFilePaths,
      analyzedFiles,
      scanElapsedMilliseconds,
      scanConcurrency,
      supplyChainOverlapTimedOut: supplyChainResult.timedOut,
      securityScanFailed,
      securityScanFailureReason,
      lintCacheHitFileCount,
      lintCacheTotalFileCount,
      lintSidecarReplayedFileCount,
      lintSidecarTotalFileCount,
      deadCodeCacheHit: null,
      deadCodeSummaryCacheHits: null,
      deadCodeSummaryCacheMisses: null,
      suppressedRuleCounts: transform.summarizeSuppressions(),
    };
  }).pipe(
    Effect.withSpan("runInspect", {
      attributes: {
        "inspect.directory": scrubSensitivePaths(input.directory),
        "inspect.includePathCount": input.includePaths.length,
        "inspect.runDeadCode": input.runDeadCode,
        "inspect.isCi": input.isCi,
        "inspect.scoreSurface": input.scoreSurface ?? "score",
      },
    }),
    (scanProgram) =>
      Effect.flatMap(ScanDeadlineMs, (scanDeadlineMs) => {
        if (scanDeadlineMs === null) return scanProgram;
        return scanProgram.pipe(
          Effect.timeout(scanDeadlineMs),
          Effect.catchTag(
            "TimeoutError",
            () =>
              new ReactDoctorError({
                reason: new ScanDeadlineExceeded({
                  detail: `${scanDeadlineMs / MILLISECONDS_PER_SECOND}s elapsed`,
                }),
              }),
          ),
        );
      }),
  );
