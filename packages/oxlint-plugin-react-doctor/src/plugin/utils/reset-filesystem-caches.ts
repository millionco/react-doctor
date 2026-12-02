import { resetParseSourceFileCache } from "./parse-source-file.js";
import { resetStockCraCompilerCache } from "./has-automatic-stock-cra-jsx.js";
import { resetStockKktCompilerCache } from "./has-automatic-stock-kkt-jsx.js";
import { resetStaticProjectDomIdCache } from "./get-static-project-dom-ids.js";
import { resetRealDirectoryCache } from "./is-package-within-project-root.js";
import { resetBundlerIgnoreAnnotatedFileTextCache } from "./read-bundler-ignore-annotated-file-text.js";
import { resetManifestCaches } from "./read-nearest-package-manifest.js";
import { resetCrossFileExportCaches } from "./resolve-cross-file-function-export.js";
import { resetModuleResolutionCaches } from "./resolve-relative-import-path.js";
import { resetTsconfigAliasCaches } from "./resolve-tsconfig-alias.js";

export const resetFilesystemCaches = (): void => {
  resetParseSourceFileCache();
  resetBundlerIgnoreAnnotatedFileTextCache();
  resetCrossFileExportCaches();
  resetManifestCaches();
  resetModuleResolutionCaches();
  resetRealDirectoryCache();
  resetStaticProjectDomIdCache();
  resetStockCraCompilerCache();
  resetStockKktCompilerCache();
  resetTsconfigAliasCaches();
};
