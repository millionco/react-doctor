import { EFFECT_HOOK_NAMES } from "../constants/react.js";
import type { StaticImport } from "oxc-parser";
import * as fs from "node:fs";
import * as path from "node:path";
import { getReactDoctorOptionalStringArraySetting } from "./get-react-doctor-setting.js";
import {
  hasAlternateInstalledReactProvider,
  hasStockInstalledReactJsxRuntime,
} from "./has-alternate-installed-react-provider.js";
import { hasConfiguredJsxRuntime } from "./has-configured-jsx-runtime.js";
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

export const FLUENT_CLASS_PROVIDER_STOCK_FILES_SETTING = "fluentClassProviderStockFiles";
export const REACT_STATE_PROVIDER_STOCK_FILES_SETTING = "reactStateProviderStockFiles";
export const REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING = "reactStateJsxRuntimeStockFiles";
export const STENCIL_CLASSIC_JSX_SNAPSHOT_FILES_SETTING = "stencilClassicJsxSnapshotFiles";
export const REACT_STATE_JSX_RUNTIME_CLASSIC_STOCK_FILES_SETTING =
  "reactStateJsxRuntimeClassicStockFiles";

export interface ReactStateProviderDecision {
  readonly filename: string;
  readonly stock?: boolean;
  readonly fluentClassStock?: boolean;
  readonly jsxDialect?: SelectedReactJsxDialect;
}

export type ReactStateProviderSnapshot = ReadonlyArray<ReactStateProviderDecision>;

export interface ReactStateProviderScope {
  readonly rootDirectory: string;
  readonly omittedRuntimeConfigs?: ReadonlySet<string>;
  readonly selectedJsxCompilerConfigs?: SelectedJsxCompilerConfigs;
  readonly stencilClassicJsxFiles?: ReadonlySet<string>;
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

export const mayUseNativeSearchParamsMemo = (source: string): boolean =>
  source.includes("import") &&
  source.includes("new") &&
  ((source.includes("URLSearchParams") && source.includes("toString")) || source.includes("\\u"));

export const mayUseReactStateProvider = (source: string): boolean =>
  mayUseFixedLiteralJsxReduction(source) ||
  mayUseCallbackRefReactStateProvider(source) ||
  mayUseClosedContextualCollectionCleanup(source) ||
  mayUseNativeSearchParamsMemo(source);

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

export const getReactProviderMaterializationKind = (
  source: string,
  imports?: ReadonlyArray<StaticImport>,
): "react" | "jsx" | null => {
  if (mayUseFixedLiteralJsxReduction(source)) return "jsx";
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
  if (!mayUseClosedContextualCollectionCleanup(source) && !mayUseClosedFluentClassCleanup(source))
    return null;
  return imports === undefined ||
    imports.some(
      ({ moduleRequest, entries }) =>
        moduleRequest.value === "react" &&
        entries.some(
          ({ importName, isType }) =>
            !isType && importName.name !== null && EFFECT_HOOK_NAMES.has(importName.name),
        ),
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
      const fluentClass = mayUseClosedFluentClassCleanup(source)
        ? { fluentClassStock: resolveStockFluentClassReactProvider(filename, scope) }
        : {};
      if (mayUseReactStateProvider(source)) {
        decisions.push({
          filename,
          ...fluentClass,
          stock: hasStockReactProvider(filename, scope),
          jsxDialect:
            mayUseCallbackRefReactStateProvider(source) || mayUseFixedLiteralJsxReduction(source)
              ? resolveStockReactJsxDialect(filename, scope)
              : undefined,
        });
      } else if (
        mayUseIdentityUpdaterReactProvider(source) ||
        mayUseMemoRefGetterProvider(source)
      ) {
        decisions.push({ filename, ...fluentClass, stock: hasStockReactProvider(filename, scope) });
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
  return snapshot.every(({ filename, stock, jsxDialect, fluentClassStock }) => {
    return (
      (stock === undefined || hasStockReactProvider(filename) === stock) &&
      (fluentClassStock === undefined ||
        resolveStockFluentClassReactProvider(filename) === fluentClassStock) &&
      (jsxDialect === undefined || resolveStockReactJsxDialect(filename) === jsxDialect)
    );
  });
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
