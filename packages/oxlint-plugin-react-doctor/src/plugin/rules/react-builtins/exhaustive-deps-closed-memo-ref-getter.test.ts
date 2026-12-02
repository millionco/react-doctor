import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { collectCrossFileDependencyProbes } from "../../cross-file-dependencies.js";
import { captureReactStateProviderSnapshot } from "../../utils/react-state-provider-snapshot.js";
import { runRule } from "../../../test-utils/run-rule.js";
import { normalizeFilename } from "../../utils/normalize-filename.js";
import { wrapWithSemanticContext } from "../../utils/wrap-with-semantic-context.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const hostRule = { ...exhaustiveDeps, create: wrapWithSemanticContext(exhaustiveDeps).create };

const stock = `
import { useCallback, useMemo, useRef } from "react";
export function View({ fallback, mode }) {
  const cell = useRef(null);
  const read = useCallback(() => context.value ?? fallback, [fallback]);
  const context = useMemo(() => ({
    get value() { return cell.current; },
    set value(value) { cell.current = value; },
  }), [mode]);
  return <button onClick={() => read()}>Read</button>;
}
`;

const runAtStockPath = (code: string, portedRuleMode: "curated" | "upstream" = "curated") => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-memo-ref-getter-"));
  try {
    const filename = path.join(root, "View.tsx");
    fs.writeFileSync(path.join(root, "package.json"), '{"dependencies":{"react":"19"}}');
    fs.writeFileSync(filename, code);
    return runRule(hostRule, code, {
      filename,
      settings: { "react-doctor": { portedRuleMode } },
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
};

const cases = [
  ["an opaque sibling import", 'import "./adapter";\n' + stock],
  [
    "an inline type import that can evaluate its source",
    'import { type Mode } from "./adapter";\n' + stock,
  ],
  ["an opaque re-export", 'export { value } from "./adapter";\n' + stock],
  [
    "a React namespace import",
    stock
      .replace("import { useCallback, useMemo, useRef }", "import * as React")
      .replaceAll(/\b(useCallback|useMemo|useRef)\(/gu, "React.$1("),
  ],
  ["a JSX factory override", "/** @jsx customFactory */\n" + stock],
  [
    "an element held and invoked inside render",
    stock
      .replace("return <button", "const element = <button")
      .replace("</button>;", "</button>; element.props.onClick(); return element;"),
  ],
  [
    "delivery before the closure is initialized",
    stock.replace(
      "  const context = useMemo",
      "  if (mode) return <button onClick={read} />;\n  const context = useMemo",
    ),
  ],
  ["a getter that captures a render value", stock.replace("return cell.current;", "return mode;")],
  [
    "a getter with another reactive read",
    stock.replace("return cell.current;", "return cell.current ?? mode;"),
  ],
  [
    "a getter that chooses between ref cells",
    stock
      .replace("const read", "const other = useRef(null); const read")
      .replace("return cell.current;", "return mode ? cell.current : other.current;"),
  ],
  [
    "a receiver passed to a component",
    stock
      .replace("<button onClick", "<Button context={context} onClick")
      .replace("</button>", "</Button>"),
  ],
  [
    "an exposed callback",
    stock.replace("<button onClick={() => read()}>Read</button>", "<Button read={read} />"),
  ],
  ["a callback called during render", stock.replace("return <button", "read(); return <button")],
  [
    "a replaced receiver descriptor",
    stock.replace(
      "return <button",
      'Object.defineProperty(context, "value", { value: mode }); return <button',
    ),
  ],
  [
    "a ref cell passed to a consumer",
    stock.replace("return <button", "consume(cell); return <button"),
  ],
  [
    "a setter that captures a render value",
    stock.replace("cell.current = value;", "cell.current = mode ?? value;"),
  ],
];

describe("exhaustive-deps — live ref getter on a private memo receiver", () => {
  it("retains the warning when a named React provider is remapped as source stays unchanged", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-memo-ref-provider-"));
    try {
      const filename = path.join(root, "View.tsx");
      const manifest = path.join(root, "package.json");
      const original = '{"dependencies":{"react":"19"}}';
      fs.writeFileSync(filename, stock);
      fs.writeFileSync(manifest, original);
      const analyze = () =>
        runRule(hostRule, stock, {
          filename,
          settings: { "react-doctor": { portedRuleMode: "curated" } },
        });
      const traces = collectCrossFileDependencyProbes({
        absoluteFilePath: filename,
        sourceText: stock,
        ruleIds: ["exhaustive-deps"],
      });
      expect(traces?.contentPaths.has(manifest)).toBe(true);
      expect(traces?.realpathPaths.has(normalizeFilename(filename))).toBe(true);
      expect(captureReactStateProviderSnapshot(root, ["View.tsx"])).toMatchObject([
        { filename, stock: true },
      ]);
      expect(analyze().diagnostics).toEqual([]);
      fs.writeFileSync(manifest, '{"dependencies":{"react":"npm:custom-react@19"}}');
      expect(analyze().diagnostics).toHaveLength(1);
      expect(captureReactStateProviderSnapshot(root, ["View.tsx"])).toMatchObject([
        { filename, stock: false },
      ]);
      fs.writeFileSync(manifest, original);
      expect(analyze().diagnostics).toEqual([]);
      const config = path.join(root, "tsconfig.json");
      fs.writeFileSync(config, '{"compilerOptions":{"paths":{"react":["./react-adapter.ts"]}}}');
      expect(analyze().diagnostics).toHaveLength(1);
      expect(captureReactStateProviderSnapshot(root, ["View.tsx"])).toMatchObject([
        { filename, stock: false },
      ]);
      fs.rmSync(config);
      expect(analyze().diagnostics).toEqual([]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("retains the live read and preserves the upstream profile", () => {
    const curated = runAtStockPath(stock);
    const upstream = runAtStockPath(stock, "upstream");
    expect(curated.parseErrors).toEqual([]);
    expect(curated.diagnostics).toEqual([]);
    expect(
      upstream.diagnostics.some((diagnostic) => diagnostic.message.includes("context.value")),
    ).toBe(true);
  });

  it("preserves a declared dependency covering the getter", () => {
    const declaration = "  const read = useCallback(() => context.value ?? fallback, [fallback]);";
    const code = stock
      .replace(declaration, "")
      .replace(
        "  return <button",
        declaration.replace("[fallback]", "[fallback, context]") + "\n  return <button",
      );
    const result = runAtStockPath(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(cases)("keeps reporting %s", (_name, code) => {
    const result = runAtStockPath(code);
    expect(result.parseErrors).toEqual([]);
    expect(
      result.diagnostics.some((diagnostic) => diagnostic.message.includes("context.value")),
    ).toBe(true);
  });
});
