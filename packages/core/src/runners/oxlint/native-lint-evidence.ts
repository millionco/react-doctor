import path from "node:path";

const PRIVATE_LINT_EVIDENCE_VARIABLE = "REACT_DOCTOR_INTERNAL_OXLINT_EVIDENCE";

/** Reference to an immutable file emitted by the native lint orchestrator. */
export interface NativeLintEvidenceRef {
  readonly manifestPath: string;
  readonly sha256: string;
}

export const isNativeLintEvidenceRef = (value: unknown): value is NativeLintEvidenceRef =>
  typeof value === "object" &&
  value !== null &&
  "manifestPath" in value &&
  typeof value.manifestPath === "string" &&
  path.isAbsolute(value.manifestPath) &&
  "sha256" in value &&
  typeof value.sha256 === "string" &&
  /^[a-f0-9]{64}$/u.test(value.sha256);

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

export const getNativeLintEvidence = (
  environment: NodeJS.ProcessEnv,
): NativeLintEvidenceRef | undefined => {
  const serialized = environment[PRIVATE_LINT_EVIDENCE_VARIABLE];
  if (!serialized) return undefined;
  try {
    const value: unknown = JSON.parse(serialized);
    return isNativeLintEvidenceRef(value) ? value : undefined;
  } catch {
    return undefined;
  }
};
