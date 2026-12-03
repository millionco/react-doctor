import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import { matchesClosedR3fPointerSceneCall } from "oxlint-plugin-react-doctor/core";
import {
  computeDiagnosticDelta,
  classifyFileContext,
  filterPathsOutsideDirectories,
  buildRuleSeverityControls,
  filterSourceFiles,
  isPathInsideDirectory,
  isReactDoctorCrossFileRuleEnabled,
  listSourceFilesCooperative,
  MAINTAINABILITY_SOURCE_FILE_PATTERN,
  remainingDeadlineBudgetMs,
  type Diagnostic,
  type InspectResult,
  PerFileLintCacheEnabled,
  type ProjectInfo,
  type ReactDoctorConfig,
  restoreLegacyThrow,
  runInspect as runInspectEffect,
  SidecarLintCacheEnabled,
} from "@react-doctor/core";
import type { ResolvedInspectOptions } from "../../inspect-options.js";
import type { OxlintInvocationRuntime } from "../../inspect-runtime.js";
import { buildRuntimeLayers } from "./build-runtime-layers.js";
import { BASELINE_FILES_TEMP_DIR_PREFIX } from "./constants.js";
import { runGitAsync } from "./git-hook-shared.js";
import { countDeadlineSkippedFiles } from "./count-deadline-skipped-files.js";
import { countDroppedLintFiles } from "./count-dropped-lint-files.js";
import { copyUnchangedBaselineSources } from "./copy-unchanged-baseline-sources.js";
import { readBaselineLineMap } from "./read-baseline-line-map.js";
import { withDiagnosticFingerprints } from "./with-diagnostic-fingerprints.js";
import { materializeBaselineFiles } from "./materialize-baseline-files.js";
import { mayUseR3fPointerProof } from "./may-use-r3f-pointer-proof.js";
import { makeNoopConsole } from "./noop-console.js";
import { hasUnfingerprintableStencilLintInput } from "./has-unfingerprintable-stencil-lint-input.js";
import { createStencilPropertyClassifier } from "./classify-stencil-property-diagnostic.js";
import { resolveSafeSourcePath } from "./read-diagnostic-evidence.js";
import { selectBaselineStencilJsxFiles } from "./select-baseline-stencil-jsx-files.js";
import { hasUnlintedSurvivingBaseFile } from "./has-unlinted-surviving-base-file.js";
import { toForwardSlashes } from "./path-format.js";
import { getRunId } from "./run-id.js";
import { VERSION } from "./version.js";

export interface BaselineComparison {
  readonly hasUnfingerprintableLintInput: boolean;
  readonly displayDiagnostics: ReadonlyArray<Diagnostic>;
  readonly baselineDelta: NonNullable<InspectResult["baselineDelta"]>;
  readonly hasProviderSensitiveBaseLint: boolean;
  readonly unattributedStencilFiles?: ReadonlyArray<string>;
  readonly unattributedR3fPointerWarnings?: ReadonlyArray<Diagnostic>;
}

export interface RunBaselineComparisonInput {
  readonly directory: string;
  readonly options: ResolvedInspectOptions;
  readonly userConfig: ReactDoctorConfig | null;
  readonly configSourceDirectory: string | null;
  readonly headProjectInfo: ProjectInfo;
  readonly headDiagnostics: ReadonlyArray<Diagnostic>;
  readonly resolvedNodeBinaryPath: string | null;
  readonly baselineRef: string;
  readonly hasExternalJsxRuntimeConfig?: boolean;
  readonly baseFiles?: ReadonlyArray<string>;
  readonly headFiles?: ReadonlyArray<string>;
  readonly headAnalyzedFiles: ReadonlyArray<string>;
  readonly deadlineEpochMs: number | null;
  readonly oxlintRuntime: OxlintInvocationRuntime;
}

const silentConsole = makeNoopConsole();

export const countIncompleteLintFiles = (lintPartialFailures: ReadonlyArray<string>): number =>
  countDroppedLintFiles(lintPartialFailures) + countDeadlineSkippedFiles(lintPartialFailures);

const isClosedR3fPointerWarning = (directory: string, diagnostic: Diagnostic): boolean => {
  if (
    diagnostic.plugin !== "react-doctor" ||
    diagnostic.rule !== "r3f-no-state-in-pointer-move" ||
    diagnostic.offset === undefined ||
    diagnostic.length === undefined
  )
    return false;
  const filename = resolveSafeSourcePath(directory, diagnostic.filePath);
  if (!filename) return false;
  try {
    return matchesClosedR3fPointerSceneCall(
      filename,
      readFileSync(filename, "utf8"),
      diagnostic.offset,
      diagnostic.length,
    );
  } catch {
    return false;
  }
};

export const runBaselineComparison = async (
  input: RunBaselineComparisonInput,
): Promise<BaselineComparison | null> => {
  const baselineIncludePaths = filterPathsOutsideDirectories({
    rootDirectory: input.directory,
    relativePaths: input.options.includePaths,
    excludedDirectories: input.options.excludedProjectDirectories,
  });
  const baselineBaseFiles = input.baseFiles
    ? filterPathsOutsideDirectories({
        rootDirectory: input.directory,
        relativePaths: input.baseFiles,
        excludedDirectories: input.options.excludedProjectDirectories,
      })
    : undefined;
  const baselineHeadFiles = input.headFiles
    ? filterPathsOutsideDirectories({
        rootDirectory: input.directory,
        relativePaths: input.headFiles,
        excludedDirectories: input.options.excludedProjectDirectories,
      })
    : undefined;
  const remainingBaselineBudgetMs =
    input.deadlineEpochMs === null ? null : remainingDeadlineBudgetMs(input.deadlineEpochMs);
  if (remainingBaselineBudgetMs === 0) return null;
  const baselineDeadlineSignal =
    remainingBaselineBudgetMs === null ? undefined : AbortSignal.timeout(remainingBaselineBudgetMs);
  const baselineListingSignal =
    baselineDeadlineSignal === undefined
      ? input.oxlintRuntime.abortSignal
      : input.oxlintRuntime.abortSignal === undefined
        ? baselineDeadlineSignal
        : AbortSignal.any([input.oxlintRuntime.abortSignal, baselineDeadlineSignal]);
  let maintainabilitySourceFiles: string[] = [];
  if (input.options.deadCode) {
    try {
      maintainabilitySourceFiles = (
        await listSourceFilesCooperative(input.directory, baselineListingSignal)
      ).filter(
        (filePath) =>
          MAINTAINABILITY_SOURCE_FILE_PATTERN.test(filePath) &&
          classifyFileContext(filePath) === "production",
      );
    } catch (error) {
      if (baselineDeadlineSignal?.aborted) return null;
      throw error;
    }
  }
  const selectedBaselineRef = await runGitAsync(input.directory, [
    "rev-parse",
    "--verify",
    "--end-of-options",
    `${input.baselineRef}^{commit}`,
  ]);
  if (selectedBaselineRef === null) return null;
  const temporaryDirectory = mkdtempSync(
    path.join(realpathSync(tmpdir()), BASELINE_FILES_TEMP_DIR_PREFIX),
  );
  const captureSelectedViteSource =
    input.options.lint && mayUseR3fPointerProof(input.directory, input.userConfig);
  const snapshot = await materializeBaselineFiles({
    directory: input.directory,
    ref: selectedBaselineRef,
    hasExternalJsxRuntimeConfig: input.hasExternalJsxRuntimeConfig,
    files: input.options.deadCode ? input.options.includePaths : baselineIncludePaths,
    baseFiles: input.options.deadCode ? input.baseFiles : baselineBaseFiles,
    headFiles: input.options.deadCode ? input.headFiles : baselineHeadFiles,
    tempDirectory: temporaryDirectory,
    captureSelectedViteSource,
  }).catch((error: unknown) => {
    rmSync(temporaryDirectory, { recursive: true, force: true });
    throw error;
  });
  if (snapshot === null) {
    rmSync(temporaryDirectory, { recursive: true, force: true });
    return null;
  }

  try {
    if (!snapshot.isComplete) return null;
    if (
      input.options.deadCode &&
      !(await copyUnchangedBaselineSources({
        directory: input.directory,
        sourceFiles: maintainabilitySourceFiles,
        baseMaterializedFiles: snapshot.materializedFiles,
        headChangedFiles: snapshot.headFiles,
        untrackedFiles: snapshot.untrackedFiles,
        tempDirectory: snapshot.tempDirectory,
        deadlineEpochMs: input.deadlineEpochMs,
        signal: input.oxlintRuntime.abortSignal,
      }))
    ) {
      return null;
    }
    const filteredSnapshotBaseFiles = filterPathsOutsideDirectories({
      rootDirectory: input.directory,
      relativePaths: snapshot.baseFiles,
      excludedDirectories: input.options.excludedProjectDirectories,
    });
    const filteredSnapshotHeadFiles = filterPathsOutsideDirectories({
      rootDirectory: input.directory,
      relativePaths: snapshot.headFiles,
      excludedDirectories: input.options.excludedProjectDirectories,
    });
    const analyzedHeadFiles = new Set(input.headAnalyzedFiles.map(toForwardSlashes));
    const baseFiles = new Set(
      (baselineBaseFiles ?? filteredSnapshotBaseFiles).map(toForwardSlashes),
    );
    const expectedHeadFiles = new Set(
      (baselineHeadFiles ?? filteredSnapshotHeadFiles).map(toForwardSlashes),
    );
    for (const filePath of baselineIncludePaths) {
      const normalizedFilePath = toForwardSlashes(filePath);
      if (!baseFiles.has(normalizedFilePath)) expectedHeadFiles.add(normalizedFilePath);
    }
    if (
      input.options.lint &&
      filterSourceFiles([...expectedHeadFiles]).some((filePath) => !analyzedHeadFiles.has(filePath))
    ) {
      return null;
    }

    const baselineLintPaths = new Set(
      [...baselineIncludePaths, ...filteredSnapshotBaseFiles].map(toForwardSlashes),
    );
    const materializedLintPaths = snapshot.materializedFiles.filter((filePath) =>
      baselineLintPaths.has(toForwardSlashes(filePath)),
    );
    const maintainabilityFocusPaths = [
      ...new Set([...input.options.includePaths, ...snapshot.baseFiles].map(toForwardSlashes)),
    ];
    const baselineExcludedProjectDirectories = input.options.excludedProjectDirectories
      .map((excludedDirectory) => path.resolve(excludedDirectory))
      .filter((excludedDirectory) => isPathInsideDirectory(excludedDirectory, input.directory))
      .map((excludedDirectory) =>
        path.resolve(snapshot.tempDirectory, path.relative(input.directory, excludedDirectory)),
      );
    const baseIncludePaths =
      materializedLintPaths.length > 0 ? materializedLintPaths : maintainabilityFocusPaths;
    const shouldLintBase =
      input.options.lint &&
      input.resolvedNodeBinaryPath !== null &&
      materializedLintPaths.length > 0;
    const shouldCheckStencilCompiler =
      shouldLintBase &&
      isReactDoctorCrossFileRuleEnabled("no-unknown-property", {
        project: input.headProjectInfo,
        customRulesOnly: input.options.customRulesOnly,
        ignoredTags: input.options.ignoredTags,
        includedTags: input.options.includedTags,
        includeTagDefaults: input.options.includeTagDefaults,
        severityControls: buildRuleSeverityControls(input.userConfig),
      });
    const stencilJsxSelection = shouldCheckStencilCompiler
      ? selectBaselineStencilJsxFiles({
          directory: input.directory,
          selectedRef: selectedBaselineRef,
          snapshotDirectory: snapshot.tempDirectory,
          lintPaths: materializedLintPaths,
        })
      : undefined;
    const runtimeLayers = buildRuntimeLayers({
      directory: snapshot.tempDirectory,
      hasConfigOverride: true,
      userConfig: input.userConfig,
      configSourceDirectory: input.configSourceDirectory,
      projectInfoOverride: input.headProjectInfo,
      shouldSkipLint: !shouldLintBase,
      shouldRunDeadCode: input.options.deadCode,
      shouldRunSupplyChain: input.options.supplyChain,
      shouldComputeScore: false,
      shouldShowProgressSpinners: false,
      oxlintConcurrency: input.oxlintRuntime.concurrency,
      oxlintSpawnSlots: input.oxlintRuntime.spawnSlots,
    });
    const baseProgram = runInspectEffect(
      {
        directory: snapshot.tempDirectory,
        jsxRuntimeConfigRoot: snapshot.tempDirectory,
        reactStateProviderScope: stencilJsxSelection
          ? {
              rootDirectory: snapshot.tempDirectory,
              ...snapshot.reactStateProviderScope,
              stencilClassicJsxFiles: stencilJsxSelection.classicFiles,
            }
          : snapshot.reactStateProviderScope,
        includePaths: baseIncludePaths,
        maintainabilityFocusPaths,
        customRulesOnly: input.options.customRulesOnly,
        respectInlineDisables: input.options.respectInlineDisables,
        warnings: input.options.warnings,
        adoptExistingLintConfig: input.options.adoptExistingLintConfig,
        ignoredTags: input.options.ignoredTags,
        includedTags: input.options.includedTags,
        includeTagDefaults: input.options.includeTagDefaults,
        nodeBinaryPath: input.resolvedNodeBinaryPath ?? undefined,
        runDeadCode: input.options.deadCode,
        isCi: input.options.isCi,
        doctorVersion: VERSION,
        runId: getRunId(),
        resolveLocalGithubViewerPermission: false,
        suppressScanSummary: true,
        supplyChainManifestChanged: input.options.supplyChainManifestChanged,
        deadlineEpochMs: input.deadlineEpochMs ?? undefined,
        signal: input.oxlintRuntime.abortSignal,
        excludedProjectDirectories: baselineExcludedProjectDirectories,
        retainExcludedProjectDeadCodeDiagnostics:
          input.options.retainExcludedProjectDeadCodeDiagnostics,
      },
      {},
    );
    const baseOutput = await Effect.runPromise(
      restoreLegacyThrow(
        baseProgram.pipe(
          Effect.provide(runtimeLayers),
          Effect.provideService(PerFileLintCacheEnabled, false),
          Effect.provideService(SidecarLintCacheEnabled, false),
          Effect.provideService(Console.Console, silentConsole),
        ),
      ),
      { signal: input.oxlintRuntime.abortSignal },
    );
    if (baseOutput.didLintFail || baseOutput.didDeadCodeFail) return null;
    if (
      countIncompleteLintFiles(baseOutput.lintPartialFailures) > 0 &&
      hasUnlintedSurvivingBaseFile({
        baseLintPaths: materializedLintPaths,
        headFiles: expectedHeadFiles,
        analyzedBaseFiles: baseOutput.analyzedFiles,
        renamedFiles: snapshot.renamedFiles,
      })
    ) {
      return null;
    }

    const hasUnscannedUntrackedSourceFiles = filterSourceFiles(
      filterPathsOutsideDirectories({
        rootDirectory: input.directory,
        relativePaths: snapshot.untrackedFiles,
        excludedDirectories: input.options.excludedProjectDirectories,
      }).map(toForwardSlashes),
    ).some((filePath) => !analyzedHeadFiles.has(filePath));
    const comparison = {
      renamedFiles: snapshot.renamedFiles ?? {},
      mapBaseLine: readBaselineLineMap(input.directory, selectedBaselineRef),
      readHeadLine: () => null,
      readBaseLine: () => null,
    };
    let comparableBaseDiagnostics = withDiagnosticFingerprints(
      snapshot.tempDirectory,
      baseOutput.diagnostics,
    );
    let comparableHeadDiagnostics = input.headDiagnostics;
    const ambiguousBaseFiles = stencilJsxSelection?.uncertainFiles;
    let unattributedStencilFiles: string[] | undefined;
    let groupDiscriminator:
      | ((diagnostic: Diagnostic, isBase: boolean) => string | undefined)
      | undefined;
    if (ambiguousBaseFiles?.size) {
      const ambiguousHeadFiles = new Set(
        [...ambiguousBaseFiles].map((file) => snapshot.renamedFiles?.[file] ?? file),
      );
      const classifyBase = createStencilPropertyClassifier(
        snapshot.tempDirectory,
        ambiguousBaseFiles,
      );
      const classifyHead = createStencilPropertyClassifier(input.directory, ambiguousHeadFiles);
      groupDiscriminator = (diagnostic, isBase) =>
        (isBase ? classifyBase : classifyHead)(diagnostic);
      const uncertainBase = comparableBaseDiagnostics.filter(
        (diagnostic) => classifyBase(diagnostic) === "stencil-class",
      );
      if (uncertainBase.length > 0) {
        const stencilHead = input.headDiagnostics.filter(
          (diagnostic) => classifyHead(diagnostic) === "stencil-class",
        );
        // Only potentially pre-existing occurrences are uncertain. Any head
        // surplus remains new even if every possible base occurrence was warned.
        const knownNewStencilHead = new Set(
          computeDiagnosticDelta({
            ...comparison,
            headDiagnostics: stencilHead,
            baseDiagnostics: uncertainBase,
          }).newDiagnostics,
        );
        const unattributedHead = new Set(
          stencilHead.filter((diagnostic) => !knownNewStencilHead.has(diagnostic)),
        );
        const unattributedBase = new Set(uncertainBase);
        comparableBaseDiagnostics = comparableBaseDiagnostics.filter(
          (diagnostic) => !unattributedBase.has(diagnostic),
        );
        comparableHeadDiagnostics = comparableHeadDiagnostics.filter(
          (diagnostic) => !unattributedHead.has(diagnostic),
        );
        if (
          comparableBaseDiagnostics.length === 0 &&
          comparableHeadDiagnostics.length === 0 &&
          !filterSourceFiles(materializedLintPaths).some((file) => !ambiguousBaseFiles.has(file)) &&
          !filterSourceFiles([...expectedHeadFiles]).some((file) => !ambiguousHeadFiles.has(file))
        ) {
          return null;
        }
        unattributedStencilFiles = [
          ...new Set(
            uncertainBase.map(({ filePath }) => {
              const normalized = toForwardSlashes(filePath);
              return snapshot.renamedFiles?.[normalized] ?? normalized;
            }),
          ),
        ].sort();
      }
    }
    let unattributedR3fPointerWarnings: ReadonlyArray<Diagnostic> | undefined;
    const uncertainPointerBase = comparableBaseDiagnostics.filter((diagnostic) =>
      isClosedR3fPointerWarning(snapshot.tempDirectory, diagnostic),
    );
    if (uncertainPointerBase.length) {
      // A retained closed-wrapper warning has no affirmative base ownership proof.
      const headPath = (diagnostic: Diagnostic, isBase: boolean): string => {
        const filename = toForwardSlashes(diagnostic.filePath);
        return isBase ? (snapshot.renamedFiles?.[filename] ?? filename) : filename;
      };
      const candidateHeadFiles = new Set(
        uncertainPointerBase.map((diagnostic) => headPath(diagnostic, true)),
      );
      const candidateHead = comparableHeadDiagnostics.filter(
        (diagnostic) =>
          candidateHeadFiles.has(headPath(diagnostic, false)) &&
          isClosedR3fPointerWarning(input.directory, diagnostic),
      );
      const uncertainMatches = computeDiagnosticDelta({
        ...comparison,
        headDiagnostics: candidateHead,
        baseDiagnostics: uncertainPointerBase,
        groupDiscriminator: headPath,
      });
      const knownNew = new Set(uncertainMatches.newDiagnostics);
      unattributedR3fPointerWarnings = candidateHead.filter(
        (diagnostic) => !knownNew.has(diagnostic),
      );
      const unattributedBase = new Set(uncertainPointerBase);
      const unattributedHead = new Set(unattributedR3fPointerWarnings);
      comparableBaseDiagnostics = comparableBaseDiagnostics.filter(
        (diagnostic) => !unattributedBase.has(diagnostic),
      );
      comparableHeadDiagnostics = comparableHeadDiagnostics.filter(
        (diagnostic) => !unattributedHead.has(diagnostic),
      );
    }
    const diagnosticDelta = computeDiagnosticDelta({
      ...comparison,
      headDiagnostics: comparableHeadDiagnostics,
      baseDiagnostics: comparableBaseDiagnostics,
      groupDiscriminator,
    });
    return {
      unattributedStencilFiles,
      unattributedR3fPointerWarnings,
      hasUnfingerprintableLintInput:
        uncertainPointerBase.length > 0 ||
        (input.options.lint &&
          hasUnfingerprintableStencilLintInput(snapshot.tempDirectory, materializedLintPaths)),
      hasProviderSensitiveBaseLint:
        input.options.lint &&
        Boolean(
          snapshot.reactProviderCandidateFiles?.some((filename) =>
            baselineLintPaths.has(toForwardSlashes(filename)),
          ),
        ),
      displayDiagnostics: diagnosticDelta.newDiagnostics,
      baselineDelta: {
        baseRef: input.baselineRef,
        source: "base",
        matchedCount: comparableBaseDiagnostics.length - diagnosticDelta.fixedCount,
        fixedCount: hasUnscannedUntrackedSourceFiles ? 0 : diagnosticDelta.fixedCount,
        baseTotalCount: comparableBaseDiagnostics.length,
        crossFileMatchCount: diagnosticDelta.crossFileMatchCount,
        ruleCountMatchCount: diagnosticDelta.ruleCountMatchCount,
      },
    };
  } finally {
    snapshot.cleanup();
  }
};
