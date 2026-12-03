import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { jsAsyncReduceWithoutAwaitedAcc } from "./js-async-reduce-without-awaited-acc.js";

describe("js-async-reduce-without-awaited-acc", () => {
  it("flags async reduce that never awaits the accumulator", () => {
    const code = `
      const build = async (items) =>
        items.reduce(async (acc, item) => {
          acc[item.id] = await getItem(item);
          return acc;
        }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("acc");
  });

  it("regression: diagnostic message never suggests `const <param> = await <param>` (SyntaxError shape)", () => {
    // `const acc = await acc;` redeclares the parameter `acc` in the same
    // scope, which is a SyntaxError. The message must suggest either
    // bare reassignment (`acc = await acc;`) or restructuring with a
    // distinct previous-param name.
    const code = `
      items.reduce(async (acc, item) => {
        acc[item.id] = await load(item);
        return acc;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
    // Precise TDZ shape: `const acc = await acc;` followed by `;` or boundary.
    expect(result.diagnostics[0].message).not.toMatch(/const acc = await acc[;,\s]/);
  });

  it("regression: restructure suggestion uses a distinct previous-param when accumulator is already named `previous`", () => {
    // The previous fix hardcoded "previous" as the alt-param. If the
    // user's accumulator is also named `previous`, the suggestion
    // collapses back into a `const previous = await previous;` TDZ
    // ReferenceError. The detector must pick a non-colliding name.
    const code = `
      items.reduce(async (previous, item) => {
        previous[item.id] = await load(item);
        return previous;
      }, Promise.resolve({}));
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
    // The precise TDZ shape is `const previous = await previous;` (followed
    // by `;` or `,`/` ...`). The suggestion must use a distinct alt-name.
    expect(result.diagnostics[0].message).not.toMatch(/const previous = await previous[;,\s]/);
  });

  it("regression: restructure suggestion uses a distinct previous-param when accumulator is named `prev`", () => {
    const code = `
      items.reduce(async (prev, item) => {
        prev[item.id] = await load(item);
        return prev;
      }, Promise.resolve({}));
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).not.toMatch(/const prev = await prev[;,\s]/);
  });

  it("flags async function-expression reducer that never awaits acc", () => {
    const code = `
      items.reduce(async function (acc, item) {
        const value = await fetchItem(item);
        acc.push(value);
        return acc;
      }, []);
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags async reduce with a different accumulator name (totals)", () => {
    const code = `
      items.reduce(async (totals, item) => {
        totals[item.key] = await load(item);
        return totals;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("totals");
  });

  it("flags async reduceRight that never awaits acc", () => {
    const code = `
      items.reduceRight(async (acc, item) => {
        const value = await load(item);
        acc.push(value);
        return acc;
      }, []);
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does NOT flag when the accumulator is awaited (canonical correct shape)", () => {
    const code = `
      async function buildObject(items) {
        return items.reduce(async (promise, item) => {
          const obj = await promise;
          obj[item.id] = await getItem(item);
          return obj;
        }, Promise.resolve({}));
      }
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    [
      "leading-const-alias",
      0,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = previous;
    const values = await pending;
    values.push(await read(item));
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "wrapped-const-alias",
      0,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = (previous as Promise<number[]>);
    const values = (await (pending as Promise<number[]>));
    values.push(await read(item));
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "direct-await",
      0,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const values = await previous;
    values.push(await read(item));
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "reassigned-alias",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    let pending = previous;
    pending = Promise.resolve<number[]>([]);
    const values = await pending;
    values.push(await read(item));
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "other-promise",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = Promise.resolve<number[]>([]);
    const values = await pending;
    values.push(await read(item));
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "shadowed-alias",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = previous;
    {
      const pending = Promise.resolve<number[]>([]);
      const values = await pending;
      values.push(await read(item));
      return values;
    }
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "conditionally-awaited-alias",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = previous;
    const values = enabled ? await pending : [];
    values.push(await read(item));
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "alias-only-awaited-by-nested-callback",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = previous;
    const settle = async () => await pending;
    void settle();
    return [await read(item)];
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "original-promise-still-used-after-await",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = previous;
    const values = await pending;
    Object.assign(previous, { newValue: await read(item) });
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
    [
      "extra-declarator-before-await",
      1,
      `
export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
  items.reduce(async (previous, item) => {
    const pending = previous, values = [await read(item)];
    const settled = await pending;
    return values;
  }, Promise.resolve<number[]>([]));
    `,
    ],
  ] as const)("handles %s", (_name, expectedCount, code) => {
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expectedCount);
  });

  it.each([
    [
      "two const aliases",
      "reduce",
      "const observed = previous; const pending = observed;",
      "await pending",
      0,
    ],
    [
      "three const aliases",
      "reduceRight",
      "const observed = previous; const pending = observed; const task = pending;",
      "await task",
      0,
    ],
    [
      "TypeScript casts",
      "reduce",
      "const observed = previous; const pending = (observed as Promise<number[]>);",
      "await (pending as Promise<number[]>)",
      0,
    ],
    [
      "wrong value",
      "reduce",
      "const observed = previous; const pending = read(item);",
      "await pending",
      1,
    ],
    [
      "mutable alias",
      "reduce",
      "const observed = previous; let pending = observed; pending = read(item);",
      "await pending",
      1,
    ],
    [
      "property read",
      "reduce",
      "const observed = previous; const { pending } = observed;",
      "await pending",
      1,
    ],
    [
      "conditionally awaited",
      "reduce",
      "const observed = previous; const pending = observed;",
      "enabled ? await pending : []",
      1,
    ],
    [
      "work before await",
      "reduce",
      "const observed = previous; const pending = observed; pending.push(await read(item));",
      "await pending",
      1,
    ],
  ] as const)("handles %s in a leading alias chain", (_name, method, header, resolution, count) => {
    const result = runRule(
      jsAsyncReduceWithoutAwaitedAcc,
      `
      export const collect = (items: string[], read: (item: string) => Promise<number>, enabled: boolean) =>
        items.${method}(async (previous, item) => {
          ${header}
          const settled = ${resolution};
          settled.push(await read(item));
          return settled;
        }, Promise.resolve<number[]>([]));
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(count);
  });

  it.each([
    ["implicit accumulator read", "arguments[0].push(item);", 1],
    ["implicit accumulator alias", "const task = arguments[0]; task.push(item);", 1],
    [
      "implicit accumulator captured by an arrow",
      "const task = () => arguments[0]; task().push(item);",
      1,
    ],
    ["computed argument index", "observe(arguments[index]);", 1],
    ["whole arguments read", "observe(arguments);", 1],
    ["later argument as receiver", "(arguments[1])();", 1],
    ["later argument as optional receiver", "arguments[1]?.();", 1],
    ["later argument as tag receiver", "arguments[1]`text`;", 1],
    ["later argument deleted", "delete arguments[1];", 1],
    ["direct eval", 'eval("pending");', 1],
    ["nested direct eval", 'function inspect() { return eval("pending"); } inspect();', 1],
    ["argument count", "observe(arguments.length);", 0],
    ["later argument read", 'observe(arguments[1], arguments["2"]);', 0],
    ["unrelated property name", "observe(item.arguments);", 0],
    [
      "nested function's own arguments",
      "function inspect(value) { return arguments[0]; } observe(inspect(item));",
      0,
    ],
    ["local arguments shadow", "{ const arguments = [item]; observe(arguments[0]); }", 0],
  ] as const)("handles %s with a leading multi-hop alias", (_name, observation, count) => {
    const result = runRule(
      jsAsyncReduceWithoutAwaitedAcc,
      `
      const collect = (items, read) =>
        items.reduce(async function (previous, item) {
          const observed = previous;
          const pending = observed;
          const settled = await pending;
          ${observation}
          settled.push(await read(item));
          return settled;
        }, Promise.resolve([]));
    `,
      { filename: "script.js" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(count);
  });

  it("preserves a one-hop alias when the reducer's arguments are observed", () => {
    const result = runRule(
      jsAsyncReduceWithoutAwaitedAcc,
      `
      items.reduce(async function (previous, item) {
        const observed = previous;
        const settled = await observed;
        observe(arguments[0]);
        settled.push(await read(item));
        return settled;
      }, Promise.resolve([]));
    `,
      { filename: "script.js" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("allows an arrow reducer to reference its enclosing function's arguments", () => {
    const result = runRule(
      jsAsyncReduceWithoutAwaitedAcc,
      `
      function collect(items, read) {
        return items.reduce(async (previous, item) => {
          const observed = previous;
          const pending = observed;
          const settled = await pending;
          observe(arguments[0]);
          settled.push(await read(item));
          return settled;
        }, Promise.resolve([]));
      }
    `,
      { filename: "script.js" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does NOT flag when accumulator is awaited even if the alias is reassigned", () => {
    const code = `
      items.reduce(async (acc, item) => {
        acc = await acc;
        acc[item.id] = await getItem(item);
        return acc;
      }, Promise.resolve({}));
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does NOT flag a sync reducer (no async keyword)", () => {
    const code = `
      items.reduce((acc, item) => {
        acc[item.id] = item.value;
        return acc;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does NOT flag an async reducer that does no awaits at all", () => {
    const code = `
      items.reduce(async (acc, item) => {
        acc[item.id] = item.value;
        return acc;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags destructured ArrayPattern accumulator with awaits", () => {
    const code = `
      items.reduce(async ([sum, count], item) => {
        const value = await load(item);
        return [sum + value, count + 1];
      }, [0, 0]);
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("destructures its accumulator");
  });

  it("flags destructured ObjectPattern accumulator with awaits", () => {
    const code = `
      items.reduce(async ({ totals }, item) => {
        totals[item.id] = await load(item);
        return { totals };
      }, { totals: {} });
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags destructured accumulator with default value", () => {
    const code = `
      items.reduce(async ({ totals = {} } = {}, item) => {
        totals[item.id] = await load(item);
        return { totals };
      }, undefined);
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does NOT flag destructured accumulator in a sync reducer", () => {
    const code = `
      items.reduce(([sum, count], item) => {
        return [sum + item.value, count + 1];
      }, [0, 0]);
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does NOT flag awaits inside a nested function (different async context)", () => {
    const code = `
      items.reduce(async (acc, item) => {
        const acc2 = await acc;
        const inner = async () => await something();
        await inner();
        acc2[item.id] = item.value;
        return acc2;
      }, Promise.resolve({}));
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does NOT flag reduce that correctly awaits acc on a non-array receiver", () => {
    // v1 doesn't distinguish Array.prototype.reduce from custom
    // .reduce APIs; any callsite that correctly awaits the
    // accumulator is silent.
    const code = `
      stream.reduce(async (acc, x) => {
        const v = await acc;
        v.push(x);
        return v;
      }, Promise.resolve([]));
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags computed string-literal accessor (items['reduce'])", () => {
    const code = `
      items["reduce"](async (acc, item) => {
        acc[item.id] = await load(item);
        return acc;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags computed string-literal accessor for reduceRight", () => {
    const code = `
      items["reduceRight"](async (acc, item) => {
        acc[item.id] = await load(item);
        return acc;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does NOT flag dynamic computed accessor (items[methodName])", () => {
    // Dynamic property paths are unknown — too easy to false-positive.
    // Only string-literal computed accessors are recognized.
    const code = `
      const methodName = "reduce";
      items[methodName](async (acc, item) => {
        acc[item.id] = await load(item);
        return acc;
      }, {});
    `;
    const result = runRule(jsAsyncReduceWithoutAwaitedAcc, code);
    expect(result.diagnostics).toHaveLength(0);
  });
});
