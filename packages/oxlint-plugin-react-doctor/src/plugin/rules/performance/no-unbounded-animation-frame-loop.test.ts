import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noUnboundedAnimationFrameLoop } from "./no-unbounded-animation-frame-loop.js";

const run = (code: string) =>
  runRule(noUnboundedAnimationFrameLoop, code, { filename: "motion.ts" });

describe("no-unbounded-animation-frame-loop", () => {
  it("flags a declaration that unconditionally reschedules itself", () => {
    const result = run(
      `function draw(time) { render(time); requestAnimationFrame(draw); } requestAnimationFrame(draw);`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a const-bound arrow through window.requestAnimationFrame", () => {
    const result = run(
      `const tick = () => { update(); window.requestAnimationFrame(tick); }; tick();`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "let painted = false; function tick() { const tick = () => { painted = true; }; requestAnimationFrame(tick); }",
    "let painted = false; function tick() { function tick() { painted = true; } requestAnimationFrame(tick); }",
    "let painted = false; const tick = () => { const tick = function (time) { painted = true; }; window.requestAnimationFrame(tick); };",
  ])("accepts a distinct local callback with the same name: %s", (code) => {
    const result = run(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    "const again = tick; function tick() { const tick = again; requestAnimationFrame(tick); }",
    "const again = tick; function tick() { const tick = () => again(); requestAnimationFrame(tick); }",
    "const again = tick; function tick() { const tick = (time, retry = again()) => {}; requestAnimationFrame(tick); }",
    'function tick() { const tick = () => opaque("frame"); requestAnimationFrame(tick); }',
    "declare let painted: boolean; function tick() { const tick = () => { painted = true; }; requestAnimationFrame(tick); }",
    "function tick(tick) { requestAnimationFrame(tick); }",
    'function tick(next) { let tick = () => render("once"); tick = next; requestAnimationFrame(tick); }',
    "const again = tick; function tick() { var tick = again; function tick() { return null; } requestAnimationFrame(tick); }",
    'const again = tick; function tick() { function tick() { return null; } eval("tick = again"); requestAnimationFrame(tick); }',
  ])("retains the warning if the same-named binding may still recurse: %s", (code) => {
    const result = run(code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "[tick] = [again];",
    "({ frame: tick } = { frame: again });",
    "({ tick } = { tick: again });",
    "({ frame: tick = again } = {});",
    "for ([tick] of [[again]]) {}",
    "for ({ frame: tick } of [{ frame: again }]) {}",
    "for ({ missing: tick = again } in { frame: true }) {}",
  ])("retains a recursive callback reassigned through a binding target: %s", (write) => {
    const result = run(`const again = tick;
      function tick() { function tick() {} ${write} requestAnimationFrame(tick); }`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "const [other] = [tick];",
    "const { frame: other = tick } = {};",
    "let other; ({ [tick]: other } = {});",
  ])("keeps the terminal callback exemption for a value read: %s", (read) => {
    const result = run(
      `function tick() { function tick() {} ${read} requestAnimationFrame(tick); }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("retains recursion when the same-named declaration is in a different block", () => {
    const result = run(
      'const tick = () => { "use strict"; { function tick() {} } requestAnimationFrame(tick); };',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts a terminal callback scheduled inside its declaration block", () => {
    const result = run(
      'const tick = () => { "use strict"; { function tick() {} requestAnimationFrame(tick); } };',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(["export let painted = false;", "let painted = false; export { painted as done };"])(
    "retains a possibly lowered write to exported storage: %s",
    (declaration) => {
      const result = run(`${declaration}
      function tick() { const tick = () => { painted = true; }; requestAnimationFrame(tick); }`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    },
  );

  it("retains a possibly lowered TypeScript namespace write", () => {
    const result = run(`
      namespace Paint {
        export let painted = false;
        export function tick() {
          const tick = () => { painted = true; };
          requestAnimationFrame(tick);
        }
      }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps the terminal exemption for a private module let write", () => {
    const result = run(`
      export {};
      let painted = false;
      function tick() { const tick = () => { painted = true; }; requestAnimationFrame(tick); }
    `);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("accepts a loop with an explicit stop gate", () => {
    const result = run(
      `function draw(time) { if (!running) return; render(time); requestAnimationFrame(draw); }`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("accepts a loop guarded by logical short-circuiting", () => {
    const result = run(
      `function draw(time) { render(time); running && requestAnimationFrame(draw); }`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("accepts a loop that retains every active request ID", () => {
    const result = run(
      `let frameId; const draw = () => { render(); frameId = requestAnimationFrame(draw); }; const stop = () => cancelAnimationFrame(frameId);`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("ignores one-shot frame callbacks", () => {
    const result = run(`requestAnimationFrame(() => render());`);
    expect(result.diagnostics).toEqual([]);
  });

  it("ignores a shadowed requestAnimationFrame helper", () => {
    const result = run(
      `const requestAnimationFrame = (callback) => queue.push(callback); function drain() { requestAnimationFrame(drain); }`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("ignores deliberate loops in test files", () => {
    const result = runRule(
      noUnboundedAnimationFrameLoop,
      `const tick = () => { update(); requestAnimationFrame(tick); }; tick();`,
      { filename: "/repo/e2e/freeze-animations.spec.ts" },
    );
    expect(result.diagnostics).toEqual([]);
  });
});
