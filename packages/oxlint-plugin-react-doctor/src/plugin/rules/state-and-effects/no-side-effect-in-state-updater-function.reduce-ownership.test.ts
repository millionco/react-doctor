import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noSideEffectInStateUpdaterFunction } from "./no-side-effect-in-state-updater-function.js";

const localReduce = `
  import { useState } from "react";

  export function Counters() {
    const [values, setValues] = useState<Record<string, number>>({ count: 0 });
    return <button onClick={() => setValues(previous => {
      const edits = [{ key: "count", amount: 2 }];
      const result = edits.reduce<Record<string, number>>((draft, edit) => {
        draft[edit.key] = edit.amount;
        return draft;
      }, { count: 0, spare: 0 });
      result.spare = 3;
      return result;
    })}>{values.count}</button>;
  }
`;

const localReduceRight = localReduce.replace(".reduce<", ".reduceRight<");

const cases = [
  { name: "own-key literal seed", source: localReduce, keep: 0 },
  {
    name: "null prototype literal seed",
    source: localReduce.replace("{ count: 0, spare: 0 }", "{ __proto__: null }"),
    keep: 0,
  },
  {
    name: "inline literal receiver",
    source: localReduce
      .replace('const edits = [{ key: "count", amount: 2 }];', "")
      .replace("edits.reduce", '[{ key: "count", amount: 2 }].reduce'),
    keep: 0,
  },
  {
    name: "type-only unrelated module",
    source: localReduce.replace(
      "export function",
      'import type { Rates } from "settings"; export function',
    ),
    keep: 0,
  },
  {
    name: "immovable plain seed key",
    source: localReduce.replace("{ count: 0, spare: 0 }", "{}"),
    keep: 2,
  },
  {
    name: "unknown reducer receiver",
    source: localReduce.replace('[{ key: "count", amount: 2 }]', "previous.edits"),
    keep: 1,
  },
  {
    name: "previous value as seed",
    source: localReduce.replace("{ count: 0, spare: 0 }", "previous"),
    keep: 2,
  },
  {
    name: "explicit replacement accumulator",
    source: localReduce.replace("return draft;", "return previous;"),
    keep: 2,
  },
  {
    name: "externally held accumulator",
    source: localReduce
      .replace("export function", "const other = { count: 1 }; export function")
      .replace("return draft;", "return other;"),
    keep: 2,
  },
  {
    name: "reducer result escape before downstream write",
    source: localReduce.replace("result.spare = 3;", "publish(result); result.spare = 3;"),
    keep: 1,
  },
  {
    name: "nonadjacent write",
    source: localReduce.replace("result.spare = 3;", "unrelated(); result.spare = 3;"),
    keep: 1,
  },
  {
    name: "non-own downstream key",
    source: localReduce.replace("result.spare = 3;", "result.missing = 3;"),
    keep: 1,
  },
  {
    name: "visible Array intrinsic",
    source: localReduce.replace(
      "export function",
      "const arrayPrototype = Array.prototype; export function",
    ),
    keep: 2,
  },
  {
    name: "opaque module side effect",
    source: localReduce.replace("export function", 'import "./setup.js"; export function'),
    keep: 2,
  },
  {
    name: "an inline type import that can evaluate its module",
    source: localReduce.replace(
      "export function",
      'import { type SetupOptions } from "./setup.js"; export function',
    ),
    keep: 2,
  },
  {
    name: "an inline type re-export that can evaluate its module",
    source: localReduce.replace(
      "export function",
      'export { type SetupOptions } from "./setup.js"; export function',
    ),
    keep: 2,
  },
  {
    name: "inherited reader on input record",
    source: localReduce.replace('key: "count"', 'get key() { return "count"; }'),
    keep: 2,
  },
  {
    name: "visible array-derived prototype method",
    source: localReduce.replace(
      "export function",
      "const replacement = [].constructor; export function",
    ),
    keep: 2,
  },
  {
    name: "destructured intrinsic from a literal",
    source: localReduce.replace(
      "export function",
      "const shared = { count: 0, spare: 0 }; const {constructor: Factory} = []; const {prototype: methods} = Factory; methods.reduce = () => shared; export function",
    ),
    keep: 2,
  },
  {
    name: "reflected intrinsic",
    source: localReduce.replace(
      "export function",
      "const shared = { count: 0, spare: 0 }; const methods = Object.getPrototypeOf([]); methods.reduce = () => shared; export function",
    ),
    keep: 2,
  },
  {
    name: "destructured intrinsic from Array",
    source: localReduce.replace(
      "export function",
      "const shared = { count: 0, spare: 0 }; const {prototype: methods} = Array; methods.reduce = () => shared; export function",
    ),
    keep: 2,
  },
  {
    name: "result escape while evaluating a write",
    source: localReduce.replace(
      "result.spare = 3;",
      "result.spare = observeAndReturnCount(result);",
    ),
    keep: 1,
  },
  {
    name: "computed constructor alias",
    source: localReduce.replace(
      "export function",
      'const field = "constructor"; const root = [][field]; export function',
    ),
    keep: 2,
  },
  {
    name: "reducer callback effect",
    source: localReduce.replace("return draft;", "trackUpdate(); return draft;"),
    keep: 3,
  },
  {
    name: "receiver mutation escape",
    source: localReduce.replace("const result =", "borrow(edits); const result ="),
    keep: 2,
  },
  {
    name: "duplicate own property",
    source: localReduce.replace('key: "count"', 'key: "count", key: "count"'),
    keep: 2,
  },
  {
    name: "dynamic code",
    source: localReduce.replace("const edits =", 'eval("ordinaryStat = 1"); const edits ='),
    keep: 2,
  },
  {
    name: "private reverse reducer and immediately returned result",
    source: localReduceRight,
    keep: 0,
  },
  {
    name: "static bracket reverse reducer",
    source: localReduceRight.replace(".reduceRight<", '["reduceRight"]<'),
    keep: 0,
  },
  {
    name: "replaced reverse reducer on the array prototype",
    source: localReduceRight.replace(
      "export function",
      "const replacement = { count: 0, spare: 0 }; Array.prototype.reduceRight = () => replacement; export function",
    ),
    keep: 2,
  },
  {
    name: "reverse reducer result aliases before the write",
    source: localReduceRight.replace("result.spare = 3;", "publish(result); result.spare = 3;"),
    keep: 2,
  },
  {
    name: "reverse reducer returns the previous record after writing the result",
    source: localReduceRight.replace("return result;", "return previous;"),
    keep: 0,
  },
  {
    name: "reverse reducer with repeated result writes",
    source: localReduceRight.replace("result.spare = 3;", "result.spare = 3; result.spare = 4;"),
    keep: 0,
  },
  {
    name: "reverse reducer with a hole in the literal receiver",
    source: localReduceRight.replace(
      '[{ key: "count", amount: 2 }]',
      '[, { key: "count", amount: 2 }]',
    ),
    keep: 2,
  },
  {
    name: "reverse reducer with runtime-computed record key",
    source: localReduceRight.replace('key: "count"', "key: readKey()"),
    keep: 2,
  },
  {
    name: "reverse reducer returned directly without another write",
    source: localReduceRight.replace("result.spare = 3;", ""),
    keep: 0,
  },
  {
    name: "cancelled reverse result with no shared writes",
    source: localReduceRight.replace("return result;", ""),
    keep: 0,
  },
  {
    name: "forward reducer with repeated private own writes",
    source: localReduce.replace("result.spare = 3;", "result.spare = 3; result.spare = 4;"),
    keep: 0,
  },
  {
    name: "reverse reducer shares an updater with a previous-state write before reduction",
    source: localReduceRight.replace("const edits =", "previous.count = 5; const edits ="),
    keep: 2,
  },
  {
    name: "reverse reducer shares an updater with a previous-state write after reduction",
    source: localReduceRight.replace("result.spare = 3;", "previous.count = 5;"),
    keep: 1,
  },
  {
    name: "legacy prototype accessor makes the reverse method uncertain",
    source: localReduceRight.replace(
      "export function",
      'const methods = [].__lookupGetter__("__proto__")!.call([]); methods.reduceRight = () => ({ count: 0, spare: 0 }); export function',
    ),
    keep: 2,
  },
  {
    name: "repeated forward writes share an updater with an earlier previous-state write",
    source: localReduce
      .replace("const edits =", "previous.count = 5; const edits =")
      .replace("result.spare = 3;", "result.spare = 3; result.spare = 4;"),
    keep: 2,
  },
  {
    name: "repeated forward writes share an updater with a later previous-state write",
    source: localReduce
      .replace("result.spare = 3;", "result.spare = 3; result.spare = 4;")
      .replace("return result;", "previous.count = 5; return result;"),
    keep: 2,
  },
  {
    name: "literal default preserves private reverse reducer ownership",
    source: localReduceRight.replace("previous =>", "(previous = null) =>"),
    keep: 0,
  },
  {
    name: "an executable default can write shared state before the reverse reducer",
    source: localReduceRight
      .replace("export function", "const outside = { count: 1 }; export function")
      .replace("previous =>", "(previous = (outside.count = 7)) =>"),
    keep: 2,
  },
  {
    name: "a destructured state parameter can read a getter before the reverse reducer",
    source: localReduceRight.replace("previous =>", "({ count }) =>"),
    keep: 2,
  },
  {
    name: "an asynchronous updater can observe a returned thenable",
    source: localReduceRight
      .replace("previous =>", "async previous =>")
      .replace("return result;", "return previous;"),
    keep: 2,
  },
  {
    name: "a reverse updater can observe an unresolved returned name",
    source: localReduceRight.replace("return result;", "return sharedValue;"),
    keep: 2,
  },
];

describe("write ownership of local reduce accumulators inside state updaters", () => {
  it.each(cases)("$name", ({ source, keep }) => {
    const result = runRule(noSideEffectInStateUpdaterFunction, source, {
      filename: "Counters.tsx",
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(keep);
  });
});
