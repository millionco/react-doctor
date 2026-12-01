import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const source = `
import { useCallback, useEffect, useRef } from "react";

function usePreview(source, settings, theme) {
  const retained = useRef(null);
  const refresh = useCallback(() => {
    retained.current = makePreview(source, settings);
    retained.current.start();
  }, [source, settings]);
  useEffect(() => {
    refresh();
  }, [source, settings]);
}
`;

const analyze = (code: string, mode: "curated" | "upstream") =>
  runRule(exhaustiveDeps, code, {
    filename: "/synthetic/use-preview.ts",
    settings: { "react-doctor": { portedRuleMode: mode } },
  });

const hasMissingRefresh = (code: string, mode: "curated" | "upstream") => {
  const result = analyze(code, mode);
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics.some(
    (diagnostic) =>
      diagnostic.message.includes("useEffect") && diagnostic.message.includes("refresh"),
  );
};

describe("direct calls to a memoized callback", () => {
  it("uses the covered captures for a direct call in curated mode", () => {
    const result = analyze(source, "curated");
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("keeps the upstream missing dependency report", () => {
    expect(hasMissingRefresh(source, "upstream")).toBe(true);
  });

  it.each([
    [
      "a live imported dependency",
      source
        .replace('from "react";', 'from "react";\nimport { tick, setTick } from "reading-store";')
        .replace("  const refresh", "  setTick(theme);\n  const refresh")
        .replace("  useEffect", "  setTick(0);\n  useEffect")
        .replaceAll("[source, settings]", "[tick, settings]")
        .replace("makePreview(source, settings)", "makePreview(tick, settings)"),
    ],
    [
      "an earlier return with alternate hooks",
      source.replace(
        "  const retained",
        "  if (theme) { const alternate = useCallback(() => {}, [theme]); useEffect(() => alternate(), [source, alternate]); return null; }\n  const retained",
      ),
    ],
    [
      "a hoisted read before initialization",
      source
        .replace(
          "    retained.current = makePreview",
          "    readPrevious();\n    retained.current = makePreview",
        )
        .replace(
          "    retained.current.start();",
          "    function readPrevious() { retained.current.start(); }",
        ),
    ],
    [
      "a conditional hook before the effect",
      source.replace("  const retained", "  if (theme) useRef(null);\n  const retained"),
    ],
    ["an omitted memo dependency", source.replace("start();", "start(theme);")],
    [
      "an omitted effect dependency",
      source.replace("  }, [source, settings]);\n}", "  }, [source]);\n}"),
    ],
    [
      "callback identity",
      source.replace("    refresh();", "    remember(refresh);\n    refresh();"),
    ],
    [
      "a previously stored handle",
      source.replace(
        "    retained.current =",
        "    retained.current?.stop();\n    retained.current =",
      ),
    ],
    ["an escaped ref", source.replace("  const refresh", "  remember(retained);\n  const refresh")],
    [
      "a non-React memoizer",
      source.replace(
        'import { useCallback, useEffect, useRef } from "react";',
        'import { useEffect, useRef } from "react"; import { useCallback } from "./memo";',
      ),
    ],
    [
      "a replaced React provider",
      source
        .replace("import { useCallback", "import React, { useCallback")
        .replace('from "react";', 'from "react";\nReact.useCallback = substitute;'),
    ],
  ])("keeps the warning with %s", (_name, code) => {
    expect(hasMissingRefresh(code, "curated")).toBe(true);
  });
});
