import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noCreateObjectUrlWithoutRevoke } from "./no-create-object-url-without-revoke.js";

const download = `
export function download(blob: Blob) {
  const anchor = document.createElementNS("http://www.w3.org/1999/xhtml", "a");
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.download = "sample.txt";
  function release() {
    setTimeout(() => {
      URL.revokeObjectURL(url);
      anchor.removeEventListener("click", release, false);
    }, 150);
  }
  anchor.addEventListener("click", release, false);
  anchor.click();
}
`;

describe("object URL revocation through a detached native anchor", () => {
  it.each([
    ["direct click", download, 0],
    ["default capture on add and remove", download.replaceAll(", false)", ")"), 0],
    [
      "no removal needed on a private anchor",
      download.replace('      anchor.removeEventListener("click", release, false);', ""),
      0,
    ],
    [
      "an explicitly different capture is outside the recognized registration",
      download.replace(
        'anchor.addEventListener("click", release, false)',
        'anchor.addEventListener("click", release, true)',
      ),
      1,
    ],
    ["no explicit download filename", download.replace('anchor.download = "sample.txt";', ""), 0],
    [
      "URL acquired before the DOM anchor",
      download.replace(
        'const anchor = document.createElementNS("http://www.w3.org/1999/xhtml", "a");\n  const url = URL.createObjectURL(blob);',
        'const url = URL.createObjectURL(blob);\n  const anchor = document.createElementNS("http://www.w3.org/1999/xhtml", "a");',
      ),
      1,
    ],
    ["overridden click", `HTMLElement.prototype.click = function () {}; ${download}`, 1],
    [
      "overridden registration",
      `EventTarget.prototype.addEventListener = function () {}; ${download}`,
      1,
    ],
    [
      "opaque Blob expression",
      download.replace("URL.createObjectURL(blob)", "URL.createObjectURL(provideBlob())"),
      1,
    ],
    [
      "effectful parameter default",
      download.replace("blob: Blob", "blob: Blob = provideBlob()"),
      1,
    ],
    [
      "stale or wrong URL",
      download.replace("URL.revokeObjectURL(url)", "URL.revokeObjectURL(otherUrl)"),
      1,
    ],
    [
      "foreign namespace",
      download.replace("http://www.w3.org/1999/xhtml", "http://www.w3.org/2000/svg"),
      1,
    ],
    ["opaque scheduler", `globalThis.setTimeout = customScheduler; ${download}`, 1],
    [
      "different registration",
      download.replace('addEventListener("click", release', 'addEventListener("click", other'),
      1,
    ],
    ["receiver escape", download.replace("anchor.click();", "consume(anchor); anchor.click();"), 1],
  ])("checks %s in both port profiles", (_name, source, expectedCount) => {
    for (const portedRuleMode of ["curated", "upstream"] as const) {
      const result = runRule(noCreateObjectUrlWithoutRevoke, source, {
        settings: { "react-doctor": { portedRuleMode } },
      });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(expectedCount);
    }
  });
});
