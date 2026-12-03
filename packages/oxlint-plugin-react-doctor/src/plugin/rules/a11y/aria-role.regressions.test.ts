import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { ariaRole } from "./aria-role.js";

describe("a11y/aria-role regressions", () => {
  const filename = join(process.cwd(), "authored-implicit-role.tsx");
  const lintWithRuntime = (source: string, stock = true) =>
    runRule(ariaRole, source, {
      filename,
      settings: { "react-doctor": { intrinsicRoleStockBuildFiles: stock ? [filename] : [] } },
    });

  it("does not flag a domain role prop on a custom component", () => {
    const result = runRule(
      ariaRole,
      `export const Row = () => <MemberRow email="a@b.c" role="member" />;`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag role={undefined} on a custom component", () => {
    const result = runRule(
      ariaRole,
      `export const Upload = () => (
        <Button component="label" role={undefined} tabIndex={-1}>Upload</Button>
      );`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a sentinel role prop on a custom component in a spec", () => {
    const result = runRule(ariaRole, `render(<CButton className="bazinga" role="bazinga" />);`, {
      filename: "src/components/button/__tests__/CButton.spec.tsx",
    });
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    `export const A = () => <nav {...{ role: "region" }} role={undefined}>Orders</nav>;`,
    `const props = { role: "region" }; export const A = () => <nav {...props} role={undefined} />;`,
    `const role = { role: "region" }; const props = { ...role, id: "nav" };
      export const A = () => <nav {...props} role={undefined} />;`,
  ])("accepts clearing an explicit role on an intrinsic React element in %s", (source) => {
    const result = lintWithRuntime(source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("keeps the warning when the selected React build is unverified", () => {
    const result = lintWithRuntime(`export const A = () => <nav role={undefined} />;`, false);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    [`const undefined = "datepicker"; export const A = () => <nav role={undefined} />;`],
    [`export const A = () => <nav Role={undefined} />;`],
    [`export const A = () => <nav is="site-navigation" role={undefined} />;`],
    [`export const A = ({ options }) => <nav {...options} role={undefined} />;`],
    [`export const A = ({ options }) => <nav role={undefined} {...options} />;`],
    [`export const A = () => <nav {...{ Role: "datepicker" }} role={undefined} />;`],
    [
      `const props = { Role: "datepicker" }; export const A = () => <nav {...props} role={undefined} />;`,
    ],
    [
      `const source = { rOLE: "datepicker" }; const props = { ...source, id: "nav" };
      export const A = () => <nav {...props} role={undefined} />;`,
    ],
    [`export const A = () => <nav role={undefined} {...{ Role: "datepicker" }} />;`],
    [
      `const props = { role: "region" }; const alias = props; alias.Role = "datepicker";
      export const A = () => <nav {...props} role={undefined} />;`,
    ],
    [
      `const props = { get id() { this.Role = "datepicker"; return "nav"; } };
      export const A = () => <nav {...props} role={undefined} />;`,
    ],
    [
      `export const props = { role: "region" };
      export const A = () => <nav {...props} role={undefined} />;`,
    ],
    [
      `/** @jsx Runtime */
      const Runtime = (_tag, _props) => null;
      export const A = () => <nav role={undefined} />;`,
    ],
    [
      `/** @jsxImportSource alternate */
      export const A = () => <nav role={undefined} />;`,
    ],
    [`import "./bootstrap"; export const A = () => <nav role={undefined} />;`],
  ])("keeps checking other role surfaces in %s", (source) => {
    const result = lintWithRuntime(source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("preserves upstream handling of an explicit undefined role", () => {
    const result = runRule(ariaRole, `export const A = () => <nav role={undefined} />;`, {
      settings: { "react-doctor": { portedRuleMode: "upstream" } },
    });
    expect(result.diagnostics).toHaveLength(1);
  });

  it("keeps checking an aliased component role", () => {
    const result = runRule(ariaRole, `export const A = () => <Nav role={undefined} />;`, {
      settings: { "jsx-a11y": { components: { Nav: "nav" } } },
    });
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags an invalid role on a DOM element", () => {
    const result = runRule(ariaRole, `export const A = () => <div role="datepicker" />;`);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags role={null} on a DOM element", () => {
    const result = runRule(ariaRole, `export const A = () => <div role={null} />;`);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a component mapped to a DOM tag via jsx-a11y settings", () => {
    const result = runRule(ariaRole, `export const A = () => <Div role="datepicker" />;`, {
      settings: { "jsx-a11y": { components: { Div: "div" } } },
    });
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags custom components when ignoreNonDOM is explicitly false", () => {
    const result = runRule(ariaRole, `export const A = () => <Foo role="datepicker" />;`, {
      settings: { "react-doctor": { ariaRole: { ignoreNonDOM: false } } },
    });
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a ternary role with one invalid branch", () => {
    const result = runRule(
      ariaRole,
      `export const A = ({ isOn }) => <div role={isOn ? "buton" : "link"} />;`,
    );
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("`buton`");
  });

  it("flags a const-bound invalid role", () => {
    const result = runRule(
      ariaRole,
      `const widgetRole = "datepicker";
export const A = () => <div role={widgetRole} />;`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a static template-literal invalid role", () => {
    const result = runRule(ariaRole, "export const A = () => <div role={`datepicker`} />;");
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a ternary role whose branches are both valid", () => {
    const result = runRule(
      ariaRole,
      `export const A = ({ isOn }) => <div role={isOn ? "checkbox" : "radio"} />;`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a let-bound role (reassignable, stays dynamic)", () => {
    const result = runRule(
      ariaRole,
      `let widgetRole = "datepicker";
widgetRole = resolveRole();
export const A = () => <div role={widgetRole} />;`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a role prop resolved from a parameter", () => {
    const result = runRule(ariaRole, `export const A = ({ role }) => <div role={role} />;`);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a space-separated fallback role list of valid tokens", () => {
    const result = runRule(ariaRole, `export const A = () => <div role="button link" />;`);
    expect(result.diagnostics).toEqual([]);
  });

  it("flags a fallback role list containing one invalid token", () => {
    const result = runRule(ariaRole, `export const A = () => <div role="button wat" />;`);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("`wat`");
  });

  it("flags a whitespace-only role", () => {
    const result = runRule(ariaRole, `export const A = () => <div role=" " />;`);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an abstract role", () => {
    const result = runRule(ariaRole, `export const A = () => <div role="widget" />;`);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags an invalid branch of a nested ternary role", () => {
    const result = runRule(
      ariaRole,
      `export const A = ({ a, b }) => <div role={a ? "button" : b ? "wat" : "menu"} />;`,
    );
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("`wat`");
  });

  it("does not flag a ternary role with one dynamic branch (assumed valid)", () => {
    const result = runRule(
      ariaRole,
      `export const A = ({ a, dynamicRole }) => <div role={a ? "wat" : dynamicRole} />;`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a role bound via a destructuring default (source may override)", () => {
    const result = runRule(
      ariaRole,
      `const { role = "datepicker" } = config;
export const A = () => <div role={role} />;`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it("does not flag a const alias chain past the resolution cap", () => {
    const result = runRule(
      ariaRole,
      `const a = "datepicker"; const b = a; const c = b; const d = c; const e = d;
export const A = () => <div role={e} />;`,
    );
    expect(result.diagnostics).toEqual([]);
  });
});
