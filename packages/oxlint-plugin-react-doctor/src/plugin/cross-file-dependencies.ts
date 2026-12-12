import { hasPrivateFactoryReturnedReactDomRenderProps } from "./utils/has-private-react-dom-render-props.js";
import { getStableImportedHookMemberKeys } from "./utils/get-stable-imported-hook-member-keys.js";
import { HOOK_NAME_PATTERN } from "./constants/react.js";
import { isSupportedExternalStoreProvider } from "./rules/correctness/utils/is-supported-external-store-provider.js";
import {
  hasPotentialOwnedStockEditorHandoff,
  mayUseOwnedStockEditorHandoff,
} from "./rules/state-and-effects/utils/is-owned-stock-editor-handoff.js";
import { collectPrivateFluentEventRegistrations } from "./utils/collect-private-fluent-event-registrations.js";
import { mayUseNativeOffsetMeasurementReset } from "./rules/state-and-effects/utils/is-native-offset-measurement-reset.js";
import { isPrivateImportedPrimitiveIterable } from "./utils/is-private-imported-primitive-iterable.js";
import { mayUseDeferredDocumentListener } from "./utils/may-use-deferred-document-listener.js";
import { lstatSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { getSourceRootCompilerConfigs } from "./utils/get-source-root-compiler-configs.js";
import { isOmittedPrivateNullStateIdentityWrite } from "./rules/state-and-effects/utils/is-omitted-private-null-state-identity-write.js";
import { collectGuardedRecordCaptureDependencies } from "./rules/react-builtins/exhaustive-deps-guarded-record-capture.js";
import { collectDisabledTerminalGuardDependencies } from "./rules/react-builtins/exhaustive-deps-disabled-terminal-state.js";
import {
  hasConfiguredReactImportOverride,
  mayUseClosedFluentClassCleanup,
  mayUseClosedLocalWatchCleanup,
  mayUseClosedSetCleanup,
  mayUseReturnedMemoListenerCleanup,
} from "./utils/has-configured-react-import-override.js";
import { getSelectedReactJsxConfiguration } from "./utils/resolve-tsconfig-alias.js";
import {
  hasAlternateInstalledReactProvider,
  hasAlternateReactHookProvider,
  hasStockInstalledReactJsxRuntime,
  hasStockReactHookFormProvider,
  hasStockBatchedReactDomClient,
} from "./utils/has-alternate-installed-react-provider.js";
import {
  mayUsePushedNativeListenerCleanup,
  hasNamedMemoRefGetterImports,
  mayUseMemoRefGetterProvider,
  hasNamedReactCallbackRefImports,
  hasNamedReactStateImport,
  mayUseFixedLiteralJsxReduction,
  mayUseNativeSearchParamsMemo,
  mayUseNativeMeasurementHelper,
  hasNamedReactMeasurementImports,
  mayUseReactStateProvider,
  resolveStockReactJsxDialect,
} from "./utils/react-state-provider-snapshot.js";
import { isPureIdentityReactStateUpdate } from "./utils/is-pure-identity-react-state-update.js";
import { findEnclosingFunction } from "./utils/find-enclosing-function.js";
import { isImportedHttpMiddlewareAdapter } from "./rules/react-builtins/utils/is-imported-http-middleware-adapter.js";
import { hasNativeIframeReadinessConsumption } from "./rules/state-and-effects/utils/has-native-iframe-readiness-consumption.js";
import { isImportedSupabaseServerClientFactory } from "./utils/is-imported-supabase-server-client-factory.js";
import { analyzeControlFlow } from "./semantic/control-flow-graph.js";
import { isPropTypesObjectValidatorReference } from "./utils/is-prop-types-object-validator-reference.js";
import { isRejectableOidcUserManagerCall } from "./utils/is-rejectable-oidc-user-manager-call.js";
import { findNextPagesDefaultComponent } from "./utils/find-next-pages-default-component.js";
import { hasSupportedTwilioVideoSnapshotApi } from "./rules/state-and-effects/utils/has-supported-twilio-video-snapshot-api.js";
import { isSlateCurrentFocusProvider } from "./rules/state-and-effects/utils/is-slate-current-focus-provider.js";
import { collectTanstackFormRenderFunctions } from "./utils/collect-tanstack-form-render-functions.js";
import { isInheritedStringTokenReceiver } from "./utils/is-inherited-string-token-receiver.js";
import { isTypedReduxStoreFactoryInitialization } from "./rules/state-and-effects/utils/is-typed-redux-store-factory-initialization.js";
import { resolveReactRefSymbol } from "./utils/react-ref-origin.js";
import { hasOrdinaryReactResolution } from "./utils/has-ordinary-react-resolution.js";
import { hasOrdinaryViteReactProvider } from "./rules/state-and-effects/utils/has-ordinary-vite-react-provider.js";
import { getContextTimeoutCallback } from "./utils/get-context-timeout-callback.js";
import { getFreshCallbackCoveredBindings } from "./rules/react-builtins/exhaustive-deps-fresh-callback-coverage.js";
import { collectNativeEventWriterHostDependencies } from "./rules/state-and-effects/utils/is-native-event-writer-host.js";
import { collectRefCurrentInRenderDependencies } from "./rules/state-and-effects/no-ref-current-in-render.js";
import { resolveImportedApiReference } from "./utils/resolve-imported-api-reference.js";
import {
  getServiceHookFieldName,
  resolveServiceHookInvocation,
} from "./rules/react-builtins/utils/service-hook-field.js";
import {
  findNearestPackageDirectory,
  readNearestPackageManifest,
  readPackageManifest,
} from "./utils/read-nearest-package-manifest.js";
import { isReactHookCall } from "./utils/is-react-hook-call.js";
import { EFFECT_HOOK_NAMES } from "./constants/react.js";
import { getContextDisposalFactoryCall } from "./utils/get-context-disposal-factory-call.js";
import { getEffectCallback } from "./utils/get-effect-callback.js";
import { resolveDirectLexicalImport } from "./utils/resolve-direct-lexical-import.js";
import { getEffectBooleanShortCircuitTargets } from "./rules/react-builtins/exhaustive-deps-verified-boolean-branches.js";
import { resolvePackageVersion } from "./utils/resolve-package-version.js";
import type { StaticImport } from "oxc-parser";
import { analyzeScopes, type ScopeAnalysis } from "./semantic/scope-analysis.js";
import { awaitedStatementsMayShareWork } from "./utils/awaited-statements-may-share-work.js";
import {
  INTERNAL_PAGE_PATH_PATTERN,
  PAGE_FILE_PATTERN,
  PAGE_OR_LAYOUT_FILE_PATTERN,
} from "./constants/nextjs.js";
import {
  CUSTOM_HOOK_DEPENDENCY_FORWARD_DEPTH,
  DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH,
} from "./constants/thresholds.js";
import { INK_RULE_IDS } from "./constants/ink.js";
import { STENCIL_CORE_PACKAGE } from "./constants/stencil.js";
import { REACT_ROUTER_RULE_IDS } from "./constants/react-router.js";
import {
  hasAutomaticTypeScriptJsxPragma,
  resolveDirectTypeScriptJsxRoot,
} from "./utils/resolve-direct-typescript-jsx.js";
import { collectImportedJsxComponentDependencies } from "./utils/collect-imported-jsx-component-dependencies.js";
import {
  captureCrossFileProbes,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./utils/cross-file-probe-recorder.js";
import {
  hasConfiguredReactJsxOverride,
  hasConfiguredReactHookOverride,
  hasStockMotionScrollProvider,
  MOTION_SCROLL_IMPORT_SOURCES,
  mayUseConciseObserverCleanup,
  mayUseGuardedRefCallback,
  mayUseSharedWindowTimeoutCleanup,
  mayUseQualifiedSharedWindowTimeoutCleanup,
  mayUsePrivateMappedTimeoutCleanup,
  mayUseTokenizedStringDependency,
} from "./utils/has-configured-react-import-override.js";
import { resolveStockFluentClassReactProvider } from "./utils/react-state-provider-snapshot.js";
import type { CrossFileProbeTrace } from "./utils/cross-file-probe-recorder.js";
import type { EsTreeNode } from "./utils/es-tree-node.js";
import {
  hasPotentialMountPropReset,
  hasPotentialNegatedMountEffect,
} from "./rules/state-and-effects/find-negated-effect-prop.js";
import {
  hasPotentialCallerEventListProof,
  mayHaveCallerEventListProof,
} from "./utils/has-potential-caller-event-list-proof.js";
import { attachParentReferences } from "./utils/attach-parent-references.js";
import {
  hasConfiguredJsxRuntime,
  mayNeedJsxRuntimeConfiguration,
} from "./utils/has-configured-jsx-runtime.js";
import { hasAncestorMetadataLayout } from "./utils/find-ancestor-metadata-layout.js";
import { hasAncestorSuspenseLayout } from "./utils/find-ancestor-suspense-layout.js";
import { getClosedJsonSnapshotLeaf } from "./utils/get-closed-json-snapshot-leaf.js";
import { getRuntimeStaticDependencySource } from "./utils/get-runtime-static-dependency-source.js";
import { getStaticPropertyName } from "./utils/get-static-property-name.js";
import { isBarrelIndexModule } from "./utils/is-barrel-index-module.js";
import { isCommonJsStringUtilityCall } from "./utils/is-common-js-string-utility-call.js";
import { isAwaitingImportedHostYield } from "./utils/is-awaiting-imported-host-yield.js";
import { isLegacyArchReactNativeFile } from "./utils/is-legacy-arch-react-native-file.js";
import { isFunctionLike } from "./utils/is-function-like.js";
import { resolveInkVersion } from "./utils/resolve-ink-version.js";
import { isNodeOfType } from "./utils/is-node-of-type.js";
import { isReactApiCall } from "./utils/is-react-api-call.js";
import { isReactHookName } from "./utils/is-react-hook-name.js";
import { mayReadNativeMeasurementGraph } from "./utils/may-read-native-measurement-graph.js";
import { collectJsxRuntimeImports } from "./utils/collect-jsx-runtime-imports.js";
import { hasPreactJsxConfig } from "./utils/preact-jsx-config.js";
import { normalizeFilename } from "./utils/normalize-filename.js";
import { parseCrossFileSource, parseSourceFile } from "./utils/parse-source-file.js";
import { resolveBarrelExportFilePath } from "./utils/resolve-barrel-export-file-path.js";
import { resolveCrossFileExport } from "./utils/resolve-cross-file-export.js";
import {
  resolveCrossFileFunctionExport,
  resolveCrossFileFunctionExportWithFilePath,
  resolveCrossFileValueExportWithFilePath,
} from "./utils/resolve-cross-file-function-export.js";
import type { ResolvedCrossFileValueExport } from "./utils/resolve-cross-file-function-export.js";
import {
  resolveRelativeImportPath,
  resolveUnambiguousViteImportPath,
  resolveUniqueRelativeFileImportPath,
} from "./utils/resolve-relative-import-path.js";
import { resolveTsconfigAliasPath } from "./utils/resolve-tsconfig-alias.js";
import { resolveModulePath, resolveUniqueDirectModulePath } from "./utils/resolve-module-path.js";
import { stripParenExpression } from "./utils/strip-paren-expression.js";
import { walkAst } from "./utils/walk-ast.js";
import { findDeferredBooleanMemoGuard } from "./rules/react-builtins/exhaustive-deps-deferred-boolean-projection.js";
import { getImportedWindowListenerReceiverKey } from "./rules/state-and-effects/utils/get-imported-window-listener-receiver-key.js";
import { isCreateRefResultWriteOnly } from "./rules/react-builtins/is-create-ref-result-write-only.js";
import {
  hasCanonicalLodashDebounceProvider,
  LODASH_DEBOUNCE_SUBPATH,
} from "./rules/react-builtins/exhaustive-deps-debounce-provider.js";

/**
 * Per-rule cross-file dependency collectors — the foundation of the sidecar
 * lint cache's dependency fingerprints (`@react-doctor/core`,
 * `runners/oxlint/sidecar-lint-cache.ts`).
 *
 * A collector re-runs the SAME resolver helpers its rule calls at lint time
 * (import resolution, barrel following, ancestor-layout walks, package.json
 * classification) under the probe recorder
 * (`utils/cross-file-probe-recorder.ts`), so the recorded probe set is the
 * exact set of filesystem facts the rule's execution consulted — including
 * the negative probes (extension candidates that did NOT exist) that make
 * resolution shadowing detectable when a new file appears.
 *
 * SOUNDNESS INVARIANT — each collector's probe set must be a SUPERSET of
 * every filesystem read its rule can make while linting the file, for any
 * file content and any filesystem state:
 *
 *   - Over-approximation is always safe (extra probes only cause a spurious
 *     re-lint); under-approximation is forbidden (a missed probe could
 *     replay a stale verdict).
 *   - Where a rule gates its cross-file reads on in-file conditions, a
 *     collector may skip the gate (probe more) or must mirror it EXACTLY
 *     (probe the same). Each collector documents which it does per gate.
 *   - The replay argument: the stored probe set is the complete read set of
 *     the collector's execution at store time. If every stored probe has
 *     the same answer on a later scan, re-executing the collector — and
 *     therefore the rule, whose reads are a subset — reproduces the same
 *     execution step by step (the file's own content is pinned separately
 *     by the cache key's content hash), so the stored diagnostics are
 *     exactly what a fresh sidecar lint would produce.
 *
 * A cross-file rule WITHOUT a collector here must be listed in
 * `UNBOUNDED_CROSS_FILE_RULE_IDS` — it then re-lints every file on every
 * scan (the sound fallback). `cross-file-rule-ids.test.ts` in
 * `@react-doctor/core` forces every `CROSS_FILE_RULE_IDS` entry into
 * exactly one of the two classifications.
 */

interface CrossFileDependencyCollectorInput {
  /** Absolute, forward-slash-normalized path of the file being fingerprinted. */
  readonly absoluteFilePath: string;
  readonly sourceText: string;
  /** oxc module record — the file's static import declarations. */
  readonly staticImports: ReadonlyArray<StaticImport>;
  /** Lazily materialized program (no parent references attached). */
  readonly getProgram: () => EsTreeNode;
  readonly markUncacheable: () => void;
}

type CrossFileDependencyCollector = (input: CrossFileDependencyCollectorInput) => void | false;

interface ImportEntryName {
  readonly source: string;
  readonly exportedName: string;
}

// Flattens the module record into (source, exportedName) pairs the resolver
// helpers accept: named entries keep their pre-rename name, default entries
// map to "default", namespace entries are dropped (every consumer rule's
// binding lookup returns null / no export name for a namespace import, so no
// rule follows them into another file). Type-only entries are kept as a safe
// dependency over-approximation even when a consuming rule rejects them.
const flattenImportEntries = (staticImports: ReadonlyArray<StaticImport>): ImportEntryName[] => {
  const flattened: ImportEntryName[] = [];
  for (const staticImport of staticImports) {
    for (const entry of staticImport.entries) {
      if (entry.importName.kind === "NamespaceObject") continue;
      const exportedName =
        entry.importName.kind === "Default" ? "default" : (entry.importName.name ?? null);
      if (exportedName === null) continue;
      flattened.push({ source: staticImport.moduleRequest.value, exportedName });
    }
  }
  return flattened;
};

// no-barrel-import reads, per relative runtime import: the resolution probe
// chain (`resolveRelativeImportPath` — extension candidates, package.json
// entries, index fallbacks), the resolved file's barrel classification, the
// nearest package.json (for the report's RN wording), and — when building the
// report message — the transitive barrel/re-export chain for each imported
// name. The rule stops probing after its first report (`didReportForFile`)
// and only follows the chain for the reported import; tracing EVERY relative
// import is the superset. Type-only entries are skipped exactly like the
// rule's `getRuntimeImportRequests`; a bare `import "./x"` has no entries and
// is skipped before any resolution, also mirroring the rule.
const collectNoBarrelImportDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
}) => {
  let didProbePackagePlatform = false;
  for (const staticImport of staticImports) {
    const source = staticImport.moduleRequest.value;
    if (!source.startsWith(".")) continue;
    const runtimeEntries = staticImport.entries.filter((entry) => !entry.isType);
    if (runtimeEntries.length === 0) continue;

    const resolvedImportPath = resolveRelativeImportPath(absoluteFilePath, source);
    if (!resolvedImportPath || !isBarrelIndexModule(resolvedImportPath)) continue;

    if (!didProbePackagePlatform) {
      didProbePackagePlatform = true;
      collectNearestManifestDependencies({ absoluteFilePath });
    }
    for (const entry of runtimeEntries) {
      const importedName = entry.importName.kind === "Default" ? "default" : entry.importName.name;
      if (importedName) resolveBarrelExportFilePath(resolvedImportPath, importedName);
    }
  }
};

// Framework gates can depend on where the package directory resolves.
const collectNearestManifestDependencies = ({
  absoluteFilePath,
}: Pick<CrossFileDependencyCollectorInput, "absoluteFilePath">): void => {
  const packageDirectory = findNearestPackageDirectory(absoluteFilePath);
  if (packageDirectory === null) return;
  recordExistenceProbe(packageDirectory);
  recordRealpathProbe(packageDirectory);
  readPackageManifest(packageDirectory);
};

// nextjs-missing-metadata probes the package gate and ancestor layouts for page files.
// The rule's in-file early-outs ("use client", an own metadata export) are
// deliberately NOT mirrored — always walking is the cheap superset (page
// files are few), at the cost of a spurious re-lint when a layout changes
// above a page that carries its own metadata.
const collectNextjsMissingMetadataDependencies: CrossFileDependencyCollector = (input) => {
  if (!PAGE_FILE_PATTERN.test(input.absoluteFilePath)) return;
  if (INTERNAL_PAGE_PATH_PATTERN.test(input.absoluteFilePath)) return;
  collectNearestManifestDependencies(input);
  hasAncestorMetadataLayout(input.absoluteFilePath);
};

// nextjs-no-use-search-params-without-suspense, for page/layout files, first
// probes the ancestor layouts for a Suspense boundary and — exactly like the
// rule — stops there when one is found. Otherwise it resolves imported
// components rendered as JSX through `resolveCrossFileFunctionExport`;
// tracing EVERY import entry (the rule's `collectImportedComponents` does not
// filter type-only specifiers, so neither does this) is the superset of the
// rendered-and-unwrapped subset the rule follows.
const collectNextjsSearchParamsDependencies: CrossFileDependencyCollector = (input) => {
  if (!PAGE_OR_LAYOUT_FILE_PATTERN.test(input.absoluteFilePath)) return;
  collectNearestManifestDependencies(input);
  if (hasAncestorSuspenseLayout(input.absoluteFilePath)) return;
  for (const entry of flattenImportEntries(input.staticImports)) {
    resolveCrossFileFunctionExport(input.absoluteFilePath, entry.source, entry.exportedName);
  }
};

const collectEffectValueHelperDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
}) => {
  readNearestPackageManifest(absoluteFilePath);
  for (const entry of flattenImportEntries(staticImports)) {
    resolveCrossFileFunctionExport(absoluteFilePath, entry.source, entry.exportedName);
  }
};

const collectEffectCleanupDependencies: CrossFileDependencyCollector = (input) => {
  collectEffectValueHelperDependencies(input);
  const imports = flattenImportEntries(input.staticImports);
  if (
    imports.some(
      ({ source, exportedName }) => source === "react-hook-form" && exportedName === "useForm",
    ) &&
    (input.sourceText.includes("watch") || input.sourceText.includes("\\"))
  ) {
    hasStockReactHookFormProvider(input.absoluteFilePath);
  }
  const reactImports = imports.filter(({ source }) => source === "react");
  if (imports.some((entry) => entry.source === "node:timers")) {
    hasConfiguredReactImportOverride(input.absoluteFilePath, "node:timers");
  }
  if (
    input.sourceText.includes("class") &&
    (input.sourceText.includes("watch") || input.sourceText.includes("\\")) &&
    reactImports.length > 0
  ) {
    hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
  }
  const usesReactEffect = reactImports.some(({ exportedName }) => exportedName === "useEffect");
  if (
    mayUseDeferredDocumentListener(input.sourceText) &&
    reactImports.some(
      ({ exportedName }) =>
        exportedName === "useEffect" ||
        exportedName === "useLayoutEffect" ||
        exportedName === "useInsertionEffect",
    )
  ) {
    hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
  }
  if (usesReactEffect) hasOrdinaryViteReactProvider(input.absoluteFilePath);
  if (
    mayUseConciseObserverCleanup(input.sourceText) &&
    flattenImportEntries(input.staticImports).some((entry) => entry.source === "react")
  ) {
    hasConfiguredReactJsxOverride(input.absoluteFilePath);
  }
  if (usesReactEffect && mayUseClosedFluentClassCleanup(input.sourceText)) {
    resolveStockFluentClassReactProvider(input.absoluteFilePath);
  }
  if (
    (usesReactEffect && mayUseSharedWindowTimeoutCleanup(input.sourceText)) ||
    ((mayUseClosedSetCleanup(input.sourceText) ||
      mayUseReturnedMemoListenerCleanup(input.sourceText) ||
      mayUsePrivateMappedTimeoutCleanup(input.sourceText) ||
      mayUsePushedNativeListenerCleanup(input.sourceText)) &&
      reactImports.length > 0)
  ) {
    hasAlternateReactHookProvider(input.absoluteFilePath);
  }
  if (
    mayUseReactStateProvider(input.sourceText) &&
    hasNamedReactCallbackRefImports(input.staticImports)
  ) {
    hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
    getSelectedReactJsxConfiguration(input.absoluteFilePath);
    hasConfiguredJsxRuntime(input.absoluteFilePath);
    hasStockInstalledReactJsxRuntime(input.absoluteFilePath);
  }
  for (const source of MOTION_SCROLL_IMPORT_SOURCES) {
    if (flattenImportEntries(input.staticImports).some((entry) => entry.source === source))
      hasStockMotionScrollProvider(input.absoluteFilePath, source);
  }
  if (usesReactEffect && mayUseSharedWindowTimeoutCleanup(input.sourceText)) {
    hasConfiguredReactHookOverride(input.absoluteFilePath);
  }
  if (
    !input.staticImports.some((entry) => entry.moduleRequest.value.startsWith(".")) ||
    (!(input.sourceText.includes("for") && input.sourceText.includes("of")) &&
      !(input.sourceText.includes("on") && input.sourceText.includes("off")) &&
      !input.sourceText.includes("\\u"))
  )
    return;
  const program = input.getProgram();
  attachParentReferences(program);
  const context = { scopes: analyzeScopes(program), filename: input.absoluteFilePath };
  walkAst(program, (node) => {
    if (isNodeOfType(node, "ForOfStatement"))
      isPrivateImportedPrimitiveIterable(stripParenExpression(node.right), context);
    if (isNodeOfType(node, "ArrowFunctionExpression"))
      collectPrivateFluentEventRegistrations(node, context);
  });
};

const collectImportedHostYieldDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
  getProgram,
}) => {
  if (!staticImports.some(({ moduleRequest }) => moduleRequest.value.startsWith("."))) return;
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (awaitNode) => {
    if (!isNodeOfType(awaitNode, "AwaitExpression")) return;
    isAwaitingImportedHostYield({ awaitNode, filename: absoluteFilePath, scopes });
  });
};

// All named Hook imports cover the selected listener subset; resolving React
// from each provider also captures that provider's own config and remap probes.
const collectImportedMemoizedHandlerDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
}) => {
  for (const entry of flattenImportEntries(staticImports)) {
    if (!isReactHookName(entry.exportedName)) continue;
    const provider = resolveCrossFileFunctionExportWithFilePath(
      absoluteFilePath,
      entry.source,
      entry.exportedName,
    );
    if (provider) resolveModulePath(provider.filePath, "react");
  }
};

const collectImportedInputProviderDependencies: CrossFileDependencyCollector = (input) => {
  const staticImports = input.staticImports.filter(
    ({ moduleRequest }) =>
      moduleRequest.value.startsWith("./") || moduleRequest.value.startsWith("../"),
  );
  if (staticImports.length === 0) return;
  collectImportedJsxComponentDependencies({
    absoluteFilePath: input.absoluteFilePath,
    staticImports,
    program: input.getProgram(),
    resolveComponent: (filename, source, exportedName) => {
      if (exportedName === "default") return;
      const resolved = resolveUniqueRelativeFileImportPath(filename, source, true);
      if (resolved) parseSourceFile(resolved);
    },
  });
};

const collectEffectInputProviderDependencies: CrossFileDependencyCollector = (input) => {
  collectEffectValueHelperDependencies(input);
  collectImportedInputProviderDependencies(input);
};

const collectEffectStateHistoryDependencies: CrossFileDependencyCollector = (input) => {
  if (!input.sourceText.includes("typeof")) return;
  const entries = flattenImportEntries(input.staticImports);
  const reactExports = new Set(
    entries.filter((entry) => entry.source === "react").map((entry) => entry.exportedName),
  );
  if (reactExports.has("useEffect") && reactExports.has("useState")) {
    const filename = input.absoluteFilePath;
    hasConfiguredReactImportOverride(filename, "react");
    hasAlternateInstalledReactProvider(filename);
    hasStockBatchedReactDomClient(filename);
  }
};

const collectDerivedStateEffectDependencies: CrossFileDependencyCollector = (input) => {
  collectEffectStateHistoryDependencies(input);
  collectEffectInputProviderDependencies(input);
  collectNativeEventWriterHostDependencies(input.getProgram(), input.absoluteFilePath);
};

const collectDerivedStateDependencies: CrossFileDependencyCollector = (input) => {
  collectDerivedStateEffectDependencies(input);
  if (flattenImportEntries(input.staticImports).some((entry) => entry.source === "twilio-video")) {
    hasSupportedTwilioVideoSnapshotApi(input.absoluteFilePath);
  }
};

const collectParentSnapshotProviderDependencies: CrossFileDependencyCollector = (input) => {
  const entries = flattenImportEntries(input.staticImports);
  if (!entries.some((entry) => entry.source === "react-dom/client")) return;
  hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
  hasConfiguredReactImportOverride(input.absoluteFilePath, "react-dom/client");
  const reactImports = entries.filter((entry) => entry.source === "react");
  if (
    reactImports.some((entry) => entry.exportedName === "useState") &&
    reactImports.some((entry) => entry.exportedName === "useEffect")
  ) {
    hasAlternateInstalledReactProvider(input.absoluteFilePath);
    hasAlternateInstalledReactProvider(input.absoluteFilePath, "react-dom");
  }
};

const collectPairedEmptyResetProviderDependencies: CrossFileDependencyCollector = (input) => {
  const entries = flattenImportEntries(input.staticImports);
  if (
    !entries.some(
      (entry) => entry.source === "react-dom/client" && entry.exportedName === "createRoot",
    )
  ) {
    return;
  }
  const reactNames = new Set(
    entries.filter((entry) => entry.source === "react").map((entry) => entry.exportedName),
  );
  if (["useEffect", "useMemo", "useState"].every((name) => reactNames.has(name))) {
    hasStockBatchedReactDomClient(input.absoluteFilePath);
  }
};

const collectSlateCurrentFocusDependencies: CrossFileDependencyCollector = (input) => {
  collectEffectValueHelperDependencies(input);
  const program = input.getProgram();
  let scopes: ScopeAnalysis | undefined;
  walkAst(program, (node) => {
    if (!isNodeOfType(node, "CallExpression") || node.optional) return;
    const member = node.callee;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      member.computed ||
      member.optional ||
      !isNodeOfType(member.object, "Identifier") ||
      !isNodeOfType(member.property, "Identifier") ||
      member.property.name !== "isFocused"
    )
      return;
    if (!scopes) {
      attachParentReferences(program);
      scopes = analyzeScopes(program);
    }
    isSlateCurrentFocusProvider({ filename: input.absoluteFilePath, scopes }, member.object);
  });
};

const collectInheritedStringTokenDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  getProgram,
}) => {
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  let dependsOnProjectGraph = false;
  walkAst(program, (node) => {
    if (dependsOnProjectGraph) return false;
    if (!isNodeOfType(node, "CallExpression")) return;
    if (getClosedJsonSnapshotLeaf({ iteratorCall: node, scopes, hasAntdComponentRole: true })) {
      dependsOnProjectGraph = true;
      return false;
    }
    const method = stripParenExpression(node.callee);
    const callback = node.arguments[0];
    if (
      isNodeOfType(method, "MemberExpression") &&
      getStaticPropertyName(method) === "map" &&
      isNodeOfType(callback, "ArrowFunctionExpression") &&
      callback.params.length === 2 &&
      isNodeOfType(stripParenExpression(callback.body), "ConditionalExpression")
    ) {
      const split = stripParenExpression(method.object);
      if (
        isNodeOfType(split, "CallExpression") &&
        isNodeOfType(split.callee, "MemberExpression") &&
        getStaticPropertyName(split.callee) === "split" &&
        isNodeOfType(split.arguments[0], "Identifier")
      ) {
        dependsOnProjectGraph = true;
        return false;
      }
    }
    isInheritedStringTokenReceiver(node, absoluteFilePath, scopes);
  });
  if (dependsOnProjectGraph) return false;
};

const collectNativeIframeReadinessDependencies: CrossFileDependencyCollector = (input) => {
  collectSlateCurrentFocusDependencies(input);
  const program = input.getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (isNodeOfType(node, "CallExpression"))
      hasNativeIframeReadinessConsumption(node, {
        filename: input.absoluteFilePath,
        scopes,
        sourceText: input.sourceText,
      });
  });
};

const collectPropChangeStateDependencies: CrossFileDependencyCollector = (input) => {
  const program = input.getProgram();
  const probedSources = new Set<string>();
  let scopes: ScopeAnalysis | undefined;
  walkAst(program, (node) => {
    if (
      !isNodeOfType(node, "VariableDeclarator") ||
      !isNodeOfType(node.id, "ObjectPattern") ||
      !isNodeOfType(node.init, "CallExpression") ||
      !isNodeOfType(node.init.callee, "Identifier") ||
      !isReactHookName(node.init.callee.name)
    )
      return;
    if (!scopes) {
      attachParentReferences(program);
      scopes = analyzeScopes(program);
    }
    const imported = resolveImportedApiReference(node.init.callee, scopes);
    if (
      !imported?.importedName ||
      (!imported.source.startsWith("./") && !imported.source.startsWith("../")) ||
      probedSources.has(imported.source)
    )
      return;
    probedSources.add(imported.source);
    resolveUnambiguousViteImportPath(input.absoluteFilePath, imported.source);
  });
};

const collectImportedHookDependencies: CrossFileDependencyCollector = (input) => {
  const { absoluteFilePath, getProgram, markUncacheable } = input;
  collectParentSnapshotProviderDependencies(input);
  if (normalizeFilename(absoluteFilePath).endsWith("/browser.api.js")) {
    readNearestPackageManifest(absoluteFilePath);
  }
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  findNextPagesDefaultComponent({ program, filename: absoluteFilePath, getScopes: () => scopes });
  collectTanstackFormRenderFunctions(program, scopes, absoluteFilePath);
  let probeFactoryRootProvider = flattenImportEntries(input.staticImports).some(
    (entry) => entry.source === "react-dom/client" && entry.exportedName === "createRoot",
  );
  walkAst(program, (node) => {
    if (probeFactoryRootProvider && hasPrivateFactoryReturnedReactDomRenderProps(node, scopes)) {
      probeFactoryRootProvider = false;
      // The selected build also depends on process and launcher inputs that
      // the filesystem-only sidecar probe format cannot fingerprint.
      markUncacheable();
    }
    if (isNodeOfType(node, "ArrowFunctionExpression")) {
      getServiceHookFieldName(node, scopes, absoluteFilePath);
    }
    if (!isNodeOfType(node, "CallExpression")) return;
    if (isNodeOfType(node.callee, "Identifier") && /^use[A-Z0-9]/.test(node.callee.name)) {
      const enclosing = findEnclosingFunction(node);
      if (enclosing)
        isImportedHttpMiddlewareAdapter(node, enclosing, { filename: absoluteFilePath, scopes });
    }

    isImportedSupabaseServerClientFactory(node, { filename: absoluteFilePath, scopes });
    isCommonJsStringUtilityCall(absoluteFilePath, node, scopes, markUncacheable);
    resolveServiceHookInvocation(node, absoluteFilePath, scopes);
    const imported = resolveImportedApiReference(node.callee, scopes);
    if (!imported?.importedName || !imported.source.startsWith(".")) return;
    resolveCrossFileFunctionExport(absoluteFilePath, imported.source, imported.importedName);
  });
};

const collectFrozenLiteralDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
}) => {
  for (const entry of flattenImportEntries(staticImports)) {
    if (!entry.source.startsWith(".")) continue;
    const providerPath = resolveRelativeImportPath(absoluteFilePath, entry.source);
    if (providerPath) parseSourceFile(providerPath);
  }
};

const collectImportedValueDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
}) => {
  for (const entry of flattenImportEntries(staticImports)) {
    resolveCrossFileValueExportWithFilePath(absoluteFilePath, entry.source, entry.exportedName);
  }
};

const collectRuntimeStaticDependencyGraph = (
  program: EsTreeNode,
  filePath: string,
  minimumDepthByFilePath: Map<string, number>,
  depth: number,
): void => {
  const previousDepth = minimumDepthByFilePath.get(filePath);
  if (previousDepth !== undefined && previousDepth <= depth) return;
  minimumDepthByFilePath.set(filePath, depth);
  for (const statement of (program as { body?: ReadonlyArray<EsTreeNode> }).body ?? []) {
    const dependencySource = getRuntimeStaticDependencySource(statement);
    if (!dependencySource) continue;
    const dependencyFilePath = resolveModulePath(filePath, dependencySource);
    if (!dependencyFilePath) continue;
    if (depth >= DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH) continue;
    const dependencyDepth = depth + 1;
    const previousDependencyDepth = minimumDepthByFilePath.get(dependencyFilePath);
    if (previousDependencyDepth !== undefined && previousDependencyDepth <= dependencyDepth) {
      continue;
    }
    const dependencyProgram = parseSourceFile(dependencyFilePath);
    if (!dependencyProgram) {
      minimumDepthByFilePath.set(dependencyFilePath, dependencyDepth);
      continue;
    }
    collectRuntimeStaticDependencyGraph(
      dependencyProgram,
      dependencyFilePath,
      minimumDepthByFilePath,
      dependencyDepth,
    );
  }
};

// The Day.js mutability proof can follow a full factory-wrapper chain, then a
// fresh full configuration chain from every wrapper it reaches.
const collectStateUpdaterDependencies: CrossFileDependencyCollector = (input) => {
  const program = input.getProgram();
  let mayUseDayjsImmutableMethod = false;
  let mayUseStateUpdater = false;
  let scopes: ScopeAnalysis | undefined;
  walkAst(program, (node) => {
    if (mayUseDayjsImmutableMethod && mayUseStateUpdater) return false;
    if (
      !mayUseStateUpdater &&
      isNodeOfType(node, "VariableDeclarator") &&
      isNodeOfType(node.id, "ArrayPattern") &&
      isNodeOfType(node.init, "CallExpression")
    ) {
      if (!scopes) {
        attachParentReferences(program);
        scopes = analyzeScopes(program);
      }
      mayUseStateUpdater = isReactApiCall(node.init, "useState", scopes, {
        resolveNamedAliases: true,
      });
    }
    if (mayUseDayjsImmutableMethod || !isNodeOfType(node, "CallExpression")) return;
    const callee = stripParenExpression(node.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return;
    const methodName = getStaticPropertyName(callee);
    mayUseDayjsImmutableMethod = methodName === "add" || methodName === "set";
  });
  if (mayUseStateUpdater) {
    resolveTsconfigAliasPath(input.absoluteFilePath, "react");
    const entries = flattenImportEntries(input.staticImports);
    if (
      entries.some((entry) => entry.source === "react" && entry.exportedName === "useState") &&
      entries.some(
        (entry) => entry.source === "react-dom/client" && entry.exportedName === "createRoot",
      )
    ) {
      hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
      hasStockBatchedReactDomClient(input.absoluteFilePath);
    }
    for (const entry of entries) {
      const resolved = resolveCrossFileValueExportWithFilePath(
        input.absoluteFilePath,
        entry.source,
        entry.exportedName,
      );
      if (
        resolved &&
        entry.source.startsWith(".") &&
        isFunctionLike(resolved.exportedNode) &&
        resolveUniqueRelativeFileImportPath(input.absoluteFilePath, entry.source, true) ===
          resolved.filePath
      ) {
        resolveTsconfigAliasPath(resolved.filePath, "react");
      }
    }
  } else {
    collectImportedValueDependencies(input);
  }
  if (!mayUseDayjsImmutableMethod) return;
  collectRuntimeStaticDependencyGraph(program, input.absoluteFilePath, new Map(), 0);
};

const collectBrowserGuardDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
}) => {
  for (const entry of flattenImportEntries(staticImports)) {
    resolveCrossFileExport(absoluteFilePath, entry.source, entry.exportedName);
  }
};

const collectNoAdjustStateDependencies: CrossFileDependencyCollector = (input) => {
  // Native attachment checks depend on path identity as well as file existence and content.
  // The sidecar fingerprint cannot express path identity. Re-lint potential users on every scan.
  if (mayUseNativeOffsetMeasurementReset(input.sourceText)) return false;
  const program = input.getProgram();
  if (mayReadNativeMeasurementGraph(program)) return false;
  collectEffectInputProviderDependencies(input);
  collectPropChangeStateDependencies(input);
  if (
    !input.sourceText.includes("\\u") &&
    !(input.sourceText.includes("useState") && input.sourceText.includes("useRef"))
  )
    return;
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  const context = { scopes, filename: input.absoluteFilePath };
  walkAst(program, (node) => {
    if (isNodeOfType(node, "CallExpression")) isOmittedPrivateNullStateIdentityWrite(node, context);
  });
};

const flattenProgramImportEntries = (program: EsTreeNode): ImportEntryName[] => {
  const entries: ImportEntryName[] = [];
  for (const statement of (program as { body?: ReadonlyArray<EsTreeNode> }).body ?? []) {
    if (statement.type !== "ImportDeclaration") continue;
    const source = (statement as { source?: { value?: unknown } }).source?.value;
    if (typeof source !== "string") continue;
    for (const specifier of (statement as { specifiers?: ReadonlyArray<EsTreeNode> }).specifiers ??
      []) {
      if (specifier.type === "ImportDefaultSpecifier") {
        entries.push({ source, exportedName: "default" });
      } else if (specifier.type === "ImportSpecifier") {
        const imported = (specifier as { imported?: { name?: unknown; value?: unknown } }).imported;
        let exportedName: string | null = null;
        if (typeof imported?.name === "string") {
          exportedName = imported.name;
        } else if (typeof imported?.value === "string") {
          exportedName = imported.value;
        }
        if (exportedName) entries.push({ source, exportedName });
      }
    }
  }
  return entries;
};

const collectFunctionExportDependencies = (
  { absoluteFilePath, staticImports }: CrossFileDependencyCollectorInput,
  maximumForwardDepth: number,
  shouldTraverseResolvedExport: (resolved: ResolvedCrossFileValueExport) => boolean = () => true,
  shouldTraverseFilePath: (filePath: string) => boolean = () => true,
): void => {
  const greatestTraversedDepthByFilePath = new Map<string, number>();

  const collectProgramDependencies = (
    filePath: string,
    program: EsTreeNode,
    remainingDepth: number,
  ): void => {
    const previousDepth = greatestTraversedDepthByFilePath.get(filePath) ?? -1;
    if (previousDepth >= remainingDepth) return;
    greatestTraversedDepthByFilePath.set(filePath, remainingDepth);

    for (const entry of flattenProgramImportEntries(program)) {
      const resolved = resolveCrossFileValueExportWithFilePath(
        filePath,
        entry.source,
        entry.exportedName,
      );
      if (
        !resolved ||
        remainingDepth === 0 ||
        !shouldTraverseResolvedExport(resolved) ||
        !shouldTraverseFilePath(resolved.filePath)
      ) {
        continue;
      }
      collectProgramDependencies(resolved.filePath, resolved.programNode, remainingDepth - 1);
    }
  };

  for (const entry of flattenImportEntries(staticImports)) {
    const resolved = resolveCrossFileValueExportWithFilePath(
      absoluteFilePath,
      entry.source,
      entry.exportedName,
    );
    if (
      !resolved ||
      !shouldTraverseResolvedExport(resolved) ||
      !shouldTraverseFilePath(resolved.filePath)
    ) {
      continue;
    }
    collectProgramDependencies(resolved.filePath, resolved.programNode, maximumForwardDepth);
  }
};

const collectSequentialAwaitDependencies: CrossFileDependencyCollector = (input) => {
  const program = input.getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (!isNodeOfType(node, "BlockStatement")) return;
    for (const [index, statement] of node.body.entries()) {
      const next = node.body[index + 1];
      if (
        !isNodeOfType(statement, "VariableDeclaration") ||
        !isNodeOfType(next, "VariableDeclaration")
      )
        continue;
      awaitedStatementsMayShareWork(statement, next, scopes, input.absoluteFilePath);
    }
  });
};

const collectForwardedHookDependencies: CrossFileDependencyCollector = (input) => {
  collectFunctionExportDependencies(input, CUSTOM_HOOK_DEPENDENCY_FORWARD_DEPTH);
  collectImportedValueDependencies(input);
  resolvePackageVersion(input.absoluteFilePath, "@xstate/react");
  if (
    input.staticImports.some(
      (entry) =>
        entry.moduleRequest.value === LODASH_DEBOUNCE_SUBPATH &&
        entry.entries.some(({ importName }) => importName.kind === "Default"),
    )
  ) {
    hasCanonicalLodashDebounceProvider(input.absoluteFilePath);
  }
  const imports = flattenImportEntries(input.staticImports);
  const mayUseImportedHookMembers = imports.some(
    ({ source, exportedName }) => source.startsWith(".") && HOOK_NAME_PATTERN.test(exportedName),
  );
  const mayUseDeferredMemo = imports.some(
    ({ source, exportedName }) => source === "react" && exportedName === "useMemo",
  );
  if (!mayUseImportedHookMembers && !mayUseDeferredMemo) return;
  const program = input.getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (mayUseDeferredMemo && isNodeOfType(node, "CallExpression"))
      findDeferredBooleanMemoGuard(node, input.absoluteFilePath, scopes);
    if (!mayUseImportedHookMembers || !isNodeOfType(node, "VariableDeclarator")) return;
    const bindings = isNodeOfType(node.id, "Identifier")
      ? [node.id]
      : isNodeOfType(node.id, "ObjectPattern")
        ? node.id.properties.flatMap((property) =>
            isNodeOfType(property, "Property") && isNodeOfType(property.value, "Identifier")
              ? [property.value]
              : [],
          )
        : [];
    for (const binding of bindings) {
      const symbol = scopes.symbolFor(binding);
      if (symbol)
        getStableImportedHookMemberKeys({
          symbol,
          scopes,
          filename: input.absoluteFilePath,
          markUncacheable: input.markUncacheable,
        });
    }
  });
};

const collectPropTypesObjectValidatorDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
  getProgram,
}) => {
  if (!staticImports.some((entry) => entry.moduleRequest.value === "prop-types")) return;
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  const cfg = analyzeControlFlow(program);
  walkAst(program, (node) => {
    if (!isNodeOfType(node, "Identifier") || node.name !== "Object") return;
    isPropTypesObjectValidatorReference(node, { scopes, cfg, filename: absoluteFilePath });
  });
};

const getPossibleTsupMemoConfigs = (filename: string, source: string): readonly string[] =>
  filename.endsWith(".tsx") && (source.includes("useMemo") || source.includes("\\u"))
    ? getSourceRootCompilerConfigs(filename, "tsup.config.ts")
    : [];

const collectExhaustiveDepsDependencies: CrossFileDependencyCollector = (input) => {
  for (const config of getPossibleTsupMemoConfigs(input.absoluteFilePath, input.sourceText)) {
    recordExistenceProbe(config);
  }
  collectForwardedHookDependencies(input);
  const reactImports = flattenImportEntries(input.staticImports).filter(
    (entry) => entry.source === "react",
  );
  if (
    (reactImports.some((entry) => entry.exportedName === "useRef") &&
      reactImports.some((entry) => entry.exportedName === "useCallback")) ||
    (mayUseTokenizedStringDependency(input.sourceText) && reactImports.length > 0)
  ) {
    hasOrdinaryReactResolution(input.absoluteFilePath);
  }
  if (
    mayUseMemoRefGetterProvider(input.sourceText) &&
    hasNamedMemoRefGetterImports(input.staticImports)
  ) {
    hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
    hasAlternateInstalledReactProvider(input.absoluteFilePath);
  }
  if (mayUseGuardedRefCallback(input.sourceText) && reactImports.length > 0) {
    hasConfiguredReactHookOverride(input.absoluteFilePath);
  }
  if (
    mayUseNativeSearchParamsMemo(input.sourceText) &&
    reactImports.some(({ exportedName }) => exportedName === "useMemo")
  ) {
    hasConfiguredReactImportOverride(input.absoluteFilePath, "react");
    hasAlternateInstalledReactProvider(input.absoluteFilePath);
  }
  const couldUseEffect = input.sourceText.includes("useEffect") || input.sourceText.includes("\\u");
  if (!couldUseEffect && !input.sourceText.includes("useCallback")) return;
  const program = input.getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  if (couldUseEffect)
    collectDisabledTerminalGuardDependencies(program, scopes, input.absoluteFilePath);
  collectGuardedRecordCaptureDependencies(program, scopes, input.absoluteFilePath);
};

const collectMemoDefaultDependencies: CrossFileDependencyCollector = (input) => {
  collectForwardedHookDependencies(input);
  if (
    !flattenImportEntries(input.staticImports).some(
      (entry) => entry.source.startsWith(".") && entry.exportedName === "default",
    )
  )
    return;
  let hasEmptyObjectDefault = false;
  walkAst(input.getProgram(), (node) => {
    if (
      isNodeOfType(node, "AssignmentPattern") &&
      isNodeOfType(node.right, "ObjectExpression") &&
      node.right.properties.length === 0
    )
      hasEmptyObjectDefault = true;
  });
  if (hasEmptyObjectDefault) return false;
};

const collectCreateRefDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  sourceText,
  getProgram,
}) => {
  if (!sourceText.includes("createRef") && !sourceText.includes("\\u")) return;
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (
      !isNodeOfType(node, "CallExpression") ||
      !isReactApiCall(node, "createRef", scopes, {
        allowGlobalReactNamespace: true,
        allowUnboundBareCalls: true,
        resolveNamedAliases: true,
      })
    ) {
      return;
    }
    isCreateRefResultWriteOnly(node, absoluteFilePath, scopes);
  });
};

// no-mutating-reducer-state only reads another file when a `useReducer`
// call's reducer argument resolves to an imported binding, and the call must
// be wired to a react import: either a named `useReducer` import (any alias —
// the module record's cooked names see through every escape) or a member call
// on a react default/namespace import. The member form's `useReducer`
// property can only hide behind a `\u` identifier escape, so the lexical
// gate below is a sound superset for it. Gated-in files walk the AST for the
// statically matchable call shapes and trace the resolution of every import
// entry used as a reducer argument — a superset of what the rule follows
// (the rule additionally abstains when a local binding shadows the import).
const collectMutatingReducerDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  sourceText,
  staticImports,
  getProgram,
}) => {
  const namedUseReducerLocals = new Set<string>();
  const reactObjectLocals = new Set<string>();
  for (const staticImport of staticImports) {
    if (staticImport.moduleRequest.value !== "react") continue;
    for (const entry of staticImport.entries) {
      const { importName } = entry;
      if (importName.kind === "Name" && importName.name === "useReducer") {
        namedUseReducerLocals.add(entry.localName.value);
      } else if (importName.kind === "Default" || importName.kind === "NamespaceObject") {
        reactObjectLocals.add(entry.localName.value);
      }
    }
  }
  const mayCallUseReducer =
    namedUseReducerLocals.size > 0 ||
    (reactObjectLocals.size > 0 &&
      (sourceText.includes("useReducer") || sourceText.includes("\\u")));
  if (!mayCallUseReducer) return;
  const program = getProgram();

  const identifierName = (node: EsTreeNode | null | undefined): string | null => {
    if (node?.type !== "Identifier") return null;
    const { name } = node as { name?: unknown };
    return typeof name === "string" ? name : null;
  };
  // Mirrors the rule's `isCallToImportedReactUseReducer` shapes: a named
  // useReducer local, or `<reactObject>.useReducer` (computed members with an
  // Identifier property match the rule too, so no `computed` check here).
  const isUseReducerCallee = (callee: EsTreeNode): boolean => {
    const calleeName = identifierName(callee);
    if (calleeName !== null) return namedUseReducerLocals.has(calleeName);
    if (callee.type !== "MemberExpression") return false;
    const member = callee as { object?: EsTreeNode; property?: EsTreeNode };
    const objectName = identifierName(member.object);
    return (
      objectName !== null &&
      reactObjectLocals.has(objectName) &&
      identifierName(member.property) === "useReducer"
    );
  };

  const reducerArgumentNames = new Set<string>();
  walkAst(program, (node) => {
    if (node.type !== "CallExpression") return;
    const call = node as { callee?: EsTreeNode; arguments?: ReadonlyArray<EsTreeNode> };
    if (!call.callee || !isUseReducerCallee(call.callee)) return;
    const reducerArgument = call.arguments?.[0];
    if (!reducerArgument) return;
    const argumentName = identifierName(stripParenExpression(reducerArgument));
    if (argumentName !== null) reducerArgumentNames.add(argumentName);
  });
  if (reducerArgumentNames.size === 0) return;

  for (const staticImport of staticImports) {
    for (const entry of staticImport.entries) {
      if (entry.importName.kind === "NamespaceObject") continue;
      if (!reducerArgumentNames.has(entry.localName.value)) continue;
      const exportedName = entry.importName.kind === "Default" ? "default" : entry.importName.name;
      if (exportedName) {
        resolveCrossFileFunctionExport(
          absoluteFilePath,
          staticImport.moduleRequest.value,
          exportedName,
        );
      }
    }
  }
};

// rn-no-raw-text reads other files two ways: the package-platform gate
// (`wrapReactNativeRule` + the rule's own RN checks — probed on EVERY file
// the rule is enabled for) and `resolveImportedComponentForwarding` for JSX
// element names bound to non-namespace imports. Resolving every imported
// name that appears as a JSX boundary name — without the rule's raw-text /
// text-component-name gates — is the superset of the elements the rule
// actually resolves.
const collectRnNoRawTextDependencies: CrossFileDependencyCollector = (input) => {
  collectNearestManifestDependencies(input);
  collectImportedJsxComponentDependencies({
    absoluteFilePath: input.absoluteFilePath,
    staticImports: input.staticImports,
    program: input.getProgram(),
  });
};

// The fixed ordinal renderer exception can resolve only the bare React
// specifier, and only for a direct named memo import. Skip the in-file
// renderer shape checks so the collector covers every possible resolution.
const collectNoArrayIndexAsKeyDependencies: CrossFileDependencyCollector = (input) => {
  if (input.staticImports.some((entry) => entry.moduleRequest.value === "embla-carousel-react")) {
    return false;
  }
  collectInheritedStringTokenDependencies(input);
  const { absoluteFilePath, staticImports, sourceText } = input;
  if (mayNeedJsxRuntimeConfiguration(sourceText)) hasConfiguredJsxRuntime(absoluteFilePath);
  if (mayUseFixedLiteralJsxReduction(sourceText)) resolveStockReactJsxDialect(absoluteFilePath);
  const hasReactMemoImport = staticImports.some(
    ({ moduleRequest, entries }) =>
      moduleRequest.value === "react" &&
      entries.some(({ importName }) => importName.name === "memo"),
  );
  if (hasReactMemoImport) resolveModulePath(absoluteFilePath, "react");
  for (const entry of flattenImportEntries(staticImports)) {
    if (entry.exportedName === "useSyncExternalStore") {
      isSupportedExternalStoreProvider(absoluteFilePath, entry.source);
    }
  }
};

const collectJsxScopeDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  sourceText,
}) => {
  if (hasAutomaticTypeScriptJsxPragma(sourceText)) resolveDirectTypeScriptJsxRoot(absoluteFilePath);
  if (!absoluteFilePath.endsWith(".jsx")) return;
  let directory = dirname(absoluteFilePath);
  while (dirname(directory) !== directory) {
    const parent = dirname(directory);
    if (
      basename(directory).toLowerCase() === "renderer" &&
      basename(parent).toLowerCase() === "src"
    ) {
      const config = normalizeFilename(join(dirname(parent), "electron.vite.config.mjs"));
      recordExistenceProbe(config);
      if (lstatSync(config, { throwIfNoEntry: false }) !== undefined) return false;
    }
    directory = parent;
  }
};

const collectHydrationBrowserGuardDependencies: CrossFileDependencyCollector = (input) => {
  collectNearestManifestDependencies(input);
  collectBrowserGuardDependencies(input);
};

const collectBrowserRenderGuardDependencies: CrossFileDependencyCollector = (input) => {
  collectNearestManifestDependencies(input);
  const sources = new Set(flattenImportEntries(input.staticImports).map((entry) => entry.source));
  for (const source of sources) {
    const importedFile = resolveUniqueDirectModulePath(input.absoluteFilePath, source);
    if (importedFile) parseSourceFile(importedFile);
  }
  collectFunctionExportDependencies(
    input,
    Number.POSITIVE_INFINITY,
    (resolved) => isFunctionLike(resolved.exportedNode),
    (filePath) => !filePath.split(/[\\/]/).includes("node_modules"),
  );
};

// rn-no-legacy-shadow-styles / rn-style-prefer-boxshadow gate on
// `isLegacyArchReactNativeFile`, which reads the nearest manifest plus
// `android/gradle.properties` and the Expo app-config files. The helper
// records its own probe set (`recordFilesystemProbes`), so re-running it is
// the exact dependency collection.
const collectLegacyArchDependencies: CrossFileDependencyCollector = (input) => {
  collectNearestManifestDependencies(input);
  isLegacyArchReactNativeFile(input.absoluteFilePath);
};

const collectReactNativeVersionDependencies: CrossFileDependencyCollector = (input) => {
  collectNearestManifestDependencies(input);
  resolvePackageVersion(input.absoluteFilePath, "react-native");
};

const collectInkVersionDependencies: CrossFileDependencyCollector = ({ absoluteFilePath }) => {
  resolveInkVersion(absoluteFilePath);
};

// ink-no-raw-text also reads imported JSX wrapper implementations. Resolving
// every imported JSX name is a safe superset of the wrappers the rule follows.
const collectInkNoRawTextDependencies: CrossFileDependencyCollector = (input) => {
  collectInkVersionDependencies(input);
  collectImportedJsxComponentDependencies({
    absoluteFilePath: input.absoluteFilePath,
    staticImports: input.staticImports,
    program: input.getProgram(),
  });
};

const collectOidcUserManagerDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  getProgram,
}) => {
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (isNodeOfType(node, "CallExpression")) {
      isRejectableOidcUserManagerCall(node, { filename: absoluteFilePath, scopes });
    }
  });
};

const collectExpoImageDependencies: CrossFileDependencyCollector = (input) => {
  collectNearestManifestDependencies(input);
  for (const staticImport of input.staticImports) {
    resolveModulePath(input.absoluteFilePath, staticImport.moduleRequest.value);
  }
  collectImportedValueDependencies(input);
};

const collectRefCurrentDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  sourceText,
  getProgram,
}) => {
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (!isNodeOfType(node, "AssignmentExpression")) return;
    const refSymbol = resolveReactRefSymbol(node.left, scopes);
    if (refSymbol) {
      isTypedReduxStoreFactoryInitialization(node.right, refSymbol, {
        filename: absoluteFilePath,
        scopes,
        sourceCode: { getText: () => sourceText },
      });
    }
  });
  collectRefCurrentInRenderDependencies(program, {
    scopes,
    filename: absoluteFilePath,
    sourceCode: { getText: () => sourceText },
  });
};

const collectStencilJsxDependencies: CrossFileDependencyCollector = ({
  staticImports,
  getProgram,
}) => {
  let hasComponent = false;
  let hasFactory = false;
  for (const { moduleRequest, entries } of staticImports) {
    if (moduleRequest.value !== STENCIL_CORE_PACKAGE) continue;
    for (const { importName, localName, isType } of entries) {
      if (isType || importName.name !== localName.value) continue;
      hasComponent ||= localName.value === "Component";
      hasFactory ||= localName.value === "h";
    }
  }
  if (!hasComponent || !hasFactory) return;
  let hasComponentDecorator = false;
  walkAst(getProgram(), (node) => {
    if (hasComponentDecorator) return false;
    if (
      isNodeOfType(node, "Decorator") &&
      isNodeOfType(node.expression, "CallExpression") &&
      isNodeOfType(node.expression.callee, "Identifier") &&
      node.expression.callee.name === "Component"
    ) {
      hasComponentDecorator = true;
    }
  });
  // A new named config can change ownership without touching any known config path.
  if (hasComponentDecorator) return false;
};

const collectClassWindowListenerDependencies: CrossFileDependencyCollector = (input) => {
  collectImportedValueDependencies(input);
  const { absoluteFilePath, sourceText, staticImports, getProgram } = input;
  if (
    !sourceText.includes("addEventListener") &&
    !sourceText.includes("removeEventListener") &&
    !sourceText.includes("\\u")
  )
    return;
  if (
    !staticImports.some(
      ({ moduleRequest, entries }) =>
        (moduleRequest.value.startsWith("./") || moduleRequest.value.startsWith("../")) &&
        entries.some(({ importName }) => importName.kind === "Default"),
    )
  )
    return;
  const program = getProgram();
  attachParentReferences(program);
  const scopes = analyzeScopes(program);
  walkAst(program, (node) => {
    if (isNodeOfType(node, "CallExpression"))
      getImportedWindowListenerReceiverKey(node, absoluteFilePath, scopes);
  });
};

const getPossibleViteKeyboardConfigs = (filename: string, source: string): readonly string[] =>
  filename.endsWith(".ts") && (source.includes("useEffect") || source.includes("\\u"))
    ? getSourceRootCompilerConfigs(filename, "vite.config.mts")
    : [];

const collectLiveStateDependencies: CrossFileDependencyCollector = (input) => {
  for (const config of getPossibleViteKeyboardConfigs(input.absoluteFilePath, input.sourceText)) {
    recordExistenceProbe(config);
  }
};

const collectIdentityUpdaterProviderDependencies: CrossFileDependencyCollector = ({
  absoluteFilePath,
  staticImports,
  getProgram,
}) => {
  if (!hasNamedReactStateImport(staticImports)) return;
  const program = getProgram();
  attachParentReferences(program);
  let scopes: ScopeAnalysis | undefined;
  let hasIdentityUpdater = false;
  walkAst(program, (node) => {
    if (hasIdentityUpdater) return false;
    if (!isNodeOfType(node, "CallExpression") || node.arguments.length !== 1) return;
    scopes ??= analyzeScopes(program);
    hasIdentityUpdater = isPureIdentityReactStateUpdate(node, scopes);
  });
  if (!hasIdentityUpdater) return;
  hasConfiguredReactImportOverride(absoluteFilePath, "react");
  hasAlternateInstalledReactProvider(absoluteFilePath);
};

export const CROSS_FILE_DEPENDENCY_COLLECTORS: ReadonlyMap<string, CrossFileDependencyCollector> =
  new Map([
    ...INK_RULE_IDS.map((ruleId): [string, CrossFileDependencyCollector] => [
      ruleId,
      collectInkVersionDependencies,
    ]),
    ["ink-no-raw-text", collectInkNoRawTextDependencies],
    ["advanced-event-handler-refs", collectImportedMemoizedHandlerDependencies],
    ["async-await-in-loop", collectImportedHostYieldDependencies],
    ["client-passive-event-listeners", collectEffectValueHelperDependencies],
    [
      "class-component-missing-component-will-unmount-teardown",
      collectClassWindowListenerDependencies,
    ],
    ["effect-needs-cleanup", collectEffectCleanupDependencies],
    [
      "no-effect-chain",
      (input) => {
        collectIdentityUpdaterProviderDependencies(input);
        collectPairedEmptyResetProviderDependencies(input);
      },
    ],
    ["effect-observer-needs-disconnect", collectEffectValueHelperDependencies],
    ["effect-listener-cleanup-reference-mismatch", collectEffectValueHelperDependencies],
    ["no-prop-callback-in-effect", collectParentSnapshotProviderDependencies],
    ["exhaustive-deps", collectExhaustiveDepsDependencies],
    ["rules-of-hooks", collectImportedHookDependencies],
    ["hook-use-state", collectPropTypesObjectValidatorDependencies],
    ["no-ref-current-in-render", collectRefCurrentDependencies],
    ["no-promise-then-side-effect-in-effect-without-catch", collectOidcUserManagerDependencies],
    [
      "no-pass-data-to-parent",
      ({ sourceText, staticImports, getProgram }) => {
        if (
          !mayUseOwnedStockEditorHandoff(sourceText) ||
          !staticImports.some(
            ({ moduleRequest, entries }) =>
              moduleRequest.value === "easymde" &&
              entries.some(({ importName, isType }) => !isType && importName.kind === "Default"),
          )
        )
          return;
        const program = getProgram();
        attachParentReferences(program);
        // The worker observes the live provider when it proves this handoff.
        // Keep such results out of the cache until that observation is pinned.
        if (hasPotentialOwnedStockEditorHandoff(program, analyzeScopes(program))) return false;
      },
    ],
    ["no-pass-live-state-to-parent", collectLiveStateDependencies],
    ["no-barrel-import", collectNoBarrelImportDependencies],
    ["nextjs-async-dynamic-api-not-awaited", collectNearestManifestDependencies],
    ["nextjs-missing-metadata", collectNextjsMissingMetadataDependencies],
    ["nextjs-no-use-search-params-without-suspense", collectNextjsSearchParamsDependencies],
    ["no-array-index-as-key", collectNoArrayIndexAsKeyDependencies],
    ["no-dynamic-import-path", collectNearestManifestDependencies],
    ["no-full-lodash-import", collectNearestManifestDependencies],
    ["no-hydration-branch-on-browser-global", collectHydrationBrowserGuardDependencies],
    ["no-indeterminate-attribute", collectNearestManifestDependencies],
    [
      "no-unknown-property",
      (input) => {
        if (collectStencilJsxDependencies(input) === false) return false;
        if (!input.sourceText.includes("class")) return;
        const program = input.getProgram();
        // The collector over-approximates the pragma and capability checks.
        if (
          isNodeOfType(program, "Program") &&
          collectJsxRuntimeImports(program).hasPreactRuntime
        ) {
          hasPreactJsxConfig(input.absoluteFilePath);
        }
      },
    ],
    ["no-locale-format-in-render", collectNearestManifestDependencies],
    ["no-match-media-in-state-initializer", collectNearestManifestDependencies],
    ["no-create-ref-in-function-component", collectCreateRefDependencies],
    ["no-adjust-state-on-prop-change", collectNoAdjustStateDependencies],
    [
      "no-chain-state-updates",
      (input) => {
        collectEffectValueHelperDependencies(input);
        if (
          mayUseNativeMeasurementHelper(input.sourceText) &&
          hasNamedReactMeasurementImports(input.staticImports)
        ) {
          resolveStockReactJsxDialect(input.absoluteFilePath);
        }
      },
    ],
    ["no-set-state-after-await-in-effect", collectEffectValueHelperDependencies],
    ["forwarded-set-state-in-effect", collectEffectValueHelperDependencies],
    ["no-derived-state", collectDerivedStateDependencies],
    ["no-derived-useState", (input) => collectFunctionExportDependencies(input, 0)],
    ["no-derived-state-effect", collectDerivedStateEffectDependencies],
    ["no-event-handler", collectEffectInputProviderDependencies],
    ["no-initialize-state", collectEffectInputProviderDependencies],
    ["no-reset-all-state-on-prop-change", collectNativeIframeReadinessDependencies],
    ["no-mutating-reducer-state", collectMutatingReducerDependencies],
    ["no-spread-accumulator-in-reduce", collectFrozenLiteralDependencies],
    ["no-side-effect-in-state-updater-function", collectStateUpdaterDependencies],
    ["no-unguarded-browser-global-at-module-scope", collectBrowserGuardDependencies],
    ["no-unguarded-browser-global-in-render-or-hook-init", collectBrowserRenderGuardDependencies],
    ["prefer-dynamic-import", collectNearestManifestDependencies],
    ["react-in-jsx-scope", collectJsxScopeDependencies],
    ["rendering-hydration-mismatch-time", collectNearestManifestDependencies],
    ["rendering-hydration-no-flicker", collectEffectValueHelperDependencies],
    ["rerender-memo-with-default-value", collectMemoDefaultDependencies],
    ["server-sequential-independent-await", collectSequentialAwaitDependencies],
    ["rn-no-deprecated-modules", collectReactNativeVersionDependencies],
    ["rn-no-legacy-shadow-styles", collectLegacyArchDependencies],
    ["rn-no-raw-text", collectRnNoRawTextDependencies],
    ["rn-prefer-expo-image", collectExpoImageDependencies],
    ["rn-style-prefer-boxshadow", collectLegacyArchDependencies],
    ...REACT_ROUTER_RULE_IDS.map((ruleId): [string, CrossFileDependencyCollector] => [
      ruleId,
      collectNearestManifestDependencies,
    ]),
  ]);

/**
 * Cross-file rules whose dependency set CANNOT be soundly bounded — they are
 * excluded from fingerprinting and re-lint every file on every scan. A new
 * cross-file rule must be added either here or to
 * `CROSS_FILE_DEPENDENCY_COLLECTORS` (the core guard test enforces the
 * partition), forcing a conscious classification.
 */
export const UNBOUNDED_CROSS_FILE_RULE_IDS: ReadonlySet<string> = new Set([
  "no-direct-state-mutation",
  "anchor-target-exists",
  "nextjs-no-img-element",
  "no-img-without-dimensions",
  "no-loading-flag-reset-outside-finally",
  "only-export-components",
  "remotion-calculate-metadata-fetch-signal",
  "remotion-deterministic-randomness",
  "remotion-no-css-animation",
  "remotion-no-css-transition",
  "remotion-no-css-url-assets",
  "remotion-no-native-media-elements",
  "remotion-no-next-image",
  "window-open-without-noopener",
]);

/**
 * Runs the collectors for `ruleIds` over one file and returns every
 * filesystem probe they made — the file's cross-file dependency set.
 *
 * Returns `null` (caller must treat the file as unfingerprintable and always
 * re-lint it) when the file has a fatal parse error — an execution the
 * collectors cannot mirror — or when a collector cannot fingerprint the current file.
 */
export const collectCrossFileDependencyProbes = (input: {
  absoluteFilePath: string;
  sourceText: string;
  ruleIds: ReadonlyArray<string>;
}): CrossFileProbeTrace | null => {
  const collectors = new Set<CrossFileDependencyCollector>();
  for (const ruleId of input.ruleIds) {
    const collector = CROSS_FILE_DEPENDENCY_COLLECTORS.get(ruleId);
    if (!collector) return null;
    collectors.add(collector);
  }

  const absoluteFilePath = normalizeFilename(input.absoluteFilePath);
  let staticImports: ReadonlyArray<StaticImport>;
  let getProgram: () => EsTreeNode;
  try {
    const parseResult = parseCrossFileSource(absoluteFilePath, input.sourceText);
    if (parseResult.errors.some((parseError) => parseError.severity === "Error")) return null;
    staticImports = parseResult.module.staticImports;
    let program: EsTreeNode | undefined;
    getProgram = () => {
      program ??= parseResult.program as unknown as EsTreeNode;
      return program;
    };
  } catch {
    return null;
  }

  if (input.ruleIds.includes("no-pass-live-state-to-parent")) {
    try {
      if (
        getPossibleViteKeyboardConfigs(absoluteFilePath, input.sourceText).some(
          (config) => lstatSync(config, { throwIfNoEntry: false }) !== undefined,
        )
      )
        return null;
    } catch {
      return null;
    }
  }

  if (input.ruleIds.includes("exhaustive-deps")) {
    try {
      if (
        getPossibleTsupMemoConfigs(absoluteFilePath, input.sourceText).some(
          (config) => lstatSync(config, { throwIfNoEntry: false }) !== undefined,
        )
      )
        return null;
    } catch {
      return null;
    }
  }

  // The DotLottie workspace proof follows the installed package bytes and the
  // target of a workspace symlink. Always refresh the affected files.
  if (
    input.ruleIds.includes("effect-needs-cleanup") &&
    staticImports.some((entry) => entry.moduleRequest.value === "@lottiefiles/dotlottie-react")
  ) {
    return null;
  }

  if (
    input.ruleIds.includes("no-effect-chain") &&
    staticImports.some((entry) => entry.moduleRequest.value.startsWith("."))
  ) {
    const program = getProgram();
    attachParentReferences(program);
    let scopes: ReturnType<typeof analyzeScopes> | undefined;
    let compilerDependent = false;
    walkAst(program, (node) => {
      if (compilerDependent) return false;
      if (!isNodeOfType(node, "CallExpression")) return;
      scopes ??= analyzeScopes(program);
      if (!isReactHookCall(node, EFFECT_HOOK_NAMES, scopes)) return;
      const callback = getEffectCallback(node, scopes);
      const factory = callback && getContextDisposalFactoryCall(callback);
      const imported = factory && resolveDirectLexicalImport(factory.callee, scopes);
      compilerDependent = Boolean(
        imported?.importedName && !imported.isNamespace && imported.source.startsWith("."),
      );
    });
    // The live compiler, selected package bytes, ambient realm and context
    // graph are deliberately not represented by a source-only sidecar key.
    if (compilerDependent) return null;
  }

  if (
    input.ruleIds.includes("no-chain-state-updates") &&
    staticImports.some((entry) => entry.moduleRequest.value.startsWith("."))
  ) {
    const program = getProgram();
    attachParentReferences(program);
    let scopes: ReturnType<typeof analyzeScopes> | undefined;
    let hasContextTimer = false;
    walkAst(program, (node) => {
      if (hasContextTimer) return false;
      if (
        !isNodeOfType(node, "ArrowFunctionExpression") &&
        !isNodeOfType(node, "FunctionExpression")
      )
        return;
      if (!isNodeOfType(node.parent, "CallExpression") || node.parent.arguments[0] !== node) return;
      scopes ??= analyzeScopes(program);
      hasContextTimer = getContextTimeoutCallback(node, scopes) !== null;
    });
    // The rule verifies a live browser build and its package graph for this
    // shape. A source-only fingerprint cannot cover those dependencies.
    if (hasContextTimer) return null;
  }

  if (
    input.ruleIds.includes("exhaustive-deps") &&
    staticImports.some((entry) => entry.moduleRequest.value === "react")
  ) {
    const program = getProgram();
    attachParentReferences(program);
    let scopes: ReturnType<typeof analyzeScopes> | undefined;
    let hasCompilerDependentCoverage = false;
    walkAst(program, (node) => {
      if (hasCompilerDependentCoverage) return false;
      if (!isNodeOfType(node, "CallExpression")) return;
      const [callback, dependencies] = node.arguments;
      if (
        !isNodeOfType(callback, "ArrowFunctionExpression") ||
        !isNodeOfType(dependencies, "ArrayExpression")
      )
        return;
      scopes ??= analyzeScopes(program);
      hasCompilerDependentCoverage =
        getFreshCallbackCoveredBindings(node, scopes, () => true).size > 0 ||
        getEffectBooleanShortCircuitTargets(node, scopes).size > 0;
    });
    // The compiler proof depends on live toolchain files and environment options.
    if (hasCompilerDependentCoverage) return null;
  }

  const checkMountReset = input.ruleIds.includes("no-adjust-state-on-prop-change");
  const checkNegatedMountEffect =
    input.ruleIds.includes("no-effect-chain") && input.sourceText.includes("&&");
  if (
    (checkMountReset || checkNegatedMountEffect) &&
    input.sourceText.includes("!") &&
    input.sourceText.includes("export")
  ) {
    const program = getProgram();
    attachParentReferences(program);
    if (isNodeOfType(program, "Program")) {
      const scopes = analyzeScopes(program);
      // A verified mount can depend on an external caller or a different test mount.
      if (
        (checkMountReset && hasPotentialMountPropReset(program, scopes)) ||
        (checkNegatedMountEffect && hasPotentialNegatedMountEffect(program, scopes))
      )
        return null;
    }
  }

  if (
    input.ruleIds.includes("no-array-index-as-key") &&
    staticImports.some(
      (entry) =>
        entry.moduleRequest.value === "@react-three/drei" &&
        entry.entries.some((binding) => !binding.isType),
    )
  ) {
    return null;
  }

  // Caller ownership may depend on modules the focal file never imports.
  if (
    input.ruleIds.includes("effect-needs-cleanup") &&
    mayHaveCallerEventListProof(input.sourceText) &&
    hasPotentialCallerEventListProof(getProgram())
  ) {
    return null;
  }

  if (
    input.ruleIds.includes("effect-needs-cleanup") &&
    mayUseQualifiedSharedWindowTimeoutCleanup(input.sourceText)
  ) {
    const imports = flattenImportEntries(staticImports);
    const hasRenderer = imports.some(
      ({ source, exportedName }) => source === "react-dom/client" && exportedName === "createRoot",
    );
    const hasState = imports.some(
      ({ source, exportedName }) => source === "react" && exportedName === "useState",
    );
    if (hasRenderer && hasState) {
      let hasTimer = false;
      walkAst(getProgram(), (node) => {
        if (hasTimer) return false;
        if (
          isNodeOfType(node, "CallExpression") &&
          isNodeOfType(node.callee, "Identifier") &&
          node.callee.name === "setTimeout"
        ) {
          hasTimer = true;
          return false;
        }
      });
      if (hasTimer) return null;
    }
  }

  let canCache = true;
  const collectorInput: CrossFileDependencyCollectorInput = {
    absoluteFilePath,
    sourceText: input.sourceText,
    staticImports,
    getProgram,
    markUncacheable: () => {
      canCache = false;
    },
  };
  const { value: isFingerprintable, trace } = captureCrossFileProbes(() => {
    for (const collector of collectors) {
      if (collector(collectorInput) === false) return false;
    }
    return true;
  });
  return isFingerprintable && canCache ? trace : null;
};
