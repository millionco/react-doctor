import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Effect from "effect/Effect";
import { materializeSourceTree } from "@react-doctor/core";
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
      readSnapshotConfigPaths: Effect.succeed([]),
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
        expect(fs.realpathSync(projectedRenderer)).toBe(fs.realpathSync(renderer));
      } else {
        expect(fs.lstatSync(projectedRenderer).isDirectory()).toBe(true);
        expect(fs.readdirSync(projectedRenderer)).toEqual([]);
      }
    },
  );
});
