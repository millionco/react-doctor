import fs from "node:fs";
import path from "node:path";
import {
  collectCrossFileDependencyProbes,
  hasConfiguredClassicJsxFactory,
} from "oxlint-plugin-react-doctor/core";
import { isRecord, runGit, runGitRaw } from "./git-hook-shared.js";

const COMPILER_CONFIG_NAME = /^(?:ts|js)config(?:[.-].+)?\.json$/u;
const GIT_COMMIT_SHA = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const MAX_PROJECT_DIRECTORIES = 24;
const MAX_PROJECT_CONFIGS = 64;
const MAX_COMPILER_INPUT_BYTES = 256 * 1024;

const isCompilerInput = (name: string): boolean =>
  name === "package.json" || COMPILER_CONFIG_NAME.test(name);

interface SelectedEntry {
  readonly mode: string;
  readonly object: string;
}

const readSelectedDirectory = (
  directory: string,
  commit: string,
  relativeDirectory: string,
): Map<string, SelectedEntry> | null => {
  const tree = relativeDirectory ? `${commit}:${relativeDirectory}` : commit;
  const entries = runGitRaw(directory, ["ls-tree", "-z", tree]);
  if (entries === null) return null;
  const result = new Map<string, SelectedEntry>();
  for (const entry of entries.split("\0")) {
    if (!entry) continue;
    const match = /^(\d{6}) (?:blob|tree|commit) ([a-f0-9]+)\t(.+)$/su.exec(entry);
    if (!match || !GIT_COMMIT_SHA.test(match[2]) || match[3].includes("/")) return null;
    result.set(match[3], { mode: match[1], object: match[2] });
  }
  return result;
};

const isRegularBlob = (entry: SelectedEntry): boolean =>
  entry.mode === "100644" || entry.mode === "100755";

const ambiguousLiveCompilerInputs = (
  directory: string,
  relativeDirectory: string,
  head: string,
  selected: ReadonlyMap<string, SelectedEntry>,
  siblings: ReadonlySet<string>,
): boolean => {
  const liveDirectory = path.join(directory, relativeDirectory);
  if (!fs.existsSync(liveDirectory)) return false;
  const missing = fs
    .readdirSync(liveDirectory)
    .filter((name) => (isCompilerInput(name) || siblings.has(name)) && !selected.has(name));
  if (missing.length === 0) return false;
  const current = readSelectedDirectory(directory, head, relativeDirectory);
  return current === null || missing.some((name) => !current.has(name));
};

const canRelocateCompilerPaths = (
  config: Record<string, unknown>,
  mirrorDirectory: string,
  mirrorRoot: string,
): boolean => {
  const isInsideMirror = (value: unknown): boolean => {
    if (
      typeof value !== "string" ||
      path.isAbsolute(value) ||
      value.includes("\\") ||
      value.includes("${")
    ) {
      return false;
    }
    const relative = path.relative(mirrorRoot, path.resolve(mirrorDirectory, value));
    return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
  };
  const options = isRecord(config.compilerOptions) ? config.compilerOptions : {};
  return (
    [config.files, config.include, config.exclude].every(
      (value) => value === undefined || (Array.isArray(value) && value.every(isInsideMirror)),
    ) &&
    [options.outDir, options.declarationDir].every(
      (value) => value === undefined || isInsideMirror(value),
    )
  );
};

const projectCompilerInput = (
  directory: string,
  mirrorDirectory: string,
  mirrorRoot: string,
  name: string,
  entry: SelectedEntry,
): boolean => {
  if (!isRegularBlob(entry)) return false;
  const content = runGitRaw(directory, ["cat-file", "blob", entry.object]);
  if (content === null || Buffer.byteLength(content) > MAX_COMPILER_INPUT_BYTES) return false;
  const parsed: unknown = JSON.parse(content.trimStart());
  if (!isRecord(parsed)) return false;
  if (name === "package.json") {
    if (
      isRecord(parsed.scripts) &&
      Object.values(parsed.scripts).some(
        (script) =>
          typeof script === "string" &&
          /(?:^|[\s/])tsc(?:\.js)?\b[^\r\n]*(?:\s(?:--project|--build|-p|-b)(?:\s|=|$))/u.test(
            script,
          ),
      )
    ) {
      return false;
    }
  } else if (
    "extends" in parsed ||
    "references" in parsed ||
    !canRelocateCompilerPaths(parsed, mirrorDirectory, mirrorRoot)
  ) {
    // This projection admits direct JSON configs. Config graphs need their
    // selected relative edges and directory anchors to be verified as well.
    return false;
  }
  fs.writeFileSync(path.join(mirrorDirectory, name), content);
  return true;
};

interface SelectedStencilJsxFiles {
  readonly classicFiles: ReadonlySet<string>;
  readonly uncertainFiles: ReadonlySet<string>;
}

export const selectBaselineStencilJsxFiles = (input: {
  directory: string;
  selectedRef: string;
  snapshotDirectory: string;
  lintPaths: ReadonlyArray<string>;
}): SelectedStencilJsxFiles | undefined => {
  const files: string[] = [];
  const uncertainFiles = new Set<string>();
  const classicFiles = new Set<string>();
  for (const relative of input.lintPaths) {
    if (!relative.endsWith(".tsx")) continue;
    const filename = path.resolve(input.snapshotDirectory, relative);
    try {
      const sourceText = fs.readFileSync(filename, "utf8");
      if (
        sourceText.includes("@stencil/core") &&
        collectCrossFileDependencyProbes({
          absoluteFilePath: filename,
          sourceText,
          ruleIds: ["no-unknown-property"],
        }) === null
      ) {
        files.push(relative);
      }
    } catch {
      uncertainFiles.add(relative);
    }
  }
  if (files.length === 0) {
    return uncertainFiles.size === 0 ? undefined : { classicFiles, uncertainFiles };
  }
  const getUncertainSelection = (): SelectedStencilJsxFiles => ({
    classicFiles: new Set(),
    uncertainFiles: new Set([...files, ...uncertainFiles]),
  });
  try {
    const selectedRoot = runGit(input.directory, ["rev-parse", "--show-toplevel"]);
    const head = runGit(input.directory, ["rev-parse", "HEAD"]);
    if (
      !selectedRoot ||
      fs.realpathSync.native(input.directory) !== fs.realpathSync.native(selectedRoot) ||
      !head ||
      !GIT_COMMIT_SHA.test(head) ||
      !GIT_COMMIT_SHA.test(input.selectedRef)
    ) {
      return getUncertainSelection();
    }

    const requiredDirectories = new Map<string, Set<string>>();
    const ancestorsByFile = new Map<string, string[]>();
    for (const file of files) {
      const source = path.resolve(input.snapshotDirectory, file);
      const relative = path.relative(input.snapshotDirectory, source);
      if (
        !relative ||
        relative === ".." ||
        relative.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relative)
      ) {
        uncertainFiles.add(file);
        continue;
      }
      const containingDirectory = path.dirname(relative).split(path.sep).join("/");
      const directories: string[] = [];
      ancestorsByFile.set(file, directories);
      let ancestor = containingDirectory;
      const siblingName = path.basename(file).replace(/\.tsx$/u, ".ts");
      while (true) {
        const directory = ancestor === "." ? "" : ancestor;
        directories.push(directory);
        let sourceSiblings = requiredDirectories.get(directory);
        if (!sourceSiblings) {
          sourceSiblings = new Set();
          requiredDirectories.set(directory, sourceSiblings);
        }
        if (ancestor === containingDirectory) {
          sourceSiblings.add(siblingName);
        }
        if (!directory) break;
        ancestor = path.posix.dirname(directory);
      }
    }
    if (requiredDirectories.size > MAX_PROJECT_DIRECTORIES) return getUncertainSelection();

    const mirrorRoot = fs.mkdtempSync(path.join(input.snapshotDirectory, ".stencil-compiler-"));
    try {
      fs.mkdirSync(path.join(mirrorRoot, ".git"));
      let configCount = 0;
      const uncertainDirectories = new Set<string>();
      const directoriesWithPrimaryConfig = new Set<string>();
      for (const [relative, siblings] of requiredDirectories) {
        try {
          const selected = readSelectedDirectory(input.directory, input.selectedRef, relative);
          if (
            !selected ||
            ambiguousLiveCompilerInputs(input.directory, relative, head, selected, siblings)
          ) {
            uncertainDirectories.add(relative);
            continue;
          }
          if (selected.has("tsconfig.json")) directoriesWithPrimaryConfig.add(relative);
          const mirrorDirectory = path.join(mirrorRoot, relative);
          fs.mkdirSync(mirrorDirectory, { recursive: true });
          for (const [name, entry] of selected) {
            if (isCompilerInput(name)) {
              configCount++;
              if (configCount > MAX_PROJECT_CONFIGS) return getUncertainSelection();
              if (
                !projectCompilerInput(input.directory, mirrorDirectory, mirrorRoot, name, entry)
              ) {
                uncertainDirectories.add(relative);
                break;
              }
            } else if (siblings.has(name)) {
              if (!isRegularBlob(entry)) {
                uncertainDirectories.add(relative);
                break;
              }
              fs.writeFileSync(path.join(mirrorDirectory, name), "");
            }
          }
        } catch {
          uncertainDirectories.add(relative);
        }
      }
      for (const [file, ancestors] of ancestorsByFile) {
        if (
          ancestors.some((directory) => uncertainDirectories.has(directory)) ||
          !ancestors.some((directory) => directoriesWithPrimaryConfig.has(directory))
        ) {
          uncertainFiles.add(file);
        } else if (hasConfiguredClassicJsxFactory(path.join(mirrorRoot, file), "h")) {
          classicFiles.add(path.resolve(input.snapshotDirectory, file));
        }
      }
      return { classicFiles, uncertainFiles };
    } finally {
      fs.rmSync(mirrorRoot, { recursive: true, force: true });
    }
  } catch {
    return getUncertainSelection();
  }
};
