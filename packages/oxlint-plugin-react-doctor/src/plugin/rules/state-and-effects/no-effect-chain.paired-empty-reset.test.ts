import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { hasStockBatchedReactDomClient } from "../../utils/has-alternate-installed-react-provider.js";
import { noEffectChain } from "./no-effect-chain.js";

vi.mock("../../utils/has-alternate-installed-react-provider.js", () => ({
  hasStockBatchedReactDomClient: vi.fn(),
}));

const reader =
  "useEffect(() => {\n" +
  "    if (visible.length === 0) {\n" +
  '      if (selected) setSelected("");\n' +
  "      return;\n" +
  "    }\n" +
  "    if (!visible.some((row) => row.id === selected)) setSelected(visible[0].id);\n" +
  "  }, [visible, selected]);";

const writer =
  "useEffect(() => {\n" + "    setRows([]);\n" + '    setSelected("");\n' + "  }, [resetKey]);";

const fixture = (
  effects = reader + "\n  " + writer,
  projection = "    if (rows.length === 0) return [];",
  extraRender = "",
) =>
  `
  import { createElement, useEffect, useMemo, useState } from "react";
  import { createRoot } from "react-dom/client";
  function Panel({ resetKey, hide }) {
    const [rows, setRows] = useState([{ id: "first" }, { id: "keep" }]);
    const [selected, setSelected] = useState("keep");
    const visible = useMemo(() => {
PROJECTION
      return rows.filter((row) => row.id !== hide);
    }, [rows, hide]);

    EFFECTS
    EXTRA_RENDER
    return createElement("p", null, selected);
  }

  export function paint(host, resetKey, hide) {
    createRoot(host).render(createElement(Panel, { resetKey, hide }));
  }`
    .replace("PROJECTION", () => projection)
    .replace("EFFECTS", () => effects)
    .replace("EXTRA_RENDER", () => extraRender);

const check = (source: string, provider: boolean, expected: number) => {
  vi.mocked(hasStockBatchedReactDomClient).mockReturnValue(provider);
  const result = runRule(noEffectChain, source, { includeLocations: true });
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics).toHaveLength(expected);
};

describe("paired empty reset", () => {
  it("skips the scalar edge when the preceding reader can do no work", () => {
    check(fixture(), true, 0);
  });

  it.each([
    ["unknown client provider", fixture(), false],
    ["late reader", fixture(writer + "\n  " + reader), true],
    [
      "missing list write",
      fixture(reader + "\n  " + writer.replace("    setRows([]);\n", "")),
      true,
    ],
    [
      "competing list writer",
      fixture(reader + "\n  " + writer, undefined, 'setRows([{ id: "new" }]);'),
      true,
    ],
    ["opaque empty projection", fixture(undefined, ""), true],
    ["visible mutation", fixture(undefined, undefined, 'visible.push({ id: "new" });'), true],
    ["alternate renderer", fixture().replace('"react-dom/client"', '"./renderer"'), true],
  ])("retains the %s warning", (_name, source, provider) => {
    check(source, provider, 1);
  });
});
