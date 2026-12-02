import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const registration = `
    const target = document;
    const handler = () => {};
    const capture = true;
    let attached = false;
    const timer = setTimeout(() => {
      attached = true;
      target.addEventListener("click", handler, capture);
    }, 20);
    return () => {
      clearTimeout(timer);
      if (attached) target.removeEventListener("click", handler, capture);
    };
`;

const scopedResource = 'using resource = { [Symbol.dispose]() { throw new Error("dispose"); } };';

const guarded = (body: string, before = ""): string => `
  ${before}
  if (show) {
    ${body}
  }
`;

const fixture = (body: string): string => `
  import { useEffect } from "react";
  export function Panel({ show }: { show: boolean }) {
    useEffect(() => {
      ${body}
    }, [show]);
    return null;
  }
`;

describe.each(["curated", "upstream"] as const)(
  "guarded Document timer cleanup in %s mode",
  (mode) => {
    const analyze = (source: string, filename = "/project/Panel.tsx") => {
      const result = runRule(effectNeedsCleanup, source, {
        filename,
        settings: { "react-doctor": { portedRuleMode: mode } },
      });
      expect(result.parseErrors).toEqual([]);
      return result.diagnostics;
    };

    it.each([
      ["an existing direct setup", fixture(registration)],
      [
        "a read in a destructuring default",
        fixture(guarded(registration, "let slot; [slot = clearTimeout] = record;")),
      ],
      [
        "a shadowed timer binding in an uncalled helper",
        fixture(
          guarded(registration, "function replace(clearTimeout) { [clearTimeout] = [() => {}]; }"),
        ),
      ],
      ["the positive branch", fixture(guarded(registration))],
      [
        "an imported React alias",
        fixture(guarded(registration))
          .replace("import { useEffect }", "import { useEffect as useListenerEffect }")
          .replace("    useEffect(", "    useListenerEffect("),
      ],
      [
        "an earlier completed resource scope",
        fixture(guarded(registration, `{ ${scopedResource} }`)),
      ],
      [
        "a resource inside an uncalled helper",
        fixture(guarded(`const open = () => { ${scopedResource} }; ${registration}`)),
      ],
      ["unreachable resource acquisition", fixture(guarded(registration + scopedResource))],
      [
        "null resources",
        fixture(guarded("using inactive = null; " + registration, "using other = undefined;")),
      ],
      ["a void resource value", fixture(guarded("using inactive = void 0; " + registration))],
    ])("accepts %s", (_name, code) => {
      expect(analyze(code)).toEqual([]);
    });

    it.each([
      ["direct throwing scope exit", fixture(scopedResource + registration)],
      [
        "a global timer written through a loop target",
        fixture(guarded(registration, "for (clearTimeout of [() => {}]) {}")),
      ],
      [
        "a non-null assertion on a global timer write",
        fixture(guarded(registration, "[clearTimeout!] = [() => {}];")),
      ],
      [
        "a type assertion on a global timer write",
        fixture(guarded(registration, "[(clearTimeout as typeof clearTimeout)] = [() => {}];")),
      ],

      [
        "direct destructured cancellation replacement",
        fixture("[clearTimeout] = [() => {}]; " + registration),
      ],
      [
        "nested destructured cancellation replacement",
        fixture(guarded(registration, "[clearTimeout] = [() => {}];")),
      ],
      [
        "nested destructured scheduler replacement",
        fixture(guarded(registration, "({ schedule: setTimeout } = replacement);")),
      ],
      ["throwing branch scope exit", fixture(guarded(scopedResource + registration))],
      ["throwing outer scope exit", fixture(guarded(registration, scopedResource))],
      [
        "using after registration",
        fixture(guarded(registration.replace("return () =>", scopedResource + " return () =>"))),
      ],
      [
        "a shadowed undefined",
        fixture(
          guarded(
            "using inactive = undefined; " + registration,
            "const undefined = possibleResource;",
          ),
        ),
      ],
      [
        "a mismatched activation flag",
        fixture(guarded(registration.replace("if (attached)", "if (show)"))),
      ],
      [
        "a mismatched capture",
        fixture(
          guarded(
            registration.replace(
              'removeEventListener("click", handler, capture)',
              'removeEventListener("click", handler, false)',
            ),
          ),
        ),
      ],
      [
        "a mismatched timer",
        fixture(guarded(registration.replace("clearTimeout(timer)", "clearTimeout(other)"))),
      ],
      [
        "a mismatched receiver",
        fixture(
          guarded(registration.replace("target.removeEventListener", "other.removeEventListener")),
        ),
      ],
      [
        "a live body receiver",
        fixture(
          guarded(
            registration
              .replace("const target = document;", "")
              .replaceAll("target.", "document.body."),
          ),
        ),
      ],
      [
        "a try/finally wrapper",
        fixture(`try { ${guarded(registration)} } finally { throw new Error("exit"); }`),
      ],
      [
        "a custom effect",
        fixture(guarded(registration))
          .replace(
            'import { useEffect } from "react";',
            'import { useIsomorphicLayoutEffect } from "./runtime";',
          )
          .replace("    useEffect(", "    useIsomorphicLayoutEffect("),
      ],
      [
        "an unbound effect",
        fixture(guarded(registration)).replace('import { useEffect } from "react";', ""),
      ],
    ])("keeps a warning for %s", (name, code) => {
      const resource = name === "a mismatched timer" ? "setTimeout" : "addEventListener";
      expect(analyze(code)).toContainEqual(
        expect.objectContaining({ message: expect.stringContaining(resource) }),
      );
    });

    it.each([
      ["tsconfig.json", '{"compilerOptions":{"paths":{"react":["./runtime.ts"]}}}'],
      ["vite.config.ts", 'export default { resolve: { alias: { react: "./runtime.ts" } } };'],
      [".babelrc.cjs", 'module.exports = { plugins: ["./runtime.cjs"] };'],
      ["package.json", '{"dependencies":{"react":"^19.0.0"},"alias":{"react":"./runtime.js"}}'],
    ])("keeps a warning for a provider selected through %s", (filename, config) => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-timer-branch-"));
      try {
        const app = path.join(directory, "src");
        fs.mkdirSync(app);
        fs.writeFileSync(
          path.join(directory, "package.json"),
          '{"dependencies":{"react":"^19.0.0"}}',
        );
        fs.writeFileSync(path.join(directory, filename), config);
        expect(analyze(fixture(guarded(registration)), path.join(app, "Panel.tsx"))).toContainEqual(
          expect.objectContaining({ message: expect.stringContaining("addEventListener") }),
        );
      } finally {
        fs.rmSync(directory, { recursive: true, force: true });
      }
    });
  },
);
