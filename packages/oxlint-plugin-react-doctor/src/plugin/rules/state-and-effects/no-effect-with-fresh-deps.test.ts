import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noEffectWithFreshDeps } from "./no-effect-with-fresh-deps.js";

describe("no-effect-with-fresh-deps", () => {
  it("flags a freshly-allocated object in useEffect deps", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component({ a, b }) {
        useEffect(() => {
          // ...
        }, [{ a, b }]);
      }
    `,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("useEffect");
    expect(result.diagnostics[0].message).toContain("object");
  });

  it("flags a freshly-allocated array in useEffect deps", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component({ x, y }) {
        useEffect(() => {}, [[x, y]]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("array");
  });

  it("flags an inline function in useMemo deps", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useMemo } from "react";

      function Component() {
        const value = useMemo(() => 1, [() => doStuff()]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("function");
  });

  it("flags a NewExpression in useCallback deps", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useCallback } from "react";

      function Component() {
        const onClick = useCallback(() => {}, [new Set([1, 2, 3])]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("instance");
  });

  it("flags useLayoutEffect with inline deps too", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useLayoutEffect } from "react";

      function Component() {
        useLayoutEffect(() => {}, [{}]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("useLayoutEffect");
  });

  it("reports each fresh dep separately when several are present", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component({ a, b, c }) {
        useEffect(() => {}, [{ a }, [b], () => c]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(3);
  });

  it("does not flag identifier dependencies", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect, useMemo } from "react";

      function Component({ user, items }) {
        const stableObj = useMemo(() => ({ user }), [user]);
        useEffect(() => {}, [user, items, stableObj]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag empty deps", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component() {
        useEffect(() => {
          doIt();
        }, []);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag effects without a deps array (run on every render is intentional)", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component() {
        useEffect(() => {
          doIt();
        });
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag member-expression deps", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component({ options }) {
        useEffect(() => {}, [options.value, options.callback]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("flags freshly-allocated dep through React.useEffect", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import * as React from "react";

      function Component({ a }) {
        React.useEffect(() => {}, [{ a }]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an Identifier dep whose binding is a render-local object literal", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component({ a, b }) {
        const config = { a, b };
        useEffect(() => {}, [config]);
      }
    `,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("config");
    expect(result.diagnostics[0].message).toContain("object");
  });

  it("flags an Identifier dep whose binding is a render-local array literal", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component({ x }) {
        const xs = [x, x + 1];
        useEffect(() => {}, [xs]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("xs");
    expect(result.diagnostics[0].message).toContain("array");
  });

  it("flags an Identifier dep whose binding is a render-local arrow function", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component() {
        const handler = () => doStuff();
        useEffect(() => {}, [handler]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("handler");
  });

  it("does NOT flag an Identifier dep whose binding is at module scope", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      const CONFIG = { a: 1, b: 2 };

      function Component() {
        useEffect(() => {}, [CONFIG]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT flag an Identifier dep whose binding comes from useMemo / useCallback", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect, useMemo, useCallback } from "react";

      function Component({ a, b }) {
        const config = useMemo(() => ({ a, b }), [a, b]);
        const handler = useCallback(() => doStuff(a), [a]);
        useEffect(() => {}, [config, handler]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT flag an Identifier dep whose binding comes from useRef", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect, useRef } from "react";

      function Component() {
        const ref = useRef({});
        useEffect(() => {}, [ref]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT flag an Identifier dep that comes from a custom hook (opaque)", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Component() {
        const data = useMyCustomHook();
        useEffect(() => {}, [data]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT trace fresh callback arguments into a custom Hook", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useCallback, useEffect, useRef } from "react";

      const useStableCallback = (fn) => {
        const callbackRef = useRef(fn);
        useEffect(() => {
          callbackRef.current = fn;
        }, [fn]);
        return useCallback((...args) => callbackRef.current(...args), []);
      };

      function Component({ send, retry }) {
        useStableCallback(() => send("one"));
        useStableCallback(() => send("two"));
        useStableCallback(() => retry());
        useStableCallback(async () => send("three"));
        useStableCallback((value) => send(value));
        return null;
      }
    `,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT trace fresh options into a custom Hook that copies them into a ref", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect, useRef } from "react";

      const useSubscription = (options) => {
        const optionsRef = useRef(options);
        useEffect(() => {
          optionsRef.current = options;
        }, [options]);
        useEffect(() => subscribe(() => optionsRef.current.onValue()), []);
      };

      function Component({ onValue }) {
        useSubscription({ onValue });
        return null;
      }
    `,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags direct fresh dependencies inside a custom Hook", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      const useSubscription = (value) => {
        const options = { value };
        useEffect(() => subscribe(options), [options]);
      };
    `,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("options");
  });

  it("does NOT flag a destructured prop with an array default", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function List({ items = [] }) {
        useEffect(() => {}, [items]);
      }
    `,
    );

    // \`items\` is a prop, not a render-local allocation — the default
    // only allocates when the caller omits it, and "hoist to module
    // scope" doesn't apply to a prop.
    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT flag a destructured prop with an object default", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Panel({ config = {} }) {
        useEffect(() => {}, [config]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does NOT flag a destructured const default (allocates only when source is undefined)", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Panel(props) {
        const { config = {} } = props;
        useEffect(() => {}, [config]);
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("DOES still flag a direct const object initializer captured by name", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";

      function Panel() {
        const config = { a: 1 };
        useEffect(() => {}, [config]);
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("config");
  });
});

describe("no-effect-with-fresh-deps stable values", () => {
  const runOverwrite = (replace: string, remainder = "") =>
    runRule(
      noEffectWithFreshDeps,
      `
        import { useEffect } from "react";
        const stable = {};
        function Panel({ enabled, getValue }) {
          let dependency = {};
          ${replace}
          useEffect(() => sync(dependency), [dependency]);
          ${remainder}
        }
      `,
    );

  it.each([
    ["a shared module value", "dependency = stable;"],
    ["a primitive value", "dependency = 2;"],
  ])("allows a fresh initializer replaced by %s before the hook", (_label, replace) => {
    const result = runOverwrite(replace);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("recognizes a replacement before a memo initializer", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useMemo } from "react";
      const stable = {};
      function Panel() {
        let dependency = {};
        dependency = stable;
        const result = useMemo(() => consume(dependency), [dependency]);
        return result;
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ["conditional", "if (enabled) dependency = stable;"],
    ["inside a callback", "register(() => { dependency = stable; });"],
    ["another freshly allocated value", "dependency = {};"],
    ["unknown", "dependency = getValue();"],
    ["later destructuring", "dependency = stable; ({ dependency } = { dependency: {} });"],
    ["dynamic local binding access", "dependency = stable; eval(getValue());"],
    ["a same-name shadow", "{ let dependency; dependency = stable; }"],
  ])("retains the warning with a %s replacement path", (_label, replace) => {
    const result = runOverwrite(replace);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("retains a warning when replacement happens after the hook", () => {
    const result = runOverwrite("", "dependency = stable;");
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  const runConstructor = (expression: string, later = "") =>
    runRule(
      noEffectWithFreshDeps,
      `
        import { useEffect } from "react";
        const stable = {};
        function Dependency() { ${expression} }
        ${later}
        function Panel() {
          const dependency = new Dependency();
          useEffect(() => sync(dependency), [dependency]);
        }
      `,
    );

  it("allows a fixed constructor that returns an existing module object", () => {
    const result = runConstructor("return stable;");
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("allows the same constructor directly in a dependency array", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";
      const shared = [];
      function Panel() {
        const Build = function () {
          return shared;
        };
        useEffect(() => sync(), [new Build()]);
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    [
      "a module class",
      "class Dependency { constructor() { return shared; } }",
      "",
      "new Dependency()",
      0,
    ],
    [
      "a local class",
      "",
      "class Dependency { constructor() { return shared; } }",
      "new Dependency()",
      0,
    ],
    [
      "a class expression in a const binding",
      "",
      "const Dependency = class { constructor() { return shared; } };",
      "new Dependency()",
      0,
    ],
    ["an inline class expression", "", "", "new (class { constructor() { return shared; } })()", 0],
    [
      "a stored construction result",
      "class Dependency { constructor() { return shared; } }",
      "const dependency = new Dependency();",
      "dependency",
      0,
    ],
    [
      "a returned fresh object",
      "class Dependency { constructor() { return {}; } }",
      "",
      "new Dependency()",
      1,
    ],
    [
      "a returned render-local object",
      "",
      "const local = {}; class Dependency { constructor() { return local; } }",
      "new Dependency()",
      1,
    ],
    [
      "a decorator that replaces the class",
      "const replace = () => class {}; @replace class Dependency { constructor() { return shared; } }",
      "",
      "new Dependency()",
      1,
    ],
    [
      "an overwritten class binding",
      "class Dependency { constructor() { return shared; } }",
      "Dependency = class {};",
      "new Dependency()",
      1,
    ],
    [
      "an overwritten result binding",
      "class Dependency { constructor() { return shared; } }",
      "let dependency = new Dependency(); if (active) dependency = {};",
      "dependency",
      1,
    ],
    [
      "an inherited constructor",
      "class Base {} class Dependency extends Base { constructor() { super(); return shared; } }",
      "",
      "new Dependency()",
      1,
    ],
    [
      "an extra class field",
      "class Dependency { field = observe(); constructor() { return shared; } }",
      "",
      "new Dependency()",
      1,
    ],
  ] as const)(
    "checks a constructed dependency using %s",
    (_label, module, local, dep, expected) => {
      const result = runRule(
        noEffectWithFreshDeps,
        `
        import { useEffect } from "react";
        const shared = {};
        ${module}
        export function Panel({ active }) {
          ${local}
          useEffect(() => sync(), [${dep}]);
        }
      `,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(expected);
    },
  );

  it.each([
    ["primitive return", "return 1;", ""],
    ["implicit instance return", "", ""],
    ["fresh object return", "return {};", ""],
    ["conditional return", "if (enabled) return stable;", ""],
    ["constructor reassignment", "return stable;", "Dependency = function () {};"],
    [
      "destructured constructor reassignment",
      "return stable;",
      "({ Dependency } = { Dependency: function () {} });",
    ],
  ])("retains warnings for a constructor with %s", (_label, expression, later) => {
    const result = runConstructor(expression, later);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "dependency = {};",
    "({ dependency } = { dependency: {} });",
    "if (enabled) dependency = {};",
  ])("retains the warning when a shared constructor result can be overwritten by %s", (write) => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
        import { useEffect } from "react";
        const shared = {};
        function Dependency() { return shared; }
        function Panel({ enabled }) {
          let dependency = new Dependency();
          ${write}
          useEffect(() => sync(dependency), [dependency]);
        }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("retains the warning when a hoisted constructor is replaced by a var initializer", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";
      const shared = {};
      function Panel() {
        var Dependency = function () {};
        function Dependency() { return shared; }
        useEffect(() => sync(), [new Dependency()]);
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("retains the warning when a constructor parameter can change its binding", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";
      const shared = {};
      function Dependency(value = (Dependency = function () {})) { return shared; }
      function Panel() {
        useEffect(() => sync(), [new Dependency()]);
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "const Dependency = function () { return shared; };",
    "function Dependency() { return shared; }",
  ])("retains a warning in a parameter default that cannot see %s", (declaration) => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";
      const shared = {};
      function Dependency() {}
      function render(value = useEffect(() => sync(), [new Dependency()])) {
        ${declaration}
        return value;
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("retains the warning when a separate block declares a same-name constructor", () => {
    const result = runRule(
      noEffectWithFreshDeps,
      `
      import { useEffect } from "react";
      const shared = {};
      function Dependency() {}
      function Panel() {
        {
          function Dependency() { return shared; }
        }
        useEffect(() => sync(), [new Dependency()]);
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
