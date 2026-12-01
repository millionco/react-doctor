import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `
import { useCallback, useEffect, useState } from "react";

const listeners = new Set<(reading: number) => void>();
const stream = {
  addListener(listener: (reading: number) => void) {
    listeners.add(listener);
  },
  removeListener(listener: (reading: number) => void) {
    listeners.delete(listener);
  },
};

export function deliverReading(reading: number) {
  for (const listener of listeners) listener(reading);
}

function useReading(enabled: boolean) {
  const [reading, setReading] = useState(0);
  const receive = useCallback((next: number) => {
    setReading(next);
  }, []);
  useEffect(() => {
    if (enabled) stream.addListener(receive);
    return () => {
      if (enabled) stream.removeListener(receive);
    };
  }, [enabled, receive]);
  return reading;
}
`;

const guardedAdd = "if (enabled) stream.addListener(receive);";
const guardedRemove = "if (enabled) stream.removeListener(receive);";

describe.each(["curated", "upstream"] as const)(
  "matched memoized unary listeners in %s",
  (mode) => {
    const analyze = (source: string) =>
      runRule(effectNeedsCleanup, source, {
        filename: "/project/src/use-reading.ts",
        settings: { "react-doctor": { portedRuleMode: mode } },
      });

    it.each([
      ["the same immutable condition", fixture],
      ["an unconditional pair", fixture.replaceAll("if (enabled) stream.", "stream.")],
      [
        "a memoized expression callback",
        fixture.replace("{\n    setReading(next);\n  }", "setReading(next)"),
      ],
      ["an explicit memo dependency", fixture.replace("}, []);", "}, [enabled]);")],
    ])("accepts %s", (_label, source) => {
      const result = analyze(source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it.each([
      ["a different receiver", fixture.replace("stream.removeListener", "other.removeListener")],
      ["a different callback", fixture.replace("removeListener(receive)", "removeListener(other)")],
      [
        "a different guard",
        fixture.replace(guardedRemove, "if (!enabled) stream.removeListener(receive);"),
      ],
      [
        "a release without the same guard",
        fixture.replace(guardedRemove, "stream.removeListener(receive);"),
      ],
      [
        "a two-argument removal",
        fixture.replace("removeListener(receive)", "removeListener(receive, meta)"),
      ],
      [
        "a receiver aliased to an opaque call",
        fixture.replace(guardedAdd, "publish(stream);\n    " + guardedAdd),
      ],
      [
        "replaced receiver methods",
        fixture.replace(guardedAdd, "stream.removeListener = other;\n    " + guardedAdd),
      ],
      [
        "a reassignable callback",
        fixture
          .replace("const receive", "let receive")
          .replace(guardedAdd, "receive = other;\n    " + guardedAdd),
      ],
      [
        "an opaque receiver",
        fixture.replace(/const stream = \{[\s\S]*?\n\};/, "const stream = getReadingStream();"),
      ],
      [
        "a provider that replaces its own remover",
        fixture.replace(
          "listeners.add(listener);",
          "listeners.add(listener); this.removeListener = () => {};",
        ),
      ],
      [
        "a provider that can throw after retaining a listener",
        fixture.replace("listeners.add(listener);", "listeners.add(listener); throw new Error();"),
      ],
      [
        "an escaped collection",
        fixture.replace(
          "export function deliverReading",
          "publish(listeners);\nexport function deliverReading",
        ),
      ],
      [
        "a supplied Set constructor",
        fixture.replace(
          "const listeners =",
          "import { Set } from './collections';\nconst listeners =",
        ),
      ],
      [
        "a visible mutation of the Set prototype",
        fixture.replace(
          "const listeners =",
          "Set.prototype.delete = alternate;\nconst listeners =",
        ),
      ],
      [
        "a mutation through the browser realm",
        fixture.replace(
          "const listeners =",
          "document.defaultView.Set.prototype.delete = alternate;\nconst listeners =",
        ),
      ],
      [
        "a different tracked collection",
        fixture
          .replace("const stream =", "const otherListeners = new Set();\nconst stream =")
          .replace("listeners.delete(listener)", "otherListeners.delete(listener)"),
      ],
      [
        "a remover that deletes a different value",
        fixture.replace("listeners.delete(listener)", "listeners.delete(other)"),
      ],
      [
        "a condition overwritten during the effect",
        fixture.replace(guardedAdd, guardedAdd + "\n    enabled = false;"),
      ],
      [
        "a callback from a different module",
        fixture.replace(
          'import { useCallback, useEffect, useState } from "react";',
          'import { useEffect, useState } from "react"; import { useCallback } from "./memo";',
        ),
      ],
      [
        "an overridden React callback provider",
        fixture
          .replace("import { useCallback", "import React, { useCallback")
          .replace('from "react";', 'from "react";\nReact.useCallback = alternate;'),
      ],
      [
        "an opaque receiver passed to the hook",
        fixture
          .replace(/const stream = \{[\s\S]*?\n\};/, "")
          .replace("useReading(enabled: boolean)", "useReading(enabled: boolean, stream: any)"),
      ],
    ])("keeps the warning for %s", (_label, source) => {
      const result = analyze(source);
      expect(result.parseErrors).toEqual([]);
      expect(
        result.diagnostics.some((diagnostic) => diagnostic.message.includes("addListener")),
      ).toBe(true);
    });
  },
);
