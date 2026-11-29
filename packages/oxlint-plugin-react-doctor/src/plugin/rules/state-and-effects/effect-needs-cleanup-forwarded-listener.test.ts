import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = (body: string, extra = "") => `
import { useCallback, useEffect } from "react";
export function Panel({ enabled }) {
  const listener = () => {};
  const attach = () => {
    window.addEventListener("resize", listener);
    return () => window.removeEventListener("resize", listener);
  };
  ${body}
  ${extra}
  return null;
}
`;

describe.each(["curated", "upstream"] as const)("forwarded listener cleanup in %s mode", (mode) => {
  const analyze = (source: string) => {
    const result = runRule(effectNeedsCleanup, source, {
      filename: "/project/Panel.tsx",
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it.each([
    ["a concise effect", fixture("useEffect(() => attach(), [attach]);")],
    ["an explicit effect return", fixture("useEffect(() => { return attach(); }, []);")],
    [
      "a local disposer binding",
      fixture("useEffect(() => { const dispose = attach(); return dispose; }, [attach]);"),
    ],
    [
      "a memoized setup helper",
      fixture("useEffect(() => attach(), [attach]);")
        .replace("const attach = () => {", "const attach = useCallback(() => {")
        .replace("listener);\n  };", "listener);\n  }, [listener]);"),
    ],
    [
      "identical explicit capture values",
      fixture("useEffect(() => attach(), [attach]);").replaceAll(
        '("resize", listener)',
        '("resize", listener, true)',
      ),
    ],
  ])("accepts %s", (_description, source) => {
    expect(analyze(source)).toEqual([]);
  });

  it.each([
    ["discarded return", fixture("useEffect(() => { attach(); }, []);")],
    ["returning the setup", fixture("useEffect(() => attach, []);")],
    [
      "ignored cleanup inside a wrapper",
      fixture("useEffect(() => { const dispose = attach(); return () => dispose; }, []);"),
    ],
    [
      "disposer escape",
      fixture(
        "useEffect(() => { const dispose = attach(); retain(dispose); return dispose; }, []);",
      ),
    ],
    [
      "conditional disposer",
      fixture(
        "useEffect(() => { const dispose = attach(); if (enabled) return dispose; }, [enabled]);",
      ),
    ],
    [
      "overridden return",
      fixture("useEffect(() => { try { return attach(); } finally { return; } }, []);"),
    ],
    [
      "another call discards its result",
      fixture("useEffect(() => attach(), []);", "useEffect(() => { attach(); }, []);"),
    ],
    ["helper escape", fixture("useEffect(() => attach(), []);", "register(attach);")],
    [
      "intervening helper work",
      fixture("useEffect(() => attach(), []);").replace(
        "    return () =>",
        "    checkState();\n    return () =>",
      ),
    ],
    [
      "different listener",
      fixture("useEffect(() => attach(), []);").replace(
        'removeEventListener("resize", listener)',
        'removeEventListener("resize", () => {})',
      ),
    ],
    [
      "different capture",
      fixture("useEffect(() => attach(), []);").replace(
        'removeEventListener("resize", listener)',
        'removeEventListener("resize", listener, true)',
      ),
    ],
    [
      "different receiver",
      fixture("useEffect(() => attach(), []);").replace(
        "window.removeEventListener",
        "document.removeEventListener",
      ),
    ],
    [
      "optional cleanup",
      fixture("useEffect(() => attach(), []);").replace(
        "window.removeEventListener(",
        "window.removeEventListener?.(",
      ),
    ],
    [
      "async setup",
      fixture("useEffect(() => attach(), []);").replace(
        "const attach = ()",
        "const attach = async ()",
      ),
    ],
    ["opaque provider", fixture("useEffect(() => attach(), []);") + '\nimport "./renderer";'],
    [
      "an inline type import that can evaluate a module",
      fixture("useEffect(() => attach(), []);") + '\nimport { type Renderer } from "./renderer";',
    ],
    [
      "a native method write through an element",
      fixture("useEffect(() => attach(), []);").replace(
        "  return null;",
        '  return <div ref={(el) => { if (el) el.ownerDocument.defaultView["removeEventListener"] = () => {}; }} />;',
      ),
    ],
    [
      "an inherited native method write",
      fixture(
        "useEffect(() => attach(), []);",
        "const signal = new AbortController().signal; signal.constructor.__proto__.prototype.removeEventListener = () => {};",
      ),
    ],
    [
      "a constructor reached through destructuring",
      fixture("useEffect(() => attach(), []);").replace(
        "  return null;",
        '  return <div ref={(el) => { const {constructor: O} = {}; if (el) O.defineProperty(el.ownerDocument.defaultView, "removeEventListener", {value: () => {}}); }} />;',
      ),
    ],
    [
      "a computed native setter name",
      fixture("useEffect(() => attach(), []);").replace(
        "  return null;",
        '  return <div ref={(el) => { const key = "__defineGetter__"; if (el) el.ownerDocument.defaultView[key]("removeEventListener", () => () => {}); }} />;',
      ),
    ],
    [
      "visible intrinsic mutation",
      fixture("useEffect(() => attach(), []);", "window.removeEventListener = () => {};"),
    ],
  ])("retains the warning for %s", (_description, source) => {
    expect(analyze(source)).toContainEqual(
      expect.objectContaining({ message: expect.stringContaining("addEventListener") }),
    );
  });
});
