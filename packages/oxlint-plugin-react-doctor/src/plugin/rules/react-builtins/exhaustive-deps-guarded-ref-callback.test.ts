import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const fixture = `
  import { useCallback, useEffect, useRef } from "react";

  export function Queue({ enabled }) {
    const holder = useRef(null);
    if (!holder.current) {
      holder.current = { entries: [] };
    }
    const queue = holder.current;
    const read = useCallback(() => {
      if (enabled) render(queue.entries);
    }, [enabled]);
    return read;
  }

  declare function render(value: unknown): void;
`;

describe("exhaustive-deps guarded ref callback reads", () => {
  let project: string;
  beforeEach(() => {
    project = fs.mkdtempSync(path.join(os.tmpdir(), "rd-live-ref-callback-"));
    fs.mkdirSync(path.join(project, ".git"));
    fs.writeFileSync(
      path.join(project, "package.json"),
      JSON.stringify({ name: "guarded-callback-fixture", dependencies: { react: "19.2.7" } }),
    );
    resetFilesystemCaches();
  });
  afterEach(() => {
    fs.rmSync(project, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (source: string, mode: "curated" | "upstream" = "curated") => {
    const result = runRule(exhaustiveDeps, source, {
      filename: path.join(project, "Queue.tsx"),
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics.map(({ message }) => message);
  };

  it.each(["curated", "upstream"] as const)(
    "recognizes the same live object in %s mode",
    (mode) => {
      expect(lint(fixture, mode)).toEqual([]);
    },
  );

  it("recognizes aliases of the direct named value imports", () => {
    const source = fixture
      .replace("useCallback, useEffect, useRef", "useCallback as memo, useEffect, useRef as ref")
      .replace("useRef(null)", "ref(null)")
      .replace("useCallback(()", "memo(()");
    expect(lint(source)).toEqual([]);
  });

  it("recognizes string-named React imports with escapes", () => {
    const source = fixture
      .replace(
        "useCallback, useEffect, useRef",
        String.raw`"use\x43allback" as memo, useEffect, "use\x52ef" as ref`,
      )
      .replace("useRef(null)", "ref(null)")
      .replace("useCallback(()", "memo(()");
    expect(lint(source)).toEqual([]);
  });

  it("preserves existing behavior for the object reference without a member read", () => {
    expect(lint(fixture.replace("render(queue.entries)", "render(queue)"))).toEqual([]);
  });

  it.each(["queue", "queue.entries"])("preserves an explicit covering dependency %s", (dep) => {
    expect(lint(fixture.replace("[enabled]", `[enabled, ${dep}]`))).toEqual([]);
  });

  it.each([
    [
      "a snapshot read during render",
      fixture
        .replace(
          "const read = useCallback",
          "const entries = queue.entries; const read = useCallback",
        )
        .replace("render(queue.entries)", "render(entries)"),
      "entries",
    ],
    [
      "a read during effect setup",
      fixture.replace("const read = useCallback", "useEffect").replace("return read;", ""),
      "queue.entries",
    ],
    [
      "an initializer that can return a falsy value",
      fixture.replace("{ entries: [] }", 'enabled ? { entries: [] } : ""'),
      "queue.entries",
    ],
    [
      "a holder that can be replaced",
      fixture.replace("return read;", "holder.current = null; return read;"),
      "queue.entries",
    ],
    [
      "a holder that escapes",
      fixture.replace("return read;", "render(holder); return read;"),
      "queue.entries",
    ],
    [
      "an initialization in another block",
      fixture.replace("if (!holder.current)", "if (enabled) if (!holder.current)"),
      "queue.entries",
    ],
    [
      "a guard for a different holder",
      fixture.replace("if (!holder.current)", "if (!enabled)"),
      "queue.entries",
    ],
    [
      "a nested function reading the field",
      fixture.replace("render(queue.entries)", "render(() => queue.entries)"),
      "queue.entries",
    ],
    [
      "a write to the field",
      fixture.replace("render(queue.entries)", "queue.entries = []"),
      "queue.entries",
    ],
    ["a side-effect import", `import "./provider"; ${fixture}`, "queue.entries"],
    [
      "a React callback paired with a ref from another provider",
      fixture.replace(
        'import { useCallback, useEffect, useRef } from "react";',
        'import { useCallback, useEffect } from "react"; import { useRef } from "./provider";',
      ),
      "queue.entries",
    ],
    [
      "a holder replaced by a runtime TypeScript enum initializer",
      fixture.replace(
        "const queue = holder.current;",
        "const queue = holder.current; enum Values { Init = enabled ? (holder.current = { entries: [] }, 1) : 0 }",
      ),
      "queue.entries",
    ],
  ])("keeps the dependency for %s", (_reason, source, dependency) => {
    expect(lint(source).some((message) => message.includes(dependency))).toBe(true);
  });

  it.each(["vite.config.ts", "vitest.config.ts", "jest.config.cjs"])(
    "keeps the warning with provider configuration in %s",
    (filename) => {
      fs.writeFileSync(path.join(project, filename), "export default {};\n");
      expect(lint(fixture).some((message) => message.includes("queue.entries"))).toBe(true);
    },
  );

  it("keeps the warning when a test script selects a nonstandard config", () => {
    fs.writeFileSync(
      path.join(project, "package.json"),
      JSON.stringify({
        name: "guarded-callback-fixture",
        scripts: { test: "vitest run --config tooling/alternate.ts" },
      }),
    );
    expect(lint(fixture).some((message) => message.includes("queue.entries"))).toBe(true);
  });

  it("keeps the warning when the host supplies no physical source location", () => {
    const result = runRule(exhaustiveDeps, fixture, { filename: undefined });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.some(({ message }) => message.includes("queue.entries"))).toBe(true);
  });
});
