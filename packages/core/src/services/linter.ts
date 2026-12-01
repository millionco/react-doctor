import type { JsxRuntimeConfigSnapshot } from "oxlint-plugin-react-doctor/core";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";
import type {
  Diagnostic,
  ProjectInfo,
  ReactDoctorConfig,
  SourceFileEntry,
} from "../types/index.js";
export type { LintFileCoverage } from "../types/run-oxlint.js";
import type { LintFileCoverage } from "../types/run-oxlint.js";
import { OxlintSpawnFailed, ReactDoctorError } from "../errors.js";
import {
  LintBatchOrdering,
  OxlintConcurrency,
  OxlintOutputMaxBytes,
  OxlintSpawnSlots,
  OxlintSpawnTimeoutMs,
  PerFileLintCacheEnabled,
  SidecarLintCacheEnabled,
} from "../refs.js";
import { runOxlint } from "../run-oxlint.js";

/**
 * Per-batch soft-failure channel from linters (e.g. one batch hit
 * the timeout and was dropped). Separate from `Reporter` because
 * production uses `Reporter.layerNoop` to keep diagnostics from
 * being captured server-side — but partial failures MUST always
 * surface to the orchestrator so the JSON report's
 * `skippedCheckReasons["lint:partial"]` is populated. Tests provide
 * a pre-populated Ref to exercise downstream rendering.
 */
export class LintPartialFailures extends Context.Service<
  LintPartialFailures,
  Ref.Ref<ReadonlyArray<string>>
>()("react-doctor/LintPartialFailures") {
  static readonly layerLive = Layer.effect(
    LintPartialFailures,
    Ref.make<ReadonlyArray<string>>([]),
  );
}

import type {
  ReactStateProviderScope,
  ReactStateProviderSnapshot,
} from "oxlint-plugin-react-doctor/core";

export interface LintInput {
  readonly rootDirectory: string;
  readonly project: ProjectInfo;
  readonly includePaths?: ReadonlyArray<string>;
  readonly precomputedSourceFiles?: ReadonlyArray<SourceFileEntry>;
  readonly jsxRuntimeConfigRoot?: string;
  readonly reactStateProviderScope?: ReactStateProviderScope;
  readonly onReactStateProviderSnapshot?: (snapshot: ReactStateProviderSnapshot) => void;
  readonly customRulesOnly?: boolean;
  readonly respectInlineDisables?: boolean;
  readonly adoptExistingLintConfig?: boolean;
  readonly ignoredTags?: ReadonlySet<string>;
  readonly includedTags?: ReadonlySet<string>;
  readonly includeTagDefaults?: boolean;
  readonly userConfig?: ReactDoctorConfig | null;
  readonly configSourceDirectory?: string;
  readonly nodeBinaryPath?: string;
  readonly onFileCoverage?: (coverage: LintFileCoverage) => void;
  readonly onJsxRuntimeConfigSnapshot?: (snapshot: JsxRuntimeConfigSnapshot) => void;
  readonly onFileProgress?: (scannedFileCount: number, totalFileCount: number) => void;
  readonly onCacheStats?: (cacheHitFileCount: number, totalConsideredFileCount: number) => void;
  /** See `RunOxlintOptions.onSidecarStats`. */
  readonly onSidecarStats?: (
    sidecarReplayedFileCount: number,
    sidecarConsideredFileCount: number,
  ) => void;
  /** See `RunOxlintOptions.deadlineEpochMs`. */
  readonly deadlineEpochMs?: number;
}

/**
 * runOxlint already raises tagged errors (PR 2). Narrow whatever
 * `tryPromise` caught: tagged errors pass through unchanged,
 * anything else (an unexpected JS-level throw — e.g. fs permission
 * on the temp config dir) wraps in `OxlintSpawnFailed` so the
 * failure channel stays uniform.
 */
const ensureReactDoctorError = (cause: unknown): ReactDoctorError =>
  cause instanceof ReactDoctorError
    ? cause
    : new ReactDoctorError({ reason: new OxlintSpawnFailed({ cause }) });

/**
 * `Linter` is the cross-backend service for "produce diagnostics for
 * an input." Today the only live layer is `layerOxlint` — wrapping
 * the subprocess runner from `core/run-oxlint.ts`. A second backend
 * (in-process ESLint, sandboxed runner) is one new layer that
 * satisfies this interface; the orchestrator doesn't change.
 *
 * `run` returns a `Stream<Diagnostic, ReactDoctorError>` so callers
 * can compose with `Stream.mapEffect` / `filter` / a sink without
 * collecting an array, and so a future daemon backend that emits as
 * it goes can push diagnostics through the stream directly.
 */
export class Linter extends Context.Service<
  Linter,
  {
    readonly run: (
      input: LintInput,
    ) => Stream.Stream<Diagnostic, ReactDoctorError, LintPartialFailures>;
  }
>()("react-doctor/Linter") {
  /**
   * Wraps the existing `runOxlint`. Per-batch soft failures (one
   * batch hit the timeout and was dropped, oxlint reported file IDs
   * that couldn't be linted) flow into the `LintPartialFailures`
   * Ref so the orchestrator surfaces them via
   * `skippedCheckReasons["lint:partial"]` without the stream itself
   * becoming a failure channel for non-fatal events.
   *
   * runOxlint's `onPartialFailure` callback is invoked synchronously
   * during the await, so we collect into a closure-captured array
   * and apply the Ref update once after the promise resolves — no
   * Effect.runSync bridge required.
   */
  static readonly layerOxlint = Layer.succeed(
    Linter,
    Linter.of({
      run: (input) =>
        Stream.unwrap(
          // `Effect.fn("Linter.run")` lights up the lint pass as a
          // single named span in OTel traces. Wraps the inner
          // `runOxlint` call + the partial-failure Ref drain so a
          // user attaching `Otlp.layerJson` sees one parent span
          // ("Linter.run") with `Effect.tryPromise` + `Ref.update`
          // children.
          Effect.fn("Linter.run")(function* () {
            const partialFailures = yield* LintPartialFailures;
            // Ambient config References (env-backed defaults; overridable
            // via `Layer.succeed` in the eval harness / tests). Read here
            // in the Effect-typed service and threaded into the plain
            // async runner so the override is actually load-bearing.
            const spawnTimeoutMs = yield* OxlintSpawnTimeoutMs;
            const outputMaxBytes = yield* OxlintOutputMaxBytes;
            const concurrency = yield* OxlintConcurrency;
            const spawnSlots = yield* OxlintSpawnSlots;
            const lintBatchOrdering = yield* LintBatchOrdering;
            const perFileLintCacheEnabled = yield* PerFileLintCacheEnabled;
            const sidecarLintCacheEnabled = yield* SidecarLintCacheEnabled;
            const collectedFailures: string[] = [];
            const diagnostics = yield* Effect.tryPromise({
              // `Effect.tryPromise` aborts this signal when the fiber is
              // interrupted (e.g. the orchestrator's lint-phase timeout fires);
              // thread it down so in-flight oxlint subprocesses are torn down.
              try: (signal) =>
                runOxlint({
                  rootDirectory: input.rootDirectory,
                  project: input.project,
                  includePaths: input.includePaths ? [...input.includePaths] : undefined,
                  precomputedSourceFiles: input.precomputedSourceFiles,
                  jsxRuntimeConfigRoot: input.jsxRuntimeConfigRoot,
                  reactStateProviderScope: input.reactStateProviderScope,
                  onReactStateProviderSnapshot: input.onReactStateProviderSnapshot,
                  nodeBinaryPath: input.nodeBinaryPath,
                  customRulesOnly: input.customRulesOnly,
                  respectInlineDisables: input.respectInlineDisables,
                  adoptExistingLintConfig: input.adoptExistingLintConfig,
                  ignoredTags: input.ignoredTags,
                  includedTags: input.includedTags,
                  includeTagDefaults: input.includeTagDefaults,
                  userConfig: input.userConfig ?? null,
                  configSourceDirectory: input.configSourceDirectory,
                  onPartialFailure: (reason) => {
                    collectedFailures.push(reason);
                  },
                  onFileCoverage: input.onFileCoverage,
                  onJsxRuntimeConfigSnapshot: input.onJsxRuntimeConfigSnapshot,
                  onFileProgress: input.onFileProgress,
                  perFileLintCacheEnabled,
                  sidecarLintCacheEnabled,
                  onCacheStats: input.onCacheStats,
                  onSidecarStats: input.onSidecarStats,
                  spawnTimeoutMs,
                  outputMaxBytes,
                  spawnSlots: spawnSlots ?? undefined,
                  concurrency,
                  signal,
                  lintBatchOrdering,
                  deadlineEpochMs: input.deadlineEpochMs,
                }),
              catch: ensureReactDoctorError,
            });
            if (collectedFailures.length > 0) {
              yield* Ref.update(partialFailures, (existing) => [...existing, ...collectedFailures]);
            }
            return Stream.fromIterable(diagnostics);
          })(),
        ),
    }),
  );

  /**
   * Test layer that emits the supplied diagnostics regardless of
   * input. The `layerNoop` from PR 304's plan collapses here:
   * an empty noop is `Linter.layerOf([])`.
   */
  static readonly layerOf = (diagnostics: ReadonlyArray<Diagnostic>): Layer.Layer<Linter> =>
    Layer.succeed(
      Linter,
      Linter.of({
        run: () => Stream.fromIterable(diagnostics),
      }),
    );

  static readonly layerComposite = (
    backends: ReadonlyArray<Linter["Service"]>,
  ): Layer.Layer<Linter> =>
    Layer.succeed(
      Linter,
      Linter.of({
        run: (input) => {
          if (backends.length === 0) {
            return Stream.empty;
          }

          let diagnostics = backends[0].run(input);
          for (let index = 1; index < backends.length; index++) {
            diagnostics = diagnostics.pipe(Stream.concat(backends[index].run(input)));
          }
          return diagnostics;
        },
      }),
    );
}
