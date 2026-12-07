import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noPropCallbackInEffect } from "./no-prop-callback-in-effect.js";

const moduleSource = `
  import { createElement, useEffect, useRef, useState } from "react";
  import { createRoot } from "react-dom/client";
  function Report({ committed, onReport, localReplacement }) {
    const [draft, setDraft] = useState("");
    const [snapshot, setSnapshot] = useState(() => committed);
    if (!Object.is(snapshot, committed)) {
      setSnapshot(() => committed);
    }
    const listener = useRef(onReport);
    listener.current = onReport;
    useEffect(() => {
      listener.current?.(snapshot);
    }, [snapshot]);
    return <button onClick={() => setDraft(localReplacement)}>{draft}</button>;
  }
  const root = createRoot(document.createElement("div"));
  export const install = (value, onValue) =>
    root.render(createElement(Report, { committed: value, onReport: onValue, localReplacement: "draft" }));
`;

const normalizedModuleSource = moduleSource
  .replace(
    "const [snapshot, setSnapshot]",
    'const received = typeof committed === "string" ? committed : ""; const [snapshot, setSnapshot]',
  )
  .replaceAll("() => committed", "() => received")
  .replace("Object.is(snapshot, committed)", "Object.is(snapshot, received)");

const runSnapshotWithProvider = (source: string, installedPackage?: "react" | "react-dom") => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-parent-snapshot-"));
  try {
    if (installedPackage) {
      const providerDirectory = path.join(directory, "node_modules", installedPackage);
      fs.mkdirSync(providerDirectory, { recursive: true });
      fs.writeFileSync(
        path.join(providerDirectory, "package.json"),
        JSON.stringify({ name: installedPackage, version: "19.2.5", main: "index.js" }),
      );
      const entryFile = installedPackage === "react-dom" ? "client.js" : "index.js";
      fs.writeFileSync(path.join(providerDirectory, entryFile), "exports.alternate = true");
    }
    return runRule(noPropCallbackInEffect, source, {
      filename: path.join(directory, "app.jsx"),
    });
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
};

describe("no-prop-callback-in-effect parent snapshots", () => {
  it("keeps notifications for committed parent input separate from local edits", () => {
    const result = runRule(noPropCallbackInEffect, moduleSource);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("recognizes a snapshot of a guarded parent string", () => {
    const result = runSnapshotWithProvider(normalizedModuleSource);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("recognizes a snapshot guarded by a swapped typeof string check", () => {
    const result = runSnapshotWithProvider(
      normalizedModuleSource.replace(
        'typeof committed === "string"',
        '"string" === typeof committed',
      ),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each(["react", "react-dom"] as const)(
    "retains a guarded snapshot warning for an alternate installed %s",
    (packageName) => {
      const result = runSnapshotWithProvider(normalizedModuleSource, packageName);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    },
  );

  it.each([
    [
      "an effectful projection",
      'typeof committed === "string" ? committed : ""',
      '(observe(committed), typeof committed === "string" ? committed : "")',
    ],
    [
      "a getter-backed parent input",
      "committed: value, onReport:",
      "get committed() { return readValue(); }, onReport:",
    ],
    ["a local writer", "setDraft(localReplacement)", "setSnapshot(() => localReplacement)"],
    ["an extra effect dependency", "[snapshot]);", "[snapshot, draft]);"],
    ["a different true-branch binding", '? committed : ""', '? localReplacement : ""'],
    ["a nonliteral fallback", ': ""; const [snapshot', ": localReplacement; const [snapshot"],
    ["a mutable normalized binding", "const received", "let received"],
    ["an extra observer", "const listener", "capture(received); const listener"],
    ["a mismatched update thunk", "setSnapshot(() => received)", "setSnapshot(() => committed)"],
  ])("keeps a projected snapshot warning for %s", (_label, original, replacement) => {
    expect(normalizedModuleSource).toContain(original);
    const result = runSnapshotWithProvider(normalizedModuleSource.replace(original, replacement));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    ["a local setter", "setDraft(localReplacement)", "setSnapshot(() => localReplacement)"],
    [
      "a setter handed to another consumer",
      "const listener",
      "register(setSnapshot); const listener",
    ],
    ["a reassigned prop binding", "const [snapshot", "committed = draft; const [snapshot"],
    [
      "an update that invokes callable props",
      "setSnapshot(() => committed)",
      "setSnapshot(committed)",
    ],
    ["a local guard", "if (!Object.is", "if (draft && !Object.is"],
    ["a replaced Object.is", "function Report", "Object.is = compare; function Report"],
    ["an additional dependency", "}, [snapshot]);", "}, [snapshot, draft]);"],
    ["a direct call to the renderer", "const root", "Report(unknownProps); const root"],
    ["an exported renderer", "function Report", "export function Report"],
    ["an exported React root", "const root", "export const root"],
    [
      "a root that escapes to another consumer",
      "export const install",
      "register(root); export const install",
    ],
    [
      "a getter instead of an owned literal prop",
      "committed: value, onReport:",
      "get committed() { return readValue(); }, onReport:",
    ],
    ["an element used by an opaque renderer", "root.render(createElement", "consume(createElement"],
    [
      "an opaque runtime import",
      'import { createRoot } from "react-dom/client";',
      'import { createRoot } from "react-dom/client"; import "./initialize.js";',
    ],
    [
      "a mutable CommonJS React receiver",
      "import { createElement",
      "import React, { createElement",
    ],
    [
      "a named import of the mutable React default",
      "import { createElement",
      "import { default as React, createElement",
    ],
    [
      "a module re-export with initialization",
      "function Report",
      'export { initialize } from "./initialize.js"; function Report',
    ],
    [
      "a CommonJS require alias",
      "function Report",
      'const load = require; const runtime = load("react"); function Report',
    ],
    [
      "an array pattern writing the prop",
      "const [snapshot",
      "[committed] = [draft]; const [snapshot",
    ],
    [
      "an object pattern writing the prop",
      "const [snapshot",
      "({ committed } = { committed: draft }); const [snapshot",
    ],
    ["a renderer self reference that escapes", "const [draft", "register(Report); const [draft"],
    [
      "a locally invoked parent render entry",
      "setDraft(localReplacement)",
      "{ setDraft(localReplacement); install(localReplacement, onReport); }",
    ],
  ])("keeps the warning for %s", (_label, original, replacement) => {
    const result = runRule(noPropCallbackInEffect, moduleSource.replace(original, replacement));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the warning when a wrapper exposes the render entry to a local edit", () => {
    const code = moduleSource
      .replace(
        "setDraft(localReplacement)",
        "{ setDraft(localReplacement); bridge(localReplacement, onReport); }",
      )
      .replace(
        "export const install = (value, onValue) =>",
        "let bridge; const capture = callback => { bridge = callback; }; export const install = capture((value, onValue) =>",
      )
      .replace('localReplacement: "draft" }));', 'localReplacement: "draft" })));');
    const result = runRule(noPropCallbackInEffect, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("an immutable local alias of the committed parent input", () => {
  const aliasedSource = moduleSource
    .replace("const [snapshot", "const forwarded = committed; const [snapshot")
    .replaceAll("() => committed", "() => forwarded")
    .replace("Object.is(snapshot, committed)", "Object.is(snapshot, forwarded)");

  it("treats one private dominated const alias like its exact parent input", () => {
    const result = runSnapshotWithProvider(aliasedSource);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each(["react", "react-dom"] as const)(
    "retains the warning for the installed package named %s",
    (packageName) => {
      const result = runSnapshotWithProvider(aliasedSource, packageName);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    },
  );

  it.each([
    ["a local draft alias", "forwarded = committed", "forwarded = draft"],
    ["a conditional projection", "forwarded = committed", "forwarded = draft || committed"],
    ["a mutable alias", "const forwarded = committed", "let forwarded = committed"],
    ["an opaque projection", "forwarded = committed", "forwarded = choose(committed, draft)"],
    [
      "a second alias",
      "const forwarded = committed",
      "const indirect = committed; const forwarded = indirect",
    ],
    [
      "a late declaration",
      "const forwarded = committed; const [snapshot, setSnapshot] = useState(() => forwarded);",
      "const [snapshot, setSnapshot] = useState(() => forwarded); const forwarded = committed;",
    ],
    ["an extra observer of the alias", "const listener", "capture(forwarded); const listener"],
    ["a local snapshot write", "setDraft(localReplacement)", "setSnapshot(() => localReplacement)"],
    [
      "a different comparison operand",
      "Object.is(snapshot, forwarded)",
      "Object.is(snapshot, committed)",
    ],
    ["a different setter operand", "setSnapshot(() => forwarded)", "setSnapshot(() => committed)"],
    ["an extra effect dependency", "}, [snapshot]);", "}, [snapshot, draft]);"],
    ["an exposed component", "function Report", "export function Report"],
    [
      "an opaque initial provider",
      'import { createRoot } from "react-dom/client";',
      'import { createRoot } from "react-dom/client"; import "./setup.js";',
    ],
  ])("retains the diagnostic for %s", (_label, search, replacement) => {
    expect(aliasedSource).toContain(search);
    const result = runRule(noPropCallbackInEffect, aliasedSource.replace(search, replacement));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
