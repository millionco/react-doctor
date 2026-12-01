import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noArrayIndexDerefWithoutBoundsOrEmptyGuard } from "./no-array-index-deref-without-bounds-or-empty-guard.js";

const composedSource = `
const HEADER_MARKER = /^[=>]+/;
const PREFIX_TAG = /^#+/;

export const indentation = (input: string) => {
  const leading = input.slice(0, 12);
  if (typeof leading === "string") {
    HEADER_MARKER.test(leading);
    const remaining = leading.replace(PREFIX_TAG, "");
    return /^ */.exec(remaining)![0].length;
  }
  return 0;
};
`;

const opposedCases = [
  {
    name: "an alias exported by a named specifier",
    source: composedSource + "\nexport { HEADER_MARKER as exportedMarker };",
  },
  {
    name: "a local alias of the regex binding",
    source: composedSource + "\nconst markerAlias = HEADER_MARKER;",
  },
  {
    name: "a direct use of native Object",
    source: composedSource + "\nObject.keys({ label: true });",
  },
  {
    name: "an alias of native Object",
    source: composedSource + "\nconst properties = Object; properties.keys({ label: true });",
  },
  {
    name: "an Object reference behind an erased declaration",
    source:
      composedSource +
      "\ndeclare const Object: { keys(target: object): string[] };\nObject.keys({ label: true });",
  },
  {
    name: "a use of the global object",
    source: composedSource + '\nglobalThis.parseInt("1");',
  },
  {
    name: "an exported regex binding",
    source: composedSource.replace("const HEADER_MARKER", "export const HEADER_MARKER"),
  },
  {
    name: "a handed-off regex binding",
    source: composedSource.replace(
      "export const indentation",
      "declare const observe: (value: unknown) => void;\nobserve(HEADER_MARKER);\nexport const indentation",
    ),
  },
  {
    name: "an opaque regex-test argument",
    source: composedSource
      .replace("(input: string)", "(input: string, candidate: unknown)")
      .replace("HEADER_MARKER.test(leading)", "HEADER_MARKER.test(candidate)"),
  },
  {
    name: "a custom replace receiver",
    source: composedSource
      .replace(
        "(input: string)",
        "(input: string, receiver: { replace(search: RegExp, replacement: string): string })",
      )
      .replace("leading.replace", "receiver.replace"),
  },
  {
    name: "a replacement callback",
    source: composedSource.replace('replace(PREFIX_TAG, "")', 'replace(PREFIX_TAG, () => "")'),
  },
  {
    name: "a string type annotation without a runtime check",
    source: composedSource.replace('typeof leading === "string"', "true"),
  },
  {
    name: "a check on a different binding",
    source: composedSource.replace('typeof leading === "string"', 'typeof input === "string"'),
  },
  {
    name: "a reassigned string receiver",
    source: composedSource
      .replace("const leading", "let leading")
      .replace("    HEADER_MARKER.test", "    leading = input;\n    HEADER_MARKER.test"),
  },
  {
    name: "a direct use of Reflect",
    source: composedSource + '\nReflect.has({}, "label");',
  },
  {
    name: "a use of Reflect through the global object",
    source: composedSource + '\nglobalThis.Reflect.has({}, "label");',
  },
  {
    name: "a Reflect reference behind an erased declaration",
    source:
      composedSource +
      '\ndeclare const Reflect: { has(target: object, key: string): boolean };\nReflect.has({}, "label");',
  },
  {
    name: "a visible slice prototype write",
    source: composedSource.replace(
      "  const leading",
      '  String.prototype.slice = () => "";\n  const leading',
    ),
  },
  {
    name: "a stateful focal regex",
    source: composedSource.replace("/^ */.exec", "/^ */g.exec"),
  },
  {
    name: "a match receiver",
    source: composedSource.replace("/^ */.exec(remaining)", "remaining.match(/^ */)"),
  },
];

const scan = (source: string) => {
  const result = runRule(noArrayIndexDerefWithoutBoundsOrEmptyGuard, source, {
    filename: "sample.ts",
    includeLocations: true,
  });
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

describe("whole matches with closed private regex bindings", () => {
  it("recognizes private native test and string replacement uses", () => {
    expect(scan(composedSource)).toEqual([]);
  });

  it("keeps a locally shadowed Reflect distinct from the native provider", () => {
    const source = composedSource + "\nconst Reflect = { has: () => true };\nReflect.has();";
    expect(scan(source)).toEqual([]);
  });

  it("keeps a locally shadowed Object distinct from the native provider", () => {
    const source = composedSource + "\nconst Object = { keys: () => [] };\nObject.keys();";
    expect(scan(source)).toEqual([]);
  });

  it("preserves the direct literal proof with a native Object reference", () => {
    const source = 'Object.keys({ label: true });\n/^ */.exec("text")![0].length;';
    expect(scan(source)).toEqual([]);
  });

  for (const testCase of opposedCases) {
    it(`retains the warning with ${testCase.name}`, () => {
      expect(scan(testCase.source)).toHaveLength(1);
    });
  }
});
