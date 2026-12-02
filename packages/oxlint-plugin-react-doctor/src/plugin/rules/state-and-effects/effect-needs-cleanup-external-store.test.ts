import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const source = `
import { useCallback, useSyncExternalStore } from "react";
const listeners = new Set<() => void>();
const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return { unsubscribe: () => { listeners.delete(listener); } };
  },
};
const read = () => 0;
export const notifyAll = () => [...listeners].forEach((listener) => listener());
export function useCount() {
  const subscribe = useCallback((notify: () => void) => {
    const { unsubscribe } = store.subscribe(notify);
    return unsubscribe;
  }, []);
  return useSyncExternalStore(subscribe, read, read);
}
`;

const sourceWithLocalDisposer = source.replace(
  "return { unsubscribe: () => { listeners.delete(listener); } };",
  "const unsubscribe = () => { listeners.delete(listener); }; return { unsubscribe };",
);

describe("private external-store subscription cleanup", () => {
  let directory: string;
  let filename: string;

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-private-external-store-"));
    fs.mkdirSync(path.join(directory, ".git"));
    fs.writeFileSync(path.join(directory, "package.json"), '{"dependencies":{"react":"19.2.7"}}');
    filename = path.join(directory, "use-count.ts");
    resetFilesystemCaches();
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (example: string) => {
    const result = runRule(effectNeedsCleanup, example, { filename });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it.each([
    source,
    sourceWithLocalDisposer,
    sourceWithLocalDisposer
      .replace("const unsubscribe = () =>", "const dispose = () =>")
      .replace("return { unsubscribe };", "return { unsubscribe: dispose };"),
    source
      .replace("{ unsubscribe }", "{ unsubscribe: dispose }")
      .replace("return unsubscribe;", "return dispose;"),
    source
      .replace("() => { listeners.delete(listener); }", "() => listeners.delete(listener)")
      .replace(
        "useCallback, useSyncExternalStore",
        "useCallback as memoize, useSyncExternalStore as useStore",
      )
      .replace("= useCallback(", "= memoize(")
      .replace("return useSyncExternalStore(", "return useStore("),
  ])("accepts the exact returned disposer (%#)", (example) => {
    expect(lint(example)).toEqual([]);
  });

  it.each([
    source.replace("listeners.delete(listener)", "listeners.delete(() => {})"),
    source.replace("return unsubscribe;", "return () => {};"),
    source
      .replace("return unsubscribe;", "return enabled ? unsubscribe : () => {};")
      .replace("useCount()", "useCount(enabled: boolean)"),
    source.replace("const store = {", "export const store = {"),
    source.replace("const read =", "export { store }; const read ="),
    source.replace("const read =", "const alias = store; const read ="),
    source.replace("const store =", "const unowned = listeners; const store ="),
    source.replace(
      "const store =",
      "const replacement = Object.getPrototypeOf(listeners); const store =",
    ),
    source.replace("const store =", "const replacement = Set.prototype; const store ="),
    source
      .replace("const read =", "const alternate = subscribe => subscribe(() => {}); const read =")
      .replace(
        "return useSyncExternalStore(subscribe",
        "alternate(subscribe); return useSyncExternalStore(subscribe",
      ),
    source
      .replace("return { unsubscribe: ", "return { get unsubscribe() { return ")
      .replace("listeners.delete(listener); } };", "listeners.delete(listener); }; } };"),
    source.replace(
      "{ unsubscribe } = store.subscribe",
      "{ unsubscribe = () => {} } = store.subscribe",
    ),
    source.replace("listeners.delete(listener)", "listeners.add(listener)"),
    sourceWithLocalDisposer.replace("listeners.delete(listener)", "listeners.delete(() => {})"),
    sourceWithLocalDisposer.replace("{ listeners.delete(listener); }", "{}"),
    sourceWithLocalDisposer.replace(
      "return { unsubscribe };",
      "observe(unsubscribe); return { unsubscribe };",
    ),
    sourceWithLocalDisposer
      .replace("const unsubscribe =", "let unsubscribe =")
      .replace("return { unsubscribe };", "unsubscribe = () => {}; return { unsubscribe };"),
    sourceWithLocalDisposer.replace(
      "return { unsubscribe };",
      "return { get unsubscribe() { observe(unsubscribe); return unsubscribe; } };",
    ),
    sourceWithLocalDisposer.replace("const store =", "export const store ="),
    sourceWithLocalDisposer.replace(
      "const store =",
      "Set.prototype.delete = () => false; const store =",
    ),
    sourceWithLocalDisposer.replace(
      "const unsubscribe = () => { listeners.delete(listener); };",
      "const unsubscribe = other;",
    ),
  ])("keeps a warning when cleanup ownership is unproven (%#)", (example) => {
    expect(lint(example)).toHaveLength(1);
  });

  it.each([
    {
      name: "alternate-react",
      version: "19.2.5",
      main: "index.js",
      exports: { ".": { default: "./index.js" } },
    },
    {
      name: "react",
      version: "19.2.5",
      main: "index.js",
      exports: { ".": { default: "./replacement.js" } },
    },
    {
      name: "react",
      version: "19.2.5",
      main: "index.js",
      exports: { ".": { default: "./index.js" } },
    },
  ])("keeps a warning for a different installed React entry (%#)", (manifest) => {
    const localReact = path.join(directory, "node_modules", "react");
    fs.mkdirSync(localReact, { recursive: true });
    fs.writeFileSync(path.join(localReact, "package.json"), JSON.stringify(manifest));
    const replacement =
      "exports.useSyncExternalStore = (subscribe, snapshot) => { subscribe(() => {}); return snapshot(); };";
    fs.writeFileSync(path.join(localReact, "index.js"), replacement);
    fs.writeFileSync(path.join(localReact, "replacement.js"), replacement);
    resetFilesystemCaches();
    expect(lint(source)).toHaveLength(1);
  });

  it("keeps a warning when the source link resolves beside an alternate React package", () => {
    const linkedDirectory = path.join(directory, "linked-source");
    const localReact = path.join(linkedDirectory, "node_modules", "react");
    fs.mkdirSync(localReact, { recursive: true });
    fs.writeFileSync(path.join(localReact, "package.json"), '{"name":"alternate-react"}');
    const target = path.join(linkedDirectory, "use-count.ts");
    fs.writeFileSync(target, source);
    fs.symlinkSync(target, filename, "file");
    resetFilesystemCaches();
    expect(lint(source)).toHaveLength(1);
  });

  it("keeps a warning when the file imports React dispatcher internals", () => {
    const withInternals =
      'import { __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE as internals } from "react";\n' +
      source;
    expect(lint(withInternals)).toHaveLength(1);
  });

  it("keeps a warning when the React provider is remapped", () => {
    fs.writeFileSync(
      path.join(directory, "tsconfig.json"),
      '{"compilerOptions":{"baseUrl":".","paths":{"react":["./replacement.ts"]}}}',
    );
    resetFilesystemCaches();
    expect(lint(source)).toHaveLength(1);
  });
});
