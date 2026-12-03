import path from "node:path";

const PRIVATE_LINT_EVIDENCE_VARIABLE = "REACT_DOCTOR_INTERNAL_OXLINT_EVIDENCE";

/** Reference to an immutable file emitted by the native lint orchestrator. */
export interface NativeLintEvidenceRef {
  readonly manifestPath: string;
  readonly sha256: string;
  readonly targetFilename?: string;
}

export const isNativeLintEvidenceRef = (value: unknown): value is NativeLintEvidenceRef =>
  typeof value === "object" &&
  value !== null &&
  "manifestPath" in value &&
  typeof value.manifestPath === "string" &&
  path.isAbsolute(value.manifestPath) &&
  "sha256" in value &&
  typeof value.sha256 === "string" &&
  /^[a-f0-9]{64}$/u.test(value.sha256) &&
  (!("targetFilename" in value) ||
    (typeof value.targetFilename === "string" && path.isAbsolute(value.targetFilename)));

export const setNativeLintEvidence = (
  environment: NodeJS.ProcessEnv,
  reference: NativeLintEvidenceRef | undefined,
): void => {
  // Windows child environment variable names are case-insensitive.
  for (const name of Object.keys(environment)) {
    if (name.toUpperCase() === PRIVATE_LINT_EVIDENCE_VARIABLE) delete environment[name];
  }
  if (reference !== undefined && isNativeLintEvidenceRef(reference)) {
    environment[PRIVATE_LINT_EVIDENCE_VARIABLE] = JSON.stringify(reference);
  }
};
