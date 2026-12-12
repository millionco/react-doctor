import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noMixedSrcsetDescriptors } from "./no-mixed-srcset-descriptors.js";

describe("no-mixed-srcset-descriptors", () => {
  it("reports width mixed with density or descriptorless candidates", () => {
    const result = runRule(
      noMixedSrcsetDescriptors,
      `const Gallery = () => <><img srcSet="small.jpg 640w, large.jpg 2x" /><img srcSet="small.jpg 640w, large.jpg" /></>;`,
    );
    expect(result.diagnostics).toHaveLength(2);
  });

  it("allows consistent width and density descriptor sets", () => {
    const result = runRule(
      noMixedSrcsetDescriptors,
      `const Gallery = () => <><img srcSet="small.jpg 640w, large.jpg 1280w" /><img srcSet="small.jpg 1x, large.jpg 2x" /><img srcSet="small.jpg, large.jpg 2x" /></>;`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("keeps interior URL commas separate from candidate delimiters", () => {
    const result = runRule(
      noMixedSrcsetDescriptors,
      `const Gallery = () => <>
        <img srcSet="w_400,c_fill.svg 400w,w_800,c_fill.svg 800w," />
        <img srcSet="image.svg?width=400,fit=cover 400w, image.svg?width=800,fit=cover 800w" />
        <img srcSet="w_400,c_fill.svg 400w, double,c_fill.svg 2x" />
        <img srcSet="default.svg, w_800,c_fill.svg 800w" />
      </>;`,
    );
    expect(result.diagnostics).toHaveLength(2);
  });

  it("leaves malformed separators and width descriptors on the existing rule path", () => {
    const result = runRule(
      noMixedSrcsetDescriptors,
      `const Gallery = () => <>
        <img srcSet="w_000,c_fill.svg 000w, w_800,c_fill.svg 800w" />
        <img srcSet="w_0,c_fill.svg 0w, w_800,c_fill.svg 800w" />
        <img srcSet="w_400,c_fill.svg 400w 400w, w_800,c_fill.svg 800w" />
        <img srcSet="small.svg 400w,, large.svg 800w" />
        <img srcSet=", small.svg 400w, large.svg 800w" />
        <img srcSet="w_400,c_fill.svg 0400w, w_800,c_fill.svg 00800w" />
        <img srcSet="first\u00a0junk,part.svg \u00a0400w, second.svg 2x" />
      </>;`,
    );
    expect(result.diagnostics).toHaveLength(5);
  });

  it("skips dynamic, data URL, spread-owned, and custom source sets", () => {
    const result = runRule(
      noMixedSrcsetDescriptors,
      `const Gallery = ({ srcSet, props }) => <><img srcSet={srcSet} /><img srcSet="data:image/png;base64,AAAA 1x, image.png 640w" /><img srcSet="a 1x, b 640w" {...props} /><Image srcSet="a 1x, b 640w" /></>;`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });
});
