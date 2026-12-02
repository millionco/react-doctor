import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const direct = `
import { useEffect } from "react";
class LocalListeners {
  private readonly handlers = new Map<string, () => void>();
  on(name: string, callback: () => void): this {
    this.handlers.set(name, callback);
    return this;
  }
  destroy() {
    this.handlers.clear();
  }
}
export function useLocalListeners() {
  useEffect(() => {
    const owner = new LocalListeners().on("before", () => {}).on("after", () => {});
    return () => owner.destroy();
  }, []);
}
`;

const inherited = direct.replace("class LocalListeners {", "class ListenerStorage {").replace(
  "  destroy() {\n    this.handlers.clear();\n  }\n}",
  `  releaseAll() {
    this.handlers.clear();
  }
}
class LocalListeners extends ListenerStorage {
  destroy() {
    super.releaseAll();
  }
}`,
);

describe.each(["curated", "upstream"] as const)("private fluent class cleanup in %s", (mode) => {
  const lint = (source: string, filename = "/synthetic/private-fluent-class.tsx") => {
    const result = runRule(effectNeedsCleanup, source, {
      filename,
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it("recognizes a closed private Map and a lexical one-hop parent method", () => {
    expect(lint(direct)).toHaveLength(0);
    expect(lint(inherited)).toHaveLength(0);
    expect(lint(direct.replace("}, []);", "}, []); return null;"))).toHaveLength(0);
    expect(lint(inherited.replace("}, []);", "}, []); return null;"))).toHaveLength(0);
  });

  it.each([
    ["missing cleanup", direct.replace("return () => owner.destroy();", "")],
    ["partial cleanup", direct.replace("this.handlers.clear()", 'this.handlers.delete("before")')],
    ["changed receiver", direct.replace("return this;", "return new LocalListeners();")],
    ["executed dependency expression", direct.replace("}, []);", "}, getDependencies());")],
    ["executed return expression", direct.replace("}, []);", "}, []); return readExternal();")],
    [
      "opaque activation before setup",
      direct.replace(
        "function useLocalListeners() {",
        "function useLocalListeners(activate) {\n  activate();",
      ),
    ],
    ["exported class", `${direct}\nexport { LocalListeners };\n`],
    ["exported inherited storage", `${inherited}\nexport { ListenerStorage };\n`],
    ["own storage masks the derived disposer", inherited.replaceAll("handlers", "destroy")],
    ["patched Map method", `${direct}\nMap.prototype.clear = () => {};\n`],
    [
      "changed inherited release",
      `${inherited}\nListenerStorage.prototype.releaseAll = () => {};\n`,
    ],
    [
      "shadowed Map",
      direct.replace(
        "class LocalListeners {",
        "class Map<K, V> { set(key: K, value: V) {} clear() {} }\nclass LocalListeners {",
      ),
    ],
    [
      "executed cleanup parameter",
      direct.replace("() => owner.destroy()", "({ unused }) => owner.destroy()"),
    ],
    [
      "unrelated native listener",
      direct.replace(
        "    return () => owner.destroy();",
        '    window.addEventListener("resize", () => {});\n    return () => owner.destroy();',
      ),
    ],
  ])("warns for %s", (_name, source) => {
    expect(lint(source)).toHaveLength(1);
  });

  it.each([
    ["tsconfig.json", '{"compilerOptions":{"paths":{"react":["./alternate-react"]}}}'],
    ["vitest.config.ts", 'export default { resolve: { alias: { react: "./alternate-react" } } };'],
    ["vitest.workspace.json", '["./alternate-test-project.mts"]'],
    ["vitest.projects.ts", 'export default ["./alternate-test-project.mts"];'],
  ])("preserves the warning with an alternate React provider in %s", (name, configuration) => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-private-fluent-class-"));
    try {
      fs.mkdirSync(path.join(directory, ".git"));
      const filename = path.join(directory, "use-local-listeners.ts");
      fs.writeFileSync(filename, direct);
      fs.writeFileSync(path.join(directory, name), configuration);
      resetFilesystemCaches();
      expect(lint(direct, filename)).toHaveLength(1);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
      resetFilesystemCaches();
    }
  });
});
