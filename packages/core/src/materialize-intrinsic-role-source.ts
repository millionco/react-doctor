import { hash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as Effect from "effect/Effect";
import type { ReactDoctorError } from "./errors.js";
import type { SnapshotConfigContents } from "./services/git.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";

interface SelectedIntrinsicRoleSourceInput {
  readonly sourceDirectory: string;
  readonly temporaryDirectory: string;
  readonly candidatePaths: ReadonlySet<string>;
  readonly snapshotPaths?: ReadonlyArray<string>;
  readonly readSnapshotPaths?: () => Effect.Effect<ReadonlyArray<string> | null, ReactDoctorError>;
  readonly readSnapshotConfig: (
    paths: ReadonlySet<string>,
    checkedAncestorConfigNames?: ReadonlyArray<string>,
  ) => Effect.Effect<SnapshotConfigContents | null, ReactDoctorError>;
}

const REQUIRED_ROOT_INPUTS = ["package.json", "package-lock.json", "tsconfig.json"];
const SOURCE_PATH = /^src\/(?:[\w-]+\/)*[\w-]+\.(?:ts|tsx)$/u;
const MAXIMUM_PROJECTED_FILES = 32;
const MAXIMUM_PROJECTED_BYTES = 524_288;
const ANCESTOR_INPUTS = ["package.json", ".npmrc", "pnpm-workspace.yaml"];

const readIndexFingerprint = (root: string): string | null => {
  const index = path.join(root, ".git", "index");
  try {
    if (
      process.env.GIT_INDEX_FILE ||
      fs.realpathSync(index) !== index ||
      !fs.lstatSync(index).isFile()
    )
      return null;
    return hash("sha256", fs.readFileSync(index));
  } catch {
    return null;
  }
};

export const materializeIntrinsicRoleSource = (input: SelectedIntrinsicRoleSourceInput) =>
  Effect.gen(function* () {
    // The selected index manifest and module membership must agree. Baseline
    // callers pass paths from an immutable commit instead.
    const index = input.readSnapshotPaths ? readIndexFingerprint(input.sourceDirectory) : null;
    if (input.readSnapshotPaths && !index) return null;
    const manifestPath = "package.json";
    const manifest = yield* input
      .readSnapshotConfig(new Set([manifestPath]), ANCESTOR_INPUTS)
      .pipe(Effect.orElseSucceed(() => null));
    const manifestText = manifest?.configs.get(manifestPath);
    if (!manifestText) return null;
    try {
      const packageManifest = JSON.parse(manifestText);
      if (
        packageManifest?.type !== "commonjs" ||
        packageManifest.scripts?.build !== "tsc" ||
        packageManifest.scripts?.start !== "node src/main.js"
      )
        return null;
    } catch {
      return null;
    }

    const selectedPaths =
      input.snapshotPaths ??
      (input.readSnapshotPaths
        ? yield* input.readSnapshotPaths().pipe(Effect.orElseSucceed(() => null))
        : null);
    if (!selectedPaths) return null;
    const sources = selectedPaths.filter((file) => file.startsWith("src/"));
    if (
      sources.length > MAXIMUM_PROJECTED_FILES ||
      !sources.every((file) => SOURCE_PATH.test(file)) ||
      !sources.includes("src/main.tsx")
    )
      return null;
    const wanted = new Set([...REQUIRED_ROOT_INPUTS, ...sources]);
    const selected = yield* input
      .readSnapshotConfig(wanted, ANCESTOR_INPUTS)
      .pipe(Effect.orElseSucceed(() => null));
    if (
      !selected ||
      selected.configs.size !== wanted.size ||
      selected.configs.get(manifestPath) !== manifestText ||
      (index !== null && readIndexFingerprint(input.sourceDirectory) !== index)
    )
      return null;

    let bytes = 0;
    for (const filename of wanted) {
      const value = selected.configs.get(filename);
      if (value === undefined || value === null || value.includes("\0")) return null;
      bytes += Buffer.byteLength(value);
      if (bytes > MAXIMUM_PROJECTED_BYTES) return null;
    }
    let projection: string | undefined;
    try {
      for (const relative of input.candidatePaths) {
        const filename = path.resolve(input.temporaryDirectory, relative);
        if (
          !isPathInsideDirectory(filename, input.temporaryDirectory) ||
          !wanted.has(relative) ||
          fs.readFileSync(filename, "utf8") !== selected.configs.get(relative)
        )
          return null;
      }
      projection = fs.mkdtempSync(
        path.join(path.dirname(input.temporaryDirectory), "react-doctor-aria-role-"),
      );
      for (const [relative, value] of selected.configs) {
        const filename = path.resolve(projection, relative);
        if (!isPathInsideDirectory(filename, projection) || value === null) {
          fs.rmSync(projection, { recursive: true, force: true });
          return null;
        }
        fs.mkdirSync(path.dirname(filename), { recursive: true });
        fs.writeFileSync(filename, value, { flag: "wx" });
      }
      return projection;
    } catch {
      if (projection) fs.rmSync(projection, { recursive: true, force: true });
      return null;
    }
  });
