import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as fs from "node:fs";
import { isErrnoException } from "./utils/is-errno-exception.js";
import { stripUtf8Bom } from "./utils/strip-utf8-bom.js";

// HACK: per gitignore spec, a leading `\#` means a literal `#` in the
// pattern (used to match files literally named `#config`), and `\!`
// means a literal `!` (without the escape, leading `!` is the
// negation marker). We strip the backslash and pass the unescaped
// character through.
const stripGitignoreEscape = (pattern: string): string => {
  if (pattern.startsWith("\\#") || pattern.startsWith("\\!")) {
    return pattern.slice(1);
  }
  return pattern;
};

// Reads a gitignore-style file and returns each non-empty, non-comment
// line as a pattern. Used for `.eslintignore`, `.oxlintignore`,
// `.prettierignore`, and any other tool that follows the same syntax.
// Returns `[]` when the file is missing (the common case); on other
// read errors (EACCES, EBUSY, EIO) we warn so the user knows their
// patterns silently aren't being applied.
export const readIgnoreFile = (
  filePath: string,
  { preserveSyntax = false }: { preserveSyntax?: boolean } = {},
): string[] => {
  let content: string;
  try {
    content = fs.readFileSync(filePath, "utf-8");
  } catch (error) {
    const errnoCode = isErrnoException(error) ? error.code : undefined;
    if (errnoCode && errnoCode !== "ENOENT") {
      Effect.runSync(Console.warn(`Could not read ignore file ${filePath}: ${errnoCode}`));
    }
    return [];
  }
  const patterns: string[] = [];
  const source = preserveSyntax ? stripUtf8Bom(content) : content;
  for (const line of source.split("\n")) {
    if (preserveSyntax) {
      const pattern = line.replace(/\r$/, "");
      if (pattern.length > 0 && !pattern.startsWith("#")) patterns.push(pattern);
      continue;
    }
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    if (trimmed.startsWith("#")) continue;
    patterns.push(stripGitignoreEscape(trimmed));
  }
  return patterns;
};
