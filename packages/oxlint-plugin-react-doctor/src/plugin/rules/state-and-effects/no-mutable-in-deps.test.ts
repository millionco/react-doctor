import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noMutableInDeps } from "./no-mutable-in-deps.js";

describe("no-mutable-in-deps", () => {
  it("flags a bare mutable global in a dependency array", () => {
    const result = runRule(
      noMutableInDeps,
      `
      function Page() {
        useEffect(() => {
          track(location.href);
        }, [location.href]);
        return null;
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("location");
  });

  it("does not flag a prop that shadows a mutable global root", () => {
    const result = runRule(
      noMutableInDeps,
      `
      function Page({ location }) {
        useEffect(() => {
          track(location.pathname);
        }, [location.pathname]);
        return null;
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a top-level `const location = useLocation()` rebinding", () => {
    const result = runRule(
      noMutableInDeps,
      `
      function Page() {
        const location = useLocation();
        useEffect(() => {
          track(location.pathname);
        }, [location.pathname]);
        return null;
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  // Bugbot wave 4: a `const location` buried in a nested callback is a
  // different binding — it must NOT mask the browser global read in the
  // component's own dependency array.
  it("still flags a mutable global even when a nested scope reuses the name", () => {
    const result = runRule(
      noMutableInDeps,
      `
      function Page() {
        const onClick = () => {
          const location = computeLocation();
          return location.state;
        };
        useEffect(() => {
          track(location.href);
        }, [location.href]);
        return null;
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("location");
  });
});

describe("no-mutable-in-deps binding identity", () => {
  it("allows a reactive value imported under a browser global's name", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect } from "react";
      import { applicationLocation as location } from "./navigation";

      function Page() {
        useEffect(() => track(location.pathname), [location.pathname]);
        return null;
      }
    `,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it("allows a module-local snapshot and still reports a browser global", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect } from "react";
      const window = { settings: { title: "Example" } };

      const Page = () => {
        useEffect(() => track(window.settings.title, document.title), [
          window.settings.title,
          document.title,
        ]);
        return null;
      };
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("document.*");
  });

  it("reports the browser global beside a sibling block's local binding", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect } from "react";

      function Page({ debug }) {
        if (debug) {
          const history = { version: 1 };
          track(history.version);
        }
        useEffect(() => track(history.length), [history.length]);
        return null;
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("history.*");
  });

  it("reports a nested component's browser global only once", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect } from "react";

      function Outer({ debug }) {
        if (debug) {
          const history = { length: 3 };
          track(history.length);
        }

        function Inner() {
          useEffect(() => track(history.length), [history.length]);
          return null;
        }

        return <Inner />;
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("history.*");
  });

  it("keeps reporting a browser global with a TypeScript ambient declaration", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect } from "react";
      declare const window: Window & { viewport: { width: number } };

      function Page() {
        useEffect(() => track(window.viewport.width), [window.viewport.width]);
        return null;
      }
    `,
      { filename: "page.tsx" },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("window.*");
  });

  it("preserves runtime resolution when a TypeScript type has the same name", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect, useRef } from "react";
      const window = { version: 1 };
      type window = { version: number };
      interface history { length: number }

      function Page() {
        const counter = useRef(0);
        type counter = number;
        useEffect(() => track(window.version, history.length, counter.current), [
          window.version, history.length, counter.current,
        ]);
        return null;
      }
    `,
      { filename: "page.tsx" },
    );

    expect(result.diagnostics.map(({ message }) => message)).toEqual([
      expect.stringContaining("history.*"),
      expect.stringContaining("counter.current"),
    ]);
  });

  it("distinguishes a prop named like a ref from the actual ref", () => {
    const result = runRule(
      noMutableInDeps,
      `
      import { useEffect, useRef } from "react";

      function Outer() {
        const counter = useRef(0);
        useEffect(() => track(counter.current), [counter.current]);

        function Inner({ counter }) {
          useEffect(() => track(counter.current), [counter.current]);
          return null;
        }

        return null;
      }
    `,
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("counter.current");
  });
});
