import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noAdjustStateOnPropChange } from "./no-adjust-state-on-prop-change.js";

const source = `
  import { useEffect, useState } from "react";
  export function Preview({ blob, failure, other }: {
    blob: Blob | null;
    failure: Error | null;
    other: string;
  }) {
    const [preview, setPreview] = useState<string | undefined>();
    useEffect(() => {
      return () => {
        if (preview) URL.revokeObjectURL(preview);
      };
    }, [preview]);
    useEffect(() => {
      if (failure) {
        setPreview(undefined);
        return;
      }
      const allocated = blob && URL.createObjectURL(blob);
      if (allocated) setPreview(allocated);
    }, [blob, failure]);
    return <img src={preview} alt="" />;
  }
`;

describe("no-adjust-state-on-prop-change closed object URL preview clears", () => {
  it.each([
    ["undefined", source],
    [
      "null",
      source
        .replace("useState<string | undefined>()", "useState<string | null>(null)")
        .replace("setPreview(undefined)", "setPreview(null)"),
    ],
    [
      "inline publication",
      source.replace(
        "const allocated = blob && URL.createObjectURL(blob);\n      if (allocated) setPreview(allocated);",
        "if (blob) setPreview(URL.createObjectURL(blob));",
      ),
    ],
  ])("keeps the paired preview release for %s", (_name, input) => {
    expect(runRule(noAdjustStateOnPropChange, input).diagnostics).toHaveLength(0);
  });

  it.each([
    ["foreign cleanup", "revokeObjectURL(preview)", "revokeObjectURL(other)"],
    ["wrong cleanup dependency", "[preview]", "[other]"],
    ["additional cleanup dependency", "[preview]", "[preview, other]"],
    ["equal-looking cleanup dependency", "[preview]", "[String(preview)]"],
    ["published foreign URL", "blob && URL.createObjectURL(blob)", "other"],
    [
      "allocated value escapes",
      "if (allocated) setPreview(allocated);",
      "share(allocated); if (allocated) setPreview(allocated);",
    ],
    ["replacement writer", "return <img", "const replace = () => setPreview(other); return <img"],
    [
      "undefined is shadowed",
      "useEffect(() => {\n      if (failure)",
      'const undefined = "foreign"; useEffect(() => {\n      if (failure)',
    ],
    [
      "URL method is replaced",
      "const [preview",
      "URL.createObjectURL = function () { return other; }; const [preview",
    ],
    ["mismatched empty state", "setPreview(undefined)", "setPreview(null)"],
    ["same-looking foreign namespace", "const [preview", "const URL = otherApi; const [preview"],
    ["rendered through opaque receiver", "return <img", "return <Image"],
    ["no terminal branch", "setPreview(undefined);\n        return;", "setPreview(undefined);"],
  ])("keeps the ordinary adjustment warning with %s", (_name, before, after) => {
    const input = source.replace(before, after);
    expect(input).not.toBe(source);
    expect(runRule(noAdjustStateOnPropChange, input).diagnostics).toHaveLength(1);
  });
});
