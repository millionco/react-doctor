import { EFFECT_HOOK_NAMES } from "../constants/react.js";
import { parseSync, type StaticImport } from "oxc-parser";
import * as fs from "node:fs";
import * as path from "node:path";
import { getReactDoctorOptionalStringArraySetting } from "./get-react-doctor-setting.js";
import {
  hasAlternateInstalledReactProvider,
  hasStockBatchedReactDomClient,
  hasStockInstalledReactJsxRuntime,
} from "./has-alternate-installed-react-provider.js";
import {
  hasConfiguredJsxRuntime,
  mayUseUndefinedIntrinsicRole,
} from "./has-configured-jsx-runtime.js";
import {
  hasConfiguredReactHookOverride,
  hasConfiguredReactImportOverride,
  mayUseClosedFluentClassCleanup,
  mayUseClosedContextualCollectionCleanup,
} from "./has-configured-react-import-override.js";
import { resetManifestCaches } from "./read-nearest-package-manifest.js";
import {
  getSelectedReactJsxConfiguration,
  hasConfiguredClassicJsxFactory,
  type SelectedJsxCompilerConfigs,
  type SelectedReactJsxDialect,
} from "./resolve-tsconfig-alias.js";
import type { RuleContext } from "./rule-context.js";
import {
  EXTERNAL_STORE_SHIM_SOURCE,
  hasSupportedExternalStorePhysicalProvider,
  isSupportedExternalStoreProvider,
} from "../rules/correctness/utils/is-supported-external-store-provider.js";
import {
  hasOnlyStaticNextCompilerConfig,
  type ExternalStoreProviderSelection,
} from "./has-only-static-next-compiler-config.js";
import { hasSelectedTypeScriptRoleRenderer } from "./has-selected-typescript-role-renderer.js";
import { isPathInside } from "./is-path-inside.js";
import {
  hasInstalledDirectTypeScriptRoleCompiler,
  resolveDirectTypeScriptProductionRoleBuild,
} from "./resolve-direct-typescript-jsx.js";

export const INTRINSIC_ROLE_STOCK_BUILD_FILES_SETTING = "intrinsicRoleStockBuildFiles";
export const FLUENT_CLASS_PROVIDER_STOCK_FILES_SETTING = "fluentClassProviderStockFiles";
export const REACT_STATE_PROVIDER_STOCK_FILES_SETTING = "reactStateProviderStockFiles";
export const REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING = "reactStateJsxRuntimeStockFiles";
export const STENCIL_CLASSIC_JSX_SNAPSHOT_FILES_SETTING = "stencilClassicJsxSnapshotFiles";
export const REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING =
  "reactStateJsxRuntimeClassicStockFiles";

export const APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS = {
  react: "appendOnlyReactExternalStoreStockFiles",
  [EXTERNAL_STORE_SHIM_SOURCE]: "appendOnlyShimExternalStoreStockFiles",
} as const;

export interface ExternalStoreProviderDecision {
  readonly source: keyof typeof APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS;
  readonly stock: boolean;
}

export interface ReactStateProviderDecision {
  readonly filename: string;
  readonly stock?: boolean;
  readonly fluentClassStock?: boolean;
  readonly jsxDialect?: SelectedReactJsxDialect;
  readonly intrinsicRoleStockBuild?: boolean;
  readonly externalStoreProviders?: ReadonlyArray<ExternalStoreProviderDecision>;
}

export type ReactStateProviderSnapshot = ReadonlyArray<ReactStateProviderDecision>;

export interface ReactStateProviderScope {
  readonly rootDirectory: string;
  readonly omittedRuntimeConfigs?: ReadonlySet<string>;
  readonly selectedJsxCompilerConfigs?: SelectedJsxCompilerConfigs;
  readonly stencilClassicJsxFiles?: ReadonlySet<string>;
  readonly selectedIntrinsicRoleBuild?: {
    readonly sourceRoot: string;
    readonly installedRoot: string;
  };
  readonly externalStoreProviderSelection?: ExternalStoreProviderSelection;
  readonly hasUnprojectedFluentClassProviderConfig?: boolean;
}

const hasStockReactProvider = (
  filename: string | undefined,
  scope?: ReactStateProviderScope,
  verifiedCompilerConfigs?: ReadonlySet<string>,
): boolean =>
  !hasConfiguredReactImportOverride(
    filename,
    "react",
    scope?.rootDirectory,
    scope?.omittedRuntimeConfigs,
    verifiedCompilerConfigs,
  ) && !hasAlternateInstalledReactProvider(filename, "react", scope?.rootDirectory);

export const resolveStockFluentClassReactProvider = (
  filename: string | undefined,
  scope?: ReactStateProviderScope,
): boolean =>
  !scope?.hasUnprojectedFluentClassProviderConfig &&
  !hasConfiguredReactHookOverride(filename, scope?.rootDirectory, scope?.omittedRuntimeConfigs) &&
  !hasAlternateInstalledReactProvider(
    filename,
    "react",
    scope?.rootDirectory,
    scope?.omittedRuntimeConfigs,
    true,
  );

const isNamedReactEffectRuntimeImport = ({
  importName,
  isType,
}: StaticImport["entries"][number]): boolean =>
  !isType && importName.name !== null && EFFECT_HOOK_NAMES.has(importName.name);

export const mayUseFixedLiteralJsxReduction = (source: string): boolean =>
  source.includes("<") && source.includes("reduce") && source.includes("push");

const MEMO_REF_GETTER_HOOKS = ["useRef", "useMemo", "useCallback"];

export const mayUseMemoRefGetterProvider = (source: string): boolean =>
  source.includes("import") &&
  (source.includes("\\") || MEMO_REF_GETTER_HOOKS.every((name) => source.includes(name)));

export const hasNamedMemoRefGetterImports = (
  staticImports: ReadonlyArray<StaticImport>,
): boolean => {
  const named = new Set<string>();
  for (const entry of staticImports) {
    if (entry.moduleRequest.value !== "react") continue;
    for (const binding of entry.entries) {
      if (!binding.isType && binding.importName.name) named.add(binding.importName.name);
    }
  }
  return MEMO_REF_GETTER_HOOKS.every((name) => named.has(name));
};

const mayUseCallbackRefReactStateProvider = (source: string): boolean =>
  source.includes("import") &&
  source.includes("<") &&
  (source.includes("addEventListener") || source.includes("\\u"));

export const mayUseNativeMeasurementHelper = (source: string): boolean =>
  source.includes("import") &&
  source.includes("<") &&
  ((source.includes("getBoundingClientRect") && source.includes("useRef")) ||
    source.includes("\\"));

export const mayUseNativeSearchParamsMemo = (source: string): boolean =>
  source.includes("import") &&
  source.includes("new") &&
  ((source.includes("URLSearchParams") && source.includes("toString")) || source.includes("\\u"));

export const mayUsePushedNativeListenerCleanup = (source: string): boolean =>
  source.includes("import") &&
  source.includes("for") &&
  source.includes("of") &&
  ((source.includes("push") &&
    source.includes("forEach") &&
    source.includes("addEventListener") &&
    source.includes("removeEventListener")) ||
    source.includes("\\u"));

export const mayUseReactStateProvider = (source: string): boolean =>
  mayUseFixedLiteralJsxReduction(source) ||
  mayUseUndefinedIntrinsicRole(source) ||
  mayUseCallbackRefReactStateProvider(source) ||
  mayUseNativeMeasurementHelper(source) ||
  mayUseClosedContextualCollectionCleanup(source) ||
  mayUseNativeSearchParamsMemo(source) ||
  mayUsePushedNativeListenerCleanup(source);

export const mayUseAppendOnlyExternalStoreProvider = (source: string): boolean =>
  source.includes("import") &&
  (source.includes("\\") || (source.includes("useSyncExternalStore") && source.includes("map")));

const getExternalStoreProviderDecisions = (
  filename: string,
  source: string,
  scope?: ReactStateProviderScope,
): ReadonlyArray<ExternalStoreProviderDecision> | undefined => {
  if (!/\.[cm]?[jt]sx?$/i.test(filename) || !mayUseAppendOnlyExternalStoreProvider(source)) return;
  const parsed = parseSync(filename, source);
  if (parsed.errors.some(({ severity }) => severity === "Error")) return;
  const providers = new Set<ExternalStoreProviderDecision["source"]>();
  for (const { moduleRequest, entries } of parsed.module.staticImports) {
    const provider = moduleRequest.value;
    if (
      (provider === "react" || provider === EXTERNAL_STORE_SHIM_SOURCE) &&
      entries.some(
        ({ isType, importName }) => !isType && importName.name === "useSyncExternalStore",
      )
    ) {
      providers.add(provider);
    }
  }
  if (providers.size === 0) return;
  if (scope === undefined) {
    return [...providers].map((provider) => ({
      source: provider,
      stock: isSupportedExternalStoreProvider(filename, provider),
    }));
  }
  const selection = scope.externalStoreProviderSelection;
  const configuredFilename =
    selection && isPathInside(filename, scope.rootDirectory)
      ? path.resolve(selection.originalRoot, path.relative(scope.rootDirectory, filename))
      : undefined;
  const hasStockConfig =
    configuredFilename !== undefined &&
    hasOnlyStaticNextCompilerConfig(configuredFilename, selection);
  return [...providers].map((provider) => ({
    source: provider,
    stock:
      hasStockConfig && hasSupportedExternalStorePhysicalProvider(configuredFilename, provider),
  }));
};

export const mayUseIdentityUpdaterReactProvider = (source: string): boolean =>
  source.includes("import") && (source.includes("useState") || source.includes("\\u"));

export const hasNamedReactStateImport = (imports: ReadonlyArray<StaticImport>): boolean =>
  imports.some(
    ({ moduleRequest, entries }) =>
      moduleRequest.value === "react" &&
      entries.some(({ isType, importName }) => !isType && importName.name === "useState"),
  );

export const hasNamedReactCallbackRefImports = (imports: ReadonlyArray<StaticImport>): boolean => {
  const hookNames = new Set<string>();
  for (const entry of imports) {
    if (entry.moduleRequest.value !== "react") continue;
    for (const binding of entry.entries) {
      if (!binding.isType && binding.importName.name) hookNames.add(binding.importName.name);
    }
  }
  return hookNames.has("useCallback") && hookNames.has("useRef");
};

export const hasNamedReactMeasurementImports = (imports: ReadonlyArray<StaticImport>): boolean => {
  const names = new Set<string>();
  for (const entry of imports) {
    if (entry.moduleRequest.value !== "react") continue;
    for (const binding of entry.entries) {
      if (!binding.isType && binding.importName.name) names.add(binding.importName.name);
    }
  }
  return names.has("useRef") && (names.has("useEffect") || names.has("useLayoutEffect"));
};

export const getReactProviderMaterializationKind = (
  source: string,
  imports?: ReadonlyArray<StaticImport>,
): "react" | "jsx" | null => {
  if (
    mayUseFixedLiteralJsxReduction(source) ||
    mayUseUndefinedIntrinsicRole(source) ||
    (mayUseNativeMeasurementHelper(source) &&
      (imports === undefined || hasNamedReactMeasurementImports(imports)))
  ) {
    return "jsx";
  }
  if (
    mayUseCallbackRefReactStateProvider(source) &&
    (imports === undefined || hasNamedReactCallbackRefImports(imports))
  ) {
    return "jsx";
  }
  if (
    (mayUseIdentityUpdaterReactProvider(source) &&
      (imports === undefined || hasNamedReactStateImport(imports))) ||
    (mayUseMemoRefGetterProvider(source) &&
      (imports === undefined || hasNamedMemoRefGetterImports(imports)))
  ) {
    return "react";
  }
  if (
    mayUseClosedFluentClassCleanup(source) &&
    (imports === undefined ||
      imports.some(
        ({ moduleRequest, entries }) =>
          moduleRequest.value === "react" && entries.some(isNamedReactEffectRuntimeImport),
      ))
  ) {
    return "react";
  }
  if (
    mayUseNativeSearchParamsMemo(source) &&
    (imports === undefined ||
      imports.some(
        ({ moduleRequest, entries }) =>
          moduleRequest.value === "react" &&
          entries.some(({ importName, isType }) => !isType && importName.name === "useMemo"),
      ))
  ) {
    return "react";
  }
  if (
    !mayUseClosedContextualCollectionCleanup(source) &&
    !mayUsePushedNativeListenerCleanup(source)
  )
    return null;
  return imports === undefined ||
    imports.some(
      ({ moduleRequest, entries }) =>
        moduleRequest.value === "react" && entries.some(isNamedReactEffectRuntimeImport),
    )
    ? "react"
    : null;
};

export const resolveStockReactJsxDialect = (
  filename: string | undefined,
  scope?: ReactStateProviderScope,
): SelectedReactJsxDialect => {
  const { dialect, verifiedCompilerConfigs } = getSelectedReactJsxConfiguration(
    filename,
    scope?.rootDirectory,
    scope?.omittedRuntimeConfigs,
    scope?.selectedJsxCompilerConfigs,
  );
  return dialect !== "unknown" &&
    !hasConfiguredJsxRuntime(
      filename,
      scope?.rootDirectory,
      scope?.omittedRuntimeConfigs,
      verifiedCompilerConfigs,
    ) &&
    hasStockReactProvider(filename, scope, verifiedCompilerConfigs) &&
    hasStockInstalledReactJsxRuntime(filename, scope?.rootDirectory)
    ? dialect
    : "unknown";
};

export const hasStockIntrinsicRoleBuild = (
  filename: string | undefined,
  scope?: ReactStateProviderScope,
  dialect = resolveStockReactJsxDialect(filename, scope),
): boolean => {
  if (!filename) return false;
  const selection = scope?.selectedIntrinsicRoleBuild;
  if (scope && (!selection || !isPathInside(filename, scope.rootDirectory))) return false;
  if (!selection && dialect !== "automatic") return false;
  const relative = scope ? path.relative(scope.rootDirectory, filename) : null;
  const selectedFilename =
    selection && relative ? path.join(selection.sourceRoot, relative) : filename;
  const physicalFilename =
    selection && relative ? path.join(selection.installedRoot, relative) : filename;
  const root = resolveDirectTypeScriptProductionRoleBuild(selectedFilename);
  if (!root || (selection && root !== selection.sourceRoot)) return false;
  const installedRoot = selection?.installedRoot ?? root;
  return (
    hasInstalledDirectTypeScriptRoleCompiler(installedRoot) &&
    hasStockInstalledReactJsxRuntime(physicalFilename, installedRoot) &&
    hasStockBatchedReactDomClient(physicalFilename) &&
    resolveDirectTypeScriptProductionRoleBuild(path.join(root, "src", "main.tsx")) === root &&
    hasSelectedTypeScriptRoleRenderer(root, selectedFilename, installedRoot)
  );
};

export const captureReactStateProviderSnapshot = (
  rootDirectory: string,
  files: ReadonlyArray<string>,
  scope?: ReactStateProviderScope,
): ReactStateProviderSnapshot => {
  const decisions: ReactStateProviderDecision[] = [];
  const filenames = new Set(files.map((file) => path.resolve(rootDirectory, file)));
  resetManifestCaches();
  for (const filename of filenames) {
    if (!/\.(?:[cm]?[jt]sx?|astro|html|svelte|vue)$/i.test(filename)) continue;
    try {
      const source = fs.readFileSync(filename, "utf8");
      const externalStoreProviders = getExternalStoreProviderDecisions(filename, source, scope);
      const fluentClass = mayUseClosedFluentClassCleanup(source)
        ? { fluentClassStock: resolveStockFluentClassReactProvider(filename, scope) }
        : {};
      if (mayUseReactStateProvider(source)) {
        const mayClearIntrinsicRole = mayUseUndefinedIntrinsicRole(source);
        const jsxDialect =
          mayUseCallbackRefReactStateProvider(source) ||
          mayUseNativeMeasurementHelper(source) ||
          mayUseFixedLiteralJsxReduction(source) ||
          mayClearIntrinsicRole
            ? resolveStockReactJsxDialect(filename, scope)
            : undefined;
        decisions.push({
          filename,
          ...fluentClass,
          stock: hasStockReactProvider(filename, scope),
          jsxDialect,
          intrinsicRoleStockBuild: mayClearIntrinsicRole
            ? hasStockIntrinsicRoleBuild(filename, scope, jsxDialect)
            : undefined,
          externalStoreProviders,
        });
      } else if (
        mayUseIdentityUpdaterReactProvider(source) ||
        mayUseMemoRefGetterProvider(source) ||
        externalStoreProviders !== undefined
      ) {
        decisions.push({
          filename,
          ...fluentClass,
          stock: hasStockReactProvider(filename, scope),
          externalStoreProviders,
        });
      } else if (fluentClass.fluentClassStock !== undefined) {
        decisions.push({ filename, ...fluentClass });
      }
    } catch {
      // Keep the existing warning if an importer cannot be read.
      decisions.push({ filename, stock: false });
    }
  }
  return decisions;
};

export const isCurrentReactStateProviderSnapshot = (
  snapshot: ReactStateProviderSnapshot,
): boolean => {
  resetManifestCaches();
  return snapshot.every(
    ({
      filename,
      stock,
      jsxDialect,
      fluentClassStock,
      intrinsicRoleStockBuild,
      externalStoreProviders,
    }) => {
      return (
        (stock === undefined || hasStockReactProvider(filename) === stock) &&
        (fluentClassStock === undefined ||
          resolveStockFluentClassReactProvider(filename) === fluentClassStock) &&
        (jsxDialect === undefined || resolveStockReactJsxDialect(filename) === jsxDialect) &&
        (intrinsicRoleStockBuild === undefined ||
          hasStockIntrinsicRoleBuild(filename, undefined, jsxDialect) ===
            intrinsicRoleStockBuild) &&
        (externalStoreProviders?.every(
          ({ source, stock }) => isSupportedExternalStoreProvider(filename, source) === stock,
        ) ??
          true)
      );
    },
  );
};

const stockFileSets = new WeakMap<ReadonlyArray<string>, ReadonlySet<string>>();

const matchesConfiguredStockFile = (
  context: RuleContext,
  setting: string,
  resolveStock: (filename: string | undefined) => boolean,
): boolean => {
  const stockFiles = getReactDoctorOptionalStringArraySetting(context.settings, setting);
  // Standalone Oxlint and ESLint runs resolve the provider when the rule runs.
  if (stockFiles === undefined) {
    resetManifestCaches();
    return resolveStock(context.filename);
  }
  if (!context.filename) return false;
  let stockFileSet = stockFileSets.get(stockFiles);
  if (stockFileSet === undefined) {
    stockFileSet = new Set(stockFiles.map((filename) => path.normalize(filename)));
    stockFileSets.set(stockFiles, stockFileSet);
  }
  return stockFileSet.has(path.normalize(context.filename));
};

export const hasStockAppendOnlyExternalStoreProvider = (
  context: RuleContext,
  source: string,
): boolean => {
  if (source !== "react" && source !== EXTERNAL_STORE_SHIM_SOURCE) return false;
  return matchesConfiguredStockFile(
    context,
    APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS[source],
    (filename) => isSupportedExternalStoreProvider(filename, source),
  );
};
export const hasStockFluentClassReactProvider = (context: RuleContext): boolean =>
  matchesConfiguredStockFile(
    context,
    FLUENT_CLASS_PROVIDER_STOCK_FILES_SETTING,
    resolveStockFluentClassReactProvider,
  );

export const hasStockReactStateProvider = (context: RuleContext): boolean =>
  matchesConfiguredStockFile(
    context,
    REACT_STATE_PROVIDER_STOCK_FILES_SETTING,
    hasStockReactProvider,
  );

export const hasStockIntrinsicRoleJsxBuild = (context: RuleContext): boolean =>
  matchesConfiguredStockFile(
    context,
    INTRINSIC_ROLE_STOCK_BUILD_FILES_SETTING,
    hasStockIntrinsicRoleBuild,
  );

export const hasSelectedStencilClassicJsxFactory = (context: RuleContext): boolean =>
  matchesConfiguredStockFile(context, STENCIL_CLASSIC_JSX_SNAPSHOT_FILES_SETTING, (filename) =>
    Boolean(filename && hasConfiguredClassicJsxFactory(filename, "h")),
  );

export const getStockReactStateJsxDialect = (context: RuleContext): SelectedReactJsxDialect => {
  const automaticFiles = getReactDoctorOptionalStringArraySetting(
    context.settings,
    REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING,
  );
  const classicFiles = getReactDoctorOptionalStringArraySetting(
    context.settings,
    REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING,
  );
  if (automaticFiles === undefined && classicFiles === undefined) {
    resetManifestCaches();
    return resolveStockReactJsxDialect(context.filename);
  }
  const automatic =
    automaticFiles !== undefined &&
    matchesConfiguredStockFile(context, REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING, () => false);
  const classic =
    classicFiles !== undefined &&
    matchesConfiguredStockFile(
      context,
      REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING,
      () => false,
    );
  if (automatic === classic) return "unknown";
  return automatic ? "automatic" : "classic";
};
