import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import {
  getReactProviderMaterializationKind,
  mayUseReactStateProvider,
} from "../../utils/react-state-provider-snapshot.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const filename = "/synthetic/private-map-lookup/catalog.tsx";
const source = `import { useMemo } from "react";

export function CatalogLabel({ title }: { title: string }) {
  const catalog = useMemo(() => new Map([["chosen", title]]), [title]);
  const getLabel = (key: string) => catalog.get(key);
  const label = useMemo(() => getLabel("chosen"), [catalog]);
  return <output>{label}</output>;
}`;

const retainedCases = [
  [
    "no receiver dependency",
    'useMemo(() => getLabel("chosen"), [catalog])',
    'useMemo(() => getLabel("chosen"), [])',
  ],
  [
    "method dependency",
    'useMemo(() => getLabel("chosen"), [catalog])',
    'useMemo(() => getLabel("chosen"), [catalog.get])',
  ],
  ["receiver mutation", "const getLabel", 'catalog.set("chosen", title); const getLabel'],
  ["method replacement", "const getLabel", "catalog.get = () => title; const getLabel"],
  [
    "receiver alias",
    "const getLabel = (key: string) => catalog.get(key);",
    "const alias = catalog; const getLabel = (key: string) => alias.get(key);",
  ],
  ["receiver escape", "return <output>", "publish(catalog); return <output>"],
  ["helper escape", "return <output>", "publish(getLabel); return <output>"],
  ["reused helper", "return <output>", 'getLabel("other"); return <output>'],
  [
    "shadowed Map",
    "const catalog",
    "const Map = class { get(_: string) { return title; } }; const catalog",
  ],
  [
    "aliased Map",
    "const catalog = useMemo(() => new Map",
    "const LocalMap = Map; const catalog = useMemo(() => new LocalMap",
  ],
  ["custom receiver", 'new Map([["chosen", title]])', "({ get(_: string) { return title; } })"],
  ["patched prototype", "const catalog", "Map.prototype.get = () => title; const catalog"],
  [
    "ambient patched prototype",
    "const catalog",
    "globalThis.Map.prototype.get = () => title; const catalog",
  ],
  ["unknown iterable", 'new Map([["chosen", title]])', "new Map(entries)"],
  ["computed method", "catalog.get(key)", 'catalog["get"](key)'],
  ["additional reactive capture", "catalog.get(key)", "catalog.get(key + title)"],
  ["opaque provider", 'from "react";', 'from "react"; import "./setup.js";'],
] as const;

const hasMissingHelper = expect.objectContaining({
  message: expect.stringContaining("stale `getLabel`"),
});

describe.each(["curated", "upstream"])("private Map memo lookup (%s)", (portedRuleMode) => {
  const lint = (code: string, stock = true) => {
    const result = runRule(exhaustiveDeps, code, {
      filename,
      settings: {
        "react-doctor": {
          portedRuleMode,
          reactStateProviderStockFiles: stock ? [filename] : [],
        },
      },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it.each([source, source.replace("=> catalog.get(key);", "=> { return catalog.get(key); };")])(
    "accepts the listed private native Map",
    (code) => {
      expect(lint(code)).toEqual([]);
    },
  );

  it("retains the warning when the React provider is overridden", () => {
    expect(lint(source, false)).toContainEqual(hasMissingHelper);
  });

  it("retains the allocation's independent missing dependency", () => {
    const diagnostics = lint(source.replace("[title]);", "[]);"));
    expect(diagnostics).toEqual([
      expect.objectContaining({ message: expect.stringContaining("stale `title`") }),
      expect.objectContaining({ message: expect.stringContaining("re-runs whenever `catalog`") }),
    ]);
  });

  it.each(retainedCases)("retains the warning for %s", (_, before, after) => {
    expect(lint(source.replace(before, after))).toContainEqual(hasMissingHelper);
  });
});

it("selects React provider materialization for the private native Map lookup", () => {
  expect(getReactProviderMaterializationKind(source)).toBe("react");
  expect(mayUseReactStateProvider(source)).toBe(false);
});
