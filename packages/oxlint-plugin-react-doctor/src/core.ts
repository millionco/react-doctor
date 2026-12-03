import { CORE_REACT_DOCTOR_RULES, CORE_RULE_REGISTRY } from "./plugin/core-rule-registry.js";

export {
  EXTERNAL_RULES,
  REACT_COMPILER_BRIDGE_RULES,
  REACT_COMPILER_RULES,
} from "./external-rules.js";

export const REACT_DOCTOR_RULES = CORE_REACT_DOCTOR_RULES;
export const REACT_DOCTOR_PROJECT_RULES = CORE_REACT_DOCTOR_RULES.filter(
  (entry) => entry.rule.isProjectRule === true,
);
export const REACT_DOCTOR_OPT_IN_PROJECT_RULE_IDS: ReadonlySet<string> = new Set(
  REACT_DOCTOR_PROJECT_RULES.filter((entry) => entry.rule.defaultEnabled === false).map(
    (entry) => entry.id,
  ),
);
export const REACT_DOCTOR_RULE_REGISTRY = CORE_RULE_REGISTRY;
export const ALL_REACT_DOCTOR_RULE_KEYS: ReadonlySet<string> = new Set(
  CORE_REACT_DOCTOR_RULES.map((entry) => entry.key),
);
export const FRAMEWORK_SPECIFIC_RULE_KEYS: ReadonlySet<string> = new Set(
  CORE_REACT_DOCTOR_RULES.filter((entry) => entry.rule.framework !== "global").map(
    (entry) => entry.key,
  ),
);

export { MOTION_LIBRARY_PACKAGES } from "./plugin/constants/style.js";
export {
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
} from "./plugin/utils/has-configured-react-import-override.js";
export {
  MOTION_PROVIDER_CONFIG_FILENAMES,
  REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  REACT_TEST_PROVIDER_CONFIG_FILENAMES,
  RUNTIME_BUILD_CONFIG_FILENAMES,
} from "./plugin/constants/fast-refresh.js";
export {
  getUnverifiedReactCompilerSnapshotFilename,
  hasConfiguredReactImportOverrideAbove,
  REACT_IMPORT_SNAPSHOT_COMPILER_NAMES,
  mayUseQualifiedSharedWindowTimeoutCleanup,
  UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME,
} from "./plugin/utils/has-configured-react-import-override.js";
export {
  APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS,
  captureReactStateProviderSnapshot,
  FLUENT_CLASS_PROVIDER_STOCK_FILES_SETTING,
  hasNamedMemoRefGetterImports,
  mayUseAppendOnlyExternalStoreProvider,
  mayUseMemoRefGetterProvider,
  isCurrentReactStateProviderSnapshot,
  mayUseIdentityUpdaterReactProvider,
  mayUseFixedLiteralJsxReduction,
  mayUseReactStateProvider,
  hasNamedReactCallbackRefImports,
  getReactProviderMaterializationKind,
  REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING,
  REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING,
  REACT_STATE_PROVIDER_STOCK_FILES_SETTING,
  STENCIL_CLASSIC_JSX_SNAPSHOT_FILES_SETTING,
  type ReactStateProviderScope,
  type ReactStateProviderSnapshot,
} from "./plugin/utils/react-state-provider-snapshot.js";
export {
  hasAlternateInstalledReactProvider,
  hasOmittedReactHostOverride,
  hasStockInstalledReactJsxRuntime,
  mayUseGuardedNestedCopyReactHost,
  resolveSnapshotReactHostOrigin,
} from "./plugin/utils/has-alternate-installed-react-provider.js";
export {
  getSelectedJsxConfigExtendsPaths,
  hasConfiguredClassicJsxFactory,
} from "./plugin/utils/resolve-tsconfig-alias.js";
export {
  EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES,
  type ExternalStoreProviderSelection,
} from "./plugin/utils/has-only-static-next-compiler-config.js";
export { CROSS_FILE_RULE_IDS } from "./plugin/constants/cross-file-rule-ids.js";
export {
  JSX_BUILD_CONFIG_FILENAMES,
  JSX_RUNTIME_CONFIG_FILENAMES,
  JSX_COMPILER_MANIFEST_FILENAME,
  UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME,
} from "./plugin/constants/jsx-runtime-config.js";
export {
  canContainJsx,
  captureJsxRuntimeConfigSnapshot,
  hasConfiguredJsxRuntimeAbove,
  hasConfiguredJsxRuntimeInManifest,
  isCurrentJsxRuntimeConfigSnapshot,
  JSX_RUNTIME_STOCK_DIRECTORIES_SETTING,
  mayNeedJsxRuntimeConfiguration,
} from "./plugin/utils/has-configured-jsx-runtime.js";
export type { JsxRuntimeConfigSnapshot } from "./plugin/utils/has-configured-jsx-runtime.js";
export {
  CROSS_FILE_DEPENDENCY_COLLECTORS,
  UNBOUNDED_CROSS_FILE_RULE_IDS,
  collectCrossFileDependencyProbes,
} from "./plugin/cross-file-dependencies.js";
export {
  mayUseClosedFluentClassCleanup,
  mayUseClosedSetCleanup,
  mayUseReturnedMemoListenerCleanup,
} from "./plugin/utils/has-configured-react-import-override.js";
export { hasAlternateReactHookProvider } from "./plugin/utils/has-alternate-installed-react-provider.js";
export type { CrossFileProbeTrace } from "./plugin/utils/cross-file-probe-recorder.js";
export { reactDoctorScanRules as REACT_DOCTOR_SCAN_RULES } from "./plugin/security-scan-rule-registry.js";
export { resetFilesystemCaches as resetManifestCaches } from "./plugin/utils/reset-filesystem-caches.js";

export {
  classifySecurityScanFile,
  shouldReadSecurityScanContent,
} from "./plugin/rules/security-scan/utils/classify-security-scan-file.js";

export {
  REACT_NATIVE_DEPENDENCY_NAMES,
  REACT_NATIVE_DEPENDENCY_PREFIXES,
  isReactNativeDependencyName,
} from "./react-native-dependency-names.js";

export { atomicWriteFile } from "./plugin/utils/atomic-write-file.js";
export type { DiagnosticContextIdentity } from "./plugin/utils/get-diagnostic-context-path.js";
export { getDiagnosticContextPath } from "./plugin/utils/get-diagnostic-context-path.js";
export type { DiagnosticContextRange } from "./plugin/utils/diagnostic-context-range.js";

export { FRAMEWORK_TOKENS } from "./plugin/utils/capability.js";
export type { Capability, CapabilityQuery, FrameworkToken } from "./plugin/utils/capability.js";
export type { CoreRuleMetadata } from "./plugin/utils/core-rule-metadata.js";
export type { EsTreeNode } from "./plugin/utils/es-tree-node.js";
export type { FileScan, ScanFinding, ScannedFile } from "./plugin/utils/file-scan.js";
export type { Rule, RuleExecution, RuleFramework, RuleSeverity } from "./plugin/utils/rule.js";
export type { OxlintRuleSeverity } from "./types.js";

export { hasPotentialCallerEventListSource } from "./plugin/utils/has-potential-caller-event-list-proof.js";
export { mayUseOwnedStockEditorHandoff } from "./plugin/rules/state-and-effects/utils/is-owned-stock-editor-handoff.js";
export { hasPotentialSplitGenerationReactSource } from "./plugin/utils/has-potential-split-generation-react-proof.js";
export { collectStencilClassAttributeByteOffsets } from "./plugin/utils/is-stencil-component-jsx.js";
export { mayUseDeferredDocumentListener } from "./plugin/utils/may-use-deferred-document-listener.js";

export {
  bindSelectedDelegatedClassIntervalProviders,
  DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS,
  hasSupportedDelegatedIntervalManifest,
} from "./plugin/utils/bind-selected-delegated-class-interval-providers.js";
export { readStockDelegatedClassIntervalProviders } from "./plugin/utils/has-stock-delegated-class-interval-providers.js";
export {
  captureCrossFileProbes,
  recordContentProbe,
  recordDirectoryProbe,
  recordRealpathProbe,
} from "./plugin/utils/cross-file-probe-recorder.js";
export {
  hasVerifiedSelectedR3fPointerProject,
  hasVerifiedSelectedViteGeometryProject,
  readVerifiedR3fPointerCall,
} from "./plugin/utils/read-verified-vite-geometry-project.js";
export { matchesClosedR3fPointerSceneCall } from "./plugin/utils/has-closed-r3f-pointer-application.js";
