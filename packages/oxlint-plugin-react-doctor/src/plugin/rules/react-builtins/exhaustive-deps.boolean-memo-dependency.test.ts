import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

describe("exhaustive-deps with a Boolean memo dependency", () => {
  it("retains the exact identity warning for direct String formatting in curated mode", () => {
    const code = `
      import { useMemo } from "react";
      export function PriceLabel({ price }) {
        return useMemo(() => String(price), [price ? true : false]);
      }
    `;
    const curated = runRule(exhaustiveDeps, code, {
      settings: { "react-doctor": { portedRuleMode: "curated" } },
    });
    const upstream = runRule(exhaustiveDeps, code, {
      settings: { "react-doctor": { portedRuleMode: "upstream" } },
    });

    expect(curated.parseErrors).toEqual([]);
    expect(upstream.parseErrors).toEqual([]);
    expect(upstream.diagnostics).toHaveLength(2);
    const [generic, missing] = upstream.diagnostics;
    expect(generic?.message).toContain("A complex expression");
    expect(missing?.message).toContain("with a stale `price`");
    expect(curated.diagnostics).toEqual([missing]);
  });

  it.each([
    ["const String = derive;", "derive, price"],
    ["globalThis.String = derive;", "price"],
  ])(
    "keeps both warnings when String can resolve to a different function through %s",
    (override, captures) => {
      const result = runRule(
        exhaustiveDeps,
        `
        import { useMemo } from "react";
        export function PriceLabel({ price, derive }) {
          ${override}
          return useMemo(() => String(price), [price ? true : false]);
        }
        `,
        { settings: { "react-doctor": { portedRuleMode: "curated" } } },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(2);
      expect(result.diagnostics.map(({ message }) => message)).toEqual([
        expect.stringContaining("A complex expression"),
        expect.stringContaining(`with a stale \`${captures}\``),
      ]);
    },
  );

  it("accepts a proven projection when the memo only tests the callback's presence", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useEffect, useMemo, useRef } from 'react';
      export function useSearch({ onSearch }) {
        const latestSearch = useRef(onSearch);
        useEffect(() => { latestSearch.current = onSearch; }, [onSearch]);
        return useMemo(
          () => onSearch ? (query) => latestSearch.current?.(query) : undefined,
          [onSearch ? true : false],
        );
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ["invokes the raw callback", "onSearch ? (query) => onSearch(query) : undefined"],
    ["returns the raw callback", "onSearch ? onSearch : undefined"],
    ["tests a nullish fallback", "(onSearch ?? true) ? 1 : 0"],
    ["returns an operand with short-circuit evaluation", "onSearch && 1"],
  ])("keeps both warnings when the memo %s", (_description, body) => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useMemo } from 'react';
      export function useSearch({ onSearch }) {
        return useMemo(() => ${body}, [onSearch ? true : false]);
      }
      `,
      { filename: "fixture.tsx" },
    );
    const messages = result.diagnostics.map(({ message }) => message);
    expect(messages).toHaveLength(2);
    expect(messages).toContainEqual(expect.stringContaining("A complex expression"));
    expect(messages).toContainEqual(expect.stringContaining("with a stale `onSearch`"));
  });

  it("keeps the missing capture when a direct eval can read the raw value", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useMemo } from 'react';
      export function useSearch({ onSearch }) {
        return useMemo(
          () => onSearch ? eval('onSearch') : undefined,
          [onSearch ? true : false],
        );
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.diagnostics.map(({ message }) => message)).toContainEqual(
      expect.stringContaining("with a stale `onSearch`"),
    );
  });

  it("keeps the missing capture for a replaced React export object", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import React, { useMemo } from 'react';
      const stockMemo = React.useMemo;
      Object.defineProperty(React, 'useMemo', {
        value: (create, deps) => stockMemo(create, deps.some(dep => typeof dep === 'boolean') ? [] : deps),
      });
      export function useSearch({ onSearch }) {
        return useMemo(() => onSearch ? 1 : 0, [onSearch ? true : false]);
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.diagnostics.map(({ message }) => message)).toContainEqual(
      expect.stringContaining("with a stale `onSearch`"),
    );
  });

  it.each(["const React = require('react');", "import React = require('react');"])(
    "keeps the missing capture when CommonJS exposes React through %s",
    (loadReact) => {
      const result = runRule(
        exhaustiveDeps,
        `
      import { useMemo } from 'react';
      ${loadReact}
      const stockMemo = React.useMemo;
      Object.defineProperty(React, 'useMemo', {
        value: (create, deps) => stockMemo(create, deps.some(dep => typeof dep === 'boolean') ? [] : deps),
      });
      export function useSearch({ onSearch }) {
        return useMemo(() => onSearch ? 1 : 0, [onSearch ? true : false]);
      }
      `,
        { filename: "fixture.tsx" },
      );
      expect(result.diagnostics.map(({ message }) => message)).toContainEqual(
        expect.stringContaining("with a stale `onSearch`"),
      );
    },
  );

  it("accepts an intrinsic Boolean dependency for a factory that returns a callable without reading it", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useEffect, useMemo, useRef } from "react";
      function defer(action, delay = 100) {
        let timer;
        return (value) => {
          clearTimeout(timer);
          timer = setTimeout(() => action(value), delay);
        };
      }
      export function useFormatter({ format }) {
        const latest = useRef(format);
        useEffect(() => { latest.current = format; }, [format]);
        return useMemo(
          () => format ? defer((value) => latest.current?.(value)) : undefined,
          [Boolean(format)],
        );
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("retains the missing dependency when the memo snapshots a ref at creation", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useMemo, useRef } from "react";
      export function useFormatter({ format }) {
        const latest = useRef(format);
        latest.current = format;
        return useMemo(() => format ? latest.current : undefined, [format ? true : false]);
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ message }) => message)).toContainEqual(
      expect.stringContaining("with a stale `format`"),
    );
  });

  it.each(["!!format", "Boolean(format)"])(
    "accepts %s for a directly returned callable",
    (dependency) => {
      const result = runRule(
        exhaustiveDeps,
        `
        import { useEffect, useMemo, useRef } from "react";
        export function useFormatter({ format }) {
          const latest = useRef(format);
          useEffect(() => { latest.current = format; }, [format]);
          return useMemo(
            () => format ? (value) => latest.current?.(value) : undefined,
            [${dependency}],
          );
        }
        `,
        { filename: "fixture.tsx" },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it.each([
    ["a shadowed Boolean", "const Boolean = () => true;", "(value) => latest.current?.(value)"],
    [
      "a replaced global Boolean",
      "globalThis.Boolean = () => true;",
      "(value) => latest.current?.(value)",
    ],
    ["a direct ref read", "", "latest.current"],
    ["a delayed closure capturing the original", "", "(value) => format(value)"],
    ["a lexical arguments read", "", "() => arguments[0].format"],
    [
      "an unresolved factory",
      'import { defer } from "./eager-factory";',
      "defer(() => latest.current)",
    ],
    [
      "an eager local factory",
      "function defer(read) { const snapshot = read(); return () => snapshot; }",
      "defer(() => latest.current)",
    ],
    [
      "an eager parameter default",
      "function defer(read, snapshot = read()) { return () => snapshot; }",
      "defer(() => latest.current)",
    ],
    [
      "a mutable factory binding",
      "let defer = (read) => () => read();",
      "defer(() => latest.current)",
    ],
  ])("keeps both warnings for %s with a Boolean call", (_description, setup, resultBody) => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useMemo, useRef } from "react";
      ${setup}
      export function useFormatter({ format }) {
        const latest = useRef(format);
        latest.current = format;
        return useMemo(() => format ? ${resultBody} : undefined, [Boolean(format)]);
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    const messages = result.diagnostics.map(({ message }) => message);
    expect(messages).toContainEqual(expect.stringContaining("A complex expression"));
    expect(messages).toContainEqual(expect.stringContaining("with a stale `format`"));
  });

  it("keeps the missing dependency when a render-local factory closes over arguments", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useMemo } from "react";
      export function useFormatter({ format }) {
        const defer = (_read) => () => arguments[0].format;
        return useMemo(
          () => format ? defer(() => undefined) : undefined,
          [Boolean(format)],
        );
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ message }) => message)).toContainEqual(
      expect.stringContaining("with a stale `format`"),
    );
  });

  it("keeps the missing dependency when a deferred closure calls an implicit render reader", () => {
    const result = runRule(
      exhaustiveDeps,
      `
      import { useMemo } from "react";
      export function useFormatter({ format }) {
        const readRaw = () => arguments[0].format;
        return useMemo(() => format ? () => readRaw() : undefined, [Boolean(format)]);
      }
      `,
      { filename: "fixture.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ message }) => message)).toContainEqual(
      expect.stringContaining("with a stale `format`"),
    );
  });
});
