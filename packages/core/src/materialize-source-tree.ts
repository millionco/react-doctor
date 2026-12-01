import {
  hasAlternateInstalledReactProvider,
  hasConfiguredReactImportOverrideAbove,
  hasConfiguredJsxRuntimeAbove,
  mayHaveDenseLiteralRowWriter,
  UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME,
  mayUseReactStateProvider,
  UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME,
} from "oxlint-plugin-react-doctor/core";
import * as Effect from "effect/Effect";
import fs from "node:fs";
import path from "node:path";
import { parseSync } from "oxc-parser";
import {
  LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
  JSX_ONLY_RUNTIME_CONFIG_FILENAMES,
  STAGED_FILES_PROJECT_CONFIG_FILENAMES,
} from "./constants.js";
import type { ReactDoctorError } from "./errors.js";
import type { SnapshotConfigContents } from "./services/git.js";
import { isFile } from "./project-info/fs-utils.js";
import { ancestorDirectories } from "./utils/ancestor-directories.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";
import { materializeReactProviderLinks } from "./utils/materialize-react-provider-links.js";

const mayUseNamedReactStateProvider = (filename: string, source: string): boolean => {
  if (!mayUseReactStateProvider(source)) return false;
  try {
    const parsed = parseSync(filename, source);
    return (
      parsed.errors.some((error) => error.severity === "Error") ||
      parsed.module.staticImports.some(
        (entry) =>
          entry.moduleRequest.value === "react" &&
          entry.entries.some(
            (binding) => !binding.isType && binding.importName.name === "useState",
          ),
      )
    );
  } catch {
    return true;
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

export interface MaterializedTree {
  readonly tempDirectory: string;
  readonly materializedFiles: ReadonlyArray<string>;
  readonly unmaterializedFiles: ReadonlyArray<string>;
  readonly reactProviderCandidateFiles?: ReadonlyArray<string>;
  readonly omittedHeadRuntimeConfigs?: ReadonlySet<string>;
  readonly cleanup: () => void;
}

/**
 * Writes a set of source files (supplied by `readContent` — e.g.
 * `git show <ref>:<path>` for a baseline tree, or `git show :<path>` for the
 * index) into a temp tree that mirrors the project layout, copying the
 * well-known project-config files from `directory` so oxlint resolves
 * tsconfig / lint config identically to the working tree. Shared by the staged
 * and baseline scan paths so the zip-slip guard lives in one audited place.
 * Per-file read failures skip that file (the scan proceeds with whatever read
 * cleanly) rather than sinking the whole snapshot.
 */
export const materializeSourceTree = (input: {
  readonly directory: string;
  readonly files: ReadonlyArray<string>;
  readonly tempDirectory: string;
  readonly readContent: (relativePath: string) => Effect.Effect<string | null, ReactDoctorError>;
  readonly readSnapshotConfig?: (
    paths: ReadonlySet<string>,
    checkedAncestorConfigNames: ReadonlyArray<string>,
  ) => Effect.Effect<SnapshotConfigContents | null, ReactDoctorError>;
  /**
   * Tree-relative subdirectories that are themselves project roots (a
   * monorepo's packages). Their config files are copied too, so each one
   * resolves its own React version, tsconfig, and lint config.
   */
  readonly configSubdirectories?: ReadonlyArray<string>;
}): Effect.Effect<MaterializedTree, ReactDoctorError> =>
  Effect.gen(function* () {
    const materializedFiles: string[] = [];
    const unmaterializedFiles: string[] = [];
    const reactProviderFiles: string[] = [];
    const denseRowProviderFiles = new Set<string>();
    const omittedHeadRuntimeConfigs = new Set<string>();
    const resolvedTempDirectory = path.resolve(input.tempDirectory);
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
      if (input.readSnapshotConfig && mayUseNamedReactStateProvider(candidateTargetPath, content)) {
        reactProviderFiles.push(relativePath);
        if (mayHaveDenseLiteralRowWriter(content)) denseRowProviderFiles.add(relativePath);
      }
    }
    yield* Effect.sync(() => {
      const projectSubdirectories = new Set(["", ...(input.configSubdirectories ?? [])]);
      const moduleResolutionSubdirectories = new Set<string>();
      for (const sourceFile of materializedFiles) {
        const sourceDirectory = path.resolve(input.directory, path.dirname(sourceFile));
        for (const ancestor of ancestorDirectories(sourceDirectory, { includeStart: true })) {
          if (!isPathInsideDirectory(ancestor, input.directory)) break;
          moduleResolutionSubdirectories.add(path.relative(input.directory, ancestor));
        }
      }
      const configSubdirectories = new Set([
        ...projectSubdirectories,
        ...moduleResolutionSubdirectories,
      ]);
      materializeReactProviderLinks(input.directory, resolvedTempDirectory, configSubdirectories);
      for (const subdirectory of configSubdirectories) {
        const configFilenames = projectSubdirectories.has(subdirectory)
          ? STAGED_FILES_PROJECT_CONFIG_FILENAMES
          : LINT_MODULE_RESOLUTION_CONFIG_FILENAMES;
        for (const configFilename of configFilenames) {
          const sourcePath = path.join(input.directory, subdirectory, configFilename);
          const targetPath = path.resolve(resolvedTempDirectory, subdirectory, configFilename);
          if (!isPathInsideDirectory(targetPath, resolvedTempDirectory)) continue;
          if (isFile(sourcePath) && !fs.existsSync(targetPath)) {
            fs.mkdirSync(path.dirname(targetPath), { recursive: true });
            fs.cpSync(sourcePath, targetPath);
          }
        }
      }
    });
    if (reactProviderFiles.length > 0 && input.readSnapshotConfig) {
      const configPaths = new Set<string>();
      const denseRowConfigNames = [
        ...LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
        ...JSX_ONLY_RUNTIME_CONFIG_FILENAMES,
      ];
      for (const relativePath of reactProviderFiles) {
        const sourceDirectory = path.dirname(path.resolve(resolvedTempDirectory, relativePath));
        for (const ancestor of ancestorDirectories(sourceDirectory, { includeStart: true })) {
          const subdirectory = path
            .relative(resolvedTempDirectory, ancestor)
            .split(path.sep)
            .join("/");
          const configNames = denseRowProviderFiles.has(relativePath)
            ? denseRowConfigNames
            : LINT_MODULE_RESOLUTION_CONFIG_FILENAMES;
          for (const configName of configNames) {
            configPaths.add(path.posix.join(subdirectory, configName));
          }
          if (ancestor === resolvedTempDirectory) break;
        }
      }
      const selectedConfigs = yield* input
        .readSnapshotConfig(
          configPaths,
          denseRowProviderFiles.size > 0
            ? denseRowConfigNames
            : LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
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

        // Preserve the copied resolver files for all other rules and project
        // discovery. Only this rule's provider check uses the attested absence.
        const originalRoot = path.resolve(input.directory);
        const omittedOriginalConfigs = new Set<string>();
        const headOnlyOriginalConfigs = new Set<string>();
        for (const [original, content] of selectedConfigs.headOnlyRuntimeConfigs ?? []) {
          try {
            if (!isExactRegularFile(original, content)) continue;
            headOnlyOriginalConfigs.add(original);
            headOnlyOriginalConfigs.add(fs.realpathSync.native(original));
            if (!isPathInsideDirectory(original, originalRoot)) {
              omittedOriginalConfigs.add(fs.realpathSync.native(original));
              omittedOriginalConfigs.add(original);
              continue;
            }
            const relative = path.relative(originalRoot, original);
            const copied = path.resolve(resolvedTempDirectory, relative);
            if (isExactRegularFile(copied, content)) omittedHeadRuntimeConfigs.add(copied);
          } catch {
            // A changing or unreadable live copy keeps the usual provider check.
          }
        }
        if (hasConfiguredReactImportOverrideAbove(input.directory, omittedOriginalConfigs)) {
          markUnverified(resolvedTempDirectory);
          return;
        }
        const markJsxUnverified = (directory: string) => {
          fs.writeFileSync(path.join(directory, UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME), "");
        };
        if (
          denseRowProviderFiles.size > 0 &&
          (selectedConfigs.hasUnverifiedJsxConfigAncestor ||
            hasConfiguredJsxRuntimeAbove(input.directory, omittedOriginalConfigs))
        ) {
          markJsxUnverified(resolvedTempDirectory);
        }
        for (const relativePath of configPaths) {
          const target = path.resolve(resolvedTempDirectory, relativePath);
          const selected = selectedConfigs.configs.get(relativePath);
          if (JSX_ONLY_RUNTIME_CONFIG_FILENAMES.includes(path.posix.basename(relativePath))) {
            const original = path.resolve(originalRoot, relativePath);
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
                ? stat === undefined || omittedHeadRuntimeConfigs.has(target)
                : selected !== null &&
                  stat?.isFile() &&
                  stat.size === Buffer.byteLength(selected) &&
                  fs.readFileSync(target, "utf8") === selected;
            if (same) continue;
          } catch {
            // An unreadable resolver input does not qualify the snapshot.
          }
          markUnverified(path.dirname(target));
        }
        // A physical replacement selected by the original importer must not be lost
        // if relocating a snapshot would otherwise fall back to a stock package.
        for (const relativePath of reactProviderFiles) {
          const original = path.resolve(input.directory, relativePath);
          try {
            const physicalRoot = fs.realpathSync.native(input.directory);
            const importerDirectory = fs.realpathSync.native(path.dirname(original));
            const expectedDirectory = path.resolve(physicalRoot, path.dirname(relativePath));
            if (
              importerDirectory === expectedDirectory &&
              !hasAlternateInstalledReactProvider(original)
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
    return {
      tempDirectory: input.tempDirectory,
      materializedFiles,
      unmaterializedFiles,
      ...(reactProviderFiles.length > 0 ? { reactProviderCandidateFiles: reactProviderFiles } : {}),
      omittedHeadRuntimeConfigs,
      cleanup: () => {
        try {
          fs.rmSync(input.tempDirectory, { recursive: true, force: true });
        } catch {
          // Best-effort cleanup; OS tempdir reapers eventually run.
        }
      },
    } satisfies MaterializedTree;
  });
