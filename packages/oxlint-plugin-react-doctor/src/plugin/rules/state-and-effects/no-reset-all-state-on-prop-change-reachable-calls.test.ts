import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noResetAllStateOnPropChange } from "./no-reset-all-state-on-prop-change.js";

const example = (effect: string, stateCount = 1): string => `
  import { useEffect, useState } from "react";
  const assign = (setter, value) => setter(value);
  export function Editor({ id, enabled, read }) {
    const [draft, setDraft] = useState(false);
    ${stateCount === 2 ? "const [other, setOther] = useState(false);" : ""}
    useEffect(() => { ${effect} }, [id, enabled]);
    return <div>{${stateCount === 2 ? "draft || other" : "draft"} ? id : null}</div>;
  }
`;

const diagnostics = (source: string) => {
  const result = runRule(noResetAllStateOnPropChange, source);
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

describe("no-reset-all-state-on-prop-change reachable calls", () => {
  it.each([
    "if (false) setDraft(false);",
    "true || setDraft(false);",
    "return; setDraft(false);",
    "try { return; setDraft(false); } finally { read(id); }",
    "try { read(id); } catch { throw Error(); setDraft(false); }",
    "switch (enabled) { case true: break; setDraft(false); default: break; }",
    'switch ("layout") { case "layout": break; case "data": setDraft(false); break; }',
    'switch ("layout") { default: setDraft(false); break; case "layout": break; }',
    "switch (3) { case 1: setDraft(false); break; case 2: break; }",
    "switch (false) { case false: break; case false: setDraft(false); break; }",
    'switch (0) { case "0": setDraft(false); break; default: break; }',
  ])("ignores a dead reset in %s", (effect) => {
    expect(diagnostics(example(effect))).toHaveLength(0);
  });

  it("does not count a dead setter as resetting the second state", () => {
    expect(diagnostics(example("setDraft(false); if (false) setOther(false);", 2))).toHaveLength(0);
  });

  it.each([
    "setDraft(false); if (false) setDraft(true);",
    "try { return; } finally { setDraft(false); }",
    "try { read(id); } catch { setDraft(false); }",
    "do { switch (enabled) { case true: break; default: return; } setDraft(false); } while (false);",
    "do { setDraft(false); } while (false);",
    'switch ("layout") { case "layout": read(id); case "data": setDraft(false); break; }',
    'switch ("other") { default: read(id); case "data": setDraft(false); break; }',
    "switch (0) { case (setDraft(false), 1): break; case 0: break; }",
    "switch (0) { case 0: if (enabled) break; case 1: setDraft(false); break; }",
    "switch (0) { case 0: try { break; } finally { setDraft(false); } case 1: break; }",
    "switch (0) { case 0: for (;;) { break; } case 1: setDraft(false); break; }",
    "if (enabled) assign(setDraft, false);",
    "/x/ && setDraft(false);",
    "0n || setDraft(false);",
    "setDraft(false); void (async () => { await read(id); if (false) setDraft(true); })();",
  ])("retains a reachable reset in %s", (effect) => {
    expect(diagnostics(example(effect))).toHaveLength(1);
  });

  it("reports a live full reset even with a dead non-reset write", () => {
    expect(
      diagnostics(
        example(
          'switch ("layout") { case "data": setDraft(true); break; case "layout": setDraft(false); break; }',
        ),
      ),
    ).toHaveLength(1);
  });

  it("does not count state written only in an unselected case", () => {
    expect(
      diagnostics(
        example(
          'switch ("layout") { case "data": setOther(false); break; case "layout": setDraft(false); break; }',
          2,
        ),
      ),
    ).toHaveLength(0);
  });

  it("keeps the async reload when it runs before a return completes", () => {
    expect(
      diagnostics(
        example(
          "setDraft(false); void (async () => { await read(id); try { return; } finally { setDraft(true); } })();",
        ),
      ),
    ).toHaveLength(0);
  });
});
