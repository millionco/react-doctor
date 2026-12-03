import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { expect, it } from "vite-plus/test";
import { exhaustiveDeps } from "../../oxlint-plugin-react-doctor/src/plugin/rules/react-builtins/exhaustive-deps.js";
import { resetFilesystemCaches } from "../../oxlint-plugin-react-doctor/src/plugin/utils/reset-filesystem-caches.js";
import { fuzzRuleWithStats } from "../src/fuzz-rule.js";

it.each([
  {
    hook: "state",
    fixture: "../fixtures/imported-setter-hook-members",
    providerFilename: "support/use-counter-actions.js",
    original: "previous + step",
    replacement: "count + step",
  },
  {
    hook: "reducer",
    fixture: "../fixtures/imported-reducer-hook-members",
    providerFilename: "support/use-counter-dispatch.ts",
    original: "dispatch(amount)",
    replacement: "dispatch(amount + count)",
  },
])(
  "distinguishes imported $hook callbacks that capture render state",
  ({ fixture, providerFilename, original, replacement }) => {
    const directory = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "rd-fuzz-imported-setter-")),
    );
    try {
      fs.cpSync(new URL(fixture, import.meta.url), directory, {
        recursive: true,
      });
      const filename = path.join(directory, "entry.tsx");
      const code = fs.readFileSync(filename, "utf8");
      const provider = path.join(directory, providerFilename);
      const originalProvider = fs.readFileSync(provider, "utf8");
      for (const shouldReport of [false, true]) {
        if (shouldReport) {
          fs.writeFileSync(provider, originalProvider.replace(original, replacement));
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
  },
);
