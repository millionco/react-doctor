import { hash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import type { NativeLintEvidenceRef } from "./native-lint-evidence.js";
import * as path from "node:path";
import { createSidecarProbeAnswerResolver } from "./resolve-sidecar-probe-answer.js";
import type { SidecarDependencyProbe } from "./sidecar-lint-cache.js";

interface RecordedNativeLintProbes {
  readonly existencePaths: ReadonlySet<string>;
  readonly realpathPaths: ReadonlySet<string>;
  readonly directoryPaths: ReadonlySet<string>;
  readonly contentPaths: ReadonlySet<string>;
}

interface NativeLintProbeObservation {
  readonly probe: SidecarDependencyProbe["kind"];
  readonly file: string;
  readonly answer: string;
}

export interface NativeLintEvidenceObservation {
  readonly sourceSha256: string;
  readonly selectedInputsSha256: string;
  readonly answers: ReadonlyArray<NativeLintProbeObservation>;
}

const SHA256 = /^[a-f0-9]{64}$/u;

// Called only after the underlying scoped provider verification accepts. The
// outer admission independently establishes selected Git config provenance.
export const observeNativeLintEvidence = (input: {
  emittedRoot: string;
  source: string;
  selectedInputsSha256: string;
  trace: RecordedNativeLintProbes;
  verifyCurrentProvider: () => boolean;
}): NativeLintEvidenceObservation | null => {
  if (!path.isAbsolute(input.emittedRoot) || !SHA256.test(input.selectedInputsSha256)) return null;
  const trace = input.trace;
  const groups = [
    ["content", trace.contentPaths],
    ["exists", trace.existencePaths],
    ["directory", trace.directoryPaths],
    ["realpath", trace.realpathPaths],
  ] as const;
  if (groups.some(([, files]) => files.size === 0)) return null;
  const resolver = createSidecarProbeAnswerResolver({
    rootDirectory: input.emittedRoot,
    contentHashByRelativePath: new Map(),
  });
  const answers = new Array<NativeLintProbeObservation>();
  for (const [probe, files] of groups) {
    for (const absolute of [...files].sort()) {
      if (!path.isAbsolute(absolute)) return null;
      const file = resolver.toRelativePath(absolute);
      const answer = resolver.answerFor(probe, file);
      if (answer.startsWith("unreadable:") || (probe === "content" && answer === "absent"))
        return null;
      answers.push({ probe, file, answer });
    }
  }
  const observation = {
    sourceSha256: hash("sha256", input.source),
    selectedInputsSha256: input.selectedInputsSha256,
    answers,
  };
  // Do not associate freshly answered paths with an already stale verdict.
  // Check the provider against the same inputs, then confirm its observations
  // did not change during the check under the scan's filesystem contract.
  return input.verifyCurrentProvider() && isCurrentNativeLintEvidence({ ...input, observation })
    ? observation
    : null;
};

export const isCurrentNativeLintEvidence = (input: {
  emittedRoot: string;
  source: string;
  selectedInputsSha256: string;
  observation: NativeLintEvidenceObservation;
}): boolean => {
  const { observation } = input;
  if (
    !path.isAbsolute(input.emittedRoot) ||
    observation.sourceSha256 !== hash("sha256", input.source) ||
    observation.selectedInputsSha256 !== input.selectedInputsSha256 ||
    observation.answers.length === 0
  ) {
    return false;
  }
  const resolver = createSidecarProbeAnswerResolver({
    rootDirectory: input.emittedRoot,
    contentHashByRelativePath: new Map(),
  });
  return observation.answers.every(
    ({ probe, file, answer }) => resolver.answerFor(probe, file) === answer,
  );
};

export const revalidateNativeLintEvidenceRef = (
  reference: NativeLintEvidenceRef | undefined,
): NativeLintEvidenceRef | undefined => {
  if (reference === undefined) return undefined;
  try {
    const bytes = readFileSync(reference.manifestPath, "utf8");
    if (hash("sha256", bytes) !== reference.sha256) return undefined;
    const entries: ReadonlyArray<{
      filename: string;
      observation: NativeLintEvidenceObservation;
      absentRuntimeConfigFiles: ReadonlyArray<string>;
    }> = JSON.parse(bytes);
    return entries.length > 0 &&
      entries.every(
        ({ filename, observation, absentRuntimeConfigFiles }) =>
          path.isAbsolute(filename) &&
          absentRuntimeConfigFiles.every(
            (pathName) =>
              path.isAbsolute(pathName) && !lstatSync(pathName, { throwIfNoEntry: false }),
          ) &&
          isCurrentNativeLintEvidence({
            emittedRoot: path.dirname(filename),
            source: readFileSync(filename, "utf8"),
            selectedInputsSha256: observation.selectedInputsSha256,
            observation,
          }),
      )
      ? reference
      : undefined;
  } catch {
    return undefined;
  }
};
