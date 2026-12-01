import {
  JSX_RUNTIME_CONFIG_FILENAMES,
  JSX_COMPILER_MANIFEST_FILENAME,
  hasConfiguredJsxRuntimeAbove,
  hasConfiguredJsxRuntimeInManifest,
  UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME,
  mayNeedJsxRuntimeConfiguration,
} from "oxlint-plugin-react-doctor/core";
import * as Effect from "effect/Effect";
import fs from "node:fs";
import path from "node:path";
import {
  LINT_IGNORE_STYLE_FILENAMES,
  LINT_LINGUIST_FILENAME,
  LINT_MODULE_RESOLUTION_CONFIG_FILENAMES,
  STAGED_FILES_PROJECT_CONFIG_FILENAMES,
} from "./constants.js";
import type { ReactDoctorError } from "./errors.js";
import { isFile } from "./project-info/fs-utils.js";
import { ancestorDirectories } from "./utils/ancestor-directories.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";
import { materializeReactProviderLinks } from "./utils/materialize-react-provider-links.js";

export interface MaterializedTree {
  readonly tempDirectory: string;
  readonly materializedFiles: ReadonlyArray<string>;
  readonly unmaterializedFiles: ReadonlyArray<string>;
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
  readonly readSnapshotConfig?: (
    paths: ReadonlySet<string>,
  ) => Effect.Effect<ReadonlyMap<string, string | null> | null, ReactDoctorError>;
  readonly readContent: (relativePath: string) => Effect.Effect<string | null, ReactDoctorError>;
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
    const resolvedTempDirectory = path.resolve(input.tempDirectory);
    const jsxConfigDirectories = new Set<string>();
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
      if (!input.readSnapshotConfig || !mayNeedJsxRuntimeConfiguration(content)) continue;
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
    const selectedJsxConfigs =
      jsxConfigPaths.size > 0 && input.readSnapshotConfig
        ? yield* input.readSnapshotConfig(jsxConfigPaths).pipe(Effect.orElseSucceed(() => null))
        : undefined;
    yield* Effect.sync(() => {
      const sourceDirectory = path.resolve(input.directory);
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
      const copyConfigs = (subdirectory: string, filenames: ReadonlyArray<string>): void => {
        for (const configFilename of filenames) {
          const relativePath = path.posix.join(
            subdirectory.split(path.sep).join("/"),
            configFilename,
          );
          // Keep the legacy input for other rules if Git cannot attest this
          // path. The snapshot marker below still vetoes the new JSX proof.
          if (
            configFilename !== JSX_COMPILER_MANIFEST_FILENAME &&
            jsxConfigPaths.has(relativePath) &&
            selectedJsxConfigs != null &&
            selectedJsxConfigs.get(relativePath) !== null
          )
            continue;
          const sourcePath = path.join(input.directory, subdirectory, configFilename);
          const targetPath = path.resolve(resolvedTempDirectory, subdirectory, configFilename);
          if (!isPathInsideDirectory(targetPath, resolvedTempDirectory)) continue;
          if (isFile(sourcePath) && !fs.existsSync(targetPath)) {
            fs.mkdirSync(path.dirname(targetPath), { recursive: true });
            fs.cpSync(sourcePath, targetPath);
          }
        }
      };
      for (const subdirectory of projectDirectories) {
        copyConfigs(subdirectory, STAGED_FILES_PROJECT_CONFIG_FILENAMES);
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
      for (const subdirectory of resolutionDirectories) {
        copyConfigs(subdirectory, LINT_MODULE_RESOLUTION_CONFIG_FILENAMES);
      }
      for (const subdirectory of intermediateDirectories) {
        copyConfigs(subdirectory, [
          "package.json",
          "pnpm-workspace.yaml",
          "nx.json",
          ...LINT_IGNORE_STYLE_FILENAMES,
          LINT_LINGUIST_FILENAME,
        ]);
      }
      materializeReactProviderLinks(
        sourceDirectory,
        resolvedTempDirectory,
        new Set([...projectDirectories, ...resolutionDirectories]),
      );
    });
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
    return {
      tempDirectory: input.tempDirectory,
      materializedFiles,
      unmaterializedFiles,
      cleanup: () => {
        try {
          fs.rmSync(input.tempDirectory, { recursive: true, force: true });
        } catch {
          // Best-effort cleanup; OS tempdir reapers eventually run.
        }
      },
    } satisfies MaterializedTree;
  });
