import { describe, expect, it } from "vite-plus/test";
import { parseSync } from "oxc-parser";
import { runRule } from "../../../test-utils/run-rule.js";
import {
  getReactProviderMaterializationKind,
  mayUseReactStateProvider,
  REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING,
} from "../../utils/react-state-provider-snapshot.js";
import { noChainStateUpdates } from "./no-chain-state-updates.js";

const FILENAME = "/project/measurement.tsx";
const HELPER =
  'const readWidth = (element: HTMLDivElement) => element["getBoundingClientRect"]().width;';
const MEASUREMENT = "setWidth(readWidth(host.current));";
const FALLBACK = "setWidth(fallback);";

const sourceFor = (helper = HELPER, setters = MEASUREMENT, tag = "div"): string => `
import { useEffect, useRef, useState } from "react";
${helper}
export function Panel({ fallback, Widget }: { fallback: number; Widget: any }) {
  const host = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!host.current) return;
    ${setters}
  }, [open]);
  return <${tag} ref={host} data-width={width} className={open ? "wide" : "narrow"} onClick={() => setOpen(!open)} />;
}
`;

const run = (source: string, portedRuleMode: string, stock = true) => {
  const result = runRule(noChainStateUpdates, source, {
    filename: FILENAME,
    settings: {
      "react-doctor": {
        portedRuleMode,
        [REACT_STATE_JSX_RUNTIME_STOCK_FILES_SETTING]: stock ? [FILENAME] : [],
      },
    },
  });
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

describe.each(["curated", "upstream"])("private native measurement helper under %s", (mode) => {
  it("accepts concise and single-return block helpers", () => {
    expect(run(sourceFor(), mode)).toEqual([]);
    expect(
      run(
        sourceFor(
          HELPER.replace(
            '=> element["getBoundingClientRect"]().width;',
            '=> { return element["getBoundingClientRect"]().width; };',
          ),
        ),
        mode,
      ),
    ).toEqual([]);
  });

  it("keeps a separate scalar write through the same setter", () => {
    const source = sourceFor(HELPER, MEASUREMENT + "\n    " + FALLBACK);
    expect(run(source, mode)).toHaveLength(1);
    expect(run(source, mode)).toEqual(
      run(sourceFor(HELPER, " ".repeat(MEASUREMENT.length) + "\n    " + FALLBACK), mode),
    );
  });

  it.each([
    ["runtime not proven", sourceFor(), false],
    ["source pragma", "/** @jsxImportSource custom */\n" + sourceFor(), true],
    ["custom host", sourceFor(HELPER, MEASUREMENT, "Widget"), true],
    ["opaque ref use", sourceFor(HELPER, "observe(host.current); " + MEASUREMENT), true],
    [
      "ambient prototype mutation",
      "Element.prototype.getBoundingClientRect = replacement;\n" + sourceFor(),
      true,
    ],
    ["exported helper", sourceFor("export " + HELPER), true],
    ["additional helper call", sourceFor(HELPER, "readWidth(host.current); " + MEASUREMENT), true],
    [
      "additional statement",
      sourceFor(HELPER.replace("=> element", "=> { record(); return element") + " };"),
      true,
    ],
    [
      "default initializer",
      sourceFor(HELPER.replace("(element: HTMLDivElement)", "(element = replacement())")),
      true,
    ],
    ["mixed return", sourceFor(HELPER.replace(".width;", ".width + label;")), true],
  ] as const)("retains the warning for %s", (_name, source, stock) => {
    expect(run(source, mode, stock)).toHaveLength(1);
  });
});

it("requests the stock JSX snapshot for the measured source and requires named React imports", () => {
  const authored = sourceFor();
  const imports = parseSync(FILENAME, authored).module.staticImports;
  expect(mayUseReactStateProvider(authored)).toBe(true);
  expect(getReactProviderMaterializationKind(authored, imports)).toBe("jsx");
  expect(getReactProviderMaterializationKind(authored, [])).toBeNull();
});
