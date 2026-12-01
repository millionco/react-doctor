import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noUnguardedBrowserGlobalInRenderOrHookInit } from "./no-unguarded-browser-global-in-render-or-hook-init.js";

const run = (code: string, filename = "app/page.tsx") =>
  runRule(noUnguardedBrowserGlobalInRenderOrHookInit, code, { filename });

describe("no-unguarded-browser-global-in-render-or-hook-init", () => {
  describe("switch availability guards", () => {
    it.each([
      [
        "an undefined case that returns before the default",
        `switch (typeof window) { case "undefined": return null; default: return <div>{window.innerWidth}</div>; }`,
      ],
      [
        "an undefined case that breaks before the browser case",
        `switch (typeof window) { case "undefined": break; case "object": return <div>{window.innerWidth}</div>; } return null;`,
      ],
      [
        "a browser case with no server match or default",
        `switch (typeof navigator) { case "object": return <div>{navigator.language}</div>; } return null;`,
      ],
      [
        "a default before the matching undefined case",
        `switch (typeof globalThis.window) { default: return <div>{globalThis.window.innerWidth}</div>; case "undefined": return null; }`,
      ],
      [
        "a boolean comparison of typeof to undefined",
        `switch (typeof window !== "undefined") { case true: return <div>{window.innerWidth}</div>; default: return null; }`,
      ],
    ])("accepts %s", (_name, body) => {
      const result = run(`export const Page = () => { ${body} };`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    });

    it.each([
      [
        "the default when nothing matches",
        `switch (typeof window) { case "object": return null; default: return <div>{window.innerWidth}</div>; }`,
      ],
      [
        "fallthrough from an undefined case",
        `switch (typeof window) { case "undefined": case "object": return <div>{window.innerWidth}</div>; default: return null; }`,
      ],
      [
        "fallthrough from a default before the browser case",
        `switch (typeof window) { default: case "object": return <div>{window.innerWidth}</div>; }`,
      ],
      [
        "fallthrough from a case containing a nested break",
        `switch (typeof window) { case "undefined": for (const value of [1]) { if (value) break; } case "object": return <div>{window.innerWidth}</div>; } return null;`,
      ],
      [
        "a read outside the switch",
        `switch (typeof window) { case "undefined": break; default: return null; } return <div>{window.innerWidth}</div>;`,
      ],
      [
        "a read in a case selector",
        `switch (typeof window) { case window.name: return null; case "undefined": return null; } return null;`,
      ],
      [
        "a case with a computed selector",
        `switch (typeof window) { case getType(): return <div>{window.innerWidth}</div>; case "undefined": return null; } return null;`,
      ],
      [
        "a guard for a different global",
        `switch (typeof document) { case "undefined": return null; default: return <div>{window.innerWidth}</div>; }`,
      ],
      [
        "an evaluated boolean expression with nonboolean results",
        `switch (ready && typeof window !== "undefined") { case false: return null; default: return <div>{window.innerWidth}</div>; }`,
      ],
      [
        "a boolean guard for an unrelated global",
        `switch (typeof document !== "undefined") { case false: return null; default: return <div>{window.innerWidth}</div>; }`,
      ],
    ])("reports %s", (_name, body) => {
      const result = run(`export const Page = ({ ready }) => { ${body} };`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  describe("switch cases that test availability", () => {
    it.each([
      'switch (true) { case typeof window !== "undefined": return <div>{window.innerWidth}</div>; default: return null; }',
      'switch (false) { case typeof document === "undefined": return <div>{document.title}</div>; default: return null; }',
      'switch (true) { default: return <div>{window.innerWidth}</div>; case typeof window === "undefined": return null; }',
      'switch (true) { case typeof globalThis.navigator === "undefined": break; case typeof globalThis.navigator !== "undefined": return <div>{globalThis.navigator.language}</div>; } return null;',
      'switch (true) { case typeof matchMedia !== "undefined": return <div>{String(matchMedia("(width > 600px)").matches)}</div>; } return null;',
    ])("accepts a branch unreachable when its browser global is missing (%#)", (body) => {
      const result = run(`export const Page = () => { ${body} };`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    });

    it.each([
      'switch (true) { case typeof window === "undefined": case typeof window !== "undefined": return <div>{window.innerWidth}</div>; } return null;',
      'switch (true) { case getFlag(): case typeof window !== "undefined": return <div>{window.innerWidth}</div>; } return null;',
      'switch (true) { case typeof window === "undefined": if (ready) break; case true: return <div>{window.innerWidth}</div>; } return null;',
      'switch (true) { case typeof document !== "undefined": return <div>{window.innerWidth}</div>; } return null;',
      'switch (true) { case window.name === "ready": return null; case typeof window === "undefined": return null; } return null;',
    ])("reports a browser read that can still execute (%#)", (body) => {
      const result = run(`export const Page = ({ ready }) => { ${body} };`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  it.each([
    ["render body", `"use client"; export const Page = () => <div>{window.innerWidth}</div>;`],
    [
      "eager state initializer",
      `import { useState } from "react"; export const Page = () => { const [width] = useState(window.innerWidth); return <div>{width}</div>; };`,
    ],
    [
      "lazy state initializer",
      `import { useState } from "react"; export const Page = () => { const [value] = useState(() => localStorage.getItem("theme")); return <div>{value}</div>; };`,
    ],
    [
      "ref initializer",
      `import { useRef } from "react"; export const Page = () => { const value = useRef(document.body); return <div>{String(value.current)}</div>; };`,
    ],
    [
      "useMemo",
      `import { useMemo } from "react"; export const Page = () => { const mobile = useMemo(() => matchMedia("(max-width: 600px)").matches, []); return <div>{String(mobile)}</div>; };`,
    ],
    ["IIFE", `"use client"; export const Page = () => <div>{(() => navigator.language)()}</div>;`],
    [
      "synchronous callback",
      `"use client"; export const Page = ({ rows }) => <ul>{rows.map(() => <li>{sessionStorage.length}</li>)}</ul>;`,
    ],
    [
      "Array.from mapping callback",
      `"use client"; export const Page = ({ rows }) => <ul>{Array.from(rows, () => <li>{window.innerWidth}</li>)}</ul>;`,
    ],
    [
      "const alias of Array.from",
      `"use client"; const mapFrom = Array.from; export const Page = ({ rows }) => <ul>{mapFrom(rows, () => <li>{window.innerWidth}</li>)}</ul>;`,
    ],
    [
      "aliased React useMemo",
      `import { useMemo as memoize } from "react"; export const Page = () => { const width = memoize(() => window.innerWidth, []); return <div>{width}</div>; };`,
    ],
    [
      "a client-looking prop with unsafe polarity",
      `"use client"; export const Page = ({ mounted }) => !mounted && <div>{window.innerWidth}</div>;`,
    ],
    [
      "a client-looking prop before an unsafe early return",
      `"use client"; export const Page = ({ mounted }) => { if (mounted) return null; return <div>{window.innerWidth}</div>; };`,
    ],
    [
      "a local useState lookalike",
      `"use client"; const useState = () => [true]; export const Page = () => { const [mounted] = useState(false); return mounted && <div>{window.innerWidth}</div>; };`,
    ],
    [
      "a shadowed alias of mounted state",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(false); const ready = mounted; return [true].map((ready) => ready && window.innerWidth); };`,
    ],
    [
      "a browser read behind state with a lazy true initializer",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(() => true); return mounted && window.innerWidth; };`,
    ],
    [
      "a browser read behind state with an unknown initializer",
      `import { useState } from "react"; export const Page = ({ initialMounted }) => { const [mounted] = useState(initialMounted); return mounted && window.innerWidth; };`,
    ],
    [
      "a browser read behind state with a mutated initializer alias",
      `import { useState } from "react"; export const Page = () => { let initialMounted = false; initialMounted = true; const [mounted] = useState(initialMounted); return mounted && window.innerWidth; };`,
    ],
    [
      "a browser read behind an initially false OR operand",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(false); return mounted || window.innerWidth; };`,
    ],
    [
      "a browser read whose availability exit is in a sibling useMemo factory",
      `import { useMemo } from "react"; export const Page = () => { useMemo(() => { if (typeof window === "undefined") return 0; return 1; }, []); return useMemo(() => window.innerWidth, []); };`,
    ],
    [
      "a browser read after an exit in an unrelated inner function",
      `import { useMemo } from "react"; export const Page = () => useMemo(() => { const guard = () => { if (typeof window === "undefined") return; }; return window.innerWidth; }, []);`,
    ],
    [
      "a nested render callback whose own body has no availability exit",
      `import { useMemo } from "react"; export const Page = () => { if (typeof window === "undefined") return null; return useMemo(() => window.innerWidth, []); };`,
    ],
    [
      "a render read after an availability exit in a timer callback",
      `"use client"; export const Page = () => { setTimeout(() => { if (typeof window === "undefined") return; }, 0); return window.innerWidth; };`,
    ],
    [
      "a render read after an availability exit in a promise callback",
      `"use client"; export const Page = () => { Promise.resolve().then(() => { if (typeof document === "undefined") return; }); return document.title; };`,
    ],
  ])("reports an unguarded browser read in %s", (_name, code) => {
    const result = run(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    [
      "an effect",
      `import { useEffect } from "react"; export const Page = () => { useEffect(() => console.log(window.innerWidth), []); return null; };`,
    ],
    [
      "an event handler",
      `"use client"; export const Page = () => <button onClick={() => console.log(document.title)}>read</button>;`,
    ],
    [
      "a typeof guard",
      `"use client"; export const Page = () => <div>{typeof window !== "undefined" ? window.innerWidth : 0}</div>;`,
    ],
    [
      "a globalThis typeof guard",
      `"use client"; export const Page = () => <div>{typeof globalThis.window !== "undefined" ? globalThis.window.innerWidth : 0}</div>;`,
    ],
    [
      "a short-circuit guard",
      `"use client"; export const Page = () => <div>{typeof document !== "undefined" && document.title}</div>;`,
    ],
    [
      "an OR short-circuit guard",
      `"use client"; export const Page = () => <div>{typeof window === "undefined" || window.innerWidth}</div>;`,
    ],
    [
      "a wrapped typeof guard",
      `"use client"; export const Page = () => <div>{typeof (window as unknown) !== "undefined" ? window.innerWidth : 0}</div>;`,
    ],
    [
      "a document guard for another browser global",
      `"use client"; export const Page = () => <div>{typeof document !== "undefined" ? window.innerWidth : 0}</div>;`,
    ],
    [
      "an object-type browser guard",
      `"use client"; export const Page = () => <div>{typeof window === "object" ? window.innerWidth : 0}</div>;`,
    ],
    [
      "a function-type browser API guard",
      `"use client"; export const Page = () => <div>{typeof matchMedia === "function" ? String(matchMedia("(min-width: 800px)").matches) : "false"}</div>;`,
    ],
    [
      "a compound availability guard",
      `"use client"; export const Page = ({ ready }) => <div>{typeof window !== "undefined" && ready ? window.innerWidth : 0}</div>;`,
    ],
    [
      "a guard around a synchronous render callback",
      `"use client"; export const Page = ({ rows }) => { if (typeof window !== "undefined") return <>{rows.map(() => window.innerWidth)}</>; return null; };`,
    ],
    [
      "a matchMedia availability guard",
      `"use client"; export const Page = () => <div>{typeof matchMedia !== "undefined" ? String(matchMedia("(max-width: 600px)").matches) : "false"}</div>;`,
    ],
    [
      "an early-return guard",
      `"use client"; export const Page = () => { if (typeof window === "undefined") return null; return <div>{window.innerWidth}</div>; };`,
    ],
    [
      "an early-exit guard with exhaustive inner branches",
      `"use client"; export const Page = ({ shouldThrow }) => { if (typeof window === "undefined") { if (shouldThrow) throw new Error("server"); else return null; } return <div>{window.innerWidth}</div>; };`,
    ],
    [
      "an availability exit in a lazy useState initializer",
      `import { useState } from "react"; export const Page = () => { const [width] = useState(() => { if (typeof window === "undefined") return 0; return window.innerWidth; }); return <div>{width}</div>; };`,
    ],
    [
      "an availability exit in a useMemo factory",
      `import { useMemo } from "react"; export const Page = () => { const width = useMemo(() => { if (typeof window === "undefined") return 0; return window.innerWidth; }, []); return <div>{width}</div>; };`,
    ],
    [
      "an availability exit in an IIFE",
      `"use client"; export const Page = () => <div>{(() => { if (typeof window === "undefined") return 0; return window.innerWidth; })()}</div>;`,
    ],
    [
      "an availability exit in a synchronous map callback",
      `"use client"; export const Page = ({ rows }) => <ul>{rows.map(() => { if (typeof window === "undefined") return null; return <li>{window.innerWidth}</li>; })}</ul>;`,
    ],
    [
      "an availability exit in an Array.from callback",
      `"use client"; export const Page = ({ rows }) => <ul>{Array.from(rows, () => { if (typeof window === "undefined") return null; return <li>{window.innerWidth}</li>; })}</ul>;`,
    ],
    [
      "an availability exit in a nested render-phase block",
      `import { useMemo } from "react"; export const Page = ({ ready }) => useMemo(() => { if (ready) { if (typeof window === "undefined") return 0; return window.innerWidth; } return 0; }, [ready]);`,
    ],
    [
      "a shadowed binding",
      `"use client"; export const Page = ({ window }) => <div>{window.innerWidth}</div>;`,
    ],
    [
      "a plain helper",
      `"use client"; const readWidth = () => window.innerWidth; export const Page = () => <div>{readWidth()}</div>;`,
    ],
    [
      "a falsy initial visibility gate",
      `import { useState } from "react"; export const Page = () => { const [open] = useState(false); return <div>{open && window.innerWidth}</div>; };`,
    ],
    [
      "a mounted early-return gate",
      `import { useEffect, useState } from "react"; export const Page = () => { const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), []); if (!mounted) return null; return <div>{window.innerWidth}</div>; };`,
    ],
    [
      "a const alias of mounted state",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(false); const ready = mounted; return <div>{ready && window.innerWidth}</div>; };`,
    ],
    [
      "an initially true OR short-circuit gate",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(false); return <div>{!mounted || window.innerWidth}</div>; };`,
    ],
    [
      "a nested initially true OR short-circuit gate",
      `import { useState } from "react"; export const Page = ({ ready }) => { const [mounted] = useState(false); return <div>{!mounted || (ready && window.innerWidth)}</div>; };`,
    ],
    [
      "a falsy state gate with a lazy initializer",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(() => false); return <div>{mounted && window.innerWidth}</div>; };`,
    ],
    [
      "a falsy state gate with unary negation",
      `import { useState } from "react"; export const Page = () => { const [mounted] = useState(!true); return <div>{mounted && window.innerWidth}</div>; };`,
    ],
    [
      "a falsy state gate with an immutable initializer alias",
      `import { useState } from "react"; export const Page = () => { const initialMounted = false; const [mounted] = useState(initialMounted); return <div>{mounted && window.innerWidth}</div>; };`,
    ],
    [
      "a browser read in a timer callback",
      `"use client"; export const Page = () => { setTimeout(() => window.innerWidth, 0); return null; };`,
    ],
    [
      "a browser read in a promise callback",
      `"use client"; export const Page = () => { Promise.resolve().then(() => document.title); return null; };`,
    ],
    [
      "a shadowed Array.from lookalike",
      `"use client"; export const Page = ({ Array }) => <div>{Array.from([], () => window.innerWidth)}</div>;`,
    ],
  ])("stays quiet for a browser read in %s", (_name, code) => {
    const result = run(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("names matchMedia in its diagnostic", () => {
    const result = run(
      `import { useMemo } from "react"; export const Page = () => { const mobile = useMemo(() => matchMedia("(max-width: 600px)").matches, []); return <div>{String(mobile)}</div>; };`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("`matchMedia`");
  });

  it.each([
    [
      "a same-file client guard function derived from a server flag",
      `import { useElementRect } from "./use-element-rect";
       const isSSR = typeof window === "undefined";
       const isClientSide = () => !isSSR;
       export function useBodyRect(options = {}) {
         return useElementRect({ ...options, element: isClientSide() ? document.body : null });
       }`,
    ],
    [
      "a same-file function declaration with a literal browser proof",
      `function canUseDOM() { return typeof document !== "undefined"; }
       export const Page = () => (canUseDOM() ? <div>{window.innerWidth}</div> : null);`,
    ],
    [
      "a component exported through next/dynamic with SSR disabled",
      `import dynamic from "next/dynamic";
       export function DBSearchPage() {
         const paths = window.location.pathname.split("/");
         return <div>{paths.length}</div>;
       }
       const DBSearchPageDynamic = dynamic(async () => DBSearchPage, { ssr: false });
       export default DBSearchPageDynamic;`,
    ],
    [
      "a direct aliased next/dynamic export with a computed static option",
      `import loadPage from "next/dynamic";
       const Page = () => <div>{window.innerWidth}</div>;
       export default loadPage(async () => Page, { ["ssr"]: false });`,
    ],
    [
      "a module that terminates server evaluation before rendering",
      `if (typeof window === "undefined") {
         throw new Error("browser-only module");
       }
       export function Indicator() {
         return <div>{window.location.origin}</div>;
       }`,
    ],
    [
      "a module server exit derived through an immutable alias",
      `const isServer = typeof window === "undefined";
       if (isServer) throw new Error("browser-only module");
       export const Page = () => <div>{window.innerWidth}</div>;`,
    ],
    [
      "an interaction-gated browser read",
      `import { useState } from "react";
       export function ConnectionsSection() {
         const [isCreatingConnection, setIsCreatingConnection] = useState(false);
         return <div>{isCreatingConnection && <span>{window.location.origin}</span>}</div>;
       }`,
    ],
  ])("stays quiet for %s", (_name, code) => {
    const result = run(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    [
      "a same-named guard with no browser proof",
      `const isClientSide = () => true;
       export const Page = () => (isClientSide() ? <div>{document.title}</div> : null);`,
    ],
    [
      "an imported client guard with unknown implementation",
      `import { isClientSide } from "./environment";
       export const Page = () => (isClientSide() ? <div>{document.title}</div> : null);`,
    ],
    [
      "a client guard derived from mutable state",
      `let isSSR = typeof window === "undefined";
       isSSR = false;
       const isClientSide = () => !isSSR;
       export const Page = () => (isClientSide() ? <div>{document.title}</div> : null);`,
    ],
    [
      "a userland dynamic wrapper",
      `import dynamic from "dynamic-loader";
       export const Page = () => <div>{window.innerWidth}</div>;
       export default dynamic(async () => Page, { ssr: false });`,
    ],
    [
      "a next/dynamic wrapper with SSR enabled",
      `import dynamic from "next/dynamic";
       export const Page = () => <div>{window.innerWidth}</div>;
       export default dynamic(async () => Page, { ssr: true });`,
    ],
    [
      "a next/dynamic wrapper whose later spread can enable SSR",
      `import dynamic from "next/dynamic";
       const options = { ssr: true };
       export const Page = () => <div>{window.innerWidth}</div>;
       export default dynamic(async () => Page, { ssr: false, ...options });`,
    ],
    [
      "a next/dynamic wrapper whose later computed option can enable SSR",
      `import dynamic from "next/dynamic";
       const optionName = "ssr";
       export const Page = () => <div>{window.innerWidth}</div>;
       export default dynamic(async () => Page, { ssr: false, [optionName]: true });`,
    ],
    [
      "a different component behind the client-only wrapper",
      `import dynamic from "next/dynamic";
       export const Page = () => <div>{window.innerWidth}</div>;
       const ClientPage = () => <div />;
       export default dynamic(async () => ClientPage, { ssr: false });`,
    ],
    [
      "a component that is also rendered outside its client-only wrapper",
      `import dynamic from "next/dynamic";
       export const Page = () => <div>{window.innerWidth}</div>;
       export const Layout = () => <Page />;
       export default dynamic(async () => Page, { ssr: false });`,
    ],
    [
      "a module server check that does not terminate evaluation",
      `if (typeof window === "undefined") console.log("server");
       export const Page = () => <div>{window.innerWidth}</div>;`,
    ],
    [
      "a caught module server throw",
      `try {
         if (typeof window === "undefined") throw new Error("server");
       } catch {}
       export const Page = () => <div>{window.innerWidth}</div>;`,
    ],
    [
      "a module throw on the browser path",
      `if (typeof window !== "undefined") throw new Error("browser disabled");
       export const Page = () => <div>{window.innerWidth}</div>;`,
    ],
  ])("still reports for %s", (_name, code) => {
    const result = run(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("skips test, native, email, and generated-image contexts", () => {
    expect(
      run(`export const Page = () => <div>{window.innerWidth}</div>;`, "app/page.test.tsx")
        .diagnostics,
    ).toEqual([]);
    expect(
      run(
        `export const Page = () => <div>{window.innerWidth}</div>;`,
        "packages/mobile/App.native.tsx",
      ).diagnostics,
    ).toEqual([]);
    expect(
      run(
        `import { Text } from "@react-email/components"; export const Mail = () => <Text>{window.innerWidth}</Text>;`,
      ).diagnostics,
    ).toEqual([]);
    expect(
      run(
        `import { ImageResponse } from "next/og"; export const GET = () => new ImageResponse(<div>{window.innerWidth}</div>);`,
      ).diagnostics,
    ).toEqual([]);
  });
});
