import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noPassLiveStateToParent } from "./no-pass-live-state-to-parent.js";

const scanEffect = (body: string) =>
  runRule(
    noPassLiveStateToParent,
    [
      'import { useCallback, useEffect, useState } from "react";',
      "export function Cart({ onChange, enabled }) {",
      "  const [amount] = useState(0);",
      body,
      "  return null;",
      "}",
    ].join("\n"),
  );

describe("no-pass-live-state-to-parent reachability", () => {
  it.each([
    "const notify = useCallback(() => { if (false) onChange(amount); }, [amount, onChange]); useEffect(() => { notify(); }, [notify]);",
    "useEffect(() => { if (false) onChange(amount); }, [amount, onChange]);",
    "const notify = () => { if (false) onChange(amount); }; useEffect(() => { notify(); }, [amount, onChange]);",
    'useEffect(() => { onChange(false ? amount : "ready"); }, [amount, onChange]);',
    "useEffect(() => { onChange(false && amount); }, [amount, onChange]);",
    'const payload = true ? "ready" : amount; useEffect(() => { onChange(payload); }, [payload, onChange]);',
  ])("ignores unreachable notifications and unselected state arguments in %s", (body) => {
    const result = scanEffect(body);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    "useEffect(() => { if (enabled) onChange(amount); }, [enabled, amount, onChange]);",
    'useEffect(() => { onChange(amount ? "selected" : "ready"); }, [amount, onChange]);',
    'useEffect(() => { onChange(false ? amount : "ready"); onChange(amount); }, [amount, onChange]);',
    "const yes = enabled; useEffect(() => { onChange(yes && amount); }, [yes, amount, onChange]);",
    'useEffect(() => { onChange(enabled ? amount : "ready"); }, [enabled, amount, onChange]);',
  ])("retains reachable notifications that depend on state in %s", (body) => {
    const result = scanEffect(body);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
