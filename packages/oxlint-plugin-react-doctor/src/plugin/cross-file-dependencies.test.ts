import * as fs from "node:fs";
import os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import {
  CROSS_FILE_DEPENDENCY_COLLECTORS,
  UNBOUNDED_CROSS_FILE_RULE_IDS,
  collectCrossFileDependencyProbes,
} from "./cross-file-dependencies.js";
import { runRule } from "../test-utils/run-rule.js";
import { CROSS_FILE_RULE_IDS } from "./constants/cross-file-rule-ids.js";
import { noAdjustStateOnPropChange } from "./rules/state-and-effects/no-adjust-state-on-prop-change.js";
import { resetFilesystemCaches } from "./utils/reset-filesystem-caches.js";
import {
  CROSS_FILE_BARREL_FOLLOW_DEPTH,
  DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH,
} from "./constants/thresholds.js";
import { normalizeFilename } from "./utils/normalize-filename.js";
import { __clearParseSourceFileCacheForTests } from "./utils/parse-source-file.js";
import { resetManifestCaches } from "./utils/read-nearest-package-manifest.js";
import { resetCrossFileExportCaches } from "./utils/resolve-cross-file-function-export.js";
import { resetTsconfigAliasCaches } from "./utils/resolve-tsconfig-alias.js";

// The collectors' contract (see cross-file-dependencies.ts): for a given file,
// the recorded probe set must contain every path whose existence or content
// the corresponding rule's cross-file reads can consult. These tests pin the
// per-rule probe sets on real fixture trees — a dependency file must appear,
// an unrelated file must not, and the negative resolution candidates that make
// shadowing detectable must be present.

let temporaryDirectory: string;

const DAYJS_DEPENDENCY_DAG_WIDTH = 5;
const DAYJS_DEPENDENCY_DAG_MAX_ANALYSIS_DURATION_MS = 2_000;

beforeEach(() => {
  temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-cross-file-deps-"));
  __clearParseSourceFileCacheForTests();
  resetTsconfigAliasCaches();
  resetCrossFileExportCaches();
  resetManifestCaches();
});

afterEach(() => {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});

const writeFixtureFile = (relativePath: string, contents: string): string => {
  const absolutePath = path.join(temporaryDirectory, relativePath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, contents, "utf8");
  return absolutePath;
};

const collectFor = (absoluteFilePath: string, ruleIds: ReadonlyArray<string>) =>
  collectCrossFileDependencyProbes({
    absoluteFilePath,
    sourceText: fs.readFileSync(absoluteFilePath, "utf8"),
    ruleIds,
  });

const fixturePath = (relativePath: string): string => path.join(temporaryDirectory, relativePath);

describe("rerender-functional-setstate JSX runtime dependencies", () => {
  it("records missing and edited JSX configuration for a named React state import", () => {
    const sourcePath = writeFixtureFile(
      "src/Counter.tsx",
      `import { useState as useCounterState } from "react";
       export function Counter() {
         const [count, setCount] = useCounterState(0);
         const then = (callback: () => void) => callback();
         return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>;
       }`,
    );
    const ruleIds = ["rerender-functional-setstate"];
    const configPath = fixturePath("tsconfig.json");
    const before = collectFor(sourcePath, ruleIds);
    expect(before?.existencePaths.has(configPath)).toBe(true);
    expect(before?.contentPaths.has(configPath)).toBe(true);

    writeFixtureFile("tsconfig.json", '{"compilerOptions":{"jsx":"react","jsxFactory":"h"}}');
    const after = collectFor(sourcePath, ruleIds);
    expect(after?.existencePaths.has(configPath)).toBe(true);
    expect(after?.contentPaths.has(configPath)).toBe(true);
  });

  it("leaves files without a named React state import outside this probe", () => {
    const sourcePath = writeFixtureFile(
      "src/Other.tsx",
      `import { useState } from "./state";
       export const Other = () => <button>{useState(0)[0]}</button>;`,
    );
    const trace = collectFor(sourcePath, ["rerender-functional-setstate"]);
    expect(trace?.existencePaths.size).toBe(0);
    expect(trace?.contentPaths.size).toBe(0);
  });
});

describe("no-pass-data-to-parent stock editor cache admission", () => {
  const sourceFor = (usage: string, extra = "") => `
    import { useEffect as effect, useMemo, useRef, useState } from "react";
    import EasyMDE from "easymde";

    export function EditorChild({ onAvailable, expose }) {
      const host = useRef(null);
      const [wrapper, setWrapper] = useState(null);
      effect(() => {
        if (!host.current) return;
        const instance = new EasyMDE({ element: host.current });
        setWrapper(instance);
        return () => instance.toTextArea();
      }, []);
      const editor = useMemo(() => { return wrapper?.codemirror; }, [wrapper?.codemirror]);
      ${usage}
      ${extra}
      return <textarea ref={host} />;
    }
  `;

  it.each([
    "effect(() => { if (editor) onAvailable?.(editor); }, [editor, onAvailable]);",
    "const notify = () => { if (editor) onAvailable?.(editor); }; effect(notify, [notify]);",
  ])("refreshes a locally owned projection passed through an effect: %s", (usage) => {
    const sourcePath = writeFixtureFile("src/EditorChild.tsx", sourceFor(usage));
    expect(collectFor(sourcePath, ["no-pass-data-to-parent"])).toBeNull();
  });

  it.each([
    ["effect(() => { if (editor) editor.focus(); }, [editor]);", ""],
    ["const notify = () => onAvailable(editor);", ""],
    ["effect(() => onAvailable(editor), [editor, onAvailable]);", "expose(wrapper);"],
  ])("reuses an ordinary trace when the handoff shape is absent: %s", (usage, extra) => {
    const sourcePath = writeFixtureFile("src/EditorChild.tsx", sourceFor(usage, extra));
    expect(collectFor(sourcePath, ["no-pass-data-to-parent"])).not.toBeNull();
  });
});

describe("no-effect-chain React provider dependencies", () => {
  it("tracks identity updater and paired empty reset inputs through one rule", () => {
    const sourcePath = writeFixtureFile(
      "src/panel.tsx",
      `
import { createElement, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

const Panel = ({ resetKey }) => {
  const [value, setValue] = useState(0);
  const [items, setItems] = useState([]);
  const visibleItems = useMemo(() => items, [items]);
  useEffect(() => {
    setValue((previousValue) => previousValue);
  }, [resetKey]);
  useEffect(() => {
    setItems([]);
  }, [resetKey]);
  return createElement("output", null, value, visibleItems.length);
};

export const paint = (host) => createRoot(host).render(createElement(Panel));
`,
    );

    const trace = collectFor(sourcePath, ["no-effect-chain"]);

    expect(
      trace?.existencePaths.has(fixturePath("src/.react-doctor-unverified-react-import")),
    ).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/node_modules/react-dom.js"))).toBe(true);
  });
});

describe("no-derived-state SDK version dependencies", () => {
  it.each([null, "null", '{"version":"2.34.0"}'])(
    "records and replays installed metadata probes for type-only SDK imports: %s",
    (installedManifest) => {
      writeFixtureFile(
        "package.json",
        JSON.stringify({
          dependencies: { "twilio-video": "^2.34.0" },
        }),
      );
      const sourcePath = writeFixtureFile(
        "src/snapshot.tsx",
        `
import type { Participant } from "twilio-video";
export const readSnapshot = (remote: Participant) => remote.networkQualityLevel;
`,
      );
      const installedPath = fixturePath("node_modules/twilio-video/package.json");
      if (installedManifest !== null) {
        writeFixtureFile("node_modules/twilio-video/package.json", installedManifest);
      }
      const cold = collectFor(sourcePath, ["no-derived-state"]);
      const warm = collectFor(sourcePath, ["no-derived-state"]);
      expect(cold).not.toBeNull();
      expect(cold?.existencePaths.has(installedPath)).toBe(true);
      expect(cold?.contentPaths.has(installedPath)).toBe(true);
      expect(warm).toEqual(cold);
    },
  );
});

describe("no-adjust-state-on-prop-change", () => {
  it("tracks the Vite config and its absent competitors for an imported hook", () => {
    writeFixtureFile(
      "package.json",
      JSON.stringify({
        private: true,
        scripts: { build: "vite build" },
        dependencies: { react: "19.2.3" },
        devDependencies: { vite: "7.3.1", "@vitejs/plugin-react": "4.7.0" },
      }),
    );
    const stockConfig = `
      import { defineConfig } from "vite";
      import react from "@vitejs/plugin-react";
      export default defineConfig({ plugins: [react()] });`;
    const configPath = writeFixtureFile("vite.config.ts", stockConfig);
    const helperPath = writeFixtureFile(
      "src/usePanel.ts",
      `import { useState } from "react";
      export function usePanel(onNotice) {
        const [selection, setSelection] = useState(null);
        const select = (value) => { setSelection(value); };
        const notify = () => { onNotice(); };
        return { selection, select, notify };
      }`,
    );
    const consumer = `import { useEffect, useState } from "react";
      import { usePanel } from "./usePanel";
      export function Panel({ onNotice }) {
        const { selection } = usePanel(onNotice);
        const [draft, setDraft] = useState(false);
        useEffect(() => { setDraft(false); }, [selection]);
        return draft;
      }`;
    const panelPath = writeFixtureFile("src/Panel.tsx", consumer);
    const diagnostics = () => {
      const result = runRule(noAdjustStateOnPropChange, consumer, { filename: panelPath });
      expect(result.parseErrors).toEqual([]);
      return result.diagnostics;
    };
    expect(diagnostics()).toEqual([]);

    const trace = collectFor(panelPath, ["no-adjust-state-on-prop-change"]);
    expect(trace?.contentPaths.has(configPath)).toBe(true);
    expect(trace?.contentPaths.has(helperPath)).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("vite.config.js"))).toBe(true);

    writeFixtureFile(
      "vite.config.ts",
      `import { defineConfig } from "vite";
      export default defineConfig({ resolve: { alias: { "./usePanel": "./alternate" } } });`,
    );
    resetFilesystemCaches();
    expect(diagnostics()).toHaveLength(1);

    writeFixtureFile("vite.config.ts", stockConfig);
    writeFixtureFile("vite.config.js", "export default {};");
    resetFilesystemCaches();
    expect(diagnostics()).toHaveLength(1);
  });
});

describe("collectCrossFileDependencyProbes — driver", () => {
  it("returns null for a rule without a collector (must degrade to unbounded)", () => {
    const appPath = writeFixtureFile("App.tsx", "export const App = () => null;\n");
    expect(collectFor(appPath, ["some-future-cross-file-rule"])).toBeNull();
  });

  it("returns null for a file with a fatal parse error (always re-lint)", () => {
    const appPath = writeFixtureFile("broken.tsx", "const = ;;; <<<\n");
    expect(collectFor(appPath, ["no-barrel-import"])).toBeNull();
  });

  it("collects an empty trace for a file with no cross-file reads", () => {
    const appPath = writeFixtureFile("plain.tsx", "export const Plain = () => <div>ok</div>;\n");
    const trace = collectFor(appPath, [
      "no-barrel-import",
      "no-mutating-reducer-state",
      "nextjs-missing-metadata",
      "nextjs-no-use-search-params-without-suspense",
    ]);
    expect(trace).not.toBeNull();
    expect(trace?.contentPaths.size).toBe(0);
    expect(trace?.existencePaths.size).toBe(0);
  });
});

describe("no-effect-chain collector", () => {
  const mountedEffect = `
    import { useEffect as afterCommit, useState } from "react";
    export function Panel({ visible }) {
      const [ready, setReady] = useState(true);
      afterCommit(() => {
        if (!visible && !ready) {
          setReady(true);
        }
      }, [visible, ready]);
      return <output>{String(ready)}</output>;
    }
    export default Panel;
  `;

  it("keeps a potential caller-dependent effect fresh", () => {
    const file = writeFixtureFile("Panel.tsx", mountedEffect);
    expect(collectFor(file, ["no-effect-chain"])).toBeNull();
  });

  it.each([
    [
      "an effect in a locally analyzed component",
      mountedEffect.replace("export default Panel;", ""),
    ],
    [
      "an effect whose first condition is local",
      mountedEffect.replace("!visible && !ready", "!ready && !visible"),
    ],
  ])("collects no cross-file inputs for %s", (_name, source) => {
    const file = writeFixtureFile("Panel.tsx", source);
    const trace = collectFor(file, ["no-effect-chain"]);
    expect(trace).not.toBeNull();
    expect(trace?.contentPaths.size).toBe(0);
    expect(trace?.existencePaths.size).toBe(0);
  });
});

describe("no-derived-useState dependency collector", () => {
  it("records type-only record domains, input providers, and alias resolution probes on cached collections", () => {
    const config = writeFixtureFile(
      "tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          baseUrl: ".",
          paths: { "@/*": ["src/*"] },
        },
      }),
    );
    const domain = writeFixtureFile(
      "src/domain/index.ts",
      "export interface Entity {slug:string;label:string}",
    );
    const input = writeFixtureFile(
      "src/input.tsx",
      "export const Field=({...props})=><input {...props}/>;",
    );
    const app = writeFixtureFile(
      "src/App.tsx",
      "import type {Entity} from '@/domain';import {Field} from './input';export const App=()=>null;",
    );
    const first = collectFor(app, ["no-derived-useState"]);
    const cached = collectFor(app, ["no-derived-useState"]);
    for (const trace of [first, cached]) {
      expect(trace).not.toBeNull();
      expect(trace?.contentPaths.has(config)).toBe(true);
      expect(trace?.contentPaths.has(domain)).toBe(true);
      expect(trace?.contentPaths.has(input)).toBe(true);
      expect(trace?.existencePaths.has(fixturePath("src/domain.ts"))).toBe(true);
      expect(trace?.existencePaths.has(fixturePath("src/domain.tsx"))).toBe(true);
    }
    expect([...(cached?.contentPaths ?? [])].sort()).toEqual(
      [...(first?.contentPaths ?? [])].sort(),
    );
    expect([...(cached?.existencePaths ?? [])].sort()).toEqual(
      [...(first?.existencePaths ?? [])].sort(),
    );
  });

  it("records an absent record provider so adding it invalidates the verdict", () => {
    const app = writeFixtureFile(
      "src/App.tsx",
      "import type {Entity} from './missing-domain';export const App=()=>null;",
    );
    const trace = collectFor(app, ["no-derived-useState"]);
    expect(trace).not.toBeNull();
    expect(trace?.existencePaths.has(fixturePath("src/missing-domain.ts"))).toBe(true);
  });

  it("records a controlled wrapper reached through a re-export", () => {
    const input = writeFixtureFile(
      "src/input.tsx",
      "export const Field=({...props})=><textarea {...props}/>;",
    );
    const barrel = writeFixtureFile("src/controls.ts", "export {Field} from './input';");
    const app = writeFixtureFile(
      "src/App.tsx",
      "import {Field} from './controls';export const App=()=>null;",
    );
    const trace = collectFor(app, ["no-derived-useState"]);
    expect(trace?.contentPaths.has(barrel)).toBe(true);
    expect(trace?.contentPaths.has(input)).toBe(true);
  });
});

describe("exhaustive-deps local ref provider collector", () => {
  it("tracks ancestor provider configuration for aliased named hook imports", () => {
    const workspacePath = writeFixtureFile("pnpm-workspace.yaml", 'packages:\n  - "packages/*"\n');
    const packagePath = writeFixtureFile(
      "packages/panel/package.json",
      JSON.stringify({ dependencies: { react: "19.2.3" } }),
    );
    const componentPath = writeFixtureFile(
      "packages/panel/Panel.tsx",
      'import { useRef as ref, useCallback as callback } from "react"; export const Panel = () => null;',
    );

    const trace = collectFor(componentPath, ["exhaustive-deps"]);

    expect(trace?.contentPaths.has(packagePath)).toBe(true);
    expect(trace?.contentPaths.has(workspacePath)).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("vite.config.ts"))).toBe(true);
    expect(collectFor(componentPath, ["exhaustive-deps"])).toEqual(trace);
  });

  it("skips ref provider probes when the required imports are absent", () => {
    writeFixtureFile("package.json", JSON.stringify({ dependencies: { react: "19.2.3" } }));
    const componentPath = writeFixtureFile(
      "Panel.tsx",
      'import { useEffect } from "react"; export const Panel = () => null;',
    );

    const trace = collectFor(componentPath, ["exhaustive-deps"]);

    expect(trace?.existencePaths.has(fixturePath("vite.config.ts"))).toBe(false);
  });
});

describe("async-await-in-loop collector", () => {
  it("records the selected timer helper and absent competing resolution paths", () => {
    const providerPath = writeFixtureFile(
      "scheduler/index.ts",
      "export async function timeout(delay = 0) { await new Promise((resolve) => { setTimeout(() => resolve(), delay); }); }",
    );
    const sourcePath = writeFixtureFile(
      "filter.ts",
      'import { timeout as pause } from "./scheduler"; export async function run(rows) { for (const row of rows) { consume(row); await pause(); } }',
    );
    const trace = collectFor(sourcePath, ["async-await-in-loop"]);
    expect(trace?.contentPaths.has(providerPath)).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("scheduler.ts"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("scheduler/index.js"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("scheduler/package.json"))).toBe(true);
  });

  it("keeps absence probes when a provider does not exist", () => {
    const sourcePath = writeFixtureFile(
      "filter.ts",
      'import { timeout } from "./missing"; export async function run() { await timeout(); }',
    );
    const trace = collectFor(sourcePath, ["async-await-in-loop"]);
    expect(trace?.contentPaths.size).toBe(0);
    expect(trace?.existencePaths.has(fixturePath("missing.ts"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("missing/index.ts"))).toBe(true);
  });
});

describe("no-chain-state-updates collector", () => {
  it("bypasses the cache for a callback passed to an imported context timer", () => {
    const path = writeFixtureFile(
      "WithContextTimer.tsx",
      `
      import { useSchedule } from "./schedule";
      function Widget() {
        const { setTimeout: later } = useSchedule();
        later(() => updateValue());
        return null;
      }
    `,
    );
    expect(collectFor(path, ["no-chain-state-updates"])).toBeNull();
  });

  it("keeps a scheduler from a default export object eligible for the file cache", () => {
    const filePath = writeFixtureFile(
      "WithSchedulerObject.tsx",
      `
      import schedulers from "./schedulers";
      const { useSchedule } = schedulers;
      const { setTimeout: later } = useSchedule();
      later(() => updateValue());
    `,
    );
    expect(collectFor(filePath, ["no-chain-state-updates"])).not.toBeNull();
  });

  it("keeps a local scheduler eligible for the file cache", () => {
    const path = writeFixtureFile(
      "WithLocalScheduler.tsx",
      `
      import { helper } from "./schedule";
      const { setTimeout: later } = { setTimeout: helper };
      later(() => updateValue());
    `,
    );
    const trace = collectFor(path, ["no-chain-state-updates"]);
    expect(trace).not.toBeNull();
    expect(trace?.contentPaths.size).toBe(0);
    expect(trace?.existencePaths.has(fixturePath("schedule.ts"))).toBe(true);
  });
});

describe("no-pass-live-state-to-parent Vite keyboard collector", () => {
  it("records the absent build config and keeps configured effects fresh", () => {
    const component = writeFixtureFile(
      "packages/ui/src/hooks.ts",
      'import { useEffect } from "react"; export const usePicker = () => useEffect(() => {}, []);',
    );
    const rules = ["no-pass-live-state-to-parent"];
    const trace = collectFor(component, rules);
    expect(trace?.existencePaths.has(fixturePath("packages/ui/vite.config.mts"))).toBe(true);
    writeFixtureFile("packages/ui/vite.config.mts", "export default {};");
    expect(collectFor(component, rules)).toBeNull();
  });
});

describe("exhaustive-deps TSup collector", () => {
  it.each([
    'import { useMemo as memo } from "react";',
    String.raw`import { useM\u0065mo as memo } from "react";`,
  ])("records the missing TSup config for %s", (importSource) => {
    const component = writeFixtureFile(
      "src/components/Panel.tsx",
      `${importSource}\nexport const Panel = () => memo(() => <main />, []);`,
    );

    const trace = collectFor(component, ["exhaustive-deps"]);
    expect(trace?.existencePaths.has(fixturePath("tsup.config.ts"))).toBe(true);

    writeFixtureFile("tsup.config.ts", "export default {};");
    expect(collectFor(component, ["exhaustive-deps"])).toBeNull();
  });

  it("keeps source without a memo eligible for replay", () => {
    writeFixtureFile("tsup.config.ts", "export default {};");
    const component = writeFixtureFile("src/Panel.tsx", "export const Panel = () => <main />;");

    expect(collectFor(component, ["exhaustive-deps"])).not.toBeNull();
  });
});

describe("no-hydration-branch-on-browser-global collector", () => {
  it("records both imported helpers and the nearest manifest", () => {
    const manifestPath = writeFixtureFile(
      "package.json",
      JSON.stringify({ dependencies: { react: "19.1.0" } }),
    );
    const helperPath = writeFixtureFile(
      "src/environment.ts",
      `export const isBrowser = () => typeof window !== "undefined";\n`,
    );
    const componentPath = writeFixtureFile(
      "src/App.tsx",
      `import { isBrowser } from "./environment";\nexport const App = () => isBrowser() ? <main /> : null;\n`,
    );

    const trace = collectFor(componentPath, ["no-hydration-branch-on-browser-global"]);

    expect(trace?.contentPaths.has(manifestPath)).toBe(true);
    expect(trace?.contentPaths.has(helperPath)).toBe(true);
  });
});

describe("effect-needs-cleanup provider dependency collection", () => {
  it("tracks the same compiler and provider probes for a local native host alias", () => {
    const config = writeFixtureFile("tsconfig.json", '{"compilerOptions":{"jsx":"react-jsx"}}');
    const packageManifest = writeFixtureFile(
      "package.json",
      '{"dependencies":{"react":"19.2.3","react-dom":"19.2.3"}}',
    );
    const source = `import { useCallback, useRef } from "react";
      function Panel() {
        const attached = useRef(null);
        const onScroll = () => {};
        const bind = useCallback((node) => {
          if (node) {
            attached.current = node;
            node.addEventListener("scroll", onScroll);
          } else if (attached.current) {
            attached.current.removeEventListener("scroll", onScroll);
          }
        }, [onScroll]);
        return <div ref={bind} />;
      }
      export function App() { return <Panel />; }`;
    const filename = "src/Panel.tsx";
    const direct = writeFixtureFile(filename, source);
    const directTrace = collectFor(direct, ["effect-needs-cleanup"]);
    expect(directTrace?.contentPaths.has(config)).toBe(true);
    expect(directTrace?.contentPaths.has(packageManifest)).toBe(true);
    expect(directTrace?.existencePaths.has(fixturePath("vite.config.ts"))).toBe(true);
    const alias = writeFixtureFile(
      filename,
      source.replace("return <div", 'const Host = "div"; return <Host'),
    );
    expect(collectFor(alias, ["effect-needs-cleanup"])).toEqual(directTrace);
  });

  it("refreshes DotLottie provider decisions when the focal file is cached", () => {
    const consumer = writeFixtureFile(
      "Playback.tsx",
      'import { DotLottieReact } from "@lottiefiles/dotlottie-react";',
    );
    const unrelated = writeFixtureFile("Other.ts", "export const progress = 0;");
    expect(collectFor(consumer, ["effect-needs-cleanup"])).toBeNull();
    expect(collectFor(unrelated, ["effect-needs-cleanup"])).not.toBeNull();
  });
});

describe("no-array-index-as-key collector", () => {
  it("keeps map runtime configuration probes when literal reduction selects an unknown JSX dialect", () => {
    writeFixtureFile("tsconfig.json", JSON.stringify({ extends: "./missing-config.json" }));
    const view = writeFixtureFile(
      "App.tsx",
      `
        export const MapLegend = () => ["alpha"].map((tone, index) => <span key={index}>{tone}</span>);
        export function ReduceLegend() {
          return ["alpha"].reduce((items, tone, index) => {
            items.push(<span key={index}>{tone}</span>);
            return items;
          }, []);
        }
      `,
    );
    const traces = [
      collectFor(view, ["no-array-index-as-key"]),
      collectFor(view, ["no-array-index-as-key"]),
    ];
    for (const trace of traces) {
      expect(trace?.existencePaths.has(fixturePath("vite.config.ts"))).toBe(true);
    }
    expect(traces[1]).toEqual(traces[0]);
  });

  it("only bypasses replay for files that might use the cross-file Embla proof", () => {
    const source = writeFixtureFile("src/Rows.tsx", "export const labels = ['a', 'b'];");
    const focal = writeFixtureFile(
      "src/Dots.tsx",
      'import useCarousel from "embla-carousel-react";',
    );
    expect(collectFor(source, ["no-array-index-as-key"])).not.toBeNull();
    expect(collectFor(focal, ["no-array-index-as-key"])).toBeNull();
  });
});

describe("no-barrel-import collector", () => {
  const setupBarrelFixture = (): string => {
    writeFixtureFile("src/components/Button.tsx", "export const Button = () => null;\n");
    writeFixtureFile("src/components/index.ts", "export { Button } from './Button';\n");
    writeFixtureFile("src/unrelated.tsx", "export const Unrelated = () => null;\n");
    return writeFixtureFile(
      "src/App.tsx",
      `import { Button } from "./components";\nexport const App = () => <Button />;\n`,
    );
  };

  it("records the barrel, its export target, and the resolution candidates", () => {
    const appPath = setupBarrelFixture();
    const trace = collectFor(appPath, ["no-barrel-import"]);
    expect(trace).not.toBeNull();
    // The barrel's content is read; a NAMED re-export target is only
    // resolved (existence) — the rule never reads its content.
    expect(trace?.contentPaths.has(fixturePath("src/components/index.ts"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/components/Button.tsx"))).toBe(true);
    // The extension candidates probed (and absent) BEFORE the directory
    // resolution — a file appearing at one of them shadows the barrel.
    expect(trace?.existencePaths.has(fixturePath("src/components.ts"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/components.tsx"))).toBe(true);
    // An unrelated sibling is NOT a dependency.
    expect(trace?.contentPaths.has(fixturePath("src/unrelated.tsx"))).toBe(false);
    expect(trace?.existencePaths.has(fixturePath("src/unrelated.tsx"))).toBe(false);
  });

  it("reads star-export targets' content (the name lookup goes through them)", () => {
    writeFixtureFile("src/components/Button.tsx", "export const Button = () => null;\n");
    writeFixtureFile("src/components/index.ts", "export * from './Button';\n");
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { Button } from "./components";\nexport const App = () => <Button />;\n`,
    );
    const trace = collectFor(appPath, ["no-barrel-import"]);
    expect(trace?.contentPaths.has(fixturePath("src/components/Button.tsx"))).toBe(true);
  });

  it("records no probes for bare-module and side-effect-only imports", () => {
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import * as React from "react";\nimport "./styles.css";\nexport const App = () => null;\n`,
    );
    const trace = collectFor(appPath, ["no-barrel-import"]);
    expect(trace?.contentPaths.size).toBe(0);
    expect(trace?.existencePaths.size).toBe(0);
  });

  it("records no probes for type-only relative imports (mirrors the rule)", () => {
    writeFixtureFile("src/types/index.ts", "export type { Props } from './props';\n");
    writeFixtureFile("src/types/props.ts", "export interface Props { id: string }\n");
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import type { Props } from "./types";\nexport const App = (props: Props) => null;\n`,
    );
    const trace = collectFor(appPath, ["no-barrel-import"]);
    expect(trace?.contentPaths.size).toBe(0);
    expect(trace?.existencePaths.size).toBe(0);
  });
});

describe("no-mutating-reducer-state collector", () => {
  it("resolves import targets only when the file can reference useReducer", () => {
    writeFixtureFile("src/reducer.ts", "export const reducer = (state) => state;\n");
    const withHook = writeFixtureFile(
      "src/Store.tsx",
      `import { useReducer } from "react";\nimport { reducer } from "./reducer";\nexport const useStore = () => useReducer(reducer, {});\n`,
    );
    const withoutHook = writeFixtureFile(
      "src/Plain.tsx",
      `import { reducer } from "./reducer";\nexport const usePlain = () => reducer({});\n`,
    );

    const gatedInTrace = collectFor(withHook, ["no-mutating-reducer-state"]);
    expect(gatedInTrace?.contentPaths.has(fixturePath("src/reducer.ts"))).toBe(true);

    const gatedOutTrace = collectFor(withoutHook, ["no-mutating-reducer-state"]);
    expect(gatedOutTrace?.contentPaths.size).toBe(0);
    expect(gatedOutTrace?.existencePaths.size).toBe(0);
  });

  it("resolves only the imports actually passed to useReducer", () => {
    writeFixtureFile("src/reducer.ts", "export const reducer = (state) => state;\n");
    writeFixtureFile("src/helper.ts", "export const helper = () => 1;\n");
    const storePath = writeFixtureFile(
      "src/Store.tsx",
      `import { useReducer } from "react";\nimport { reducer } from "./reducer";\nimport { helper } from "./helper";\nexport const useStore = () => useReducer(reducer, helper());\n`,
    );
    const trace = collectFor(storePath, ["no-mutating-reducer-state"]);
    expect(trace?.contentPaths.has(fixturePath("src/reducer.ts"))).toBe(true);
    // Imported but never a reducer argument — the rule never follows it.
    expect(trace?.contentPaths.has(fixturePath("src/helper.ts"))).toBe(false);
  });

  it("records the tsconfig chain for alias-imported reducers on EVERY collection", () => {
    writeFixtureFile("tsconfig.json", `{ "extends": "./tsconfig.base.json" }\n`);
    writeFixtureFile(
      "tsconfig.base.json",
      `{ "compilerOptions": { "baseUrl": ".", "paths": { "@app/*": ["src/*"] } } }\n`,
    );
    writeFixtureFile("src/reducer.ts", "export const reducer = (state) => state;\n");
    const storeSource = (label: string): string =>
      `import { useReducer } from "react";\nimport { reducer } from "@app/reducer";\nexport const use${label} = () => useReducer(reducer, {});\n`;
    const firstPath = writeFixtureFile("src/StoreA.tsx", storeSource("A"));
    const secondPath = writeFixtureFile("src/StoreB.tsx", storeSource("B"));

    const chainPaths = [fixturePath("tsconfig.json"), fixturePath("tsconfig.base.json")];
    const firstTrace = collectFor(firstPath, ["no-mutating-reducer-state"]);
    for (const chainPath of chainPaths) {
      expect(firstTrace?.contentPaths.has(chainPath)).toBe(true);
    }
    expect(firstTrace?.contentPaths.has(fixturePath("src/reducer.ts"))).toBe(true);
    // The second file resolves through the now-MEMOIZED tsconfig loader —
    // the memo hit must replay the chain's probes, not swallow them.
    const secondTrace = collectFor(secondPath, ["no-mutating-reducer-state"]);
    for (const chainPath of chainPaths) {
      expect(secondTrace?.contentPaths.has(chainPath)).toBe(true);
    }
    expect(secondTrace?.contentPaths.has(fixturePath("src/reducer.ts"))).toBe(true);
  });

  it("keeps the gate open for unicode-escaped identifiers (soundness fallback)", () => {
    writeFixtureFile("src/reducer.ts", "export const reducer = (state) => state;\n");
    // The fixture spells the property as `React.useReducer` — the raw
    // text never contains "useReducer", only the cooked identifier does.
    const escapedHook = writeFixtureFile(
      "src/Escaped.tsx",
      `import * as React from "react";\nimport { reducer } from "./reducer";\nexport const useStore = () => React.\\u0075seReducer(reducer, {});\n`,
    );
    const trace = collectFor(escapedHook, ["no-mutating-reducer-state"]);
    expect(trace?.contentPaths.has(fixturePath("src/reducer.ts"))).toBe(true);
  });
});

it("tracks the imported handler provider and its unresolved React remap", () => {
  const callerConfig = writeFixtureFile(
    "tsconfig.json",
    '{"compilerOptions":{"paths":{"~/*":["./hooks/*"]}}}',
  );
  const providerConfig = writeFixtureFile(
    "hooks/tsconfig.json",
    '{"compilerOptions":{"paths":{"react":["./local-react"]}}}',
  );
  const provider = writeFixtureFile("hooks/selection.ts", "export const useSelection = () => ({})");
  const unrelated = writeFixtureFile("view/unused.ts", "export const unused = () => null;");
  const consumer = writeFixtureFile(
    "view/View.tsx",
    'import { useSelection as useLocalSelection } from "~/selection"; import { unused } from "./unused";',
  );
  const trace = collectFor(consumer, ["advanced-event-handler-refs"]);

  expect(trace?.contentPaths.has(callerConfig)).toBe(true);
  expect(trace?.contentPaths.has(providerConfig)).toBe(true);
  expect(trace?.contentPaths.has(provider)).toBe(true);
  expect(trace?.existencePaths.has(fixturePath("hooks/local-react.ts"))).toBe(true);
  expect(trace?.contentPaths.has(unrelated)).toBe(false);
});

describe("no-array-index-as-key external store collector", () => {
  it("records the existing and possible nearer importing manifests on warm reads", () => {
    const manifest = writeFixtureFile("package.json", '{"name":"fixture"}');
    const file = writeFixtureFile(
      "src/Root.tsx",
      'import { useSyncExternalStore } from "use-sync-external-store/shim";',
    );
    const nearerManifest = fixturePath("src/package.json");

    collectFor(file, ["no-array-index-as-key"]);
    const warm = collectFor(file, ["no-array-index-as-key"]);
    expect(warm?.contentPaths.has(manifest)).toBe(true);
    expect(warm?.existencePaths.has(nearerManifest)).toBe(true);

    writeFixtureFile("src/package.json", '{"name":"browser","browser":{"react":"./react.js"}}');
    resetManifestCaches();
    const changed = collectFor(file, ["no-array-index-as-key"]);
    expect(changed?.contentPaths.has(nearerManifest)).toBe(true);
    expect(changed?.contentPaths.has(manifest)).toBe(false);
  });

  it("records compiler configuration and nearer shim package candidates", () => {
    writeFixtureFile("package.json", '{"name":"fixture"}');
    const file = writeFixtureFile(
      "src/Root.tsx",
      'import { useSyncExternalStore } from "use-sync-external-store/shim";',
    );
    const config = fixturePath("next.config.mjs");
    const missingShim = path.join(
      path.dirname(fs.realpathSync(file)),
      "node_modules",
      "use-sync-external-store",
    );

    const trace = collectFor(file, ["no-array-index-as-key"]);
    expect(trace?.existencePaths.has(config)).toBe(true);
    expect(trace?.existencePaths.has(missingShim)).toBe(true);
    expect(trace?.realpathPaths.has(normalizeFilename(file))).toBe(true);
    expect(trace?.realpathPaths.has(missingShim)).toBe(true);

    writeFixtureFile(
      "next.config.mjs",
      'export default { turbopack: { resolveAlias: { "use-sync-external-store/shim": "./local" } } };',
    );
    const after = collectFor(file, ["no-array-index-as-key"]);
    expect(after?.contentPaths.has(config)).toBe(true);
  });
});

describe("effect value helper collectors", () => {
  const affectedRuleIds = [
    "client-passive-event-listeners",
    "effect-needs-cleanup",
    "effect-listener-cleanup-reference-mismatch",
    "no-adjust-state-on-prop-change",
    "no-derived-state",
    "no-derived-state-effect",
    "no-event-handler",
    "no-initialize-state",
    "no-reset-all-state-on-prop-change",
  ];

  describe.each([
    { label: "existing affected rules", ruleIds: affectedRuleIds },
    { label: "no-chain-state-updates alone", ruleIds: ["no-chain-state-updates"] },
  ])("$label", ({ ruleIds }) => {
    it("records imported helper content for every affected rule and replays cached parse probes", () => {
      writeFixtureFile(
        "src/derive-visible.ts",
        "export const deriveVisible = (items) => items.filter((item) => item.visible);\n",
      );
      const appPath = writeFixtureFile(
        "src/App.tsx",
        `import { deriveVisible as selectVisible } from "./derive-visible";
export const App = ({ items }) => {
  const [visible, setVisible] = useState([]);
  useEffect(() => setVisible(selectVisible(items)), [items]);
  return visible.length;
};\n`,
      );
      const firstTrace = collectFor(appPath, ruleIds);
      const repeatTrace = collectFor(appPath, ruleIds);
      for (const trace of [firstTrace, repeatTrace]) {
        expect(trace?.contentPaths.has(fixturePath("src/derive-visible.ts"))).toBe(true);
      }
    });

    it("records alias manifests and every renamed re-export target on cached collections", () => {
      writeFixtureFile("tsconfig.json", `{ "extends": "./tsconfig.base.json" }\n`);
      writeFixtureFile(
        "tsconfig.base.json",
        `{ "compilerOptions": { "baseUrl": ".", "paths": { "@helpers": ["src/index"] } } }\n`,
      );
      writeFixtureFile(
        "src/derive-visible.ts",
        "export const internalVisible = (items) => items.filter((item) => item.visible);\n",
      );
      writeFixtureFile(
        "src/index.ts",
        `export { internalVisible as deriveVisible } from "./derive-visible";\n`,
      );
      const appPath = writeFixtureFile(
        "src/App.tsx",
        `import { deriveVisible } from "@helpers";
export const App = ({ items }) => {
  const [visible, setVisible] = useState([]);
  useEffect(() => setVisible(deriveVisible(items)), [items]);
  return visible.length;
};\n`,
      );
      const expectedContentPaths = [
        fixturePath("tsconfig.json"),
        fixturePath("tsconfig.base.json"),
        fixturePath("src/index.ts"),
        fixturePath("src/derive-visible.ts"),
      ];
      for (const trace of [collectFor(appPath, ruleIds), collectFor(appPath, ruleIds)]) {
        for (const expectedPath of expectedContentPaths) {
          expect(trace?.contentPaths.has(expectedPath)).toBe(true);
        }
      }
    });

    it("refreshes export resolutions after scan caches reset", () => {
      writeFixtureFile("src/old.ts", "export const deriveVisible = (items) => items;\n");
      writeFixtureFile("src/index.ts", `export { deriveVisible } from "./old";\n`);
      const appPath = writeFixtureFile(
        "src/App.tsx",
        `import { deriveVisible } from "./index";
export const App = ({ items }) => {
  useEffect(() => deriveVisible(items), [items]);
  return null;
};\n`,
      );

      const firstTrace = collectFor(appPath, ruleIds);
      expect(firstTrace?.contentPaths.has(fixturePath("src/old.ts"))).toBe(true);

      writeFixtureFile(
        "src/fresh-target.ts",
        "export const deriveVisible = (items) => items.filter(Boolean);\n",
      );
      writeFixtureFile("src/index.ts", `export { deriveVisible } from "./fresh-target";\n`);

      const cachedTrace = collectFor(appPath, ruleIds);
      expect(cachedTrace).toEqual(firstTrace);

      resetCrossFileExportCaches();
      const refreshedTrace = collectFor(appPath, ruleIds);
      expect(refreshedTrace?.contentPaths.has(fixturePath("src/fresh-target.ts"))).toBe(true);
      expect(refreshedTrace?.contentPaths.has(fixturePath("src/old.ts"))).toBe(false);
    });
  });
});

describe("no-side-effect-in-state-updater-function collector", () => {
  it("records a relative consumer's own React redirect and resolver inputs", () => {
    writeFixtureFile(
      "src/gate/use-gate.ts",
      'import { useEffect } from "react"; export const useGate = (ref) => useEffect(() => {}, [ref]);',
    );
    writeFixtureFile(
      "src/gate/tsconfig.json",
      '{"compilerOptions":{"baseUrl":".","paths":{"react":["./react-adapter.ts"]}}}',
    );
    writeFixtureFile("src/gate/react-adapter.ts", "export const useEffect = (...args) => args;");
    const appPath = writeFixtureFile(
      "src/App.tsx",
      'import { useState } from "react"; import { useGate } from "./gate/use-gate"; export const App = () => { const [value, setValue] = useState(0); const gate = useGate(value); setValue(previous => gate(previous)); return null; };',
    );
    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    expect(trace?.existencePaths.has(fixturePath("src/gate/use-gate.js"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/gate/use-gate.web.ts"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/gate/tsconfig.json"))).toBe(true);
    expect(
      trace?.contentPaths.has(fixturePath("src/gate/react-adapter.ts")) ||
        trace?.existencePaths.has(fixturePath("src/gate/react-adapter.ts")),
    ).toBe(true);
  });

  it("records an imported Day.js wrapper and its alias configuration", () => {
    writeFixtureFile("jsconfig.json", `{ "compilerOptions": { "baseUrl": "src" } }\n`);
    writeFixtureFile("src/utils/dayjs.ts", `import dayjs from "dayjs"; export default dayjs;\n`);
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import dayjs from "utils/dayjs";
const App = () => {
  const [, setDate] = useState({ selectedMonth: dayjs() });
  setDate((previous) => ({
    ...previous,
    selectedMonth: previous.selectedMonth.add(1, "month"),
  }));
};\n`,
    );
    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    expect(trace?.contentPaths.has(fixturePath("jsconfig.json"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/utils/dayjs.ts"))).toBe(true);
  });

  it.each([
    `import "./configure";`,
    `import * as configuration from "./configure"; void configuration;`,
    `export { marker } from "./configure";`,
    `export * from "./configure";`,
    `export * as configuration from "./configure";`,
  ])("records runtime Day.js configuration reached through %s", (dependencyStatement) => {
    writeFixtureFile(
      "src/utils/configure.ts",
      `import dayjs from "dayjs"; import badMutable from "dayjs/plugin/badMutable"; dayjs.extend(badMutable); export const marker = 1;\n`,
    );
    writeFixtureFile(
      "src/utils/dayjs.ts",
      `${dependencyStatement}\nimport dayjs from "dayjs"; export default dayjs;\n`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import dayjs from "./utils/dayjs";
const App = () => {
  const [, setDate] = useState(dayjs());
  setDate((previous) => previous.add(1, "month"));
};\n`,
    );
    const firstTrace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    const cachedTrace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    for (const trace of [firstTrace, cachedTrace]) {
      expect(trace?.contentPaths.has(fixturePath("src/utils/configure.ts"))).toBe(true);
    }
  });

  it("records the full configuration depth from the deepest Day.js wrapper", () => {
    for (
      let configurationIndex = 1;
      configurationIndex < CROSS_FILE_BARREL_FOLLOW_DEPTH;
      configurationIndex++
    ) {
      writeFixtureFile(
        `src/utils/configure-${configurationIndex}.ts`,
        `import "./configure-${configurationIndex + 1}";\nexport const marker = ${configurationIndex};\n`,
      );
    }
    writeFixtureFile(
      `src/utils/configure-${CROSS_FILE_BARREL_FOLLOW_DEPTH}.ts`,
      `import "./configure-beyond-proof"; import "./missing-beyond-proof"; import dayjs from "dayjs"; import badMutable from "dayjs/plugin/badMutable"; dayjs.extend(badMutable);\n`,
    );
    writeFixtureFile(
      "src/utils/configure-beyond-proof.ts",
      `import dayjs from "dayjs"; import badMutable from "dayjs/plugin/badMutable"; dayjs.extend(badMutable);\n`,
    );
    for (let wrapperIndex = CROSS_FILE_BARREL_FOLLOW_DEPTH; wrapperIndex >= 1; wrapperIndex--) {
      const importSource =
        wrapperIndex === CROSS_FILE_BARREL_FOLLOW_DEPTH ? "dayjs" : `./wrapper-${wrapperIndex + 1}`;
      const configurationImport =
        wrapperIndex === CROSS_FILE_BARREL_FOLLOW_DEPTH ? `import "./configure-1";` : "";
      writeFixtureFile(
        `src/utils/wrapper-${wrapperIndex}.ts`,
        `${configurationImport}\nimport dayjs from "${importSource}"; export default dayjs;\n`,
      );
    }
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import dayjs from "./utils/wrapper-1";
const App = () => {
  const [, setDate] = useState(dayjs());
  setDate((previous) => previous.add(1, "month"));
};\n`,
    );

    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);

    expect(
      trace?.contentPaths.has(
        fixturePath(`src/utils/configure-${CROSS_FILE_BARREL_FOLLOW_DEPTH}.ts`),
      ),
    ).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/utils/configure-beyond-proof.ts"))).toBe(false);
    expect(trace?.existencePaths.has(fixturePath("src/utils/configure-beyond-proof.ts"))).toBe(
      true,
    );
    expect(trace?.existencePaths.has(fixturePath("src/utils/missing-beyond-proof.ts"))).toBe(true);
  });

  it("revisits a dependency reached later through a shallower path", () => {
    for (
      let dependencyIndex = 1;
      dependencyIndex < DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH;
      dependencyIndex += 1
    ) {
      const nextImport =
        dependencyIndex === DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH - 1
          ? ""
          : `import "./dependency-${dependencyIndex + 1}";`;
      writeFixtureFile(
        `src/dependency-${dependencyIndex}.ts`,
        `${nextImport}\nexport const marker = ${dependencyIndex};\n`,
      );
    }
    writeFixtureFile("src/shared.ts", `import "./dependency-1";\n`);
    writeFixtureFile("src/long-2.ts", `import "./shared";\n`);
    writeFixtureFile("src/long-1.ts", `import "./long-2";\n`);
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import "./long-1"; import "./shared"; const App=()=>{const[,setDate]=useState(dayjs());setDate(previous=>previous.add(1,"month"))};\n`,
    );

    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);

    expect(
      trace?.contentPaths.has(
        fixturePath(`src/dependency-${DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH - 1}.ts`),
      ),
    ).toBe(true);
  });

  it("visits a reconvergent Day.js dependency graph without enumerating every path", () => {
    for (let depth = 1; depth <= DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH; depth += 1) {
      for (let fileIndex = 0; fileIndex < DAYJS_DEPENDENCY_DAG_WIDTH; fileIndex += 1) {
        const imports =
          depth === DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH
            ? ""
            : Array.from(
                { length: DAYJS_DEPENDENCY_DAG_WIDTH },
                (_unusedValue, dependencyIndex) =>
                  `import "./layer-${depth + 1}-${dependencyIndex}";`,
              ).join("\n");
        writeFixtureFile(
          `src/layer-${depth}-${fileIndex}.ts`,
          `${imports}\nexport const marker = ${depth + fileIndex};\n`,
        );
      }
    }
    const rootImports = Array.from(
      { length: DAYJS_DEPENDENCY_DAG_WIDTH },
      (_unusedValue, dependencyIndex) => `import "./layer-1-${dependencyIndex}";`,
    ).join("\n");
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `${rootImports}\nconst App=()=>{const[,setDate]=useState(dayjs());setDate(previous=>previous.add(1,"month"))};\n`,
    );

    const startedAt = performance.now();
    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    const durationMs = performance.now() - startedAt;

    for (let fileIndex = 0; fileIndex < DAYJS_DEPENDENCY_DAG_WIDTH; fileIndex += 1) {
      expect(
        trace?.contentPaths.has(
          fixturePath(`src/layer-${DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH}-${fileIndex}.ts`),
        ),
      ).toBe(true);
    }
    expect(durationMs).toBeLessThan(DAYJS_DEPENDENCY_DAG_MAX_ANALYSIS_DURATION_MS);
  });

  it("does not traverse type-only Day.js configuration edges", () => {
    writeFixtureFile("src/utils/configure.ts", `export interface Configuration {}\n`);
    writeFixtureFile(
      "src/utils/dayjs.ts",
      `export type { Configuration } from "./configure"; import dayjs from "dayjs"; export default dayjs;\n`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import dayjs from "./utils/dayjs";
const App = () => {
  const [, setDate] = useState(dayjs());
  setDate((previous) => previous.add(1, "month"));
};\n`,
    );
    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    expect(trace?.contentPaths.has(fixturePath("src/utils/configure.ts"))).toBe(false);
  });

  it("does not traverse runtime imports when no Day.js immutable method can run", () => {
    writeFixtureFile("src/utils/configure.ts", `export const marker = 1;\n`);
    writeFixtureFile(
      "src/utils/dayjs.ts",
      `import "./configure"; import dayjs from "dayjs"; export default dayjs;\n`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import dayjs from "./utils/dayjs"; export const selectedMonth = dayjs();\n`,
    );
    const trace = collectFor(appPath, ["no-side-effect-in-state-updater-function"]);
    expect(trace?.contentPaths.has(fixturePath("src/utils/configure.ts"))).toBe(false);
  });
});

describe("forwarded Hook dependency collectors", () => {
  const affectedRuleIds = ["exhaustive-deps", "rerender-memo-with-default-value"];

  it("records direct and nested imported Hook modules for every affected rule", () => {
    writeFixtureFile(
      "src/use-inner.ts",
      `import { useEffect } from "react";\nexport const useInner = (dependencies) => useEffect(() => {}, dependencies);\n`,
    );
    writeFixtureFile(
      "src/use-outer.ts",
      `import { useInner } from "./use-inner";\nexport const useOuter = (dependencies) => useInner(dependencies);\n`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { useOuter } from "./use-outer";\nexport const App = () => { useOuter([]); return null; };\n`,
    );

    const trace = collectFor(appPath, affectedRuleIds);
    expect(trace?.contentPaths.has(fixturePath("src/use-outer.ts"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/use-inner.ts"))).toBe(true);
  });

  it("records conditional imported Hook aliases used by a reached module", () => {
    writeFixtureFile(
      "src/use-isomorphic-layout-effect.ts",
      `import { useEffect, useLayoutEffect } from "react";\nexport const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;\n`,
    );
    writeFixtureFile(
      "src/use-document-events.ts",
      `import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";\nexport const useDocumentEvents = (dependencies) => useIsomorphicLayoutEffect(() => {}, dependencies);\n`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { useDocumentEvents } from "./use-document-events";\nexport const App = () => { useDocumentEvents([]); return null; };\n`,
    );

    const trace = collectFor(appPath, affectedRuleIds);
    expect(trace?.contentPaths.has(fixturePath("src/use-document-events.ts"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/use-isomorphic-layout-effect.ts"))).toBe(true);
  });
});

describe("browser render guard collector", () => {
  it("records absent competing files for a direct imported predicate", () => {
    writeFixtureFile("package.json", "{}");
    const nextConfigPath = writeFixtureFile("next.config.js", "module.exports = {};");
    writeFixtureFile(
      "tsconfig.json",
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
    );
    const guardPath = writeFixtureFile(
      "src/guard.ts",
      'export const isBrowser = () => typeof window !== "undefined";',
    );
    const componentPath = writeFixtureFile(
      "src/Panel.tsx",
      `import { isBrowser } from "@/guard";
export const Panel = () => <section>{isBrowser() && document.title}</section>;
`,
    );

    const trace = collectFor(componentPath, ["no-unguarded-browser-global-in-render-or-hook-init"]);
    expect(trace?.contentPaths.has(guardPath)).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/guard.js"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/guard.tsx"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/tsconfig.json"))).toBe(true);
    expect(trace?.contentPaths.has(nextConfigPath)).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("next.config.ts"))).toBe(true);
  });

  it("records package, alias, re-export, and imported Hook content on repeat collections", () => {
    writeFixtureFile(
      "package.json",
      `{ "dependencies": { "next": "^15.0.0", "react": "^19.0.0" } }\n`,
    );
    writeFixtureFile(
      "tsconfig.json",
      `{ "compilerOptions": { "baseUrl": ".", "paths": { "@hooks": ["src/hooks/index"] } } }\n`,
    );
    writeFixtureFile(
      "src/use-hydrated.ts",
      `import { useSyncExternalStore } from "react";
const subscribe = () => () => {};
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
`,
    );
    writeFixtureFile(
      "src/hooks/index.ts",
      `export { useHydrated as useClientReady } from "../use-hydrated";\n`,
    );
    writeFixtureFile("src/nested-unrelated.ts", "export const nestedUnrelated = true;\n");
    writeFixtureFile(
      "src/unrelated.ts",
      `import { nestedUnrelated } from "./nested-unrelated";
export const unrelated = nestedUnrelated;
`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { useClientReady as useHydrated } from "@hooks";
import { unrelated } from "./unrelated";
export const App = () => {
  const hydrated = useHydrated();
  return hydrated && <span>{document.title}{String(unrelated)}</span>;
};
`,
    );
    const expectedContentPaths = [
      fixturePath("package.json"),
      fixturePath("tsconfig.json"),
      fixturePath("src/hooks/index.ts"),
      fixturePath("src/use-hydrated.ts"),
    ];

    for (const trace of [
      collectFor(appPath, ["no-unguarded-browser-global-in-render-or-hook-init"]),
      collectFor(appPath, ["no-unguarded-browser-global-in-render-or-hook-init"]),
    ]) {
      for (const expectedPath of expectedContentPaths) {
        expect(trace?.contentPaths.has(expectedPath)).toBe(true);
      }
      expect(trace?.contentPaths.has(fixturePath("src/unrelated.ts"))).toBe(true);
      expect(trace?.contentPaths.has(fixturePath("src/nested-unrelated.ts"))).toBe(false);
    }
  });

  it("records unresolved candidates and terminates on cyclic re-exports", () => {
    writeFixtureFile("src/cycle-a.ts", `export { useHydrated } from "./cycle-b";\n`);
    writeFixtureFile("src/cycle-b.ts", `export { useHydrated } from "./cycle-a";\n`);
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { useHydrated } from "./cycle-a";
import { useMissingHydration } from "./missing-hydration";
export const App = () => {
  const hydrated = useHydrated() || useMissingHydration();
  return hydrated && <span>{window.innerWidth}</span>;
};
`,
    );
    const trace = collectFor(appPath, ["no-unguarded-browser-global-in-render-or-hook-init"]);

    expect(trace).not.toBeNull();
    expect(trace?.contentPaths.has(fixturePath("src/cycle-a.ts"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/cycle-b.ts"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/missing-hydration.ts"))).toBe(true);
  });
});

describe("nextjs collectors", () => {
  it("records the owning package manifest for the async dynamic API wrapper gate", () => {
    writeFixtureFile(
      "package.json",
      `{ "dependencies": { "next": "^15.0.0", "react": "^19.0.0" } }\n`,
    );
    const pagePath = writeFixtureFile(
      "app/page.tsx",
      `import { cookies } from "next/headers";
export default function Page() {
  return cookies().get("session");
}
`,
    );

    for (const trace of [
      collectFor(pagePath, ["nextjs-async-dynamic-api-not-awaited"]),
      collectFor(pagePath, ["nextjs-async-dynamic-api-not-awaited"]),
    ]) {
      expect(trace).not.toBeNull();
      expect(trace?.contentPaths.has(fixturePath("package.json"))).toBe(true);
      expect(trace?.existencePaths.has(fixturePath("app/package.json"))).toBe(true);
      expect(
        Array.from(trace?.existencePaths ?? [], (probePath) => path.normalize(probePath)),
      ).toContain(fixturePath("."));
    }
  });

  it.each(["nextjs-missing-metadata", "nextjs-no-use-search-params-without-suspense"])(
    "records the owning package location before resolving page dependencies for %s",
    (ruleId) => {
      writeFixtureFile("packages/example/package.json", '{"dependencies":{"react":"^19.0.0"}}');
      const pagePath = writeFixtureFile(
        "packages/example/app/page.tsx",
        "export default () => <div />;",
      );
      const trace = collectFor(pagePath, [ruleId]);
      expect(trace?.contentPaths.has(fixturePath("packages/example/package.json"))).toBe(true);
      expect(
        Array.from(trace?.existencePaths ?? [], (probePath) => path.normalize(probePath)),
      ).toContain(fixturePath("packages/example"));
    },
  );

  it("records ancestor layout probes for a page file only", () => {
    writeFixtureFile("app/layout.tsx", "export default ({ children }) => children;\n");
    const pagePath = writeFixtureFile("app/products/page.tsx", "export default () => <div />;\n");
    const componentPath = writeFixtureFile(
      "app/products/list.tsx",
      "export const List = () => <div />;\n",
    );

    const pageTrace = collectFor(pagePath, ["nextjs-missing-metadata"]);
    expect(pageTrace?.contentPaths.has(fixturePath("app/products/layout.tsx"))).toBe(true);
    expect(pageTrace?.contentPaths.has(fixturePath("app/layout.tsx"))).toBe(true);

    const componentTrace = collectFor(componentPath, ["nextjs-missing-metadata"]);
    expect(componentTrace?.contentPaths.size).toBe(0);
  });

  it("resolves imported components for a page without an ancestor Suspense layout", () => {
    writeFixtureFile("app/results.tsx", "export const Results = () => <div />;\n");
    const pagePath = writeFixtureFile(
      "app/page.tsx",
      `import { Results } from "./results";\nexport default () => <Results />;\n`,
    );
    const trace = collectFor(pagePath, ["nextjs-no-use-search-params-without-suspense"]);
    expect(trace?.contentPaths.has(fixturePath("app/results.tsx"))).toBe(true);
    // The layout candidates were probed on the walk (absent → content "absent").
    expect(trace?.contentPaths.has(fixturePath("app/layout.tsx"))).toBe(true);
  });
});

describe("react-native collectors", () => {
  it("records the package.json walk for every file (the wrapper gate)", () => {
    writeFixtureFile("package.json", `{ "dependencies": { "expo": "^50.0.0" } }\n`);
    const appPath = writeFixtureFile("src/App.tsx", "export const App = () => null;\n");
    const trace = collectFor(appPath, ["rn-prefer-expo-image"]);
    expect(trace?.contentPaths.has(fixturePath("package.json"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/package.json"))).toBe(true);

    // Re-collecting the same file hits the MEMOIZED directory walk — the
    // memo hit must regenerate the walk's probes, not swallow them.
    const repeatTrace = collectFor(appPath, ["rn-prefer-expo-image"]);
    expect(repeatTrace?.contentPaths.has(fixturePath("package.json"))).toBe(true);
    expect(repeatTrace?.existencePaths.has(fixturePath("src/package.json"))).toBe(true);
  });

  it("resolves imported components rendered as JSX for rn-no-raw-text", () => {
    writeFixtureFile("package.json", `{ "dependencies": { "react-native": "0.74.0" } }\n`);
    writeFixtureFile(
      "src/Banner.tsx",
      "export const Banner = ({ children }) => <>{children}</>;\n",
    );
    writeFixtureFile("src/helper.ts", "export const helper = () => 1;\n");
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { Banner } from "./Banner";\nimport { helper } from "./helper";\nexport const App = () => <Banner>hi {helper()}</Banner>;\n`,
    );
    const trace = collectFor(appPath, ["rn-no-raw-text"]);
    expect(trace?.contentPaths.has(fixturePath("src/Banner.tsx"))).toBe(true);
    // Imported but never rendered as JSX → not consulted by the rule's
    // element resolution, so not a dependency.
    expect(trace?.contentPaths.has(fixturePath("src/helper.ts"))).toBe(false);
  });
});

describe("Ink collectors", () => {
  it("records the owning manifest when no installed Ink package is available", () => {
    writeFixtureFile("package.json", `{ "dependencies": { "ink": "^7.1.0" } }\n`);
    const appPath = writeFixtureFile("src/App.tsx", "export const App = () => null;\n");
    const trace = collectFor(appPath, ["ink-no-raw-text"]);
    expect(trace?.contentPaths.has(fixturePath("package.json"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("src/package.json"))).toBe(true);
  });

  it("records imported JSX wrappers for ink-no-raw-text", () => {
    writeFixtureFile("package.json", `{ "dependencies": { "ink": "^7.1.0" } }\n`);
    writeFixtureFile(
      "src/Panel.tsx",
      `import { Box } from "ink";\nexport const Panel = ({ children }) => <Box>{children}</Box>;\n`,
    );
    writeFixtureFile("src/helper.ts", "export const helper = () => 1;\n");
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { Panel } from "./Panel";\nimport { helper } from "./helper";\nexport const App = () => <Panel>hi {helper()}</Panel>;\n`,
    );
    const trace = collectFor(appPath, ["ink-no-raw-text"]);
    expect(trace?.contentPaths.has(fixturePath("src/Panel.tsx"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/helper.ts"))).toBe(false);
  });

  it("records the installed Ink manifest instead of the declared range", () => {
    writeFixtureFile("package.json", `{ "dependencies": { "ink": "^3.0.0" } }\n`);
    writeFixtureFile("node_modules/ink/package.json", `{ "name": "ink", "version": "7.1.1" }\n`);
    const appPath = writeFixtureFile("src/App.tsx", "export const App = () => null;\n");
    const trace = collectFor(appPath, ["ink-use-suspend-terminal"]);
    expect(trace?.contentPaths.has(fixturePath("node_modules/ink/package.json"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("package.json"))).toBe(false);
  });
});

describe("no-create-ref-in-function-component collector", () => {
  it("records the modules in the createRef consumer chain on warm and cold collection", () => {
    writeFixtureFile(
      "src/use-forward-focus.ts",
      `import { useImperativeHandle } from "react";
export default function useForwardFocus(ref) {
  useImperativeHandle(ref, () => ({}));
}`,
    );
    writeFixtureFile(
      "src/button.tsx",
      `import React from "react";
import useForwardFocus from "./use-forward-focus";
export const Button = React.forwardRef((props, ref) => {
  useForwardFocus(ref);
  return <button {...props} />;
});`,
    );
    writeFixtureFile(
      "src/navigation.tsx",
      `import { Button } from "./button";
export const Navigation = ({ target }) => <Button ref={target} />;`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { createRef } from "react";
import { Navigation } from "./navigation";
export const App = () => {
  const target = createRef();
  return <Navigation target={target} />;
};`,
    );

    const firstTrace = collectFor(appPath, ["no-create-ref-in-function-component"]);
    const repeatTrace = collectFor(appPath, ["no-create-ref-in-function-component"]);
    for (const trace of [firstTrace, repeatTrace]) {
      expect(trace?.contentPaths.has(fixturePath("src/navigation.tsx"))).toBe(true);
      expect(trace?.contentPaths.has(fixturePath("src/button.tsx"))).toBe(true);
      expect(trace?.contentPaths.has(fixturePath("src/use-forward-focus.ts"))).toBe(true);
    }
  });

  it("does not traverse unrelated import fan-out while fingerprinting", () => {
    for (let moduleIndex = 0; moduleIndex < 100; moduleIndex += 1) {
      writeFixtureFile(
        `src/unrelated-${moduleIndex}.tsx`,
        `export const unrelated${moduleIndex} = ${moduleIndex};\n`,
      );
    }
    writeFixtureFile(
      "src/ref-sink.tsx",
      `export const RefSink = ({ target }) => <input ref={target} />;\n`,
    );
    const appPath = writeFixtureFile(
      "src/App.tsx",
      `import { createRef } from "react";
import { RefSink } from "./ref-sink";
${Array.from(
  { length: 100 },
  (_, moduleIndex) => `import { unrelated${moduleIndex} } from "./unrelated-${moduleIndex}";`,
).join("\n")}
export const App = () => {
  const target = createRef();
  return <><RefSink target={target} /><div>{unrelated0}</div></>;
};`,
    );
    const trace = collectFor(appPath, ["no-create-ref-in-function-component"]);
    expect(trace).not.toBeNull();
    expect(trace?.contentPaths).toEqual(new Set([fixturePath("src/ref-sink.tsx")]));
    expect(trace?.existencePaths.size).toBeLessThan(20);
    for (let moduleIndex = 0; moduleIndex < 100; moduleIndex += 1) {
      expect(trace?.contentPaths.has(fixturePath(`src/unrelated-${moduleIndex}.tsx`))).toBe(false);
      expect(trace?.existencePaths.has(fixturePath(`src/unrelated-${moduleIndex}.tsx`))).toBe(
        false,
      );
    }
  });
});

describe("collector registry", () => {
  it("classifies every cross-file rule as bounded or unbounded", () => {
    expect(
      [...CROSS_FILE_DEPENDENCY_COLLECTORS.keys(), ...UNBOUNDED_CROSS_FILE_RULE_IDS].sort(),
    ).toEqual([...CROSS_FILE_RULE_IDS].sort());
  });
});

describe("React Native export version dependencies", () => {
  it("records the installed native manifest on cold and warm collection", () => {
    writeFixtureFile("package.json", `{ "dependencies": { "react-native": "0.40.0" } }`);
    writeFixtureFile(
      "node_modules/react-native/package.json",
      `{ "name": "react-native", "version": "0.71.0" }`,
    );
    const appPath = writeFixtureFile("src/App.tsx", `import { AsyncStorage } from 'react-native';`);
    const coldTrace = collectFor(appPath, ["rn-no-deprecated-modules"]);
    const warmTrace = collectFor(appPath, ["rn-no-deprecated-modules"]);
    expect(coldTrace?.contentPaths.has(fixturePath("node_modules/react-native/package.json"))).toBe(
      true,
    );
    expect(warmTrace?.contentPaths).toEqual(coldTrace?.contentPaths);
  });
});

it("records XState service values and installed hook versions", () => {
  writeFixtureFile("package.json", JSON.stringify({ dependencies: { "@xstate/react": "^1.0.3" } }));
  const installed = writeFixtureFile(
    "node_modules/@xstate/react/package.json",
    JSON.stringify({ version: "1.0.3" }),
  );
  const service = writeFixtureFile(
    "src/service.ts",
    `import { interpret } from "xstate"; export const service = interpret({});`,
  );
  const entry = writeFixtureFile(
    "src/view.tsx",
    `import { useService } from "@xstate/react"; import { service } from "./service"; export const View = () => useService(service);`,
  );
  const trace = collectFor(entry, ["exhaustive-deps"]);
  expect(trace?.contentPaths.has(installed)).toBe(true);
  expect(trace?.contentPaths.has(service)).toBe(true);
});

describe("imported hook getter dependencies", () => {
  it.each([
    "import { useRecord } from './barrel'; useRecord();",
    "import * as data from './barrel'; data.useRecord();",
  ])("tracks getter implementations through barrels: %s", (source) => {
    const appPath = writeFixtureFile("App.tsx", source);
    const barrelPath = writeFixtureFile("barrel.ts", "export {useRecord} from './record';");
    const recordPath = writeFixtureFile(
      "record.ts",
      "export const useRecord = () => ({label: 'Ready'});",
    );
    const trace = collectFor(appPath, ["rules-of-hooks"]);
    expect(trace?.contentPaths).toContain(barrelPath);
    expect(trace?.contentPaths).toContain(recordPath);
  });

  it("re-lints CommonJS utility calls whose resolution can change with filesystem identity", () => {
    const consumer = writeFixtureFile(
      "src/consumer.js",
      `
        const { usePathFormat } = require("../utils/format");
        async function loadPaths(pattern) { return usePathFormat(pattern + ".demo"); }
        module.exports = loadPaths;
      `,
    );
    expect(collectFor(consumer, ["rules-of-hooks"])).toBeNull();
  });

  it("keeps unrelated CommonJS calls eligible for the sidecar cache", () => {
    const consumer = writeFixtureFile(
      "src/consumer.js",
      `
        const { formatPath } = require("../utils/format");
        function loadPaths(pattern) { return formatPath(pattern + ".demo"); }
        module.exports = loadPaths;
      `,
    );
    const trace = collectFor(consumer, ["rules-of-hooks"]);
    expect(trace).not.toBeNull();
    expect(trace?.contentPaths.size).toBe(0);
  });
});

it("records the API Platform provider manifest", () => {
  const manifest = writeFixtureFile(
    "package.json",
    JSON.stringify({ name: "@api-platform/admin" }),
  );
  const entry = writeFixtureFile("src/view.tsx", "export const View = () => null;");
  expect(collectFor(entry, ["effect-needs-cleanup"])?.contentPaths.has(manifest)).toBe(true);
});

describe("Splide event-vector dependencies", () => {
  it("retains provider contents and negative resolution probes on cold and warm collection", () => {
    const providerPath = writeFixtureFile(
      "event-list.ts",
      'export const subscriptions = [["ready", "onReady"]];',
    );
    const appPath = writeFixtureFile(
      "GalleryView.tsx",
      'import { subscriptions } from "./event-list"; export const value = subscriptions;',
    );
    const cold = collectFor(appPath, ["class-component-missing-component-will-unmount-teardown"]);
    const warm = collectFor(appPath, ["class-component-missing-component-will-unmount-teardown"]);
    expect(cold?.contentPaths.has(providerPath)).toBe(true);
    expect(warm?.contentPaths).toEqual(cold?.contentPaths);
    expect(warm?.existencePaths).toEqual(cold?.existencePaths);
    expect(cold?.existencePaths.size).toBeGreaterThan(0);
  });
});

it("records Next Pages package, routing configuration and root-pages probes", () => {
  const manifest = writeFixtureFile(
    "package.json",
    JSON.stringify({ dependencies: { next: "16.0.0" } }),
  );
  const page = writeFixtureFile(
    "src/pages/index.tsx",
    'import { useState } from "react"; const home = () => { useState(0); return <main />; }; export default home;',
  );
  const trace = collectFor(page, ["rules-of-hooks"]);
  expect(trace?.contentPaths).toContain(manifest);
  for (const filename of [
    "next.config.js",
    "next.config.mjs",
    "next.config.cjs",
    "next.config.ts",
    "next.config.mts",
    "next.config.cts",
    "pages",
  ]) {
    expect(trace?.existencePaths).toContain(fixturePath(filename));
  }
});

describe("Splide event-vector dependencies", () => {
  it("retains provider contents and negative resolution probes on cold and warm collection", () => {
    const providerPath = writeFixtureFile(
      "event-list.ts",
      'export const subscriptions = [["ready", "onReady"]];',
    );
    const appPath = writeFixtureFile(
      "GalleryView.tsx",
      'import { subscriptions } from "./event-list"; export const value = subscriptions;',
    );
    const cold = collectFor(appPath, ["class-component-missing-component-will-unmount-teardown"]);
    const warm = collectFor(appPath, ["class-component-missing-component-will-unmount-teardown"]);
    expect(cold?.contentPaths.has(providerPath)).toBe(true);
    expect(warm?.contentPaths).toEqual(cold?.contentPaths);
    expect(warm?.existencePaths).toEqual(cold?.existencePaths);
    expect(cold?.existencePaths.size).toBeGreaterThan(0);
  });
});

describe("no-array-index-as-key collector", () => {
  it("records config inheritance and missing React alias entry candidates for an aliased memo import", () => {
    const configPath = writeFixtureFile(
      "tsconfig.json",
      JSON.stringify({ extends: "./config/base" }),
    );
    const baseConfigPath = writeFixtureFile(
      "config/base.json",
      JSON.stringify({ compilerOptions: { paths: { react: ["./react-shim"] } } }),
    );
    const manifestPath = writeFixtureFile(
      "config/react-shim/package.json",
      JSON.stringify({ main: "./entry" }),
    );
    const componentPath = writeFixtureFile(
      "src/App.tsx",
      'import { memo as wrap } from "react";\nexport default wrap(() => <ul />);\n',
    );

    const trace = collectFor(componentPath, ["no-array-index-as-key"]);

    expect(trace?.contentPaths.has(fixturePath("src/tsconfig.json"))).toBe(true);
    expect(trace?.contentPaths.has(fixturePath("src/jsconfig.json"))).toBe(true);
    expect(trace?.contentPaths.has(configPath)).toBe(true);
    expect(trace?.contentPaths.has(baseConfigPath)).toBe(true);
    expect(trace?.contentPaths.has(manifestPath)).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("config/react-shim/entry.ts"))).toBe(true);
    expect(trace?.existencePaths.has(fixturePath("config/react-shim/index.ts"))).toBe(true);
    expect(collectFor(componentPath, ["no-array-index-as-key"])).toEqual(trace);
  });
});

describe("TanStack form facade hook dependency probes", () => {
  it.each(["./form", "@forms/api"])(
    "tracks the selected facade and resolution for %s",
    (source) => {
      const configPath = writeFixtureFile(
        "tsconfig.json",
        JSON.stringify({
          compilerOptions: { baseUrl: ".", paths: { "@forms/api": ["src/form/index.ts"] } },
        }),
      );
      const providerPath = writeFixtureFile(
        "src/form/index.ts",
        `
      import {createFormHook} from "@tanstack/react-form";
      export const {withForm}=createFormHook({});
    `,
      );
      const consumerPath = writeFixtureFile(
        "src/Panel.tsx",
        `
      import {withForm} from "${source}"; import {useState} from "react";
      const Form=withForm({render:()=>{useState(0);return <div/>}});
      export const Panel=()=><Form/>;
    `,
      );
      const trace = collectFor(consumerPath, ["rules-of-hooks"]);
      expect(trace).not.toBeNull();
      expect(trace?.contentPaths.has(providerPath)).toBe(true);
      if (source === "@forms/api") expect(trace?.contentPaths.has(configPath)).toBe(true);
      else expect(trace?.existencePaths.has(fixturePath("src/form.ts"))).toBe(true);
    },
  );
});

it("tracks the deferred memo supplier, manifest and alternative module paths", () => {
  const manifest = writeFixtureFile("package.json", JSON.stringify({ private: true }));
  const factory = writeFixtureFile(
    "src/schedule.ts",
    "export function createTask(run) { let timer; return () => { timer = setTimeout(run); }; }",
  );
  const entry = writeFixtureFile(
    "src/view.tsx",
    `import { useMemo as memo } from "react";
     import { createTask } from "./schedule";
     export function View({ enabled }) {
       const pending = memo(() => {
         if (!enabled) return;
         return createTask(() => {});
       }, [enabled ? true : false]);
     }`,
  );
  const cold = collectFor(entry, ["exhaustive-deps"]);
  const warm = collectFor(entry, ["exhaustive-deps"]);
  expect(cold?.contentPaths).toContain(factory);
  expect(cold?.contentPaths).toContain(manifest);
  expect(cold?.existencePaths).toContain(fixturePath("src/schedule.native.ts"));
  expect(cold?.existencePaths).toContain(fixturePath("src/schedule.js"));
  expect(cold?.existencePaths).toContain(normalizeFilename(entry));
  expect(warm?.contentPaths).toEqual(cold?.contentPaths);
  expect(warm?.existencePaths).toEqual(cold?.existencePaths);
});

describe("native event writer host dependencies", () => {
  it.each(["no-derived-state", "no-derived-state-effect"])(
    "records the provider and transitive declaration-only imports for %s",
    (ruleId) => {
      writeFixtureFile("src/shape.ts", 'import { Props } from "./props"; export { Props };');
      writeFixtureFile("src/props.ts", "export interface Props { active: boolean }");
      writeFixtureFile(
        "src/context.ts",
        'import { createContext } from "react"; export const PanelContext = createContext(null);',
      );
      const app = writeFixtureFile(
        "src/Panel.tsx",
        `import "./shape";
import { PanelContext } from "./context";
export const Panel = () => <PanelContext.Provider value={null}><button>Toggle</button></PanelContext.Provider>;
`,
      );
      for (const trace of [collectFor(app, [ruleId]), collectFor(app, [ruleId])]) {
        expect(trace?.contentPaths.has(fixturePath("src/context.ts"))).toBe(true);
        expect(trace?.contentPaths.has(fixturePath("src/shape.ts"))).toBe(true);
        expect(trace?.contentPaths.has(fixturePath("src/props.ts"))).toBe(true);
      }
    },
  );
});

describe("no-effect-chain compiler-dependent disposal collector", () => {
  it("bypasses the cache for the same imported cleanup factory shape as the rule", () => {
    const file = writeFixtureFile(
      "Composed.tsx",
      `
      import * as React from "react";
      import { cleanup } from "./helpers";
      function Widget() {
        React.useEffect(() => cleanup(cancel, subscribe("x", () => {})), [state]);
      }
    `,
    );
    expect(collectFor(file, ["no-effect-chain"])).toBeNull();
  });

  it("keeps a default export object outside the named-import admission", () => {
    const file = writeFixtureFile(
      "Record.tsx",
      `
      import * as React from "react";
      import helpers from "./helpers";
      const { cleanup } = helpers;
      function Widget() {
        React.useEffect(() => cleanup(cancel, subscribe("x", () => {})), [state]);
      }
    `,
    );
    expect(collectFor(file, ["no-effect-chain"])).not.toBeNull();
  });

  it("keeps a local cleanup factory eligible for the file cache", () => {
    const file = writeFixtureFile(
      "Local.tsx",
      `
      import * as React from "react";
      const cleanup = (first, second) => () => {};
      function Widget() {
        React.useEffect(() => cleanup(cancel, subscribe("x", () => {})), [state]);
      }
    `,
    );
    expect(collectFor(file, ["no-effect-chain"])).not.toBeNull();
  });
});

it("records nested Motion provider probe state", () => {
  const manifest = writeFixtureFile(
    "package.json",
    JSON.stringify({ dependencies: { "framer-motion": "^11.11.1", react: "18.3.1" } }),
  );
  const entry = writeFixtureFile(
    "src/Tracker.tsx",
    'import { useScroll } from "framer-motion"; export const Tracker = () => useScroll();',
  );
  const trace = collectFor(entry, ["effect-needs-cleanup"]);
  expect(trace?.contentPaths.has(manifest)).toBe(true);
  expect(trace?.contentPaths.has(fixturePath("src/tsconfig.json"))).toBe(true);
  expect(trace?.contentPaths.has(fixturePath("src/pnpm-workspace.yaml"))).toBe(true);
  expect(trace?.existencePaths.has(fixturePath("src/next.config.mjs"))).toBe(true);
  expect(trace?.existencePaths.has(fixturePath("src/gatsby-node.ts"))).toBe(true);
  expect(trace?.existencePaths.has(fixturePath("src/tsconfig.json"))).toBe(true);
  fs.mkdirSync(fixturePath("src/tsconfig.json"));
  const unreadable = collectFor(entry, ["effect-needs-cleanup"]);
  expect(unreadable?.existencePaths.has(fixturePath("src/tsconfig.json"))).toBe(true);
});

it("records React provider inputs for a shared window timeout", () => {
  writeFixtureFile("package.json", JSON.stringify({ dependencies: { react: "19.2.7" } }));
  const entry = writeFixtureFile(
    "src/App.tsx",
    'import { useEffect } from "react"; useEffect(() => { clearTimeout(handle); setTimeout(run, 10); window.addEventListener("focus", run); return () => window.removeEventListener("focus", run); }, []);',
  );
  const configFile = fixturePath("src/tsconfig.json");
  expect(fs.existsSync(configFile)).toBe(false);
  expect(collectFor(entry, ["effect-needs-cleanup"])?.contentPaths.has(configFile)).toBe(true);
  writeFixtureFile(
    "src/tsconfig.json",
    JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
  );
  expect(collectFor(entry, ["effect-needs-cleanup"])?.contentPaths.has(configFile)).toBe(true);
});

describe("exhaustive-deps verified Boolean branches", () => {
  it("bypasses the sidecar cache only for a supported named-route candidate", () => {
    const fixture = `
      import * as React from "react";
      export function View({ config: { enabled }, entries }: any) {
        React.useEffect(() => { if (enabled && entries.length) consume(entries); }, []);
        return null;
      }
    `;
    const candidate = writeFixtureFile("verified-boolean-branch.tsx", fixture);
    const ordinary = writeFixtureFile(
      "ordinary-boolean-branch.tsx",
      fixture.replace("enabled &&", "enabled ||"),
    );
    expect(collectFor(candidate, ["exhaustive-deps"])).toBeNull();
    expect(collectFor(ordinary, ["exhaustive-deps"])).not.toBeNull();
  });
});

it("records the React provider inputs for a memoized paired listener without a ref", () => {
  const configFile = writeFixtureFile(
    "src/tsconfig.json",
    JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
  );
  writeFixtureFile("package.json", JSON.stringify({ dependencies: { react: "19.2.7" } }));
  const entry = writeFixtureFile(
    "src/App.tsx",
    'import { useCallback, useEffect } from "react"; const stable = new Set(); const off = () => {}; useEffect(useCallback(off, []), []);',
  );
  expect(collectFor(entry, ["effect-needs-cleanup"])?.contentPaths.has(configFile)).toBe(true);
});

it("records React configuration for private mapped timer cleanup", () => {
  writeFixtureFile("package.json", JSON.stringify({ dependencies: { react: "19.2.7" } }));
  const entry = writeFixtureFile(
    "src/use-timeout-batch.ts",
    `
    import { useEffect } from "react";

    export function useTimeoutBatch(paused: boolean) {
      let lastDelay = 0;
      useEffect(() => {
        if (paused) return;
        const handles = [0, 40, 65].map((delay) => {
          if (delay === 0) return;
          return setTimeout(() => { lastDelay = delay; }, delay);
        });
        return () => {
          handles.forEach((handle) => handle && clearTimeout(handle));
        };
      }, [paused]);
      return lastDelay;
    }
  `,
  );
  const configFile = fixturePath("src/tsconfig.json");
  expect(collectFor(entry, ["effect-needs-cleanup"])?.contentPaths.has(configFile)).toBe(true);
  writeFixtureFile(
    "src/tsconfig.json",
    JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
  );
  expect(collectFor(entry, ["effect-needs-cleanup"])?.contentPaths.has(configFile)).toBe(true);
});

it("records React configuration for memoized string tokens", () => {
  writeFixtureFile("package.json", JSON.stringify({ dependencies: { react: "19.2.7" } }));
  const entry = writeFixtureFile(
    "src/use-tokens.ts",
    `
import { useMemo } from "react";
export function useSelectedTokens(value: unknown) {
  const raw = typeof value === "string" ? value : "";
  const tokens = raw.split(",").map((token) => token.trim()).filter(Boolean);
  return useMemo(() => new Set(tokens), [raw]);
}
`,
  );
  const configFile = fixturePath("src/tsconfig.json");
  expect(collectFor(entry, ["exhaustive-deps"])?.contentPaths.has(configFile)).toBe(true);
  writeFixtureFile(
    "src/tsconfig.json",
    JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
  );
  expect(collectFor(entry, ["exhaustive-deps"])?.contentPaths.has(configFile)).toBe(true);
});
