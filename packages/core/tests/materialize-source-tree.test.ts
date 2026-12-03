import { execFileSync } from "node:child_process";
import {
  captureReactStateProviderSnapshot,
  UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME,
} from "oxlint-plugin-react-doctor/core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Effect from "effect/Effect";
import { Git, materializeSourceTree } from "@react-doctor/core";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

const guardedCopySource = `
import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";

function Panel() {
  const [state, setState] = useState(() => ({ entries: { selected: false } }));
  const select = () => setState((previous) => {
    let next = previous;
    if (next === previous) next = { ...previous, entries: { ...previous.entries } };
    next.entries.selected = true;
    return next;
  });
  return createElement("button", { onClick: select }, state.entries.selected ? "On" : "Off");
}

export function mount(container: Element) {
  const root = createRoot(container);
  root.render(createElement(Panel, {}));
  return () => root.unmount();
}
`;

const makeProviderDirectory = (directory: string, name: "react" | "react-dom"): string => {
  const provider = path.join(directory, "node_modules", name);
  fs.mkdirSync(provider, { recursive: true });
  return provider;
};

const materializeGuardedCopy = (directory: string, tempDirectory: string) =>
  Effect.runPromise(
    materializeSourceTree({
      directory,
      files: ["Panel.tsx"],
      tempDirectory,
      readContent: () => Effect.succeed(guardedCopySource),
      readSnapshotConfig: () => Effect.succeed({ configs: new Map() }),
    }),
  );

describe("materializeSourceTree", () => {
  let directory: string;
  let tempDirectory: string;

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-source-root-"));
    tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-source-snapshot-"));
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  });

  it("reports absent and unsafe files instead of silently losing them", async () => {
    const tree = await Effect.runPromise(
      materializeSourceTree({
        directory,
        files: ["src/present.ts", "src/absent.ts", "../escape.ts"],
        tempDirectory,
        readContent: (filePath) =>
          Effect.succeed(filePath === "src/absent.ts" ? null : "export const value = 1;\n"),
      }),
    );

    expect(tree.materializedFiles).toEqual(["src/present.ts"]);
    expect(tree.unmaterializedFiles).toEqual(["src/absent.ts", "../escape.ts"]);
    expect(fs.existsSync(path.join(tempDirectory, "src/present.ts"))).toBe(true);
    expect(fs.existsSync(path.resolve(tempDirectory, "..", "escape.ts"))).toBe(false);
  });

  it.each([true, false])(
    "keeps the complete selected role renderer separate from lint inputs (regular setup: %s)",
    async (hasRegularSetup) => {
      const source = "export const Nav = () => <nav role={undefined} />;\n";
      const setup = "export const selected = true;\n";
      const blobs = new Map<string, string | null>([
        [
          "package.json",
          '{"type":"commonjs","scripts":{"build":"tsc","start":"node src/main.js"}}',
        ],
        ["tsconfig.json", '{"compilerOptions":{"jsx":"react-jsx"}}'],
        ["package-lock.json", '{"lockfileVersion":3}'],
        ["src/main.tsx", 'import "./setup.js";\n'],
        ["src/Nav.tsx", source],
        ["src/setup.ts", hasRegularSetup ? setup : null],
      ]);
      const tree = await Effect.runPromise(
        materializeSourceTree({
          directory,
          files: ["src/Nav.tsx"],
          tempDirectory,
          snapshotConfigPaths: [...blobs.keys()],
          readContent: () => Effect.succeed(source),
          readSnapshotConfig: (paths) =>
            Effect.succeed({
              configs: new Map([...blobs].filter(([filename]) => paths.has(filename))),
            }),
        }),
      );
      const selection = tree.reactStateProviderScope?.selectedIntrinsicRoleBuild;
      try {
        expect(tree.materializedFiles).toEqual(["src/Nav.tsx"]);
        expect(fs.existsSync(path.join(tempDirectory, "src/setup.ts"))).toBe(false);
        if (hasRegularSetup) {
          expect(selection?.installedRoot).toBe(directory);
          expect(fs.readFileSync(path.join(selection!.sourceRoot, "src/setup.ts"), "utf8")).toBe(
            setup,
          );
        } else {
          expect(selection).toBeUndefined();
        }
      } finally {
        tree.cleanup();
      }
      if (selection) expect(fs.existsSync(selection.sourceRoot)).toBe(false);
    },
  );

  it("copies project-config files for each requested subdirectory", async () => {
    // The source and the snapshot need different parents. As siblings, a `..`
    // subdirectory resolves to the same path from both, so the escape assertion
    // would hold whether or not the containment guard exists.
    const sourceParent = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-source-parent-"));
    const snapshotParent = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-snapshot-parent-"));
    const sourceDirectory = path.join(sourceParent, "repo");
    const snapshotDirectory = path.join(snapshotParent, "snapshot");
    fs.mkdirSync(path.join(sourceDirectory, "packages/app/src"), { recursive: true });
    fs.mkdirSync(snapshotDirectory, { recursive: true });
    fs.writeFileSync(path.join(sourceDirectory, "package.json"), '{"name":"root"}\n');
    fs.writeFileSync(
      path.join(sourceDirectory, "packages/app/package.json"),
      '{"name":"app","dependencies":{"react":"19"}}\n',
    );
    const intermediateConfig = "packages/vite.config.mts";
    const config = 'export default { resolve: { alias: { react: "./shim" } } };\n';
    fs.writeFileSync(path.join(sourceDirectory, intermediateConfig), config);
    fs.mkdirSync(path.join(sourceDirectory, ".oxlintrc.json"));
    // The escape source exists and is readable, so only the containment guard
    // can keep it out of the snapshot.
    fs.mkdirSync(path.join(sourceParent, "escape"), { recursive: true });
    fs.writeFileSync(path.join(sourceParent, "escape/package.json"), '{"name":"escaped"}\n');

    try {
      await Effect.runPromise(
        materializeSourceTree({
          directory: sourceDirectory,
          files: ["packages/app/src/app.tsx"],
          tempDirectory: snapshotDirectory,
          readContent: () => Effect.succeed("export const App = () => null;\n"),
          configSubdirectories: ["packages/app", "../escape"],
        }),
      );

      expect(fs.readFileSync(path.join(snapshotDirectory, "package.json"), "utf8")).toContain(
        "root",
      );
      expect(
        fs.readFileSync(path.join(snapshotDirectory, "packages/app/package.json"), "utf8"),
      ).toContain('"react"');
      expect(fs.readFileSync(path.join(snapshotDirectory, intermediateConfig), "utf8")).toBe(
        config,
      );
      expect(fs.existsSync(path.join(snapshotDirectory, ".oxlintrc.json"))).toBe(false);
      expect(fs.existsSync(path.join(snapshotParent, "escape/package.json"))).toBe(false);
    } finally {
      fs.rmSync(sourceParent, { recursive: true, force: true });
      fs.rmSync(snapshotParent, { recursive: true, force: true });
    }
  });

  it.each(
    [
      {
        selected: true,
        outerConfiguration: false,
        repositoryRoot: false,
        expectsUnverified: false,
      },
      { selected: true, outerConfiguration: true, repositoryRoot: false, expectsUnverified: true },
      { selected: true, outerConfiguration: true, repositoryRoot: true, expectsUnverified: false },
      {
        selected: false,
        outerConfiguration: false,
        repositoryRoot: false,
        expectsUnverified: true,
      },
    ].flatMap((fixture) =>
      [
        'import { useState } from "react";',
        'import { useMemo, useRef, useCallback } from "react";',
      ].map((source) => ({ ...fixture, source })),
    ),
  )(
    "keeps selected React provider certainty for $source (selected: $selected, inherited: $outerConfiguration, boundary: $repositoryRoot)",
    async ({ selected, outerConfiguration, repositoryRoot, expectsUnverified, source }) => {
      const project = path.join(directory, "packages", "app");
      fs.mkdirSync(path.join(project, "src"), { recursive: true });
      fs.mkdirSync(path.join(directory, ".git"));
      if (repositoryRoot) fs.mkdirSync(path.join(project, ".git"));
      const manifest = '{"name":"app","dependencies":{"react":"19"}}\n';
      fs.writeFileSync(path.join(project, "package.json"), manifest);
      if (outerConfiguration) {
        fs.writeFileSync(
          path.join(directory, "vite.config.mjs"),
          'export default { resolve: { alias: { react: "./other.cjs" } } };\n',
        );
      }
      await Effect.runPromise(
        materializeSourceTree({
          directory: project,
          files: ["src/app.tsx"],
          tempDirectory,
          readContent: () => Effect.succeed(source + "\n"),
          readSnapshotConfig: (paths) => {
            expect(paths.has("package.json")).toBe(true);
            expect(paths.has("src/tsconfig.json")).toBe(true);
            return Effect.succeed(
              selected ? { configs: new Map([["package.json", manifest]]) } : null,
            );
          },
        }),
      );
      expect(
        fs.existsSync(path.join(tempDirectory, UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME)),
      ).toBe(expectsUnverified);
      expect(fs.existsSync(path.join(tempDirectory, "vite.config.mjs"))).toBe(false);
    },
  );

  it.each(["missing", "inherited", "head-only"] as const)(
    "qualifies a private fluent class with a %s ancestor test provider config",
    async (configRole) => {
      const project = path.join(directory, "packages", "app");
      const manifest = '{"name":"app","dependencies":{"react":"19"}}';
      const config = path.join(directory, "vitest.workspace.json");
      const configContents = '["./test-project.mts"]';
      const fluentClassSource = `
import { useEffect } from "react";
class Registry {
  listeners = new Map();
  on(name, listener) { this.listeners.set(name, listener); return this; }
  destroy() { this.listeners.clear(); }
}
export function useRegistry() {
  useEffect(() => {
    const listeners = new Registry().on("show", () => {}).on("hide", () => {});
    return () => listeners.destroy();
  }, []);
}
`;
      fs.mkdirSync(path.join(project, "src"), { recursive: true });
      fs.mkdirSync(path.join(directory, ".git"));
      fs.writeFileSync(path.join(project, "package.json"), manifest);
      if (configRole !== "missing") fs.writeFileSync(config, configContents);
      const files = ["src/Registry.ts", "src/Other.ts"];
      const tree = await Effect.runPromise(
        materializeSourceTree({
          directory: project,
          files,
          tempDirectory,
          readContent: (file) =>
            Effect.succeed(
              file === files[0] ? fluentClassSource : 'import { useState } from "react";',
            ),
          readSnapshotConfig: () =>
            Effect.succeed({
              configs: new Map([["package.json", manifest]]),
              headOnlyRuntimeConfigs:
                configRole === "head-only" ? new Map([[config, configContents]]) : undefined,
            }),
        }),
      );
      const decisions = captureReactStateProviderSnapshot(
        tempDirectory,
        files,
        tree.reactStateProviderScope,
      );
      expect(decisions.find((decision) => decision.filename.endsWith("Registry.ts"))).toMatchObject(
        {
          fluentClassStock: configRole !== "inherited",
        },
      );
      expect(decisions.find((decision) => decision.filename.endsWith("Other.ts"))).toMatchObject({
        stock: true,
      });
      expect(
        fs.existsSync(path.join(tempDirectory, UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME)),
      ).toBe(false);
    },
  );

  it("preserves the nearest installed React providers for materialized source", async () => {
    const project = path.join(directory, "packages", "app");
    const hoistedReact = path.join(directory, "node_modules", "react");
    const nestedDom = path.join(project, "src", "node_modules", "react-dom");
    fs.mkdirSync(hoistedReact, { recursive: true });
    fs.mkdirSync(nestedDom, { recursive: true });
    fs.writeFileSync(path.join(hoistedReact, "index.js"), "react provider");
    fs.writeFileSync(path.join(nestedDom, "client.js"), "renderer provider");
    const nextConfig = path.join("src", "next.config.mjs");
    const nextConfigSource = "export default {};\n";
    fs.writeFileSync(path.join(project, nextConfig), nextConfigSource);

    const snapshot = await Effect.runPromise(
      materializeSourceTree({
        directory: project,
        files: ["src/app.tsx"],
        tempDirectory,
        readContent: () => Effect.succeed("export const App = () => null;\n"),
      }),
    );

    expect(fs.readFileSync(path.join(tempDirectory, "src", "app.tsx"), "utf8")).toBe(
      "export const App = () => null;\n",
    );
    expect(
      fs.readFileSync(path.join(tempDirectory, "node_modules", "react", "index.js"), "utf8"),
    ).toBe("react provider");
    expect(
      fs.readFileSync(
        path.join(tempDirectory, "src", "node_modules", "react-dom", "client.js"),
        "utf8",
      ),
    ).toBe("renderer provider");
    expect(fs.readFileSync(path.join(tempDirectory, nextConfig), "utf8")).toBe(nextConfigSource);
    snapshot.cleanup();
    expect(fs.existsSync(path.join(hoistedReact, "index.js"))).toBe(true);
    expect(fs.existsSync(path.join(nestedDom, "client.js"))).toBe(true);
  });

  it("takes changed provider configs from the selected Git view", async () => {
    const sourceDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-provider-source-"));
    const snapshotDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-provider-snapshot-"));
    try {
      fs.mkdirSync(path.join(sourceDirectory, "src"));
      fs.writeFileSync(path.join(sourceDirectory, "src/tsconfig.json"), "{}");
      fs.writeFileSync(path.join(sourceDirectory, "src/.swcrc"), "{}");
      const configuredProvider = '{"compilerOptions":{"jsxImportSource":"preact"}}';
      const snapshot = await Effect.runPromise(
        materializeSourceTree({
          directory: sourceDirectory,
          tempDirectory: snapshotDirectory,
          files: ["src/App.tsx"],
          snapshotConfigPaths: ["src/tsconfig.json", "src/.parcelrc"],
          readContent: (path) =>
            Effect.succeed(
              path === "src/tsconfig.json"
                ? configuredProvider
                : path === "src/.parcelrc"
                  ? "{}"
                  : "export const App = () => <div />;",
            ),
        }),
      );
      expect(fs.readFileSync(path.join(snapshotDirectory, "src/tsconfig.json"), "utf8")).toBe(
        configuredProvider,
      );
      expect(fs.existsSync(path.join(snapshotDirectory, "src/.parcelrc"))).toBe(true);
      expect(fs.existsSync(path.join(snapshotDirectory, "src/.swcrc"))).toBe(false);
      expect(snapshot.materializedFiles).toEqual(["src/App.tsx"]);
    } finally {
      fs.rmSync(sourceDirectory, { recursive: true, force: true });
      fs.rmSync(snapshotDirectory, { recursive: true, force: true });
    }
  });

  it("projects compiler configuration from the selected Git revision and index", async () => {
    const runGit = (...args: string[]): string =>
      execFileSync("git", ["-C", directory, ...args], { encoding: "utf8" });
    const sourcePath = "packages/[app]/src/app.tsx";
    const configPath = "packages/[app]/tsconfig.app.json";
    const configFilename = path.join(directory, configPath);
    const selectedConfig = '{"extends":"./missing-compiler-options.json"}\n';
    runGit("init", "-q");
    fs.mkdirSync(path.dirname(path.join(directory, sourcePath)), { recursive: true });
    fs.writeFileSync(
      path.join(directory, sourcePath),
      "export const App = () => <p>{rows.map(row => row)}</p>;\n",
    );
    fs.writeFileSync(configFilename, selectedConfig);
    runGit("add", ".");
    runGit(
      "-c",
      "user.name=Fixture Author",
      "-c",
      "user.email=fixture@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.hooksPath=/dev/null",
      "commit",
      "-qm",
      "base",
    );
    const ref = runGit("rev-parse", "HEAD").trim();

    const snapshot = (name: string, selectedRef?: string) =>
      Effect.runPromise(
        Effect.gen(function* () {
          const git = yield* Git;
          return yield* materializeSourceTree({
            directory,
            files: [sourcePath],
            tempDirectory: path.join(tempDirectory, name),
            readContent: (filename) =>
              selectedRef
                ? git.showRefContent({ directory, ref: selectedRef, relativePath: filename })
                : git.showStagedContent(directory, filename),
            readSnapshotConfig: (paths) =>
              git.snapshotConfigContents({ directory, paths, ref: selectedRef }),
          });
        }).pipe(Effect.provide(Git.layerNode)),
      );

    fs.writeFileSync(configFilename, "{}\n");
    const changedWorkingTree = await snapshot("unchanged-index");
    expect(fs.readFileSync(path.join(changedWorkingTree.tempDirectory, configPath), "utf8")).toBe(
      selectedConfig,
    );

    runGit("rm", "--cached", "--", configPath);
    const stagedDeletion = await snapshot("deleted-in-index");
    expect(fs.existsSync(path.join(stagedDeletion.tempDirectory, configPath))).toBe(false);

    const baseline = await snapshot("baseline", ref);
    expect(fs.readFileSync(path.join(baseline.tempDirectory, configPath), "utf8")).toBe(
      selectedConfig,
    );

    fs.writeFileSync(configFilename, selectedConfig);
    runGit("add", "--", configPath);
    fs.rmSync(configFilename);
    const restoredIndex = await snapshot("restored-in-index");
    expect(fs.readFileSync(path.join(restoredIndex.tempDirectory, configPath), "utf8")).toBe(
      selectedConfig,
    );
  });

  it.each([
    ["an unreadable entry", new Map([["tsconfig.json", null]])],
    ["an unreadable inventory", null],
  ])("preserves legacy config while vetoing new JSX proof for %s", async (_, selected) => {
    const temporary = path.join(tempDirectory, "unknown");
    fs.writeFileSync(path.join(directory, "tsconfig.json"), "{}\n");
    await Effect.runPromise(
      materializeSourceTree({
        directory,
        files: ["app.tsx"],
        tempDirectory: temporary,
        readContent: () =>
          Effect.succeed("export const App = () => <p>{rows.map(row => row)}</p>;"),
        readSnapshotConfig: () => Effect.succeed(selected === null ? null : { configs: selected }),
      }),
    );
    expect(fs.readFileSync(path.join(temporary, "tsconfig.json"), "utf8")).toBe("{}\n");
    expect(fs.existsSync(path.join(temporary, ".react-doctor-unverified-jsx-config"))).toBe(true);
  });

  it("retains the compiler veto from an ancestor outside the selected checkout", async () => {
    const checkout = path.join(directory, "checkout");
    fs.mkdirSync(checkout);
    fs.writeFileSync(
      path.join(directory, "tsconfig.json"),
      '{"compilerOptions":{"jsxImportSource":"preact"}}',
    );
    await Effect.runPromise(
      materializeSourceTree({
        directory: checkout,
        files: ["src/App.tsx"],
        tempDirectory,
        readContent: () =>
          Effect.succeed("export const App = () => <main>{items.map(render)}</main>;"),
        readSnapshotConfig: () => Effect.succeed({ configs: new Map() }),
      }),
    );
    expect(fs.existsSync(path.join(tempDirectory, ".react-doctor-unverified-jsx-config"))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(tempDirectory, "tsconfig.json"))).toBe(false);
  });

  it("uses selected JSX manifest config without replacing the project manifest", async () => {
    const workingManifest = '{"name":"working-project","dependencies":{"react":"19"}}\n';
    fs.writeFileSync(path.join(directory, "package.json"), workingManifest);
    await Effect.runPromise(
      materializeSourceTree({
        directory,
        files: ["nested/app.tsx"],
        tempDirectory,
        readContent: () =>
          Effect.succeed("export const App = () => <p>{rows.map(row => row)}</p>;"),
        readSnapshotConfig: () =>
          Effect.succeed({
            configs: new Map([["nested/package.json", '{"babel":{"presets":["alternate-jsx"]}}']]),
          }),
      }),
    );
    expect(fs.readFileSync(path.join(tempDirectory, "package.json"), "utf8")).toBe(workingManifest);
    expect(fs.existsSync(path.join(tempDirectory, "nested/package.json"))).toBe(false);
    expect(fs.existsSync(path.join(tempDirectory, ".react-doctor-unverified-jsx-config"))).toBe(
      true,
    );
  });

  it("withholds the renderer when only the guarded copy snapshot has ancestor providers", async () => {
    const snapshotDirectory = path.join(tempDirectory, "snapshot");
    makeProviderDirectory(tempDirectory, "react");
    const ambientRenderer = makeProviderDirectory(tempDirectory, "react-dom");
    fs.mkdirSync(path.join(directory, ".git"));

    await materializeGuardedCopy(directory, snapshotDirectory);

    const renderer = path.join(snapshotDirectory, "node_modules", "react-dom");
    expect(fs.lstatSync(renderer, { throwIfNoEntry: false })?.isDirectory()).toBe(true);
    expect(fs.readdirSync(renderer)).toEqual([]);
    expect(fs.realpathSync(renderer)).not.toBe(fs.realpathSync(ambientRenderer));
  });

  it.each([false, true])(
    "projects the guarded copy renderer through a source symlink only when the physical React matches: %s",
    async (sameReact) => {
      const logical = path.join(directory, "logical");
      const physical = path.join(directory, "physical");
      const physicalProject = path.join(physical, "app");
      const logicalProject = path.join(logical, "app");
      const react = makeProviderDirectory(logical, "react");
      const renderer = makeProviderDirectory(logical, "react-dom");
      const physicalModules = path.join(physical, "node_modules");
      fs.mkdirSync(physicalModules, { recursive: true });
      fs.mkdirSync(physicalProject, { recursive: true });
      fs.mkdirSync(path.join(directory, ".git"));
      fs.symlinkSync(physicalProject, logicalProject, "junction");
      fs.symlinkSync(renderer, path.join(physicalModules, "react-dom"), "junction");
      if (sameReact) {
        fs.symlinkSync(react, path.join(physicalModules, "react"), "junction");
      } else {
        makeProviderDirectory(physical, "react");
      }

      await materializeGuardedCopy(logicalProject, tempDirectory);

      const projectedRenderer = path.join(tempDirectory, "node_modules", "react-dom");
      if (sameReact) {
        expect(fs.realpathSync.native(projectedRenderer)).toBe(fs.realpathSync.native(renderer));
      } else {
        expect(fs.lstatSync(projectedRenderer).isDirectory()).toBe(true);
        expect(fs.readdirSync(projectedRenderer)).toEqual([]);
      }
    },
  );
});
