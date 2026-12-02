import { resolveLang } from "./resolve-lang.js";
import * as fs from "node:fs";
import { parseSync, rawTransferSupported } from "oxc-parser";
import type { ParserOptions } from "oxc-parser";
import {
  CROSS_FILE_PARSE_CACHE_MAX_ENTRIES,
  CROSS_FILE_PARSE_MAX_BYTES,
} from "../constants/thresholds.js";
import { attachParentReferences } from "./attach-parent-references.js";
import { recordContentProbe } from "./cross-file-probe-recorder.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { normalizeFilename } from "./normalize-filename.js";

// oxc's default transfer hands the AST over as one JSON string that
// `JSON.parse` rebuilds on first `.program` access; raw transfer deserializes
// it straight from the parser's buffer, about 2-3x faster for the same ESTree
// shape (it is what oxlint itself feeds the rules at lint time). Supported on
// 64-bit little-endian hosts running Node >= 22; older runtimes keep JSON.
//
// Raw transfer backs each parse with a multi-GiB ArrayBuffer reservation
// (oxc-parser keeps a small pool of them). Windows commits that reservation
// against the pagefile instead of reserving it lazily, so on a constrained
// host the allocation fails and the cross-file parse would silently come back
// unparseable; Windows therefore keeps the JSON transfer, and any other host
// whose allocation throws falls back to JSON for the rest of the process.
let shouldUseRawTransfer = process.platform !== "win32" && rawTransferSupported();

// oxc-parser's runtime accepts the flag (see its `parseSync`) but its published
// typings do not declare it yet.
interface CrossFileParseOptions extends ParserOptions {
  readonly experimentalRawTransfer?: boolean;
}

export { resolveLang };

const buildCrossFileParseOptions = (
  lang: ReturnType<typeof resolveLang>,
  useRawTransfer: boolean,
): CrossFileParseOptions => ({
  astType: "ts",
  lang,
  experimentalRawTransfer: useRawTransfer,
});

// One parse path for every cross-file parse — the rules' own lookups and the
// dependency collectors — so both see byte-identical trees.
export const parseCrossFileSource = (
  filename: string,
  sourceText: string,
  language: ReturnType<typeof resolveLang> = resolveLang(filename),
): ReturnType<typeof parseSync> => {
  if (shouldUseRawTransfer) {
    try {
      return parseSync(filename, sourceText, buildCrossFileParseOptions(language, true));
    } catch {
      shouldUseRawTransfer = false;
    }
  }
  return parseSync(filename, sourceText, buildCrossFileParseOptions(language, false));
};

interface CacheEntry {
  readonly mtimeMs: number;
  readonly ctimeMs: number;
  readonly inode: number;
  readonly size: number;
  readonly program: EsTreeNode | null;
}

export interface ParseSourceTextInput {
  readonly filename: string;
  readonly sourceText: string;
  readonly shouldAttachParentReferences?: boolean;
  readonly language?: ReturnType<typeof resolveLang>;
  readonly readModule?: (module: ReturnType<typeof parseSync>["module"]) => void;
}

export const parseSourceText = ({
  filename,
  sourceText,
  shouldAttachParentReferences = true,
  language,
  readModule,
}: ParseSourceTextInput): EsTreeNode | null => {
  try {
    const result = parseCrossFileSource(filename, sourceText, language);
    const hasFatalError = result.errors.some((parseError) => parseError.severity === "Error");
    if (hasFatalError) return null;
    const parsedProgram = result.program as unknown as EsTreeNode;
    if (shouldAttachParentReferences) attachParentReferences(parsedProgram);
    readModule?.(result.module);
    return parsedProgram;
  } catch {
    return null;
  }
};

// Module-level cache of parsed Programs keyed by absolute file path and language.
// Each entry stores the file's timestamps, inode, and size at parse time so a
// changed file invalidates the cache automatically. Storing `null`
// for known-broken files prevents re-parsing the same .d.ts /
// generated / unparseable file on every rule invocation.
//
// Bounded LRU: the plugin lives in a long-running worker that lints many
// files, and every cached Program is a full AST. Without a bound the
// retained heap grows with every cross-file target ever parsed, and each
// GC cycle pays to mark all of it. Insertion order is recency: a hit
// re-inserts its entry at the end, and the oldest entry is evicted on
// overflow.
const parseCache = new Map<string, CacheEntry>();

const rememberParsedFile = (absoluteFilePath: string, entry: CacheEntry): void => {
  parseCache.delete(absoluteFilePath);
  parseCache.set(absoluteFilePath, entry);
  if (parseCache.size > CROSS_FILE_PARSE_CACHE_MAX_ENTRIES) {
    const oldestFilePath = parseCache.keys().next().value;
    if (oldestFilePath !== undefined) parseCache.delete(oldestFilePath);
  }
};

// Parses a file at `absoluteFilePath` and returns the program AST
// with parent references attached, or null when the file is missing
// / too large / .d.ts-only / fails to parse.
//
// Cached by (absolute path, language, timestamps, inode, size). Re-parsing only happens
// when one of those changes. Cache lives for the lifetime of the
// Node process, which matches the way oxlint runs a single batch
// of files per process.
export const parseSourceFile = (
  absoluteFilePath: string,
  language: ReturnType<typeof resolveLang> = resolveLang(absoluteFilePath),
  shouldSkipCache = false,
): EsTreeNode | null => {
  const cacheFilePath =
    process.platform === "win32" ? normalizeFilename(absoluteFilePath) : absoluteFilePath;
  const cacheKey = `${cacheFilePath}\u0000${language}`;
  // Declaration files are constant-null regardless of the filesystem (absent,
  // present, any size — every branch below lands on `null`), so they are not
  // a dependency and record no probe. Everything else records its content
  // probe BEFORE the cache lookup — the parse is a pure function of this one
  // file's content (see cross-file-probe-recorder.ts).
  const isDeclarationFile =
    absoluteFilePath.endsWith(".d.ts") ||
    absoluteFilePath.endsWith(".d.mts") ||
    absoluteFilePath.endsWith(".d.cts");
  if (!isDeclarationFile) recordContentProbe(absoluteFilePath);

  let fileStat: fs.Stats | undefined;
  try {
    fileStat = fs.statSync(absoluteFilePath, { throwIfNoEntry: false });
  } catch {
    return null;
  }
  if (!fileStat?.isFile()) return null;
  if (fileStat.size > CROSS_FILE_PARSE_MAX_BYTES) return null;

  const cached = shouldSkipCache ? undefined : parseCache.get(cacheKey);
  if (
    cached &&
    cached.mtimeMs === fileStat.mtimeMs &&
    cached.ctimeMs === fileStat.ctimeMs &&
    cached.inode === fileStat.ino &&
    cached.size === fileStat.size
  ) {
    rememberParsedFile(cacheKey, cached);
    return cached.program;
  }

  // TypeScript declaration files are types-only — they have no
  // runtime function bodies to analyse. Cache as miss so we don't
  // retry parsing them on every cross-file lookup. All three
  // declaration-file extensions are handled (`.d.ts`, `.d.mts`,
  // `.d.cts`) so the ESM/CJS variants don't slip through.
  if (
    absoluteFilePath.endsWith(".d.ts") ||
    absoluteFilePath.endsWith(".d.mts") ||
    absoluteFilePath.endsWith(".d.cts")
  ) {
    if (!shouldSkipCache)
      rememberParsedFile(cacheKey, {
        mtimeMs: fileStat.mtimeMs,
        ctimeMs: fileStat.ctimeMs,
        inode: fileStat.ino,
        size: fileStat.size,
        program: null,
      });
    return null;
  }

  let sourceText: string;
  try {
    sourceText = fs.readFileSync(absoluteFilePath, "utf8");
  } catch {
    if (!shouldSkipCache)
      rememberParsedFile(cacheKey, {
        mtimeMs: fileStat.mtimeMs,
        ctimeMs: fileStat.ctimeMs,
        inode: fileStat.ino,
        size: fileStat.size,
        program: null,
      });
    return null;
  }

  const parsedProgram = parseSourceText({
    filename: absoluteFilePath,
    sourceText,
    language,
  });

  if (!shouldSkipCache)
    rememberParsedFile(cacheKey, {
      mtimeMs: fileStat.mtimeMs,
      ctimeMs: fileStat.ctimeMs,
      inode: fileStat.ino,
      size: fileStat.size,
      program: parsedProgram,
    });
  return parsedProgram;
};

export const resetParseSourceFileCache = (): void => {
  parseCache.clear();
};

export { resetParseSourceFileCache as __clearParseSourceFileCacheForTests };
