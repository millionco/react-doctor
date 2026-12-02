import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

const fixture = `
function Banner(props) {
  return <div>
    {props.banner.items.map((item, index) => <p key={index}>{item.title}</p>)}
    {props.banner.labels.map((label, index) => (
      <span className="label" style={{ left: (index + 1) * 24 + "px" }} key={index}>{label}</span>
    ))}
  </div>;
}
export default Banner;
`;

const filename = "/project/src/Banner.tsx";
const declaration = {
  file: "src/Banner.tsx",
  componentExport: "default",
  propPath: ["banner", "labels"],
};

describe.each(["curated", "upstream"] as const)("configured fixed list in %s mode", (mode) => {
  const analyze = (source: string, entries: unknown, file = filename) =>
    runRule(noArrayIndexAsKey, source, {
      filename: file,
      includeLocations: true,
      settings: {
        "react-doctor": {
          rootDirectory: "/project",
          portedRuleMode: mode,
          fixedIndexKeyLists: entries,
        },
      },
    }).diagnostics.map((diagnostic) => diagnostic.line);

  it("preserves the other list and requires an exact declaration", () => {
    expect(analyze(fixture, [declaration])).toEqual([4]);
    expect(analyze(fixture, undefined)).toEqual([4, 6]);
    expect(analyze(fixture, [declaration], "/other/src/Banner.tsx")).toEqual([4, 6]);
    expect(analyze(fixture, [{ ...declaration, file: "other/Banner.tsx" }])).toEqual([4, 6]);
    expect(analyze(fixture, [{ ...declaration, componentExport: "Banner" }])).toEqual([4, 6]);
    expect(analyze(fixture, [{ ...declaration, propPath: ["labels"] }])).toEqual([4, 6]);
    expect(analyze(fixture, [{ ...declaration, propPath: "banner.labels" }])).toEqual([4, 6]);
  });

  it("matches named exports and declared aliases", () => {
    const source = fixture.replace("export default Banner;", "export { Banner as SiteBanner };");
    expect(analyze(source, [{ ...declaration, componentExport: "SiteBanner" }])).toEqual([4]);
    expect(analyze(source, [declaration])).toEqual([4, 6]);
    const typeOnly = source.replace("export {", "export type {");
    expect(analyze(typeOnly, [{ ...declaration, componentExport: "SiteBanner" }])).toEqual([4, 6]);
  });

  it.each([
    ["a published props object", "share(props);"],
    ["a published ancestor", "share(props.banner);"],
    ["a published list", "share(props.banner.labels);"],
    ["a replacement list", "props.banner.labels = replacements;"],
    ["a list mutation", "props.banner.labels.reverse();"],
    ["a computed ancestor access", "share(props.banner[key]);"],
    ["a second read of the list", "const length = props.banner.labels.length;"],
    ["an indirect props escape", "share(arguments);"],
  ])("keeps the warning for %s", (_label, statement) => {
    expect(analyze(fixture.replace("  return", `  ${statement}\n  return`), [declaration])).toEqual(
      [5, 7],
    );
  });

  it.each([
    ["a locally called component", fixture + "\nconst result = Banner(nextProps);"],
    ["an indexed layout with a ref", fixture.replace("className=", "ref={receiver} className=")],
    ["a layout offset from props", fixture.replace("(index + 1) * 24", "(offset + index) * 24")],
    ["a custom map protocol", fixture + "\nArray.prototype.map = override;"],
    ["an alternate JSX factory", "/** @jsx customFactory */\n" + fixture],
  ])("keeps both diagnostics for %s", (_label, source) => {
    expect(analyze(source, [declaration])).toEqual(analyze(source, undefined));
  });
});
