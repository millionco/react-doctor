import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Effect from "effect/Effect";
import { materializeSourceTree } from "@react-doctor/core";
import {
  UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME,
  UNVERIFIED_REACT_IMPORT_SNAPSHOT_FILENAME,
} from "oxlint-plugin-react-doctor/core";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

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
    const intermediateConfig = "packages/rollup.config.mjs";
    const configBytes = "export default {};\n";
    fs.writeFileSync(path.join(sourceDirectory, intermediateConfig), configBytes);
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
        configBytes,
      );
      expect(fs.existsSync(path.join(snapshotDirectory, ".oxlintrc.json"))).toBe(false);
      expect(fs.existsSync(path.join(snapshotParent, "escape/package.json"))).toBe(false);
    } finally {
      fs.rmSync(sourceParent, { recursive: true, force: true });
      fs.rmSync(snapshotParent, { recursive: true, force: true });
    }
  });

  it.each([
    { selected: true, outerConfiguration: false, repositoryRoot: false, expectsUnverified: false },
    { selected: true, outerConfiguration: true, repositoryRoot: false, expectsUnverified: true },
    { selected: true, outerConfiguration: true, repositoryRoot: true, expectsUnverified: false },
    { selected: false, outerConfiguration: false, repositoryRoot: false, expectsUnverified: true },
  ])(
    "keeps the selected React import provider explicitly unverified when configuration is missing or inherited",
    async ({ selected, outerConfiguration, repositoryRoot, expectsUnverified }) => {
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
          readContent: () => Effect.succeed('import { useState } from "react";\n'),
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

  it.each([false, true])(
    "qualifies a compiler config without copying it to the snapshot (HEAD only: %s)",
    async (headOnly) => {
      const config = path.join(directory, ".babelrc");
      const content = '{"presets":["authored-compiler"]}';
      const source = 'import { useState } from "react"; for (const row of []) {}';
      fs.mkdirSync(path.join(directory, ".git"));
      fs.writeFileSync(config, content);

      await Effect.runPromise(
        materializeSourceTree({
          directory,
          files: ["src/app.tsx"],
          tempDirectory,
          readContent: () => Effect.succeed(source),
          readSnapshotConfig: (paths) => {
            expect(paths.has(".babelrc")).toBe(true);
            return Effect.succeed({
              configs: headOnly ? new Map() : new Map([[".babelrc", content]]),
              headOnlyRuntimeConfigs: headOnly ? new Map([[config, content]]) : new Map(),
            });
          },
        }),
      );
      expect(fs.existsSync(path.join(tempDirectory, ".babelrc"))).toBe(false);
      expect(fs.existsSync(path.join(tempDirectory, UNVERIFIED_JSX_CONFIG_SNAPSHOT_FILENAME))).toBe(
        !headOnly,
      );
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
    snapshot.cleanup();
    expect(fs.existsSync(path.join(hoistedReact, "index.js"))).toBe(true);
    expect(fs.existsSync(path.join(nestedDom, "client.js"))).toBe(true);
  });
});
