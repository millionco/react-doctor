import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const setup = `
    watch() {
      document.addEventListener("keydown", listener);
      return () => document.removeEventListener("keydown", listener);
    }
`;

const conciseEffect = "useEffect(() => new Registration().watch(), []);";
const fixture = (effect = conciseEffect, method = setup, extra = "") => `
import { useEffect, useState } from "react";

export function Panel() {
  const [pressed, setPressed] = useState(false);
  const listener = () => setPressed(true);
  class Registration {
    ${method}
  }
  ${effect}
  ${extra}
  return <output>{String(pressed)}</output>;
}
`;

describe.each(["curated", "upstream"] as const)(
  "returned class listener cleanup in %s mode",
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
      ["a direct fresh receiver", fixture()],
      [
        "an explicit return",
        fixture("useEffect(() => { return new Registration().watch(); }, []);"),
      ],
      [
        "a closed effect-local receiver",
        fixture(
          "useEffect(() => { const registration = new Registration(); return registration.watch(); }, []);",
        ),
      ],
      [
        "equivalent capture flags",
        fixture(
          conciseEffect,
          setup.replace(
            'removeEventListener("keydown", listener)',
            'removeEventListener("keydown", listener, false)',
          ),
        ),
      ],
      [
        "an aliased React effect import",
        fixture()
          .replace("import { useEffect,", "import { useEffect as useSubscriptionEffect,")
          .replace("  useEffect(", "  useSubscriptionEffect("),
      ],
    ])("accepts %s", (_description, source) => {
      expect(analyze(source)).toEqual([]);
    });

    it.each([
      ["discarded disposer", fixture("useEffect(() => { new Registration().watch(); }, []);")],
      ["opaque receiver", fixture("useEffect(() => makeRegistration().watch(), []);")],
      ["escaped class", fixture(conciseEffect, setup, "retain(Registration);")],
      [
        "unowned instance",
        fixture(
          "useEffect(() => registration.watch(), []);",
          setup,
          "const registration = new Registration();",
        ),
      ],
      [
        "escaped instance",
        fixture(
          "useEffect(() => { const registration = new Registration(); retain(registration); return registration.watch(); }, []);",
        ),
      ],
      [
        "method replacement",
        fixture(conciseEffect, setup, "Registration.prototype.watch = () => {};"),
      ],
      [
        "second registration before returning",
        fixture(
          conciseEffect,
          setup.replace(
            "      return",
            '      document.addEventListener("keyup", listener);\n      return',
          ),
        ),
      ],
      [
        "throwing work before returning",
        fixture(conciseEffect, setup.replace("      return", "      record();\n      return")),
      ],
      [
        "wrong event",
        fixture(
          conciseEffect,
          setup.replace('removeEventListener("keydown",', 'removeEventListener("keyup",'),
        ),
      ],
      [
        "wrong capture",
        fixture(
          conciseEffect,
          setup.replace(
            'removeEventListener("keydown", listener)',
            'removeEventListener("keydown", listener, true)',
          ),
        ),
      ],
      [
        "wrong receiver",
        fixture(
          conciseEffect,
          setup.replace("document.removeEventListener", "window.removeEventListener"),
        ),
      ],
      [
        "wrong handler",
        fixture(
          conciseEffect,
          setup.replace(
            'removeEventListener("keydown", listener)',
            'removeEventListener("keydown", () => {})',
          ),
        ),
      ],
      [
        "optional cleanup",
        fixture(
          conciseEffect,
          setup.replace("document.removeEventListener(", "document.removeEventListener?.("),
        ),
      ],
      [
        "class inheritance",
        fixture().replace("class Registration {", "class Registration extends Parent {"),
      ],
      ["custom constructor", fixture(conciseEffect, "constructor() { expose(this); }\n" + setup)],
      ["getter", fixture(conciseEffect, setup.replace("watch()", "get watch()"))],
      ["unbound effect", fixture().replace("useEffect, useState", "useState")],
      [
        "type-only React effect import",
        fixture().replace("useEffect, useState", "type useEffect, useState"),
      ],
      [
        "unverified effect import",
        fixture()
          .replace("useEffect, useState", "useState")
          .replace(
            "export function",
            'import { useIsomorphicLayoutEffect } from "./wrapper";\nexport function',
          )
          .replace("  useEffect(", "  useIsomorphicLayoutEffect("),
      ],
      [
        "native remover replacement",
        fixture(conciseEffect, setup, "document.removeEventListener = () => {};"),
      ],
      [
        "native remover replacement through destructuring",
        fixture(
          conciseEffect,
          setup,
          "const target = document; [target.removeEventListener] = [() => {}];",
        ),
      ],
    ])("retains the warning for %s", (_description, source) => {
      expect(analyze(source)).toContainEqual(
        expect.objectContaining({ message: expect.stringContaining("watch") }),
      );
    });

    it.each([
      [
        "a Babel transform file",
        ".babelrc.cjs",
        'module.exports = { plugins: ["./runtime-plugin.cjs"] };',
      ],
      [
        "a TypeScript path override",
        "tsconfig.json",
        '{"compilerOptions":{"paths":{"react":["./runtime.ts"]}}}',
      ],
      [
        "a Vite resolver",
        "vite.config.ts",
        'export default { resolve: { alias: { react: "./runtime.ts" } } };',
      ],
      [
        "a Rollup resolver",
        "rollup.config.mjs",
        'export default { plugins: [{ name: "react-alias", resolveId: (id) => id === "react" ? "./runtime.ts" : null }] };',
      ],
      [
        "a workspace override",
        "pnpm-workspace.yaml",
        'overrides:\n  react: "npm:compatible-react@1.0.0"',
      ],
    ])("retains a warning for %s", (_description, filename, body) => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-class-listener-"));
      try {
        const sourceDirectory = path.join(directory, "app");
        fs.mkdirSync(sourceDirectory);
        fs.writeFileSync(
          path.join(sourceDirectory, "package.json"),
          '{"dependencies":{"react":"^19.0.0"}}',
        );
        fs.writeFileSync(path.join(directory, filename), body);
        expect(analyze(fixture(), path.join(sourceDirectory, "Panel.tsx"))).toContainEqual(
          expect.objectContaining({ message: expect.stringContaining("watch") }),
        );
      } finally {
        fs.rmSync(directory, { recursive: true, force: true });
      }
    });

    it.each([
      ["a React dependency alias", '{"dependencies":{"react":"npm:compatible-react@1.0.0"}}'],
      [
        "a Parcel package alias",
        '{"dependencies":{"react":"^19.0.0"},"alias":{"react":"./runtime.js"}}',
      ],
      [
        "a Babel manifest transform",
        '{"dependencies":{"react":"^19.0.0"},"babel":{"plugins":["./runtime-plugin.cjs"]}}',
      ],
    ])("retains a warning for %s", (_description, manifest) => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-class-listener-"));
      try {
        fs.writeFileSync(path.join(directory, "package.json"), manifest);
        expect(analyze(fixture(), path.join(directory, "Panel.tsx"))).toContainEqual(
          expect.objectContaining({ message: expect.stringContaining("watch") }),
        );
      } finally {
        fs.rmSync(directory, { recursive: true, force: true });
      }
    });

    it("keeps an independent effect warning", () => {
      const diagnostics = analyze(
        fixture(conciseEffect, setup, "useEffect(() => { setInterval(tick, 50); }, []);"),
      );
      expect(diagnostics).toEqual([
        expect.objectContaining({ message: expect.stringContaining("setInterval") }),
      ]);
    });
  },
);
