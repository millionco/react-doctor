import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const direct = `\nimport { useMemo } from "react";
export function useSelectedTokens(value: unknown) {
  const raw = typeof value === "string" ? value : "";
  const tokens = raw.split(",").map((token) => token.trim()).filter(Boolean);
  return useMemo(() => new Set(tokens), [raw]);
}
`;
const localParser = `\nimport { useMemo } from "react";
const parseTokens = (raw: string) => (raw || "").split(",").map((token) => token.trim()).filter(Boolean);
export function useSelectedTokens(value: unknown) {
  const raw = typeof value === "string" ? value : "";
  const tokens = parseTokens(raw);
  return useMemo(() => new Set(tokens), [raw]);
}
`;

describe("exhaustive-deps for memoized string tokens", () => {
  let directory: string;
  let filename: string;
  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-tokenized-string-dependency-"));
    fs.mkdirSync(path.join(directory, ".git"));
    fs.mkdirSync(path.join(directory, "src"));
    fs.writeFileSync(path.join(directory, "package.json"), '{"dependencies":{"react":"19.2.7"}}');
    filename = path.join(directory, "src", "use-selected-tokens.ts");
    resetFilesystemCaches();
  });
  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (source: string, mode: "curated" | "upstream" = "curated") => {
    const result = runRule(exhaustiveDeps, source, {
      filename,
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it.each(["curated", "upstream"] as const)("uses the covered string dependency in %s", (mode) => {
    expect(lint(direct, mode)).toHaveLength(0);
    expect(lint(localParser, mode)).toHaveLength(0);
  });

  it("preserves the warning when an ignored config replaces React", () => {
    fs.writeFileSync(
      path.join(directory, "src", "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { react: ["./replacement"] } } }),
    );
    expect(lint(direct)).toHaveLength(1);
  });

  it.each([
    [
      "opaque string-like input",
      direct.replace(
        'typeof value === "string" ? value : ""',
        "value as { split(separator: string): string[] }",
      ),
    ],
    [
      "additional reactive input",
      direct
        .replace("value: unknown", "value: unknown, suffix: string")
        .replace("token.trim()", "token.trim() + suffix"),
    ],
    ["omitted string dependency", direct.replace("[raw]", "[]")],
    [
      "a spread parameter can move the dependency slot",
      direct
        .replace("value: unknown", "value: unknown, prefix: string[]")
        .replace("[raw]", "[...prefix, raw]"),
    ],
    [
      "modified native array method",
      direct + "\nconst { constructor: owner } = [];\nowner.prototype.map = () => [];\n",
    ],
    [
      "mutable token array",
      direct.replace("  return useMemo", '  tokens.push("manual");\n  return useMemo'),
    ],
    [
      "reassigned parser",
      localParser
        .replace("const parseTokens", "let parseTokens")
        .replace(
          "  const tokens = parseTokens(raw);",
          '  parseTokens = () => ["changed"];\n  const tokens = parseTokens(raw);',
        ),
    ],
    [
      "another call passes an opaque parser input",
      localParser +
        "\nexport function useOtherTokens(input: string) { return parseTokens(input); }\n",
    ],
    ["parser escapes", localParser + "\nexport { parseTokens };\n"],
    [
      "computed prototype access",
      direct + '\nconst key = "constructor";\n[][(key) as never].prototype.map = () => [];\n',
    ],
  ])("preserves the original warning for %s", (_name, example) => {
    expect(lint(example)).toHaveLength(1);
  });
});
