import * as path from "node:path";
import { LINT_IGNORE_STYLE_FILENAMES, LINT_LINGUIST_FILENAME } from "./constants.js";
import { parseGitattributesLinguistPaths } from "./parse-gitattributes-linguist.js";
import { readIgnoreFile } from "./read-ignore-file.js";

const cachedPatternsByRoot = new Map<string, string[]>();

// HACK: paired with the existing config-cache pattern so programmatic
// API consumers (watch-mode tools, test runners) can re-collect after
// the user edits an ignore file between calls.
export const clearIgnorePatternsCache = (): void => {
  cachedPatternsByRoot.clear();
};

export const readLintIgnorePatterns = (
  rootDirectory: string,
  { preserveSyntax = false }: { preserveSyntax?: boolean } = {},
): string[] => [
  ...LINT_IGNORE_STYLE_FILENAMES.flatMap((filename) =>
    readIgnoreFile(path.join(rootDirectory, filename), { preserveSyntax }),
  ),
  ...parseGitattributesLinguistPaths(path.join(rootDirectory, LINT_LINGUIST_FILENAME)),
];

// Returns the union of ignore-style patterns from every source react-doctor
// knows about (`.eslintignore` + `.oxlintignore` + `.prettierignore` +
// `.gitattributes` linguist annotations), with cross-file duplicates
// removed. Cached per `rootDirectory` for the lifetime of the module —
// see `clearIgnorePatternsCache` for the invalidation hook.
export const collectIgnorePatterns = (rootDirectory: string): string[] => {
  const cached = cachedPatternsByRoot.get(rootDirectory);
  if (cached !== undefined) return cached;
  const patterns = [...new Set(readLintIgnorePatterns(rootDirectory))];
  cachedPatternsByRoot.set(rootDirectory, patterns);
  return patterns;
};
