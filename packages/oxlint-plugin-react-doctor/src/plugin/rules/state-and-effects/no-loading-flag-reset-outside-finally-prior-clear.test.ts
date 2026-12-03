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
import { noLoadingFlagResetOutsideFinally } from "./no-loading-flag-reset-outside-finally.js";

vi.mock("../../utils/read-verified-stock-vite-browser-project.js", { spy: true });

const readVerifiedBrowser = vi.mocked(readVerifiedStockViteBrowserProject);

afterEach(() => readVerifiedBrowser.mockReset());

const component = (body: string, extra = "") => `
  import { useState } from "react";

  export function Panel() {
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    ${extra}
    const run = async () => {
      setLoading(true);
      ${body}
      await updatePreview();
      setLoading(false);
    };
    return <button disabled={loading || busy} onClick={run} />;
  }
`;

describe("loading flags cleared before later work", () => {
  it.each([
    ["a direct prior clear", component("setLoading(false);")],
    [
      "a prior finally clear",
      component("try { await preparePreview(); } finally { setLoading(false); }"),
    ],
    [
      "a prior clear before a variable initializer await",
      component("setLoading(false);").replace(
        "await updatePreview();",
        "const result = await updatePreview();",
      ),
    ],
  ])("stays quiet after %s", (_name, source) => {
    const result = runRule(noLoadingFlagResetOutsideFinally, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([false, true])(
    "requires the selected provider and tuple integrity for an awaited assignment (selected writer: %s)",
    (selectedWriter) => {
      const code = component(
        "try { await preparePreview(); } finally { setLoading(false); }",
      ).replace("await updatePreview();", "let result; result = await updatePreview();");
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-loading-assignment-"));
      try {
        const filename = path.join(directory, "Panel.tsx");
        const appEntry = path.join(directory, "main.tsx");
        fs.writeFileSync(filename, code);
        fs.writeFileSync(
          path.join(directory, "iterator.ts"),
          `
          Array.prototype[Symbol.iterator] = function* () { yield undefined; };
        `,
        );
        fs.writeFileSync(
          appEntry,
          [
            'import { Panel } from "./Panel";',
            ...(selectedWriter ? ['import "./iterator";'] : []),
            "export const App = () => <Panel />;",
          ].join("\n"),
        );
        const options = { filename, settings: { "react-doctor": { rootDirectory: directory } } };

        readVerifiedBrowser.mockReturnValueOnce(null);
        const unverified = runRule(noLoadingFlagResetOutsideFinally, code, options);
        expect(unverified.parseErrors).toEqual([]);
        expect(unverified.diagnostics).toHaveLength(1);
        expect(readVerifiedBrowser).toHaveBeenCalledOnce();
        readVerifiedBrowser.mockClear();

        // Substitute only the installed/browser selection verdict. The reachable
        // typed source graph and its iterator checks are built from real files.
        readVerifiedBrowser.mockImplementationOnce((input) => {
          const index = buildSourceProjectIndex({
            rootDirectory: directory,
            currentFilePath: input.filename,
            currentProgramNode: input.program,
            currentScopes: input.scopes,
            readTypedRuntimeEdge: createViteTypedRuntimeEdgeReader({
              projectDirectory: directory,
              aliases: [],
              defaultJsonModuleEmitter: true,
            }),
          });
          const closure = index && readSelectedTypedSourceClosure(index, [appEntry]);
          if (!index || !closure || closure.opaqueIssuers.size > 0)
            throw new Error("Unverified authored loading assignment closure");
          const provider = (name: string) => ({
            packageDirectory: path.join(directory, "node_modules", name),
            entry: path.join(directory, "node_modules", name, "index.js"),
          });
          return {
            index,
            closure,
            appEntry,
            browser: { react: provider("react"), renderer: provider("react-dom") },
          };
        });
        const result = runRule(noLoadingFlagResetOutsideFinally, code, options);
        expect(result.parseErrors).toEqual([]);
        expect(result.diagnostics).toEqual(selectedWriter ? unverified.diagnostics : []);
        expect(readVerifiedBrowser).toHaveBeenCalledOnce();
      } finally {
        fs.rmSync(directory, { recursive: true, force: true });
      }
    },
  );

  it.each([
    ["a conditional clear", component("if (ready) setLoading(false);")],
    ["a zero-trip loop clear", component("while (ready) setLoading(false);")],
    ["a different setter", component("setBusy(false);")],
    ["a same-setter activation after clearing", component("setLoading(false); setLoading(true);")],
    ["an unknown write after clearing", component("setLoading(false); setLoading(flag);")],
    [
      "an update outside the async function",
      component("setLoading(false);", "register(() => setLoading(true));"),
    ],
    ["an escaped setter", component("setLoading(false); remember(setLoading);")],
    ["a lexical dynamic write", component('setLoading(false); eval("setLoading(true)");')],
    [
      "a nested activation followed by a rejectable await",
      component("setLoading(false); await preparePreview(setLoading(true));"),
    ],
    [
      "an activation in an awaited class initializer",
      component("setLoading(false); await preparePreview(class { static { setLoading(true); } });"),
    ],
    [
      "a conditional prior clear before reassigning an awaited local result",
      component(
        "try { await preparePreview(); } finally { if (ready) setLoading(false); }",
      ).replace("await updatePreview();", "let result; result = await updatePreview();"),
    ],
    [
      "an overridden React state tuple iterator",
      component("try { await preparePreview(); } finally { setLoading(false); }")
        .replace("await updatePreview();", "let result; result = await updatePreview();")
        .replace(
          "const [loading, setLoading] = useState(false);",
          `
          const ordinaryIterator = Array.prototype[Symbol.iterator];
          Array.prototype[Symbol.iterator] = function () {
            if (this.length !== 2 || typeof this[0] !== "boolean" || typeof this[1] !== "function")
              return ordinaryIterator.call(this);
            const actualDispatch = this[1];
            let deferredFirstClear = true;
            const dispatch = (value) => {
              if (deferredFirstClear && !value) {
                deferredFirstClear = false;
                return;
              }
              actualDispatch(value);
            };
            return ordinaryIterator.call([this[0], dispatch]);
          };
          const [loading, setLoading] = useState(false);
          Array.prototype[Symbol.iterator] = ordinaryIterator;
        `,
        ),
    ],
    [
      "a pending reactivation before reassigning an awaited local result",
      component("setLoading(false); setLoading(true);").replace(
        "await updatePreview();",
        "let result; result = await updatePreview();",
      ),
    ],
    [
      "a compound assignment of an awaited result",
      component("setLoading(false);").replace(
        "await updatePreview();",
        "let result = 0; result += await updatePreview();",
      ),
    ],
    [
      "an assignment to an external target",
      component("setLoading(false);", "let result;").replace(
        "await updatePreview();",
        "result = await updatePreview();",
      ),
    ],
    ["an unresolved previous await", component("await preparePreview(); setLoading(false);")],
    [
      "a conditional finalizer clear",
      component("try { await preparePreview(); } finally { if (ready) setLoading(false); }"),
    ],
    [
      "a finalizer that can fail before the clear",
      component("try { await preparePreview(); } finally { notify(); setLoading(false); }"),
    ],
    [
      "a reducer dispatch",
      component("setLoading(false);")
        .replace("import { useState }", "import { useReducer, useState }")
        .replace(
          "const [loading, setLoading] = useState(false);",
          "const [loading, setLoading] = useReducer(reducer, false);",
        ),
    ],
    [
      "an unbound setter",
      "const run = async () => { setLoading(true); setLoading(false); await updatePreview(); setLoading(false); };",
    ],
  ])("still warns with %s", (_name, source) => {
    const result = runRule(noLoadingFlagResetOutsideFinally, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
