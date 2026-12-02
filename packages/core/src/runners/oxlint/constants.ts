import {
  JSX_RUNTIME_CONFIG_FILENAMES,
  MOTION_PROVIDER_CONFIG_FILENAMES,
  REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  REACT_TEST_PROVIDER_CONFIG_FILENAMES,
  RUNTIME_BUILD_CONFIG_FILENAMES,
} from "oxlint-plugin-react-doctor/core";
import {
  LINT_IGNORE_STYLE_FILENAMES,
  LINT_LINGUIST_FILENAME,
  TSCONFIG_FILENAMES,
} from "../../constants.js";

export const LINT_MODULE_RESOLUTION_CONFIG_FILENAMES = [
  ...TSCONFIG_FILENAMES,
  "jsconfig.json",
  "package.json",
  "pnpm-workspace.yaml",
  ...RUNTIME_BUILD_CONFIG_FILENAMES,
  ...MOTION_PROVIDER_CONFIG_FILENAMES,
  ...REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  ...REACT_TEST_PROVIDER_CONFIG_FILENAMES,
] as const;

export const JSX_ONLY_RUNTIME_CONFIG_FILENAMES = [...JSX_RUNTIME_CONFIG_FILENAMES].filter(
  (name) => !(LINT_MODULE_RESOLUTION_CONFIG_FILENAMES as ReadonlyArray<string>).includes(name),
);

/**
 * Project-config files that `StagedFiles.materialize` copies into
 * the temp directory alongside staged sources so oxlint resolves
 * `tsconfig` / `package.json` / lint configs the same way it would
 * in the working tree.
 */
export const STAGED_FILES_PROJECT_CONFIG_FILENAMES = [
  ...LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
  "nx.json",
  "doctor.config.ts",
  "doctor.config.mts",
  "doctor.config.cts",
  "doctor.config.js",
  "doctor.config.mjs",
  "doctor.config.cjs",
  "doctor.config.json",
  "doctor.config.jsonc",
  "oxlint.json",
  ".oxlintrc.json",
  ...LINT_IGNORE_STYLE_FILENAMES,
  LINT_LINGUIST_FILENAME,
] as const;

export const CONFIG_FINGERPRINT_FILENAMES = [
  "doctor.config.ts",
  "doctor.config.mts",
  "doctor.config.cts",
  "doctor.config.js",
  "doctor.config.mjs",
  "doctor.config.cjs",
  "doctor.config.json",
  "doctor.config.jsonc",
  "react-doctor.config.json",
  ...LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
  "nx.json",
  ".oxlintrc.json",
  ".eslintrc.json",
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  ".gitignore",
  ...LINT_IGNORE_STYLE_FILENAMES,
  LINT_LINGUIST_FILENAME,
] as const;
