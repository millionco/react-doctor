import { describe, expect, it, vi } from "vite-plus/test";
import { hasStockJsxRuntime } from "../../utils/has-configured-jsx-runtime.js";
import { hasStockReactStateProvider } from "../../utils/react-state-provider-snapshot.js";

vi.mock("../../utils/react-state-provider-snapshot.js", () => ({
  hasStockReactStateProvider: vi.fn(() => true),
}));
vi.mock("../../utils/has-configured-jsx-runtime.js", () => ({
  hasStockJsxRuntime: vi.fn(() => true),
}));
import { runRule } from "../../../test-utils/run-rule.js";
import { noEffectChain } from "./no-effect-chain.js";

const denseRows = `const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
import { useEffect, useState } from 'react';
const makeUi = (route) => ({ route, detail: {} });
export function Panel({ route, density, incoming, replacementKey, inspect }) {
  const [ui, setUi] = useState(() => makeUi(route));
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (ui.route !== route) setUi(makeUi(route));
  }, [route, ui.route]);
  useEffect(() => {
    setUi((previous) => {
      if (previous.route !== route) return previous;
      const detail = {};
      for (const row of [{ key: 'layout', value: 'compact' }]) {
        if (owns(detail, row.key)) continue;
        detail[row.key] = row.value;
      }
      return { ...previous, detail };
    });
  }, [density, route]);
  return <button onClick={() => setUi((previous) => ({ ...previous, detail: {} }))}>{String(preview)}</button>;
}
`;

const rows = "[{ key: 'layout', value: 'compact' }]";

describe("no-effect-chain dense literal rows", () => {
  it("clears a writer that copies the watched field and builds another field from own literal rows", () => {
    const result = runRule(noEffectChain, denseRows);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("preserves the warning when the provider is uncertain", () => {
    vi.mocked(hasStockReactStateProvider).mockReturnValueOnce(false);
    expect(runRule(noEffectChain, denseRows).diagnostics).toHaveLength(1);
  });

  it("preserves the warning when the configured JSX runtime is not the default", () => {
    vi.mocked(hasStockJsxRuntime).mockReturnValueOnce(false);
    expect(runRule(noEffectChain, denseRows).diagnostics).toHaveLength(1);
  });

  it("preserves the warning when the source selects a custom JSX runtime", () => {
    const source = "/** @jsxImportSource authored-custom-runtime */\n" + denseRows;
    expect(runRule(noEffectChain, source).diagnostics).toHaveLength(1);
  });

  it.each([
    ["unproved iterable", denseRows.replace(rows, "incoming")],
    ["sparse array", denseRows.replace(rows, "[, { key: 'layout', value: 'compact' }]")],
    ["spread row", denseRows.replace(rows, "[{ ...incoming, key: 'layout', value: 'compact' }]")],
    ["row getter", denseRows.replace("key: 'layout'", "get key() { return 'layout'; }")],
    [
      "row field write",
      denseRows.replace("if (owns(detail", "row.key = replacementKey; if (owns(detail"),
    ],
    [
      "watched override",
      denseRows.replace("...previous, detail", "...previous, route: replacementKey, detail"),
    ],
    [
      "implicit property read",
      denseRows.replace("const [preview", "const { observed } = incoming; const [preview"),
    ],
    [
      "implicit iteration",
      denseRows.replace("const [preview", "const [observed] = incoming; const [preview"),
    ],
    ["prototype-key value", denseRows.replace("'layout'", "'__proto__'")],
    [
      "prototype-key declaration",
      denseRows
        .replace("key: 'layout'", "__proto__: 'layout'")
        .replaceAll("row.key", "row.__proto__"),
    ],
  ])("preserves the %s warning", (_name, text) => {
    const result = runRule(noEffectChain, text);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
