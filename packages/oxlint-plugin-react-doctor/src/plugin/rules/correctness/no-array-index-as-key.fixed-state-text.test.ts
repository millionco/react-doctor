import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

const fixture = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
function Labels() {
  const [labels] = useState(() => ["First", "Second"]);
  return <div>{labels.map((label, index) => (
    <span className="label" style={{ left: (index + 1) * 24 + "px" }} key={index}>{label}</span>
  ))}</div>;
}
const root = createRoot(document.getElementById("root"));
root.render(<Labels />);
`;

const analyze = (source: string, mode: "curated" | "upstream") =>
  runRule(noArrayIndexAsKey, source, {
    includeLocations: true,
    settings: { "react-doctor": { portedRuleMode: mode } },
  }).diagnostics;

describe.each(["curated", "upstream"] as const)(
  "positioned text from fixed state in %s mode",
  (mode) => {
    it("accepts positions in a closed lazy string snapshot", () => {
      expect(analyze(fixture, mode)).toEqual([]);
    });

    it("accepts positions in a directly initialized string snapshot", () => {
      expect(
        analyze(fixture.replace('() => ["First", "Second"]', '["First", "Second"]'), mode),
      ).toEqual([]);
    });

    it("accepts whitespace around the label expression", () => {
      expect(
        analyze(fixture.replace(">{label}</span>", ">\n      {label}\n    </span>"), mode),
      ).toEqual([]);
    });

    it.each([
      [
        "a different state slot reached through an early return",
        fixture.replace(
          "  const [labels]",
          '  if (alternate) {\n    const [, replace] = useState(["X", "Y"]);\n    return <button onClick={() => replace(["Y", "X"])}>Change</button>;\n  }\n  const [labels]',
        ),
      ],
      [
        "a state call evaluated in parameter defaults",
        fixture.replace("function Labels()", 'function Labels(input = useState(["X", "Y"]))'),
      ],
      [
        "a preceding initializer in the same declaration",
        fixture.replace("const [labels]", "const earlier = nextState(), [labels]"),
      ],
      ["a setter that can replace the data", fixture.replace("[labels]", "[labels, setLabels]")],
      ["data published through a call", fixture.replace("  return", "  share(labels);\n  return")],
      ["data reordered in place", fixture.replace("  return", "  labels.reverse();\n  return")],
      ["a dynamic initializer", fixture.replace('["First", "Second"]', "readLabels()")],
      ["a custom state hook", fixture.replace('from "react"', 'from "./state"')],
      [
        "a type-only hook import",
        fixture.replace("import { useState }", "import type { useState }"),
      ],
      ["a ref on the mapped tag", fixture.replace("className=", "ref={savedRef} className=")],
      ["layout derived from non-index data", fixture.replace("(index + 1) * 24", "offset + index")],
      ["a directly called component", fixture + "\nconst result = Labels();"],
      ["a replaced array map", fixture + "\nArray.prototype.map = customMap;"],
      [
        "a map replaced through an alternate realm alias",
        fixture +
          "\nconst view = document.defaultView; view.Object.getPrototypeOf([]).map = customMap;",
      ],
      ["an alternate JSX factory", "/** @jsx customFactory */\n" + fixture],
    ])("keeps the warning for %s", (_label, source) => {
      const line = source.split("\n").findIndex((text) => text.includes("key={index}")) + 1;
      expect(analyze(source, mode).map((diagnostic) => diagnostic.line)).toContain(line);
    });
  },
);
