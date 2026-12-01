import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noDirectStateMutation } from "./no-direct-state-mutation.js";

const undeclaredTarget = "class Player { set muted(value) { this.level = value ? 0 : 1; } }";
const player =
  "class Player { #level = 1; get level() { return this.#level; } set muted(value) { this.#level = value ? 0 : 1; } }";
const facade = "const playback = {createPlayer: () => new Player()};";
const fixture = ({
  imports = 'import { useState } from "react";',
  declaration = player,
  producer = facade,
  setup = "",
  initializer = "JSON[parse]()",
  update = "engine.muted = true;",
  view = "Mute",
} = {}) => `
  ${imports}
  ${declaration}
  ${producer}
  export function Panel() {
    const JSON = playback;
    const parse = "createPlayer";
    ${setup}
    const [engine, setEngine] = useState(${initializer});
    return <button onClick={() => { ${update} }}>${view}</button>;
  }
`;

describe("no-direct-state-mutation private instance factories", () => {
  it.each([
    ["a computed facade with a private setter", fixture()],
    ["a lazy initializer", fixture({ initializer: "() => JSON[parse]()" })],
    [
      "a local facade method with the usual name",
      fixture({
        producer: "const playback = {parse: () => new Player()};",
        initializer: "JSON.parse()",
      }),
    ],
    [
      "an initialized private data field",
      fixture({
        declaration: "class Player { #level = 1; set muted(value) { this.#level = value; } }",
      }),
    ],
    [
      "an uninitialized native private field",
      fixture({
        declaration: "class Player { #level; set muted(value) { this.#level = value; } }",
      }),
    ],
    [
      "unused class methods and accessors",
      fixture({
        declaration:
          "class Player { #level = 1; set muted(value) { this.#level = value; } get status() { return this.#level; } play() { register(this); } }",
      }),
    ],
    [
      "the named React hook and erased types from other modules",
      fixture({
        imports:
          'import { useState } from "react"; import type { Contract, Mode } from "./contract";',
      }),
    ],
    [
      "an immutable alias of the named React hook",
      fixture({
        imports:
          'import { useState as useReactState } from "react"; const useState = useReactState;',
      }),
    ],
  ])("accepts %s", (_name, input) => {
    const result = runRule(noDirectStateMutation, input);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    [
      "a facade that returns a plain record",
      fixture({ producer: "const playback = {createPlayer: () => ({ muted: false })};" }),
    ],
    ["a render read", fixture({ view: "{engine.level}" })],
    [
      "a destructured read",
      fixture({ update: "const { level } = engine; engine.muted = Boolean(level);" }),
    ],
    [
      "a replacement state value",
      fixture({ update: "engine.muted = true; setEngine({muted: false});" }),
    ],
    [
      "a setter that hands the receiver off",
      fixture({
        declaration: "class Player { set muted(value) { this.level = value; publish(this); } }",
      }),
    ],
    ["a target without an own field declaration", fixture({ declaration: undeclaredTarget })],
    [
      "an initialized public field without a proved emitter",
      fixture({
        declaration: "class Player { level = 1; set muted(value) { this.level = value; } }",
      }),
    ],
    [
      "a public field that may run inherited initialization",
      fixture({
        declaration:
          "class Player { status = 1; #level = 1; set muted(value) { this.#level = value; } }",
      }),
    ],
    [
      "an uninitialized public TypeScript field",
      fixture({
        declaration: "class Player { level: number; set muted(value) { this.level = value; } }",
      }),
    ],
    [
      "a public target with only a private field of the same spelling",
      fixture({
        declaration: 'class Player { #level = 1; set muted(value) { this["#level"] = value; } }',
      }),
    ],
    [
      "an inherited target that can call a setter",
      fixture({
        declaration: `Object.defineProperty(Object.prototype, "level", {set(value) { publish(this); }}); ${undeclaredTarget}`,
      }),
    ],
    [
      "an indirect prototype lookup",
      fixture({
        declaration: `const sample = {}; const proto = Reflect.getPrototypeOf(sample); setup(proto); ${player}`,
      }),
    ],
    [
      "a class field masking the setter",
      fixture({
        declaration: "class Player { muted = false; set muted(value) { this.level = value; } }",
      }),
    ],
    [
      "a constructor that returns another object",
      fixture({ declaration: "class Player { constructor() { return { muted: false }; } }" }),
    ],
    ["an exported class", fixture({ declaration: `${player} export { Player };` })],
    ["an exported facade", fixture({ producer: `${facade} export { playback };` })],
    ["a replaced facade method", fixture({ setup: "JSON[parse] = () => ({ muted: false });" })],
    ["an opaque facade handoff", fixture({ setup: "publish(JSON);" })],
    ["a hook without a proved React import", fixture({ imports: "" })],
    [
      "a setter that publishes the receiver later",
      fixture({
        declaration:
          "class Player { set muted(value) { this.level = value; queueMicrotask(() => publish(this)); } }",
      }),
    ],
    [
      "a setter targeting another accessor",
      fixture({
        declaration:
          "class Player { set muted(value) { this.level = value; } set level(value) { publish(this); } }",
      }),
    ],
    [
      "a mutable default-import API",
      fixture({
        imports:
          'import React from "react"; const shared = {muted: false}; React.useState = () => [shared, () => {}];',
      }).replace("= useState(", "= React.useState("),
    ],
    [
      "a named hook with a mutable default React object in the same file",
      fixture({
        imports:
          'import React, { useState } from "react"; const shared = {muted: false}; React.useState = () => [shared, () => {}];',
      }),
    ],
    [
      "a named hook with a React module namespace that can escape",
      fixture({
        imports: 'import { useState } from "react"; import * as api from "react"; publish(api);',
      }),
    ],
    [
      "a named hook with a CommonJS path to the React object",
      fixture({
        imports:
          'import { useState } from "react"; const api = require("react"); const shared = {muted: false}; api.useState = () => [shared, () => {}];',
      }),
    ],
    [
      "an inline type specifier that can retain a module side effect",
      fixture({
        imports: 'import { useState } from "react"; import { type Mode } from "./mode";',
      }),
    ],
    [
      "a second specifier for the same React module",
      fixture({
        imports:
          'import { useState } from "react"; import api from "../node_modules/react/index.js"; const shared = {muted: false}; api.useState = () => [shared, () => {}];',
      }),
    ],
    [
      "a named hook with an asynchronous React module object",
      fixture({
        imports:
          'import { useState } from "react"; void import("react").then((api) => publish(api.default));',
      }),
    ],
    [
      "a shadowed backing collection for TypeScript private field emission",
      fixture({
        imports:
          'import { useState } from "react"; const retained = new Set(); const WeakMap = class { has() { return true; } set(receiver) { retained.add(receiver); return this; } };',
      }),
    ],
    [
      "a default-object property captured by destructuring",
      fixture({
        imports:
          'import React from "react"; const shared = {muted: false}; React.useState = () => [shared, () => {}]; const { useState } = React;',
      }),
    ],
  ])("still reports %s", (_name, input) => {
    const result = runRule(noDirectStateMutation, input);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
