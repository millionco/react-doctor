import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noResetAllStateOnPropChange } from "./no-reset-all-state-on-prop-change.js";

const source = `
import { useEffect, useRef, useState } from "react";

export function ReportButton({ reportId, phase, onRun }) {
  const [waiting, setWaiting] = useState(false);
  const currentRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    setWaiting(false);
  }, [reportId, onRun, phase]);

  useEffect(() => () => currentRequest.current?.abort(), [reportId, onRun]);

  function runReport() {
    if (phase === "busy") return;
    const request = new AbortController();
    currentRequest.current = request;
    setWaiting(true);
    try {
      const finished = onRun(request.signal);
      finished.then(() => {
        if (currentRequest.current === request) currentRequest.current = null;
      });
    } catch {
      if (currentRequest.current === request) currentRequest.current = null;
    }
  }

  return <button disabled={waiting} onClick={runReport}>Run report</button>;
}`;

const check = (code: string) => {
  const result = runRule(noResetAllStateOnPropChange, code);
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

describe("no-reset-all-state-on-prop-change — independently keyed request cleanup", () => {
  it("preserves a pending request across the parent status reset", () => {
    expect(check(source)).toEqual([]);
  });

  it("supports a direct call and a separate request identity", () => {
    const direct = source.replace(
      /    try \{[^]*?\n    \}\n  \}/u,
      "    onRun(request.signal);\n  }",
    );
    expect(check(direct)).toEqual([]);
  });

  it("recognizes a request button nested in conditionally rendered JSX", () => {
    const conditional = source.replace(
      /return (<button .+<\/button>);/u,
      'return <section>{phase !== "failed" && $1}</section>;',
    );
    expect(check(conditional)).toEqual([]);
  });

  it.each([
    [
      "a controller aborted before the request can stay pending",
      source.replace(
        "const finished = onRun(request.signal);",
        "const finished = onRun(request.signal); request.abort();",
      ),
    ],
    [
      "a controller cleared immediately even with an identity check",
      source.replace(
        "const finished = onRun(request.signal);",
        "const finished = onRun(request.signal); if (currentRequest.current === request) currentRequest.current = null;",
      ),
    ],
    [
      "a clear on a callback unrelated to the request result",
      source.replace("finished.then(() =>", "queueMicrotask(() =>"),
    ],
    [
      "a result distinguished by an unrelated condition",
      source.replace(
        "const finished = onRun(request.signal);",
        'const finished = onRun(request.signal); if (phase === "failed") { if (currentRequest.current === request) currentRequest.current = null; return; }',
      ),
    ],
    [
      "a cleanup that aborts without checking an empty ref",
      source.replace("currentRequest.current?.abort()", "currentRequest.current.abort()"),
    ],
    [
      "an omitted dependency that aliases a cleanup dependency",
      source
        .replace("  useEffect(() => {", "  const renderId = reportId;\n  useEffect(() => {")
        .replace("[reportId, onRun, phase]);", "[reportId, onRun, renderId]);"),
    ],
    ["an unknown event", source.replace("onClick", "onInvented")],
    [
      "an unrendered handler",
      source
        .replace("return <button", "const discarded = <button")
        .replace("</button>;", "</button>; return null;"),
    ],
    [
      "a statically unreachable handler",
      source.replace("return <button", "return false && <button"),
    ],
    [
      "a handler that may be overridden by a spread",
      source.replace("onClick={runReport}>", "onClick={runReport} {...options}>"),
    ],
    [
      "state already set to its reset value",
      source.replace("setWaiting(true)", "setWaiting(false)"),
    ],
  ])("retains the state-reset warning with %s", (_description, code) => {
    expect(check(code)).toHaveLength(1);
  });

  it.each([
    ["identical dependencies", source.replace("[reportId, onRun]);", "[reportId, onRun, phase]);")],
    [
      "an additional cleanup dependency",
      source.replace("[reportId, onRun]);", "[reportId, window]);"),
    ],
    [
      "no cleanup",
      source.replace(
        "useEffect(() => () => currentRequest.current?.abort(), [reportId, onRun]);",
        "",
      ),
    ],
    ["no signal handoff", source.replace("onRun(request.signal)", "onRun()")],
    [
      "a conditional ref installation",
      source.replace(
        "currentRequest.current = request;",
        'if (phase === "ready") currentRequest.current = request;',
      ),
    ],
    [
      "a different ref",
      source
        .replace(
          "const [waiting, setWaiting]",
          "const other = useRef(null);\n  const [waiting, setWaiting]",
        )
        .replace("() => currentRequest.current?.abort()", "() => other.current?.abort()"),
    ],
    [
      "an unproven callback",
      source.replace(
        "const finished = onRun",
        "const onRun = () => Promise.resolve();\n      const finished = onRun",
      ),
    ],
    [
      "a competing abort",
      source.replace(
        "  return <button",
        "  useEffect(() => () => currentRequest.current?.abort(), [phase]);\n  return <button",
      ),
    ],
    [
      "a shadowed controller",
      source.replace(
        "import { useEffect",
        'import { AbortController } from "custom-runtime";\nimport { useEffect',
      ),
    ],
    [
      "an additional separately reset setter",
      source
        .replace(
          "  const currentRequest",
          "  const [message, setMessage] = useState(false);\n  const currentRequest",
        )
        .replace("    setWaiting(false);", "    setWaiting(false);\n    setMessage(false);"),
    ],
    [
      "a custom component callback",
      source.replace("<button ", "<RunButton ").replace("</button>", "</RunButton>"),
    ],
  ])("retains the state-reset warning with %s", (_description, code) => {
    expect(check(code)).toHaveLength(1);
  });
});
