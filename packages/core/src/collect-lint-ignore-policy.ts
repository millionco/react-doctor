import * as path from "node:path";
import { LINT_LINGUIST_FILENAME } from "./constants.js";
import ignore from "ignore";
import { readLintIgnorePatterns } from "./collect-ignore-patterns.js";
import { isFile } from "./project-info/fs-utils.js";
import { readPackageJson } from "./project-info/package-json.js";
import { getWorkspacePatterns, resolveWorkspaceDirectories } from "./project-info/workspaces.js";
import { ancestorDirectories } from "./utils/ancestor-directories.js";
import { isPathInsideDirectory } from "./utils/is-path-inside-directory.js";
import { isProjectBoundary } from "./utils/is-project-boundary.js";

interface LintIgnorePolicy {
  readonly patterns: ReadonlyArray<string>;
  readonly ancestorLinguistFiles: ReadonlyArray<string>;
  includesFile(filePath: string): boolean;
}

const rebasePattern = (pattern: string, directoryPrefix: string): string | null => {
  const isNegated = pattern.startsWith("!");
  const body = isNegated ? pattern.slice(1) : pattern;
  const effectiveBody = body.replace(/ +$/, "");
  if (!effectiveBody.trim() || effectiveBody === "/") return null;
  const isAnchored = effectiveBody.startsWith("/") || effectiveBody.slice(0, -1).includes("/");
  const relativePattern = body.startsWith("/") ? body.slice(1) : body;
  return `${isNegated ? "!" : ""}/${directoryPrefix}/${isAnchored ? "" : "**/"}${relativePattern}`;
};

const readRebasedPatterns = (directory: string, boundary: string): string[] => {
  const directoryPrefix = path
    .relative(boundary, directory)
    .split(path.sep)
    .join("/")
    .replace(/[\\*?[\]]/g, "\\$&");
  return readLintIgnorePatterns(directory, { preserveSyntax: true })
    .map((pattern) => rebasePattern(pattern, directoryPrefix))
    .filter((pattern) => pattern !== null);
};

const resolveIgnoreBoundaryIndex = (directories: ReadonlyArray<string>): number => {
  const boundaryIndex = directories.findIndex(isProjectBoundary);
  if (boundaryIndex <= 0) return 0;

  const packageDirectory = directories
    .slice(0, boundaryIndex)
    .find((directory) => isFile(path.join(directory, "package.json")));
  if (!packageDirectory) return 0;

  const boundary = directories[boundaryIndex];
  const manifest = readPackageJson(path.join(boundary, "package.json"));
  const isWorkspaceMember = getWorkspacePatterns(boundary, manifest).some((pattern) =>
    resolveWorkspaceDirectories(boundary, pattern).includes(packageDirectory),
  );
  return isWorkspaceMember ? boundaryIndex : 0;
};

export const collectLintIgnorePolicy = (rootDirectory: string): LintIgnorePolicy => {
  const scanDirectory = path.resolve(rootDirectory);
  const directories = ancestorDirectories(scanDirectory, { includeStart: true });
  const boundaryIndex = resolveIgnoreBoundaryIndex(directories);

  const boundary = directories[boundaryIndex];
  const patterns = readLintIgnorePatterns(boundary, { preserveSyntax: true });
  for (const directory of directories.slice(0, boundaryIndex).reverse()) {
    patterns.push(...readRebasedPatterns(directory, boundary));
  }
  const ancestorLinguistFiles = directories
    .slice(1, boundaryIndex + 1)
    .reverse()
    .map((directory) => path.join(directory, LINT_LINGUIST_FILENAME));

  const matcher =
    patterns.length > 0
      ? ignore({ ignorecase: false, allowRelativePaths: true }).add(patterns)
      : null;
  return {
    patterns,
    ancestorLinguistFiles,
    includesFile: (filePath) => {
      if (!matcher) return true;
      const absolutePath = path.resolve(scanDirectory, filePath);
      if (!isPathInsideDirectory(absolutePath, scanDirectory)) return true;
      return !matcher.ignores(path.relative(boundary, absolutePath).split(path.sep).join("/"));
    },
  };
};
