import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noAdjustStateOnPropChange } from "./no-adjust-state-on-prop-change.js";

const prepareSource = ({
  initializer = "{ left: false, right: false }",
  key = 'selected ? "left" : "right"',
  additional = "",
  undefinedValue = "undefined",
} = {}): string => `
  import { useEffect, useState } from "react";

  export const Selection = ({ selected }) => {
    const [state, setState] = useState(${initializer});
    const key = ${key};
    ${additional}
    useEffect(() => {
      if (state[key] === ${undefinedValue}) setState({ ...state, [key]: false });
    }, [selected, state]);
    return <output>{String(state[key] ?? false)}</output>;
  };
`;

const evaluate = (source: string, config?: string): ReturnType<typeof runRule> => {
  const directory = mkdtempSync(join(tmpdir(), "react-doctor-initialized-key-"));
  try {
    const fixture = join(directory, "selection.jsx");
    writeFileSync(fixture, source);
    if (config) writeFileSync(join(directory, "vite.config.ts"), config);
    return runRule(noAdjustStateOnPropChange, source, { filename: fixture });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
};

describe("private initialized record keys", () => {
  it("keeps a qualified finite-key missing-value branch quiet", () => {
    const result = evaluate(prepareSource());
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("also proves a fixed literal key on a private record", () => {
    const result = evaluate(prepareSource({ key: '"left"' }));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("proves the same missing-value check with reversed operands", () => {
    const result = evaluate(
      prepareSource().replace("state[key] === undefined", "undefined === state[key]"),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ["possibly absent own key", { initializer: "{ left: false }" }],
    ["present with an undefined value", { initializer: "{ left: false, right: undefined }" }],
    ["custom prototype", { initializer: "{ __proto__: { right: false }, left: false }" }],
    ["arbitrary key", { key: "selected" }],
    ["effect-visible mutation", { additional: "if (selected) delete state[key];" }],
    ["an outside holder can mutate the record", { additional: "retain(state);" }],
    ["a second setter can replace the record", { additional: "const clear = () => setState({});" }],
    [
      "a lexical undefined binding can match a present value",
      { additional: "const undefined = false;" },
    ],
  ])("retains the warning for %s", (_name, options) => {
    const result = evaluate(prepareSource(options));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("retains the warning when Vite can replace React", () => {
    const result = evaluate(
      prepareSource(),
      'export default { resolve: { alias: { react: "./different-react.js" } } };',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
