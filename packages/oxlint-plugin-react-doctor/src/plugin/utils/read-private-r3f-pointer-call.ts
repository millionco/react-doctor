import { hash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { VerifiedR3fPointerCall } from "./read-verified-vite-geometry-project.js";
import type { RuleContext } from "./rule-context.js";

export const readPrivateR3fPointerCall = (context: RuleContext): VerifiedR3fPointerCall | null => {
  const reference = process.env.REACT_DOCTOR_INTERNAL_OXLINT_EVIDENCE;
  const filename = context.filename;
  if (!reference || !filename?.endsWith(".tsx")) return null;
  try {
    const { manifestPath, sha256 } = JSON.parse(reference);
    if (
      typeof manifestPath !== "string" ||
      !path.isAbsolute(manifestPath) ||
      typeof sha256 !== "string"
    )
      return null;
    const bytes = fs.readFileSync(manifestPath);
    if (hash("sha256", bytes) !== sha256) return null;
    const source = context.sourceCode?.getText?.();
    if (source === undefined) return null;
    const sourceSha256 = hash("sha256", source);
    const entries: ReadonlyArray<{
      kind?: string;
      filename: string;
      call?: VerifiedR3fPointerCall;
      observation: { sourceSha256: string };
    }> = JSON.parse(bytes.toString("utf8"));
    const entry = entries.find(
      (candidate) =>
        candidate.kind === "r3f-pointer-bucket" &&
        candidate.filename === filename &&
        candidate.observation.sourceSha256 === sourceSha256,
    );
    const call = entry?.call;
    return call &&
      Number.isSafeInteger(call.start) &&
      Number.isSafeInteger(call.end) &&
      call.start >= 0 &&
      call.end > call.start &&
      call.end <= source.length
      ? call
      : null;
  } catch {
    return null;
  }
};
