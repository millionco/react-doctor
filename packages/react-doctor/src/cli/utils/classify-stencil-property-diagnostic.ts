import fs from "node:fs";
import type { Diagnostic } from "@react-doctor/core";
import { collectStencilClassAttributeByteOffsets } from "oxlint-plugin-react-doctor/core";
import { toForwardSlashes } from "./path-format.js";
import { resolveSafeSourcePath } from "./read-diagnostic-evidence.js";

interface ClassSource {
  readonly bytes: Buffer;
  readonly ownedClassOffsets: ReadonlySet<number>;
}

export const createStencilPropertyClassifier = (
  directory: string,
  candidateFiles: ReadonlySet<string>,
): ((diagnostic: Diagnostic) => "stencil-class" | "class" | "other" | undefined) => {
  const sourceByPath = new Map<string, ClassSource | null>();
  const read = (filePath: string): ClassSource | null => {
    const cached = sourceByPath.get(filePath);
    if (cached !== undefined) return cached;
    let source: ClassSource | null = null;
    try {
      const filename = resolveSafeSourcePath(directory, filePath);
      if (filename) {
        const sourceText = fs.readFileSync(filename, "utf8");
        source = {
          bytes: Buffer.from(sourceText),
          ownedClassOffsets: collectStencilClassAttributeByteOffsets(filename, sourceText),
        };
      }
    } catch {
      // An unreadable source cannot qualify a diagnostic for exclusion.
    }
    sourceByPath.set(filePath, source);
    return source;
  };

  return (diagnostic) => {
    const filePath = toForwardSlashes(diagnostic.filePath);
    if (
      diagnostic.plugin !== "react-doctor" ||
      diagnostic.rule !== "no-unknown-property" ||
      !candidateFiles.has(filePath)
    )
      return undefined;
    const { offset, length } = diagnostic;
    if (offset === undefined || length !== "class".length) return "other";
    const source = read(filePath);
    if (source?.bytes.subarray(offset, offset + length).toString("utf8") !== "class")
      return "other";
    return source.ownedClassOffsets.has(offset) ? "stencil-class" : "class";
  };
};
