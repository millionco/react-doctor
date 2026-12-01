import * as Effect from "effect/Effect";
import fs from "node:fs";
import path from "node:path";
import { mayUseGuardedNestedCopyReactHost } from "oxlint-plugin-react-doctor/core";
import {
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
  /**
   * Tree-relative subdirectories that are themselves project roots (a
   * monorepo's packages). Their config files are copied too, so each one
   * resolves its own React version, tsconfig, and lint config.
   */
  readonly configSubdirectories?: ReadonlyArray<string>;
  /** Read the selected Git view's config paths when a provider-sensitive source needs them. */
  readonly readSnapshotConfigPaths?: Effect.Effect<ReadonlyArray<string> | null, ReactDoctorError>;
}): Effect.Effect<MaterializedTree, ReactDoctorError> =>
  Effect.gen(function* () {
    const materializedFiles: string[] = [];
    const unmaterializedFiles: string[] = [];
    const providerSensitiveSources: string[] = [];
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
      if (mayUseGuardedNestedCopyReactHost(content)) {
        providerSensitiveSources.push(relativePath);
      }
    }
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
    const capturedConfigPaths =
      providerSensitiveSources.length !== 0
        ? input.readSnapshotConfigPaths
          ? yield* input.readSnapshotConfigPaths.pipe(Effect.orElseSucceed(() => null))
          : null
        : undefined;
    let snapshotProviderConfigUnknown = capturedConfigPaths === null;
    const snapshotConfigPaths = new Set(capturedConfigPaths ?? []);
    const moduleResolutionNames = new Set<string>(LINT_MODULE_RESOLUTION_CONFIG_FILENAMES);
    for (const subdirectory of configSubdirectories) {
      const configFilenames = projectSubdirectories.has(subdirectory)
        ? STAGED_FILES_PROJECT_CONFIG_FILENAMES
        : LINT_MODULE_RESOLUTION_CONFIG_FILENAMES;
      for (const configFilename of configFilenames) {
        const sourcePath = path.join(input.directory, subdirectory, configFilename);
        const targetPath = path.resolve(resolvedTempDirectory, subdirectory, configFilename);
        if (!isPathInsideDirectory(targetPath, resolvedTempDirectory)) continue;
        if (fs.existsSync(targetPath)) continue;
        const relativePath = path.posix.join(subdirectory, configFilename);
        const useSnapshotConfig =
          capturedConfigPaths != null && moduleResolutionNames.has(configFilename);
        const shouldReadSnapshotConfig = useSnapshotConfig && snapshotConfigPaths.has(relativePath);
        const snapshotContent = shouldReadSnapshotConfig
          ? yield* input.readContent(relativePath).pipe(Effect.orElseSucceed(() => null))
          : null;
        if (snapshotContent !== null) {
          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
          fs.writeFileSync(targetPath, snapshotContent);
        } else if (shouldReadSnapshotConfig) {
          snapshotProviderConfigUnknown = true;
        } else if (!useSnapshotConfig && isFile(sourcePath)) {
          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
          fs.cpSync(sourcePath, targetPath);
        }
      }
    }
    materializeReactProviderLinks(
      input.directory,
      resolvedTempDirectory,
      configSubdirectories,
      snapshotProviderConfigUnknown,
      providerSensitiveSources,
    );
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
