import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

describe("undefined fallback in native timeout cleanup", () => {
  const sourceWithCleanup = (effect: string, prelude = "") => `
    import { useEffect } from "react";
    ${prelude}

    function Timer({ onTick, enabled, other }) {
      useEffect(() => {
        ${effect}
      }, [onTick, enabled, other]);
      return null;
    }
  `;

  it.each(["clearTimeout", "window.clearTimeout", 'globalThis["clearTimeout"]'])(
    "recognizes direct cleanup with %s",
    (clearer) => {
      const result = runRule(
        effectNeedsCleanup,
        sourceWithCleanup(`
          const handle = setTimeout(onTick, 100);
          return () => ${clearer}(handle ?? undefined);
        `),
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it.each([
    "const host = { scheduler: globalThis }; host.scheduler.clearTimeout = () => {};",
    "[globalThis.clearTimeout] = [() => {}];",
  ])("preserves the warning when the global clearer is replaced", (prelude) => {
    const result = runRule(
      effectNeedsCleanup,
      sourceWithCleanup(
        `
        const handle = setTimeout(onTick, 100);
        return () => clearTimeout(handle ?? undefined);
      `,
        prelude,
      ),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "return () => clearTimeout(other ?? undefined);",
    "return () => { if (enabled) clearTimeout(handle ?? undefined); };",
    "return async () => { await Promise.resolve(); clearTimeout(handle ?? undefined); };",
    "return () => { if (enabled) throw new Error(); clearTimeout(handle ?? undefined); };",
    "return () => { queueMicrotask(() => clearTimeout(handle ?? undefined)); };",
    "return () => { const clearTimeout = () => {}; clearTimeout(handle ?? undefined); };",
    "return () => { globalThis.clearTimeout = () => {}; clearTimeout(handle ?? undefined); };",
    "if (enabled) return; return () => clearTimeout(handle ?? undefined);",
  ])("preserves the warning for %s", (cleanup) => {
    const result = runRule(
      effectNeedsCleanup,
      sourceWithCleanup(`const handle = setTimeout(onTick, 100); ${cleanup}`),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("setTimeout");
  });
});

const refTimeoutSource = (
  setup = "",
  cleanup = "clearTimeout(pending.current ?? undefined);",
  wrapper = "",
) => `
  import { useEffect, useRef } from "react";
  ${wrapper}
  export function SearchPanel({ update, enabled }) {
    const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastRequest = useRef<AbortController | null>(null);
    useEffect(() => {
      if (!enabled) return;
      if (pending.current) clearTimeout(pending.current);
      if (lastRequest.current) lastRequest.current.abort();
      const request = new AbortController();
      lastRequest.current = request;
      pending.current = setTimeout(() => update(request.signal), 300);
      ${setup}
      return () => { ${cleanup} };
    }, [update, enabled]);
    return null;
  }
`;

describe("undefined fallback for a private timeout ref", () => {
  it.each(["curated", "upstream"] as const)(
    "recognizes the synchronous native cleanup in %s mode",
    (mode) => {
      const source = refTimeoutSource(
        "",
        "request.abort(); clearTimeout(pending.current ?? undefined);",
        "const focusLater = () => { window.requestAnimationFrame(() => focusInput()); };",
      );
      const result = runRule(effectNeedsCleanup, source, {
        settings: { "react-doctor": { portedRuleMode: mode } },
      });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it("recognizes cleanup with no abort call", () => {
    const result = runRule(effectNeedsCleanup, refTimeoutSource());
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ["an overwritten ref", refTimeoutSource("pending.current = null;")],
    ["a nonempty initial timer ref", refTimeoutSource().replace(">(null);", ">(olderTimer);")],
    [
      "an observed window result",
      refTimeoutSource(
        "",
        "clearTimeout(pending.current ?? undefined);",
        "const popup = window.open(href);",
      ),
    ],
    [
      "a separate document window receiver",
      refTimeoutSource(
        "",
        "clearTimeout(pending.current ?? undefined);",
        "const realm = document.defaultView; if (realm) realm.clearTimeout = customClearer;",
      ),
    ],
    [
      "document access through an opaque property",
      refTimeoutSource(
        "",
        "clearTimeout(pending.current ?? undefined);",
        "const realm = document[realmName];",
      ),
    ],
    [
      "a replaced React ref hook",
      refTimeoutSource()
        .replace(
          'import { useEffect, useRef } from "react";',
          'import React, { useEffect } from "react"; React.useRef = otherRef;',
        )
        .replaceAll(" = useRef<", " = React.useRef<"),
    ],
    ["an escaping ref", refTimeoutSource("attach(pending);")],
    ["a different handle", refTimeoutSource("", "clearTimeout(other.current ?? undefined);")],
    ["a nontrivial fallback", refTimeoutSource("", "clearTimeout(pending.current ?? other);")],
    [
      "a cleanup that can skip the clear",
      refTimeoutSource("", "if (!enabled) return; clearTimeout(pending.current ?? undefined);"),
    ],
    [
      "a signal that can run another callback before the clear",
      refTimeoutSource(
        "request.signal.addEventListener('abort', onAbort);",
        "request.abort(); clearTimeout(pending.current ?? undefined);",
      ),
    ],
    [
      "a controller with a replaced abort method",
      refTimeoutSource(
        "",
        "request.abort(); clearTimeout(pending.current ?? undefined);",
        "const other = new AbortController(); Object.getPrototypeOf(other).abort = fail;",
      ),
    ],
    [
      "a replaced native scheduler",
      refTimeoutSource(
        "",
        "clearTimeout(pending.current ?? undefined);",
        "globalThis.setTimeout = customScheduler;",
      ),
    ],
    [
      "a replaced native clearer",
      refTimeoutSource(
        "",
        "clearTimeout(pending.current ?? undefined);",
        "globalThis.clearTimeout = customClearer;",
      ),
    ],
    [
      "an asynchronous setup with a ref",
      refTimeoutSource().replace("useEffect(() => {", "useEffect(async () => {"),
    ],
    [
      "an asynchronous setup with a local handle",
      "import { useEffect } from 'react'; useEffect(async () => { const handle = setTimeout(work, 250); return () => clearTimeout(handle ?? undefined); }, []);",
    ],
  ])("preserves the warning for %s", (_, source) => {
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.some(({ message }) => message.includes("setTimeout"))).toBe(true);
  });
});
