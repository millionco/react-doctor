import { hash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { RuleContext } from "./rule-context.js";

export const readPrivateDelegatedIntervalExport = (context: RuleContext): string | null => {
  const reference = process.env.REACT_DOCTOR_INTERNAL_OXLINT_EVIDENCE;
  if (!reference || !context.filename?.endsWith(".jsx")) return null;
  try {
    const { manifestPath, sha256 } = JSON.parse(reference);
    if (
      typeof manifestPath !== "string" ||
      !path.isAbsolute(manifestPath) ||
      typeof sha256 !== "string"
    )
      return null;
    const bytes = fs.readFileSync(manifestPath, "utf8");
    if (hash("sha256", bytes) !== sha256) return null;
    const source = context.sourceCode?.getText?.();
    if (source === undefined) return null;
    const sourceSha256 = hash("sha256", source);
    const entries: ReadonlyArray<{
      filename: string;
      exportName: string;
      observation: { sourceSha256: string };
    }> = JSON.parse(bytes);
    const entry = entries.find(
      (candidate) =>
        candidate.filename === context.filename &&
        candidate.observation.sourceSha256 === sourceSha256 &&
        /^[A-Za-z_$][\w$]*$/u.test(candidate.exportName),
    );
    return entry?.exportName ?? null;
  } catch {
    return null;
  }
};
