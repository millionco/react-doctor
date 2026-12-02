import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noSetStateAfterAwaitInEffect } from "./no-set-state-after-await-in-effect.js";

describe("erased native ref loader providers", () => {
  const source =
    'import {useEffect,useRef,useState} from "react"; const Panel=({id,load})=>{const[value,setValue]=useState(null);const sequence=useRef(0);const callback=async()=>{const snapshot=sequence.current;await load(id);if(snapshot===sequence.current)setValue(id);};const holder=useRef(callback);useEffect(()=>{holder.current=callback;},[callback]);useEffect(()=>{sequence.current++;callback();},[id]);return <output>{value}</output>;};';
  it.each([
    'declare const require: any; require("react").useRef=customRef;',
    'import type require = require("./types"); require("react").useRef=customRef;',
    'namespace require {}require("react").useRef=customRef;',
    'namespace require {export namespace Shape {export interface Marker {}}}require("react").useRef=customRef;',
    'declare function require(source: string): any; require("react").useRef=customRef;',
    'declare const require: any; (require as any)("react").useRef=customRef;',
  ])("retains a runtime provider replacement through %s", (exposure) => {
    const result = runRule(noSetStateAfterAwaitInEffect, `${exposure}${source}`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it.each([
    "declare const require: any;",
    'const require=()=>({});require("metadata");',
    'function require(){return {useRef:customRef};} namespace require {export interface Marker {}} require("react").useRef=customRef;',
    'const require=()=>({useRef:customRef});interface require {} require("react").useRef=customRef;',
  ])("allows inert declarations and real local loaders: %s", (metadata) => {
    const result = runRule(noSetStateAfterAwaitInEffect, `${metadata}${source}`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });
});

describe("no-set-state-after-await-in-effect", () => {
  it.each([
    {
      name: "direct-operand",
      body: "await setValue(query);",
      expected: 0,
    },
    {
      name: "nested-await",
      body: "await await setValue(query);",
      expected: 0,
    },
    {
      name: "return-await",
      body: "return await setValue(query);",
      expected: 0,
    },
    {
      name: "initializer-await",
      body: "const next = await setValue(query);",
      expected: 0,
    },
    {
      name: "parenthesized-operand",
      body: "await (setValue(query));",
      expected: 0,
    },
    {
      name: "setter-before-await",
      body: "setValue(query); await load(query);",
      expected: 0,
    },
    {
      name: "awaited-setter-argument",
      body: "setValue(await load(query));",
      expected: 1,
    },
    {
      name: "separate-await",
      body: "await load(query); setValue(query);",
      expected: 1,
    },
    {
      name: "prior-await-direct-operand",
      body: "await load(query); await setValue(query);",
      expected: 1,
    },
    {
      name: "nested-await-sequence",
      body: "await (await load(query), setValue(query));",
      expected: 1,
    },
    {
      name: "nested-for-await",
      body: "while (query) { for await (const item of stream(query)) setValue(item) }",
      expected: 1,
    },
    {
      name: "deferred-callback",
      body: "queueMicrotask(async () => { await setValue(query); });",
      expected: 1,
    },
  ])("preserves evaluation order for $name", ({ body, expected }) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useState } from "react";
        function Widget({ query }) {
          const [value, setValue] = useState("");
          useEffect(() => {
            const update = async () => { ${body} };
            update();
          }, [query]);
          return <span>{value}</span>;
        }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  it("flags a declared-then-called inner async function that sets state after await", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const Note = ({ id }) => {
        const [note, setNote] = useState(null);
        useEffect(() => {
          const fetchData = async () => {
            const data = await load(id);
            setNote(data);
          };
          fetchData();
        }, [id]);
        return null;
      };
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an async IIFE that sets state after await when deps can change", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const Pricing = ({ catalogId }) => {
        const [imports, setLocalCatalogImport] = useState([]);
        useEffect(() => {
          (async () => {
            const res = await getCatalogImports(catalogId);
            setLocalCatalogImport(res);
          })();
        }, [catalogId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a useReducer dispatch called after await when deps can change", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const Widget = ({ query }) => {
        const [state, dispatch] = useReducer(reducer, {});
        useEffect(() => {
          async function run() {
            const data = await load(query);
            dispatch({ type: "set", data });
          }
          run();
        }, [query]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an uncancelled Promise.all write when callback and row dependencies change", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const Rows = ({ createRow, rowIds }) => {
         const [rows, setRows] = useState([]);
         useEffect(() => {
           void (async () => {
             const loadedRows = await Promise.all(
               rowIds.map(async (rowId) => createRow(rowId)),
             );
             setRows(loadedRows);
           })();
         }, [createRow, rowIds]);
         return rows.length;
       };`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an unguarded post-await setter when the deps argument is omitted", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = () => {
        const [user, setUser] = useState(null);
        useEffect(() => {
          (async () => {
            const u = await load();
            setUser(u);
          })();
        });
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a setter whose argument contains the await, like setUser(await load())", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ id }) => {
        const [user, setUser] = useState(null);
        useEffect(() => {
          (async () => {
            setUser(await load(id));
          })();
        }, [id]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags streaming setters inside a for await...of loop when deps can change", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ topic }) => {
        const [chunks, setChunks] = useState([]);
        useEffect(() => {
          (async () => {
            for await (const chunk of stream(topic)) {
              setChunks((prev) => prev.concat(chunk));
            }
          })();
        }, [topic]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a mount-only effect (empty deps) — the one-shot fetch idiom from TaskTrove/dtale cannot re-run out of order", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const AboutModal = () => {
        const [version, setVersion] = useState("");
        useEffect(() => {
          (async () => {
            const res = await getVersionInfo();
            setVersion(res.version);
          })();
        }, []);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag when every dependency is a stable-identity binding (setter/ref) — deps that never change identity cannot cause overlapping re-runs", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = () => {
        const [user, setUser] = useState(null);
        const storeRef = useRef(null);
        useEffect(() => {
          const run = async () => {
            const u = await load();
            setUser(u);
          };
          run();
        }, [setUser, storeRef]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag when the effect callback is itself async (owned by another rule)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ id }) => {
        const [user, setUser] = useState(null);
        useEffect(async () => {
          const u = await load(id);
          setUser(u);
        }, [id]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags when cleanup writes a cancellation flag that does not guard the setter", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ userId }) => {
        const [user, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const u = await load(userId);
            setUser(u);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag when the setter is gated behind a mounted flag", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ userId }) => {
        const [user, setUser] = useState(null);
        useEffect(() => {
          let isMounted = true;
          const run = async () => {
            const u = await load(userId);
            if (isMounted) setUser(u);
          };
          run();
          return () => { isMounted = false; };
        }, [userId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag cleanup-backed compound stale-request guards", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ userId }) => {
        const [user, setUser] = useState(null);
        const activeUserIdRef = useRef(userId);
        activeUserIdRef.current = userId;
        useEffect(() => {
          let cancelled = false;
          const requestUserId = userId;
          const run = async () => {
            const loadedUser = await load(requestUserId);
            if (cancelled || activeUserIdRef.current !== requestUserId) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not require cleanup on effect paths that return before starting async work", () => {
    const directResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          if (!enabled) return;
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          run();
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    const nestedResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          if (!enabled) return;
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => run();
          start();
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    expect(directResult.diagnostics).toHaveLength(0);
    expect(nestedResult.diagnostics).toHaveLength(0);
  });

  it("resolves unreassigned let and var async helpers invoked by an effect", () => {
    const letResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => {
            const user = await load(userId);
            setUser(user);
          };
          run();
        }, [userId]);
      };`,
    );
    const varResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          var run = async function () {
            const user = await load(userId);
            setUser(user);
          };
          run();
        }, [userId]);
      };`,
    );
    expect(letResult.diagnostics).toHaveLength(1);
    expect(varResult.diagnostics).toHaveLength(1);
  });

  it("does not attribute a call to a let-bound helper replaced before invocation", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => {
            const user = await load(userId);
            setUser(user);
          };
          run = () => {};
          run();
        }, [userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("requires a mutable helper initializer to execute before invocation", () => {
    const letResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          run();
          let run = async () => {
            const user = await load(userId);
            setUser(user);
          };
        }, [userId]);
      };`,
    );
    const varResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          run();
          var run = async () => {
            const user = await load(userId);
            setUser(user);
          };
        }, [userId]);
      };`,
    );
    expect(letResult.diagnostics).toHaveLength(0);
    expect(varResult.diagnostics).toHaveLength(0);
  });

  it("keeps reassigned mutable helpers outside the initialized-helper contract", () => {
    const laterWriteResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => {
            const user = await load(userId);
            setUser(user);
          };
          run();
          run = () => {};
        }, [userId]);
      };`,
    );
    const unreachableWriteResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => {
            const user = await load(userId);
            setUser(user);
          };
          const replace = () => {
            run = () => {};
          };
          run();
        }, [userId]);
      };`,
    );
    expect(laterWriteResult.diagnostics).toHaveLength(0);
    expect(unreachableWriteResult.diagnostics).toHaveLength(0);
  });

  it("tracks mutable helpers through wrappers and component scope", () => {
    const sources = [
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => { await load(userId); setUser(userId); };
          const start = () => run();
          start();
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        let run = async () => { await load(userId); setUser(userId); };
        useEffect(() => { run(); }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => { run(); }, [userId]);
        var run = async () => { await load(userId); setUser(userId); };
      };`,
    ];
    expect(
      sources.map((source) => runRule(noSetStateAfterAwaitInEffect, source).diagnostics.length),
    ).toEqual([1, 1, 1]);
  });

  it("requires nested mutable helpers to initialize before their wrapper declaration", () => {
    const sources = [
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          const start = () => run();
          start();
          let run = async () => { await load(userId); setUser(userId); };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          const start = () => run();
          let run = async () => { await load(userId); setUser(userId); };
          start();
        }, [userId]);
      };`,
    ];
    for (const source of sources) {
      expect(runRule(noSetStateAfterAwaitInEffect, source).diagnostics).toHaveLength(0);
    }
  });

  it("keeps assigned mutable helpers outside the initialized-helper contract", () => {
    const sources = [
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run;
          run = async () => { await load(userId); setUser(userId); };
          run();
        }, [userId]);
      };`,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run;
          if (enabled) run = async () => { await load(userId); setUser(userId); };
          run();
        }, [enabled, userId]);
      };`,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => { await load(userId); setUser(userId); };
          if (enabled) run = () => {};
          run();
        }, [enabled, userId]);
      };`,
    ];
    for (const source of sources) {
      expect(runRule(noSetStateAfterAwaitInEffect, source).diagnostics).toHaveLength(0);
    }
  });

  it("tracks initialized mutable helpers through const aliases but not assignment IIFEs", () => {
    const aliasResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run = async () => { await load(userId); setUser(userId); };
          const start = run;
          start();
        }, [userId]);
      };`,
    );
    const assignmentIifeResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let run;
          (run = async () => { await load(userId); setUser(userId); })();
        }, [userId]);
      };`,
    );
    expect(aliasResult.diagnostics).toHaveLength(1);
    expect(assignmentIifeResult.diagnostics).toHaveLength(0);
  });

  it("bounds initialized mutable helper discovery across wide wrapper graphs", () => {
    const helpers = Array.from(
      { length: 400 },
      (_, helperIndex) => `
        let run${helperIndex} = async () => {
          await load(userId);
          setUser(userId);
        };
        const start${helperIndex} = () => run${helperIndex}();
        start${helperIndex}();`,
    ).join("\n");
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          ${helpers}
        }, [userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("stays quiet when a wrapper conditionally starts the guarded async work", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => {
            if (enabled) run();
          };
          start();
          if (!enabled) return;
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("preserves conditional gates across nested wrappers", () => {
    const safeResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const innerStart = () => run();
          const start = () => {
            if (enabled) innerStart();
          };
          start();
          if (!enabled) return;
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    const bypassResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, skipCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const innerStart = () => run();
          const start = () => {
            if (enabled) innerStart();
          };
          start();
          if (enabled && skipCleanup) return;
          return () => { cancelled = true; };
        }, [enabled, skipCleanup, userId]);
      };`,
    );
    expect(safeResult.diagnostics).toHaveLength(0);
    expect(bypassResult.diagnostics).toHaveLength(1);
  });

  it("correlates direct and wrapped conditional effect call sites with cleanup exits", () => {
    const directResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          if (enabled) run();
          if (!enabled) return;
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    const wrappedResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => run();
          if (enabled) start();
          if (!enabled) return;
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    const bypassResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, skipCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          if (enabled) run();
          if (enabled && skipCleanup) return;
          return () => { cancelled = true; };
        }, [enabled, skipCleanup, userId]);
      };`,
    );
    expect(directResult.diagnostics).toHaveLength(0);
    expect(wrappedResult.diagnostics).toHaveLength(0);
    expect(bypassResult.diagnostics).toHaveLength(1);
  });

  it("bounds conditional invocation analysis on diamond wrapper graphs", () => {
    const diamondDepth = 30;
    const wrapperDeclarations = Array.from({ length: diamondDepth }, (_, wrapperIndex) =>
      wrapperIndex === 0
        ? "const start0 = () => run();"
        : `const start${wrapperIndex} = () => {
            if (enabled) start${wrapperIndex - 1}();
            if (enabled) start${wrapperIndex - 1}();
          };`,
    ).join("\n");
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          ${wrapperDeclarations}
          start${diamondDepth - 1}();
          if (!enabled) return;
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not cache incomplete reachability across recursive wrapper cycles", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const a = (depth) => {
            if (depth > 0) b(depth - 1);
            else run();
          };
          const b = (depth) => a(depth);
          if (enabled) {
            a(0);
            return () => { cancelled = true; };
          }
          b(0);
          return;
        }, [enabled, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("reports conditionally invoked async work without a matching cleanup guard", () => {
    const conditionalResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          const run = async () => {
            const user = await load(userId);
            setUser(user);
          };
          const start = () => {
            if (enabled) run();
          };
          start();
        }, [enabled, userId]);
      };`,
    );
    const unrelatedCleanupResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          const run = async () => {
            const user = await load(userId);
            setUser(user);
          };
          const start = () => {
            if (enabled) run();
          };
          start();
          return () => recordCleanup();
        }, [enabled, userId]);
      };`,
    );
    const uncoveredGuardResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, skipCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => {
            if (enabled) run();
          };
          start();
          if (enabled && skipCleanup) return;
          return () => { cancelled = true; };
        }, [enabled, skipCleanup, userId]);
      };`,
    );
    expect(conditionalResult.diagnostics).toHaveLength(1);
    expect(unrelatedCleanupResult.diagnostics).toHaveLength(1);
    expect(uncoveredGuardResult.diagnostics).toHaveLength(1);
  });

  it("does not let a conditional invocation suppress an unsafe unconditional invocation", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, skipCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => {
            if (enabled) run();
          };
          start();
          run();
          if (skipCleanup) return;
          return () => { cancelled = true; };
        }, [enabled, skipCleanup, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("requires cleanup for conditional starts before a guarded unconditional start", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => {
            if (enabled) run();
          };
          start();
          if (enabled) return;
          run();
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not require cleanup before a guarded async promise callback is registered", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ enabled, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          if (!enabled) return;
          let cancelled = false;
          loadRequest(userId).then(async (request) => {
            const user = await request.read();
            if (cancelled) return;
            setUser(user);
          });
          return () => { cancelled = true; };
        }, [enabled, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("ignores cleanup functions returned before async work starts", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ cached, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          if (cached) return () => recordCacheHit();
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          run();
          return () => { cancelled = true; };
        }, [cached, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("still requires cleanup on every path after async work starts", () => {
    const directResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ skipCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          run();
          if (skipCleanup) return;
          return () => { cancelled = true; };
        }, [skipCleanup, userId]);
      };`,
    );
    const nestedResult = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ skipCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          const start = () => run();
          start();
          if (skipCleanup) return;
          return () => { cancelled = true; };
        }, [skipCleanup, userId]);
      };`,
    );
    expect(directResult.diagnostics).toHaveLength(1);
    expect(nestedResult.diagnostics).toHaveLength(1);
  });

  it("still requires cleanup after every invocation site", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ startWithoutCleanup, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const user = await load(userId);
            if (cancelled) return;
            setUser(user);
          };
          if (startWithoutCleanup) {
            run();
            return;
          }
          run();
          return () => { cancelled = true; };
        }, [startWithoutCleanup, userId]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag cleanup-backed local request predicates", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ userId }) => {
        const [user, setUser] = useState(null);
        const activeUserIdRef = useRef(userId);
        activeUserIdRef.current = userId;
        useEffect(() => {
          let cancelled = false;
          const requestUserId = userId;
          const isCurrentRequest = () =>
            !cancelled && activeUserIdRef.current === requestUserId;
          const run = async () => {
            const loadedUser = await load(requestUserId);
            if (isCurrentRequest()) setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("still flags a setter reached before a cleanup-backed stale-request guard", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ userId }) => {
        const [user, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            if (!loadedUser) {
              setUser(null);
              return;
            }
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags compound conditions that cleanup cannot force", () => {
    const invalidSources = [
      `const C = ({ userId, isWrongUser }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            if (cancelled && isWrongUser) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [isWrongUser, userId]);
      };`,
      `const C = ({ userId, isCurrentUser }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            if (!cancelled || isCurrentUser) setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [isCurrentUser, userId]);
      };`,
    ];
    for (const source of invalidSources) {
      expect(runRule(noSetStateAfterAwaitInEffect, source).diagnostics).toHaveLength(1);
    }
  });

  it("still flags unsound local and sequence guard lookalikes", () => {
    const invalidSources = [
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          function* isCurrentRequest() {
            return !cancelled;
          }
          const run = async () => {
            const loadedUser = await load(userId);
            if (isCurrentRequest()) setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const requestIdRef = useRef(0);
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const run = async () => {
            const loadedUser = await load(userId);
            const requestId = requestIdRef.current;
            if (requestId === requestIdRef.current) setUser(loadedUser);
          };
          run();
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const isCurrentRequest = () => !cancelled;
          const run = async () => {
            const loadedUser = await load(userId);
            cancelled = false;
            if (isCurrentRequest()) setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const resetCancellation = () => {
            cancelled = false;
            return false;
          };
          const run = async () => {
            const loadedUser = await load(userId);
            if (resetCancellation() || cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const resetCancellation = () => {
            cancelled = false;
            return true;
          };
          const run = async () => {
            const loadedUser = await load(userId);
            if (resetCancellation() && !cancelled) setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const disruptCancellation = {
            get current() {
              cancelled = false;
              return false;
            },
          };
          const run = async () => {
            const loadedUser = await load(userId);
            if (disruptCancellation.current || cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const resetCancellation = () => {
            cancelled = false;
          };
          const run = async () => {
            const loadedUser = await load(userId);
            resetCancellation();
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const requestIdRef = useRef(0);
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const run = async () => {
            const loadedUser = await load(userId);
            requestIdRef.current = requestId;
            if (requestId !== requestIdRef.current) return;
            setUser(loadedUser);
          };
          run();
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const requestIdRef = useRef(0);
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const resetRequestId = () => {
            requestIdRef.current = requestId;
          };
          const run = async () => {
            const loadedUser = await load(userId);
            resetRequestId();
            if (requestId !== requestIdRef.current) return;
            setUser(loadedUser);
          };
          run();
        }, [userId]);
      };`,
      `const C = ({ userId, mode }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          if (mode) return () => { cancelled = false; };
          return () => { cancelled = true; };
        }, [mode, userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            [cancelled] = [false];
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const requestIdRef = useRef(0);
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const run = async () => {
            const loadedUser = await load(userId);
            [requestIdRef.current] = [requestId];
            if (requestId !== requestIdRef.current) return;
            setUser(loadedUser);
          };
          run();
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            [loadedUser].forEach(() => {
              cancelled = false;
            });
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ mode, userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => {
            if (mode) return;
            cancelled = true;
          };
        }, [mode, userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            const loadedUser = await load(userId);
            for (cancelled of [false]) {}
            if (cancelled) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelled = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const requestIdRef = useRef(0);
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const run = async () => {
            const loadedUser = await load(userId);
            for (requestIdRef.current of [requestId]) {}
            if (requestId !== requestIdRef.current) return;
            setUser(loadedUser);
          };
          run();
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const cancelledRef = useRef(false);
        useEffect(() => {
          const run = async () => {
            const loadedUser = await load(userId);
            delete cancelledRef.current;
            if (cancelledRef.current) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelledRef.current = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const cancelledRef = useRef(false);
        useEffect(() => {
          const run = async () => {
            const loadedUser = await load(userId);
            Object.assign(cancelledRef, { current: false });
            if (cancelledRef.current) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelledRef.current = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const cancelledRef = useRef(false);
        useEffect(() => {
          const run = async () => {
            const loadedUser = await load(userId);
            Reflect.set(cancelledRef, "current", false);
            if (cancelledRef.current) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelledRef.current = true; };
        }, [userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const cancelledRef = useRef(false);
        const cancellationAlias = cancelledRef;
        useEffect(() => {
          const run = async () => {
            const loadedUser = await load(userId);
            cancellationAlias.current = false;
            if (cancelledRef.current) return;
            setUser(loadedUser);
          };
          run();
          return () => { cancelledRef.current = true; };
        }, [cancellationAlias, cancelledRef, userId]);
      };`,
      `const C = ({ userId }) => {
        const [, setUser] = useState(null);
        const requestIdRef = useRef(0);
        const requestAlias = requestIdRef;
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const run = async () => {
            const loadedUser = await load(userId);
            requestAlias.current = requestId;
            if (requestId !== requestIdRef.current) return;
            setUser(loadedUser);
          };
          run();
        }, [requestAlias, requestIdRef, userId]);
      };`,
    ];
    for (const source of invalidSources) {
      expect(runRule(noSetStateAfterAwaitInEffect, source).diagnostics).toHaveLength(1);
    }
  });

  it("does not flag compound sequence guards", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ userId, open }) => {
        const [user, setUser] = useState(null);
        const requestIdRef = useRef(0);
        const openRef = useRef(open);
        openRef.current = open;
        useEffect(() => {
          const requestId = ++requestIdRef.current;
          const run = async () => {
            const loadedUser = await load(userId);
            if (requestId !== requestIdRef.current || !openRef.current) return;
            setUser(loadedUser);
          };
          run();
        }, [userId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag compound sequence guards that use loose equality", () => {
    const mismatchResult = runRule(
      noSetStateAfterAwaitInEffect,
      `let sequence = 0;
       const C = ({ id }) => {
         const [, setValue] = useState();
         const isClosedRef = useRef(false);
         useEffect(() => {
           const requestSequence = ++sequence;
           const run = async () => {
             const value = await load(id);
             if (requestSequence != sequence || isClosedRef.current) return;
             setValue(value);
           };
           run();
         }, [id]);
       };`,
    );
    const currentResult = runRule(
      noSetStateAfterAwaitInEffect,
      `let sequence = 0;
       const C = ({ id }) => {
         const [, setValue] = useState();
         const isOpenRef = useRef(true);
         useEffect(() => {
           const requestSequence = ++sequence;
           const run = async () => {
             const value = await load(id);
             if (isOpenRef.current && requestSequence == sequence) setValue(value);
           };
           run();
         }, [id]);
       };`,
    );
    expect(mismatchResult.diagnostics).toHaveLength(0);
    expect(currentResult.diagnostics).toHaveLength(0);
  });

  it("does not flag a setter that is not bound to useState/useReducer", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const Form = ({ fieldId }) => {
        const { setValue } = useForm();
        useEffect(() => {
          const run = async () => {
            const d = await load(fieldId);
            setValue("x", d);
          };
          run();
        }, [fieldId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag a setState after await inside an event handler", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = () => {
        const [user, setUser] = useState(null);
        const onClick = async () => {
          const u = await load();
          setUser(u);
        };
        return <button onClick={onClick} />;
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag a setter inside a deeper nested closure that is not the awaiting scope", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ topic }) => {
        const [user, setUser] = useState(null);
        useEffect(() => {
          const run = async () => {
            await ready(topic);
            subscribe(() => {
              setUser(current);
            });
          };
          run();
        }, [topic]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag when the setter runs before the await", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ id }) => {
        const [loading, setLoading] = useState(false);
        useEffect(() => {
          const run = async () => {
            setLoading(true);
            await load(id);
          };
          run();
        }, [id]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags a void async IIFE whose setter after await sits in a try/catch (try/catch handles rejection, not stale re-runs)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const About = ({ url }) => {
        const [version, setVersion] = useState("");
        useEffect(() => {
          void (async () => {
            try {
              const res = await getDataFromService(url);
              setVersion(res.version);
            } catch (e) {
              setVersion("");
            }
          })();
        }, [url]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag when an AbortController signal/abort guard is present", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ url }) => {
        const [data, setData] = useState(null);
        useEffect(() => {
          const controller = new AbortController();
          const run = async () => {
            const res = await fetch(url, { signal: controller.signal });
            setData(res);
          };
          run();
          return () => controller.abort();
        }, [url]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags when AbortController cleanup is conditional", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ url, shouldAbort }) => {
        const [data, setData] = useState(null);
        useEffect(() => {
          const controller = new AbortController();
          const run = async () => {
            const res = await fetch(url, { signal: controller.signal });
            setData(res);
          };
          run();
          return () => {
            if (shouldAbort) controller.abort();
          };
        }, [shouldAbort, url]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not stop before cancellation actions after cleanup try statements", () => {
    const guardedState = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => {
        const [, setValue] = useState();
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            await load(id);
            if (cancelled) return;
            setValue(id);
          };
          run();
          return () => {
            try {
              logCleanup(id);
            } catch {}
            cancelled = true;
          };
        }, [id]);
      };`,
    );
    const abortedRequest = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ url }) => {
        const [, setValue] = useState();
        useEffect(() => {
          const controller = new AbortController();
          const run = async () => {
            const value = await load(url, { signal: controller.signal });
            setValue(value);
          };
          run();
          return () => {
            try {
              logCleanup(url);
            } finally {
              recordCleanup(url);
            }
            controller.abort();
          };
        }, [url]);
      };`,
    );
    expect(guardedState.diagnostics).toHaveLength(0);
    expect(abortedRequest.diagnostics).toHaveLength(0);
  });

  it("does not treat cleanup actions after abrupt try exits as unconditional", () => {
    const returned = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id, skip }) => {
        const [, setValue] = useState();
        useEffect(() => {
          let cancelled = false;
          const run = async () => {
            await load(id);
            if (cancelled) return;
            setValue(id);
          };
          run();
          return () => {
            try {
              if (skip) return;
            } finally {
              recordCleanup(id);
            }
            cancelled = true;
          };
        }, [id, skip]);
      };`,
    );
    const thrown = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ url, fail }) => {
        const [, setValue] = useState();
        useEffect(() => {
          const controller = new AbortController();
          const run = async () => {
            const value = await load(url, { signal: controller.signal });
            setValue(value);
          };
          run();
          return () => {
            try {
              if (fail) throw new Error("cleanup failed");
            } finally {
              recordCleanup(url);
            }
            controller.abort();
          };
        }, [fail, url]);
      };`,
    );
    expect(returned.diagnostics).toHaveLength(1);
    expect(thrown.diagnostics).toHaveLength(1);
  });

  it("flags when only one possible cleanup aborts the request", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ mode, url }) => {
        const [data, setData] = useState(null);
        useEffect(() => {
          const controller = new AbortController();
          const run = async () => {
            const res = await fetch(url, { signal: controller.signal });
            setData(res);
          };
          run();
          if (mode) return () => {};
          return () => controller.abort();
        }, [mode, url]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts equivalent cancellation writes from every cleanup return", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const ImageViewer = ({ filePath, reloadKey }) => {
        const [, setImage] = useState();
        useEffect(() => {
          let cancelled = false;
          if (readCache(filePath) && reloadKey === 0) {
            return () => {
              cancelled = true;
            };
          }
          const load = async () => {
            try {
              const loaded = await preloadImage(filePath);
              if (cancelled) return;
              setImage(loaded);
            } catch (error) {
              if (cancelled) return;
              setImage(null);
            }
          };
          load();
          return () => {
            cancelled = true;
          };
        }, [filePath, reloadKey]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("requires every cleanup return to write the cancellation guard", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const ImageViewer = ({ filePath, reloadKey }) => {
        const [, setImage] = useState();
        useEffect(() => {
          let cancelled = false;
          const load = async () => {
            const loaded = await preloadImage(filePath);
            if (cancelled) return;
            setImage(loaded);
          };
          load();
          if (readCache(filePath) && reloadKey === 0) {
            return () => {
              recordCacheHit();
            };
          }
          return () => {
            cancelled = true;
          };
        }, [filePath, reloadKey]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an external-store dependency without a cancellation guard", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const NotificationsView = () => {
        const { fetchNotifications } = useStore(
          useShallow((s) => ({ fetchNotifications: s.fetchNotifications })),
        );
        const [isBusy, setIsBusy] = useState(true);
        useEffect(() => {
          const loadNotifications = async () => {
            setIsBusy(true);
            try {
              await fetchNotifications();
            } finally {
              setIsBusy(false);
            }
          };
          void loadNotifications();
        }, [fetchNotifications]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a selected store action dependency without a cancellation guard", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const Profile = () => {
        const fetchUser = useUserStore((s) => s.fetchUser);
        const [profile, setProfile] = useState(null);
        useEffect(() => {
          const run = async () => {
            const loaded = await fetchUser();
            setProfile(loaded);
          };
          run();
        }, [fetchUser]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag when every dep is a module-scope const — its identity can never change between renders", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const DATA_SOURCE = "SOCRATA";
      const Footer = () => {
        const [lastUpdated, setLastUpdated] = useState("");
        useEffect(() => {
          const run = async () => {
            const rows = await queryLastUpdated(DATA_SOURCE);
            setLastUpdated(rows[0]);
          };
          run();
        }, [DATA_SOURCE]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags when a store-selected dep is read as data, not invoked — selected state can change identity per render", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const Detail = () => {
        const selectedId = useAppStore((s) => s.selectedId);
        const [detail, setDetail] = useState(null);
        useEffect(() => {
          const run = async () => {
            const loaded = await load(selectedId);
            setDetail(loaded);
          };
          run();
        }, [selectedId]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags try/catch status-literal writes after await when deps can change — which branch lands depends on which run resolves last (VerifyEmailPage shape)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const VerifyEmailPage = () => {
        const { t } = useTranslation("auth");
        const searchParams = useSearch({ strict: false });
        const token = searchParams.token;
        const [status, setStatus] = useState("pending");
        useEffect(() => {
          const verify = async () => {
            try {
              await apiClient.post("/auth/verification/confirm", { token });
              setStatus("success");
            } catch (err) {
              setStatus("error");
            }
          };
          void verify();
        }, [token, t]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an awaited-derived setter when a mutable context dep rides alongside a module-scope const (LastUpdated shape)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const DATA_SOURCE = "DUCKDB";
      const LastUpdated = () => {
        const [lastUpdated, setLastUpdated] = useState("");
        const { conn } = useContext(DbContext);
        useEffect(() => {
          const getLastUpdated = async () => {
            const rows = await conn.query("select max(createddate) from requests;");
            setLastUpdated(rows[0]);
          };
          if (DATA_SOURCE !== "SOCRATA" && conn) {
            getLastUpdated();
          }
        }, [conn, DATA_SOURCE]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an awaited-derived setter when a context-provided callback dep can change identity (MentionPanel shape)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const MentionPanel = () => {
        const { loadViews } = useEditorContext();
        const [open] = useState(false);
        const [views, setViews] = useState([]);
        useEffect(() => {
          if (!open || !loadViews) return;
          void (async () => {
            try {
              const result = await loadViews();
              setViews(result);
            } catch (e) {
              console.error(e);
            }
          })();
        }, [loadViews, open]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a plain sync effect with no async work", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      const C = ({ id }) => {
        const [title, setTitle] = useState("");
        useEffect(() => { setTitle(document.title); }, [id]);
      };
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags a pre-await module mutex because it does not cancel a stale run", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `let IS_REQUEST_RUNNING = false;
       const ClaimCreate = ({ preview, createClaim }) => {
         const [activeClaimId, setActiveClaimId] = useState(null);
         useEffect(() => {
           async function run() {
             if (IS_REQUEST_RUNNING || !preview) return;
             IS_REQUEST_RUNNING = true;
             try {
               const claim = await createClaim({ order_id: preview.id });
               setActiveClaimId(claim.id);
             } finally {
               IS_REQUEST_RUNNING = false;
             }
           }
           run();
         }, [preview, createClaim]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a state latch because it does not cancel an already-started stale run", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const DefaultCollectionSelect = ({ collections }) => {
         const [fetching, setFetching] = useState(false);
         const [fetchError, setFetchError] = useState(null);
         useEffect(() => {
           async function load() {
             if (fetching || fetchError) return;
             setFetching(true);
             try {
               await collections.fetchAll();
             } catch (error) {
               setFetchError(error);
             } finally {
               setFetching(false);
             }
           }
           load();
         }, [fetching, fetchError, collections]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a run-once ref guard because it does not cancel the started run", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const AuthCallback = ({ searchParams }) => {
         const handledRef = useRef(false);
         const [message, setMessage] = useState("");
         useEffect(() => {
           if (handledRef.current) return;
           handledRef.current = true;
           (async () => {
             const result = await exchangeToken(searchParams);
             setMessage(result.status);
           })();
         }, [searchParams]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a merge updater because the closed-over value can still be stale", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const LocaleLoader = ({ currentLocale }) => {
         const [messages, setMessages] = useState({});
         useEffect(() => {
           async function loadLocale() {
             const localeFile = await import(\`./locales/\${currentLocale}.json\`);
             setMessages((prev) => ({ ...prev, [currentLocale]: localeFile }));
           }
           loadLocale();
         }, [currentLocale]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags heuristic stable-result hooks without proof of stable identity", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const McpMarket = () => {
         const navigate = useNavigate();
         const [enabled, setEnabled] = useState(false);
         useEffect(() => {
           const checkMcp = async () => {
             const config = await getServerConfig();
             if (!config.enableMcp) {
               navigate("/home");
               return;
             }
             setEnabled(true);
           };
           checkMcp();
         }, [navigate]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a replace-shaped functional updater after await", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const Profile = ({ userId }) => {
         const [profile, setProfile] = useState(null);
         useEffect(() => {
           async function load() {
             const fetched = await fetchProfile(userId);
             setProfile(() => fetched);
           }
           load();
         }, [userId]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a pre-await early return that is narrowing, not a latch", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const Note = ({ note }) => {
         const [body, setBody] = useState(null);
         useEffect(() => {
           async function load() {
             if (!note) return;
             const data = await fetchBody(note.id);
             setBody(data);
           }
           load();
         }, [note]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag an effect whose only dependency is a React useCallback with empty deps", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useCallback, useEffect, useState } from "react";
const Dashboard = () => {
  const loadStats = useCallback(async () => statsApi.fetchSummary(), []);
  const [stats, setStats] = useState(null);
  useEffect(() => {
    const run = async () => {
      const summary = await loadStats();
      setStats(summary);
    };
    run();
  }, [loadStats]);
};`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags a custom dispatch hook dependency without an exact React identity proof", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const SessionBootstrap = () => {
  const dispatch = useAppDispatch();
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const bootstrap = async () => {
      const session = await loadPersistedSession();
      dispatch(sessionRestored(session));
      setRestored(true);
    };
    bootstrap();
  }, [dispatch]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a router dependency without an exact React identity proof", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useRouter } from "next/navigation";
const AuthGate = ({ children }) => {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    const verify = async () => {
      const session = await getSession();
      if (!session) {
        router.replace("/login");
        return;
      }
      setChecked(true);
    };
    verify();
  }, [router]);
  return checked ? children : null;
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a block-bodied merge updater because its payload can be stale", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const LocaleLoader = ({ currentLocale }) => {
  const [messages, setMessages] = useState({});
  useEffect(() => {
    const loadLocale = async () => {
      const localeFile = await import("./locales/" + currentLocale + ".json");
      setMessages((prev) => {
        const next = { ...prev, [currentLocale]: localeFile };
        return next;
      });
    };
    loadLocale();
  }, [currentLocale]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a Map merge because its closed-over payload can be stale", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const LocaleLoader = ({ locale }) => {
  const [bundles, setBundles] = useState(new Map());
  useEffect(() => {
    const load = async () => {
      const bundle = await fetchLocaleBundle(locale);
      setBundles((prev) => new Map(prev).set(locale, bundle));
    };
    load();
  }, [locale]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an Object.assign merge because its closed-over payload can be stale", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const ThumbnailGrid = ({ assetId }) => {
  const [thumbnails, setThumbnails] = useState({});
  useEffect(() => {
    const resolve = async () => {
      const thumbnailUrl = await resolveThumbnail(assetId);
      setThumbnails((prev) => Object.assign({}, prev, { [assetId]: thumbnailUrl }));
    };
    resolve();
  }, [assetId]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a guarded merge updater because the requested key can be stale", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const PageCache = ({ pageId }) => {
  const [pages, setPages] = useState({});
  useEffect(() => {
    const load = async () => {
      const rows = await fetchPage(pageId);
      setPages((prev) => {
        if (prev[pageId]) return prev;
        return { ...prev, [pageId]: rows };
      });
    };
    load();
  }, [pageId]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a Set merge because its closed-over payload can be stale", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const ImagePreloader = ({ src }) => {
  const [loadedSrcs, setLoadedSrcs] = useState(() => new Set());
  useEffect(() => {
    const preload = async () => {
      await preloadImage(src);
      setLoadedSrcs((prev) => new Set(prev).add(src));
    };
    preload();
  }, [src]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("stays quiet: Module-level sequence counter implementing latest-request-wins (the rule's own remediation)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `let searchSeq = 0;
const Search = ({ query }) => {
  const [results, setResults] = useState([]);
  useEffect(() => {
    const seq = ++searchSeq;
    const run = async () => {
      const found = await searchApi(query);
      if (seq !== searchSeq) return;
      setResults(found);
    };
    run();
  }, [query]);
};`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags a string status latch because it does not cancel the started run", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const MigrationGate = () => {
  const [phase, setPhase] = useState("pending");
  useEffect(() => {
    const advance = async () => {
      if (phase !== "pending") return;
      setPhase("running");
      await runPendingMigrations();
      setPhase("ready");
    };
    advance();
  }, [phase]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a destructured custom-hook method without exact stable identity proof", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const ProfileForm = () => {
  const { reset } = useForm();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const hydrate = async () => {
      const profile = await api.fetchProfile();
      reset(profile);
      setHydrated(true);
    };
    hydrate();
  }, [reset]);
};`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a useCallback dep whose own deps are non-empty", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const Dashboard = ({ range }) => {
         const loadStats = useCallback(async () => statsApi.fetchSummary(range), [range]);
         const [stats, setStats] = useState(null);
         useEffect(() => {
           const run = async () => {
             const summary = await loadStats();
             setStats(summary);
           };
           run();
         }, [loadStats]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a block-bodied updater whose return replaces prev", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const Profile = ({ userId }) => {
         const [profile, setProfile] = useState(null);
         useEffect(() => {
           const load = async () => {
             const fetched = await fetchProfile(userId);
             setProfile((prev) => {
               const next = { name: fetched.name };
               return next;
             });
           };
           load();
         }, [userId]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a sequence guard comparing unrelated names", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `let searchSeq = 0;
       const Search = ({ query }) => {
         const [results, setResults] = useState([]);
         useEffect(() => {
           const seq = ++searchSeq;
           const run = async () => {
             const found = await searchApi(query);
             if (seq !== query.length) return;
             setResults(found);
           };
           run();
         }, [query]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a wrap-in-if latch because it does not cancel the started run", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const DefaultCollectionSelect = observer(({ collections }) => {
         const [fetching, setFetching] = useState(false);
         const [fetchError, setFetchError] = useState();
         React.useEffect(() => {
           async function fetchData() {
             if (!collections.isLoaded && !fetching && !fetchError) {
               try {
                 setFetching(true);
                 await collections.fetchPage({ limit: 100 });
               } catch (error) {
                 setFetchError(error);
               } finally {
                 setFetching(false);
               }
             }
           }
           void fetchData();
         }, [fetchError, fetching, collections]);
       });`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags remotely independent work because a later run can still own the state", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import referralService from './referral.service';
       const NavbarGlobalSearch = () => {
         const isReferralEligible = useAppSelector((state) => state.referrals.isEligible);
         const [customLauncherLabel, setCustomLauncherLabel] = useState('');
         useEffect(() => {
           const fetchLabel = async () => {
             const label = await referralService.getCustomLauncherLabel();
             if (label) {
               setCustomLauncherLabel(label);
             }
           };
           if (isReferralEligible) {
             fetchLabel();
           }
         }, [isReferralEligible]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags literal writes because another writer can establish newer state", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const Status = ({ locale }) => {
        const [, setReady] = useState(false);
        useEffect(() => {
          const pingServer = async () => {
            await ping();
            setReady(true);
          };
          pingServer();
        }, [locale]);
      };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags when the awaited work reads the changing dep (result varies across runs)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const MentionPerson = ({ personId }) => {
         const [name, setName] = useState('');
         useEffect(() => {
           const load = async () => {
             const person = await fetchPerson(personId);
             setName(person.name);
           };
           load();
         }, [personId]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a context-hook service dependency without exact stable identity proof", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const VerificationWebViewScreen = () => {
         const { identityService } = useQueryContext();
         const [authHeaders, setAuthHeaders] = useState(null);
         useEffect(() => {
           const fetchAuthHeaders = async () => {
             try {
               const headers = await identityService.getAuthHeaders();
               setAuthHeaders(headers);
             } catch (error) {
               console.error('Failed to fetch auth headers:', error);
             }
           };
           fetchAuthHeaders();
         }, [identityService]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a context-hook dep that is invoked directly (recreated callback identity)", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const RelatedViews = () => {
         const { fetchViews } = useViewLoaderContext();
         const [folder, setFolder] = useState(null);
         useEffect(() => {
           const load = async () => {
             const data = await fetchViews();
             setFolder(data);
           };
           load();
         }, [fetchViews]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a context-hook service dep when an unstable dep rides alongside it", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const FileBlock = ({ retryLocalUrl }) => {
         const { fileHandler } = useEditorContext();
         const [localUrl, setLocalUrl] = useState(null);
         useEffect(() => {
           const load = async () => {
             const file = await fileHandler.getStoredFile(retryLocalUrl);
             setLocalUrl(file);
           };
           load();
         }, [fileHandler, retryLocalUrl]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an outer module mutex because it does not cancel the started run", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `let loadingResource = false;
       const PaymentMethod = ({ paymentMethods, autoSelectSinglePaymentMethod }) => {
         const [paymentSelected, setPaymentSelected] = useState('');
         useEffect(() => {
           if (paymentMethods != null && !loadingResource) {
             loadingResource = true;
             if (autoSelectSinglePaymentMethod != null) {
               const autoSelect = async () => {
                 const ps = await createPaymentSource(paymentMethods[0]);
                 if (ps) {
                   setPaymentSelected(ps.id);
                 }
               };
               autoSelect();
             }
           }
         }, [paymentMethods, autoSelectSinglePaymentMethod]);
       };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("no-set-state-after-await-in-effect audit regressions", () => {
  it("flags post-await writes despite unrelated stale-work signals", () => {
    const invalidSources = [
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const signal = "telemetry"; const run = async () => { await load(id); setValue(signal); }; run(); }, [id]); };`,
      `const C = ({ id }) => { const [, setValue] = useState(); const metrics = useRef(0); useEffect(() => { const run = async () => { metrics.current += 1; await load(id); setValue(id); }; run(); }, [id]); };`,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { await load(id); setValue((previous) => ({ ...previous, [id]: true })); }; run(); }, [id]); };`,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { await load(id); setValue((previous) => Object.assign({}, previous, { id })); }; run(); }, [id]); };`,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const sequence = ++latestSequence; if (sequence !== latestSequence) return; const run = async () => { await load(id); setValue(id); }; run(); }, [id]); };`,
      `const C = ({ enabled }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { const current = await fetchCurrent(); setValue(current); }; if (enabled) run(); }, [enabled]); };`,
    ];
    for (const source of invalidSources) {
      expect(runRule(noSetStateAfterAwaitInEffect, source).diagnostics).toHaveLength(1);
    }
  });

  it("follows invoked helpers and respects unreachable or exclusive paths", () => {
    const invoked = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); const loadValue = async () => { await load(id); setValue(id); }; useEffect(() => { loadValue(); }, [id]); };`,
    );
    const uncalled = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const loadValue = async () => { await load(id); setValue(id); }; }, [id]); };`,
    );
    const exclusive = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ shouldLoad }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { if (shouldLoad) { await load(); } else { setValue(1); } }; run(); }, [shouldLoad]); };`,
    );
    const unreachable = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { await load(id); return; setValue(id); }; run(); }, [id]); };`,
    );
    expect(invoked.diagnostics).toHaveLength(1);
    expect(uncalled.diagnostics).toHaveLength(0);
    expect(exclusive.diagnostics).toHaveLength(0);
    expect(unreachable.diagnostics).toHaveLength(0);
  });

  it("tracks suspension in an if test and in a catch path", () => {
    const awaitedTest = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { if (await load(id)) setValue(id); }; run(); }, [id]); };`,
    );
    const caughtRejection = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { try { await load(id); } catch { setValue(id); } }; run(); }, [id]); };`,
    );
    expect(awaitedTest.diagnostics).toHaveLength(1);
    expect(caughtRejection.diagnostics).toHaveLength(1);
  });

  it("does not treat a conditional cleanup write as a cancellation guarantee", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id, enabled }) => { const [, setValue] = useState(); useEffect(() => { let cancelled = false; const run = async () => { await load(id); if (cancelled) return; setValue(id); }; run(); return () => { if (enabled) cancelled = true; }; }, [id, enabled]); };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps switch cases with breaks on separate paths", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id, mode }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { switch (mode) { case "remote": await load(id); break; case "local": setValue(id); break; } }; run(); }, [id, mode]); };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("bounds path states across many sequential branches", () => {
    const branches = Array.from(
      { length: 40 },
      (_, branchIndex) => `if (flags[${branchIndex}]) log(${branchIndex});`,
    ).join("\n");
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id, flags }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { ${branches} await load(id); setValue(id); }; run(); }, [id, flags]); };`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not analyze a reassigned invoked helper from its initializer", () => {
    const outerHelper = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); let load = async () => { await fetch("/value"); setValue(id); }; load = async () => {}; useEffect(() => { void load(); }, [id]); };`,
    );
    const effectLocalHelper = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { let load = async () => { await fetch("/value"); setValue(id); }; load = async () => {}; void load(); }, [id]); };`,
    );
    expect(outerHelper.diagnostics).toHaveLength(0);
    expect(effectLocalHelper.diagnostics).toHaveLength(0);
  });

  it("keeps ternary suspension and setter branches separate", () => {
    const sources = [
      `const C = ({ id, shouldLoad }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { shouldLoad ? await load(id) : setValue(id); }; run(); }, [id, shouldLoad]); };`,
      `const C = ({ id, shouldLoad }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => (shouldLoad ? await load(id) : setValue(id)); void run(); }, [id, shouldLoad]); };`,
    ];
    for (const source of sources) {
      expect(runRule(noSetStateAfterAwaitInEffect, source).diagnostics).toHaveLength(0);
    }
  });

  it("does not let shadowed cleanup bindings prove cancellation", () => {
    const shadowedFlag = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { let cancelled = false; const run = async () => { await load(id); if (cancelled) return; setValue(id); }; run(); return (cancelled) => { cancelled = true; }; }, [id]); };`,
    );
    const shadowedController = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id }) => { const [, setValue] = useState(); useEffect(() => { const controller = new AbortController(); const run = async () => { await load(id, { signal: controller.signal }); setValue(id); }; run(); return () => { const controller = new AbortController(); controller.abort(); }; }, [id]); };`,
    );
    expect(shadowedFlag.diagnostics).toHaveLength(1);
    expect(shadowedController.diagnostics).toHaveLength(1);
  });

  it("resolves invoked helpers by binding instead of name", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id, enabled }) => { const [, setValue] = useState(); useEffect(() => { const load = async () => { await fetch("/value"); setValue(id); }; if (enabled) { const load = () => {}; load(); } }, [id, enabled]); };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("keeps contradictory try and catch guards on separate paths", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `const C = ({ id, shouldLoad }) => { const [, setValue] = useState(); useEffect(() => { const run = async () => { try { if (shouldLoad) await load(id); else throw new Error("local"); } catch { if (!shouldLoad) setValue(id); } }; run(); }, [id, shouldLoad]); };`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });
});

describe("fresh cancellation guard aliases", () => {
  it.each([
    "const stale = cancelled; if (stale) return;",
    "const stale = Boolean(cancelled); if (stale) return;",
    "const stale = cancelled || invalid; if (stale) return;",
    "const stale = cancelled; const shouldStop = stale; if (shouldStop) return;",
    "const active = !cancelled; if (!active) return;",
  ])("accepts a guard read after suspension: %s", (guard) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      import {useEffect, useState} from 'react';
      const Panel = ({load, invalid}) => {
        const [value, setValue] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => { const data = await load(); ${guard} setValue(data); };
          run();
          return () => { cancelled = true; };
        }, [load]);
        return null;
      };
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    "const stale = cancelled; const data = await load(); if (stale) return; setValue(data);",
    "const data = await load(); const stale = cancelled; await load(); if (stale) return; setValue(data);",
    "const data = await load(); const stale = cancelled && invalid; if (stale) return; setValue(data);",
    "const data = await load(); const Boolean = custom; const stale = Boolean(cancelled); if (stale) return; setValue(data);",
    "const data = await load(); let stale = cancelled; stale = false; if (stale) return; setValue(data);",
  ])("rejects stale snapshots and incomplete guards: %s", (body) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      import {useEffect, useState} from 'react';
      const Panel = ({load, invalid}) => {
        const [value, setValue] = useState(null);
        useEffect(() => {
          let cancelled = false;
          const run = async () => { ${body} };
          run();
          return () => { cancelled = true; };
        }, [load]);
        return null;
      };
    `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("owned abort signals checked before async dispatch", () => {
  it.each([
    { name: "plain", warnings: 0 },
    {
      name: "block",
      body: "const value = await load(id); if (controller.signal.aborted) { return; } setValue(value);",
      cleanup: "return () => {controller.abort();};",
      warnings: 0,
    },
    { name: "voidRun", launch: "void run();", warnings: 0 },
    { name: "noCleanup", cleanup: "return () => {};", warnings: 1 },
    {
      name: "other",
      controller: "const controller = new AbortController(); const other = new AbortController();",
      cleanup: "return () => other.abort();",
      warnings: 1,
    },
    {
      name: "beforeAwait",
      body: "if (controller.signal.aborted) return; const value=await load(id); setValue(value);",
      warnings: 1,
    },
    {
      name: "anotherAwait",
      body: "const value=await load(id); if(controller.signal.aborted) return; await moreWork(); setValue(value);",
      warnings: 1,
    },
    {
      name: "reentrantArgument",
      body: "const value=await load(id); if(controller.signal.aborted) return; setValue(transform(value));",
      warnings: 1,
    },
    { name: "intervening", launch: "run(); notify();", warnings: 1 },
    {
      name: "conditionalCleanup",
      cleanup: "return () => { if(enabled) controller.abort(); };",
      warnings: 1,
    },
    {
      name: "cleanupPrelude",
      cleanup: "return () => { notify(); controller.abort(); };",
      warnings: 1,
    },
    {
      name: "inFinally",
      body: "const value=await load(id); try { if(controller.signal.aborted) return; setValue(value); } finally { setValue(id); }",
      warnings: 1,
    },
    {
      name: "uncertainProvider",
      controller:
        "const AbortController = getControllerConstructor(); const controller = new AbortController();",
      warnings: 1,
    },
    {
      name: "escaped",
      controller: "const controller = new AbortController(); register(controller);",
      warnings: 1,
    },
    {
      name: "changed",
      controller: "let controller = new AbortController();",
      launch: "run(); controller = new AbortController();",
      warnings: 1,
    },
    {
      name: "shadowedController",
      body: "const controller = new AbortController(); const value=await load(id); if(controller.signal.aborted) return; setValue(value);",
      warnings: 1,
    },
    {
      name: "extraSetter",
      body: "const value=await load(id); if(controller.signal.aborted) return; setValue(value); setValue(id);",
      warnings: 1,
    },
    {
      name: "preGuardSetter",
      body: "const value=await load(id); setValue(value); if(controller.signal.aborted) return; setValue(value);",
      warnings: 1,
    },
    {
      name: "returnArgument",
      body: "const value=await load(id); if(controller.signal.aborted) return setValue(id); setValue(value);",
      warnings: 1,
    },
    { name: "multipleRuns", launch: "run(); run();", warnings: 1 },
    {
      name: "setterAwait",
      body: "const value=await load(id); if(controller.signal.aborted) return; setValue(await transform(value));",
      warnings: 1,
    },
    {
      name: "positiveGuard",
      body: "const value = await load(id); if (!controller.signal.aborted) setValue(value);",
      warnings: 0,
    },
    {
      name: "patchedController",
      prelude: "globalThis.AbortController = makeController();",
      warnings: 1,
    },
    {
      name: "patchedSignal",
      prelude: 'Object.defineProperty(AbortSignal.prototype, "aborted", {get: () => false});',
      warnings: 1,
    },
    {
      name: "mutatedMethod",
      controller: "const controller = new AbortController(); controller.abort = () => {};",
      warnings: 1,
    },
    {
      name: "delayedCleanup",
      cleanup: "return async () => { await notify(); controller.abort(); };",
      warnings: 1,
    },
    {
      name: "defaultParam",
      cleanup: "return (unused = notify()) => controller.abort();",
      warnings: 1,
    },
    {
      name: "derivedSignalPrototype",
      prelude:
        'Object.defineProperty(Object.getPrototypeOf(new AbortController().signal), "aborted", { get: () => false });',
      warnings: 1,
    },
    {
      name: "destructuredGlobal",
      prelude: "({ AbortController } = { AbortController: getControllerConstructor() });",
      warnings: 1,
    },
    {
      name: "mutableGlobalObject",
      prelude: "let browser = globalThis; browser.AbortController = getControllerConstructor();",
      warnings: 1,
    },
    {
      name: "dynamicScope",
      body: "const value = await eval(id); if (controller.signal.aborted) return; setValue(value);",
      warnings: 1,
    },
    {
      name: "sharedSignalPrototype",
      prelude:
        'Object.defineProperty(Object.getPrototypeOf(new Request("https://example.test").signal), "aborted", {get: () => false});',
      warnings: 1,
    },
    {
      name: "forwardedDispatcher",
      prelude: "const relay = (setter, value) => setter(value);",
      body: "const value = await load(id); if (controller.signal.aborted) return; relay(setValue, transform(value));",
      warnings: 1,
    },
  ])("detects a stale setter only without demonstrated protection in $name", (sample) => {
    const {
      prelude = "",
      controller = "const controller = new AbortController();",
      body = "const value = await load(id); if (controller.signal.aborted) return; setValue(value);",
      launch = "run();",
      cleanup = "return () => controller.abort();",
      warnings,
    } = sample;
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `
      import { useEffect, useState } from "react";
      ${prelude}
      export function Panel({id, enabled}: {id:string; enabled:boolean}) {
        const [, setValue] = useState("");
        useEffect(() => {
          ${controller}
          const run = async () => { ${body} };
          ${launch}
          ${cleanup}
        }, [id, enabled]);
        return null;
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(warnings);
  });
});

describe("closed native ref read snapshots", () => {
  it("accepts the complete direct generation snapshot control with a non-invoking holder", () => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import {useState,useEffect,useCallback,useRef} from 'react';const Panel=({id,load})=>{const[value,setValue]=useState(null);const sequence=useRef(0);const callback=(async()=>{const snapshot=sequence.current;await load(id);if(snapshot===sequence.current)setValue(id);});const run=useRef(callback);useEffect(()=>{run.current=callback;},[callback]);useEffect(()=>{sequence.current++;callback();},[id]);return null;};`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  const guardedSource = `import {useState,useEffect,useRef} from 'react';
    const Panel=({id,load})=>{
      const[value,setValue]=useState(null);
      const sequence=useRef(0);
      const callback=async()=>{
        const snapshot=sequence.current;
        await load(id);
        if(snapshot===sequence.current)setValue(id);
      };
      useEffect(()=>{sequence.current++;callback();},[id]);
      return null;
    };`;

  const effectLocalSource = guardedSource
    .replace(
      "const callback=async()=>{",
      "useEffect(()=>{sequence.current++;const callback=async()=>{",
    )
    .replace("useEffect(()=>{sequence.current++;callback();},[id]);", "callback();},[id]);");

  const safeControls = [
    [
      "unrelated canonical require stays outside provider veto",
      guardedSource.replace("const Panel", "const filesystem=require('node:fs');const Panel"),
    ],
    [
      "shadowed require spelling stays outside canonical veto",
      guardedSource.replace(
        "const Panel",
        "const require=()=>({useRef:custom});require('react');const Panel",
      ),
    ],

    [
      "owner branch returns after native construction",
      guardedSource.replace("return null;", "if(!id)return null;return null;"),
    ],
    ["readonly effect-local const body", effectLocalSource],
    [
      "all local invocations follow declaration and prefix",
      effectLocalSource.replace("callback();},[id]", "callback();callback();},[id]"),
    ],

    [
      "harmless sibling default provider metadata",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';React.useRef.description='cell';React.useEffect.description='driver';const Panel",
      ),
    ],
    [
      "harmless sibling namespace metadata",
      guardedSource.replace(
        "const Panel",
        "import * as React from 'react';React.useRef.description='cell';const Panel",
      ),
    ],
    [
      "harmless sibling provider computed-key read",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';const {[React.useRef]: label}=labels;const Panel",
      ),
    ],
    [
      "harmless sibling provider default RHS read",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';const {hook=React.useEffect}=options;const Panel",
      ),
    ],
    [
      "readonly sibling namespace presence",
      guardedSource.replace("const Panel", "import * as React from 'react';const Panel"),
    ],
    [
      "readonly provider alias metadata",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';const Provider=React;Provider.useRef.description='cell';const Panel",
      ),
    ],

    ["direct readonly scalar capture", guardedSource],
    ["layout effect native driver", guardedSource.replaceAll("useEffect", "useLayoutEffect")],
    [
      "closed non-invoking native holder",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const run=useRef(callback);useEffect(()=>{run.current=callback;},[callback]);useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "every direct call follows the prefix",
      guardedSource.replace("callback();},[id]", "callback();callback();},[id]"),
    ],
    [
      "renamed genuine imports",
      guardedSource
        .replace("useEffect,useRef}", "useEffect as runEffect,useRef as createRef}")
        .replaceAll("useEffect(", "runEffect(")
        .replaceAll("useRef(", "createRef("),
    ],
    [
      "native hook metadata",
      guardedSource.replace(
        "const Panel",
        "useEffect.description='driver';useRef.description='counter';const Panel",
      ),
    ],
    [
      "native hook computed-key reads",
      guardedSource.replace("const Panel", "const {[useEffect]: effectLabel}=labels;const Panel"),
    ],
    [
      "native hook default RHS reads",
      guardedSource.replace("const Panel", "const {hook=useRef}=options;const Panel"),
    ],
    [
      "counter scalar computed-key reads",
      guardedSource.replace(
        "const callback=",
        "const {[sequence.current]: label}=labels;const callback=",
      ),
    ],
    [
      "counter scalar default RHS reads",
      guardedSource.replace(
        "const callback=",
        "const {count=sequence.current}=options;const callback=",
      ),
    ],
    [
      "snapshot computed-key reads",
      guardedSource.replace("await load(id);", "const {[snapshot]: label}=labels;await load(id);"),
    ],
    [
      "snapshot default RHS reads",
      guardedSource.replace("await load(id);", "const {count=snapshot}=options;await load(id);"),
    ],
    [
      "anonymous direct IIFE",
      guardedSource
        .replace("const callback=async()=>{", "useEffect(()=>{sequence.current++;(async()=>{")
        .replace(
          "};\n      useEffect(()=>{sequence.current++;callback();},[id]);",
          "})();},[id]);",
        ),
    ],
    [
      "mismatch early return",
      guardedSource.replace(
        "if(snapshot===sequence.current)setValue(id);",
        "if(snapshot!==sequence.current)return;setValue(id);",
      ),
    ],
  ];
  for (const [description, source] of safeControls) {
    it(`accepts ${description}`, () => {
      const result = runRule(noSetStateAfterAwaitInEffect, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    });
  }

  const warningControls = [
    [
      "canonical React require property replacement",
      guardedSource.replace("const Panel", "require('react').useRef=replacement;const Panel"),
    ],
    [
      "canonical React require provider alias",
      guardedSource.replace(
        "const Panel",
        "const Provider=require('react');Provider.useRef=replacement;const Panel",
      ),
    ],
    [
      "canonical React require provider escape",
      guardedSource.replace(
        "const Panel",
        "const Provider=require('react');install(Provider);const Panel",
      ),
    ],

    [
      "conditional native holder and storage effect",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "if(condition){const holder=useRef(callback);useEffect(()=>{holder.current=callback;},[callback]);}useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "conditional native storage effect",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const holder=useRef(callback);if(condition)useEffect(()=>{holder.current=callback;},[callback]);useEffect(()=>{sequence.current++;",
      ),
    ],

    [
      "owner return before counter construction",
      guardedSource.replace("const sequence=", "if(!id)return null;const sequence="),
    ],
    [
      "owner return before effect registration",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "if(!id)return null;useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "conditional native counter construction",
      guardedSource.replace(
        "const sequence=useRef(0);",
        "const sequence=condition?useRef(0):fallback;",
      ),
    ],
    [
      "conditional effect construction",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "if(condition)useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "conditional counter and effect construction",
      guardedSource
        .replace("const sequence=", "if(condition){const sequence=")
        .replace("return null;", "}return null;"),
    ],
    [
      "local callback alias",
      effectLocalSource.replace("callback();},[id]", "const alias=callback;alias();},[id]"),
    ],
    [
      "local cleanup invocation",
      effectLocalSource.replace("callback();},[id]", "callback();return ()=>callback();},[id]"),
    ],
    [
      "local nested callback capture",
      effectLocalSource.replace(
        "callback();},[id]",
        "callback();const unused=()=>callback();},[id]",
      ),
    ],
    [
      "local transitive invocation",
      effectLocalSource.replace("callback();},[id]", "const invoke=()=>callback();invoke();},[id]"),
    ],
    [
      "local callback escape",
      effectLocalSource.replace("callback();},[id]", "callback();publish(callback);},[id]"),
    ],
    [
      "local native ref holder unsupported",
      effectLocalSource.replace(
        "callback();},[id]",
        "const holder=useRef(callback);callback();},[id]",
      ),
    ],
    [
      "local call before declaration",
      effectLocalSource.replace(
        "const callback=async()=>{",
        "callback();const callback=async()=>{",
      ),
    ],

    [
      "type-only native import declaration",
      guardedSource.replace(
        "import {useState,useEffect,useRef} from 'react';",
        "import {useState,useEffect} from 'react';import type {useRef} from 'react';",
      ),
    ],

    [
      "sibling default ref API replacement",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';React.useRef=replacement;const Panel",
      ),
    ],
    [
      "sibling namespace ref API replacement",
      guardedSource.replace(
        "const Panel",
        "import * as React from 'react';React.useRef=replacement;const Panel",
      ),
    ],
    [
      "sibling default effect API replacement",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';React.useEffect=replacement;const Panel",
      ),
    ],
    [
      "sibling provider Reflect mutation",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';Reflect.set(React,'useRef',replacement);const Panel",
      ),
    ],
    [
      "sibling provider descriptor replacement",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';Object.defineProperty(React,'useRef',{value:replacement});const Panel",
      ),
    ],
    [
      "sibling provider opaque escape",
      guardedSource.replace("const Panel", "import React from 'react';install(React);const Panel"),
    ],
    [
      "sibling provider method-value escape",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';install(React.useRef);const Panel",
      ),
    ],
    [
      "sibling namespace default projection",
      guardedSource.replace(
        "const Panel",
        "import * as React from 'react';const provider=React.default;const Panel",
      ),
    ],
    [
      "sibling provider alias replacement",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';const Provider=React;Provider.useRef=replacement;const Panel",
      ),
    ],
    [
      "sibling provider pattern mutation",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';({hook:React.useRef}=replacement);const Panel",
      ),
    ],
    [
      "sibling provider computed unknown escape",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';install(React[key]);const Panel",
      ),
    ],
    [
      "sibling provider current API deletion",
      guardedSource.replace(
        "const Panel",
        "import React from 'react';delete React.useRef;const Panel",
      ),
    ],
    [
      "type-only native API import",
      guardedSource.replace("useState,useEffect,useRef}", "useState,useEffect,type useRef}"),
    ],

    [
      "default namespace scope remains unsupported",
      guardedSource
        .replace(
          "import {useState,useEffect,useRef} from 'react';",
          "import React,{useState} from 'react';",
        )
        .replaceAll("useEffect(", "React.useEffect(")
        .replaceAll("useRef(", "React.useRef("),
    ],
    [
      "ref receiver aliases remain unsupported",
      guardedSource
        .replace("const callback=", "const alias=sequence;const callback=")
        .replace("const snapshot=sequence.current;", "const snapshot=alias.current;"),
    ],
    [
      "additional uncovered effect driver",
      guardedSource.replace("return null;", "useEffect(()=>{callback();},[load]);return null;"),
    ],

    [
      "early return leaves an older run live",
      guardedSource.replace(
        "sequence.current++;callback();",
        "if(!id)return;sequence.current++;callback();",
      ),
    ],
    [
      "opaque call before invalidation can throw",
      guardedSource.replace(
        "sequence.current++;callback();",
        "prepare(id);sequence.current++;callback();",
      ),
    ],
    [
      "conditional throw before invalidation",
      guardedSource.replace(
        "sequence.current++;callback();",
        "if(!id)throw new Error('stop');sequence.current++;callback();",
      ),
    ],

    ["no entry increment", guardedSource.replace("sequence.current++;", "")],
    [
      "increment after invocation",
      guardedSource.replace("sequence.current++;callback();", "callback();sequence.current++;"),
    ],
    [
      "conditional prefix bypass",
      guardedSource.replace(
        "sequence.current++;callback();",
        "if(id)sequence.current++;callback();",
      ),
    ],
    ["entry reset", guardedSource.replace("sequence.current++;", "sequence.current=0;")],
    [
      "additional outside-driver increment",
      guardedSource.replace("return null;", "sequence.current++;return null;"),
    ],
    [
      "first call precedes increment",
      guardedSource.replace(
        "sequence.current++;callback();",
        "callback();sequence.current++;callback();",
      ),
    ],
    [
      "outside-driver decrement",
      guardedSource.replace("return null;", "sequence.current--;return null;"),
    ],
    [
      "snapshot capture before second await only",
      guardedSource.replace(
        "const snapshot=sequence.current;",
        "await load(id);const snapshot=sequence.current;",
      ),
    ],
    [
      "counter reset after await",
      guardedSource.replace("await load(id);", "await load(id);sequence.current=0;"),
    ],
    [
      "counter reset before await",
      guardedSource.replace("await load(id);", "sequence.current=0;await load(id);"),
    ],
    [
      "counter object escape",
      guardedSource.replace("const callback=", "mutate(sequence);const callback="),
    ],
    [
      "counter getter replacement",
      guardedSource.replace(
        "const callback=",
        "Object.defineProperty(sequence,'current',{get:()=>0});const callback=",
      ),
    ],
    [
      "counter binding replacement",
      guardedSource
        .replace("const sequence=", "let sequence=")
        .replace("const callback=", "sequence={current:0};const callback="),
    ],
    [
      "counter member pattern write",
      guardedSource.replace(
        "const callback=",
        "({count:sequence.current}=options);const callback=",
      ),
    ],
    ["mutable snapshot", guardedSource.replace("const snapshot=", "let snapshot=")],
    [
      "snapshot replacement",
      guardedSource.replace("await load(id);", "snapshot=0;await load(id);"),
    ],
    [
      "snapshot pattern replacement",
      guardedSource.replace("await load(id);", "({count:snapshot}=options);await load(id);"),
    ],
    [
      "capture after await",
      guardedSource.replace(
        "const snapshot=sequence.current;\n        await load(id);",
        "await load(id);const snapshot=sequence.current;",
      ),
    ],
    [
      "custom ref provider",
      guardedSource
        .replace("useState,useEffect,useRef", "useState,useEffect")
        .replace("const Panel", "const useRef=()=>({current:0});const Panel"),
    ],
    [
      "unbound ref spelling",
      guardedSource.replace("useState,useEffect,useRef", "useState,useEffect"),
    ],
    ["nonzero ref initializer", guardedSource.replace("useRef(0)", "useRef(id)")],
    [
      "named ref API replacement",
      guardedSource.replace("const Panel", "useRef=replacement;const Panel"),
    ],
    [
      "named effect API replacement",
      guardedSource.replace("const Panel", "useEffect=replacement;const Panel"),
    ],
    [
      "named effect API pattern replacement",
      guardedSource.replace("const Panel", "({hook:useEffect}=replacement);const Panel"),
    ],
    ["ref API unknown escape", guardedSource.replace("const Panel", "mutate(useRef);const Panel")],
    [
      "effect API unknown escape",
      guardedSource.replace("const Panel", "mutate(useEffect);const Panel"),
    ],
    ["outside-effect invocation", guardedSource.replace("return null;", "callback();return null;")],
    [
      "deferred additional invocation",
      guardedSource.replace("return null;", "queueMicrotask(callback);return null;"),
    ],
    [
      "uncalled nested callback capture",
      guardedSource.replace("return null;", "const unused=()=>callback();return null;"),
    ],
    [
      "self-recursive invocation",
      guardedSource.replace("await load(id);", "callback();await load(id);"),
    ],
    [
      "named function self invocation",
      guardedSource
        .replace("async()=>{", "async function recurse(){")
        .replace("await load(id);", "recurse();await load(id);"),
    ],
    [
      "callback arguments dependency",
      guardedSource.replace("await load(id);", "await load(arguments[0]);"),
    ],
    ["callback this dependency", guardedSource.replace("await load(id);", "await this.load(id);")],
    ["callback parameter mapping", guardedSource.replace("async()=>{", "async(input)=>{")],
    [
      "callback unknown escape",
      guardedSource.replace("return null;", "publish(callback);return null;"),
    ],
    [
      "callback alias",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const alias=callback;useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "holder read-as-call",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const run=useRef(callback);run.current();useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "holder alias escape",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const run=useRef(callback);const alias=run;useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "holder unknown escape",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const run=useRef(callback);publish(run);useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "holder return escape",
      guardedSource
        .replace(
          "useEffect(()=>{sequence.current++;",
          "const run=useRef(callback);useEffect(()=>{sequence.current++;",
        )
        .replace("return null;", "return run;"),
    ],
    [
      "holder replacement",
      guardedSource.replace(
        "useEffect(()=>{sequence.current++;",
        "const run=useRef(callback);run.current=other;useEffect(()=>{sequence.current++;",
      ),
    ],
    [
      "direct lexical eval",
      guardedSource.replace("const callback=", "eval('sequence.current=0');const callback="),
    ],
    [
      "nested invocation intermediary",
      guardedSource.replace(
        "sequence.current++;callback();",
        "sequence.current++;const invoke=()=>callback();invoke();",
      ),
    ],
  ];
  for (const [description, source] of warningControls) {
    it(`retains the warning for ${description}`, () => {
      const result = runRule(noSetStateAfterAwaitInEffect, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.length).toBeGreaterThan(0);
    });
  }
});

interface CancellationShortCircuitCase {
  name: string;
  code: string;
  expectedCount: number;
}

const cancellationShortCircuitCases: CancellationShortCircuitCase[] = [
  {
    name: "local-live-and-opaque",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "negated-cancelled-and-opaque",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let cancelled = false;\n    const load = async () => {\n      await pending;\n      if (!cancelled && readReady()) setCount(1);\n    };\n    load();\n    return () => { cancelled = true; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "cancelled-or-opaque-return",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let cancelled = false;\n    const load = async () => {\n      await pending;\n      if (cancelled || readReady()) return;\n      setCount(1);\n    };\n    load();\n    return () => { cancelled = true; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "native-ref-and-opaque",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  const active = useRef(true);\n  useEffect(() => {\n    const load = async () => {\n      await pending;\n      if (active.current && readReady()) setCount(1);\n    };\n    load();\n    return () => { active.current = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "legacy-pure-live-guard",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "reversed-mutating-prefix",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const resetAlive = () => { alive = true; return true; };\n    const load = async () => {\n      await pending;\n      if (resetAlive() && alive) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "mixed-or-allows-opaque",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive || readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "nullish-conservatively-unsupported",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive ?? readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "snapshot-before-suspension",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      const liveSnapshot = alive;\n      await pending;\n      if (liveSnapshot && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "and-true-does-not-force-return",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let cancelled = false;\n    const load = async () => {\n      await pending;\n      if (cancelled && readReady()) return;\n      setCount(1);\n    };\n    load();\n    return () => { cancelled = true; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "getter-setter-member-guard",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    const guard = { get active() { return true; }, set active(nextValue) {} };\n    const load = async () => {\n      await pending;\n      if (guard.active && readReady()) setCount(1);\n    };\n    load();\n    return () => { guard.active = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "nested-left-opaque-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if ((alive && readReady()) && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "shared-ref-reset-on-new-effect-run",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  const active = useRef(true);\n  useEffect(() => {\n    active.current = true;\n    const load = async () => {\n      await pending;\n      if (active.current && readReady()) setCount(1);\n    };\n    load();\n    return () => { active.current = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "module-flag-reset-on-new-effect-run",
    code: "import { useEffect, useState, useRef } from 'react';\nlet active = true;\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    active = true;\n    const load = async () => {\n      await pending;\n      if (active && readReady()) setCount(1);\n    };\n    load();\n    return () => { active = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "var-local-positive",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    var alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "concise-cleanup-positive",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => alive = false;\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "wrapped-left-positive",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (((alive) as boolean) && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 0,
  },
  {
    name: "additional-direct-write",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "nested-reset-closure",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    publish(() => { alive = true; });\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "array-pattern-reset",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    publish(() => { [alive] = [true]; });\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "object-pattern-reset",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    publish(() => { ({ alive } = { alive: true }); });\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "loop-target-reset",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    publish(() => { for (alive of [true]) {} });\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "direct-eval",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    eval(\"alive = true\");\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "nested-wrapped-eval",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    publish(() => { (eval)(\"alive = true\"); });\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "cleanup-same-value",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = true; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "cleanup-multiple-statements",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; log(); };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "cleanup-alias-return",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    const cleanup = () => { alive = false; };\n    return cleanup;\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "conditional-cleanup-value",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = readReady(); };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "destructured-local",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let [alive] = [true];\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "local-function-left-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const isActive = () => alive;\n    const load = async () => {\n      await pending;\n      if (isActive() && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "identifier-alias-left-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      const isActive = alive;\n      if (isActive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "comparison-left-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if ((alive === true) && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "shadow-cleanup-binding",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { let alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "post-await-reset",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      alive = true;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "async-cleanup-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return async () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "generator-cleanup-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return function* () { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "parameter-cleanup-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return (unused = reset()) => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "module-ordinary-no-reset-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nlet alive = true;\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    const load = async () => {\n      await pending;\n      if (alive && readReady()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "boolean-wrapper-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (Boolean(alive && readReady())) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "replaced-boolean-wrapper-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nglobalThis.Boolean = () => true;\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      if (Boolean(alive && readReady())) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "reassigned-local-predicate-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    function isActive() { return alive && readReady(); }\n    const load = async () => {\n      await pending;\n      [isActive] = [() => true];\n      if (isActive()) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "post-await-logical-alias-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      await pending;\n      const canWrite = alive && readReady();\n      if (canWrite) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
  {
    name: "before-await-logical-snapshot-deferred",
    code: "import { useEffect, useState, useRef } from 'react';\nexport const Counter = ({ pending, readReady }) => {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    let alive = true;\n    const load = async () => {\n      const canWrite = alive && readReady();\n      await pending;\n      if (canWrite) setCount(1);\n    };\n    load();\n    return () => { alive = false; };\n  }, [pending, readReady]);\n  return <output>{count}</output>;\n};\n",
    expectedCount: 1,
  },
];

describe("effect-local cancellation short circuits", () => {
  it.each(cancellationShortCircuitCases)("$name", ({ code, expectedCount }) => {
    const result = runRule(noSetStateAfterAwaitInEffect, code, {
      filename: "synthetic.tsx",
      forceJsx: true,
      includeLocations: true,
      settings: {
        "react-doctor": { portedRuleMode: "curated", capabilities: ["react", "react:19"] },
      },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expectedCount);
  });
});

describe("loop-local cleanup guards after await", () => {
  it.each([
    ["continue", "if (ignored) continue;", "", "", 0],
    ["return", "if (ignored) { return; }", "", "", 0],
    [
      "setter on the next iteration before the await",
      "if (ignored) continue;",
      "",
      "",
      1,
      "setValue(value);",
    ],
    ["inverted guard", "if (!ignored) continue;", "", "", 1],
    ["new suspension", "if (ignored) continue; await Promise.resolve(value);", "", "", 1],
    ["post-loop setter", "if (ignored) continue;", "setValue(values[0]);", "", 1],
    [
      "reset in sibling callback",
      "if (ignored) continue;",
      "",
      "queueMicrotask(() => { ignored = false; });",
      1,
    ],
  ])("handles %s", (_name, guard, after, beforeRun, expected, beforeAwait = "") => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useState } from "react";
      function Example({ values }) {
        const [current, setValue] = useState(null);
        useEffect(() => {
          let ignored = false;
          const run = async () => {
            for (const value of values) {
              ${beforeAwait}
              await Promise.resolve(value);
              ${guard}
              setValue(value);
            }
            ${after}
          };
          ${beforeRun}
          void run();
          return () => { ignored = true; };
        }, [values]);
        return current;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("structured while cleanup", () => {
  it.each([
    [
      "rechecks its cleanup flag after continue",
      "if (paused) { await work(); continue; } setValue(1); await work();",
      "",
      0,
    ],
    [
      "keeps a post-loop setter reachable after cancellation",
      "await work(); continue;",
      "setValue(1);",
      1,
    ],
    [
      "keeps a post-loop setter reachable after break",
      "if (paused) { await work(); break; }",
      "setValue(1);",
      1,
    ],
    ["invalidates the loop guard at a new await", "await work(); setValue(1);", "", 1],
    [
      "keeps a setter after an await that falls through",
      "if (paused) { await work(); } setValue(1);",
      "",
      1,
    ],
    [
      "checks the false branch of a cancellation exit after an await",
      "await work(); if (cancelled) return; setValue(1);",
      "",
      0,
    ],
  ])("%s", (_name, loopBody, afterLoop, expected) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useState } from "react";
      function Panel({ paused, work }) {
        const [value, setValue] = useState(0);
        useEffect(() => {
          let cancelled = false;
          async function update() {
            while (!cancelled) { ${loopBody} }
            ${afterLoop}
          }
          void update();
          return () => { cancelled = true; };
        }, [paused, work]);
        return value;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("closed timer cancellation and continuation", () => {
  it.each([
    [
      "protects checked success and the next loop entry",
      "signal",
      "",
      "if (!(await waitForStep(10, signal))) return; setValue(1);",
      0,
    ],
    [
      "keeps an unchecked Boolean waiter",
      "signal",
      "",
      "await waitForStep(10, signal); setValue(1);",
      1,
    ],
    [
      "keeps a write after a synchronous callback",
      "signal",
      "",
      "if (!(await waitForStep(10, signal))) return; work(); setValue(1);",
      1,
    ],
    [
      "keeps a synchronous callback in a setter argument",
      "signal",
      "",
      "if (!(await waitForStep(10, signal))) return; setValue(work());",
      1,
    ],
    [
      "keeps a later suspension",
      "signal",
      "",
      "if (!(await waitForStep(10, signal))) return; await work(); setValue(1);",
      1,
    ],
    [
      "keeps a write on cancelled settlement",
      "signal",
      "",
      "if (!(await waitForStep(10, signal))) { setValue(1); return; }",
      1,
    ],
    [
      "keeps an externally observable timer callback",
      "signal",
      "onElapsed();",
      "if (!(await waitForStep(10, signal))) return; setValue(1);",
      1,
    ],
    [
      "keeps an escaped signal",
      "signal",
      "",
      "if (!(await waitForStep(10, signal))) return; inspect(signal); setValue(1);",
      1,
    ],
    [
      "keeps a different controller's signal",
      "foreign",
      "",
      "if (!(await waitForStep(10, foreign))) return; setValue(1);",
      1,
    ],
  ])("%s", (_name, guardSignal, timerExtra, loopEnding, expected) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useState } from "react";
      function waitForStep(ms, signal) {
        return new Promise((finish) => {
          if (signal.aborted) return finish(false);
          const stop = () => {
            window.clearTimeout(timer);
            finish(false);
          };
          const timer = window.setTimeout(() => {
            ${timerExtra}
            signal.removeEventListener("abort", stop);
            finish(true);
          }, ms);
          signal.addEventListener("abort", stop, { once: true });
        });
      }
      function Panel({ paused, work, inspect, foreign }) {
        const [value, setValue] = useState(0);
        useEffect(() => {
          const controller = new AbortController();
          const { signal } = controller;
          async function update() {
            while (!${guardSignal}.aborted) {
              if (paused) {
                if (!(await waitForStep(10, signal))) return;
                continue;
              }
              setValue(0);
              ${loopEnding}
            }
          }
          void update();
          return () => controller.abort();
        }, [paused, work, inspect, foreign]);
        return value;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("while cancellation opposition", () => {
  it.each([
    [
      "a shared ref can reopen the alternate branch",
      "gate.current = false;",
      "await work(); while (!cancelled) { await work(); if (gate.current) continue; setValue(1); break; }",
      "cancelled = true; gate.current = true;",
    ],
    [
      "a shared ref can reopen the consequent",
      "gate.current = false;",
      "await work(); while (!cancelled) { await work(); if (!gate.current) setValue(1); break; }",
      "cancelled = true; gate.current = true;",
    ],
    [
      "a loose comparison can reenter after a marker read",
      "",
      "await work(); while (!cancelled && onDispose == 0) { setValue(1); break; }",
      "cancelled = true;",
    ],
    [
      "a cleanup call can throw before setting the marker",
      "",
      "await work(); while (!cancelled) { setValue(1); break; }",
      "onDispose(); cancelled = true;",
    ],
  ])("retains %s", (_name, opening, worker, cleanup) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useRef, useState } from "react";
      function Panel({ work, onDispose }) {
        const [value, setValue] = useState(0);
        const gate = useRef(false);
        useEffect(() => {
          let cancelled = false;
          ${opening}
          async function update() { ${worker} }
          void update();
          return () => { ${cleanup} };
        }, [work, onDispose]);
        return value;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("implicitly reentrant operations after a fresh cancellation check", () => {
  it.each([
    ["primitive argument", "setValue(1);", 0],
    ["plain local read", "const next = 1; setValue(next);", 0],
    ["getter argument", "setValue(value.next);", 1],
    ["getter statement", "const next = value.next; setValue(next);", 1],
    ["destructuring getter", "const { next } = value; setValue(next);", 1],
    ["iterator spread", "setValue([...value]);", 1],
    ["object spread getter", "setValue({ ...value });", 1],
    ["numeric coercion", "setValue(+value);", 1],
    ["string coercion", "setValue(`${value}`);", 1],
    ["binary coercion", "setValue(value + 1);", 1],
    [
      "another cleanup check after reentry",
      "const next = value.next; if (cancelled) return; setValue(next);",
      0,
    ],
  ])("handles %s", (_name, operation, expected) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useState } from "react";
      function Panel({ load, value }) {
        const [current, setValue] = useState(0);
        useEffect(() => {
          let cancelled = false;
          async function update() {
            await load();
            while (!cancelled) {
              ${operation}
              break;
            }
          }
          void update();
          return () => { cancelled = true; };
        }, [load, value]);
        return current;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("implicit evaluation after a checked timer wait", () => {
  it.each([
    ["plain successful wait", "setValue(1);", 0],
    ["literal computed key", 'setValue({ ["widget"]: 1 });', 0],
    ["computed key", "setValue({ [value]: 1 });", 1],
    ["iterator protocol", "for (const item of value) { setValue(item); }", 1],
    ["property enumeration", "for (const key in value) { setValue(key); }", 1],
    ["destructuring before a default setter", "const { next = setValue(1) } = value;", 1],
  ])("handles %s", (_name, operation, expected) => {
    const result = runRule(
      noSetStateAfterAwaitInEffect,
      `import { useEffect, useState } from "react";
      function waitForStep(ms, signal) {
        return new Promise((finish) => {
          if (signal.aborted) return finish(false);
          const stop = () => { window.clearTimeout(timer); finish(false); };
          const timer = window.setTimeout(() => {
            signal.removeEventListener("abort", stop);
            finish(true);
          }, ms);
          signal.addEventListener("abort", stop, { once: true });
        });
      }
      function Panel({ value }) {
        const [current, setValue] = useState(0);
        useEffect(() => {
          const controller = new AbortController();
          const { signal } = controller;
          async function update() {
            if (!(await waitForStep(10, signal))) return;
            ${operation}
          }
          void update();
          return () => controller.abort();
        }, [value]);
        return current;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});
