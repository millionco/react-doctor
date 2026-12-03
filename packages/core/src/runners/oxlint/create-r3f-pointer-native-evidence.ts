import { hash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  captureCrossFileProbes,
  readVerifiedR3fPointerCall,
} from "oxlint-plugin-react-doctor/core";
import { isPathInsideDirectory } from "../../utils/is-path-inside-directory.js";
import type { NativeLintEvidenceRef } from "./native-lint-evidence.js";
import { observeNativeLintEvidence } from "./observe-native-lint-evidence.js";
import {
  createSelectedViteSourceProjection,
  readSelectedViteInputs,
} from "./verify-selected-vite-source.js";

interface R3fPointerNativeEvidenceInput {
  readonly rootDirectory: string;
  readonly configDirectory: string;
  readonly files: ReadonlyArray<string>;
  readonly selectedRoot?: string;
  readonly isRuleEnabled: () => boolean;
}

export const createR3fPointerNativeEvidence = (
  input: R3fPointerNativeEvidenceInput,
): NativeLintEvidenceRef | undefined => {
  const root = path.resolve(input.rootDirectory);
  const selectedRoot = input.selectedRoot && path.resolve(input.selectedRoot);
  const selected = selectedRoot === root ? readSelectedViteInputs(root) : undefined;
  if (input.selectedRoot !== undefined && !selected) return undefined;
  const installedRoot = selected?.installedRoot ?? root;
  if (
    !fs.existsSync(path.join(installedRoot, "node_modules", ".package-lock.json")) ||
    !input.files.some((file) => file.endsWith(".tsx")) ||
    !input.isRuleEnabled()
  )
    return undefined;

  for (const file of input.files) {
    if (!file.endsWith(".tsx")) continue;
    const filename = path.resolve(root, file);
    if (!isPathInsideDirectory(filename, root)) continue;
    try {
      if (fs.realpathSync(filename) !== filename || !fs.lstatSync(filename).isFile()) continue;
      const source = fs.readFileSync(filename, "utf8");
      if (!source.includes("onPointerMove") || !source.includes("@react-three/fiber")) continue;
      const projected =
        selected &&
        createSelectedViteSourceProjection({
          snapshot: selected.snapshot,
          emittedRoot: root,
          relativeFilename: path.relative(root, filename).replaceAll("\\", "/"),
          configDirectory: input.configDirectory,
        });
      if (selected && !projected) continue;
      const sourceRoot = projected?.sourceRoot ?? root;
      const sourceFilename = projected?.sourceFilename ?? filename;
      const verify = () => readVerifiedR3fPointerCall(sourceRoot, sourceFilename, installedRoot);
      const { value: call, trace } = captureCrossFileProbes(verify);
      if (!call) continue;
      const observation = observeNativeLintEvidence({
        emittedRoot: path.dirname(filename),
        source,
        selectedInputsSha256: hash(
          "sha256",
          JSON.stringify([selected?.snapshot.identity, sourceRoot, sourceFilename]),
        ),
        trace,
        verifyCurrentProvider: () => {
          const current = verify();
          return current?.start === call.start && current.end === call.end;
        },
      });
      if (!observation) continue;
      const manifest = JSON.stringify([
        {
          kind: "r3f-pointer-bucket",
          filename,
          call,
          observation,
          absentRuntimeConfigFiles: [],
        },
      ]);
      const manifestPath = path.join(input.configDirectory, "native-r3f-pointer-evidence.json");
      fs.writeFileSync(manifestPath, manifest, { flag: "wx", mode: 0o600 });
      return { manifestPath, sha256: hash("sha256", manifest), targetFilename: filename };
    } catch {
      // Incomplete lint inputs keep the ordinary warning.
    }
  }
  return undefined;
};
