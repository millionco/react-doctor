import * as fs from "node:fs";
import * as path from "node:path";
import {
  MOTION_PROVIDER_CONFIG_FILENAMES,
  REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  REACT_TEST_PROVIDER_CONFIG_FILENAMES,
  RUNTIME_BUILD_CONFIG_FILENAMES,
} from "../constants/fast-refresh.js";
import { CROSS_FILE_PARSE_MAX_BYTES } from "../constants/thresholds.js";
import {
  recordContentProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./cross-file-probe-recorder.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPathInside } from "./is-path-inside.js";
import { parseSourceText } from "./parse-source-file.js";
import { hasUnsupportedOrMatchingAlias, parseTsconfigJson } from "./resolve-tsconfig-alias.js";
import { stripParenExpression } from "./strip-paren-expression.js";

const NEXT_CONFIG_NAMES = ["next.config.js", "next.config.mjs", "next.config.ts"];
const OTHER_COMPILER_CONFIG_NAMES = [
  ".babelrc",
  ".babelrc.json",
  ".babelrc.js",
  ".babelrc.cjs",
  ".babelrc.mjs",
  ".babelrc.cts",
  ".babelrc.ts",
  ".babelrc.mts",
  ".swcrc",
  "babel.config.json",
  "babel.config.js",
  "babel.config.cjs",
  "babel.config.mjs",
  "babel.config.cts",
  "babel.config.ts",
  "babel.config.mts",
  "next.config.cjs",
  "next.config.mts",
  "next.config.cts",
  ...RUNTIME_BUILD_CONFIG_FILENAMES.filter(
    (name) => !NEXT_CONFIG_NAMES.some((nextName) => nextName === name),
  ),
  ...REACT_IMPORT_TRANSFORM_CONFIG_FILENAMES,
  ...MOTION_PROVIDER_CONFIG_FILENAMES,
  ...REACT_TEST_PROVIDER_CONFIG_FILENAMES,
];

const JS_COMPILER_CONFIG_NAMES = ["tsconfig.json", "tsconfig.base.json", "jsconfig.json"];
const EXTERNAL_STORE_PROVIDER_SPECIFIERS = [
  "react",
  "react-dom",
  "react-dom/client",
  "use-sync-external-store/shim",
];

export const EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES = [
  ...new Set([
    ...JS_COMPILER_CONFIG_NAMES,
    ...NEXT_CONFIG_NAMES,
    ...OTHER_COMPILER_CONFIG_NAMES,
    "package.json",
    "pnpm-workspace.yaml",
  ]),
];

export interface ExternalStoreProviderSelection {
  readonly originalRoot: string;
  readonly configs: ReadonlyMap<string, string | null | undefined>;
}

const isStaticNextConfig = (filename: string, content: string): boolean => {
  const program = parseSourceText({
    filename,
    sourceText: content,
    shouldAttachParentReferences: false,
  });
  if (!isNodeOfType(program, "Program")) return false;

  const executableStatements = program.body.filter(
    (statement) => !isNodeOfType(statement, "ImportDeclaration") || statement.importKind !== "type",
  );
  if (executableStatements.length !== 1) return false;

  const exported = executableStatements[0];
  if (!isNodeOfType(exported, "ExportDefaultDeclaration")) return false;
  const config = stripParenExpression(exported.declaration);
  if (!isNodeOfType(config, "ObjectExpression")) return false;
  return config.properties.every(
    (property) =>
      isNodeOfType(property, "Property") &&
      !property.computed &&
      !property.method &&
      property.kind === "init" &&
      getStaticPropertyKeyName(property) === "reactStrictMode" &&
      isNodeOfType(property.value, "Literal") &&
      typeof property.value.value === "boolean",
  );
};

const hasDefaultJsxConfig = (content: string): boolean => {
  const config = parseTsconfigJson(content, "jsonc");
  if (!config || Array.isArray(config) || "extends" in config || "references" in config) {
    return false;
  }
  const options = config.compilerOptions;
  if (
    options !== undefined &&
    (options === null || typeof options !== "object" || Array.isArray(options))
  ) {
    return false;
  }
  return (
    (!options ||
      (!("plugins" in options) &&
        !("jsxImportSource" in options) &&
        !("jsxFactory" in options) &&
        !("jsxFragmentFactory" in options) &&
        (!("jsx" in options) || options.jsx === "react"))) &&
    !EXTERNAL_STORE_PROVIDER_SPECIFIERS.some((source) =>
      hasUnsupportedOrMatchingAlias(config, source),
    )
  );
};

const readExternalStoreConfig = (
  filename: string,
  selection: ExternalStoreProviderSelection | undefined,
  physicalRoot: string | undefined,
): string | null | undefined => {
  if (selection && physicalRoot) {
    const selectedRoot = isPathInside(filename, selection.originalRoot)
      ? selection.originalRoot
      : isPathInside(filename, physicalRoot)
        ? physicalRoot
        : undefined;
    if (selectedRoot !== undefined) {
      const rawPath = path.resolve(selection.originalRoot, path.relative(selectedRoot, filename));
      return selection.configs.has(rawPath) ? selection.configs.get(rawPath) : null;
    }
  }
  recordExistenceProbe(filename);
  recordContentProbe(filename);
  recordRealpathProbe(filename);
  const metadata = fs.lstatSync(filename, { throwIfNoEntry: false });
  if (!metadata) return undefined;
  if (!metadata.isFile() || metadata.size > CROSS_FILE_PARSE_MAX_BYTES) return null;
  return fs.readFileSync(filename, "utf8");
};

const hasStockManifestConfiguration = (content: string): boolean => {
  const manifest = parseTsconfigJson(content, "json");
  if (!manifest || Array.isArray(manifest)) return false;
  const pnpm = manifest.pnpm;
  return (
    manifest.babel === undefined &&
    manifest.browser === undefined &&
    manifest.alias === undefined &&
    manifest.source === undefined &&
    manifest.overrides === undefined &&
    manifest.resolutions === undefined &&
    (pnpm === undefined ||
      (pnpm !== null &&
        typeof pnpm === "object" &&
        !Array.isArray(pnpm) &&
        !("overrides" in pnpm) &&
        !("patchedDependencies" in pnpm))) &&
    !EXTERNAL_STORE_PROVIDER_SPECIFIERS.some((name) => name.split("/")[0] === manifest.name)
  );
};

export const hasOnlyStaticNextCompilerConfig = (
  filename: string,
  selection?: ExternalStoreProviderSelection,
): boolean => {
  if (!path.isAbsolute(filename)) return false;
  recordExistenceProbe(filename);
  recordRealpathProbe(filename);
  try {
    const physicalFilename = fs.realpathSync.native(filename);
    const physicalRoot = selection && fs.realpathSync.native(selection.originalRoot);
    if (
      selection &&
      (!physicalRoot ||
        !isPathInside(filename, selection.originalRoot) ||
        physicalFilename !==
          path.resolve(physicalRoot, path.relative(selection.originalRoot, filename)))
    ) {
      return false;
    }
    const directories = new Set<string>();
    let foundManifest = false;
    for (const start of [path.dirname(filename), path.dirname(physicalFilename)]) {
      for (
        let directory = start;
        !directories.has(directory);
        directory = path.dirname(directory)
      ) {
        directories.add(directory);
        for (const name of EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES) {
          const configFile = path.join(directory, name);
          const content = readExternalStoreConfig(configFile, selection, physicalRoot);
          if (content === undefined) continue;
          if (content === null) return false;
          if (name === "package.json") {
            if (!hasStockManifestConfiguration(content)) return false;
            foundManifest = true;
          } else if (name === "pnpm-workspace.yaml") {
            if (/^\s*(?:overrides|patchedDependencies)\s*:/m.test(content)) return false;
          } else if (JS_COMPILER_CONFIG_NAMES.includes(name)) {
            if (!hasDefaultJsxConfig(content)) return false;
          } else if (
            !NEXT_CONFIG_NAMES.includes(name) ||
            !isStaticNextConfig(configFile, content)
          ) {
            return false;
          }
        }
      }
    }
    return foundManifest;
  } catch {
    return false;
  }
};
