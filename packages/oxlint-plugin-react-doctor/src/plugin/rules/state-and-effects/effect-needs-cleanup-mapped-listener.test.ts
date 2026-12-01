import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `import { useEffect } from "react";

export function Panel() {
  useEffect(() => {
    const events = ["resize", "orientationchange"];
    const listener = () => {};
    const disposers = events.map((event) => {
      window.addEventListener(event, listener);
      return () => window.removeEventListener(event, listener);
    });
    return () => disposers.forEach((dispose) => dispose());
  }, []);
  return null;
}
`;

describe.each(["curated", "upstream"] as const)(
  "mapped native listener cleanup in %s mode",
  (mode) => {
    const analyze = (source: string) => {
      const result = runRule(effectNeedsCleanup, source, {
        filename: "/project/Panel.tsx",
        settings: { "react-doctor": { portedRuleMode: mode } },
      });
      expect(result.parseErrors).toEqual([]);
      return result.diagnostics;
    };

    it.each([
      ["a local event array", fixture],
      [
        "an inline event array",
        fixture
          .replace('    const events = ["resize", "orientationchange"];\n', "")
          .replace("events.map", '["resize", "orientationchange"].map'),
      ],
      [
        "duplicate native registration identities",
        fixture.replace('"orientationchange"', '"resize"'),
      ],
      [
        "a typed literal array and mapper parameter",
        fixture
          .replace(
            'const events = ["resize", "orientationchange"];',
            'const events = ["resize", "orientationchange"] as const;',
          )
          .replace("events.map((event) =>", "events.map((event: string) =>"),
      ],
      [
        "an early return before any registration",
        fixture.replace("    const disposers", "    if (disabled) return;\n    const disposers"),
      ],
      ["document listeners", fixture.replaceAll("window.", "document.")],
      [
        "matching boolean capture",
        fixture.replaceAll("(event, listener)", "(event, listener, true)"),
      ],
      [
        "a direct block-bodied replay",
        fixture.replace("forEach((dispose) => dispose())", "forEach((dispose) => { dispose(); })"),
      ],
    ])("accepts %s", (_name, source) => {
      expect(analyze(source)).toEqual([]);
    });

    it.each([
      [
        "an empty input outside the proof",
        fixture.replace('["resize", "orientationchange"]', "[]"),
      ],
      [
        "a discarded disposer",
        fixture.replace(
          "      return () => window.removeEventListener",
          '      if (event === "resize") return;\n      return () => window.removeEventListener',
        ),
      ],
      [
        "an early return after registration",
        fixture.replace(
          "    return () => disposers",
          "    if (disabled) return;\n    return () => disposers",
        ),
      ],
      [
        "a scope disposer that can throw before React receives cleanup",
        fixture.replace(
          "    const disposers",
          "    using resource = createDisposable();\n    const disposers",
        ),
      ],
      [
        "an unknown input asserted as a tuple",
        fixture.replace(
          '["resize", "orientationchange"]',
          'props.events as readonly ["resize", "orientationchange"]',
        ),
      ],
      [
        "an unknown target asserted as Window",
        fixture.replaceAll("window.", "(props.target as Window)."),
      ],
      ["an empty cleanup traversal", fixture.replace("disposers.forEach", "[].forEach")],
      [
        "a skipped cleanup callback",
        fixture.replace("(dispose) => dispose()", "(dispose) => dispose"),
      ],
      [
        "conditional cleanup",
        fixture.replace("(dispose) => dispose()", "(dispose) => { if (keepListeners) dispose(); }"),
      ],
      [
        "an escaped input",
        fixture.replace("    const disposers", "    publish(events);\n    const disposers"),
      ],
      [
        "an input alias",
        fixture.replace(
          "    const disposers = events.map",
          "    const alias = events;\n    const disposers = alias.map",
        ),
      ],
      [
        "a lost cleanup after an escaped result",
        fixture.replace(
          "    return () => disposers",
          "    publish(disposers);\n    return () => disposers",
        ),
      ],
      [
        "a removed disposer",
        fixture.replace(
          "    return () => disposers",
          "    disposers.pop();\n    return () => disposers",
        ),
      ],
      [
        "a replaced disposer entry",
        fixture.replace(
          "    return () => disposers",
          "    disposers[0] = () => {};\n    return () => disposers",
        ),
      ],
      [
        "a replaced cleanup method on the result",
        fixture.replace(
          "    return () => disposers",
          "    disposers.forEach = () => {};\n    return () => disposers",
        ),
      ],
      [
        "an aliased result that drops cleanups",
        fixture.replace(
          "    return () => disposers",
          "    const alias = disposers; alias.length = 0;\n    return () => disposers",
        ),
      ],
      ["an opaque receiver", fixture.replaceAll("window.", "props.target.")],
      [
        "a different target",
        fixture.replace("window.removeEventListener", "document.removeEventListener"),
      ],
      [
        "a different listener",
        fixture.replace(
          "removeEventListener(event, listener)",
          "removeEventListener(event, () => {})",
        ),
      ],
      [
        "a listener binding replaced during mapping",
        fixture
          .replace("const listener", "let listener")
          .replace("      return () =>", "      listener = () => {};\n      return () =>"),
      ],
      [
        "a different event",
        fixture.replace(
          "removeEventListener(event, listener)",
          'removeEventListener("other", listener)',
        ),
      ],
      [
        "a mutable event parameter",
        fixture.replace("      return () =>", '      event = "other";\n      return () =>'),
      ],
      [
        "different capture",
        fixture.replace(
          "removeEventListener(event, listener)",
          "removeEventListener(event, listener, true)",
        ),
      ],
      [
        "asymmetric capture on a duplicate event",
        fixture
          .replace('"orientationchange"', '"resize"')
          .replace(
            "window.addEventListener(event, listener)",
            "window.addEventListener(event, listener, true)",
          ),
      ],
      [
        "an unknown capture option",
        fixture.replaceAll("(event, listener)", "(event, listener, options)"),
      ],
      [
        "a replaced Array iterator",
        fixture.replace(
          "export function Panel()",
          "Array.prototype.forEach = () => {};\nexport function Panel()",
        ),
      ],
      [
        "an overridden map that fails to retain disposers",
        fixture.replace(
          "export function Panel()",
          "Array.prototype.map = function (visit) { this.forEach(visit); return []; };\nexport function Panel()",
        ),
      ],
      [
        "a replaced DOM method through an alias",
        fixture.replace(
          "return null;",
          'return <div ref={(node) => { if (node) node.ownerDocument.defaultView["removeEventListener"] = () => {}; }} />;',
        ),
      ],
    ])("keeps the warning for %s", (_name, source) => {
      expect(analyze(source)).toContainEqual(
        expect.objectContaining({ message: expect.stringContaining("addEventListener") }),
      );
    });
  },
);
