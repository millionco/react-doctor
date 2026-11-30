import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const fixture = `
import { useEffect } from "react";

export function useTimeoutBatch(paused: boolean) {
  let lastDelay = 0;
  useEffect(() => {
    if (paused) return;
    const handles = [0, 40, 65].map((delay) => {
      if (delay === 0) return;
      return setTimeout(() => { lastDelay = delay; }, delay);
    });
    return () => {
      handles.forEach((handle) => handle && clearTimeout(handle));
    };
  }, [paused]);
  return lastDelay;
}
`;

describe("effect-needs-cleanup private mapped timeouts", () => {
  let project: string;
  let filename: string;

  beforeEach(() => {
    project = fs.mkdtempSync(path.join(os.tmpdir(), "rd-private-mapped-timeout-"));
    fs.mkdirSync(path.join(project, ".git"));
    fs.mkdirSync(path.join(project, "src"));
    fs.writeFileSync(
      path.join(project, "package.json"),
      '{"name":"fixture","dependencies":{"react":"19.2.7"}}',
    );
    filename = path.join(project, "src", "use-timeout-batch.ts");
    resetFilesystemCaches();
  });

  afterEach(() => {
    fs.rmSync(project, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (
    source: string,
    mode: "curated" | "upstream" = "curated",
    sourcePath = filename,
  ) => {
    const result = runRule(effectNeedsCleanup, source, {
      filename: sourcePath,
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it.each(["curated", "upstream"] as const)(
    "recognizes every private handle in %s mode",
    (mode) => {
      expect(lint(fixture, mode)).toHaveLength(0);
    },
  );

  it("keeps the warning without an absolute provider path", () => {
    expect(lint(fixture, "curated", "src/use-timeout-batch.ts")).toHaveLength(1);
  });

  it("keeps the warning when the project replaces React", () => {
    fs.writeFileSync(
      path.join(project, "src", "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
    );
    expect(lint(fixture)).toHaveLength(1);
  });

  it.each([
    [
      "a later mapper iteration can throw",
      fixture.replace(
        "if (delay === 0) return;",
        'if (delay === 65) throw new Error("later row");',
      ),
    ],
    [
      "work can throw before returning cleanup",
      fixture.replace("return () => {", "prepare();\n    return () => {") +
        "\ndeclare function prepare(): void;\n",
    ],
    [
      "the deferred callback invokes another function",
      fixture.replace("lastDelay = delay;", "publish(delay);") +
        "\ndeclare function publish(value: number): void;\n",
    ],
    [
      "a literal array exposes its prototype",
      fixture + "\nconst intrinsic = [].constructor.prototype;\nintrinsic.forEach = () => {};",
    ],
    [
      "destructuring exposes the array constructor",
      fixture + "\nconst { constructor: intrinsic } = [];\nintrinsic.prototype.forEach = () => {};",
    ],
    [
      "cleanup skips some handles",
      fixture.replace(
        "handles.forEach((handle) => handle && clearTimeout(handle));",
        "if (handles[1]) clearTimeout(handles[1]);",
      ),
    ],
    [
      "the handle collection has another reader",
      fixture.replace("return () => {", "expose(handles);\n    return () => {") +
        "\ndeclare function expose(value: unknown): void;\n",
    ],
    [
      "the native timer provider changes",
      fixture + "\nglobalThis.setTimeout = ((fn) => { fn(); return 0; }) as typeof setTimeout;",
    ],
    [
      "the mapper returns promises instead of handles",
      fixture.replace(".map((delay)", ".map(async (delay)"),
    ],
  ])("keeps the warning when %s", (_reason, example) => {
    expect(lint(example)).toHaveLength(1);
  });
});
