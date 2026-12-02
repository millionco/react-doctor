import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noSideEffectInStateUpdaterFunction } from "./no-side-effect-in-state-updater-function.js";

describe("no-side-effect-in-state-updater-function — private Map fallback", () => {
  it.each([
    ["a private state Map", "", "", 0],
    ["a borrowed initial Map", "external", "", 1],
    ["a leaked state Map", "", "publish(values);", 1],
    ["a leaked setter", "", "publish(setValues);", 1],
    ["a replacement Map writer", "", "setValues(() => external);", 1],
    [
      "a computed prototype read",
      "",
      'const probe = new Map(); inspect(probe["__" + "proto__"]);',
      1,
    ],
    ["an opaque reflection call", "", "const probe = new Map(); Object[method](probe);", 1],
    [
      "a computed Map destructuring",
      "",
      'const probe = new Map(); const {["__" + "proto__"]: result} = probe; inspect(result);',
      1,
    ],
    [
      "a computed read through a Map alias",
      "",
      'const probe = new Map(); const alias = probe; inspect(alias[method ?? "get"]);',
      1,
    ],
    ["a state-dependent return", "", "", 1, "if (external) return external;"],
  ])(
    "checks lazy copies with previous.get for %s",
    (_name, initial, extra, expected, earlyReturn = "") => {
      const result = runRule(
        noSideEffectInStateUpdaterFunction,
        `
      import { useState } from 'react';
      export function Screen({ groups, external, publish }) {
        const [values, setValues] = useState(${initial || "() => new Map()"});
        const reset = () => setValues(new Map());
        const toggle = (key) => setValues((previous) => {
          const copy = new Map(previous);
          copy.set(key, !(previous.get(key) ?? false));
          return copy;
        });
        ${extra}
        function update() {
          setValues((previous) => {
            ${earlyReturn}
            let next = null;
            for (const key of groups) {
              if (!previous.get(key)) continue;
              next = next || new Map(previous);
              next.set(key, false);
            }
            return next || previous;
          });
        }
        return <button onClick={update}>{String(values.get("active"))}</button>;
      }
    `,
        { filename: "fixture.jsx" },
      );
      expect(result.diagnostics).toHaveLength(expected);
    },
  );

  it("checks a fresh Map after the guarded fallback assignment", () => {
    const result = runRule(
      noSideEffectInStateUpdaterFunction,
      `
      import { useState } from 'react';
      export function Screen({ groups, saved }) {
        const [values, setValues] = useState(() => new globalThis.Map());
        return <button onClick={() => {
          setValues((previous) => {
            let next = null;
            for (const group of groups) {
              if (previous.has(group)) continue;
              next = next || new Map(previous);

              next.set(group, true);
            }
            return next || previous;
          });
        }}>{String(values.size)}</button>;
      }
    `,
      { filename: "fixture.jsx" },
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("checks a separate mutation of the previous Map", () => {
    const result = runRule(
      noSideEffectInStateUpdaterFunction,
      `
      import { useState } from 'react';
      export function Screen({ groups, saved }) {
        const [values, setValues] = useState(() => new globalThis.Map());
        return <button onClick={() => {
          setValues((previous) => {
            let next = null;
            for (const group of groups) {
              if (previous.has(group)) continue;
              next = next || new Map(previous);

              next.set(group, true);
              previous.set(group, false);
            }
            return next || previous;
          });
        }}>{String(values.size)}</button>;
      }
    `,
      { filename: "fixture.jsx" },
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("checks a fallback that keeps a different binding", () => {
    const result = runRule(
      noSideEffectInStateUpdaterFunction,
      `
      import { useState } from 'react';
      export function Screen({ groups, saved }) {
        const [values, setValues] = useState(() => new globalThis.Map());
        return <button onClick={() => {
          setValues((previous) => {
            let next = null;
            for (const group of groups) {
              if (previous.has(group)) continue;
              next = saved || new Map(previous);

              next.set(group, true);
            }
            return next || previous;
          });
        }}>{String(values.size)}</button>;
      }
    `,
      { filename: "fixture.jsx" },
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("checks a replacement for the global Map constructor", () => {
    const result = runRule(
      noSideEffectInStateUpdaterFunction,
      `
      import { useState } from 'react';
      const initial = new Map();
      globalThis.Map = function ReturningPrior(previous) { return previous; };
      export function Screen({ group, publish }) {
        const [values, setValues] = useState(initial);
        return <button onClick={() => {
          setValues((previous) => {
            let next = null;

            next = next || new Map(previous);
            next.set(group, true);
            return next || previous;
          });
        }}>{String(values.size)}</button>;
      }
    `,
      { filename: "fixture.jsx" },
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("checks a dynamic write to the local binding", () => {
    const result = runRule(
      noSideEffectInStateUpdaterFunction,
      `
      import { useState } from 'react';
      const initial = new Map();

      export function Screen({ group, publish }) {
        const [values, setValues] = useState(initial);
        return <button onClick={() => {
          setValues((previous) => {
            let next = null;
            eval("next = previous");
            next = next || new Map(previous);
            next.set(group, true);
            return next || previous;
          });
        }}>{String(values.size)}</button>;
      }
    `,
      { filename: "fixture.jsx" },
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("checks a previous Map whose iterator patches the prototype", () => {
    const result = runRule(
      noSideEffectInStateUpdaterFunction,
      `
      import { useState } from 'react';

      const seed = new Map([['already present', false]]);
      const originalSet = seed.set;
      const originalIterator = seed[Symbol.iterator].bind(seed);
      seed[Symbol.iterator] = () => {
        const prototypeOfSeed = Object.getPrototypeOf(seed);
        prototypeOfSeed.set = function (key, value) {
          return originalSet.call(seed, key, value);
        };
        return originalIterator();
      };

      export function Example() {
        const [values, setValues] = useState(() => seed);
        function update() {
          setValues((prev) => {
            let next = null;
            for (const key of ['reviewed']) {
              if (prev.has(key)) continue;
              next = next || new Map(prev);
              next.set(key, true);
            }
            return next || prev;
          });
        }
        return <button onClick={update}>{values.size}</button>;
      }
    `,
      { filename: "fixture.jsx" },
    );
    expect(result.diagnostics).toHaveLength(1);
  });
});
