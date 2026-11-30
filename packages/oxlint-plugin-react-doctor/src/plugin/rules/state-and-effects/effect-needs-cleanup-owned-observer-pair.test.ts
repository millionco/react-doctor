import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const ownedObservers = `import { useEffect, useRef } from "react";

export function Tray({ revision }: { revision: number }) {
  const trayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = trayRef.current;
    if (!panel) return;

    const sizeObserver = new ResizeObserver(() => {});
    const watchTiles = () => {
      for (const tile of panel.children) sizeObserver.observe(tile);
    };
    watchTiles();

    const childObserver = new MutationObserver(() => {
      watchTiles();
    });
    childObserver.observe(panel, { childList: true, subtree: false });
    return () => {
      childObserver.disconnect();
      sizeObserver.disconnect();
    };
  }, [revision]);

  return <div ref={trayRef}><section>{revision}</section></div>;
}`;

const blockMutationCallback = "() => {\n      watchTiles();\n    }";

describe("effect-needs-cleanup with observers that share a local registration helper", () => {
  it("recognizes both disconnects after setup and native mutation delivery", () => {
    const result = runRule(effectNeedsCleanup, ownedObservers);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(["() => watchTiles()", "() => (watchTiles())"])(
    "recognizes a concise native mutation callback %s",
    (callback) => {
      const source = ownedObservers.replace(blockMutationCallback, callback);
      expect(source).not.toBe(ownedObservers);
      const result = runRule(effectNeedsCleanup, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it.each([blockMutationCallback, "() => watchTiles()"])(
    "recognizes cleanup with inline data attributes and callback %s",
    (callback) => {
      const source = ownedObservers
        .replace(blockMutationCallback, callback)
        .replace(
          "<div ref=",
          '<div id="tray" tabIndex={0} {...{"data-tray": "compact", "data-open": true}} {...{"data-count": 2, "data-empty": null}} ref=',
        );
      const result = runRule(effectNeedsCleanup, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it.each([
    '{ is: "custom-tray" }',
    "{ ref: anotherRef }",
    '{ get "data-tray"() { return readTray(); } }',
    '{ ["data-tray"]: "compact" }',
    '{ "data-tray": readTray() }',
    '{ "data-tray": /compact/ }',
    '{ "data-tray": 10n }',
    '{ ...attributes, "data-tray": "compact" }',
  ])("keeps the warning with an unproven inline spread %s", (attributes) => {
    const source = ownedObservers
      .replace(blockMutationCallback, "() => watchTiles()")
      .replace("<div ref=", "<div {..." + attributes + "} ref=");
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the warning when an imported wrapper owns a block callback with inline data attributes", () => {
    const source = ownedObservers
      .replace(
        'import { useEffect, useRef } from "react";',
        'import { useRef } from "react";\nimport { useIsomorphicLayoutEffect } from "./wrapper";',
      )
      .replace("  useEffect(", "  useIsomorphicLayoutEffect(")
      .replace("<div ref=", '<div {...{"data-tray": "compact"}} ref=');
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the warning when a sibling event handler can retain the observed element", () => {
    const source = ownedObservers.replace(
      "<div ref=",
      '<div {...{"data-tray": "compact"}} onClick={(event) => retain(event.currentTarget)} ref=',
    );
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the warning when an inline data spread follows the ref", () => {
    const source = ownedObservers.replace(
      "ref={trayRef}>",
      'ref={trayRef} {...{"data-tray": "compact"}}>',
    );
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each(["null", "undefined", "void 0"])(
    "recognizes a concise callback with inert scoped resource %s",
    (resource) => {
      const source = ownedObservers
        .replace("    const panel =", `    using release = ${resource};\n    const panel =`)
        .replace(blockMutationCallback, "() => watchTiles()");
      const result = runRule(effectNeedsCleanup, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it("keeps the concise warning when an imported wrapper owns the effect", () => {
    const source = ownedObservers
      .replace(
        'import { useEffect, useRef } from "react";',
        'import { useRef } from "react";\nimport { useIsomorphicLayoutEffect } from "./wrapper";',
      )
      .replace("  useEffect(", "  useIsomorphicLayoutEffect(")
      .replace(blockMutationCallback, "() => watchTiles()");
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the warning when a CommonJS React default can replace the named effect", () => {
    const source = ownedObservers
      .replace("import { useEffect", "import React, { useEffect")
      .replace("export function Tray", "React.useEffect = anotherEffect;\nexport function Tray")
      .replace(blockMutationCallback, "() => watchTiles()");
    expect(runRule(effectNeedsCleanup, source).diagnostics).toHaveLength(1);
  });

  it("recognizes either order of paired disconnects", () => {
    const source = ownedObservers.replace(
      "childObserver.disconnect();\n      sizeObserver.disconnect();",
      "sizeObserver.disconnect();\n      childObserver.disconnect();",
    );
    expect(runRule(effectNeedsCleanup, source).diagnostics).toEqual([]);
  });

  it.each([
    ["customized built-in element", "<div ref=", '<div is="custom-tray" ref='],
    ["spread with unknown element attributes", "<div ref=", "<div {...attributes} ref="],
    [
      "custom JSX factory",
      "import { useEffect",
      "/** @jsx createOtherElement */\nimport { useEffect",
    ],
    [
      "a replaced disconnect method",
      "export function",
      "MutationObserver.prototype.disconnect = () => {};\nexport function",
    ],
    [
      "an escaped native constructor",
      "export function",
      "registerObserver(MutationObserver);\nexport function",
    ],
    [
      "a registration options getter",
      "childList: true",
      "get childList() { beforeRegister(); return true; }",
    ],
    [
      "throwing work before cleanup registration",
      "    return () => {",
      "    validateSetup();\n    return () => {",
    ],
    [
      "reentrant work before observing",
      "      watchTiles();",
      "      beforeDelivery();\n      watchTiles();",
    ],
    [
      "an escaping registration helper",
      "    watchTiles();",
      "    retain(watchTiles);\n    watchTiles();",
    ],
    [
      "a concise callback with work before the refresh",
      blockMutationCallback,
      "() => (beforeDelivery(), watchTiles())",
    ],
    [
      "a concise callback without a guaranteed refresh",
      blockMutationCallback,
      "() => revision && watchTiles()",
    ],
    [
      "a disposable resource that can throw before React receives cleanup",
      "    const panel =",
      "    using release = acquire();\n    const panel =",
    ],
    [
      "a throwing default parameter on the returned cleanup",
      "    return () => {",
      "    return (_unused = resolveCleanup()) => {",
    ],
    ["missing mutation observer cleanup", "      childObserver.disconnect();\n", ""],
    ["missing resize observer cleanup", "      sizeObserver.disconnect();\n", ""],
    [
      "potentially interrupted cleanup",
      "      sizeObserver.disconnect();",
      "      afterMutationCleanup();\n      sizeObserver.disconnect();",
    ],
  ])("keeps the warning with %s", (_description, search, replacement) => {
    const source = ownedObservers.replace(search, replacement);
    expect(source).not.toBe(ownedObservers);
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(
      result.diagnostics.some((diagnostic) =>
        diagnostic.message.includes("`observe` creates a subscription"),
      ),
    ).toBe(true);
  });
});
