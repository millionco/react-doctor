import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Effect from "effect/Effect";
import { materializeSourceTree } from "@react-doctor/core";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

const terminalTimeoutSource = `
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [, setPending] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onFocus = () => {
      clearTimeout(timer);
      timer = setTimeout(() => document.title = "Ready", 10);
      setPending(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return null;
}

export function mount(container: Element) {
  createRoot(container).render(<App />);
}
`;

const makeProviderDirectory = (directory: string, name: string): string => {
  const provider = path.join(directory, "node_modules", name);
  fs.mkdirSync(provider, { recursive: true });
  return provider;
};

const materializeTerminalTimeout = (directory: string, tempDirectory: string) =>
  Effect.runPromise(
    materializeSourceTree({
      directory,
      files: ["App.tsx"],
      tempDirectory,
      readContent: () => Effect.succeed(terminalTimeoutSource),
      snapshotConfigPaths: [],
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

  it.each([false, true])(
    "projects the renderer for a nested source snapshot with outside configuration %s",
    async (hasOutsideConfig) => {
      const projectDirectory = path.join(directory, "packages", "app");
      const inheritedReact = path.join(directory, "node_modules", "react");
      const inheritedRenderer = path.join(directory, "node_modules", "react-dom");
      fs.mkdirSync(projectDirectory, { recursive: true });
      fs.mkdirSync(path.join(directory, ".git"));
      fs.mkdirSync(inheritedReact, { recursive: true });
      fs.mkdirSync(inheritedRenderer, { recursive: true });
      fs.writeFileSync(
        path.join(projectDirectory, "package.json"),
        '{"name":"app","dependencies":{"react":"18.3.1","react-dom":"18.3.1"}}',
      );
      if (hasOutsideConfig) {
        fs.writeFileSync(path.join(directory, "vite.config.ts"), "export default {};\n");
      }
      // An ignored working-tree config inside the project is absent from the selected Git view.
      fs.writeFileSync(path.join(projectDirectory, "vite.config.ts"), "export default {};\n");

      await Effect.runPromise(
        materializeSourceTree({
          directory: projectDirectory,
          files: ["src/App.tsx"],
          tempDirectory,
          snapshotConfigPaths: [],
          readContent: () => Effect.succeed("export const App = () => null;\n"),
        }),
      );

      expect(fs.existsSync(path.join(tempDirectory, "vite.config.ts"))).toBe(false);
      expect(fs.realpathSync(path.join(tempDirectory, "node_modules", "react"))).toBe(
        fs.realpathSync(inheritedReact),
      );
      const projectedRenderer = path.join(tempDirectory, "node_modules", "react-dom");
      if (hasOutsideConfig) {
        expect(
          fs.lstatSync(projectedRenderer, { throwIfNoEntry: false })?.isSymbolicLink(),
        ).not.toBe(true);
      } else {
        expect(fs.realpathSync(projectedRenderer)).toBe(fs.realpathSync(inheritedRenderer));
      }
    },
  );

  it("materializes caller-supplied source when the original directory is absent", async () => {
    const sourceDirectory = path.join(directory, "absent");
    const source = "export const App = () => null;";

    const snapshot = await Effect.runPromise(
      materializeSourceTree({
        directory: sourceDirectory,
        files: ["App.tsx"],
        tempDirectory,
        readContent: () => Effect.succeed(source),
      }),
    );

    expect(snapshot.materializedFiles).toEqual(["App.tsx"]);
    expect(fs.readFileSync(path.join(tempDirectory, "App.tsx"), "utf8")).toBe(source);
    expect(fs.existsSync(sourceDirectory)).toBe(false);
  });

  it("withholds the renderer when only the snapshot ancestors have providers", async () => {
    const snapshotDirectory = path.join(tempDirectory, "snapshot");
    const ambientRenderer = makeProviderDirectory(tempDirectory, "react-dom");
    makeProviderDirectory(tempDirectory, "react");
    fs.mkdirSync(path.join(directory, ".git"));

    await materializeTerminalTimeout(directory, snapshotDirectory);

    const snapshotRenderer = path.join(snapshotDirectory, "node_modules", "react-dom");
    expect(fs.lstatSync(snapshotRenderer, { throwIfNoEntry: false })?.isDirectory()).toBe(true);
    expect(fs.readdirSync(snapshotRenderer)).toEqual([]);
    expect(fs.realpathSync(snapshotRenderer)).not.toBe(fs.realpathSync(ambientRenderer));
  });

  it.each([false, true])(
    "projects the renderer through a source symlink only when the physical React matches: %s",
    async (sameReact) => {
      const logicalParent = path.join(directory, "logical");
      const physicalParent = path.join(directory, "physical");
      const logicalProject = path.join(logicalParent, "app");
      const physicalProject = path.join(physicalParent, "app");
      const logicalReact = makeProviderDirectory(logicalParent, "react");
      const logicalRenderer = makeProviderDirectory(logicalParent, "react-dom");
      const physicalModules = path.join(physicalParent, "node_modules");
      fs.mkdirSync(physicalModules, { recursive: true });
      fs.mkdirSync(physicalProject, { recursive: true });
      fs.mkdirSync(path.join(directory, ".git"));
      fs.symlinkSync(physicalProject, logicalProject, "junction");
      fs.symlinkSync(logicalRenderer, path.join(physicalModules, "react-dom"), "junction");
      if (sameReact) {
        fs.symlinkSync(logicalReact, path.join(physicalModules, "react"), "junction");
      } else {
        makeProviderDirectory(physicalParent, "react");
      }

      await materializeTerminalTimeout(logicalProject, tempDirectory);

      const snapshotRenderer = path.join(tempDirectory, "node_modules", "react-dom");
      if (sameReact) {
        expect(fs.realpathSync(snapshotRenderer)).toBe(fs.realpathSync(logicalRenderer));
      } else {
        expect(fs.lstatSync(snapshotRenderer).isDirectory()).toBe(true);
        expect(fs.readdirSync(snapshotRenderer)).toEqual([]);
      }
    },
  );
});
