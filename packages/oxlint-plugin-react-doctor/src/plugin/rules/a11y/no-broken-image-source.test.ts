import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noBrokenImageSource } from "./no-broken-image-source.js";

describe("no-broken-image-source", () => {
  it("flags an img without src", () => {
    const result = runRule(noBrokenImageSource, `const Example = () => <img alt="Preview" />;`);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts img sources supplied only by a static srcSet", () => {
    const result = runRule(
      noBrokenImageSource,
      'const Example = () => <><img srcSet="/preview.png" alt="A" /><img srcSet={"/standard.png 1x, /retina.png 2x"} alt="B" /><img srcSet="/small.png 320w, /large.png 640w" sizes="320px" alt="C" /><img srcset="/tiles,retina.png 2x" alt="D" /><img srcSet="/preview.png nope, /retina.png 2x" alt="E" /></>;',
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("keeps reports when srcSet has no usable candidate", () => {
    const result = runRule(
      noBrokenImageSource,
      'const Example = () => <><img srcSet="" alt="A" /><img srcSet=" , , " alt="B" /><img srcSet alt="C" /><img srcSet="/preview.png 2bad" alt="D" /><img srcSet={null} alt="E" /><img srcSet={false} alt="F" /><img srcSet="# 1x" alt="G" /><img srcSet="/preview.png bogus(/next.png, /still-bogus.png 2x)" alt="H" /></>;',
    );
    expect(result.diagnostics).toHaveLength(8);
  });

  it("does not treat fragment-only, control-only, or non-image schemes as a usable srcSet", () => {
    const result = runRule(
      noBrokenImageSource,
      'const Example = () => <><img srcSet="#preview 1x" alt="A" /><img srcSet={"\\u000b#"} alt="B" /><img srcSet={"\\u000b"} alt="C" /><img srcSet="mailto:preview@example.test 1x" alt="D" /><img srcSet="/preview.svg#tile 1x" alt="E" /></>;',
    );
    expect(result.diagnostics).toHaveLength(4);
  });

  it("uses the final srcSet value and retains explicit src placeholder reports", () => {
    const result = runRule(
      noBrokenImageSource,
      'const Example = () => <><img srcSet="/preview.png" srcSet="" alt="A" /><img srcSet="" srcSet="/preview.png" alt="B" /><img src="" srcSet="/preview.png" alt="C" /><img src="#" srcSet="/preview.png" alt="D" /></>;',
    );
    expect(result.diagnostics).toHaveLength(3);
    expect(result.diagnostics.map((diagnostic) => diagnostic.message)).toEqual([
      expect.stringContaining("has no source"),
      expect.stringContaining("placeholder source"),
      expect.stringContaining("placeholder source"),
    ]);
  });

  it("flags empty and hash placeholder sources", () => {
    const result = runRule(
      noBrokenImageSource,
      `const Example = () => <><img src="" alt="A" /><img src={'#'} alt="B" /></>;`,
    );
    expect(result.diagnostics).toHaveLength(2);
  });

  it("does not flag a dynamic source", () => {
    const result = runRule(
      noBrokenImageSource,
      `const Example = ({ source }) => <img src={source} alt="Preview" />;`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not assume a spread omits src", () => {
    const result = runRule(noBrokenImageSource, `const Example = (props) => <img {...props} />;`);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not assume a ref leaves src unset", () => {
    const result = runRule(
      noBrokenImageSource,
      `const Example = ({ imageRef }) => <img ref={imageRef} alt="Preview" />;`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not inspect custom Image components", () => {
    const result = runRule(noBrokenImageSource, `const Example = () => <Image alt="Preview" />;`);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag deliberate image mocks in test files", () => {
    const result = runRule(noBrokenImageSource, `const Image = () => <img src="" alt="" />;`, {
      filename: "src/image.spec.tsx",
    });
    expect(result.diagnostics).toHaveLength(0);
  });
});
