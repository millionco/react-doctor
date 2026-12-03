import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noEffectEventInDeps } from "./no-effect-event-in-deps.js";

const runTsx = (code: string) => runRule(noEffectEventInDeps, code, { filename: "fixture.tsx" });

describe("no-effect-event-in-deps — regressions: same-named non-React useEffectEvent", () => {
  it("does not flag a useEffectEvent imported from a non-React package listed in deps", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      import { useEffectEvent } from "@rocket.chat/fuselage-hooks";
      const MyComponent = ({ value }) => {
        const onTick = useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags React's useEffectEvent listed in deps", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      const MyComponent = ({ value }) => {
        const onTick = useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      'Listing "onTick" in the deps defeats useEffectEvent — Effect Events are non-reactive and must be omitted from deps.',
    );
  });

  it("does not flag a useEffectEvent polyfill DEFINED in the same module listed in deps (its result is a stable callback)", () => {
    const result = runTsx(`
      import { useCallback, useEffect, useRef } from "react";
      const useEffectEvent = (callback) => {
        const ref = useRef(callback);
        ref.current = callback;
        return useCallback((...args) => ref.current(...args), []);
      };
      const MyComponent = ({ value }) => {
        const onTick = useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a bare/unimported useEffectEvent listed in deps (parity)", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      const MyComponent = ({ value }) => {
        const onTick = useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  // fuzz edge-case wave: the polyfill origin spelled as a member access —
  // `Utils.useEffectEvent(...)` through a namespace imported from a
  // non-React package returns a stable callback just like the named import.
  it("does not flag a namespace-imported polyfill (FloatingUI.useEffectEvent) listed in deps", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      import * as FloatingUI from "@floating-ui/react/utils";
      const MyComponent = ({ value }) => {
        const onTick = FloatingUI.useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a lowercase namespace polyfill (utils.useEffectEvent) listed in deps", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      import * as utils from "@floating-ui/react/utils";
      const MyComponent = ({ value }) => {
        const onTick = utils.useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags React.useEffectEvent through the React namespace listed in deps", () => {
    const result = runTsx(`
      import * as React from "react";
      const MyComponent = ({ value }) => {
        const onTick = React.useEffectEvent(() => value);
        React.useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a hoisted function-declaration polyfill defined BELOW the component", () => {
    const result = runTsx(`
      import { useCallback, useEffect, useRef } from "react";
      const MyComponent = ({ value }) => {
        const onTick = useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
      function useEffectEvent(callback) {
        const ref = useRef(callback);
        ref.current = callback;
        return useCallback((...args) => ref.current(...args), []);
      }
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a component-local shadow even when React's useEffectEvent is imported", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      import { makePolyfill } from "./make-polyfill";
      const MyComponent = ({ value }) => {
        const useEffectEvent = makePolyfill();
        const onTick = useEffectEvent(() => value);
        useEffect(() => { onTick(); }, [onTick]);
        return null;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });
});

describe("no-effect-event-in-deps binding identity", () => {
  it("allows a shadowed callback in an unconditional block", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      function Panel({ onSelection }) {
        const onCommit = useEffectEvent(() => recordSelection());
        useEffect(() => onCommit(), []);
        {
          const onCommit = onSelection;
          useEffect(() => onCommit(), [onCommit]);
        }
        return null;
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("reports the captured Effect Event and accepts a nested prop of the same name", () => {
    const result = runRule(
      noEffectEventInDeps,
      `
      import { useEffect, useEffectEvent } from "react";
      function Panel() {
        const onCommit = useEffectEvent(() => recordSelection());
        function CapturingPanel() {
          useEffect(() => onCommit(), [onCommit]);
          return null;
        }
        function PropPanel({ onCommit }) {
          useEffect(() => onCommit(), [onCommit]);
          return null;
        }
        return null;
      }
    `,
      { filename: "fixture.tsx", includeLocations: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ line }) => line)).toEqual([6]);
  });

  it("retains warnings for distinct nested Effect Events of the same name", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      function Panel() {
        const onCommit = useEffectEvent(() => recordSelection());
        useEffect(() => onCommit(), [onCommit]);
        function Child() {
          const onCommit = useEffectEvent(() => recordChildSelection());
          useEffect(() => onCommit(), [onCommit]);
          return null;
        }
        return null;
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(2);
  });

  it("keeps the warning when TypeScript shares a name with the runtime binding", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      function Panel() {
        const onCommit = useEffectEvent(() => recordSelection());
        type onCommit = () => void;
        useEffect(() => onCommit(), [onCommit]);
        return null;
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("resolves repeated var declarations to the same runtime binding", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      function Panel() {
        var onCommit = useEffectEvent(() => recordSelection());
        {
          var onCommit;
        }
        useEffect(() => onCommit(), [onCommit]);
        return null;
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("replacing an Effect Event dependency before the hook", () => {
  it.each([
    ["a module callback", "stored = noop;", "useEffect(() => stored(), [stored]);", 0],
    ["an inline ordinary function", "stored = () => 1;", "useEffect(() => stored(), [stored]);", 0],
    [
      "a useMemo dependency",
      "stored = noop;",
      "const sampled = useMemo(() => stored, [stored]);",
      0,
    ],
    ["no replacement", "", "useEffect(() => stored(), [stored]);", 1],
    [
      "an optional replacement",
      "if (enabled) stored = noop;",
      "useEffect(() => stored(), [stored]);",
      1,
    ],
    [
      "an opaque returned value",
      "stored = pick(stored);",
      "useEffect(() => stored(), [stored]);",
      1,
    ],
    ["a late replacement", "", "useEffect(() => stored(), [stored]); stored = noop;", 1],
    ["a logical write", "stored ||= noop;", "useEffect(() => stored(), [stored]);", 1],
    [
      "a second destructuring write",
      "const original = stored; stored = noop; [stored] = [original];",
      "useEffect(() => stored(), [stored]);",
      1,
    ],
    [
      "a second loop-target write",
      "const original = stored; stored = noop; for (stored of [original]) {}",
      "useEffect(() => stored(), [stored]);",
      1,
    ],
    [
      "a shadow of the ordinary callback",
      "const noop = stored; stored = noop;",
      "useEffect(() => stored(), [stored]);",
      1,
    ],
    [
      "a shadow of the Effect Event binding",
      "{ let stored = noop; stored = noop; }",
      "useEffect(() => stored(), [stored]);",
      1,
    ],
  ])("handles %s", (_name, replacement, hook, expected) => {
    const result = runTsx(`
      import { useEffect, useEffectEvent, useMemo } from "react";
      const noop = () => 0;
      export function Panel({ enabled, pick }) {
        let stored = useEffectEvent(() => Number(enabled));
        ${replacement}
        ${hook}
        return <div />;
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("replacement callable storage", () => {
  it("preserves the warning for a directly exported callable that CommonJS can replace", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      export const fallback = () => {};
      export function Panel() {
        let stored = useEffectEvent(() => {});
        exports.fallback = stored;
        stored = fallback;
        useEffect(() => stored(), [stored]);
        return null;
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("preserves the warning for a TypeScript namespace-exported callable", () => {
    const result = runTsx(`
      import { useEffect, useEffectEvent } from "react";
      namespace Components {
        export const fallback = () => {};
        export function Panel() {
          let stored = useEffectEvent(() => {});
          (Components as any).fallback = stored;
          stored = fallback;
          useEffect(() => stored(), [stored]);
          return null;
        }
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
