import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { collectCrossFileDependencyProbes } from "../../cross-file-dependencies.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { noAdjustStateOnPropChange } from "./no-adjust-state-on-prop-change.js";

const source = `import { useCallback, useEffect, useState } from "react";
export function Measure({ size }: { size: number }) {
  const [left, setLeft] = useState<number | null>(null);
  const [top, setTop] = useState<number | null>(null);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const bind = useCallback((element: HTMLDivElement | null) => { setNode(element); }, []);
  useEffect(() => {
    if (node?.offsetParent) {
      const { offsetLeft, offsetTop } = node;
      setLeft(offsetLeft + size / 2);
      setTop(offsetTop + size / 2);
    } else {
      setLeft(null);
      setTop(null);
    }
  }, [size, node]);
  return <section><div ref={bind} />{left !== null && top !== null && <span style={{ left, top }} />}</section>;
}`;

const fixture = (
  run: (lint: (input: string) => number[], path: string, directory: string) => void,
) => {
  const directory = mkdtempSync(join(tmpdir(), "rd-native-offset-"));
  const path = join(directory, "Measure.tsx");
  const lint = (input: string): number[] => {
    writeFileSync(path, input);
    const result = runRule(noAdjustStateOnPropChange, input, {
      filename: path,
      includeLocations: true,
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics.map(({ line }) => line!);
  };
  try {
    run(lint, path, directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
};

describe("null resets for native offset measurements", () => {
  it("recognizes native measurement and native ref detachment", () => {
    fixture((lint) => {
      expect(lint(source)).toEqual([]);
      expect(lint(source.replace("ref={bind}", "ref={size > 0 ? bind : null}"))).toEqual([]);
      expect(lint(source)).toEqual([]);
    });
  });

  it("reports null resets without a paired native offset read", () => {
    fixture((lint) => {
      const control = source
        .replace("offsetLeft + size / 2", "size")
        .replace("offsetTop + size / 2", "size");
      expect(lint(control)).toEqual([13, 14]);
      expect(lint(source.replace("offsetTop + size / 2", "size"))).toEqual([14]);
    });
  });

  it.each([
    [
      "a transformed ref value",
      source.replace("setNode(element)", "setNode(readUserValue(element))"),
    ],
    ["an unknown component ref", source.replace("<div ref={bind} />", "<Other ref={bind} />")],
    [
      "an escaped callback",
      source.replace("  useEffect(() => {", "  remember(bind); useEffect(() => {"),
    ],
    [
      "an arbitrary prop object",
      source
        .replace(
          "{ size }: { size: number }",
          "{ size, value }: { size: number; value: HTMLDivElement | null }",
        )
        .replace(
          "const [node, setNode] = useState<HTMLDivElement | null>(null);",
          "const node = value;",
        )
        .replace("<div ref={bind} />", "<div />"),
    ],
  ])("retains both warnings for %s with a warm check", (_name, opposition) => {
    fixture((lint) => {
      expect(lint(source)).toEqual([]);
      expect(lint(opposition)).toEqual([13, 14]);
      expect(lint(opposition)).toEqual([13, 14]);
    });
  });

  it("rechecks provider-sensitive candidates across scans", () => {
    fixture((lint, path, directory) => {
      expect(lint(source)).toEqual([]);
      const probe = () =>
        collectCrossFileDependencyProbes({
          absoluteFilePath: path,
          sourceText: source,
          ruleIds: ["no-adjust-state-on-prop-change"],
        });
      expect(probe()).toBeNull();
      writeFileSync(
        join(directory, "package.json"),
        '{"dependencies":{"react":"npm:preact@10.26.0"}}',
      );
      resetFilesystemCaches();
      expect(lint(source)).toEqual([13, 14]);
      expect(probe()).toBeNull();
    });
  });
});
