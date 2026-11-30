import * as fs from "node:fs";
import os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noLoadingFlagResetOutsideFinally } from "./no-loading-flag-reset-outside-finally.js";

const guardedRequest = `
  import { useEffect, useState } from "react";

  export function Panel({ run, requestKey }: { run: (key: string) => Promise<void>; requestKey: string }) {
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      let retired = false;
      void (async () => {
        setLoading(true);
        try {
          await run(requestKey);
        } finally {
          if (!retired) setLoading(false);
        }
      })();
      return () => { retired = true; };
    }, [run, requestKey]);
    return <output>{String(loading)}</output>;
  }
`;

const check = (
  source: string,
  expectedDiagnostics: number,
  filename = path.resolve(os.tmpdir(), "react-doctor-lexical-loading-fixture", "Panel.tsx"),
) => {
  const result = runRule(noLoadingFlagResetOutsideFinally, source, { filename });
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics).toHaveLength(expectedDiagnostics);
};

describe("loading resets with private effect cancellation", () => {
  it("allows an old request to skip its reset after an unconditional replacement", () => {
    check(guardedRequest, 0);
  });

  it("allows the reset when an awaited thenable throws during subscription", () => {
    check(
      guardedRequest.replace(
        "await run(requestKey);",
        'await { get then() { throw new Error("cannot subscribe"); } };',
      ),
      0,
    );
  });

  it.each([
    {
      name: "a Vite React alias",
      file: "vite.config.ts",
      config: 'export default { resolve: { alias: { react: "./shim" } } };',
    },
    {
      name: "a TypeScript paths mapping to a generated file",
      file: "tsconfig.json",
      config: '\uFEFF{"compilerOptions":{"paths":{"react":["./generated/react.ts"]}}}',
    },
    {
      name: "a replaced React dependency",
      file: "package.json",
      config: '{"dependencies":{"react":"npm:preact@10.29.0"}}',
    },
    {
      name: "a React dependency from a fork",
      file: "package.json",
      config: '{"dependencies":{"react":"git+https://example.invalid/react.git#v1"}}',
    },
    {
      name: "a pnpm catalog React dependency",
      file: "package.json",
      config: '{"dependencies":{"react":"catalog:custom-react"}}',
    },
    {
      name: "an inherited TypeScript configuration",
      file: "tsconfig.json",
      config: '{"extends":["./unmaterialized.tsconfig.json"]}',
    },
    {
      name: "a standalone TypeScript base configuration",
      file: "tsconfig.base.json",
      config: '{"compilerOptions":{"paths":{"react":["./shim.ts"]}}}',
    },
    {
      name: "a bare-import TypeScript base URL",
      file: "jsconfig.json",
      config: '{"compilerOptions":{"baseUrl":"."}}',
    },
    {
      name: "a browser alias at an ancestor",
      file: "package.json",
      config: '\uFEFF{"browser":{"react":"./shim.js"}}',
    },
    {
      name: "a Yarn resolution at an ancestor",
      file: "package.json",
      config: '{"resolutions":{"react":"npm:preact@10.29.0"}}',
    },
    {
      name: "a pnpm workspace override",
      file: "pnpm-workspace.yaml",
      config: "\uFEFF'overrides':\n  react: npm:preact@10.29.0\npackages: [apps/*]\n",
    },
    {
      name: "a custom Vite configuration at an ancestor",
      file: "package.json",
      config: '{"scripts":{"build":"vite build -c config/vite.ts"}}',
    },
  ])("reports with $name", ({ file, config }) => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-local-loading-provider-"));
    try {
      const packageDirectory = path.join(directory, "apps", "web");
      fs.mkdirSync(packageDirectory, { recursive: true });
      fs.writeFileSync(
        path.join(packageDirectory, "package.json"),
        '{"dependencies":{"react":"^19.0.0"}}',
      );
      fs.writeFileSync(path.join(directory, file), config);
      check(guardedRequest, 1, path.join(packageDirectory, "Panel.tsx"));
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("allows direct parenthesized launches and a braced finalizer", () => {
    check(
      guardedRequest
        .replace("void (async () => {", "((async () => {")
        .replace("})();", "})());")
        .replace("if (!retired) setLoading(false);", "if (!retired) { setLoading(false); }"),
      0,
    );
  });

  it("reports when a replacement has no request to start", () => {
    check(
      guardedRequest
        .replace("run: (key:", "run?: (key:")
        .replace("setLoading(true);", "if (!run) return; setLoading(true);"),
      1,
    );
  });

  it("reports when a risky startup step runs before the protected request", () => {
    check(
      guardedRequest.replace("setLoading(true);", "setLoading(true); await run('preflight');"),
      1,
    );
  });

  it("reports when the protected request independently retires its own cancellation flag", () => {
    check(
      guardedRequest.replace("await run(requestKey);", "retired = true; await run(requestKey);"),
      1,
    );
  });

  it("reports when cleanup retires a different binding", () => {
    check(guardedRequest.replace("retired = true;", "let retired = true;"), 1);
  });

  it("reports when a finalizer can throw before the reset", () => {
    check(
      guardedRequest.replace(
        "if (!retired) setLoading(false);",
        "if (!retired) { mayThrow(); setLoading(false); }",
      ),
      1,
    );
  });

  it("reports when the catch path throws before a plain reset", () => {
    check(
      guardedRequest.replace(
        "finally {\n          if (!retired) setLoading(false);\n        }",
        "catch (error) { if (retired) return; throw new Error(String(error)); } setLoading(false);",
      ),
      1,
    );
  });

  it("reports when the owner registers its effect conditionally", () => {
    check(guardedRequest.replace("useEffect(() => {", "if (run) useEffect(() => {"), 1);
  });

  it("reports when a local eval can write the private cancellation flag", () => {
    check(
      guardedRequest.replace(
        "await run(requestKey);",
        'eval("retired = true"); await run(requestKey);',
      ),
      1,
    );
  });

  it("reports when an alternate effect provider can skip replacement setup", () => {
    check(
      guardedRequest.replace(
        'import { useEffect, useState } from "react";',
        'import { useState } from "react"; import { useEffect } from "preact/hooks";',
      ),
      1,
    );
  });
});

const mirroredRequest = `
  import { useEffect, useState } from "react";

  export function Panel({ run, available }: { run: () => Promise<void>; available: boolean }) {
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      let retired = false;
      void (async () => {
        setLoading(true);
        try {
          await run();
          if (retired) return;
          setLoading(false);
        } catch {
          if (retired) return;
          setLoading(false);
        }
      })();
      return () => { retired = true; };
    }, [run, available]);
    return <output>{String(loading)}</output>;
  }
`;

describe("loading resets mirrored across a private effect generation", () => {
  it("accepts mirrored support for active fulfillment and rejection", () => {
    check(mirroredRequest, 0);
  });

  it.each([
    [
      "setup that can bypass the request",
      "let retired = false;",
      "if (!available) return; let retired = false;",
    ],
    [
      "a request that can return before starting",
      "setLoading(true);",
      "if (!available) return; setLoading(true);",
    ],
    [
      "cleanup that retires conditionally",
      "retired = true; };",
      "if (available) retired = true; };",
    ],
    ["a marker reset from inside the request", "await run();", "await run(); retired = available;"],
    ["an escaped setter", "return <output>", "report(setLoading); return <output>"],
    ["a catch that shadows the marker", "} catch {", "} catch (retired) {"],
    ["destructuring a rejected value", "} catch {", "} catch ({ message }) {"],
    ["an intervening formatter", "} catch {", "} catch (error) { String(error);"],
  ])("retains a warning for %s", (_name, search, replacement) => {
    check(mirroredRequest.replace(search, replacement), 1);
  });

  it("retains a warning when React is redirected by project configuration", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "mirrored-load-provider-"));
    try {
      fs.writeFileSync(
        path.join(directory, "package.json"),
        '{"name":"loader-example","dependencies":{"react":"npm:preact@10.29.0"}}',
      );
      check(mirroredRequest, 1, path.join(directory, "Panel.tsx"));
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
});
