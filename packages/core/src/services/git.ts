import { hash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  getSelectedJsxConfigExtendsPaths,
  JSX_RUNTIME_CONFIG_FILENAMES,
  REACT_TEST_PROVIDER_CONFIG_FILENAMES,
} from "oxlint-plugin-react-doctor/core";
import * as NodeChildProcessSpawner from "@effect/platform-node-shared/NodeChildProcessSpawner";
import * as NodeFileSystem from "@effect/platform-node-shared/NodeFileSystem";
import * as NodePath from "@effect/platform-node-shared/NodePath";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";
import * as ChildProcess from "effect/unstable/process/ChildProcess";
import { ChildProcessSpawner } from "effect/unstable/process/ChildProcessSpawner";
import {
  DEFAULT_BRANCH_CANDIDATES,
  GITHUB_VIEWER_PERMISSION_TIMEOUT_MS,
  GIT_LS_FILES_MAX_BUFFER_BYTES,
  GIT_SHOW_MAX_BUFFER_BYTES,
  SPAWN_ARGS_MAX_LENGTH_CHARS,
  SPAWN_ARGS_MAX_LENGTH_CHARS_DARWIN,
  SPAWN_ARGS_MAX_LENGTH_CHARS_POSIX,
} from "../constants.js";
import {
  GitBaseBranchInvalid,
  GitBaseBranchMissing,
  GitInvocationFailed,
  ReactDoctorError,
} from "../errors.js";
import { JSX_ONLY_RUNTIME_CONFIG_FILENAMES } from "../runners/oxlint/constants.js";
import { parseChangedLineRanges } from "../parse-changed-line-ranges.js";
import { isDirectory, isFile } from "../project-info/fs-utils.js";
import type { ChangedFileLineRanges } from "../types/index.js";
export type { GitBaselineDiffPlan, GitDiffSelection } from "../types/git.js";
import type {
  CommandInvocationInput,
  GitBaselineDiffPlan,
  GitChangedLineRangesInput,
  GitDiffRange,
  GitDiffSelection,
  GitDiffSelectionInput,
  GitGrepInput,
  GitGrepResult,
  GitInvocationResult,
  GitLayerSnapshot,
  GitShowOptions,
} from "../types/git.js";

const trimOrNull = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
};

/**
 * Defense against `--diff <evil>` git-flag injection (CVE-2018-17456
 * shape). `git rev-parse --verify <ref>` and `git merge-base <ref>
 * HEAD` take the next positional as a refname — but a value starting
 * with `-` (e.g. `--upload-pack=evil`) is parsed as an option
 * instead. The composite-action `case "$DIFF_BASE" in -*)` guard
 * already blocks the most common CI shape; this hardens the library
 * boundary so local-CLI callers and other consumers don't have to
 * re-implement the check.
 *
 * Rejects: empty, leading `-`, leading/trailing `.`, embedded `..`,
 * `@{` reflog suffix, or any character outside `[A-Za-z0-9_./-]`.
 */
const SAFE_GIT_REVISION_PATTERN = /^[A-Za-z0-9_./-]+$/;

/** Human-readable summary of the `isSafeGitRevision` contract, reused across error details. */
const GIT_REF_NAME_RULE = "must match [A-Za-z0-9_./-] without leading '-', '..', or '@{'";

/** git's two range operators: two-dot (direct) and three-dot (merge-base). */
const DIFF_RANGE_OPERATOR = "..";
const SYMMETRIC_DIFF_RANGE_OPERATOR = "...";

const isSafeGitRevision = (candidate: string): boolean => {
  if (candidate.length === 0) return false;
  if (candidate.startsWith("-")) return false;
  if (candidate.startsWith(".") || candidate.endsWith(".")) return false;
  if (candidate.includes("..") || candidate.includes("@{")) return false;
  return SAFE_GIT_REVISION_PATTERN.test(candidate);
};

// The Windows cap would reject legitimately long `--scope lines` diffs
// (`git diff -- <hundreds of files>`) that other platforms handle fine,
// silently degrading the scope — so the guard is platform-sized. Darwin gets
// its own cap because macOS ARG_MAX sits below the Linux one (rationale on
// each constant).
const resolveSpawnArgsLengthCap = (): number => {
  if (process.platform === "win32") return SPAWN_ARGS_MAX_LENGTH_CHARS;
  if (process.platform === "darwin") return SPAWN_ARGS_MAX_LENGTH_CHARS_DARWIN;
  return SPAWN_ARGS_MAX_LENGTH_CHARS_POSIX;
};

/**
 * Splits a git revision range into its endpoints: three-dot `A...B`
 * (symmetric, merge-base) or two-dot `A..B` (direct). Returns `null`
 * when `value` carries no range operator so the caller falls back to
 * single-base resolution.
 *
 * Only the first operator is split on; any leftover `..` stays inside an
 * endpoint so `isSafeGitRevision` rejects malformed input like
 * `A..B..C` instead of silently guessing which pair the user meant.
 */
const parseGitDiffRange = (value: string): GitDiffRange | null => {
  const symmetricIndex = value.indexOf(SYMMETRIC_DIFF_RANGE_OPERATOR);
  if (symmetricIndex !== -1) {
    return {
      base: value.slice(0, symmetricIndex),
      head: value.slice(symmetricIndex + SYMMETRIC_DIFF_RANGE_OPERATOR.length),
      symmetric: true,
    };
  }
  const rangeIndex = value.indexOf(DIFF_RANGE_OPERATOR);
  if (rangeIndex !== -1) {
    return {
      base: value.slice(0, rangeIndex),
      head: value.slice(rangeIndex + DIFF_RANGE_OPERATOR.length),
      symmetric: false,
    };
  }
  return null;
};

const parseGithubRepoFromRemoteUrl = (remoteUrl: string): string | null => {
  const withoutGitSuffix = remoteUrl.trim().replace(/\.git$/, "");
  const sshMatch = /^git@github\.com:([^/\s]+)\/([^/\s]+)$/.exec(withoutGitSuffix);
  if (sshMatch) return `${sshMatch[1]}/${sshMatch[2]}`;

  const urlMatch =
    /^(?:https?:\/\/github\.com\/|ssh:\/\/git@github\.com\/)([^/\s]+)\/([^/\s]+)$/.exec(
      withoutGitSuffix,
    );
  return urlMatch ? `${urlMatch[1]}/${urlMatch[2]}` : null;
};

const parseGithubRepo = (repo: string): { owner: string; name: string } | null => {
  const [owner, name, ...extraParts] = repo.split("/");
  if (owner === undefined || name === undefined || extraParts.length > 0) return null;
  if (owner.length === 0 || name.length === 0) return null;
  return { owner, name };
};

const parseGithubViewerPermission = (stdout: string): string | null => {
  const value = trimOrNull(stdout);
  if (value === null || value === "null") return null;
  return /^[A-Z_]+$/.test(value) ? value.toLowerCase() : null;
};

const splitNullSeparated = (value: string): ReadonlyArray<string> =>
  value.split("\0").filter((entry) => entry.length > 0);

export interface SnapshotConfigContents {
  readonly configs: ReadonlyMap<string, string | null>;
  readonly headOnlyRuntimeConfigs?: ReadonlyMap<string, string>;
  readonly jsxCompilerConfigs?: ReadonlyMap<string, string | null | undefined>;
  readonly hasUnverifiedJsxConfigAncestor?: boolean;
}

export interface SelectedSourceSnapshot {
  readonly files: ReadonlyMap<string, string>;
  readonly identity: string;
}

const SELECTED_SOURCE_SNAPSHOT_MAX_FILES = 128;
const SELECTED_SOURCE_SNAPSHOT_MAX_BYTES = 2 * 1024 * 1024;
const GIT_OBJECT_ID = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;

const PROJECT_RUNTIME_CONFIG_FILENAMES = new Set(
  [...JSX_RUNTIME_CONFIG_FILENAMES, ...REACT_TEST_PROVIDER_CONFIG_FILENAMES].filter(
    (filename) => filename !== "package.json",
  ),
);

const parseSnapshotConfigBlobs = (
  stdout: string,
  requestedPaths: ReadonlySet<string> | undefined,
  isIndex: boolean,
): ReadonlyMap<string, string | null> | null => {
  const blobs = new Map<string, string | null>();
  for (const entry of splitNullSeparated(stdout)) {
    const separator = entry.indexOf("\t");
    if (separator < 0) return null;
    const configPath = entry.slice(separator + 1);
    if (requestedPaths && !requestedPaths.has(configPath)) {
      let parentPath = path.posix.dirname(configPath);
      while (parentPath !== ".") {
        if (requestedPaths.has(parentPath)) blobs.set(parentPath, null);
        parentPath = path.posix.dirname(parentPath);
      }
      continue;
    }
    const [mode, second, third] = entry.slice(0, separator).split(" ");
    const objectId = isIndex ? second : third;
    const isRegularFile = mode === "100644" || mode === "100755";
    const isSelectedBlob = isIndex ? third === "0" : second === "blob";
    blobs.set(
      configPath,
      isRegularFile &&
        isSelectedBlob &&
        !blobs.has(configPath) &&
        objectId &&
        GIT_OBJECT_ID.test(objectId)
        ? objectId
        : null,
    );
  }
  return blobs;
};

const parseBaselineDiffPlan = (value: string): GitBaselineDiffPlan | null => {
  const entries = splitNullSeparated(value);
  const renamedFiles: Record<string, string> = {};
  const baseFiles = new Set<string>();
  const headFiles = new Set<string>();
  for (let entryIndex = 0; entryIndex < entries.length; entryIndex += 2) {
    const status = entries[entryIndex];
    const filePath = entries[entryIndex + 1];
    if (status === undefined || filePath === undefined) return null;
    if (/^R\d+$/.test(status)) {
      const headPath = entries[entryIndex + 2];
      if (headPath === undefined) return null;
      baseFiles.add(filePath);
      headFiles.add(headPath);
      renamedFiles[filePath] = headPath;
      entryIndex += 1;
      continue;
    }
    if (status === "A") {
      headFiles.add(filePath);
      continue;
    }
    if (status === "D") {
      baseFiles.add(filePath);
      continue;
    }
    if (status === "M" || status === "T") {
      baseFiles.add(filePath);
      headFiles.add(filePath);
      continue;
    }
    return null;
  }
  return {
    baseFiles: [...baseFiles],
    headFiles: [...headFiles],
    untrackedFiles: [],
    ...(Object.keys(renamedFiles).length > 0 ? { renamedFiles } : {}),
  };
};

// An untracked file has no base to diff against, so `--scope lines` treats
// every line as changed by spanning the whole file (1 → last possible line).
const UNTRACKED_FILE_LAST_LINE = Number.MAX_SAFE_INTEGER;

/**
 * `Git` wraps every `git`-via-subprocess call react-doctor makes
 * behind a `Context.Service`. The production layer (`layerNode`)
 * runs commands through Effect's `ChildProcessSpawner` + `ChildProcess.make`
 * (from `effect/unstable/process`), so spawning, stdio draining,
 * scope-bound cleanup, and error tagging all live inside the
 * Effect runtime — no `node:child_process` imports outside this
 * file. Tests swap in `layerOf({ ... })` for a deterministic snapshot.
 *
 * All methods fail with `ReactDoctorError`; "git ran but produced
 * no matches" still resolves successfully (with `null` / `[]`).
 */
export class Git extends Context.Service<
  Git,
  {
    /** `null` when on detached HEAD or `rev-parse` fails. */
    readonly currentBranch: (directory: string) => Effect.Effect<string | null, ReactDoctorError>;
    /** Best-effort default branch: `origin/HEAD` symref, then `main`/`master`. */
    readonly defaultBranch: (directory: string) => Effect.Effect<string | null, ReactDoctorError>;
    /** Current commit SHA, or null when the directory is not a git worktree. */
    readonly headSha: (directory: string) => Effect.Effect<string | null, ReactDoctorError>;
    /** GitHub owner/repo parsed from remote.origin.url, or null for non-GitHub remotes. */
    readonly githubRepo: (directory: string) => Effect.Effect<string | null, ReactDoctorError>;
    readonly githubViewerPermission: (input: {
      readonly directory: string;
      readonly repo: string;
    }) => Effect.Effect<string | null, ReactDoctorError>;
    readonly branchExists: (
      directory: string,
      branch: string,
    ) => Effect.Effect<boolean, ReactDoctorError>;
    /**
     * `git merge-base <ref> HEAD` — the commit a baseline scan should read
     * file content from, so "issues introduced" is measured against the
     * branch point rather than the (possibly advanced) base tip. `null` when
     * `ref` is unsafe / missing or no merge-base exists.
     */
    readonly mergeBase: (input: {
      readonly directory: string;
      readonly ref: string;
    }) => Effect.Effect<string | null, ReactDoctorError>;
    /**
     * High-level diff selection: resolves current branch + base
     * branch + changed file list with the same semantics as the
     * legacy `getDiffInfo` helper. `null` when no diff is detectable
     * (detached HEAD without explicit base, no default branch, etc.).
     */
    readonly diffSelection: (
      input: GitDiffSelectionInput,
    ) => Effect.Effect<GitDiffSelection | null, ReactDoctorError>;
    /**
     * Side-aware paths between `ref` and the worktree, including detected renames.
     * Untracked rename detection only considers explicitly selected paths.
     * Returns `null` for unmerged or otherwise unsupported diff states.
     */
    readonly baselineDiffPlan: (input: {
      readonly directory: string;
      readonly ref: string;
      readonly untrackedRenamePaths?: ReadonlyArray<string>;
    }) => Effect.Effect<GitBaselineDiffPlan | null, ReactDoctorError>;
    /**
     * Files staged for commit (null-separated, `--diff-filter=ACMR`);
     * `null` when git could not read the index, `[]` when nothing is staged.
     */
    readonly stagedFilePaths: (
      directory: string,
    ) => Effect.Effect<ReadonlyArray<string> | null, ReactDoctorError>;
    /** Paths present in the index, or in the selected commit when a ref is given. */
    readonly snapshotFilePaths: (
      directory: string,
      ref?: string,
    ) => Effect.Effect<ReadonlyArray<string> | null, ReactDoctorError>;
    readonly snapshotSourceContents: (input: {
      readonly directory: string;
      readonly ref?: string;
    }) => Effect.Effect<SelectedSourceSnapshot | null, ReactDoctorError>;
    /** Selected config bytes, with explicit unknowns for unreadable entries. */
    readonly snapshotConfigContents: (input: {
      readonly directory: string;
      readonly paths: ReadonlySet<string>;
      readonly ref?: string;
      readonly checkedAncestorConfigNames?: ReadonlyArray<string>;
      readonly jsxCompilerPaths?: ReadonlySet<string>;
    }) => Effect.Effect<SnapshotConfigContents | null, ReactDoctorError>;
    /** `git show :<path>` contents; `null` when the file isn't in the index. */
    readonly showStagedContent: (
      directory: string,
      relativePath: string,
      options?: GitShowOptions,
    ) => Effect.Effect<string | null, ReactDoctorError>;
    /**
     * `git show <ref>:<path>` contents — the file as it existed at `ref`.
     * `null` when the ref is unsafe / missing or the path didn't exist there
     * (e.g. a file added by the PR). Used to materialize a base-branch tree
     * for baseline diffing.
     */
    readonly showRefContent: (input: {
      readonly directory: string;
      readonly ref: string;
      readonly relativePath: string;
      readonly options?: GitShowOptions;
    }) => Effect.Effect<string | null, ReactDoctorError>;
    /**
     * `git grep -l` (default). Returns `null` when git itself isn't
     * available or the directory isn't a repository so callers can
     * fall back to a filesystem walk.
     */
    readonly grep: (input: GitGrepInput) => Effect.Effect<GitGrepResult | null, ReactDoctorError>;
    /**
     * Per-file changed line ranges for the `lines` scope. Runs
     * `git diff --unified=0` (optionally `--cached`, optionally against
     * `baseRef`) limited to `files`, and parses the new-side hunks. Returns
     * `null` when the ranges can't be computed (unsafe `baseRef`, or git
     * exited non-zero) so the caller degrades to file-level scope instead of
     * hiding every finding behind empty ranges; an empty array means git
     * succeeded but the files added no lines.
     */
    readonly changedLineRanges: (
      input: GitChangedLineRangesInput,
    ) => Effect.Effect<ReadonlyArray<ChangedFileLineRanges> | null, ReactDoctorError>;
  }
>()("react-doctor/Git") {
  static readonly layerNode: Layer.Layer<Git> = Layer.effect(
    Git,
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner;

      /**
       * Spawns `git <args>` via Effect's `ChildProcess` + the
       * captured `ChildProcessSpawner`. Drains stdout / stderr /
       * exitCode in parallel so the pipe never blocks on a full
       * buffer, and folds any `PlatformError` (binary missing,
       * ENOENT, EACCES, …) into the tagged `ReactDoctorError({
       * reason: GitInvocationFailed })` so the rest of the codebase
       * sees a single failure channel.
       */
      const runCommand = (
        input: CommandInvocationInput,
      ): Effect.Effect<GitInvocationResult, ReactDoctorError> => {
        // Shared by the async `PlatformError` path and the synchronous-spawn
        // defect path so both spawn-failure shapes resolve identically: a
        // non-`git` command degrades to a non-zero result the caller already
        // handles; `git` fails with the tagged `GitInvocationFailed` its
        // degradation paths (currentBranch → null, branchExists → false,
        // changedLineRanges → null) recover from.
        const foldSpawnFailure = (
          cause: unknown,
        ): Effect.Effect<GitInvocationResult, ReactDoctorError> =>
          input.command !== "git"
            ? Effect.succeed({ status: 127, stdout: "", stderr: String(cause) })
            : Effect.fail(
                new ReactDoctorError({
                  reason: new GitInvocationFailed({
                    args: [...input.args],
                    directory: input.directory,
                    cause,
                  }),
                }),
              );
        return Effect.scoped(
          Effect.gen(function* () {
            // `child_process.spawn` THROWS synchronously — escaping Effect's
            // failure channel as an uncatchable runtime exception, because
            // Effect's `Async` register isn't guarded — when the cwd isn't a
            // directory (`ENOTDIR`) or the argv exceeds the OS command-line
            // limit (`ENAMETOOLONG`, e.g. `git diff -- <1k files>` under
            // `--scope lines` on Windows). The 'error' event (which becomes a
            // catchable `PlatformError`) never fires. Both conditions are
            // predictable, so fail them on the typed channel up front; the
            // degradation paths (currentBranch → null, branchExists → false,
            // changedLineRanges → null) then recover instead of the whole scan
            // crashing and reporting to Sentry (REACT-DOCTOR-1E / 1P / 20).
            if (!isDirectory(input.directory)) {
              return yield* foldSpawnFailure(
                `spawn ENOTDIR (cwd is not a directory: ${input.directory})`,
              );
            }
            const argvLengthChars =
              input.command.length +
              1 +
              input.args.reduce((total, arg) => total + arg.length + 1, 0);
            const spawnArgsLengthCap = resolveSpawnArgsLengthCap();
            if (argvLengthChars > spawnArgsLengthCap) {
              return yield* foldSpawnFailure(
                `spawn ENAMETOOLONG (${argvLengthChars} argv chars exceed ${spawnArgsLengthCap})`,
              );
            }
            const handle = yield* spawner.spawn(
              // HACK: `extendEnv: true` is required for spawned commands
              // to inherit `process.env.PATH` — without it Effect's
              // `ChildProcess` defaults to an empty env and `spawn`
              // immediately fails with `ENOENT` even when the binary is
              // on the user's PATH. (`spawnSync` inherited PATH by
              // default; ChildProcess's option flips the polarity.)
              ChildProcess.make(input.command, [...input.args], {
                cwd: input.directory,
                env:
                  input.command === "git"
                    ? {
                        ...input.env,
                        GIT_DIR: undefined,
                      }
                    : input.env,
                extendEnv: true,
              }),
            );
            // Optional hard cap on stdout bytes (e.g. `git show` of a
            // huge staged blob): count raw bytes as they stream and fail
            // fast once the budget is crossed so the caller can skip the
            // file instead of buffering it whole.
            const maxStdoutBytes = input.maxStdoutBytes;
            const stdoutByteCount = yield* Ref.make(0);
            const stdoutStream =
              maxStdoutBytes === undefined
                ? handle.stdout
                : handle.stdout.pipe(
                    Stream.tap((chunk) =>
                      Ref.updateAndGet(stdoutByteCount, (total) => total + chunk.length).pipe(
                        Effect.flatMap((total) =>
                          total > maxStdoutBytes
                            ? Effect.fail(
                                new ReactDoctorError({
                                  reason: new GitInvocationFailed({
                                    args: [...input.args],
                                    directory: input.directory,
                                    cause: new Error(`git stdout exceeded ${maxStdoutBytes} bytes`),
                                  }),
                                }),
                              )
                            : Effect.void,
                        ),
                      ),
                    ),
                  );
            const [stdout, stderr, status] = yield* Effect.all(
              [
                Stream.mkString(Stream.decodeText(stdoutStream)),
                Stream.mkString(Stream.decodeText(handle.stderr)),
                handle.exitCode,
              ],
              { concurrency: 3 },
            );
            return { status, stdout, stderr } satisfies GitInvocationResult;
          }),
        ).pipe(
          Effect.catchTag("PlatformError", foldSpawnFailure),
          // One span per actual subprocess invocation. The subcommand
          // (`args[0]`) is safe to attribute; full args/paths are omitted so
          // no scanned path leaks into an exported trace.
          Effect.withSpan("git.exec", {
            attributes: {
              "git.command": input.command,
              "git.subcommand": input.args[0] ?? "",
            },
          }),
        );
      };

      const listSnapshotConfigBlobs = (
        directory: string,
        requestedPaths: ReadonlySet<string> | undefined,
        ref?: string,
      ) => {
        const args =
          ref === undefined
            ? ["ls-files", "--stage", "-z", "--"]
            : ["ls-tree", "-r", ...(requestedPaths ? ["-t"] : []), "-z", "--full-tree", ref, "--"];
        for (const filename of requestedPaths ?? []) args.push(":(literal)" + filename);
        if (!requestedPaths) args.unshift("--no-replace-objects");
        if (args.join(" ").length > resolveSpawnArgsLengthCap()) return Effect.succeed(null);
        return runCommand({
          command: "git",
          args,
          directory,
          maxStdoutBytes: GIT_LS_FILES_MAX_BUFFER_BYTES,
        }).pipe(
          Effect.map((result) =>
            result.status === 0
              ? parseSnapshotConfigBlobs(result.stdout, requestedPaths, ref === undefined)
              : null,
          ),
        );
      };

      const readSnapshotConfigBlob = (
        directory: string,
        objectId: string | null,
        maxStdoutBytes = GIT_SHOW_MAX_BUFFER_BYTES,
      ) =>
        objectId === null
          ? Effect.succeed(null)
          : runCommand({
              command: "git",
              args: ["cat-file", "blob", objectId],
              directory,
              maxStdoutBytes,
            }).pipe(
              Effect.map((result) => (result.status === 0 ? result.stdout : null)),
              Effect.orElseSucceed(() => null),
            );

      const readSelectedJsxCompilerConfigs = (input: {
        repositoryRoot: string;
        selectedRoot: string;
        initialPaths: ReadonlyArray<string>;
        selectedRef: string | undefined;
        blobs: ReadonlyMap<string, string | null>;
        baseContents: ReadonlyMap<string, string | null>;
        prefix: string;
      }) =>
        Effect.gen(function* () {
          const configs = new Map<string, string | null | undefined>();
          const requestedBlobs = new Map<string, string | null | undefined>();
          let pending = new Set(input.initialPaths);
          const initialCount = pending.size;
          for (let depth = 0; pending.size > 0; depth++) {
            if (depth > 12 || requestedBlobs.size + pending.size > initialCount + 128)
              return undefined;
            const blobs =
              depth === 0
                ? input.blobs
                : yield* listSnapshotConfigBlobs(input.repositoryRoot, pending, input.selectedRef);
            if (blobs === null) return undefined;
            const nextPaths = new Set<string>();
            for (const filename of pending) {
              const objectId = blobs.get(filename);
              requestedBlobs.set(filename, objectId);
              const relativeName = filename.slice(input.prefix.length);
              const source =
                objectId === undefined
                  ? undefined
                  : depth === 0
                    ? (input.baseContents.get(relativeName) ?? null)
                    : yield* readSnapshotConfigBlob(input.repositoryRoot, objectId);
              configs.set(relativeName, source);
              if (typeof source !== "string") continue;
              const configPath = path.resolve(input.repositoryRoot, filename);
              for (const parentPath of getSelectedJsxConfigExtendsPaths(configPath, source)) {
                const relative = path.relative(input.selectedRoot, parentPath);
                if (
                  relative === "" ||
                  relative === ".." ||
                  relative.startsWith(`..${path.sep}`) ||
                  path.isAbsolute(relative)
                )
                  continue;
                const repoPath = input.prefix + relative.split(path.sep).join("/");
                if (!requestedBlobs.has(repoPath) && !pending.has(repoPath))
                  nextPaths.add(repoPath);
              }
            }
            pending = nextPaths;
          }
          if (input.selectedRef === undefined) {
            const selectedPaths = new Set(requestedBlobs.keys());
            const finalIndex = yield* listSnapshotConfigBlobs(input.repositoryRoot, selectedPaths);
            if (
              finalIndex === null ||
              [...requestedBlobs].some(
                ([filename, objectId]) => finalIndex.get(filename) !== objectId,
              )
            )
              return undefined;
          }
          return configs;
        });

      const runGit = (
        directory: string,
        args: ReadonlyArray<string>,
      ): Effect.Effect<GitInvocationResult, ReactDoctorError> =>
        runCommand({ command: "git", args, directory });

      const findUntrackedRenames = (
        directory: string,
        diffArgs: ReadonlyArray<string>,
        plan: GitBaselineDiffPlan,
        untrackedFiles: ReadonlyArray<string>,
      ): Effect.Effect<Record<string, string>, ReactDoctorError> => {
        const headFiles = new Set(plan.headFiles);
        const deletedFiles = new Set(
          plan.baseFiles.filter(
            (filePath) => !headFiles.has(filePath) && plan.renamedFiles?.[filePath] === undefined,
          ),
        );
        if (deletedFiles.size === 0 || untrackedFiles.length === 0) return Effect.succeed({});
        return Effect.acquireUseRelease(
          Effect.try(() => fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-index-"))),
          (temporaryDirectory) =>
            Effect.gen(function* () {
              const indexPath = yield* runGit(directory, [
                "rev-parse",
                "--path-format=absolute",
                "--git-path",
                "index",
              ]);
              if (indexPath.status !== 0) return {};
              const indexFile = path.join(temporaryDirectory, "index");
              const pathspecFile = path.join(temporaryDirectory, "untracked");
              yield* Effect.try(() => {
                fs.copyFileSync(indexPath.stdout.trim(), indexFile);
                fs.writeFileSync(pathspecFile, untrackedFiles.join("\0"));
              });
              const env = { GIT_INDEX_FILE: indexFile };
              const intentToAdd = yield* runCommand({
                command: "git",
                args: [
                  "-c",
                  "core.splitIndex=false",
                  "--literal-pathspecs",
                  "add",
                  "--intent-to-add",
                  `--pathspec-from-file=${pathspecFile}`,
                  "--pathspec-file-nul",
                ],
                directory,
                env,
              });
              if (intentToAdd.status !== 0) return {};
              const result = yield* runCommand({ command: "git", args: diffArgs, directory, env });
              if (result.status !== 0) return {};
              const untrackedFileSet = new Set(untrackedFiles);
              return Object.fromEntries(
                Object.entries(parseBaselineDiffPlan(result.stdout)?.renamedFiles ?? {}).filter(
                  ([basePath, headPath]) =>
                    deletedFiles.has(basePath) && untrackedFileSet.has(headPath),
                ),
              );
            }),
          (temporaryDirectory) =>
            Effect.sync(() => fs.rmSync(temporaryDirectory, { recursive: true, force: true })),
        ).pipe(Effect.catch(() => Effect.succeed({})));
      };

      const listUntrackedFilePaths = (
        directory: string,
        includePaths: ReadonlyArray<string> = [],
      ): Effect.Effect<ReadonlyArray<string> | null, ReactDoctorError> =>
        runGit(directory, [
          "ls-files",
          "-z",
          "--others",
          "--exclude-standard",
          ...(includePaths.length > 0 ? ["--", ...includePaths] : []),
        ]).pipe(
          Effect.map((result) => (result.status === 0 ? splitNullSeparated(result.stdout) : null)),
        );

      // Unions opted-in untracked files into a working-tree selection. Untracked
      // inclusion is best-effort: a failed listing keeps the tracked diff rather
      // than discarding it; off, it's a no-op passthrough.
      const mergeUntracked = (
        directory: string,
        trackedFilePaths: ReadonlyArray<string>,
        includeUntracked: boolean,
      ): Effect.Effect<ReadonlyArray<string>, ReactDoctorError> =>
        includeUntracked
          ? listUntrackedFilePaths(directory).pipe(
              Effect.map((untracked) =>
                untracked === null
                  ? trackedFilePaths
                  : [...new Set([...trackedFilePaths, ...untracked])],
              ),
            )
          : Effect.succeed(trackedFilePaths);

      const currentBranch = (directory: string): Effect.Effect<string | null, ReactDoctorError> =>
        runGit(directory, ["rev-parse", "--abbrev-ref", "HEAD"]).pipe(
          Effect.map((result) => {
            if (result.status !== 0) return null;
            const branch = trimOrNull(result.stdout);
            return branch === "HEAD" ? null : branch;
          }),
          // Best-effort branch read: a non-zero exit already maps to null, but a
          // spawn failure (git not installed — e.g. a bare container) surfaces as
          // a tagged failure. `diffSelection` calls this first during diff
          // auto-detection, so let it degrade to "unknown branch" instead of
          // crashing the whole scan and reporting an env issue to Sentry.
          Effect.orElseSucceed(() => null),
        );

      const defaultBranch = (directory: string): Effect.Effect<string | null, ReactDoctorError> =>
        Effect.gen(function* () {
          const symref = yield* runGit(directory, ["symbolic-ref", "refs/remotes/origin/HEAD"]);
          if (symref.status === 0) {
            const trimmed = trimOrNull(symref.stdout);
            if (trimmed !== null) {
              const branchName = trimmed.replace("refs/remotes/origin/", "");
              const remoteBranch = `origin/${branchName}`;
              const doesRemoteBranchExist = yield* branchExists(directory, remoteBranch);
              return doesRemoteBranchExist ? remoteBranch : branchName;
            }
          }
          const candidateRefs = DEFAULT_BRANCH_CANDIDATES.map(
            (candidate) => `refs/heads/${candidate}`,
          );
          const candidates = yield* runGit(directory, [
            "for-each-ref",
            "--format=%(refname:short)",
            ...candidateRefs,
          ]);
          if (candidates.status !== 0) return null;
          const localBranch = trimOrNull(candidates.stdout.split("\n")[0] ?? "");
          if (localBranch === null) return null;
          const remoteBranch = `origin/${localBranch}`;
          const doesRemoteBranchExist = yield* branchExists(directory, remoteBranch);
          return doesRemoteBranchExist ? remoteBranch : localBranch;
        }).pipe(Effect.withSpan("Git.defaultBranch"));

      const branchExists = (
        directory: string,
        branch: string,
      ): Effect.Effect<boolean, ReactDoctorError> =>
        runGit(directory, ["rev-parse", "--verify", branch]).pipe(
          Effect.map((result) => result.status === 0),
          Effect.catch((error) =>
            error.reason._tag === "GitInvocationFailed"
              ? Effect.succeed(false)
              : Effect.fail(error),
          ),
        );

      const headSha = (directory: string): Effect.Effect<string | null, ReactDoctorError> =>
        runGit(directory, ["rev-parse", "HEAD"]).pipe(
          Effect.map((result) => (result.status === 0 ? trimOrNull(result.stdout) : null)),
        );

      const mergeBase = (input: {
        readonly directory: string;
        readonly ref: string;
      }): Effect.Effect<string | null, ReactDoctorError> =>
        isSafeGitRevision(input.ref)
          ? runGit(input.directory, ["merge-base", input.ref, "HEAD"]).pipe(
              Effect.map((result) => (result.status === 0 ? trimOrNull(result.stdout) : null)),
            )
          : Effect.succeed(null);

      const githubRepo = (directory: string): Effect.Effect<string | null, ReactDoctorError> =>
        runGit(directory, ["config", "--get", "remote.origin.url"]).pipe(
          Effect.map((result) =>
            result.status === 0 ? parseGithubRepoFromRemoteUrl(result.stdout) : null,
          ),
        );

      const githubViewerPermission = (input: {
        readonly directory: string;
        readonly repo: string;
      }): Effect.Effect<string | null, ReactDoctorError> =>
        Effect.gen(function* () {
          const parsedRepo = parseGithubRepo(input.repo);
          if (parsedRepo === null) return null;

          const query = `
            query($owner: String!, $name: String!) {
              repository(owner: $owner, name: $name) {
                viewerPermission
              }
            }
          `;
          const resultOption = yield* runCommand({
            command: "gh",
            args: [
              "api",
              "graphql",
              "-F",
              `owner=${parsedRepo.owner}`,
              "-F",
              `name=${parsedRepo.name}`,
              "-f",
              `query=${query}`,
              "--jq",
              ".data.repository.viewerPermission",
            ],
            directory: input.directory,
            env: {
              GH_PROMPT_DISABLED: "1",
            },
          }).pipe(Effect.timeoutOption(GITHUB_VIEWER_PERMISSION_TIMEOUT_MS));
          if (Option.isNone(resultOption)) return null;

          const result = resultOption.value;
          if (result.status !== 0) return null;
          return parseGithubViewerPermission(result.stdout);
        }).pipe(
          Effect.catch(() => Effect.succeed(null)),
          Effect.withSpan("Git.githubViewerPermission"),
        );

      /**
       * Resolves a `--diff A..B` / `A...B` commit range into a changed-file
       * selection. Each endpoint is validated with `isSafeGitRevision`
       * BEFORE it reaches `git` (so the range syntax can't smuggle a
       * `--upload-pack=…`-style option past the CVE-2018-17456 guard) and
       * verified to exist, then the diff runs between the two commits with
       * the same `--diff-filter=ACMR` shape the single-base path uses.
       */
      const resolveDiffRange = (input: {
        readonly directory: string;
        readonly range: GitDiffRange;
        readonly raw: string;
      }): Effect.Effect<GitDiffSelection | null, ReactDoctorError> =>
        Effect.gen(function* () {
          if (input.range.base.length === 0 && input.range.head.length === 0) {
            return yield* Effect.fail(
              new ReactDoctorError({
                reason: new GitBaseBranchInvalid({
                  detail: `Diff range "${input.raw}" must name at least one commit (e.g. "main..feature").`,
                }),
              }),
            );
          }

          const baseRef = input.range.base.length === 0 ? "HEAD" : input.range.base;
          const headRef = input.range.head.length === 0 ? "HEAD" : input.range.head;

          for (const endpoint of [baseRef, headRef]) {
            if (!isSafeGitRevision(endpoint)) {
              return yield* Effect.fail(
                new ReactDoctorError({
                  reason: new GitBaseBranchInvalid({
                    detail: `Diff range "${input.raw}" has an invalid endpoint "${endpoint}" (${GIT_REF_NAME_RULE}).`,
                  }),
                }),
              );
            }
          }

          for (const endpoint of [baseRef, headRef]) {
            const exists = yield* branchExists(input.directory, endpoint);
            if (!exists) {
              return yield* Effect.fail(
                new ReactDoctorError({
                  reason: new GitBaseBranchMissing({ branch: endpoint }),
                }),
              );
            }
          }

          let diffBaseRef = baseRef;
          if (input.range.symmetric) {
            const mergeBase = yield* runGit(input.directory, ["merge-base", baseRef, headRef]);
            if (mergeBase.status !== 0) return null;
            const mergeBaseRef = trimOrNull(mergeBase.stdout);
            if (mergeBaseRef === null) return null;
            diffBaseRef = mergeBaseRef;
          }

          const diff = yield* runGit(input.directory, [
            "diff",
            "--no-ext-diff",
            "-z",
            "--name-only",
            "--diff-filter=ACMR",
            "--relative",
            diffBaseRef,
            headRef,
          ]);
          if (diff.status !== 0) return null;
          // `currentBranch` keeps the same contract as the single-base path:
          // the working tree's branch, or `null` on a detached HEAD. The
          // range's head endpoint is an explicit commit, not the checked-out
          // branch, so it must not leak into this field.
          const resolvedCurrentBranch = yield* currentBranch(input.directory);
          return {
            currentBranch: resolvedCurrentBranch,
            baseBranch: baseRef,
            diffBaseRef,
            changedFiles: splitNullSeparated(diff.stdout),
            isCurrentChanges: false,
          } satisfies GitDiffSelection;
        });

      return Git.of({
        currentBranch,
        defaultBranch,
        headSha,
        githubRepo,
        githubViewerPermission,
        branchExists,
        mergeBase,
        baselineDiffPlan: (input) => {
          if (!isSafeGitRevision(input.ref)) return Effect.succeed(null);
          return Effect.gen(function* () {
            const unmerged = yield* runGit(input.directory, [
              "diff",
              "--no-ext-diff",
              "-z",
              "--name-only",
              "--diff-filter=U",
              "--relative",
            ]);
            if (unmerged.status !== 0 || unmerged.stdout.length > 0) return null;
            const diffArgs = [
              "diff",
              "--no-ext-diff",
              "--no-textconv",
              "--find-renames",
              "-z",
              "--name-status",
              "--relative",
              input.ref,
            ];
            const result = yield* runGit(input.directory, diffArgs);
            if (result.status !== 0) return null;
            const plan = parseBaselineDiffPlan(result.stdout);
            if (plan === null) return null;
            const untracked = yield* runGit(input.directory, [
              "ls-files",
              "--others",
              "--exclude-standard",
              "-z",
            ]);
            if (untracked.status !== 0) return null;
            const untrackedFiles = splitNullSeparated(untracked.stdout);
            const untrackedRenamePaths = new Set(input.untrackedRenamePaths);
            const untrackedRenamedFiles = yield* findUntrackedRenames(
              input.directory,
              diffArgs,
              plan,
              untrackedFiles.filter((filePath) => untrackedRenamePaths.has(filePath)),
            );
            const renamedFiles = { ...plan.renamedFiles, ...untrackedRenamedFiles };
            return {
              ...(Object.keys(renamedFiles).length > 0 ? { renamedFiles } : {}),
              baseFiles: plan.baseFiles,
              headFiles: plan.headFiles,
              untrackedFiles,
            } satisfies GitBaselineDiffPlan;
          }).pipe(
            Effect.catch(() => Effect.succeed(null)),
            Effect.withSpan("Git.baselineDiffPlan"),
          );
        },
        diffSelection: ({ directory, explicitBaseBranch, includeUntracked = false }) =>
          Effect.gen(function* () {
            if (explicitBaseBranch !== undefined && explicitBaseBranch.trim().length === 0) {
              return yield* Effect.fail(
                new ReactDoctorError({
                  reason: new GitBaseBranchInvalid({
                    detail: "Diff base branch cannot be empty.",
                  }),
                }),
              );
            }
            if (explicitBaseBranch !== undefined) {
              // `A..B` / `A...B` is git's own "diff this range" syntax — a
              // natural thing for a coding agent to pass. Route it to the
              // range resolver (which validates each endpoint) instead of
              // rejecting the embedded `..` as a single malformed ref.
              const range = parseGitDiffRange(explicitBaseBranch);
              if (range !== null) {
                return yield* resolveDiffRange({ directory, range, raw: explicitBaseBranch });
              }
              if (!isSafeGitRevision(explicitBaseBranch)) {
                return yield* Effect.fail(
                  new ReactDoctorError({
                    reason: new GitBaseBranchInvalid({
                      detail: `Diff base branch "${explicitBaseBranch}" is not a valid git ref name (${GIT_REF_NAME_RULE}).`,
                    }),
                  }),
                );
              }
            }

            const resolvedCurrentBranch = yield* currentBranch(directory);
            // Detached HEAD is still scannable when an explicit base
            // resolves a merge-base, so we only abandon when both the
            // branch is detached AND the caller didn't pin a base.
            if (resolvedCurrentBranch === null && explicitBaseBranch === undefined) return null;

            const baseBranch = explicitBaseBranch ?? (yield* defaultBranch(directory));
            if (baseBranch === null) return null;
            // An explicit base was validated above, but the auto-detected
            // default branch derives from repo-controlled data (the
            // `origin/HEAD` symref) — validate it the same way before it
            // reaches git argv, degrading to "no diff" like the other
            // unresolvable-base paths instead of passing an option-shaped
            // token to `git merge-base`.
            if (!isSafeGitRevision(baseBranch)) return null;

            if (explicitBaseBranch !== undefined) {
              const exists = yield* branchExists(directory, explicitBaseBranch);
              if (!exists) {
                return yield* Effect.fail(
                  new ReactDoctorError({
                    reason: new GitBaseBranchMissing({ branch: explicitBaseBranch }),
                  }),
                );
              }
            }

            if (resolvedCurrentBranch !== null && resolvedCurrentBranch === baseBranch) {
              const uncommitted = yield* runGit(directory, [
                "diff",
                "--no-ext-diff",
                "-z",
                "--name-only",
                "--diff-filter=ACMR",
                "--relative",
                "HEAD",
              ]);
              if (uncommitted.status !== 0) return null;
              const files = yield* mergeUntracked(
                directory,
                splitNullSeparated(uncommitted.stdout),
                includeUntracked,
              );
              if (files.length === 0) return null;
              return {
                currentBranch: resolvedCurrentBranch,
                baseBranch,
                changedFiles: files,
                isCurrentChanges: true,
              } satisfies GitDiffSelection;
            }

            const mergeBase = yield* runGit(directory, ["merge-base", baseBranch, "HEAD"]);
            if (mergeBase.status !== 0) return null;
            const mergeBaseRef = trimOrNull(mergeBase.stdout);
            if (mergeBaseRef === null) return null;

            const diff = yield* runGit(directory, [
              "diff",
              "--no-ext-diff",
              "-z",
              "--name-only",
              "--diff-filter=ACMR",
              "--relative",
              mergeBaseRef,
            ]);
            if (diff.status !== 0) return null;
            const changedFiles = yield* mergeUntracked(
              directory,
              splitNullSeparated(diff.stdout),
              includeUntracked,
            );
            return {
              currentBranch: resolvedCurrentBranch,
              baseBranch,
              diffBaseRef: mergeBaseRef,
              changedFiles,
              isCurrentChanges: false,
            } satisfies GitDiffSelection;
          }).pipe(
            Effect.catchReasons(
              "ReactDoctorError",
              {
                GitInvocationFailed: () => Effect.succeed(null),
              },
              (_reason, error) => Effect.fail(error),
            ),
            Effect.withSpan("Git.diffSelection"),
          ),
        stagedFilePaths: (directory) =>
          runGit(directory, [
            "diff",
            "--no-ext-diff",
            "--cached",
            "-z",
            "--name-only",
            "--diff-filter=ACMR",
            "--relative",
          ]).pipe(
            Effect.map((result) => {
              if (result.status !== 0) return null;
              return splitNullSeparated(result.stdout);
            }),
          ),
        snapshotFilePaths: (directory, ref) => {
          if (ref !== undefined && !isSafeGitRevision(ref)) return Effect.succeed(null);
          const args =
            ref === undefined
              ? ["ls-files", "--cached", "-z"]
              : ["ls-tree", "-r", "-z", "--name-only", ref];
          return runGit(directory, args).pipe(
            Effect.map((result) =>
              result.status === 0 ? splitNullSeparated(result.stdout) : null,
            ),
            Effect.withSpan("Git.snapshotFilePaths"),
          );
        },
        snapshotSourceContents: ({ directory, ref }) =>
          Effect.gen(function* () {
            if (ref !== undefined && !GIT_OBJECT_ID.test(ref)) return null;
            const prefix = yield* runGit(directory, ["rev-parse", "--show-prefix"]);
            if (prefix.status !== 0 || prefix.stdout.trim() !== "") return null;
            if (ref !== undefined) {
              const commit = yield* runGit(directory, ["rev-parse", "--verify", `${ref}^{commit}`]);
              if (commit.status !== 0 || commit.stdout.trim() !== ref) return null;
            }
            const blobs = yield* listSnapshotConfigBlobs(directory, undefined, ref);
            if (!blobs || !blobs.size || blobs.size > SELECTED_SOURCE_SNAPSHOT_MAX_FILES)
              return null;
            const files = new Map<string, string>();
            let remainingBytes = SELECTED_SOURCE_SNAPSHOT_MAX_BYTES;
            for (const [filename, objectId] of blobs) {
              if (
                !objectId ||
                filename
                  .split("/")
                  .some(
                    (part) =>
                      !/^[.\w-]+$/u.test(part) ||
                      part === "." ||
                      part === ".." ||
                      part === ".git" ||
                      part === "node_modules",
                  )
              )
                return null;
              const content = yield* readSnapshotConfigBlob(
                directory,
                objectId,
                remainingBytes + 1,
              );
              if (content === null || content.includes("\u0000")) return null;
              const contentBytes = Buffer.byteLength(content);
              if (
                hash(
                  objectId.length === 40 ? "sha1" : "sha256",
                  `blob ${contentBytes}\0${content}`,
                ) !== objectId
              )
                return null;
              remainingBytes -= contentBytes;
              if (remainingBytes < 0) return null;
              files.set(filename, content);
            }
            if (ref === undefined) {
              const current = yield* listSnapshotConfigBlobs(directory, undefined);
              if (
                !current ||
                current.size !== blobs.size ||
                [...blobs].some(([filename, objectId]) => current.get(filename) !== objectId)
              )
                return null;
            }
            return { files, identity: ref ?? hash("sha256", JSON.stringify([...blobs])) };
          }).pipe(Effect.withSpan("Git.snapshotSourceContents")),
        snapshotConfigContents: ({
          directory,
          paths,
          ref,
          checkedAncestorConfigNames = [],
          jsxCompilerPaths,
        }) =>
          Effect.gen(function* () {
            if (ref !== undefined && !isSafeGitRevision(ref)) return null;
            if (paths.size === 0) return { configs: new Map() };
            const prefixResult = yield* runGit(directory, ["rev-parse", "--show-prefix"]);
            const repositoryRoot = yield* runGit(directory, ["rev-parse", "--show-toplevel"]);
            if (prefixResult.status !== 0 || repositoryRoot.status !== 0) return null;
            const prefix = prefixResult.stdout.replace(/\r?\n$/, "");
            const rootDirectory = repositoryRoot.stdout.replace(/\r?\n$/, "");
            if (!path.isAbsolute(rootDirectory)) return null;
            const repositoryPaths = new Set([...paths].map((name) => prefix + name));
            const ancestorPaths = new Set<string>();
            let relativeDirectory = prefix.replace(/\/$/, "") || ".";
            while (relativeDirectory !== ".") {
              relativeDirectory = path.posix.dirname(relativeDirectory);
              for (const name of checkedAncestorConfigNames) {
                const ancestorConfig = path.posix.join(relativeDirectory, name);
                repositoryPaths.add(ancestorConfig);
                ancestorPaths.add(ancestorConfig);
              }
            }
            // The whole relative compiler chain must come from the same tree.
            const selectedRef =
              ref === undefined
                ? undefined
                : yield* runGit(rootDirectory, ["rev-parse", "--verify", `${ref}^{commit}`]).pipe(
                    Effect.map((result) => (result.status === 0 ? result.stdout.trim() : "")),
                  );
            if (selectedRef === "") return null;
            const blobs = yield* listSnapshotConfigBlobs(
              rootDirectory,
              repositoryPaths,
              selectedRef,
            );
            if (blobs === null) return null;
            const content = new Map<string, string | null>();
            let hasUnverifiedJsxConfigAncestor = false;
            for (const [filename, objectId] of blobs) {
              const selected = yield* readSnapshotConfigBlob(rootDirectory, objectId);
              if (!ancestorPaths.has(filename)) {
                content.set(filename.slice(prefix.length), selected);
                continue;
              }
              // Resolver files inherited from outside the selected project cannot be
              // projected. The live ancestor observation is sound only for matching Git bytes.
              const original = path.resolve(rootDirectory, filename);
              try {
                const info = fs.lstatSync(original, { throwIfNoEntry: false });
                if (
                  selected === null ||
                  !info?.isFile() ||
                  info.size !== Buffer.byteLength(selected) ||
                  fs.readFileSync(original, "utf8") !== selected
                ) {
                  if (!JSX_ONLY_RUNTIME_CONFIG_FILENAMES.includes(path.posix.basename(filename)))
                    return null;
                  hasUnverifiedJsxConfigAncestor = true;
                }
              } catch {
                if (!JSX_ONLY_RUNTIME_CONFIG_FILENAMES.includes(path.posix.basename(filename)))
                  return null;
                hasUnverifiedJsxConfigAncestor = true;
              }
            }
            const jsxCompilerConfigs = jsxCompilerPaths
              ? yield* readSelectedJsxCompilerConfigs({
                  repositoryRoot: rootDirectory,
                  selectedRoot: path.resolve(rootDirectory, prefix),
                  initialPaths: [...jsxCompilerPaths].map((name) => prefix + name),
                  selectedRef,
                  blobs,
                  baseContents: content,
                  prefix,
                }).pipe(Effect.orElseSucceed(() => undefined))
              : undefined;
            const selectedResult = {
              configs: content,
              jsxCompilerConfigs,
              hasUnverifiedJsxConfigAncestor,
            };
            if (ref === undefined) return selectedResult;

            // A matching regular tracked HEAD blob establishes that this live
            // resolver file was added after the selected base.
            const possibleHeadOnly = new Set(
              [...repositoryPaths].filter(
                (filename) =>
                  !blobs.has(filename) &&
                  PROJECT_RUNTIME_CONFIG_FILENAMES.has(path.posix.basename(filename)) &&
                  isFile(path.resolve(rootDirectory, filename)),
              ),
            );
            if (possibleHeadOnly.size === 0) return selectedResult;

            const knownHead = yield* listSnapshotConfigBlobs(
              rootDirectory,
              possibleHeadOnly,
              "HEAD",
            ).pipe(Effect.orElseSucceed(() => null));
            const headOnlyRuntimeConfigs = new Map<string, string>();
            for (const [filename, objectId] of knownHead ?? []) {
              const head = yield* readSnapshotConfigBlob(rootDirectory, objectId);
              if (head === null) continue;
              const original = path.resolve(rootDirectory, filename);
              try {
                const stat = fs.lstatSync(original, { throwIfNoEntry: false });
                if (
                  stat?.isFile() &&
                  stat.size === Buffer.byteLength(head) &&
                  fs.realpathSync.native(original) ===
                    path.resolve(fs.realpathSync.native(rootDirectory), filename) &&
                  fs.readFileSync(original, "utf8") === head
                ) {
                  headOnlyRuntimeConfigs.set(original, head);
                }
              } catch {
                // A changed, missing, or symlinked file proves no omission.
              }
            }
            return { ...selectedResult, headOnlyRuntimeConfigs };
          }).pipe(Effect.withSpan("Git.snapshotConfigContents")),
        showStagedContent: (directory, relativePath, options) =>
          runCommand({
            command: "git",
            // The `./` prefix is required for the same reason as `showRefContent`
            // below: git reads a bare `:<path>` index pathspec relative to the
            // REPO ROOT, but `relativePath` is relative to `directory` (the
            // scanned project, which may be a monorepo subproject). `:./` makes
            // git resolve it against the cwd, so a subproject's staged content is
            // read correctly instead of silently missing (the whole file set
            // would otherwise be skipped and `--staged` scans nothing).
            args: ["show", `:./${relativePath}`],
            directory,
            maxStdoutBytes: options?.maxBufferBytes,
          }).pipe(Effect.map((result) => (result.status === 0 ? result.stdout : null))),
        showRefContent: ({ directory, ref, relativePath, options }) =>
          // Validate the ref before it reaches git: `git show <ref>:<path>`
          // takes the next token as a revision, so an unguarded `-`-leading
          // value could smuggle an option (CVE-2018-17456 shape).
          //
          // The `./` prefix is required: in `git show <ref>:<path>`, a bare
          // path is resolved relative to the REPO ROOT, but `relativePath` is
          // relative to `directory` (the scanned project, which may be a
          // monorepo subproject). `./` makes git resolve it relative to the cwd
          // instead, so a subproject's base content is read correctly rather
          // than silently missing (which would make every finding look "new").
          isSafeGitRevision(ref)
            ? runCommand({
                command: "git",
                args: ["show", `${ref}:./${relativePath}`],
                directory,
                maxStdoutBytes: options?.maxBufferBytes,
              }).pipe(Effect.map((result) => (result.status === 0 ? result.stdout : null)))
            : Effect.succeed(null),
        grep: (input) =>
          Effect.gen(function* () {
            const args: string[] = ["grep"];
            if (input.listMatchingFiles ?? true) args.push("-l");
            if (input.includeUntracked ?? false) args.push("--untracked");
            if (input.extendedRegexp ?? false) args.push("-E");
            args.push(input.pattern);
            if (input.includePaths && input.includePaths.length > 0) {
              args.push("--", ...input.includePaths);
            }
            const result = yield* runCommand({
              command: "git",
              args,
              directory: input.directory,
              maxStdoutBytes: input.maxBufferBytes,
            });
            // Status 128 = "not a git repo" → caller should fall back.
            if (result.status === 128) return null;
            return { status: result.status, stdout: result.stdout } satisfies GitGrepResult;
          }).pipe(Effect.withSpan("Git.grep")),
        changedLineRanges: ({
          directory,
          baseRef,
          cached,
          files,
          includeUntracked = false,
          includeDeletions = false,
        }) =>
          Effect.gen(function* () {
            if (files.length === 0) return [];
            // An unsafe base ref can't reach git (CVE-2018-17456 shape) and a
            // failed diff both mean "couldn't compute" — return null so the
            // caller degrades to file-level scope rather than hiding everything.
            if (baseRef !== undefined && !isSafeGitRevision(baseRef)) return null;
            const result = yield* runGit(directory, [
              "diff",
              "--no-ext-diff",
              "--unified=0",
              "--diff-filter=ACMR",
              "--relative",
              ...(cached ? ["--cached"] : []),
              ...(baseRef !== undefined ? [baseRef] : []),
              "--",
              ...files,
            ]);
            if (result.status !== 0) return null;
            const changedLineRanges = parseChangedLineRanges(result.stdout, includeDeletions);
            if (cached || !includeUntracked) return changedLineRanges;
            // Best-effort, like `mergeUntracked`: a failed untracked listing keeps
            // the tracked ranges rather than nulling the whole lines selection.
            const untrackedFilePaths = yield* listUntrackedFilePaths(directory, files);
            if (untrackedFilePaths === null) return changedLineRanges;
            return [
              ...changedLineRanges,
              ...untrackedFilePaths.map(
                (file): ChangedFileLineRanges => ({
                  file,
                  ranges: [[1, UNTRACKED_FILE_LAST_LINE]],
                }),
              ),
            ];
          }).pipe(
            // A git invocation failure (binary missing, or a synchronous spawn
            // throw such as ENAMETOOLONG on a 1k-file `--scope lines` diff) means
            // "couldn't compute" — degrade to file-level scope per this method's
            // documented null contract instead of crashing the scan.
            Effect.catch((error) =>
              error.reason._tag === "GitInvocationFailed"
                ? Effect.succeed(null)
                : Effect.fail(error),
            ),
            Effect.withSpan("Git.changedLineRanges"),
          ),
      });
    }),
  ).pipe(
    Layer.provide(
      NodeChildProcessSpawner.layer.pipe(
        Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer)),
      ),
    ),
  );

  /**
   * Test layer driven by a deterministic snapshot. Each key is a
   * convenience pre-canned response so tests don't have to enumerate
   * every subcommand the production path might issue. Missing keys
   * resolve to safe defaults (current branch null, no staged files,
   * grep returns null = "git unavailable, fall back").
   */
  static readonly layerOf = (snapshot: GitLayerSnapshot): Layer.Layer<Git> =>
    Layer.succeed(
      Git,
      Git.of({
        currentBranch: () => Effect.succeed(snapshot.currentBranch ?? null),
        defaultBranch: () => Effect.succeed(snapshot.defaultBranch ?? null),
        headSha: () => Effect.succeed(snapshot.headSha ?? null),
        githubRepo: () => Effect.succeed(snapshot.githubRepo ?? null),
        githubViewerPermission: () => Effect.succeed(snapshot.githubViewerPermission ?? null),
        branchExists: (_directory, branch) =>
          Effect.succeed(snapshot.branchExists?.get(branch) ?? false),
        mergeBase: ({ ref }) => Effect.succeed(snapshot.mergeBase?.get(ref) ?? null),
        baselineDiffPlan: () => Effect.succeed(snapshot.baselineDiffPlan ?? null),
        diffSelection: () => Effect.succeed(snapshot.diffSelection ?? null),
        stagedFilePaths: () => Effect.succeed(snapshot.stagedFiles ?? []),
        snapshotFilePaths: (_directory, ref) =>
          Effect.succeed(ref === undefined ? [...(snapshot.stagedContent?.keys() ?? [])] : null),
        snapshotConfigContents: () => Effect.succeed(null),
        snapshotSourceContents: () => Effect.succeed(null),
        showStagedContent: (_directory, relativePath) =>
          Effect.succeed(snapshot.stagedContent?.get(relativePath) ?? null),
        showRefContent: ({ ref, relativePath }) =>
          Effect.succeed(snapshot.refContent?.get(`${ref}:${relativePath}`) ?? null),
        grep: () =>
          Effect.sync(() => {
            const matches = snapshot.grepMatches;
            if (matches === null || matches === undefined) return null;
            const stdout = matches.length === 0 ? "" : `${matches.join("\n")}\n`;
            return { status: matches.length === 0 ? 1 : 0, stdout } satisfies GitGrepResult;
          }),
        changedLineRanges: () => Effect.succeed(snapshot.changedLineRanges ?? []),
      }),
    );
}
