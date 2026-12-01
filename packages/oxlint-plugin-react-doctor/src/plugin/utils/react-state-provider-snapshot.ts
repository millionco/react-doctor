import * as fs from "node:fs";
import * as path from "node:path";
import { getReactDoctorOptionalStringArraySetting } from "./get-react-doctor-setting.js";
import { hasAlternateInstalledReactProvider } from "./has-alternate-installed-react-provider.js";
import { hasConfiguredJsxRuntime } from "./has-configured-jsx-runtime.js";
import { hasConfiguredReactImportOverride } from "./has-configured-react-import-override.js";
import { resetManifestCaches } from "./read-nearest-package-manifest.js";
import type { RuleContext } from "./rule-context.js";

export const REACT_STATE_PROVIDER_STOCK_FILES_SETTING = "reactStateProviderStockFiles";
export const REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING = "reactStateJsxRuntimeStockFiles";

export interface ReactStateProviderDecision {
  readonly filename: string;
  readonly stock: boolean;
  readonly jsxRuntimeStock?: boolean;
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

export const mayUseReactStateProvider = (source: string): boolean =>
  source.includes("import") && (source.includes("useState") || source.includes("\\"));

export const mayHaveDenseLiteralRowWriter = (source: string): boolean => source.includes("for");

const hasStockJsxRuntime = (
  filename: string | undefined,
  scope?: ReactStateProviderScope,
): boolean =>
  !hasConfiguredJsxRuntime(filename, scope?.rootDirectory, scope?.omittedRuntimeConfigs);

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
      if (mayUseReactStateProvider(source)) {
        const stock = hasStockReactProvider(filename, scope);
        decisions.push({
          filename,
          stock,
          ...(stock && mayHaveDenseLiteralRowWriter(source)
            ? { jsxRuntimeStock: hasStockJsxRuntime(filename, scope) }
            : {}),
        });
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
    ({ filename, stock, jsxRuntimeStock }) =>
      hasStockReactProvider(filename) === stock &&
      (jsxRuntimeStock === undefined || hasStockJsxRuntime(filename) === jsxRuntimeStock),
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
  if (stockFiles === undefined) return resolveStock(context.filename);
  if (!context.filename) return false;
  let stockFileSet = stockFileSets.get(stockFiles);
  if (stockFileSet === undefined) {
    stockFileSet = new Set(stockFiles);
    stockFileSets.set(stockFiles, stockFileSet);
  }
  return stockFileSet.has(path.normalize(context.filename));
};

export const hasStockReactStateProvider = (context: RuleContext): boolean =>
  matchesConfiguredStockFile(
    context,
    REACT_STATE_PROVIDER_STOCK_FILES_SETTING,
    hasStockReactProvider,
  );

export const hasStockReactStateJsxRuntime = (context: RuleContext): boolean =>
  matchesConfiguredStockFile(
    context,
    REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING,
    hasStockJsxRuntime,
  );
