import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noSetStateAfterAwaitInEffect } from "./no-set-state-after-await-in-effect.js";

const allocation = 'const node = document.createElement("div");';
const attribute = 'node.setAttribute("data-preview", "ready");';
const style = 'node.style.opacity = "0.5";';

interface DetachedDivFixture {
  operations: string;
  moduleSetup?: string;
  beforeGuard?: string;
  afterWorkerCall?: string;
  afterSetter?: string;
  guard?: string;
}

const buildWorker = ({
  operations,
  moduleSetup = "",
  beforeGuard = "",
  afterWorkerCall = "",
  afterSetter = "",
  guard = "!cancelled",
}: DetachedDivFixture): string => `
  import { useEffect, useState } from "react";
  ${moduleSetup}
  function Panel(options) {
    const [value, setValue] = useState(0);
    useEffect(() => {
      let cancelled = false;
      async function update() {
        await 0;
        ${beforeGuard}
        while (${guard}) {
          ${operations}
          setValue(1);
          ${afterSetter}
          break;
        }
      }
      void update();
      ${afterWorkerCall}
      return () => { cancelled = true; };
    }, [options]);
    return value;
  }
`;

describe("local detached divs in guarded async effects", () => {
  it.each([
    ["stock allocation", { operations: allocation }],
    [
      "own data and ARIA writes",
      { operations: allocation + attribute + 'node.setAttribute("aria-hidden", "true");' },
    ],
    [
      "passive CSS writes",
      { operations: allocation + style + 'node.style.pointerEvents = "none";' },
    ],
    [
      "private const aliases",
      { operations: allocation + 'const alias = node; alias.style.opacity = "1";' + attribute },
    ],
  ])("keeps the guard through %s", (_name, fixture) => {
    const result = runRule(noSetStateAfterAwaitInEffect, buildWorker(fixture));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    ["an absent guard", { operations: allocation + style, guard: "true" }],
    [
      "a replaced allocation method",
      { operations: allocation + style, moduleSetup: "document.createElement = makeNode;" },
    ],
    [
      "a local document",
      { operations: allocation + attribute, beforeGuard: "const document = options.document;" },
    ],
    [
      "a preceding user call",
      { operations: allocation + style, beforeGuard: "options.prepare();" },
    ],
    [
      "an additional worker reference",
      { operations: allocation + style, afterWorkerCall: "const alias = update;" },
    ],
    ["a recursive worker", { operations: allocation + style, afterSetter: "void update();" }],
    ["an escaped node", { operations: allocation + "consume(node);" + style }],
    ["a connected node", { operations: allocation + "document.body.append(node);" + style }],
    [
      "an opaque attribute value",
      { operations: allocation + 'node.setAttribute("data-preview", options.value);' },
    ],
    ["a computed style property", { operations: allocation + 'node.style[options.key] = "1";' }],
    ["an opaque call after a passive write", { operations: allocation + style + "refresh();" }],
    [
      "a nonconst alias",
      { operations: allocation + 'let alias = node; alias.style.opacity = "1";' },
    ],
  ])("preserves the warning with %s", (_name, fixture: DetachedDivFixture) => {
    const result = runRule(noSetStateAfterAwaitInEffect, buildWorker(fixture));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
