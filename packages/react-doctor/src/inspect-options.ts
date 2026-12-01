import type {
  ChangedFileLineRanges,
  DiagnosticSurface,
  InspectOptions,
  Progress,
  Reporter,
  SourceFileEntry,
} from "@react-doctor/core";
import type * as Layer from "effect/Layer";
import type { ReactStateProviderScope } from "oxlint-plugin-react-doctor/core";

export interface InspectUiLayers {
  readonly reporter: Layer.Layer<Reporter>;
  readonly progress?: Layer.Layer<Progress>;
}

export interface ReactDoctorInspectOptions extends InspectOptions {
  precomputedSourceFileCount?: number;
  precomputedSourceFiles?: ReadonlyArray<SourceFileEntry>;
  /** @internal Root of a materialized Git tree whose temp-directory ancestors are unrelated. */
  jsxRuntimeConfigRoot?: string;
  /** @internal React state provider configuration for a selected Git snapshot. */
  reactStateProviderScope?: ReactStateProviderScope;
  categoryFilters?: string[];
  includedTags?: ReadonlySet<string>;
  includeTagDefaults?: boolean;
  scoreDisabledMessage?: string;
  deadlineEpochMs?: number;
  excludedProjectDirectories?: ReadonlyArray<string>;
  retainExcludedProjectDeadCodeDiagnostics?: boolean;
  uiLayers?: InspectUiLayers;
}

export interface ResolvedInspectOptions {
  lint: boolean;
  deadCode: boolean;
  supplyChain: boolean;
  verbose: boolean;
  outputDirectory: string | null;
  scoreOnly: boolean;
  noScore: boolean;
  isCi: boolean;
  isCiOrCodingAgentEnvironment: boolean;
  isNonInteractiveEnvironment: boolean;
  silent: boolean;
  includePaths: string[];
  customRulesOnly: boolean;
  share: boolean;
  respectInlineDisables: boolean;
  warnings: boolean;
  categoryFilters: ReadonlySet<string>;
  adoptExistingLintConfig: boolean;
  ignoredTags: ReadonlySet<string>;
  includedTags: ReadonlySet<string>;
  includeTagDefaults: boolean;
  scoreDisabledMessage: string | undefined;
  outputSurface: DiagnosticSurface;
  suppressRendering: boolean;
  uiLayers: InspectUiLayers | null;
  concurrentScan: boolean;
  concurrency: number | undefined;
  maxDurationMs: number | null;
  baselineReport: InspectOptions["baselineReport"] | null;
  baseline: {
    ref: string;
    baseFiles?: ReadonlyArray<string>;
    headFiles?: ReadonlyArray<string>;
  } | null;
  contextual: boolean;
  changedLineRanges: ReadonlyArray<ChangedFileLineRanges> | null;
  supplyChainManifestChanged: boolean;
  excludedProjectDirectories: ReadonlyArray<string>;
  retainExcludedProjectDeadCodeDiagnostics: boolean;
  precomputedSourceFileCount: number | undefined;
  precomputedSourceFiles: ReadonlyArray<SourceFileEntry> | undefined;
  jsxRuntimeConfigRoot?: string;
  reactStateProviderScope?: ReactStateProviderScope;
}
