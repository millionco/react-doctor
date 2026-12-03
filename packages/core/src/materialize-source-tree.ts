import { hash } from "node:crypto";
import {
  DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS,
  EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES,
  JSX_RUNTIME_CONFIG_FILENAMES,
  type ExternalStoreProviderSelection,
  JSX_COMPILER_MANIFEST_FILENAME,
  hasConfiguredJsxRuntimeAbove,
  hasConfiguredJsxRuntimeInManifest,
  UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME,
  mayNeedJsxRuntimeConfiguration,
  getUnverifiedReactCompilerSnapshotFilename,
  hasAlternateInstalledReactProvider,
  REACT_IMPORT_SNAPSHOT_COMPILER_NAMES,
  type ReactStateProviderScope,
  hasConfiguredReactImportOverrideAbove,
  getReactProviderMaterializationKind,
  mayUseAppendOnlyExternalStoreProvider,
  mayUseClosedFluentClassCleanup,
  mayUseFixedLiteralJsxReduction,
  hasStockInstalledReactJsxRuntime,
  mayUseGuardedNestedCopyReactHost,
  mayUseIdentityUpdaterReactProvider,
  mayUseMemoRefGetterProvider,
  mayUseQualifiedSharedWindowTimeoutCleanup,
  mayUseReactStateProvider,
  mayUseUndefinedIntrinsicRole,
  UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME,
} from "oxlint-plugin-react-doctor/core";
import * as Effect from "effect/Effect";
import fs from "node:fs";
import path from "node:path";
import { parseSync } from "oxc-parser";
import { LINT_IGNORE_STYLE_FILENAMES, LINT_LINGUIST_FILENAME } from "./constants.js";
import type { ReactDoctorError } from "./errors.js";
import {
  JSX_ONLY_RUNTIME_CONFIG_FILENAMES,
  LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
  STAGED_FILES_PROJECT_CONFIG_FILENAMES,
} from "./runners/oxlint/constants.js";
import {
  forgetSelectedDelegatedIntervalInputs,
  mayContainDelegatedClassInterval,
  recordSelectedDelegatedIntervalInputs,
} from "./runners/oxlint/create-delegated-class-interval-evidence.js";
import {
  getDelegatedIntervalBrowserPaths,
  readDelegatedIntervalBrowserRoles,
  toBrowserTreePath,
} from "./runners/oxlint/read-delegated-interval-browser-entry.js";
import type { SnapshotConfigContents } from "./services/git.js";
import { materializeIntrinsicRoleSource } from "./materialize-intrinsic-role-source.js";
import { isFile } from "./project-info/fs-utils.js";
import { ancestorDirectories } from "./utils/ancestor-directories.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";
import { materializeReactProviderLinks } from "./utils/materialize-react-provider-links.js";

const readReactProviderMaterializationKind = (filename: string, source: string) => {
  if (
    !mayUseReactStateProvider(source) &&
    !mayUseClosedFluentClassCleanup(source) &&
    !mayUseIdentityUpdaterReactProvider(source) &&
    !mayUseMemoRefGetterProvider(source)
  )
    return null;
  try {
    const parsed = parseSync(filename, source);
    return getReactProviderMaterializationKind(
      source,
      parsed.errors.some((error) => error.severity === "Error")
        ? undefined
        : parsed.module.staticImports,
    );
  } catch {
    return getReactProviderMaterializationKind(source);
  }
};

const isExactRegularFile = (filename: string, content: string): boolean => {
  const stat = fs.lstatSync(filename, { throwIfNoEntry: false });
  return Boolean(
    stat?.isFile() &&
    stat.size === Buffer.byteLength(content) &&
    fs.readFileSync(filename, "utf8") === content,
  );
};

const hasUnprojectedPrimaryCompilerConfig = (directory: string): boolean => {
  try {
    const originalRoot = path.resolve(directory);
    const importRoots = new Set([originalRoot, fs.realpathSync.native(originalRoot)]);
    for (const root of importRoots) {
      for (const ancestor of ancestorDirectories(root, { includeStart: false })) {
        if (
          ["tsconfig.json", "jsconfig.json"].some((name) =>
            Boolean(fs.lstatSync(path.join(ancestor, name), { throwIfNoEntry: false })),
          )
        ) {
          return true;
        }
      }
    }
    return false;
  } catch {
    return true;
  }
};

export interface MaterializedTree {
  readonly tempDirectory: string;
  readonly materializedFiles: ReadonlyArray<string>;
  readonly unmaterializedFiles: ReadonlyArray<string>;
  readonly reactProviderCandidateFiles?: ReadonlyArray<string>;
  readonly omittedHeadRuntimeConfigs?: ReadonlySet<string>;
  readonly reactStateProviderScope?: ReactStateProviderScope;
  readonly cleanup: () => void;
}

/**
 * Writes a set of source files (supplied by `readContent` — e.g.
 * `git show <ref>:<path>` for a baseline tree, or `git show :<path>` for the
 * index) into a temp tree that mirrors the project layout. For renderer-sensitive
 * sources, select JSX compiler configuration from the same Git snapshot. Copy
 * other project configuration using the existing workspace policy.
 * Per-file read failures skip that file (the scan proceeds with whatever read
 * cleanly) rather than sinking the whole snapshot.
 */
export const materializeSourceTree = (input: {
  readonly directory: string;
  readonly files: ReadonlyArray<string>;
  readonly tempDirectory: string;
  readonly hasExternalJsxRuntimeConfig?: boolean;
  readonly readContent: (relativePath: string) => Effect.Effect<string | null, ReactDoctorError>;
  readonly readSnapshotConfig?: (
    paths: ReadonlySet<string>,
    checkedAncestorConfigNames?: ReadonlyArray<string>,
    jsxCompilerPaths?: ReadonlySet<string>,
  ) => Effect.Effect<SnapshotConfigContents | null, ReactDoctorError>;
  /**
   * Tree-relative subdirectories that are themselves project roots (a
   * monorepo's packages). Their config files are copied too, so each one
   * resolves its own React version, tsconfig, and lint config.
   */
  readonly configSubdirectories?: ReadonlyArray<string>;
  readonly snapshotConfigPaths?: ReadonlyArray<string>;
  readonly readSnapshotPaths?: () => Effect.Effect<ReadonlyArray<string> | null, ReactDoctorError>;
}): Effect.Effect<MaterializedTree, ReactDoctorError> =>
  Effect.gen(function* () {
    const materializedFiles: string[] = [];
    const unmaterializedFiles: string[] = [];
    const reactProviderFiles: string[] = [];
    let hasFluentClassProviderCandidate = false;
    let hasUnprojectedFluentClassProviderConfig = false;
    const physicalReactProviderFiles: string[] = [];
    const externalStoreProviderConfigPaths = new Set<string>();
    let externalStoreProviderSelection: ExternalStoreProviderSelection | undefined;
    const reactProviderJsxFiles = new Set<string>();
    const omittedHeadRuntimeConfigs = new Set<string>();
    let selectedJsxCompilerConfigs: ReactStateProviderScope["selectedJsxCompilerConfigs"];
    const resolvedTempDirectory = path.resolve(input.tempDirectory);
    const jsxConfigDirectories = new Set<string>();
    const intrinsicRoleCandidatePaths = new Set<string>();
    const delegatedIntervalSourcePaths = new Set<string>();
    for (const relativePath of input.files) {
      const content = yield* input.readContent(relativePath).pipe(Effect.orElseSucceed(() => null));
      if (content === null) {
        unmaterializedFiles.push(relativePath);
        continue;
      }
      const candidateTargetPath = path.resolve(resolvedTempDirectory, relativePath);
      if (!isPathInsideDirectory(candidateTargetPath, resolvedTempDirectory)) {
        unmaterializedFiles.push(relativePath);
        continue;
      }
      yield* Effect.sync(() => {
        fs.mkdirSync(path.dirname(candidateTargetPath), { recursive: true });
        fs.writeFileSync(candidateTargetPath, content);
      });
      materializedFiles.push(relativePath);
      if (
        relativePath.startsWith("src/") &&
        relativePath.endsWith(".tsx") &&
        mayUseUndefinedIntrinsicRole(content)
      )
        intrinsicRoleCandidatePaths.add(relativePath);
      if (
        path.dirname(relativePath) === "." &&
        relativePath.endsWith(".jsx") &&
        mayContainDelegatedClassInterval(content)
      ) {
        delegatedIntervalSourcePaths.add(toBrowserTreePath(relativePath));
      }
      if (input.readSnapshotConfig && mayUseAppendOnlyExternalStoreProvider(content)) {
        for (const directory of ancestorDirectories(path.dirname(candidateTargetPath), {
          includeStart: true,
        })) {
          const relative = path
            .relative(resolvedTempDirectory, directory)
            .split(path.sep)
            .join("/");
          for (const name of EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES) {
            externalStoreProviderConfigPaths.add(path.posix.join(relative, name));
          }
          if (directory === resolvedTempDirectory) break;
        }
      }
      const mayUseLiteralReduction = mayUseFixedLiteralJsxReduction(content);
      const needsPhysicalReactProvider =
        mayUseGuardedNestedCopyReactHost(content) ||
        mayUseQualifiedSharedWindowTimeoutCleanup(content);
      if (needsPhysicalReactProvider) physicalReactProviderFiles.push(relativePath);
      if (input.readSnapshotConfig) {
        const providerKind = readReactProviderMaterializationKind(candidateTargetPath, content);
        if (needsPhysicalReactProvider || providerKind) reactProviderFiles.push(relativePath);
        if (providerKind === "jsx") reactProviderJsxFiles.add(relativePath);
        if (providerKind && mayUseClosedFluentClassCleanup(content)) {
          hasFluentClassProviderCandidate = true;
        }
      }
      if (
        !input.readSnapshotConfig ||
        (!mayUseLiteralReduction && !mayNeedJsxRuntimeConfiguration(content))
      )
        continue;
      for (const ancestor of ancestorDirectories(path.dirname(candidateTargetPath), {
        includeStart: true,
      })) {
        jsxConfigDirectories.add(path.relative(resolvedTempDirectory, ancestor));
        if (ancestor === resolvedTempDirectory) break;
      }
    }
    const jsxConfigPaths = new Set<string>();
    for (const subdirectory of jsxConfigDirectories) {
      for (const filename of JSX_RUNTIME_CONFIG_FILENAMES) {
        jsxConfigPaths.add(path.posix.join(subdirectory.split(path.sep).join("/"), filename));
      }
    }
    const selectedJsxConfigSnapshot =
      jsxConfigPaths.size > 0 && input.readSnapshotConfig
        ? yield* input.readSnapshotConfig(jsxConfigPaths).pipe(Effect.orElseSucceed(() => null))
        : undefined;
    const selectedJsxConfigs =
      selectedJsxConfigSnapshot === null ? null : selectedJsxConfigSnapshot?.configs;
    const sourceDirectory = path.resolve(input.directory);
    if (input.readSnapshotConfig && externalStoreProviderConfigPaths.size > 0) {
      const selected = yield* input
        .readSnapshotConfig(
          externalStoreProviderConfigPaths,
          EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES,
        )
        .pipe(Effect.orElseSucceed(() => null));
      if (selected !== null && !selected.hasUnverifiedJsxConfigAncestor) {
        externalStoreProviderSelection = {
          originalRoot: sourceDirectory,
          configs: new Map(
            [...externalStoreProviderConfigPaths].map((relativePath) => [
              path.resolve(sourceDirectory, relativePath),
              selected.configs.get(relativePath),
            ]),
          ),
        };
      }
    }
    const projectDirectories = new Set(["", ...(input.configSubdirectories ?? [])]);
    const intermediateDirectories = new Set<string>();
    for (const subdirectory of projectDirectories) {
      const projectDirectory = path.resolve(sourceDirectory, subdirectory);
      if (!isPathInsideDirectory(projectDirectory, sourceDirectory)) continue;
      for (const ancestor of ancestorDirectories(projectDirectory, { includeStart: false })) {
        if (!isPathInsideDirectory(ancestor, sourceDirectory)) break;
        const relativeDirectory = path.relative(sourceDirectory, ancestor);
        if (!projectDirectories.has(relativeDirectory))
          intermediateDirectories.add(relativeDirectory);
      }
    }
    const resolutionDirectories = new Set<string>();
    for (const relativeFilePath of materializedFiles) {
      const fileDirectory = path.dirname(path.resolve(sourceDirectory, relativeFilePath));
      for (const directory of ancestorDirectories(fileDirectory, { includeStart: true })) {
        if (!isPathInsideDirectory(directory, sourceDirectory)) break;
        const subdirectory = path.relative(sourceDirectory, directory);
        if (!projectDirectories.has(subdirectory)) resolutionDirectories.add(subdirectory);
      }
    }
    const configFilesByDirectory = new Map<string, ReadonlyArray<string>>();
    for (const directory of projectDirectories) {
      configFilesByDirectory.set(directory, STAGED_FILES_PROJECT_CONFIG_FILENAMES);
    }
    for (const directory of resolutionDirectories) {
      configFilesByDirectory.set(directory, LINT_MODULE_RESOLUTION_CONFIG_FILENAMES);
    }
    for (const directory of intermediateDirectories) {
      configFilesByDirectory.set(directory, [
        ...(configFilesByDirectory.get(directory) ?? ["package.json", "pnpm-workspace.yaml"]),
        "nx.json",
        ...LINT_IGNORE_STYLE_FILENAMES,
        LINT_LINGUIST_FILENAME,
      ]);
    }
    const snapshotConfigPaths = new Set(input.snapshotConfigPaths);
    const moduleResolutionNames = new Set<string>(LINT_MODULE_RESOLUTION_CONFIG_FILENAMES);
    for (const [subdirectory, filenames] of configFilesByDirectory) {
      for (const filename of filenames) {
        const sourcePath = path.join(sourceDirectory, subdirectory, filename);
        const targetPath = path.resolve(resolvedTempDirectory, subdirectory, filename);
        if (!isPathInsideDirectory(targetPath, resolvedTempDirectory) || fs.existsSync(targetPath))
          continue;
        const relativePath = path.posix.join(subdirectory.replaceAll("\\", "/"), filename);
        if (
          filename !== JSX_COMPILER_MANIFEST_FILENAME &&
          jsxConfigPaths.has(relativePath) &&
          selectedJsxConfigs != null &&
          selectedJsxConfigs.get(relativePath) !== null
        ) {
          continue;
        }
        const useSnapshotConfig =
          input.snapshotConfigPaths !== undefined && moduleResolutionNames.has(filename);
        const snapshotContent =
          useSnapshotConfig && snapshotConfigPaths.has(relativePath)
            ? yield* input.readContent(relativePath).pipe(Effect.orElseSucceed(() => null))
            : null;
        yield* Effect.sync(() => {
          if (snapshotContent !== null) {
            fs.mkdirSync(path.dirname(targetPath), { recursive: true });
            fs.writeFileSync(targetPath, snapshotContent);
          } else if (!useSnapshotConfig && isFile(sourcePath)) {
            fs.mkdirSync(path.dirname(targetPath), { recursive: true });
            fs.cpSync(sourcePath, targetPath);
          }
        });
      }
    }
    yield* Effect.sync(() =>
      materializeReactProviderLinks(
        sourceDirectory,
        resolvedTempDirectory,
        new Set([...projectDirectories, ...resolutionDirectories]),
        input.readSnapshotConfig === undefined,
        physicalReactProviderFiles,
      ),
    );
    if (reactProviderFiles.length > 0 && input.readSnapshotConfig) {
      const configPaths = new Set<string>();
      const jsxCompilerPaths = new Set<string>();
      const compilerNames: ReadonlySet<string> = new Set(REACT_IMPORT_SNAPSHOT_COMPILER_NAMES);
      const jsxProviderConfigNames = [
        ...LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
        ...JSX_ONLY_RUNTIME_CONFIG_FILENAMES,
      ];
      for (const relativePath of reactProviderFiles) {
        const checkJsx = reactProviderJsxFiles.has(relativePath);
        const configNames = checkJsx
          ? jsxProviderConfigNames
          : LINT_MODULE_RESOLUTION_CONFIG_FILENAMES;
        const sourceDirectory = path.dirname(path.resolve(resolvedTempDirectory, relativePath));
        for (const ancestor of ancestorDirectories(sourceDirectory, { includeStart: true })) {
          const subdirectory = path
            .relative(resolvedTempDirectory, ancestor)
            .split(path.sep)
            .join("/");
          for (const configName of configNames) {
            const configPath = path.posix.join(subdirectory, configName);
            configPaths.add(configPath);
            if (checkJsx && compilerNames.has(configName)) jsxCompilerPaths.add(configPath);
          }
          if (ancestor === resolvedTempDirectory) break;
        }
      }
      const selectedConfigs = yield* input
        .readSnapshotConfig(
          configPaths,
          reactProviderJsxFiles.size > 0
            ? jsxProviderConfigNames
            : LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
          reactProviderJsxFiles.size > 0 ? jsxCompilerPaths : undefined,
        )
        .pipe(Effect.orElseSucceed(() => null));
      yield* Effect.sync(() => {
        const markUnverified = (directory: string) => {
          fs.writeFileSync(path.join(directory, UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME), "");
        };
        if (selectedConfigs === null) {
          markUnverified(resolvedTempDirectory);
          return;
        }

        if (selectedConfigs.jsxCompilerConfigs) {
          selectedJsxCompilerConfigs = new Map(
            [...selectedConfigs.jsxCompilerConfigs].map(([relative, content]) => [
              path.resolve(resolvedTempDirectory, relative),
              content,
            ]),
          );
        }
        // Preserve the copied resolver files for all other rules and project
        // discovery. Only this rule's provider check uses the attested absence.
        const originalRoot = path.resolve(input.directory);
        let physicalOriginalRoot: string;
        try {
          physicalOriginalRoot = fs.realpathSync.native(originalRoot);
        } catch {
          markUnverified(resolvedTempDirectory);
          return;
        }
        const omittedOriginalConfigs = new Set<string>();
        const headOnlyOriginalConfigs = new Set<string>();
        for (const [original, content] of selectedConfigs.headOnlyRuntimeConfigs ?? []) {
          try {
            if (!isExactRegularFile(original, content)) continue;
            const physicalConfig = fs.realpathSync.native(original);
            const relative = path.relative(physicalOriginalRoot, physicalConfig);
            const projectConfig = path.resolve(originalRoot, relative);
            const originalPaths = new Set([original, physicalConfig]);
            if (
              !originalPaths.has(projectConfig) &&
              isExactRegularFile(projectConfig, content) &&
              fs.realpathSync.native(projectConfig) === physicalConfig
            ) {
              originalPaths.add(projectConfig);
            }
            for (const originalPath of originalPaths) headOnlyOriginalConfigs.add(originalPath);
            if (!isPathInsideDirectory(physicalConfig, physicalOriginalRoot)) {
              for (const originalPath of originalPaths) omittedOriginalConfigs.add(originalPath);
              continue;
            }
            const copied = path.resolve(resolvedTempDirectory, relative);
            if (isExactRegularFile(copied, content)) {
              omittedHeadRuntimeConfigs.add(copied);
              omittedHeadRuntimeConfigs.add(fs.realpathSync.native(copied));
            }
          } catch {
            // A changing or unreadable live copy keeps the usual provider check.
          }
        }
        if (hasFluentClassProviderCandidate) {
          hasUnprojectedFluentClassProviderConfig = hasConfiguredReactImportOverrideAbove(
            input.directory,
            omittedOriginalConfigs,
            "react",
            true,
          );
        }
        if (hasConfiguredReactImportOverrideAbove(input.directory, omittedOriginalConfigs)) {
          markUnverified(resolvedTempDirectory);
          return;
        }
        const markJsxUnverified = (directory: string) => {
          fs.writeFileSync(path.join(directory, UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME), "");
        };
        if (
          reactProviderJsxFiles.size > 0 &&
          (selectedJsxCompilerConfigs === undefined ||
            selectedConfigs.hasUnverifiedJsxConfigAncestor ||
            hasUnprojectedPrimaryCompilerConfig(input.directory) ||
            hasConfiguredJsxRuntimeAbove(input.directory, omittedOriginalConfigs))
        ) {
          markJsxUnverified(resolvedTempDirectory);
        }
        for (const relativePath of reactProviderJsxFiles) {
          const original = path.resolve(originalRoot, relativePath);
          if (!hasStockInstalledReactJsxRuntime(original)) {
            markJsxUnverified(path.dirname(path.resolve(resolvedTempDirectory, relativePath)));
          }
        }
        for (const relativePath of configPaths) {
          const target = path.resolve(resolvedTempDirectory, relativePath);
          const original = path.resolve(originalRoot, relativePath);
          const selected = selectedConfigs.configs.get(relativePath);
          if (JSX_ONLY_RUNTIME_CONFIG_FILENAMES.includes(path.posix.basename(relativePath))) {
            try {
              if (
                selected === undefined &&
                (headOnlyOriginalConfigs.has(original) ||
                  fs.lstatSync(original, { throwIfNoEntry: false }) === undefined)
              )
                continue;
            } catch {
              // An unreadable compiler input will keep the original warning.
            }
            // Additional compiler configs only qualify this rule's JSX proof.
            // Leave them out of the temporary project used by the other rules.
            markJsxUnverified(path.dirname(target));
            continue;
          }
          try {
            const stat = fs.lstatSync(target, { throwIfNoEntry: false });
            const same =
              selected === undefined
                ? (stat === undefined || omittedHeadRuntimeConfigs.has(target)) &&
                  (headOnlyOriginalConfigs.has(original) ||
                    fs.lstatSync(original, { throwIfNoEntry: false }) === undefined)
                : selected !== null &&
                  stat?.isFile() &&
                  stat.size === Buffer.byteLength(selected) &&
                  fs.readFileSync(target, "utf8") === selected;
            if (same) continue;
          } catch {
            // An unreadable resolver input does not qualify the snapshot.
          }
          const compilerName = path.posix.basename(relativePath);
          if (selectedJsxCompilerConfigs && compilerNames.has(compilerName)) {
            // JSX verifies the selected Git blob separately. The original stock
            // state-provider verdict still takes this working-tree mismatch into account.
            fs.writeFileSync(
              path.join(
                path.dirname(target),
                getUnverifiedReactCompilerSnapshotFilename(compilerName),
              ),
              "",
            );
          } else {
            markUnverified(path.dirname(target));
          }
        }
        // A physical replacement selected by the original importer must not be lost
        // if relocating a snapshot would otherwise fall back to a stock package.
        for (const relativePath of reactProviderFiles) {
          const original = path.resolve(input.directory, relativePath);
          try {
            const importerDirectory = fs.realpathSync.native(path.dirname(original));
            const expectedDirectory = path.resolve(
              physicalOriginalRoot,
              path.dirname(relativePath),
            );
            if (
              importerDirectory === expectedDirectory &&
              !hasAlternateInstalledReactProvider(
                original,
                "react",
                undefined,
                headOnlyOriginalConfigs,
              )
            ) {
              continue;
            }
          } catch {
            // A relocated or unreadable original importer leaves provider selection open.
          }
          markUnverified(path.dirname(path.resolve(resolvedTempDirectory, relativePath)));
        }
      });
    }
    if (selectedJsxConfigs !== undefined) {
      yield* Effect.sync(() => {
        // The selected Git tree cannot carry compiler configs outside its
        // checkout, but ordinary lint sees those ancestors.
        let unverified =
          selectedJsxConfigs === null ||
          (input.hasExternalJsxRuntimeConfig ?? hasConfiguredJsxRuntimeAbove(input.directory));
        for (const [relativePath, content] of selectedJsxConfigs ?? []) {
          const targetPath = path.resolve(resolvedTempDirectory, relativePath);
          if (
            !jsxConfigPaths.has(relativePath) ||
            !isPathInsideDirectory(targetPath, resolvedTempDirectory)
          ) {
            unverified = true;
            continue;
          }
          if (content === null) {
            unverified = true;
            continue;
          }
          if (path.posix.basename(relativePath) === JSX_COMPILER_MANIFEST_FILENAME) {
            if (hasConfiguredJsxRuntimeInManifest(content)) unverified = true;
            continue;
          }
          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
          fs.writeFileSync(targetPath, content);
        }
        if (unverified) {
          fs.writeFileSync(
            path.join(resolvedTempDirectory, UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME),
            "",
          );
        }
      });
    }
    if (delegatedIntervalSourcePaths.size > 0 && input.readSnapshotConfig) {
      const readIndex = (): { path: string; sha256: string } | null => {
        const indexPath = path.join(sourceDirectory, ".git", "index");
        try {
          if (
            process.env.GIT_INDEX_FILE ||
            fs.realpathSync(indexPath) !== indexPath ||
            !fs.lstatSync(indexPath).isFile()
          )
            return null;
          return { path: indexPath, sha256: hash("sha256", fs.readFileSync(indexPath)) };
        } catch {
          return null;
        }
      };
      const index = input.readSnapshotPaths === undefined ? null : readIndex();
      const html = yield* input
        .readSnapshotConfig(new Set(["index.html"]))
        .pipe(Effect.orElseSucceed(() => null));
      const selectedHtml = html?.configs.get("index.html");
      const roles = readDelegatedIntervalBrowserRoles(selectedHtml);
      if (roles) {
        const selectedPaths =
          input.snapshotConfigPaths ??
          (input.readSnapshotPaths
            ? yield* input.readSnapshotPaths().pipe(Effect.orElseSucceed(() => null))
            : null);
        const snapshot = yield* input
          .readSnapshotConfig(
            new Set([
              ...DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS,
              ...getDelegatedIntervalBrowserPaths(roles),
              ...delegatedIntervalSourcePaths,
            ]),
          )
          .pipe(Effect.orElseSucceed(() => null));
        const indexCurrent =
          input.readSnapshotPaths === undefined ||
          (index !== null && readIndex()?.sha256 === index.sha256);
        if (
          indexCurrent &&
          selectedPaths &&
          snapshot &&
          snapshot.configs.get("index.html") === selectedHtml
        ) {
          recordSelectedDelegatedIntervalInputs(resolvedTempDirectory, {
            originalRoot: sourceDirectory,
            configs: snapshot.configs,
            files: selectedPaths,
            index,
          });
        }
      }
    }
    const selectedIntrinsicRoleRoot =
      input.readSnapshotConfig && intrinsicRoleCandidatePaths.size > 0
        ? yield* materializeIntrinsicRoleSource({
            sourceDirectory,
            temporaryDirectory: resolvedTempDirectory,
            candidatePaths: intrinsicRoleCandidatePaths,
            snapshotPaths: input.snapshotConfigPaths,
            readSnapshotPaths: input.readSnapshotPaths,
            readSnapshotConfig: input.readSnapshotConfig,
          })
        : null;
    return {
      tempDirectory: input.tempDirectory,
      materializedFiles,
      unmaterializedFiles,
      ...(reactProviderFiles.length > 0 ? { reactProviderCandidateFiles: reactProviderFiles } : {}),
      omittedHeadRuntimeConfigs,
      reactStateProviderScope: {
        rootDirectory: resolvedTempDirectory,
        omittedRuntimeConfigs: omittedHeadRuntimeConfigs,
        selectedJsxCompilerConfigs,
        externalStoreProviderSelection,
        hasUnprojectedFluentClassProviderConfig,
        selectedIntrinsicRoleBuild: selectedIntrinsicRoleRoot
          ? { sourceRoot: selectedIntrinsicRoleRoot, installedRoot: sourceDirectory }
          : undefined,
      },
      cleanup: () => {
        forgetSelectedDelegatedIntervalInputs(resolvedTempDirectory);
        try {
          fs.rmSync(input.tempDirectory, { recursive: true, force: true });
          if (selectedIntrinsicRoleRoot)
            fs.rmSync(selectedIntrinsicRoleRoot, { recursive: true, force: true });
        } catch {
          // Best-effort cleanup; OS tempdir reapers eventually run.
        }
      },
    } satisfies MaterializedTree;
  });
