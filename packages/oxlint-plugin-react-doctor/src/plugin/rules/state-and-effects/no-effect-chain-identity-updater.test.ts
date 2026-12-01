import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { hasAlternateInstalledReactProvider } from "../../utils/has-alternate-installed-react-provider.js";
import { hasConfiguredReactImportOverride } from "../../utils/has-configured-react-import-override.js";
import { noEffectChain } from "./no-effect-chain.js";

vi.mock("../../utils/has-alternate-installed-react-provider.js", () => ({
  hasAlternateInstalledReactProvider: vi.fn(),
}));
vi.mock("../../utils/has-configured-react-import-override.js", () => ({
  hasConfiguredReactImportOverride: vi.fn(),
}));

const effectFixture = (
  updater: string,
  declarations = "",
  imports = 'import { useEffect, useState } from "react";',
  binding = "const [source, setSource] = useState(0);",
) => `${imports}
${declarations}
export function Panel({ trigger }) {
  ${binding}
  const [view, setView] = useState("");
  useEffect(() => {
    ${updater}
  }, [trigger]);
  useEffect(() => {
    setView("Value: " + source);
  }, [source]);
  return <output>{view}</output>;
}`;

describe("no-effect-chain identity updaters", () => {
  it.each([
    { alternate: true, override: false },
    { alternate: false, override: true },
  ])("retains the edge when React's provider is uncertain", ({ alternate, override }) => {
    vi.mocked(hasAlternateInstalledReactProvider).mockReturnValue(alternate);
    vi.mocked(hasConfiguredReactImportOverride).mockReturnValue(override);
    const result = runRule(noEffectChain, effectFixture("setSource(value => value);"));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    effectFixture("setSource(previous => previous);"),
    effectFixture(
      "setSource(keep);",
      "const identity = (value: number) => { return value; }; const keep = identity;",
    ),
    effectFixture(
      "update(value => value);",
      "",
      'import { useEffect, useState as useReactState } from "react";',
      "const [source, setSource] = useReactState(0); const update = setSource; const useState = useReactState;",
    ),
  ])("does not count a pure identity update", (source) => {
    vi.mocked(hasAlternateInstalledReactProvider).mockReturnValue(false);
    vi.mocked(hasConfiguredReactImportOverride).mockReturnValue(false);
    const result = runRule(noEffectChain, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    effectFixture("setSource(previous => previous + 1);"),
    effectFixture("setSource(previous => { observe(previous); return previous; });"),
    effectFixture(
      "setSource(keep);",
      "let keep = (value: number) => value; keep = (value: number) => value + 1;",
    ),
    effectFixture("setSource(previous => previous); setSource(10);"),
    effectFixture("setSource(({ value }) => value);"),
    effectFixture("setSource((previous = initialize()) => previous);"),
    effectFixture("setSource(keep);", "const keep = async (value: number) => value;"),
    effectFixture(
      "setSource(previous => previous);",
      "",
      'import { useEffect, useState } from "react";',
      "let [source, setSource] = useState(0);",
    ),
    effectFixture(
      "setSource(previous => previous);",
      "",
      'import { useEffect, useState } from "preact/hooks";',
    ),
    effectFixture(
      "setSource(previous => previous);",
      "const useState = React.useState;",
      'import React, { useEffect } from "react";',
    ),
  ])("preserves writers outside the identity proof", (source) => {
    const result = runRule(noEffectChain, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
