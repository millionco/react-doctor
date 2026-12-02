import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noLoadingFlagResetOutsideFinally } from "./no-loading-flag-reset-outside-finally.js";

describe("closed Promise.allSettled array evaluation", () => {
  it.each([
    {
      name: "native Promise factories",
      outside: "",
      before: "",
      after: "",
      task: 'Promise.allSettled([Promise.resolve(42), Promise.reject("unavailable")])',
      diagnostics: 0,
    },
    {
      name: "a static bracket spelling of allSettled",
      outside: "",
      before: "",
      after: "",
      task: 'Promise["allSettled"]([Promise.reject("unavailable")])',
      diagnostics: 0,
    },
    {
      name: "a static template key for allSettled",
      outside: "",
      before: "",
      after: "",
      task: 'Promise[`allSettled`]([(async () => "ready")()])',
      diagnostics: 0,
    },
    {
      name: "a computed allSettled call with only scalar inputs",
      outside: "",
      before: "",
      after: "",
      task: 'Promise["allSettled"]([42])',
      diagnostics: 0,
    },
    {
      name: "a dynamic combinator key",
      outside: "",
      before: 'const method = Math.random() > 0.5 ? "allSettled" : "all";',
      after: "",
      task: "Promise[method]([Promise.reject(42)])",
      diagnostics: 1,
    },
    {
      name: "a replacement of the computed allSettled method",
      outside: "",
      before: 'Promise["allSettled"] = () => Promise.reject("stopped");',
      after: "",
      task: 'Promise["allSettled"]([42])',
      diagnostics: 1,
    },
    {
      name: "a shadowed Promise with a bracket call",
      outside: 'const Promise = { allSettled: async () => { throw "stopped"; } };',
      before: "",
      after: "",
      task: 'Promise["allSettled"]([42])',
      diagnostics: 1,
    },
    {
      name: "an extra argument on the computed allSettled path",
      outside: "",
      before: "",
      after: "",
      task: 'Promise["allSettled"]([42], fail())',
      diagnostics: 1,
    },
    {
      name: "a replaced iterator on the computed allSettled path",
      outside: "",
      before: 'Array.prototype[Symbol.iterator] = () => { throw "stopped"; };',
      after: "",
      task: 'Promise["allSettled"]([42])',
      diagnostics: 1,
    },
    {
      name: "native Promise.resolve without an argument",
      outside: "",
      before: "",
      after: "",
      task: "Promise.allSettled([Promise.resolve()])",
      diagnostics: 0,
    },
    {
      name: "an inline async function with a primitive result",
      outside: "",
      before: "",
      after: "",
      task: 'Promise.allSettled([(async () => "ready")()])',
      diagnostics: 0,
    },
    {
      name: "an inline async function with a primitive rejection",
      outside: "",
      before: "",
      after: "",
      task: 'Promise.allSettled([(async () => { throw "unavailable"; })()])',
      diagnostics: 0,
    },
    {
      name: "an initialized private async task",
      outside: "",
      before: "const getReady = async () => 42;",
      after: "",
      task: "Promise.allSettled([getReady()])",
      diagnostics: 0,
    },
    {
      name: "a native Promise factory among other scalar values",
      outside: "",
      before: "",
      after: "",
      task: 'Promise.allSettled([Promise.resolve(true), 42, null, "ready"])',
      diagnostics: 0,
    },
    {
      name: "a factory that can throw while producing the argument",
      outside: "",
      before: "",
      after: "",
      task: "Promise.allSettled([getTask()])",
      diagnostics: 1,
    },
    {
      name: "a getter that can throw before the combinator runs",
      outside: 'const value = { get current() { throw "missing"; } };',
      before: "",
      after: "",
      task: "Promise.allSettled([Promise.resolve(value.current)])",
      diagnostics: 1,
    },
    {
      name: "a visible replacement of Promise.resolve",
      outside: "",
      before: 'Promise.resolve = () => { throw "stopped"; };',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a replacement through the Promise prototype",
      outside: "",
      before: 'const prototype = Promise.prototype; prototype.then = () => { throw "stopped"; };',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a replaced array iterator",
      outside: "",
      before: 'Array.prototype[Symbol.iterator] = () => { throw "stopped"; };',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a replaced iterator reached through a literal",
      outside: "",
      before: 'Object.getPrototypeOf([])[Symbol.iterator] = () => { throw "stopped"; };',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a result array that can reject on fulfillment",
      outside: "",
      before: 'Object.defineProperty(Object.prototype, "then", { get() { throw "stopped"; } });',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a const async task invoked before initialization",
      outside: "",
      before: "",
      after: "const getReady = async () => 42;",
      task: "Promise.allSettled([getReady()])",
      diagnostics: 1,
    },
    {
      name: "a mutable local task binding",
      outside: "",
      before: 'let getReady = async () => 42; getReady = () => { throw "stopped"; };',
      after: "",
      task: "Promise.allSettled([getReady()])",
      diagnostics: 1,
    },
    {
      name: "an async input mutating a built-in before it returns",
      outside: "",
      before: "",
      after: "",
      task: 'Promise.allSettled([(async () => { Promise.resolve = () => { throw "stopped"; }; return 1; })()])',
      diagnostics: 1,
    },
    {
      name: "an additional argument that can throw",
      outside: "",
      before: "",
      after: "",
      task: "Promise.allSettled([Promise.resolve(1)], fail())",
      diagnostics: 1,
    },
    {
      name: "an unproven iterable spread",
      outside: "",
      before: "",
      after: "",
      task: "Promise.allSettled([Promise.resolve(1), ...getTasks()])",
      diagnostics: 1,
    },
    {
      name: "a resolution argument with an executable getter",
      outside: "",
      before: "",
      after: "",
      task: 'Promise.allSettled([Promise.resolve({ get then() { Array.prototype[Symbol.iterator] = () => { throw "stopped"; }; } })])',
      diagnostics: 1,
    },
    {
      name: "an async task that evaluates an opaque exception expression",
      outside: "",
      before: "const getReady = async () => { throw String(cause); };",
      after: "",
      task: "Promise.allSettled([getReady()])",
      diagnostics: 1,
    },
    {
      name: "a destructured Promise prototype",
      outside: "",
      before:
        'const { __proto__: prototype } = Promise.resolve(); prototype.then = () => { throw "stopped"; };',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a destructured array prototype that changes settlement",
      outside: "",
      before:
        'const { __proto__: prototype } = []; prototype.then = (_resolve, reject) => reject("stopped");',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "a prototype reached through a destructured constructor",
      outside: "",
      before:
        'const { constructor: ObjectType } = {}; const { prototype } = ObjectType; ObjectType.defineProperty(prototype, "then", { get() { throw "stopped"; } });',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
    {
      name: "an assignment pattern exposing the array prototype",
      outside: "",
      before:
        'let prototype; ({ "__proto__": prototype } = []); prototype.then = (_resolve, reject) => reject("stopped");',
      after: "",
      task: "Promise.allSettled([Promise.resolve(42)])",
      diagnostics: 1,
    },
  ])("checks $name", ({ outside, before, after, task, diagnostics }) => {
    const source = `import { useState } from "react";
      ${outside}
      export function Panel() {
        const [loading, setLoading] = useState(false);
        const run = async () => {
          setLoading(true);
          ${before}
          await ${task};
          setLoading(false);
          ${after}
        };
        return <button disabled={loading} onClick={run}>Refresh</button>;
      }`;
    const result = runRule(noLoadingFlagResetOutsideFinally, source, { forceJsx: true });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(diagnostics);
  });
});

describe("an immediately awaited private Promise.allSettled input array", () => {
  const nativeTasks = 'const tasks = [Promise.resolve(42), Promise.reject("unavailable")];';

  it.each([
    {
      name: "stock Promise factories",
      body: nativeTasks + " await Promise.allSettled(tasks);",
      diagnostics: 0,
    },
    {
      name: "closed local async tasks",
      body: 'const read = async () => 42; const tasks = [read(), (async () => { throw "unavailable"; })()]; await Promise.allSettled(tasks);',
      diagnostics: 0,
    },
    {
      name: "a quoted allSettled member",
      body: nativeTasks + ' await Promise["allSettled"](tasks);',
      diagnostics: 0,
    },
    {
      name: "a static template allSettled member",
      body: nativeTasks + " await Promise[`allSettled`](tasks);",
      diagnostics: 0,
    },
    {
      name: "creation and await inside the same try region",
      body:
        "try { " +
        nativeTasks +
        " await Promise.allSettled(tasks); } catch (error) { throw error; }",
      diagnostics: 0,
    },
    {
      name: "a synchronous task factory",
      body: "const tasks = [createTask()]; await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "an unproved task constructor",
      body: "const tasks = [new WorkItem()]; await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "an array observed before the await",
      body: nativeTasks + " observe(tasks); await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "a separate await between creation and consumption",
      body: nativeTasks + " await pause(); await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "a shared iterator",
      body:
        nativeTasks +
        " const iterator = tasks.values(); iterator.next(); await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "an initializer outside the try region",
      body:
        nativeTasks + " try { await Promise.allSettled(tasks); } catch (error) { throw error; }",
      diagnostics: 1,
    },
    {
      name: "an inline type import with possible runtime module effects",
      prefix: 'import { type Limits } from "./other.js";',
      body: nativeTasks + " await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "an inline type re-export with possible runtime module effects",
      prefix: 'export { type Limits } from "./other.js";',
      body: nativeTasks + " await Promise.allSettled(tasks);",
      diagnostics: 1,
    },
    {
      name: "an erased declaration-level type import",
      prefix: 'import type { Limits } from "./other.js";',
      body: nativeTasks + " await Promise.allSettled(tasks);",
      diagnostics: 0,
    },
    {
      name: "an erased declaration-level type re-export",
      prefix: 'export type { Limits } from "./other.js";',
      body: nativeTasks + " await Promise.allSettled(tasks);",
      diagnostics: 0,
    },
    {
      name: "the already admitted React module as an inline type dependency",
      prefix: 'import { type ReactNode } from "react";',
      body: nativeTasks + " await Promise.allSettled(tasks);",
      diagnostics: 0,
    },
    {
      name: "an existing finally reset",
      body: "try { const tasks = [createTask()]; await Promise.allSettled(tasks); } finally { setLoading(false); }",
      diagnostics: 0,
    },
  ])("checks $name", ({ body, diagnostics, prefix = "" }) => {
    const source = `import { useState } from "react";
      ${prefix}
      export const Panel = () => {
        const [loading, setLoading] = useState(false);
        const run = async () => {
          setLoading(true);
          ${body}
          setLoading(false);
        };
        return <button disabled={loading} onClick={run}>Refresh</button>;
      };`;
    const result = runRule(noLoadingFlagResetOutsideFinally, source, { forceJsx: true });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(diagnostics);
  });
});
