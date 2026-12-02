import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { expect, it } from "vite-plus/test";
import { rerenderMemoWithDefaultValue } from "../../oxlint-plugin-react-doctor/src/plugin/rules/performance/rerender-memo-with-default-value.js";
import { resetFilesystemCaches } from "../../oxlint-plugin-react-doctor/src/plugin/utils/reset-filesystem-caches.js";
import { fuzzRuleWithStats } from "../src/fuzz-rule.js";

it("checks an imported class in its own project and retains advice for a PureComponent", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-fuzz-imported-class-"));
  try {
    fs.cpSync(
      new URL("../fixtures/imported-plain-class-member-projection", import.meta.url),
      directory,
      { recursive: true },
    );
    const filename = path.join(directory, "entry.tsx");
    const classFilename = path.join(directory, "child.jsx");
    const consumer = fs.readFileSync(filename, "utf8");
    const producer = fs.readFileSync(classFilename, "utf8");
    for (const shouldReport of [false, true]) {
      if (shouldReport) {
        fs.writeFileSync(classFilename, producer.replaceAll("Component", "PureComponent"));
      }
      resetFilesystemCaches();
      const result = fuzzRuleWithStats(
        rerenderMemoWithDefaultValue.id,
        rerenderMemoWithDefaultValue,
        {
          iterations: 0,
          corpus: [
            {
              code: consumer,
              sourcePath: filename,
              relativePath: "entry.tsx",
              verdict: shouldReport ? "fail" : "pass",
              ruleIds: [rerenderMemoWithDefaultValue.id],
            },
          ],
        },
      );
      expect(result.findings).toEqual([]);
      expect(result.stats.executedProgramCount).toBe(1);
      expect(result.stats.firedProgramCount).toBe(shouldReport ? 1 : 0);
    }
  } finally {
    resetFilesystemCaches();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
