import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { hasStockBatchedReactDomClient } from "../../utils/has-alternate-installed-react-provider.js";
import { hasConfiguredReactImportOverride } from "../../utils/has-configured-react-import-override.js";
import { readNearestPackageManifest } from "../../utils/read-nearest-package-manifest.js";
import { noDerivedStateEffect } from "./no-derived-state-effect.js";
import { noDerivedState } from "./no-derived-state.js";

vi.mock("../../utils/has-alternate-installed-react-provider.js", () => ({
  hasAlternateInstalledReactProvider: () => false,
  hasStockBatchedReactDomClient: vi.fn(),
}));

vi.mock("../../utils/has-configured-react-import-override.js", () => ({
  hasConfiguredReactImportOverride: vi.fn(),
}));

vi.mock("../../utils/read-nearest-package-manifest.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/read-nearest-package-manifest.js")>()),
  readNearestPackageManifest: vi.fn(),
}));

const accumulator = `import { useEffect, useState } from "react";

export const useTotal = (input: unknown) => {
  const step = typeof input === "number" ? 2 : 1;
  const [total, setTotal] = useState(0);
  const add = (increment: number) => {
    const next = total + increment;
    setTotal(next);
  };
  useEffect(() => { add(step); }, [input]);
  return total;
};`;

const clamp = (limit: string) =>
  accumulator
    .replace("  const [total, setTotal]", `  const limit = ${limit};\n  const [total, setTotal]`)
    .replace(
      "    setTotal(next);",
      "    if (next > limit) { setTotal(limit); return false; }\n    setTotal(next);",
    );

const check = (
  source: string,
  expected: readonly [number, number],
  provider = true,
  configuredAlias = false,
  hasManifest = true,
) => {
  vi.mocked(hasStockBatchedReactDomClient).mockReturnValue(provider);
  vi.mocked(hasConfiguredReactImportOverride).mockReturnValue(configuredAlias);
  vi.mocked(readNearestPackageManifest).mockReturnValue(
    hasManifest ? { name: "authored-counter" } : null,
  );
  const reports = [noDerivedState, noDerivedStateEffect].map((rule) =>
    runRule(rule, source, { filename: "/synthetic/accumulator.ts", includeLocations: true }),
  );
  expect(reports.map(({ parseErrors }) => parseErrors)).toEqual([[], []]);
  expect(reports.map(({ diagnostics }) => diagnostics.length)).toEqual(expected);
};

describe("effect state with committed numeric history", () => {
  it("keeps the accumulated value quiet", () => {
    check(accumulator, [0, 0]);
  });

  it("preserves the independent clamp diagnostic", () => {
    check(clamp('typeof input === "number" ? 20 : 40'), [1, 1]);
  });

  it.each([
    ["mount-only effect", accumulator.replace("[input]", "[]")],
    ["fixed dependency", accumulator.replace("[input]", "[true]")],
    ["unused state", accumulator.replace("return total", "return step")],
    ["two zero steps", accumulator.replace("2 : 1", "0 : 0")],
    [
      "an unknown operand",
      accumulator.replace('typeof input === "number" ? 2 : 1', "input as number"),
    ],
    ["ambient rounding", accumulator.replace("total + increment", "Math.ceil(total + increment)")],
    ["a runtime import", 'import "./setup";\n' + accumulator],
  ])("preserves the warning for %s", (_name, source) => {
    check(source, [1, 1]);
  });

  it("preserves both writes when the clamp erases the earlier state", () => {
    check(clamp('typeof input === "number" ? 0 : 0'), [2, 1]);
  });

  it("requires an owning package and the configured stock provider", () => {
    check(accumulator, [1, 1], false);
    check(accumulator, [1, 1], true, true);
    check(accumulator, [1, 1], true, false, false);
  });
});
