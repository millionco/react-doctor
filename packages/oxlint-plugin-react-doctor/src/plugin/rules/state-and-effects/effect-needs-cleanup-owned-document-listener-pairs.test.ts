import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `
import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
function DragHandle() {
  const mounted = useRef(false);
  const listeners = useRef(null);
  const stop = () => {
    const active = listeners.current;
    if (!active) return;
    document.removeEventListener("mousemove", active.move);
    document.removeEventListener("mouseup", active.up);
    listeners.current = null;
  };
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop();
    };
  }, []);
  const start = () => {
    const onMove = (event) => recordPosition(event.clientX);
    const onUp = () => stop();
    stop();
    if (!mounted.current) return;
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    listeners.current = {move: onMove, up: onUp};
  };
  return <button onMouseDown={start}>Resize</button>;
}
const root = createRoot(container);
root.render(<DragHandle />);
`;

const firstRegistration = '    document.addEventListener("mousemove", onMove);';
const lastRegistration = '    document.addEventListener("mouseup", onUp);';
const startBinding = "  const start = () => {";
const mountedGuard = "    if (!mounted.current) return;";
const boundary = "    stop();\n" + mountedGuard + "\n" + firstRegistration;
const clear = "    listeners.current = null;";

describe.each(["curated", "upstream"] as const)(
  "owned document listener pairs in %s mode",
  (mode) => {
    const analyze = (source: string) =>
      runRule(effectNeedsCleanup, source, {
        filename: "/project/src/DragHandle.tsx",
        includeLocations: true,
        settings: { "react-doctor": { portedRuleMode: mode } },
      });

    it("accepts a matched pair stored after both registrations", () => {
      expect(analyze(fixture).diagnostics).toEqual([]);
    });

    it("accepts either removal order and a positive guard", () => {
      const source = fixture.replace(
        /    if \(!active\) return;\n([^]+?)    listeners.current = null;/,
        `    if (active) {
      document.removeEventListener("mouseup", active.up);
      document.removeEventListener("mousemove", active.move);
      listeners.current = null;
    }`,
      );
      expect(analyze(source).diagnostics).toEqual([]);
    });

    it("accepts a passive lifetime effect and a callback shared with its caller", () => {
      const source = fixture
        .replaceAll("useLayoutEffect", "useEffect")
        .replace("  return <button", "  retain(start);\n  return <button");
      expect(analyze(source).diagnostics).toEqual([]);
    });

    it("accepts a getter and a callback before the final release and mounted check", () => {
      const source = fixture.replace(
        startBinding,
        startBinding + "\n    beforeRegister();\n    const offset = event.clientX;",
      );
      expect(analyze(source).diagnostics).toEqual([]);
    });

    it.each([
      [
        "no replacement cleanup",
        fixture.replace(boundary, mountedGuard + "\n" + firstRegistration),
      ],
      ["no mounted check", fixture.replace(mountedGuard, "")],
      ["an alternate JSX factory", "/** @jsx customFactory */\n" + fixture],
      [
        "a getter after replacement",
        fixture.replace(
          boundary,
          "    stop();\n    const offset = event.clientX;\n" +
            mountedGuard +
            "\n" +
            firstRegistration,
        ),
      ],
      [
        "a callback after the mounted check",
        fixture.replace(mountedGuard, mountedGuard + "\n    beforeRegister();"),
      ],
      [
        "setup that waits before cleanup",
        fixture.replace(startBinding, "  const start = async () => {\n    await ready;"),
      ],
      [
        "an opaque callback between registrations",
        fixture.replace(firstRegistration, firstRegistration + "\n    notify();"),
      ],
      [
        "an opaque callback before storing",
        fixture.replace(lastRegistration, lastRegistration + "\n    notify();"),
      ],
      [
        "a ref cleared before removing the pair",
        fixture
          .replace(clear, "")
          .replace("    if (!active) return;", "    if (!active) return;\n" + clear),
      ],
      ["a callback during release", fixture.replace(clear, clear + "\n    notify();")],
      [
        "a wrong event",
        fixture.replace('removeEventListener("mouseup"', 'removeEventListener("mousedown"'),
      ],
      [
        "a wrong handler",
        fixture.replace(
          'removeEventListener("mouseup", active.up)',
          'removeEventListener("mouseup", active.move)',
        ),
      ],
      ["a wrong capture flag", fixture.replace("active.up);", "active.up, true);")],
      [
        "an alias of document",
        fixture + "\nconst alias = document; alias.addEventListener = replacement;",
      ],
      [
        "an alias through document.body",
        fixture +
          "\nconst alias = document.body.ownerDocument; alias.addEventListener = replacement;",
      ],
      [
        "a replaced document reached through a DOM target",
        fixture.replace(
          startBinding,
          "  const start = (event) => {\n    const root = event.currentTarget.getRootNode();\n    root.addEventListener = replacement;",
        ),
      ],
      [
        "a replaced listener method on an alias parameter",
        fixture.replace(
          startBinding,
          "  const start = (root) => {\n    root.addEventListener = replacement;",
        ),
      ],
      [
        "a computed write on an unresolved receiver",
        fixture.replace(startBinding, "  const start = (root) => {\n    root[key] = replacement;"),
      ],
      [
        "a hook aliased from a mutable React object",
        fixture.replace(
          'import { useLayoutEffect, useRef } from "react";',
          'import React, { useRef } from "react"; React.useLayoutEffect = (run) => { run(); }; const useLayoutEffect = React.useLayoutEffect;',
        ),
      ],
      [
        "a named import paired with a React namespace mutation",
        fixture.replace(
          'import { useLayoutEffect, useRef } from "react";',
          'import React, { useLayoutEffect, useRef } from "react"; React.useLayoutEffect = (run) => { run(); };',
        ),
      ],
      [
        "a changed native prototype",
        fixture + "\nEventTarget.prototype.addEventListener = replacement;",
      ],
      [
        "an escaped listener record",
        fixture.replace("  return <button", "  publish(listeners);\n  return <button"),
      ],
      [
        "an escaped mounted flag",
        fixture.replace("  return <button", "  publish(mounted);\n  return <button"),
      ],
      [
        "a mounted flag modified by a different callback",
        fixture.replace(
          "  return <button",
          "  const enable = () => { mounted.current = true; };\n  return <button",
        ),
      ],
      [
        "a layout effect that never invalidates the mounted flag",
        fixture.replace("      mounted.current = false;", ""),
      ],
      [
        "a layout effect that invalidates the flag on a condition",
        fixture.replace(
          "      mounted.current = false;",
          "      if (hasChildren) mounted.current = false;",
        ),
      ],
      [
        "a direct component invocation can share hook slots",
        fixture +
          "\nfunction Shell({ swap }) { if (!swap) return DragHandle(); useRef(false); const other = useRef(null); other.current = null; useLayoutEffect(() => {}, []); return null; }",
      ],
      [
        "a publicly exported component",
        fixture.replace("function DragHandle", "export function DragHandle"),
      ],
      ["an element that exposes its component type", fixture + "\nconsume((<DragHandle />).type);"],
      [
        "an unverified root factory",
        fixture.replace('from "react-dom/client"', 'from "./renderer"'),
      ],
      ["an exposed renderer", fixture + "\nconsume(root);"],
      ["a component passed to an opaque caller", fixture + "\nshare(DragHandle);"],
      [
        "a conditional hook slot",
        fixture.replace("  const listeners", "  if (shouldShift) useRef(null);\n  const listeners"),
      ],
      [
        "a conditional cleanup hook",
        fixture.replace("  useLayoutEffect", "  if (enabled) useLayoutEffect"),
      ],
      ["a changed cleanup function", fixture.replace("      stop();", "      unrelatedCleanup();")],
      [
        "an independently imported layout hook",
        fixture.replace(
          'import { useLayoutEffect, useRef } from "react";',
          'import { useRef } from "react"; import { useLayoutEffect } from "./custom";',
        ),
      ],
    ])("retains the registration warning for %s", (_label, source) => {
      const result = analyze(source);
      expect(result.parseErrors).toEqual([]);
      expect(
        result.diagnostics.some((diagnostic) => diagnostic.message.includes("addEventListener")),
      ).toBe(true);
    });
  },
);
