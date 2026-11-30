import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `
  import { useCallback, useEffect } from "react";

  export function useChannel(deliver: () => void) {
    const attach = useCallback(() => {
      const listeners = new Set<() => void>();
      const channel = {
        on(handler: () => void) { listeners.add(handler); },
        off(handler: () => void) { listeners.delete(handler); },
      };
      const listener = () => deliver();
      channel.on(listener);
      return () => channel.off(listener);
    }, [deliver]);
    useEffect(() => attach(), [attach]);
  }
`;

describe("effect-needs-cleanup memoized paired listeners", () => {
  let project: string;

  beforeEach(() => {
    project = fs.mkdtempSync(path.join(os.tmpdir(), "rd-paired-listener-"));
    fs.mkdirSync(path.join(project, ".git"));
    fs.mkdirSync(path.join(project, "src"));
    fs.writeFileSync(
      path.join(project, "package.json"),
      '{"name":"fixture","dependencies":{"react":"19.2.7"}}',
    );
    resetFilesystemCaches();
  });

  afterEach(() => {
    fs.rmSync(project, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (source: string, mode: "curated" | "upstream" = "curated") => {
    const result = runRule(effectNeedsCleanup, source, {
      filename: path.join(project, "src", "Tracker.tsx"),
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics.map(({ message }) => message);
  };

  it.each(["curated", "upstream"] as const)("recognizes the private pair in %s mode", (mode) => {
    expect(lint(fixture, mode)).toEqual([]);
    expect(
      lint(
        fixture.replace("() => attach()", "() => { const dispose = attach(); return dispose; }"),
        mode,
      ),
    ).toEqual([]);
  });

  it.each([
    ["a no-op release", fixture.replace("listeners.delete(handler);", "void handler;")],
    [
      "a different handler",
      fixture.replace("listeners.delete(handler)", "listeners.delete(() => {})"),
    ],
    [
      "a different registry",
      fixture
        .replace("const channel =", "const other = new Set(); const channel =")
        .replace("listeners.delete(handler)", "other.delete(handler)"),
    ],
    [
      "an escaped receiver",
      fixture.replace("channel.on(listener);", "send(channel); channel.on(listener);") +
        "declare function send(value: unknown): void;",
    ],
    [
      "a replaced release",
      fixture.replace("channel.on(listener);", "channel.off = () => {}; channel.on(listener);"),
    ],
    ["a discarded disposer", fixture.replace("() => attach()", "() => { attach(); }")],
    [
      "extra work before the effect returns",
      fixture.replace(
        "() => attach()",
        "() => { const dispose = attach(); deliver(); return dispose; }",
      ),
    ],
    ["an additional invocation", fixture.replace("[attach]);", "[attach]); attach();")],
    ["an opaque import", 'import "./polyfills";' + fixture],
    [
      "a finalizer",
      fixture.replace(
        "      channel.on(listener);\n      return () => channel.off(listener);",
        "      try { channel.on(listener); return () => channel.off(listener); } finally { deliver(); }",
      ),
    ],
    [
      "an iterator exit",
      fixture.replace(
        "      channel.on(listener);\n      return () => channel.off(listener);",
        "      for (const item of input()) { channel.on(listener); return () => channel.off(listener); }",
      ) + "declare function input(): Iterable<unknown>;",
    ],
  ])("keeps the warning for %s", (_reason, source) => {
    expect(lint(source)).toHaveLength(1);
  });

  it("keeps the warning for a project with a React path override", () => {
    const config = path.join(project, "src", "tsconfig.json");
    expect(lint(fixture)).toEqual([]);
    fs.writeFileSync(
      config,
      JSON.stringify({ compilerOptions: { paths: { react: ["./react-provider"] } } }),
    );
    expect(lint(fixture)).toHaveLength(1);
    fs.unlinkSync(config);
    expect(lint(fixture)).toEqual([]);
  });
});
