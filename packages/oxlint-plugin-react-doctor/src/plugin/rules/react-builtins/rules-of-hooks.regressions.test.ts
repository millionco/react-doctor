import { mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import {
  NON_REACT_UTILITY_WORK_LARGE_CALL_COUNT,
  NON_REACT_UTILITY_WORK_SMALL_CALL_COUNT,
} from "../../constants/thresholds.js";
import { clearRulesOfHooksSuppressionCache } from "./rules-of-hooks-suppression.js";
import { rulesOfHooks } from "./rules-of-hooks.js";

const runTsx = (code: string) => runRule(rulesOfHooks, code, { filename: "fixture.tsx" });

describe("react-builtins/rules-of-hooks — placement advice", () => {
  it("uses a title that covers conditional and nonconditional violations", () => {
    expect(rulesOfHooks.title).toBe("Invalid Hook placement");
  });

  it.each(["Panel", "useExample"])(
    "explains an unconditional nested callback in %s without claiming changing Hook order",
    (ownerName) => {
      const result = runRule(
        rulesOfHooks,
        `
        import { useEffect } from "react";
        const invoke = (callback: () => void) => callback();
        export const ${ownerName} = () => {
          invoke(() => {
            useEffect(() => {}, []);
          });
          return null;
        };
      `,
        { filename: "fixture.tsx", includeLocations: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([
        {
          nodeType: "Identifier",
          line: 6,
          column: 12,
          message:
            "`useEffect` runs inside a nested callback. Call Hooks at the top level of a React component or custom Hook.",
        },
      ]);
    },
  );

  it("still reports nested callback placement when the callback is conditional", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      const invoke = (callback: () => void) => callback();
      export const Panel = ({ enabled }) => {
        if (enabled) invoke(() => { useEffect(() => {}, []); });
        return null;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([
      {
        nodeType: "Identifier",
        message:
          "`useEffect` runs inside a nested callback. Call Hooks at the top level of a React component or custom Hook.",
      },
    ]);
  });

  it.each([
    "if (enabled) useEffect(() => {}, []);",
    "if (!enabled) return null; useEffect(() => {}, []);",
  ])("preserves conditional-order advice for %s", (hookBody) => {
    const result = runTsx(`
      import { useEffect } from "react";
      export const Panel = ({ enabled }) => {
        ${hookBody}
        return null;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([
      {
        nodeType: "Identifier",
        message:
          "`useEffect` changes Hook order between renders when called conditionally, so React can attach state to the wrong Hook.",
      },
    ]);
  });

  it.each(["Panel", "useExample"])("keeps top-level Hooks valid in %s", (ownerName) => {
    const result = runTsx(`
      import { useEffect } from "react";
      export const ${ownerName} = () => {
        useEffect(() => {}, []);
        return null;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("preserves named non-Hook callback advice", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      export const Panel = () => {
        const handleClick = () => { useEffect(() => {}, []); };
        return <button onClick={handleClick} />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([
      {
        nodeType: "Identifier",
        message:
          "`useEffect` runs inside `handleClick`, which is not a component or Hook, so React cannot attach Hook state to a render.",
      },
    ]);
  });

  it("preserves the conservative skip for callbacks without a known render owner", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      register(() => { useEffect(() => {}, []); });
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("preserves the conditional React use exception", () => {
    const result = runTsx(`
      import { use } from "react";
      export const Panel = ({ enabled, promise }) => {
        if (enabled) use(promise);
        return null;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });
});

describe("react-builtins/rules-of-hooks — invariant React capability guards", () => {
  it("stays silent after the authentic named-import capability guard", () => {
    const result = runTsx(`
      import { useContext, useEffect, useRef, useState } from "react";
      const Context = createContext(null);
      export const Dialog = ({ visible }) => {
        if (!useState || !useRef || !useEffect) {
          warn("need react version > 16.8.0");
          return null;
        }
        const [open] = useState(visible);
        const dialogRef = useRef(null);
        const context = useContext(Context);
        useEffect(() => context.track(dialogRef.current), [context]);
        return open ? <div ref={dialogRef} /> : null;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent after renamed, namespaced, and immutable-alias capability guards", () => {
    const result = runTsx(`
      import * as ReactRuntime from "react";
      import { useEffect as importedEffect, useState } from "react";
      const stateCapability = ReactRuntime.useState;
      const effectCapability = importedEffect;
      export const Panel = () => {
        if (!(stateCapability as typeof useState) || typeof effectCapability !== "function") {
          return null;
        }
        const [value] = useState(0);
        ReactRuntime.useEffect(() => consume(value), [value]);
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    {
      name: "static-computed namespace member",
      declaration: 'import * as ReactRuntime from "react";',
      guard: 'if (ReactRuntime["useState"] == null) return null;',
      call: "ReactRuntime.useState(0)",
    },
    {
      name: "namespace alias",
      declaration: 'import * as ReactRuntime from "react"; const RuntimeAlias = ReactRuntime;',
      guard: 'if (typeof RuntimeAlias.useState === "undefined") return null;',
      call: "RuntimeAlias.useState(0)",
    },
    {
      name: "destructured namespace capability alias",
      declaration:
        'import * as ReactRuntime from "react"; const { useState: stateCapability } = ReactRuntime;',
      guard: "if (!stateCapability) return null;",
      call: "ReactRuntime.useState(0)",
    },
  ])("stays silent after a $name guard", ({ declaration, guard, call }) => {
    const result = runTsx(`
      ${declaration}
      export const Panel = () => {
        ${guard}
        const [value] = ${call};
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    {
      name: "prop guard",
      guard: "if (!enabled) return null;",
      parameter: "{ enabled }",
    },
    {
      name: "mixed React and prop guard",
      guard: "if (!useState || !enabled) return null;",
      parameter: "{ enabled }",
    },
    {
      name: "mutable local alias",
      guard: "let capability = useState; if (!capability) return null;",
      parameter: "{}",
    },
    {
      name: "userland capability getter",
      guard: "if (!capabilities.useState) return null;",
      parameter: "{ capabilities }",
    },
  ])("still reports after a $name", ({ guard, parameter }) => {
    const result = runTsx(`
      import { useState } from "react";
      export const Panel = (${parameter}) => {
        ${guard}
        const [value] = useState(0);
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      "`useState` changes Hook order between renders when called conditionally, so React can attach state to the wrong Hook.",
    );
  });

  it("still reports a later prop-dependent early return", () => {
    const result = runTsx(`
      import { useEffect, useState } from "react";
      export const Panel = ({ enabled }) => {
        if (!useState || !useEffect) return null;
        if (!enabled) return null;
        const [value] = useState(0);
        useEffect(() => consume(value), [value]);
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toHaveLength(2);
  });

  it("still reports a Hook nested under render-varying control flow after the capability guard", () => {
    const result = runTsx(`
      import { useState } from "react";
      export const Panel = ({ enabled }) => {
        if (!useState) return null;
        if (enabled) {
          const [value] = useState(0);
          return <div>{value}</div>;
        }
        return null;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still reports after a similarly named userland import guard", () => {
    const result = runTsx(`
      import { useState } from "./mutable-runtime";
      export const Panel = () => {
        if (!useState) return null;
        const [value] = useState(0);
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still reports when global undefined is shadowed", () => {
    const result = runTsx(`
      import { useState } from "react";
      export const Panel = ({ undefined }) => {
        if (useState === undefined) return null;
        const [value] = useState(0);
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    {
      name: "namespace Hook property is reassigned",
      setup: "ReactRuntime.useState = replacementHook;",
    },
    {
      name: "namespace object escapes to unknown code",
      setup: "installRuntime(ReactRuntime);",
    },
    {
      name: "namespace has a dynamic property write",
      setup: "ReactRuntime[capabilityName] = replacementHook;",
    },
  ])("still reports when the $name", ({ setup }) => {
    const result = runTsx(`
      import ReactRuntime from "react";
      ${setup}
      export const Panel = () => {
        if (!ReactRuntime.useState) return null;
        const [value] = ReactRuntime.useState(0);
        return <div>{value}</div>;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still reports a short-circuited Hook after the capability guard", () => {
    const result = runTsx(`
      import { useState } from "react";
      export const Panel = ({ enabled }) => {
        if (!useState) return null;
        enabled && useState(0);
        return null;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: TypeScript-wrapped Hook receivers", () => {
  it.each([
    {
      name: "as expression",
      call: "(React as any).useEffect(() => {}, [])",
    },
    {
      name: "non-null expression",
      call: "React!.useEffect(() => {}, [])",
    },
    {
      name: "satisfies expression",
      call: "(React satisfies typeof React).useEffect(() => {}, [])",
    },
  ])("still reports a module-level Hook call through a $name", ({ call }) => {
    const result = runTsx(`
      const React = require("react");
      ${call};
    `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: HoC callbacks under non-PascalCase bindings", () => {
  it("does not flag hooks in a forwardRef callback bound to an underscore-prefixed name", () => {
    const result = runTsx(`
      import { forwardRef, useState } from "react";
      const _Wrapped = forwardRef((props, ref) => {
        const [value] = useState(0);
        return <div ref={ref}>{value}</div>;
      });
      export const Wrapped = _Wrapped;
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag hooks in a memo callback bound to an underscore-prefixed name", () => {
    const result = runTsx(`
      import { memo, useState } from "react";
      const _Memoized = memo(function (props) {
        const [value] = useState(0);
        return <span>{value}</span>;
      });
      export const Memoized = _Memoized;
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag hooks in a React.forwardRef callback assigned to a lowercase binding", () => {
    const result = runTsx(`
      import * as React from "react";
      const _wrapped = React.forwardRef((props, ref) => {
        React.useEffect(() => {}, []);
        return <div ref={ref} />;
      });
      export default _wrapped;
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag hooks in a forwardRef callback inside memo(forwardRef(...))", () => {
    const result = runTsx(`
      import { memo, forwardRef, useState } from "react";
      const _Wrapped = memo(
        forwardRef((props, ref) => {
          const [value] = useState(0);
          return <div ref={ref}>{value}</div>;
        }),
      );
      export const Wrapped = _Wrapped;
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags hooks in a non-component underscore-prefixed function", () => {
    const result = runTsx(`
      import { useState } from "react";
      const _helper = () => {
        const [value] = useState(0);
        return value;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      "`useState` runs inside `_helper`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
  });

  it("still flags hooks in a named callback passed to an arbitrary non-React HoC", () => {
    const result = runTsx(`
      import { useState } from "react";
      const _wrapped = trackEvents(function _process() {
        const [value] = useState(0);
        return value;
      });
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      "`useState` runs inside `_process`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
  });

  it("does not flag hooks in a context-factory `init` callback that issues several hooks", () => {
    const result = runTsx(`
      const FileContext = createSimpleContext({
        name: "File",
        init: () => {
          const sdk = useSDK();
          useSync();
          const params = useParams();
          return { sdk, params };
        },
      });
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag hooks in a create*-named factory that issues several hooks", () => {
    const result = runTsx(`
      export function createSessionComposerState(initial) {
        const params = useParams();
        const sdk = useSDK();
        return { params, sdk };
      }
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a single hook in a non-component named helper", () => {
    const result = runTsx(`
      import { useState } from "react";
      function calculateTotal() {
        const [value] = useState(0);
        return value;
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags conditional hooks inside a multi-hook factory body", () => {
    const result = runTsx(`
      export function createThing(cond) {
        const params = useParams();
        if (cond) {
          const sdk = useSDK();
          return sdk;
        }
        return params;
      }
    `);
    expect(result.diagnostics.length).toBeGreaterThanOrEqual(1);
  });

  it("still flags hooks in a memo props comparator (second argument is not a render callback)", () => {
    const result = runTsx(`
      import { memo, useState } from "react";
      const _Memoized = memo(
        (props) => <span>{props.value}</span>,
        (previousProps, nextProps) => {
          const [shouldSkip] = useState(false);
          return shouldSkip;
        },
      );
      export const Memoized = _Memoized;
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      "`useState` runs inside `_Memoized`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
  });
});

describe("react-builtins/rules-of-hooks — regressions: use() under the render-scope escape", () => {
  // The multi-hook render-scope escape must cover the React 19 `use()`
  // branch too: a `create*` factory that issues several hook calls is a
  // render scope for `use(...)` just like for conventional hooks.
  it("does not flag use() in a multi-hook factory function", () => {
    const result = runTsx(`
      import { use, useRef } from "react";
      function createEditorState(promise) {
        const stateRef = useRef(null);
        const data = use(promise);
        return { stateRef, data };
      }
    `);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("still flags use() in a plain single-hook named function", () => {
    const result = runTsx(`
      import { use } from "react";
      function readValue(promise) {
        return use(promise);
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: render-scope escape stays factory-shaped", () => {
  it("flags both hooks in a module-level named event-handler helper", () => {
    const result = runTsx(`
      import { useState, useEffect } from "react";
      function handleClick() {
        const [value, setValue] = useState(0);
        useEffect(() => {}, []);
      }
    `);
    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0]?.message).toBe(
      "`useState` runs inside `handleClick`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
    expect(result.diagnostics[1]?.message).toBe(
      "`useEffect` runs inside `handleClick`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
  });

  it("flags useRef and use() in a non-factory helper that mixes both", () => {
    const result = runTsx(`
      import { use, useRef } from "react";
      function fetchData(promise) {
        const ref = useRef(null);
        return use(promise);
      }
    `);
    expect(result.diagnostics).toHaveLength(2);
  });

  it("flags both hooks in a named handler nested inside a component", () => {
    const result = runTsx(`
      import { useState, useEffect } from "react";
      function MyComponent() {
        function handleClick() {
          const [value, setValue] = useState(0);
          useEffect(() => {}, []);
        }
        return <button onClick={handleClick} />;
      }
    `);
    expect(result.diagnostics).toHaveLength(2);
  });

  it("denies the escape to a create*-named factory nested inside a component", () => {
    const result = runTsx(`
      import { useState, useEffect } from "react";
      function MyComponent() {
        function createHandlers() {
          const [value, setValue] = useState(0);
          useEffect(() => {}, []);
        }
        return <button onClick={createHandlers} />;
      }
    `);
    expect(result.diagnostics).toHaveLength(2);
  });
});

describe("react-builtins/rules-of-hooks — regressions: local non-hook use* callees", () => {
  it("does not flag a local useKeyword codegen helper called from named helpers (ajv shape)", () => {
    const result = runTsx(`
      function useKeyword(gen, keyword, result) {
        return gen.scopeValue("keyword", { ref: keyword, result });
      }
      function macroKeywordCode(cxt, def) {
        const { gen, keyword, schema, parentSchema, it } = cxt;
        const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
        const schemaRef = useKeyword(gen, keyword, macroSchema);
        return schemaRef;
      }
      function funcKeywordCode(cxt, def) {
        const { gen, keyword } = cxt;
        const validateRef = useKeyword(gen, keyword, def.validate);
        return validateRef;
      }
    `);
    expect(result.diagnostics).toEqual([]);
  });

  // A local use*-named non-hook helper call must not count toward the
  // render-scope threshold: one real hook + one `useKeyword(...)` call
  // is NOT a multi-hook factory, so the real hook stays reported.
  it("still flags the real hook in a create*-factory padded by a local use* helper call", () => {
    const result = runTsx(`
      import { useState } from "react";
      function useKeyword(name) {
        return name.toUpperCase();
      }
      function createValidator(name) {
        const [state] = useState(null);
        const keyword = useKeyword(name);
        return { state, keyword };
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      "`useState` runs inside `createValidator`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
  });

  it("still flags a local custom hook whose body calls hooks when used from a helper", () => {
    const result = runTsx(`
      import { useState } from "react";
      function useCounter() {
        const [count] = useState(0);
        return count;
      }
      function calculateTotal() {
        return useCounter();
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toBe(
      "`useCounter` runs inside `calculateTotal`, which is not a component or Hook, so React cannot attach Hook state to a render.",
    );
  });

  it("does not flag hooks inside an anonymous inline callback with no resolved name", () => {
    const result = runTsx(`
      import { use } from "react";
      register(() => {
        const value = use(somePromise);
        return value;
      });
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags hooks inside a named non-component function", () => {
    const result = runTsx(`
      import { useState } from "react";
      function calculateTotal() {
        const [value] = useState(0);
        return value;
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not treat a hook call in a ternary test position as conditional", () => {
    const result = runTsx(`
      import { useFlag, useState } from "./flags";
      const MyComponent = () => {
        const label = useFlag("beta") ? "beta" : "stable";
        return label;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a hook call in a ternary branch position", () => {
    const result = runTsx(`
      import { useState } from "react";
      const MyComponent = ({ enabled }) => {
        const value = enabled ? useState(0)[0] : 0;
        return value;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not treat a hook call on a logical left side as conditional", () => {
    const result = runTsx(`
      import { useFlag } from "./flags";
      const MyComponent = () => {
        const isReady = useFlag("ready") && hasData();
        return isReady;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(["&&", "||", "??"])("still flags a hook call on the right side of %s", (operator) => {
    const result = runTsx(`
        import { useFlag } from "./flags";
        const MyComponent = ({ enabled }) => {
          const value = enabled ${operator} useFlag("ready");
          return value;
        };
      `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — CommonJS string utilities", () => {
  const provider = `
    const slash = "/";
    const backslash = "\\\\";
    function normalizeOnWindows(value) {
      return value.split(backslash).join(slash);
    }
    function normalizeOnPosix(value) {
      return value;
    }
    function onWindows() {
      return process.platform === "win32" && !process.env["SHELL"];
    }
    const selected = onWindows() ? normalizeOnWindows : normalizeOnPosix;
    module.exports = {
      usePathFormat: Object.assign(selected, { cmd: normalizeOnWindows, shell: normalizeOnPosix }),
    };
  `;
  const providerWithHook = provider.replace(
    "return value;",
    'return require("react").useState(value)[0];',
  );

  it.each([
    { name: "a default CommonJS package", expectedDiagnostics: 0 },
    { name: "an explicit CommonJS package", packageType: "commonjs", expectedDiagnostics: 0 },
    {
      name: "a passive declaration before the import",
      consumerPrefix: 'const version = "1";\n',
      expectedDiagnostics: 0,
    },
    {
      name: "a string argument we cannot prove",
      argument: "pattern",
      expectedDiagnostics: 1,
    },
    {
      name: "a concatenation with unknown coercion",
      argument: "pattern + suffix",
      expectedDiagnostics: 1,
    },
    {
      name: "a template with unknown coercion",
      argument: "`${pattern}`",
      expectedDiagnostics: 1,
    },
    {
      name: "an identity-only utility",
      argument: "pattern",
      providerSource: provider.replace(
        "return value.split(backslash).join(slash);",
        "return value;",
      ),
      expectedDiagnostics: 0,
    },
    {
      name: "a React Hook branch",
      providerSource: providerWithHook,
      expectedDiagnostics: 1,
    },
    {
      name: "an edit that preserves provider size and modification time",
      updatedProvider: providerWithHook,
      expectedDiagnostics: 0,
    },
    {
      name: "a replacement export",
      providerSource: provider + "\nmodule.exports.usePathFormat = useExternalHook;",
      expectedDiagnostics: 1,
    },
    {
      name: "a locally shadowed Object.assign",
      providerSource: "const Object = getObjectProvider();\n" + provider,
      expectedDiagnostics: 1,
    },
    {
      name: "a shadowed CommonJS module object",
      providerSource: "const module = { exports: {} };\n" + provider,
      expectedDiagnostics: 1,
    },
    {
      name: "an ES module provider in a package without a type",
      providerSource: provider + "\nexport {};",
      expectedDiagnostics: 1,
    },
    {
      name: "a modified string operation",
      providerSource: "String.prototype.split = useExternalHook;\n" + provider,
      expectedDiagnostics: 1,
    },
    {
      name: "a competing extensionless provider",
      extensionlessProvider: true,
      expectedDiagnostics: 1,
    },
    {
      name: "a nearer ES module package",
      providerPackageType: "module",
      expectedDiagnostics: 1,
    },
    {
      name: "a shadowed loader",
      consumerPrefix: "const require = getLoader();\n",
      expectedDiagnostics: 1,
    },
    {
      name: "a competing require of the same cached export",
      consumerPrefix: `
        const formats = require("./utils/provider.js");
        formats.usePathFormat = require("react").useState;
      `,
      expectedDiagnostics: 1,
    },
    {
      name: "an opaque dependency evaluated before capture",
      consumerPrefix: 'require("./initialize");\n',
      initializer: `
        const formats = require("./utils/provider");
        formats.usePathFormat = require("react").useState;
      `,
      expectedDiagnostics: 1,
    },
    {
      name: "an opaque dependency evaluated after capture",
      consumerAfterCapture: 'require("./initialize");\n',
      initializer: "module.exports = () => {};",
      expectedDiagnostics: 1,
    },
    {
      name: "an opaque CommonJS wrapper argument use",
      consumerPrefix: "configure(arguments);\n",
      expectedDiagnostics: 1,
    },
    {
      name: "a native string operation reassigned through destructuring",
      consumerAfterCapture: `
        function replaceStringOperation(replacement) {
          const { constructor: { prototype: operations } } = "";
          [operations.split] = [replacement];
        }
      `,
      expectedDiagnostics: 1,
    },
  ])(
    "checks calls from $name",
    ({
      argument = "prefix + suffix",
      consumerAfterCapture = "",
      consumerPrefix = "",
      expectedDiagnostics,
      extensionlessProvider = false,
      initializer,
      packageType,
      providerPackageType,
      providerSource = provider,
      updatedProvider,
    }) => {
      const directory = realpathSync(mkdtempSync(join(tmpdir(), "rules-of-hooks-commonjs-")));
      try {
        const providerDirectory = join(directory, "utils");
        mkdirSync(providerDirectory);
        writeFileSync(join(directory, "package.json"), JSON.stringify({ type: packageType }));
        if (providerPackageType) {
          writeFileSync(
            join(providerDirectory, "package.json"),
            JSON.stringify({ type: providerPackageType }),
          );
        }
        const providerPath = join(providerDirectory, "provider.js");
        const sourceLength = Math.max(providerSource.length, updatedProvider?.length ?? 0);
        writeFileSync(providerPath, providerSource.padEnd(sourceLength));
        if (initializer) writeFileSync(join(directory, "initialize.js"), initializer);
        if (extensionlessProvider) {
          writeFileSync(
            join(providerDirectory, "provider"),
            "module.exports = { usePathFormat: useExternalHook };",
          );
        }
        const source = `
          ${consumerPrefix}
          const { usePathFormat } = require("./utils/provider");
          ${consumerAfterCapture}
          function createGlobber() {
            const extension = "log";
            const prefix = "events";
            const suffix = \`.demo.\${extension}\`;
            return {
              search: async (pattern) => usePathFormat(${argument}),
            };
          }
          module.exports = createGlobber;
        `;
        const filename = join(directory, "consumer.js");
        writeFileSync(filename, source);
        const lint = () => runRule(rulesOfHooks, source, { filename, forceJsx: false });
        const stableTime = new Date(0);
        if (updatedProvider) utimesSync(providerPath, stableTime, stableTime);
        const result = lint();
        expect(result.parseErrors).toEqual([]);
        expect(result.diagnostics).toHaveLength(expectedDiagnostics);
        if (updatedProvider) {
          writeFileSync(providerPath, updatedProvider.padEnd(sourceLength));
          utimesSync(providerPath, stableTime, stableTime);
          expect(lint().diagnostics).toHaveLength(1);
        }
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    },
  );
});

describe("react-builtins/rules-of-hooks — regressions: same-named non-React useEffectEvent", () => {
  it("does not flag a useEffectEvent imported from a non-React package passed as a prop", () => {
    const result = runTsx(`
      import { useEffectEvent } from "@rocket.chat/fuselage-hooks";
      const MyComponent = ({ onDone }) => {
        const handleChange = useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a non-React useEffectEvent stored in a variable and referenced later", () => {
    const result = runTsx(`
      import { useEffectEvent } from "@rocket.chat/fuselage-hooks";
      const MyComponent = ({ value }) => {
        const handler = useEffectEvent(() => value);
        const wrapped = handler;
        return <button onClick={wrapped}>go</button>;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags React's useEffectEvent when passed around", () => {
    const result = runTsx(`
      import { useEffectEvent } from "react";
      const MyComponent = ({ onDone }) => {
        const handleChange = useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags a renamed React useEffectEvent import when passed around", () => {
    const result = runTsx(`
      import { useEffectEvent as useStableEvent } from "react";
      const MyComponent = ({ onDone }) => {
        const handleChange = useStableEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags useEffectEvent from a wrapped React namespace when passed around", () => {
    const result = runTsx(`
      import * as React from "react";
      const MyComponent = ({ onDone }) => {
        const handleChange = (React as typeof React).useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags useEffectEvent through an immutable React namespace alias", () => {
    const result = runTsx(`
      import * as React from "react";
      const ReactAlias = React;
      const MyComponent = ({ onDone }) => {
        const handleChange = ReactAlias.useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags a bare/unimported useEffectEvent when passed around (parity)", () => {
    const result = runTsx(`
      const MyComponent = ({ onDone }) => {
        const handleChange = useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("does not flag a useEffectEvent polyfill DEFINED in the same module (floating-ui shape) whose result is passed as a prop", () => {
    const result = runTsx(`
      import * as React from "react";
      function useEffectEvent(callback) {
        const ref = React.useRef(callback);
        React.useInsertionEffect(() => {
          ref.current = callback;
        });
        return React.useCallback((...args) => ref.current?.(...args), []);
      }
      const MyComponent = ({ onDone }) => {
        const handleChange = useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a const-bound local useEffectEvent polyfill whose result is returned from a custom hook", () => {
    const result = runTsx(`
      import { useCallback, useRef } from "react";
      const useEffectEvent = (callback) => {
        const ref = useRef(callback);
        ref.current = callback;
        return useCallback((...args) => ref.current(...args), []);
      };
      const useStableHandler = (handler) => {
        return useEffectEvent(handler);
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags React's useEffectEvent result called outside an effect even when a polyfill exists elsewhere", () => {
    const result = runTsx(`
      import { useEffectEvent } from "react";
      const MyComponent = ({ onDone }) => {
        const handleChange = useEffectEvent(() => onDone());
        const wrapped = handleChange;
        return <button onClick={wrapped}>go</button>;
      };
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  // fuzz edge-case wave: the polyfill origin spelled as a member access —
  // `FloatingUI.useEffectEvent(...)` through a namespace imported from a
  // non-React package carries stable-callback semantics too.
  it("does not flag a namespace-imported polyfill (FloatingUI.useEffectEvent) result passed as a prop", () => {
    const result = runTsx(`
      import * as FloatingUI from "@floating-ui/react/utils";
      const MyComponent = ({ onDone }) => {
        const handleChange = FloatingUI.useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a namespace-imported polyfill call passed inline as a prop", () => {
    const result = runTsx(`
      import * as FloatingUI from "@floating-ui/react/utils";
      const MyComponent = ({ onDone }) => {
        return <Child onChange={FloatingUI.useEffectEvent(() => onDone())} />;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags React.useEffectEvent through the React namespace when passed around", () => {
    const result = runTsx(`
      import * as React from "react";
      const MyComponent = ({ onDone }) => {
        const handleChange = React.useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("does not flag a hoisted function-declaration polyfill defined BELOW the component", () => {
    const result = runTsx(`
      import { useCallback, useRef } from "react";
      const MyComponent = ({ onDone }) => {
        const handleChange = useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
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
      import { useEffectEvent } from "react";
      import { makePolyfill } from "./make-polyfill";
      const MyComponent = ({ onDone }) => {
        const useEffectEvent = makePolyfill();
        const handleChange = useEffectEvent(() => onDone());
        return <Child onChange={handleChange} />;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });
});

describe("react-builtins/rules-of-hooks — regressions: underscore-prefixed component bindings", () => {
  it("does not flag hooks in an underscore-prefixed component exported under an alias", () => {
    const result = runTsx(`
      import { useState } from "react";
      const _Calendar = (props) => {
        const [month] = useState(0);
        return <div>{month}</div>;
      };
      export { _Calendar as Calendar };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag hooks in an underscore-prefixed function declaration component", () => {
    const result = runTsx(`
      import { useEffect } from "react";
      function _Menu(props) {
        useEffect(() => {}, []);
        return <ul>{props.children}</ul>;
      }
      export const Menu = _Menu;
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags hooks in an underscore-prefixed lowercase helper", () => {
    const result = runTsx(`
      import { useState } from "react";
      const _computeLayout = () => {
        const [value] = useState(0);
        return value;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags conditional hooks inside an underscore-prefixed component", () => {
    const result = runTsx(`
      import { useState } from "react";
      const _Calendar = ({ visible }) => {
        if (visible) {
          const [month] = useState(0);
          return <div>{month}</div>;
        }
        return null;
      };
      export { _Calendar as Calendar };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: plugin-registration .use([...]) calls", () => {
  it("does not flag SwiperCore.use([...]) at module top level", () => {
    const result = runTsx(`
      import SwiperCore, { Navigation, Pagination, Autoplay } from "swiper";
      SwiperCore.use([Navigation, Pagination, Autoplay]);
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags Hook.use() with non-array arguments at top level (upstream parity)", () => {
    const result = runTsx(`
      Hook.use();
    `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: package-imported member APIs", () => {
  it.each([
    {
      name: "namespace import",
      code: `
        import * as Sinon from "sinon";
        Sinon.useFakeTimers();
      `,
    },
    {
      name: "default import",
      code: `
        import Sinon from "sinon";
        const TimerControl = ({ enabled }) => enabled ? Sinon.useFakeTimers() : null;
      `,
    },
    {
      name: "named import alias",
      code: `
        import { sandbox as Sinon } from "sinon";
        Sinon.useFakeTimers();
      `,
    },
    {
      name: "immutable namespace alias",
      code: `
        import * as SinonApi from "sinon";
        const Sinon = SinonApi;
        Sinon.useFakeTimers();
      `,
    },
    {
      name: "as-wrapped receiver",
      code: `
        import * as Sinon from "sinon";
        (Sinon as typeof Sinon).useFakeTimers();
      `,
    },
    {
      name: "non-null-wrapped receiver",
      code: `
        import * as Sinon from "sinon";
        Sinon!.useFakeTimers();
      `,
    },
    {
      name: "satisfies-wrapped receiver",
      code: `
        import * as Sinon from "sinon";
        (Sinon satisfies typeof Sinon).useFakeTimers();
      `,
    },
  ])("does not flag a use*-named method on a non-React $name", ({ code }) => {
    const result = runTsx(code);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a shadowing local Hook namespace", () => {
    const result = runTsx(`
      import * as SinonApi from "sinon";
      const installTimers = (Sinon) => Sinon.useFakeTimers();
      consume(SinonApi, installTimers);
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a reassigned mutable package alias", () => {
    const result = runTsx(`
      import * as SinonApi from "sinon";
      let Sinon = SinonApi;
      Sinon = { useFakeTimers: () => null };
      Sinon.useFakeTimers();
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a reassigned package import binding", () => {
    const result = runTsx(`
      import Sinon from "sinon";
      Sinon = { useFakeTimers: () => null };
      Sinon.useFakeTimers();
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a reassigned method on a package namespace", () => {
    const result = runTsx(`
      import * as Sinon from "sinon";
      Sinon.useFakeTimers = () => null;
      Sinon.useFakeTimers();
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    {
      name: "relative custom Hook namespace",
      code: `
        import * as FeatureHooks from "./feature-hooks";
        FeatureHooks.useFeature();
      `,
    },
    {
      name: "path-alias custom Hook namespace",
      code: `
        import * as FeatureHooks from "@/feature-hooks";
        FeatureHooks.useFeature();
      `,
    },
    {
      name: "React namespace alias",
      code: `
        import * as ReactRuntime from "react";
        ReactRuntime.useState(0);
      `,
    },
    {
      name: "React ecosystem namespace",
      code: `
        import * as ReactQuery from "@tanstack/react-query";
        ReactQuery.useQuery({ queryKey: ["key"] });
      `,
    },
  ])("still flags a module-level call through a $name", ({ code }) => {
    const result = runTsx(code);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: non-Hook APIs called from classes", () => {
  it("does not flag package-alias imported helpers that borrow the use prefix", () => {
    const result = runTsx(`
      import { useContextView } from "mo/components/contextView";
      class Select {
        constructor() {
          this.contextView = useContextView({ shadowOutline: false });
        }
      }
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags useMediaQuery from usehooks-ts inside a class method", () => {
    const result = runTsx(`
      import { useMediaQuery } from "usehooks-ts";
      class ResponsiveStore {
        useLayout() {
          return useMediaQuery("(min-width: 768px)");
        }
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags useTheme from next-themes inside a class method", () => {
    const result = runTsx(`
      import { useTheme } from "next-themes";
      class ThemeStore {
        use() {
          return useTheme();
        }
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag use-prefixed methods on a default-imported service", () => {
    const result = runTsx(`
      import Tron from "reactotron-react-native";
      import { mst } from "reactotron-mst";
      class Reactotron {
        setup() {
          Tron.useReactNative({ asyncStorage: false });
          Tron.use(mst({ filter: () => true }));
          Tron.use(withCustomActions());
        }
      }
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a relative-imported custom Hook called from a class", () => {
    const result = runTsx(`
      import { useData } from "./use-data";
      class DataService {
        load() {
          return useData();
        }
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a namespace-imported custom Hook called from a class", () => {
    const result = runTsx(`
      import * as FeatureHooks from "./hooks";
      class FeatureService {
        load() {
          return FeatureHooks.useFeature();
        }
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags React Hooks called from a class", () => {
    const result = runTsx(`
      import * as React from "react";
      class StatefulView {
        render() {
          const [value] = React.useState(0);
          return <div>{value}</div>;
        }
      }
    `);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/rules-of-hooks — regressions: use*-named functions imported from non-React packages", () => {
  it("does not flag a package-imported use* function called in a plain helper", () => {
    const result = runTsx(`
      import useBrowser from "@cloudscape-design/browser-test-tools/use-browser";
      const setupTest = (testFn) => {
        return useBrowser(async (browser) => {
          await testFn(browser);
        });
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a package-imported use* function called at module top level", () => {
    const result = runTsx(`
      import { useRegistry } from "some-di-library";
      useRegistry("token");
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a relative-imported use* hook called in a plain helper", () => {
    const result = runTsx(`
      import { useData } from "./use-data";
      const setupTest = () => {
        return useData();
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a package-imported use* hook called conditionally inside a component", () => {
    const result = runTsx(`
      import { useQuery } from "@tanstack/react-query";
      const MyComponent = ({ enabled }) => {
        if (enabled) {
          const result = useQuery({ queryKey: ["x"] });
          return <div>{result.data}</div>;
        }
        return null;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags react-redux useSelector called at module top level", () => {
    const result = runTsx(`
      import { useSelector } from "react-redux";
      const user = useSelector((state) => state.user);
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a @tanstack/react-query useQuery called in a plain utility function", () => {
    const result = runTsx(`
      import { useQuery } from "@tanstack/react-query";
      const loadPosts = () => {
        return useQuery({ queryKey: ["posts"] });
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags next/navigation useRouter called in a plain utility function", () => {
    const result = runTsx(`
      import { useRouter } from "next/navigation";
      const redirectHome = () => {
        const router = useRouter();
        router.push("/");
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a webdriverio-style useBrowser called in a plain function", () => {
    const result = runTsx(`
      import { useBrowser } from "webdriverio";
      const runInBrowser = (testFn) => {
        return useBrowser(async (browser) => {
          await testFn(browser);
        });
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });
});

describe("react-builtins/rules-of-hooks — regressions: hooks in destructuring defaults", () => {
  it("flags a hook call used as a destructuring default value", () => {
    const result = runTsx(`
      import * as React from "react";
      export const useCheckbox = (props) => {
        const { id = React.useId() } = props;
        return id;
      };
    `);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toContain("called conditionally");
  });

  it("does not flag a hook whose RESULT feeds a destructuring default", () => {
    const result = runTsx(`
      import { useId } from "react";
      export const useCheckbox = (props) => {
        const generatedId = useId();
        const { id = generatedId } = props;
        return id;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });
});

describe("react-builtins/rules-of-hooks — regressions: local hook-free use*-named helpers", () => {
  it("does not flag a local hook-free use* helper called conditionally inside a component", () => {
    const result = runTsx(`
      import { useState } from "react";
      const List = ({ deleteItemID, dialogMessage }) => {
        const [name] = useState("");
        const useDelete = (message) => ({ component: message, props: { name } });
        let dialogBox;
        if (deleteItemID) {
          const { component } = useDelete(dialogMessage);
          dialogBox = <div>{component}</div>;
        }
        return dialogBox;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a local hook-free async use* helper called from an event handler", () => {
    const result = runTsx(`
      const HomeView = ({ plugins }) => {
        const usePlugin = async (plugin) => {
          await plugin.apply();
        };
        return <button onClick={() => usePlugin(plugins[0])}>apply</button>;
      };
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a local use* helper that itself calls hooks when called conditionally", () => {
    const result = runTsx(`
      import { useState } from "react";
      const MyComponent = ({ enabled }) => {
        const useToggle = () => {
          const [on] = useState(false);
          return on;
        };
        if (enabled) {
          const on = useToggle();
          return <div>{String(on)}</div>;
        }
        return null;
      };
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });
});

// Verify wave: renoun's `useMDXComponents` is the MDX/Next.js convention
// name for a project-owned components-map getter — a plain function that
// only borrows the `use` prefix, documented as callable from async Server
// Components.
describe("react-builtins/rules-of-hooks — regressions: project-owned useMDXComponents", () => {
  it("does not flag useMDXComponents imported relatively inside an async Server Component", () => {
    const result = runTsx(`
      import { useMDXComponents } from "../mdx/components.tsx";
      export async function Markdown({ children }) {
        const defaultComponents = useMDXComponents();
        return <div>{children}</div>;
      }
    `);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags useMDXComponents imported from a React-ecosystem package in an async component", () => {
    const result = runTsx(`
      import { useMDXComponents } from "@mdx-js/react";
      export async function Markdown({ children }) {
        const defaultComponents = useMDXComponents();
        return <div>{children}</div>;
      }
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("still flags a real React hook inside an async component", () => {
    const result = runTsx(`
      import { useState } from "react";
      export async function Markdown({ children }) {
        const [value] = useState(0);
        return <div>{children}{value}</div>;
      }
    `);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });
});

// Verify wave: cloudscape guards a dev-only useEffect behind a build-time
// `isDevelopment` constant and suppresses the upstream rule by name; hook
// order is identical on every render of a given build, so the author's
// explicit `eslint-disable-next-line react-hooks/rules-of-hooks` must be
// honored (oxlint's disable handling only matches our rule id).
describe("react-builtins/rules-of-hooks — regressions: upstream disable-comment suppression", () => {
  const withTempFile = (code: string, run: (filename: string) => void): void => {
    const directory = mkdtempSync(join(tmpdir(), "rules-of-hooks-suppression-"));
    const filename = join(directory, "fixture.tsx");
    writeFileSync(filename, code);
    clearRulesOfHooksSuppressionCache();
    try {
      run(filename);
    } finally {
      rmSync(directory, { recursive: true, force: true });
      clearRulesOfHooksSuppressionCache();
    }
  };

  it("honors eslint-disable-next-line react-hooks/rules-of-hooks on a guarded useEffect", () => {
    const code = [
      'import { useEffect } from "react";',
      "function SideNavigation({ items }) {",
      "  if (isDevelopment) {",
      "    // eslint-disable-next-line react-hooks/rules-of-hooks",
      "    useEffect(() => checkDuplicateHrefs(items), [items]);",
      "  }",
      "  return <nav />;",
      "}",
    ].join("\n");
    withTempFile(code, (filename) => {
      const result = runRule(rulesOfHooks, code, { filename });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  it("still flags the same guarded useEffect without a disable comment", () => {
    const code = [
      'import { useEffect } from "react";',
      "function SideNavigation({ items }) {",
      "  if (isDevelopment) {",
      "    useEffect(() => checkDuplicateHrefs(items), [items]);",
      "  }",
      "  return <nav />;",
      "}",
    ].join("\n");
    withTempFile(code, (filename) => {
      const result = runRule(rulesOfHooks, code, { filename });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.length).toBeGreaterThan(0);
    });
  });

  it("ignores disable comments naming a different rule", () => {
    const code = [
      'import { useEffect } from "react";',
      "function SideNavigation({ items }) {",
      "  if (isDevelopment) {",
      "    // eslint-disable-next-line no-console",
      "    useEffect(() => checkDuplicateHrefs(items), [items]);",
      "  }",
      "  return <nav />;",
      "}",
    ].join("\n");
    withTempFile(code, (filename) => {
      const result = runRule(rulesOfHooks, code, { filename });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.length).toBeGreaterThan(0);
    });
  });
});

describe("react-builtins/rules-of-hooks — local member use bindings", () => {
  it.each([
    "declare const Service: { use: (callback: (value: string) => unknown) => unknown };",
    'const Service = { use: (callback) => callback("value") };',
    'class Service { static use(callback) { return callback("value"); } }',
    'import { useState as Service } from "react";',
    'import { use as Service } from "react";',
    "const Service = React.useState;",
  ])("allows non-namespace .use calls: %s", (declaration) => {
    expect(
      runTsx(`
      import * as React from "react";
      ${declaration}
      export const fixture = async () => { Service.use((value) => value); };
    `).diagnostics,
    ).toHaveLength(0);
  });

  it("allows a parameter that shadows the React namespace", () => {
    expect(
      runTsx(`
      import * as React from "react";
      export const fixture = async (React) => { React.use((value) => value); };
    `).diagnostics,
    ).toHaveLength(0);
  });

  it("allows a shadowed require that returns a local service", () => {
    expect(
      runTsx(`
      export const fixture = async (require) => {
        const Service = require("react");
        Service.use((value) => value);
      };
    `).diagnostics,
    ).toHaveLength(0);
  });

  it.each([
    'import * as ReactApi from "react";',
    'import ReactApi from "react";',
    'import { default as ReactApi } from "react";',
    'import * as React from "react"; const ReactApi = React;',
    'const ReactApi = require("react");',
    'const React = require("react"); const ReactApi = React;',
    'import ReactApi = require("react");',
  ])("keeps async React.use diagnostics: %s", (declaration) => {
    const diagnostics = runTsx(`
      ${declaration}
      export const App = async () => { ReactApi.use(promise); return null; };
    `).diagnostics;
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.message).toContain("async function");
  });
});

describe("CommonJS component registration APIs", () => {
  it.each([
    `var Registry = require('react_ujs'); Registry.useContext(context);`,
    `const Registry = require('react_ujs'); Registry.useContexts(contexts);`,
    `import Registry from 'react_ujs'; Registry.useContext(context);`,
    `import * as Registry from 'react_ujs'; Registry.useContexts(contexts);`,
  ])("accepts framework registration: %s", (code) => {
    expect(runRule(rulesOfHooks, code).diagnostics).toEqual([]);
  });
  it.each([
    `const React = require('react'); React.useContext(context);`,
    `var Registry = require('react_ujs'); Registry = React; Registry.useContext(context);`,
    `const Registry = require('react_ujs'); Registry.useContext = useContext; Registry.useContext(context);`,
    `const require = load; const Registry = require('react_ujs'); Registry.useContext(context);`,
    `const Registry = require('./hooks'); Registry.useContext(context);`,
    `const Registry = require('react_ujs').Hooks; Registry.useContext(context);`,
    `const Registry = require('react_ujs'); Registry.useState(0);`,
  ])("retains hook enforcement without proven registration: %s", (code) => {
    expect(runRule(rulesOfHooks, code).diagnostics).toHaveLength(1);
  });
});
describe("non-React runtime hook names", () => {
  it.each([
    `import {createSignal} from 'solid-js'; import {useData} from './store'; export const useSelection = (enabled) => { if (enabled) return useData(); };`,
    `import {component$} from '@builder.io/qwik'; import {useData} from './store'; const create = async () => useData();`,
  ])("does not apply React hook ordering to another runtime: %s", (code) => {
    expect(runRule(rulesOfHooks, code).diagnostics).toEqual([]);
  });
  it.each([
    `import {createSignal} from 'solid-js'; import {useState} from 'react'; const Panel = ({enabled}) => { if (enabled) useState(0); return null; };`,
    `import type {Accessor} from 'solid-js'; import {useData} from './store'; const Panel = ({enabled}) => { if (enabled) useData(); return null; };`,
    `import {useData} from './store'; const Panel = ({enabled}) => { if (enabled) useData(); return null; };`,
  ])("retains React and unproven hook checks: %s", (code) => {
    expect(runRule(rulesOfHooks, code).diagnostics).toHaveLength(1);
  });
});

describe("named render functions passed to React wrappers", () => {
  it.each([
    "function $Panel(props, ref) { useState(false); return null; } const Panel = React.forwardRef($Panel);",
    "const renderPanel = (props, ref) => { useState(false); return null; }; const Panel = React.forwardRef(renderPanel);",
    "function $Panel() { useState(false); return null; } const Panel = wrap($Panel);",
    "function $Panel() { useState(false); return null; } const Panel = React.memo($Panel);",
  ])("accepts a named render callback: %s", (code) => {
    const result = runRule(
      rulesOfHooks,
      `import React, {useState, forwardRef as wrap} from 'react'; ${code}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    "function $Panel() { if (enabled) useState(false); return null; } const Panel = React.forwardRef($Panel);",
    "function $Panel() { useState(false); return null; } const Panel = React.memo(Component, $Panel);",
    "function $Panel() { useState(false); return null; } const forwardRef = createUtility(); const Panel = forwardRef($Panel);",
    "function $Panel() { useState(false); return null; } const Panel = unrelated($Panel);",
    "function $Panel() { useState(false); return null; } $Panel = replacement; const Panel = React.forwardRef($Panel);",
    "function $Panel() { const handler = () => useState(false); return null; } const Panel = React.forwardRef($Panel);",
  ])("keeps conditional, nested, and non-render callback warnings: %s", (code) => {
    const result = runRule(rulesOfHooks, `import React, {useState} from 'react'; ${code}`);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("Angular component ownership", () => {
  it.each([
    `import {Component} from '@angular/core'; import {useLocale} from './locale'; @Component({}) class Sidebar { locale = useLocale(); }`,
    `import {Component as View} from '@angular/core'; import {useLocale} from './locale'; @View({}) class Sidebar { locale = useLocale(); }`,
    `import * as Angular from '@angular/core'; import {useLocale} from './locale'; @Angular.Component({}) class Sidebar { locale = useLocale(); }`,
  ])("does not infer React hooks for an Angular-owned helper: %s", (code) => {
    expect(runRule(rulesOfHooks, code).diagnostics).toEqual([]);
  });
  it.each([
    `import {Component} from '@angular/core'; import {useState} from 'react'; @Component({}) class Sidebar { value = useState(0); }`,
    `import {Component} from '@angular/core'; import {useSelector} from 'react-redux'; @Component({}) class Sidebar { value = useSelector(select); }`,
    `const Component = decorate; import {useLocale} from './locale'; @Component({}) class Sidebar { value = useLocale(); }`,
    `import {Component} from '@angular/core'; import {useLocale} from './locale'; class Sidebar { value = useLocale(); }`,
    `import {Component} from '@angular/core'; import {useLocale} from './react-locale'; @Component({}) class Sidebar { value = useLocale(); }`,
  ])("keeps React or unproven class hook checks: %s", (code) => {
    expect(runRule(rulesOfHooks, code).diagnostics).toHaveLength(1);
  });
});

describe("imported static data getters", () => {
  it.each([
    ['const value = "ready"; const alias = value; export const useData = () => `${alias}`;', 0],
    ["const value = null; export const useData = () => `${value}`;", 0],
    [
      'import {useState} from "react"; const value = {}; value.toString = () => useState(0)[0]; export const useData = () => `${value}`;',
      1,
    ],
    [
      'import {useState} from "react"; const value = []; const alias = value; value.toString = () => useState(0)[0]; export const useData = () => `${alias}`;',
      1,
    ],
    [
      'import {useState} from "react"; const value = /ready/; value.toString = () => useState(0)[0]; export const useData = () => `${value}`;',
      1,
    ],
    ["const script = `print records`; export const useData = () => ({script});", 0],
    ['export function useData() { return {label: "Ready", values: [1, 2]}; }', 0],
    ['import {useState} from "react"; export const useData = () => useState(0);', 1],
    ["export const useData = () => object.current;", 1],
    ["export const useData = () => other();", 1],
    ["export const useData = (value = useOther()) => ({value});", 1],
    ['export function useData() { return "ready"; } useData = other;', 1],
    ["export const useData = () => ({get value() { return useOther(); }});", 1],
  ])("checks the resolved getter body: %s", (helper, expectedCount) => {
    const directory = mkdtempSync(join(tmpdir(), "hook-data-getter-"));
    try {
      writeFileSync(join(directory, "data.ts"), helper);
      const result = runRule(
        rulesOfHooks,
        `
        import {useData} from './data';
        export class Repository { read() { return useData(); } }
      `,
        { filename: join(directory, "repository.ts") },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(expectedCount);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe("non-React Vidstack layout utility", () => {
  it.each([
    { callCount: NON_REACT_UTILITY_WORK_SMALL_CALL_COUNT, mutation: "" },
    { callCount: NON_REACT_UTILITY_WORK_LARGE_CALL_COUNT, mutation: "" },
    {
      callCount: NON_REACT_UTILITY_WORK_SMALL_CALL_COUNT,
      mutation: "usePlyrLayoutClasses = replacement;",
    },
    {
      callCount: NON_REACT_UTILITY_WORK_LARGE_CALL_COUNT,
      mutation: "usePlyrLayoutClasses = replacement;",
    },
  ])("checks each imported reference once: $callCount $mutation", ({ callCount, mutation }) => {
    let referenceFlagReads = 0;
    let importedReferenceCount = 0;
    const profiledRule: typeof rulesOfHooks = {
      ...rulesOfHooks,
      create: (context) => {
        const symbol = context.scopes.rootScope.symbols.find(
          (candidate) => candidate.name === "usePlyrLayoutClasses",
        );
        if (!symbol) throw new Error("Expected layout utility import binding");
        importedReferenceCount = symbol.references.length;
        for (const reference of symbol.references) {
          const originalFlag = reference.flag;
          Object.defineProperty(reference, "flag", {
            configurable: true,
            get: () => {
              referenceFlagReads += 1;
              return originalFlag;
            },
          });
        }
        return rulesOfHooks.create(context);
      },
    };
    const components = Array.from(
      { length: callCount },
      (_, componentIndex) =>
        `export const Panel${componentIndex} = ({ element, context }) => { useEffect(() => { if (!element) return; return usePlyrLayoutClasses(element, context); }, [element, context]); return <section />; };`,
    ).join("\n");
    const result = runRule(
      profiledRule,
      `import { useEffect } from "react"; import { usePlyrLayoutClasses } from "vidstack"; ${components} ${mutation}`,
      { filename: "panels.tsx" },
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(mutation ? callCount : 0);
    expect(referenceFlagReads).toBeGreaterThan(0);
    expect(referenceFlagReads).toBeLessThanOrEqual(importedReferenceCount);
  });

  it.each([
    ['import { usePlyrLayoutClasses } from "vidstack";', "usePlyrLayoutClasses(element, context)"],
    [
      'import { usePlyrLayoutClasses as useLayoutClasses } from "vidstack";',
      "useLayoutClasses(element, context)",
    ],
  ])("accepts the exact imported utility: %s", (declaration, call) => {
    const result = runTsx(`
      import { useEffect } from "react";
      ${declaration}
      export const Panel = ({ element, context }) => {
        useEffect(() => {
          if (!element) return;
          return ${call};
        }, [element, context]);
        return <section />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    "export const Panel = ({element, context, enabled}) => { if (enabled) usePlyrLayoutClasses(element, context); return <section />; };",
    "export const Panel = async ({element, context}) => { usePlyrLayoutClasses(element, context); return <section />; };",
  ])("does not assign React ordering to the utility: %s", (component) => {
    const result = runTsx(`import {usePlyrLayoutClasses} from "vidstack"; ${component}`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ['import {usePlyrLayoutClasses} from "./layout";', "usePlyrLayoutClasses(element, context)"],
    [
      'import {usePlyrLayoutClasses} from "other-runtime";',
      "usePlyrLayoutClasses(element, context)",
    ],
    [
      'import {usePlyrLayoutClasses} from "maverick.js/react";',
      "usePlyrLayoutClasses(element, context)",
    ],
    ['import usePlyrLayoutClasses from "vidstack";', "usePlyrLayoutClasses(element, context)"],
    [
      'import type {usePlyrLayoutClasses} from "vidstack";',
      "usePlyrLayoutClasses(element, context)",
    ],
    ['import {useUnknown} from "vidstack";', "useUnknown(element, context)"],
    ['import {useState as useCounter} from "react";', "useCounter(0)"],
    ['import {useQuery} from "@tanstack/react-query";', "useQuery({})"],
    [
      'import {usePlyrLayoutClasses as importedUtility} from "vidstack"; const useLayoutClasses = importedUtility;',
      "useLayoutClasses(element, context)",
    ],
    [
      "const usePlyrLayoutClasses = () => { const [value] = useState(0); return value; };",
      "usePlyrLayoutClasses(element, context)",
    ],
  ])("keeps unproven nested Hook checks: %s", (declaration, call) => {
    const result = runTsx(`
      import { useEffect, useState } from "react";
      ${declaration}
      export const Panel = ({ element, context }) => {
        useEffect(() => {
          if (!element) return;
          return ${call};
        }, [element, context]);
        return <section />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "usePlyrLayoutClasses = replacement;",
    "({utility: usePlyrLayoutClasses} = replacement);",
    "for (usePlyrLayoutClasses of replacements) {}",
  ])("keeps checks after an imported binding is written: %s", (mutation) => {
    const result = runTsx(`
      import { useEffect } from "react";
      import { usePlyrLayoutClasses } from "vidstack";
      ${mutation}
      export const Panel = ({ element, context }) => {
        useEffect(() => usePlyrLayoutClasses(element, context), [element, context]);
        return <section />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not exempt a genuine Hook that shadows the imported utility", () => {
    const result = runTsx(`
      import { useEffect, useState } from "react";
      import { usePlyrLayoutClasses } from "vidstack";
      export const Panel = () => {
        const usePlyrLayoutClasses = () => useState(0);
        useEffect(() => usePlyrLayoutClasses(), []);
        return <section />;
      };
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("async imported data getters", () => {
  it.each(
    [
      {
        name: "a primitive returned by an explicit TypeScript module",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider: "export const useData = async function () { return 3; };",
        extra: {},
        posixOnly: false,
        warningCount: 0,
      },
      {
        name: "a primitive const returned by an explicit JavaScript module",
        loader: "loader.mjs",
        providerFile: "data.mjs",
        entry: 'import { useData as useReader } from "./data.mjs";',
        call: "useReader()",
        provider: 'const value = "ready"; export const useData = async () => value;',
        extra: {},
        posixOnly: false,
        warningCount: 0,
      },
      {
        name: "an async React Hook from the same file",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider:
          'import { useState } from "react"; export async function useData() { return useState(3)[0]; }',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a default parameter that calls a Hook",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider:
          'import { useState } from "react"; export async function useData(value = useState(3)[0]) { return 3; }',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "an object result",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider: 'export async function useData() { return { label: "Ready" }; }',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "an unknown call",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider: "export async function useData() { return lookup(); }",
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "an extensionless request",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data";',
        call: "useData()",
        provider: "export const useData = async () => 3;",
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a JavaScript specifier resolved to a TypeScript file",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mjs";',
        call: "useData()",
        provider: "export const useData = async () => 3;",
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a real Hook on a default export with a colliding named export",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import Data from "./data.mts";',
        call: "Data.useData()",
        provider:
          'import { useState } from "react"; export const useData = async () => 3; export default { useData: () => useState(3)[0] };',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a real Hook destructured from a default export",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import Data from "./data.mts"; const { useData } = Data;',
        call: "useData()",
        provider:
          'import { useState } from "react"; export const useData = async () => 3; export default { useData: () => useState(3)[0] };',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a supplier that replaces its CommonJS export",
        loader: "loader.ts",
        providerFile: "data.ts",
        entry: 'import { useData } from "./data.ts";',
        call: "useData()",
        provider:
          'import { useState } from "react"; export async function useData() { return 3; } module.exports.useData = () => useState(3)[0];',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a caller that replaces the required export",
        loader: "loader.ts",
        providerFile: "data.ts",
        entry:
          'import { useData } from "./data.ts"; import { useState } from "react"; const provider = require("./data.ts"); provider.useData = () => useState(3)[0];',
        call: "useData()",
        provider: "export async function useData() { return 3; }",
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a TypeScript importer with an ambiguous module format",
        loader: "loader.ts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider: "export const useData = async () => 3;",
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a mutable exported function declaration",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider: "export async function useData() { return 3; }",
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a live export reassigned through a pattern",
        loader: "loader.mts",
        providerFile: "data.mts",
        entry: 'import { useData } from "./data.mts";',
        call: "useData()",
        provider:
          'import { useState } from "react"; export async function useData() { return 3; } ({ useData } = { useData: () => useState(3)[0] });',
        extra: {},
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a specifier whose fragment selects another physical file",
        loader: "loader.mts",
        providerFile: "data.mjs#version.mjs",
        entry: 'import { useData } from "./data.mjs#version.mjs";',
        call: "useData()",
        provider: "export const useData = async () => 3;",
        extra: {
          "data.mjs":
            'import { useState } from "react"; export const useData = async () => useState(3)[0];',
        },
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a specifier with an encoded character",
        loader: "loader.mts",
        providerFile: "data%23version.mjs",
        entry: 'import { useData } from "./data%23version.mjs";',
        call: "useData()",
        provider: "export const useData = async () => 3;",
        extra: {
          "data#version.mjs":
            'import { useState } from "react"; export const useData = async () => useState(3)[0];',
        },
        posixOnly: false,
        warningCount: 1,
      },
      {
        name: "a POSIX filename containing a literal backslash",
        loader: "loader.mts",
        providerFile: "directory\\data.mjs",
        entry: 'import { useData } from "./directory\\\\data.mjs";',
        call: "useData()",
        provider: "export const useData = async () => 3;",
        extra: {
          "directory/data.mjs":
            'import { useState } from "react"; export const useData = async () => useState(3)[0];',
        },
        posixOnly: true,
        warningCount: 1,
      },
    ].filter(({ posixOnly }) => !posixOnly || sep === "/"),
  )("checks $name", ({ loader, providerFile, entry, call, provider, extra, warningCount }) => {
    const directory = mkdtempSync(join(tmpdir(), "async-hook-data-getter-"));
    try {
      writeFileSync(join(directory, providerFile), provider);
      for (const [file, code] of Object.entries(extra)) {
        const destination = join(directory, file);
        mkdirSync(dirname(destination), { recursive: true });
        writeFileSync(destination, code);
      }
      const result = runRule(
        rulesOfHooks,
        `${entry}\nexport async function load() { return await ${call}; }`,
        { filename: join(directory, loader) },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(warningCount);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe("react-builtins/rules-of-hooks — named React use aliases", () => {
  it.each([
    ["in a conditional", "return enabled ? useValue(context) : null;"],
    ["inside a loop", "for (const resource of contexts) useValue(resource); return null;"],
    ["after an early return", "if (!enabled) return null; return useValue(context);"],
  ])("allows an exact named React use alias %s", (_name, body) => {
    const result = runTsx(`
      import { use as useValue } from "react";
      export function Example({ context, contexts, enabled }) { ${body} }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    [
      "wrapped in try/catch",
      'import { use as useValue } from "react";',
      "function Example() { try { return useValue(resource); } catch { return null; } }",
    ],
    [
      "in an event handler",
      'import { use as useValue } from "react";',
      "function Example() { return <button onClick={() => useValue(context)}>Read</button>; }",
    ],
    [
      "in an async component",
      'import { use as useValue } from "react";',
      "async function Example() { return useValue(context); }",
    ],
    [
      "at module scope",
      'import { use as useValue } from "react";',
      "const value = useValue(context);",
    ],
    [
      "aliased from a regular React Hook",
      'import { useContext as useValue } from "react";',
      "function Example({ enabled }) { return enabled ? useValue(context) : null; }",
    ],
    [
      "imported from another module",
      'import { use as useValue } from "./hooks.js";',
      "function Example({ enabled }) { return enabled ? useValue(context) : null; }",
    ],
    [
      "shadowed by another React Hook",
      'import { use as useValue, useContext } from "react";',
      "function Example({ enabled }) { const useValue = useContext; return enabled ? useValue(context) : null; }",
    ],
  ])("preserves the warning %s", (_name, declaration, body) => {
    const result = runTsx(`${declaration}
${body}`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
