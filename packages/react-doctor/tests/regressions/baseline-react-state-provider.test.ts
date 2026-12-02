import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Effect from "effect/Effect";
import { clearConfigCache, Git } from "@react-doctor/core";
import {
  captureReactStateProviderSnapshot,
  getUnverifiedReactCompilerSnapshotFilename,
  hasAlternateInstalledReactProvider,
  REACT_IMPORT_SNAPSHOT_COMPILER_NAMES,
  UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME,
} from "oxlint-plugin-react-doctor/core";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { hasConfiguredReactImportOverride } from "../../../oxlint-plugin-react-doctor/src/plugin/utils/has-configured-react-import-override.js";
import { materializeBaselineFiles } from "../../src/cli/utils/materialize-baseline-files.js";
import { inspect } from "../../src/inspect.js";
import { commitAll, initGitRepo, setupReactProject, writeFile } from "./_helpers.js";

const SOURCE = "src/Panel.tsx";
const PANEL = [
  'import { useEffect, useState } from "react";',
  "export function Panel({ reset }: { reset: number }) {",
  "  const [source, setSource] = useState(0);",
  '  const [view, setView] = useState("");',
  "  useEffect(() => { setSource(previous => previous); }, [reset]);",
  '  useEffect(() => { setView("Value: " + source); }, [source]);',
  "  return <button onClick={() => setSource(5)}>{view}</button>;",
  "}",
].join("\n");
const ALIAS = 'export default { resolve: { alias: { react: "./other-react.mjs" } } };\n';
const OPTIONS = {
  lint: true,
  deadCode: false,
  supplyChain: false,
  noScore: true,
  silent: true,
  includePaths: [SOURCE],
  configOverride: { rules: { "react-doctor/no-effect-chain": "warn" as const } },
};

describe.each(["physical", "linked"])(
  "Git baseline React state provider for a %s root",
  (rootPath) => {
    let temporaryDirectory: string;
    let directory: string;

    beforeEach(() => {
      clearConfigCache();
      temporaryDirectory = fs.mkdtempSync(
        path.join(os.tmpdir(), "react-doctor-baseline-provider-"),
      );
      const physicalDirectory = path.join(temporaryDirectory, "project");
      fs.mkdirSync(physicalDirectory);
      directory =
        rootPath === "linked" ? path.join(temporaryDirectory, "linked-project") : physicalDirectory;
      if (directory !== physicalDirectory) fs.symlinkSync(physicalDirectory, directory, "junction");
    });

    afterEach(() => {
      fs.rmSync(temporaryDirectory, { recursive: true, force: true });
    });

    it.each([
      { kind: "tracked", subpackage: false, expected: 1 },
      { kind: "tracked", subpackage: true, expected: 1 },
      { kind: "dirty", subpackage: false, expected: 0 },
      { kind: "ignored", subpackage: false, expected: 0 },
    ])(
      "compares a $kind head resolver in a subpackage=$subpackage",
      async ({ kind, subpackage, expected }) => {
        const project = setupReactProject(directory, subpackage ? "repo/packages/app" : "repo", {
          files: { [SOURCE]: PANEL },
        });
        const repository = path.join(directory, "repo");
        const config = path.join(repository, "vite.config.mts");
        if (kind === "ignored") writeFile(path.join(repository, ".gitignore"), "vite.config.mts\n");
        initGitRepo(repository);
        const baseRef = commitAll(repository, "base");
        writeFile(config, ALIAS);
        writeFile(path.join(project, SOURCE), PANEL + "\n// Changed at head.\n");
        commitAll(repository, "head");
        if (kind === "dirty") fs.appendFileSync(config, "// Edited after committing.\n");

        // The API's explicit selection includes the tracked head config when
        // it is part of the scanned project, just as changed-mode CLI selection does.
        const includePaths = [SOURCE];
        if (!subpackage && kind !== "ignored") includePaths.push("vite.config.mts");
        const options = { ...OPTIONS, includePaths };
        const head = await inspect(project, options);
        const headWarnings = head.diagnostics.filter(({ rule }) => rule === "no-effect-chain");
        expect(headWarnings).toHaveLength(1);
        const compared = await inspect(project, { ...options, baseline: { ref: baseRef } });
        expect(compared.baselineDelta).toBeDefined();
        const newWarnings = compared.diagnostics.filter(({ rule }) => rule === "no-effect-chain");
        let materializationDetails: string | undefined;
        if (expected === 1 && newWarnings.length === 0) {
          const baselineDirectory = path.join(temporaryDirectory, "baseline-diagnostics");
          fs.mkdirSync(baselineDirectory);
          const baseline = await materializeBaselineFiles({
            directory: project,
            ref: baseRef,
            files: includePaths,
            tempDirectory: baselineDirectory,
          });
          const scope = baseline?.reactStateProviderScope;
          const sourceDirectories = [baselineDirectory, path.join(baselineDirectory, "src")];
          const snapshotResult = await Effect.runPromise(
            Effect.gen(function* () {
              const git = yield* Git;
              return yield* git.snapshotConfigContents({
                directory: project,
                ref: baseRef,
                paths: new Set(["tsconfig.json", "package.json", "vite.config.mts"]),
                checkedAncestorConfigNames: ["tsconfig.json", "package.json", "vite.config.mts"],
              });
            }).pipe(Effect.provide(Git.layerNode)),
          );
          const baselineSource = path.resolve(baselineDirectory, SOURCE);
          materializationDetails = JSON.stringify({
            selectedNames: [...(snapshotResult?.configs ?? [])].map(([name]) => name),
            matchedHeadConfigs: [...(snapshotResult?.headOnlyRuntimeConfigs ?? [])].map(([name]) =>
              path.basename(name),
            ),
            relativeBaselineScope: scope?.rootDirectory === baselineDirectory,
            configuredBaselineOverride: hasConfiguredReactImportOverride(
              baselineSource,
              "react",
              scope?.rootDirectory,
              scope?.omittedRuntimeConfigs,
            ),
            alternateBaselineProvider: hasAlternateInstalledReactProvider(
              baselineSource,
              "react",
              scope?.rootDirectory,
            ),
            rootFiles: fs.readdirSync(baselineDirectory),
            srcFiles: fs.readdirSync(path.join(baselineDirectory, "src")),
            compilerMarkers: sourceDirectories.map((sourceDirectory) =>
              REACT_IMPORT_SNAPSHOT_COMPILER_NAMES.filter((name) =>
                fs.existsSync(
                  path.join(sourceDirectory, getUnverifiedReactCompilerSnapshotFilename(name)),
                ),
              ),
            ),
            didMaterialize: Boolean(baseline),
            isComplete: baseline?.isComplete,
            candidateFiles: baseline?.reactProviderCandidateFiles,
            omittedConfigs: baseline?.omittedHeadRuntimeConfigs?.size,
            unverifiedMarkers: sourceDirectories.map((sourceDirectory) =>
              fs.existsSync(path.join(sourceDirectory, UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME)),
            ),
            stockProviders: captureReactStateProviderSnapshot(
              baselineDirectory,
              [SOURCE],
              scope,
            ).map(({ stock }) => stock),
            nativeDriveLetterMatches:
              fs.realpathSync.native(baselineDirectory).slice(0, 2) ===
              baselineDirectory.slice(0, 2),
          });
        }
        expect(newWarnings, materializationDetails).toEqual(expected === 1 ? headWarnings : []);
      },
    );
  },
);
