import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import {
  buildSourceProjectIndex,
  readSelectedTypedSourceClosure,
} from "../../utils/build-source-project-index.js";
import { readVerifiedStockViteBrowserProject } from "../../utils/read-verified-stock-vite-browser-project.js";
import { createViteTypedRuntimeEdgeReader } from "../../utils/vite-typed-runtime-edges.js";
import { noSetStateAfterAwaitInEffect } from "./no-set-state-after-await-in-effect.js";

vi.mock("../../utils/read-verified-stock-vite-browser-project.js", { spy: true });

const verifyStockBuild = vi.mocked(readVerifiedStockViteBrowserProject);
const temporaryRoots: string[] = [];

afterEach(() => {
  verifyStockBuild.mockReset();
  for (const directory of temporaryRoots.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

const panel = `
import { useEffect, useState } from "react";

function wait(milliseconds: number, signal: AbortSignal) {
  return new Promise<boolean>((resolve) => {
    if (signal.aborted) return resolve(false);
    const stop = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve(true);
    }, milliseconds);
    signal.addEventListener("abort", stop, { once: true });
  });
}

export function Panel({ revision }: { revision: number }) {
  const [phase, setPhase] = useState("idle");
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function update() {
      if (await wait(12, signal)) setPhase("ready");
    }
    void update();
    return () => controller.abort();
  }, [revision]);
  return <output>{phase}</output>;
}
`;

const makeProject = (
  options: { selectOtherModule?: boolean; code?: string; otherModule?: string } = {},
) => {
  const rootDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-browser-wait-"));
  temporaryRoots.push(rootDirectory);
  fs.mkdirSync(path.join(rootDirectory, "src"));
  const filename = path.join(rootDirectory, "src", "Panel.tsx");
  const appEntry = path.join(rootDirectory, "src", "main.tsx");
  fs.writeFileSync(filename, options.code ?? panel);
  fs.writeFileSync(
    appEntry,
    [
      'import ReactDOM from "react-dom/client";',
      'import { Panel } from "./Panel";',
      ...(options.selectOtherModule ? ['import "./clock";'] : []),
      'ReactDOM.createRoot(document.getElementById("root")!).render(<Panel revision={1} />);',
    ].join("\n"),
  );
  fs.writeFileSync(
    path.join(rootDirectory, "src", "clock.ts"),
    options.otherModule ??
      "const owner = document.defaultView!; owner.setTimeout = owner.setTimeout;",
  );
  return { rootDirectory, filename, appEntry };
};

// Only the physical toolchain verdict is substituted here. The typed source
// graph, selected closure, and rule-local runtime restrictions still run.
const provideQualifiedBrowserGraph = ({
  rootDirectory,
  appEntry,
}: ReturnType<typeof makeProject>) => {
  verifyStockBuild.mockImplementationOnce((input) => {
    const index = buildSourceProjectIndex({
      rootDirectory,
      currentFilePath: input.filename,
      currentProgramNode: input.program,
      currentScopes: input.scopes,
      readTypedRuntimeEdge: createViteTypedRuntimeEdgeReader({
        projectDirectory: rootDirectory,
        aliases: [],
        defaultJsonModuleEmitter: true,
      }),
    });
    const closure = index && readSelectedTypedSourceClosure(index, [appEntry]);
    if (!index || !closure || closure.opaqueIssuers.size > 0)
      throw new Error("Invalid authored graph");
    const inspected = input.inspectProject?.({
      index,
      closure,
      appEntry,
      readSource: (file) => fs.readFileSync(file, "utf8"),
      readEmittedSource: () => undefined,
    });
    if (!inspected) return null;
    const provider = (name: string) => ({
      packageDirectory: path.join(rootDirectory, "node_modules", name),
      entry: path.join(rootDirectory, "node_modules", name, "index.js"),
    });
    return {
      index,
      closure,
      appEntry,
      browser: { react: provider("react"), renderer: provider("react-dom") },
    };
  });
};

const lint = (
  project: ReturnType<typeof makeProject>,
  scope?: "full" | "changed" | "staged",
  code = panel,
) => {
  const result = runRule(noSetStateAfterAwaitInEffect, code, {
    filename: project.filename,
    includeLocations: true,
    settings: {
      "react-doctor": { rootDirectory: project.rootDirectory, nativeTimerWaitProjectScope: scope },
    },
  });
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

describe("successful effect-owned browser timer waits", () => {
  it.each([undefined, "changed", "staged"] as const)("retains the warning in scope %s", (scope) => {
    expect(lint(makeProject(), scope)).toHaveLength(1);
    expect(verifyStockBuild).not.toHaveBeenCalled();
  });

  it("retains the warning when the verifier cannot prove the installed build", () => {
    verifyStockBuild.mockReturnValueOnce(null);
    const project = makeProject();
    expect(lint(project, "full")).toEqual(lint(project));
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("accepts a direct setter on success with a verified, closed selected graph", () => {
    const project = makeProject();
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full")).toEqual([]);
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it.each([
    "revision === 1 ? () => controller.abort() : void 0",
    "(void revision, revision === 1 ? () => controller.abort() : void 0)",
  ])("retains the full warning when a cleanup result can be absent: %s", (cleanup) => {
    const code = panel.replace("return () => controller.abort();", `return ${cleanup};`);
    const project = makeProject({ code });
    const baseline = lint(project, undefined, code);
    expect(baseline).toHaveLength(1);
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full", code)).toEqual(baseline);
  });

  it.each([
    ["an inline generator", "return function* cleanup() { controller.abort(); };"],
    ["a generator declaration", "function* cleanup() { controller.abort(); } return cleanup;"],
    [
      "one generator branch",
      "return revision === 1 ? function* () { controller.abort(); } : () => controller.abort();",
    ],
  ])("retains the full warning when cleanup can return %s", (_label, cleanup) => {
    const code = panel.replace("return () => controller.abort();", cleanup);
    const project = makeProject({ code });
    const baseline = lint(project, undefined, code);
    expect(baseline).toHaveLength(1);
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full", code)).toEqual(baseline);
  });

  it("accepts a conditional cleanup when either branch returns a function that aborts", () => {
    const code = panel.replace(
      "return () => controller.abort();",
      "return revision === 1 ? () => controller.abort() : () => controller.abort();",
    );
    const project = makeProject({ code });
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full", code)).toEqual([]);
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("retains the complete warning when the production entry selects a window writer", () => {
    const project = makeProject({ selectOtherModule: true });
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full")).toEqual(lint(project));
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("retains the warning when a selected binding exposes a reflective constructor", () => {
    const project = makeProject({
      selectOtherModule: true,
      otherModule: "const { constructor: callableFactory } = () => {}; void callableFactory;",
    });
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full")).toEqual(lint(project));
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("allows a selected file to use an erased type alias in a type position", () => {
    const code = panel.replace(
      "function wait(milliseconds: number, signal: AbortSignal)",
      "type OwnedSignal = AbortSignal; function wait(milliseconds: number, signal: OwnedSignal)",
    );
    const project = makeProject({ code });
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full", code)).toEqual([]);
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("retains the warning where a selected startup assigns an ambient value", () => {
    const project = makeProject({
      selectOtherModule: true,
      otherModule:
        "declare let AbortController: any; const original = AbortController; AbortController = original;",
    });
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full")).toEqual(lint(project));
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("retains the warning for a selected type resolution used as a runtime value", () => {
    const project = makeProject({
      selectOtherModule: true,
      otherModule: "type Auxiliary = () => void; Auxiliary();",
    });
    provideQualifiedBrowserGraph(project);
    expect(lint(project, "full")).toEqual(lint(project));
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });

  it("keeps a setter after the join even with the selected graph", () => {
    const code = panel.replace(
      'if (await wait(12, signal)) setPhase("ready");',
      'if (await wait(12, signal)) { setPhase("ready"); } setPhase("unconditional");',
    );
    const project = makeProject({ code });
    provideQualifiedBrowserGraph(project);
    const original = lint(project, undefined, code);
    expect(original).toHaveLength(1);
    expect(lint(project, "full", code)).toEqual(original);
    expect(verifyStockBuild).toHaveBeenCalledOnce();
  });
});
