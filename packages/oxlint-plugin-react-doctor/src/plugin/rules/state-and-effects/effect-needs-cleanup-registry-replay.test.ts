import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

it.each([
  ["direct", "return () => cleanups.forEach((cleanup) => cleanup());", 0],
  [
    "extracted",
    "const release = () => cleanups.forEach((cleanup) => cleanup()); return () => release();",
    0,
  ],
  [
    "single-return helper",
    "const release = () => { return cleanups.forEach((cleanup) => cleanup()); }; return () => release();",
    0,
  ],
  [
    "helper chain",
    "const replay = () => cleanups.forEach((cleanup) => cleanup()); const release = () => replay(); return () => release();",
    0,
  ],
  [
    "conditional invocation",
    "const release = () => cleanups.forEach((cleanup) => cleanup()); return () => { if (enabled) release(); };",
    1,
  ],
  [
    "uncalled helper",
    "const release = () => cleanups.forEach((cleanup) => cleanup()); return () => {};",
    1,
  ],
  [
    "shadowed helper",
    "const release = () => cleanups.forEach((cleanup) => cleanup()); return () => { const release = () => undefined; release(); };",
    1,
  ],
  [
    "replaced helper",
    "let release = () => cleanups.forEach((cleanup) => cleanup()); release = () => undefined; return () => release();",
    1,
  ],
  [
    "helper after return",
    "return () => release(); const release = () => cleanups.forEach((cleanup) => cleanup());",
    1,
  ],
  [
    "helper cycle",
    "const release = () => repeat(); const repeat = () => release(); return () => release();",
    1,
  ],
  [
    "generator helper",
    "const release = function* () { yield cleanups.forEach((cleanup) => cleanup()); }; return () => release();",
    1,
  ],
  [
    "deferred helper",
    "const release = async () => { await ready(); cleanups.forEach((cleanup) => cleanup()); }; return () => release();",
    1,
  ],
  [
    "emptied registry",
    "const release = () => { cleanups.length = 0; return cleanups.forEach((cleanup) => cleanup()); }; return () => release();",
    1,
  ],
  [
    "uncalled disposers",
    "const release = () => cleanups.forEach((cleanup) => undefined); return () => release();",
    1,
  ],
])("preserves registry replay ownership: %s", (_, release, diagnosticCount) => {
  const result = runRule(
    effectNeedsCleanup,
    `import { useEffect } from "react";
    export const Panel = ({ targets, enabled }) => {
      useEffect(() => {
        const cleanups = [];
        for (const target of targets) {
          const handler = () => undefined;
          target.addEventListener("change", handler);
          cleanups.push(() => target.removeEventListener("change", handler));
        }
        ${release}
      }, [targets, enabled]);
      return null;
    };`,
  );
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics).toHaveLength(diagnosticCount);
});

const registry = `import { useEffect } from "react";

export function TileListeners({ tiles }: { tiles: EventTarget[] }) {
  useEffect(() => {
    const disconnectors: Array<() => void> = [];
    for (const tile of tiles) {
      const onActivation = () => {};
      tile.addEventListener("activate", onActivation);
      disconnectors.push(() => tile.removeEventListener("activate", onActivation));
    }

    const disconnectTiles = () => disconnectors.forEach((disconnect) => disconnect());
    return () => disconnectTiles();
  }, [tiles]);
  return null;
}`;
const replay = "disconnectors.forEach((disconnect) => disconnect())";

describe("effect-needs-cleanup with a forwarded listener registry replay", () => {
  it.each([
    ["single helper", registry],
    [
      "block cleanup",
      registry.replace("return () => disconnectTiles();", "return () => { disconnectTiles(); };"),
    ],
    [
      "helper chain",
      registry.replace(
        "return () => disconnectTiles();",
        "const release = () => { return disconnectTiles(); }; return () => release();",
      ),
    ],
  ])("accepts a complete replay through %s", (_description, source) => {
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    [
      "conditional delegation",
      "return () => disconnectTiles();",
      "return () => { if (shouldCleanup) disconnectTiles(); };",
    ],
    [
      "conditional per-entry cleanup",
      replay,
      "disconnectors.forEach((disconnect) => { if (shouldCleanup) disconnect(); })",
    ],
    [
      "deferred per-entry cleanup",
      replay,
      "disconnectors.forEach(async (disconnect) => { await pending; disconnect(); })",
    ],
    ["deferred replay", "() => " + replay, "async () => { await pending; " + replay + "; }"],
    [
      "a shadowed disposer",
      replay,
      "disconnectors.forEach((disconnect) => { const other = () => {}; other(); })",
    ],
    [
      "throwing arguments",
      replay,
      "disconnectors.forEach((disconnect) => disconnect(maybeThrow()))",
    ],
    ["a mutable replay helper", "const disconnectTiles =", "let disconnectTiles ="],
    [
      "an escaped helper",
      "    return () => disconnectTiles();",
      "    retain(disconnectTiles); return () => disconnectTiles();",
    ],
    [
      "a mismatched registry",
      "() => " + replay,
      "() => otherRegistry.forEach((disconnect) => disconnect())",
    ],
    [
      "a registry that loses a disposer",
      "    const disconnectTiles =",
      "    disconnectors.pop(); const disconnectTiles =",
    ],
    [
      "a second opaque registration",
      "    const disconnectTiles =",
      "    disconnectors.push(userDisposer); const disconnectTiles =",
    ],
    [
      "a replaced array replay method",
      "    const disconnectors:",
      "    Array.prototype.forEach = () => {}; const disconnectors:",
    ],
    [
      "a replaced array append method",
      "    const disconnectors:",
      "    Array.prototype.push = () => 0; const disconnectors:",
    ],
    [
      "a replaced replay method accessed through an array instance",
      "    const disconnectors:",
      "    const methods = Object.getPrototypeOf([]); methods.forEach = () => {}; const disconnectors:",
    ],
    [
      "a replaced append method accessed through a destructured array prototype",
      "    const disconnectors:",
      "    const { __proto__: methods } = []; methods.push = () => 0; const disconnectors:",
    ],
    [
      "a conditional stored disposer",
      'disconnectors.push(() => tile.removeEventListener("activate", onActivation));',
      'disconnectors.push(() => { if (ready) tile.removeEventListener("activate", onActivation); });',
    ],
    [
      "an effect exit without a cleanup",
      "    const disconnectTiles =",
      "    if (shouldSkipCleanup) return; const disconnectTiles =",
    ],
  ])("keeps the warning with %s", (_description, search, replacement) => {
    const source = registry.replace(search, replacement);
    expect(source).not.toBe(registry);
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
