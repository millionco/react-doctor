import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { expect, it } from "vite-plus/test";
import { exhaustiveDeps } from "../../oxlint-plugin-react-doctor/src/plugin/rules/react-builtins/exhaustive-deps.js";
import { resetFilesystemCaches } from "../../oxlint-plugin-react-doctor/src/plugin/utils/reset-filesystem-caches.js";
import { fuzzRuleWithStats } from "../src/fuzz-rule.js";

it("distinguishes imported callbacks that only use a setter from callbacks that capture state", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-fuzz-imported-setter-"));
  try {
    fs.cpSync(new URL("../fixtures/imported-setter-hook-members", import.meta.url), directory, {
      recursive: true,
    });
    const filename = path.join(directory, "entry.tsx");
    const code = fs.readFileSync(filename, "utf8");
    const provider = path.join(directory, "support/use-counter-actions.js");
    const originalProvider = fs.readFileSync(provider, "utf8");
    for (const shouldReport of [false, true]) {
      if (shouldReport) {
        fs.writeFileSync(provider, originalProvider.replace("previous + step", "count + step"));
      }
      resetFilesystemCaches();
      const result = fuzzRuleWithStats(exhaustiveDeps.id, exhaustiveDeps, {
        iterations: 0,
        corpus: [
          {
            code,
            sourcePath: filename,
            relativePath: "entry.tsx",
            verdict: shouldReport ? "fail" : "pass",
            ruleIds: [exhaustiveDeps.id],
          },
        ],
      });
      expect(result.findings).toEqual([]);
      expect(result.stats.executedProgramCount).toBe(1);
      expect(result.stats.firedProgramCount).toBe(shouldReport ? 1 : 0);
    }
  } finally {
    resetFilesystemCaches();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
