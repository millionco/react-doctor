import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

vi.mock("../../utils/has-alternate-installed-react-provider.js", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../utils/has-alternate-installed-react-provider.js")
  >()),
  hasStockReactHookFormProvider: () => true,
}));

const input = (
  body: string,
  setup = 'const form = useForm({ defaultValues: { title: "north" } });',
) => `
  import { useCallback, useEffect } from "react";
  import { useForm } from "react-hook-form";
  export function Fixture({ observe, options, replaced }) {
    ${setup}
    ${body}
  }
`;

describe("stock React Hook Form selectors", () => {
  it.each([
    'useEffect(() => { observe(form.watch("title")); }, [form]);',
    'useEffect(() => { const value = form.watch("title"); observe(value); }, [form]);',
    'useEffect(() => { const value = form.watch("title"); observe(value); return () => observe("cleanup"); }, [form]);',
    'const click = useCallback(() => { const value = form.watch("title"); observe(value); }, [form]); return <button onClick={click} />;',
  ])("does not count a consumed selector as a registration", (body) => {
    const result = runRule(effectNeedsCleanup, input(body));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("keeps the warning when the local React module object replaces useCallback", () => {
    const source = `
      import React from "react";
      React.useCallback = (callback) => {
        React.useEffect(callback, [callback]);
        return callback;
      };
      ${input('const click = React.useCallback(() => { let pending; const consume = value => { pending = value; }; const value = form.watch("title"); consume(value); return pending; }, [form]); return <button onClick={click} />;')}
    `;
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each(["/** @jsxImportSource alternate-jsx */", "/** @jsx customFactory */"])(
    "keeps the runtime-dependent warning with a custom JSX pragma",
    (pragma) => {
      const body =
        'const click = () => { observe(form.watch("title")); }; return <button onClick={click} />;';
      const result = runRule(effectNeedsCleanup, pragma + input(body));
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    },
  );

  it.each([
    'const click = () => { const value = form.watch("title"); observe(value); return 1; }; return <button onClick={click} />;',
    'const click = useCallback(() => { const value = form.watch("title"); observe(value); return 1; }, [form]); return <button onClick={click} />;',
    'useEffect(() => form.watch("title"), [form]);',
    'useEffect(() => { const value = form.watch("title"); return value; }, [form]);',
    'useEffect(() => { const value = form.watch("title"); return observe(value); }, [form]);',
    'useEffect(() => { let pending; const consume = value => { pending = value; }; const value = form.watch("title"); consume(value); return pending; }, [form]);',
    'useEffect(() => { let pending; const consume = value => { pending = value; }; const read = () => { consume(form.watch("title")); }; read(); return pending; }, [form]);',
    'const setup = () => { let pending; const consume = value => { pending = value; }; const value = form.watch("title"); consume(value); return pending; }; useEffect(setup, [setup]);',
    'const setup = useCallback(() => { let pending; const consume = value => { pending = value; }; const value = form.watch("title"); consume(value); return pending; }, [form]); useEffect(setup, [setup]);',
    'const setup = () => { let pending; const consume = value => { pending = value; }; const value = form.watch("title"); consume(value); return pending; }; useEffect(setup, [setup]); return <button onClick={setup} />;',
    'const setup = () => { let pending; const consume = value => { pending = value; }; const value = form.watch("title"); consume(value); return pending; }; return <Foreign onWork={setup} />;',
    'useEffect(() => { observe(form.watch("title")); form.watch(observe); }, [form]);',
    "useEffect(() => { const value = form.watch(options); observe(value); }, [form]);",
  ])("keeps the diagnostic for a callback, unresolved return or unknown overload", (body) => {
    const result = runRule(effectNeedsCleanup, input(body));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "const form = useForm({ formControl: options });",
    "const form = useForm({ ...options });",
    "const form = useForm(); form.watch = replaced;",
    "const form = useForm(); observe(form);",
    "const form = useForm(); Object.prototype.formControl = options;",
  ])("keeps the diagnostic if the selected receiver is uncertain", (setup) => {
    const result = runRule(
      effectNeedsCleanup,
      input('useEffect(() => { form.watch("title"); }, [form]);', setup),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
