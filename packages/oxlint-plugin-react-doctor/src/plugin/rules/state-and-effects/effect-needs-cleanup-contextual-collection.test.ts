import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const source = `
import { useEffect } from "react";
export function Panel() {
  useEffect(() => {
    const firstHandlers = new Set();
    const first = {
      on(_event, handler) { firstHandlers.add(handler); },
      off(_event, handler) { firstHandlers.delete(handler); },
    };
    const secondHandlers = new Set();
    const second = {
      on(_event, handler) { secondHandlers.add(handler); },
      off(_event, handler) { secondHandlers.delete(handler); },
    };
    const channels = [first, second];
    const listener = () => {};
    channels.forEach((channel) => { channel.on("reading", listener, channel); });
    return () => {
      channels.forEach((channel) => { channel.off("reading", listener, channel); });
    };
  }, []);
  return null;
}
`;

const lint = (example: string, manifest = '{"dependencies":{"react":"19.2.7"}}') => {
  const directory = mkdtempSync(join(tmpdir(), "rd-private-subscriptions-"));
  try {
    writeFileSync(join(directory, "package.json"), manifest);
    const result = runRule(effectNeedsCleanup, example, { filename: join(directory, "Panel.jsx") });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  } finally {
    rmSync(directory, { recursive: true, force: true });
    resetFilesystemCaches();
  }
};

describe("matching context for private subscription collections", () => {
  it("recognizes exhaustive block and concise cleanup", () => {
    expect(lint(source)).toEqual([]);
    expect(
      lint(
        source.replace(
          'return () => {\n      channels.forEach((channel) => { channel.off("reading", listener, channel); });\n    };',
          'return () => channels.forEach((channel) => channel.off("reading", listener, channel));',
        ),
      ),
    ).toEqual([]);
  });

  it.each([
    [
      "a different context",
      source.replace('off("reading", listener, channel)', 'off("reading", listener, {})'),
    ],
    [
      "changed membership",
      source.replace("    return () => {", "    channels.pop();\n    return () => {"),
    ],
    [
      "a replaced receiver method",
      source.replace(
        "    const channels = [first, second];",
        "    const channels = [first, second];\n    first.off = () => {};",
      ),
    ],
    [
      "a disposer active while setup returns",
      source
        .replace("Panel()", "Panel({ guard })")
        .replace("useEffect(() => {", "useEffect(() => {\n    using active = guard;"),
    ],
  ])("retains the warning for %s", (_reason, example) => {
    expect(lint(example)).toHaveLength(1);
  });

  it("retains the warning for a configured React provider", () => {
    expect(lint(source, '{"alias":{"react":"./alternate.js"}}')).toHaveLength(1);
  });
});
