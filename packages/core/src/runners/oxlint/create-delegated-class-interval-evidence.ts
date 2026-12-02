import { hash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  bindSelectedDelegatedClassIntervalProviders,
  captureCrossFileProbes,
  DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS,
  hasSupportedDelegatedIntervalManifest,
  readStockDelegatedClassIntervalProviders,
  recordContentProbe,
  recordDirectoryProbe,
  recordRealpathProbe,
} from "oxlint-plugin-react-doctor/core";
import {
  getAllowedDelegatedIntervalBrowserFiles,
  getDelegatedIntervalBrowserPaths,
  readDelegatedIntervalBrowserEntry,
  readDelegatedIntervalBrowserRoles,
} from "./read-delegated-interval-browser-entry.js";
import type { NativeLintEvidenceRef } from "./native-lint-evidence.js";
import {
  isCurrentNativeLintEvidence,
  observeNativeLintEvidence,
} from "./observe-native-lint-evidence.js";

export const mayContainDelegatedClassInterval = (source: string): boolean =>
  source.includes("react-dom/client") &&
  source.includes("setInterval") &&
  source.includes("clearInterval");

interface SelectedInputs {
  readonly originalRoot: string;
  readonly configs: ReadonlyMap<string, string | null>;
  readonly files: ReadonlyArray<string>;
  readonly index: { path: string; sha256: string } | null;
}
const selectedInputsByEmission = new Map<string, SelectedInputs>();

export const recordSelectedDelegatedIntervalInputs = (
  root: string,
  input: SelectedInputs,
): void => {
  selectedInputsByEmission.set(root, input);
};
export const forgetSelectedDelegatedIntervalInputs = (root: string): void => {
  selectedInputsByEmission.delete(root);
};

const getRuntimeConfigCandidates = (project: string): string[] => {
  const candidates = new Array<string>();
  for (let current = project; ; current = path.dirname(current)) {
    for (const config of DELEGATED_CLASS_INTERVAL_SNAPSHOT_INPUTS) {
      if (current === project && config === "package.json") continue;
      candidates.push(path.join(current, config));
    }
    if (path.dirname(current) === current) return candidates;
  }
};

// The first supported browser route is a complete small tree. An additional
// entry or a server/config file would require its own resolution proof.
const verifyWorkingBrowserFiles = (root: string, expected: ReadonlySet<string>): boolean => {
  const directories = new Set<string>();
  for (const file of expected) {
    for (
      let directory = path.posix.dirname(file);
      directory !== ".";
      directory = path.posix.dirname(directory)
    )
      directories.add(directory);
  }
  for (const directory of [".", ...directories]) {
    const absolute = path.resolve(root, directory);
    recordDirectoryProbe(absolute);
    recordRealpathProbe(absolute);
    if (fs.realpathSync(absolute) !== absolute) return false;
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      if (directory === "." && (entry.name === ".git" || entry.name === "node_modules")) continue;
      const relative = path.posix.join(directory, entry.name);
      if (
        entry.isDirectory()
          ? !directories.has(relative)
          : !entry.isFile() || !expected.has(relative)
      )
        return false;
    }
  }
  return true;
};

const readWorkingBrowserEntry = (
  root: string,
  sourceBasename: string,
): { readonly sha256: string; readonly exportName: string } | null => {
  const read = (name: string): string | null => {
    const filename = path.join(root, name);
    recordContentProbe(filename);
    recordRealpathProbe(filename);
    const info = fs.lstatSync(filename, { throwIfNoEntry: false });
    return info?.isFile() && info.size <= 1_000_000 && fs.realpathSync(filename) === filename
      ? fs.readFileSync(filename, "utf8")
      : null;
  };
  const html = read("index.html");
  const roles = readDelegatedIntervalBrowserRoles(html);
  if (!html || !roles) return null;
  const rolesData = new Map(
    getDelegatedIntervalBrowserPaths(roles).map((name) => [
      name,
      name === "index.html" ? html : read(name),
    ]),
  );
  const entry = readDelegatedIntervalBrowserEntry(sourceBasename, rolesData);
  if (
    !entry ||
    !verifyWorkingBrowserFiles(
      root,
      getAllowedDelegatedIntervalBrowserFiles(sourceBasename, entry.paths),
    )
  )
    return null;
  return { sha256: hash("sha256", JSON.stringify([...rolesData])), exportName: entry.exportName };
};

export const createDelegatedClassIntervalEvidence = (input: {
  readonly rootDirectory: string;
  readonly files: ReadonlyArray<string>;
  readonly configDirectory: string;
  readonly selectedRoot: string | undefined;
}): NativeLintEvidenceRef | undefined => {
  const root = path.resolve(input.rootDirectory);
  const selected =
    input.selectedRoot === undefined
      ? undefined
      : selectedInputsByEmission.get(path.resolve(input.selectedRoot));
  if (input.selectedRoot !== undefined && (!selected || path.resolve(input.selectedRoot) !== root))
    return undefined;
  const absentRuntimeConfigFiles = getRuntimeConfigCandidates(selected?.originalRoot ?? root);
  const entries = new Array<{
    filename: string;
    exportName: string;
    absentRuntimeConfigFiles: ReadonlyArray<string>;
    observation: NonNullable<ReturnType<typeof observeNativeLintEvidence>>;
  }>();
  for (const file of input.files) {
    const filename = path.resolve(root, file);
    if (path.dirname(filename) !== root || !filename.endsWith(".jsx")) continue;
    try {
      if (!fs.lstatSync(filename).isFile() || fs.realpathSync(filename) !== filename) continue;
      const source = fs.readFileSync(filename, "utf8");
      if (!mayContainDelegatedClassInterval(source)) continue;
      const config = path.join(root, "package.json");
      const manifest = fs.readFileSync(config, "utf8");
      if (!hasSupportedDelegatedIntervalManifest(manifest)) continue;
      const sourceBasename = path.basename(filename);
      const selectedEntry = selected
        ? readDelegatedIntervalBrowserEntry(sourceBasename, selected.configs)
        : null;
      if (selected && (!selectedEntry || selected.configs.get(sourceBasename) !== source)) continue;
      if (selected && selectedEntry) {
        const allowed = getAllowedDelegatedIntervalBrowserFiles(
          sourceBasename,
          selectedEntry.paths,
        );
        if (
          selected.files.length > allowed.size ||
          selected.files.some((file) => !allowed.has(file))
        )
          continue;
      }
      const workingEntry = selected ? null : readWorkingBrowserEntry(root, sourceBasename);
      const exportName = (selectedEntry ?? workingEntry)?.exportName;
      if (!exportName) continue;
      const selectedInputsSha256 = hash(
        "sha256",
        JSON.stringify(selected ? [...selected.configs].sort() : [manifest, workingEntry?.sha256]),
      );
      const verify = () => {
        if (
          absentRuntimeConfigFiles.some((configPath) =>
            fs.lstatSync(configPath, { throwIfNoEntry: false }),
          )
        )
          return false;
        if (selected?.index) {
          recordContentProbe(selected.index.path);
          recordRealpathProbe(selected.index.path);
          if (
            fs.realpathSync(selected.index.path) !== selected.index.path ||
            hash("sha256", fs.readFileSync(selected.index.path)) !== selected.index.sha256
          )
            return false;
        }
        if (selected)
          return bindSelectedDelegatedClassIntervalProviders({
            originalRoot: selected.originalRoot,
            emittedRoot: root,
            sourceBasename: path.basename(filename),
            selectedRootConfig: selected.configs,
            selectedUsesStockBrowserResolver: true,
            untrackedAndExternalRuntimeConfigExcluded: true,
          });
        if (readWorkingBrowserEntry(root, sourceBasename)?.sha256 !== workingEntry?.sha256)
          return false;
        recordContentProbe(config);
        recordRealpathProbe(config);
        return (
          fs.lstatSync(config).isFile() &&
          fs.realpathSync(config) === config &&
          fs.readFileSync(config, "utf8") === manifest &&
          readStockDelegatedClassIntervalProviders(root, root) !== null
        );
      };
      const probe = captureCrossFileProbes(verify);
      if (!probe.value) continue;
      const observation = observeNativeLintEvidence({
        emittedRoot: root,
        source,
        selectedInputsSha256,
        trace: probe.trace,
        verifyCurrentProvider: verify,
      });
      if (
        observation &&
        isCurrentNativeLintEvidence({
          emittedRoot: root,
          source,
          selectedInputsSha256,
          observation,
        })
      )
        entries.push({ filename, exportName, observation, absentRuntimeConfigFiles });
    } catch {
      // Optional evidence may be incomplete. Ordinary diagnostics still run.
    }
  }
  if (!entries.length) return undefined;
  const bytes = JSON.stringify(entries);
  const manifestPath = path.join(input.configDirectory, "native-delegated-interval-evidence.json");
  try {
    fs.writeFileSync(manifestPath, bytes, { flag: "wx", mode: 0o600 });
    return { manifestPath, sha256: hash("sha256", bytes) };
  } catch {
    return undefined;
  }
};
