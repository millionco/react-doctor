import type { StaticImport } from "oxc-parser";
import * as fs from "node:fs";
import * as path from "node:path";
import { getReactDoctorOptionalStringArraySetting } from "./get-react-doctor-setting.js";
import { hasAlternateInstalledReactProvider } from "./has-alternate-installed-react-provider.js";
import { hasConfiguredReactImportOverride } from "./has-configured-react-import-override.js";
import { resetManifestCaches } from "./read-nearest-package-manifest.js";
import type { RuleContext } from "./rule-context.js";

export const REACT_STATE_PROVIDER_STOCK_FILES_SETTING = "reactStateProviderStockFiles";

export interface ReactStateProviderDecision {
  readonly filename: string;
  readonly stock: boolean;
}

export type ReactStateProviderSnapshot = ReadonlyArray<ReactStateProviderDecision>;

export interface ReactStateProviderScope {
  readonly rootDirectory: string;
  readonly omittedRuntimeConfigs?: ReadonlySet<string>;
}

const hasStockReactProvider = (
  filename: string | undefined,
  scope?: ReactStateProviderScope,
): boolean =>
  !hasConfiguredReactImportOverride(
    filename,
    "react",
    scope?.rootDirectory,
    scope?.omittedRuntimeConfigs,
  ) && !hasAlternateInstalledReactProvider(filename, "react", scope?.rootDirectory);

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

export const mayUseReactStateProvider = (source: string): boolean =>
  (source.includes("import") && source.includes("useState")) || mayUseMemoRefGetterProvider(source);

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
      if (mayUseReactStateProvider(fs.readFileSync(filename, "utf8"))) {
        decisions.push({ filename, stock: hasStockReactProvider(filename, scope) });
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
  return snapshot.every(({ filename, stock }) => hasStockReactProvider(filename) === stock);
};

const stockFileSets = new WeakMap<ReadonlyArray<string>, ReadonlySet<string>>();

export const hasStockReactStateProvider = (
  context: RuleContext,
  options?: { readonly refreshLiveManifestCaches?: boolean },
): boolean => {
  const stockFiles = getReactDoctorOptionalStringArraySetting(
    context.settings,
    REACT_STATE_PROVIDER_STOCK_FILES_SETTING,
  );
  // Standalone Oxlint and ESLint runs resolve the provider when the rule runs.
  if (stockFiles === undefined) {
    if (options?.refreshLiveManifestCaches) resetManifestCaches();
    return hasStockReactProvider(context.filename);
  }
  if (!context.filename) return false;
  let stockFileSet = stockFileSets.get(stockFiles);
  if (stockFileSet === undefined) {
    stockFileSet = new Set(stockFiles);
    stockFileSets.set(stockFiles, stockFileSet);
  }
  return stockFileSet.has(path.normalize(context.filename));
};
