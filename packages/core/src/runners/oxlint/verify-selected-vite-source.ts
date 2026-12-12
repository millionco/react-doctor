import fs from "node:fs";
import path from "node:path";
import { hasVerifiedSelectedR3fPointerProject } from "oxlint-plugin-react-doctor/core";
import type { SelectedSourceSnapshot } from "../../services/git.js";
import { isPathInsideDirectory } from "../../utils/is-path-inside-directory.js";

interface VerifySelectedViteSourceInput {
  readonly snapshot: SelectedSourceSnapshot;
  readonly installedRoot: string;
  readonly emittedRoot: string;
  readonly relativeFilename: string;
  readonly configDirectory: string;
}

interface SelectedViteProjection {
  readonly sourceRoot: string;
  readonly sourceFilename: string;
}

interface SelectedViteInputs {
  readonly snapshot: SelectedSourceSnapshot;
  readonly installedRoot: string;
}

const selectedViteInputsByRoot = new Map<string, SelectedViteInputs>();

export const recordSelectedViteInputs = (root: string, inputs: SelectedViteInputs): void => {
  selectedViteInputsByRoot.set(root, inputs);
};

export const readSelectedViteInputs = (root: string): SelectedViteInputs | undefined =>
  selectedViteInputsByRoot.get(root);

export const forgetSelectedViteInputs = (root: string): void => {
  selectedViteInputsByRoot.delete(root);
};

export const createSelectedViteSourceProjection = ({
  snapshot,
  emittedRoot,
  relativeFilename,
  configDirectory,
}: Omit<VerifySelectedViteSourceInput, "installedRoot">): SelectedViteProjection | null => {
  try {
    const selectedSource = snapshot.files.get(relativeFilename);
    if (selectedSource === undefined || !snapshot.files.has("package-lock.json")) return null;
    const emittedFilename = path.resolve(emittedRoot, relativeFilename);
    if (
      !isPathInsideDirectory(emittedFilename, emittedRoot) ||
      fs.realpathSync(emittedFilename) !== emittedFilename ||
      !fs.lstatSync(emittedFilename).isFile() ||
      !fs.readFileSync(emittedFilename).equals(Buffer.from(selectedSource))
    )
      return null;
    const sourceRoot = fs.mkdtempSync(
      path.join(fs.realpathSync(configDirectory), "selected-vite-"),
    );
    for (const [relativePath, content] of snapshot.files) {
      const target = path.resolve(sourceRoot, relativePath);
      if (!isPathInsideDirectory(target, sourceRoot)) return null;
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content, { flag: "wx" });
    }
    return { sourceRoot, sourceFilename: path.resolve(sourceRoot, relativeFilename) };
  } catch {
    return null;
  }
};

export const verifySelectedViteSource = (input: VerifySelectedViteSourceInput): boolean => {
  const projection = createSelectedViteSourceProjection(input);
  return Boolean(
    projection &&
    hasVerifiedSelectedR3fPointerProject(
      projection.sourceRoot,
      projection.sourceFilename,
      input.installedRoot,
    ),
  );
};
