import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
  clearConfigCache,
  resolveReactDoctorCacheDir,
  runOxlint,
  type Diagnostic,
} from "@react-doctor/core";
import type { ReactStateProviderSnapshot } from "oxlint-plugin-react-doctor/core";
import { inspect, type ResolvedInspectOptions } from "../src/inspect.js";
import {
  buildScanResultCacheKey,
  createScanResultCacheInvocationState,
  createScanResultCache,
  resolveScanResultToolchainFingerprint,
  shouldStoreScanPayload,
  type CachedScanPayload,
} from "../src/cli/utils/scan-result-cache.js";
import {
  SCAN_RESULT_CACHE_FILENAME,
  SCAN_RESULT_CACHE_MAX_DIRTY_STATUS_ENTRY_COUNT,
  SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES,
  SCAN_RESULT_CACHE_SCHEMA_VERSION,
} from "../src/cli/utils/constants.js";
import { runGit } from "../src/cli/utils/git-hook-shared.js";
import { VERSION } from "../src/cli/utils/version.js";
import {
  buildTestProject,
  commitAll,
  initGitRepo,
  setupReactProject,
} from "./regressions/_helpers.js";

let tempDirectory: string;

const baseOptions = (overrides: Partial<ResolvedInspectOptions> = {}): ResolvedInspectOptions => ({
  lint: false,
  deadCode: false,
  supplyChain: true,
  verbose: false,
  scoreOnly: false,
  noScore: true,
  isCi: false,
  isCiOrCodingAgentEnvironment: false,
  isNonInteractiveEnvironment: false,
  silent: true,
  includePaths: [],
  customRulesOnly: false,
  share: true,
  respectInlineDisables: true,
  warnings: true,
  adoptExistingLintConfig: true,
  ignoredTags: new Set<string>(),
  includedTags: new Set<string>(),
  includeTagDefaults: false,
  scoreDisabledMessage: undefined,
  outputSurface: "cli",
  suppressRendering: false,
  concurrency: undefined,
  baseline: null,
  changedLineRanges: null,
  contextual: false,
  supplyChainManifestChanged: false,
  excludedProjectDirectories: [],
  retainExcludedProjectDeadCodeDiagnostics: false,
  ...overrides,
});

const cacheKey = (
  projectDirectory: string,
  options: ResolvedInspectOptions,
  version = VERSION,
  nodeBinaryPath: string | null = null,
  invocationState = createScanResultCacheInvocationState(),
): Promise<string | null> =>
  buildScanResultCacheKey({
    projectDirectory,
    version,
    nodeBinaryPath,
    options,
    userConfig: null,
    hasConfigOverride: false,
    configSourceDirectory: null,
    invocationState,
  });

const diagnostic = (projectDirectory: string): Diagnostic => ({
  filePath: path.join(projectDirectory, "src", "App.tsx"),
  plugin: "react-doctor",
  rule: "cached-rule",
  severity: "warning",
  message: "cached diagnostic",
  help: "cached help",
  line: 1,
  column: 1,
  category: "Correctness",
});

const basePayload = (
  projectDirectory: string,
  overrides: Partial<CachedScanPayload> = {},
): CachedScanPayload => ({
  diagnostics: [diagnostic(projectDirectory)],
  score: null,
  project: {
    rootDirectory: projectDirectory,
    projectName: "hit",
    reactVersion: "^19.0.0",
    reactMajorVersion: 19,
    tailwindVersion: null,
    zodVersion: null,
    zodMajorVersion: null,
    framework: "unknown",
    hasTypeScript: true,
    hasReactCompiler: false,
    hasI18nLibrary: false,
    tanstackQueryVersion: null,
    mobxVersion: null,
    styledComponentsVersion: null,
    nextjsVersion: null,
    nextjsMajorVersion: null,
    hasReactNativeWorkspace: false,
    expoVersion: null,
    shopifyFlashListVersion: null,
    shopifyFlashListMajorVersion: null,
    hasReanimated: false,
    isPreES2023Target: false,
    preactVersion: null,
    preactMajorVersion: null,
    sourceFileCount: 1,
  },
  userConfig: null,
  didLintFail: false,
  lintFailureReason: null,
  lintPartialFailures: [],
  didDeadCodeFail: false,
  deadCodeFailureReason: null,
  deadCodeOverlapped: false,
  directory: projectDirectory,
  scannedFileCount: 1,
  scannedFilePaths: [],
  scanElapsedMilliseconds: 1,
  baselineDelta: undefined,
  lintFailureReasonKind: null,
  supplyChainOverlapTimedOut: false,
  ...overrides,
});

beforeEach(() => {
  tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-scan-cache-"));
  clearConfigCache();
});

afterEach(() => {
  vi.restoreAllMocks();
  clearConfigCache();
  fs.rmSync(tempDirectory, { recursive: true, force: true });
});

describe("scan result cache", () => {
  it("separates contextual, line, and deletion-only scopes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "contextual-cache", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({
      includePaths: ["src/App.tsx"],
      changedLineRanges: [{ file: "src/App.tsx", ranges: [[1, 1]] }],
    });
    const lineKey = await cacheKey(projectDirectory, options);
    const contextualKey = await cacheKey(projectDirectory, { ...options, contextual: true });
    const deletionKey = await cacheKey(projectDirectory, {
      ...options,
      contextual: true,
      changedLineRanges: [{ file: "src/App.tsx", ranges: [], deletionLines: [1] }],
    });
    expect(lineKey).not.toBeNull();
    expect(contextualKey).not.toBeNull();
    expect(deletionKey).not.toBeNull();
    expect(new Set([lineKey, contextualKey, deletionKey]).size).toBe(3);
  });
  it("fingerprints the bundled rule implementation", async () => {
    const fingerprint = resolveScanResultToolchainFingerprint(null).find((entry) =>
      entry.startsWith("oxlint-plugin-react-doctor#fingerprint="),
    );

    expect(fingerprint).toMatch(/^oxlint-plugin-react-doctor#fingerprint=[0-9a-f]+$/);
  });

  it("reuses one repository identity across workspace projects", async () => {
    const firstProjectDirectory = setupReactProject(tempDirectory, "apps/first", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    const secondProjectDirectory = setupReactProject(tempDirectory, "apps/second", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(tempDirectory, { commit: true });
    const invocationState = createScanResultCacheInvocationState();

    expect(
      await cacheKey(firstProjectDirectory, baseOptions(), VERSION, null, invocationState),
    ).not.toBeNull();
    expect(
      await cacheKey(secondProjectDirectory, baseOptions(), VERSION, null, invocationState),
    ).not.toBeNull();
    expect(invocationState.repositoryIdentityByRoot.size).toBe(1);
  });

  it("shares the first project's identity with members keyed concurrently", async () => {
    const firstProjectDirectory = setupReactProject(tempDirectory, "apps/concurrent-first", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    const secondProjectDirectory = setupReactProject(tempDirectory, "apps/concurrent-second", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(tempDirectory, { commit: true });
    const invocationState = createScanResultCacheInvocationState();

    const [firstKey, secondKey] = await Promise.all([
      cacheKey(firstProjectDirectory, baseOptions(), VERSION, null, invocationState),
      cacheKey(secondProjectDirectory, baseOptions(), VERSION, null, invocationState),
    ]);
    expect(firstKey).not.toBeNull();
    expect(secondKey).not.toBeNull();
    expect(invocationState.repositoryIdentityByRoot.size).toBe(1);
  });

  it("returns cached payloads for the same clean project key", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "hit", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions();
    const key = await cacheKey(projectDirectory, options);
    expect(key).not.toBeNull();
    if (key === null) return;

    const cache = createScanResultCache(projectDirectory);
    cache.store(key, basePayload(projectDirectory));

    expect(cache.lookup(key)?.diagnostics).toEqual([diagnostic(projectDirectory)]);
  });

  it("misses the unchanged Git key after ignored Hook callers appear or change", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "service-hook-closure", {
      packageJsonExtras: { private: true },
      files: {
        ".gitignore": "src/ignored/\n",
        "src/slots.ts":
          'import { useState } from "react"; class SlotService { useSlots = () => useState(0); } export const service = new SlotService();',
        "src/App.tsx":
          'import { service } from "./slots"; export function App() { service.useSlots(); return null; }',
      },
    });
    const ignoredDirectory = path.join(projectDirectory, "src", "ignored");
    fs.mkdirSync(ignoredDirectory);
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");
    const payload = basePayload(projectDirectory, {
      analyzedFiles: ["src/slots.ts", "src/App.tsx"],
    });
    createScanResultCache(projectDirectory).store(key, payload);
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    expect(lookup()?.crossFileClosureSnapshot?.directoryPaths).toContain(ignoredDirectory);

    const caller = path.join(ignoredDirectory, "caller.ts");
    fs.writeFileSync(caller, 'import { service } from "../slots"; service.useSlots();');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(caller);
    expect(lookup()).not.toBeNull();

    const html = path.join(ignoredDirectory, "page.html");
    fs.writeFileSync(html, "<div>quiet</div>");
    createScanResultCache(projectDirectory).store(key, payload);
    expect(
      lookup()?.crossFileClosureSnapshot?.contentPaths.map((contentPath) =>
        path.normalize(contentPath),
      ),
    ).toContain(html);
    fs.writeFileSync(
      html,
      '<script type=module>import { service } from "../slots"; service.useSlots();</script>',
    );
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
  });

  it("invalidates unchanged source when an ignored imperative-handle provider changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "imperative-handle-closure", {
      packageJsonExtras: { private: true },
      files: {
        ".gitignore": "src/ignored/\n",
        "src/App.tsx": `import { forwardRef, useEffect } from "react";
import { useEditor } from "./useEditor";
export const App = forwardRef(function App({ enabled }, ref) {
  const cell = useEditor(enabled);
  useEffect(() => {
    if (typeof ref === "function") { ref(cell.current); } else if (ref) { ref.current = cell.current; }
    return () => { if (typeof ref === "function") { ref(null); } else if (ref) { ref.current = null; } };
  }, []);
  return null;
});`,
        "src/useEditor.ts": `import { useEffect, useRef } from "react";
import { configure } from "./ignored/provider";
class Handle { update() {} destroy() {} }
export function useEditor(enabled) {
  const cell = useRef(null);
  useEffect(() => { if (!cell.current) { cell.current = new Handle(); } if (enabled) configure(cell); }, []);
  useEffect(() => () => { if (cell.current) { cell.current.destroy(); cell.current = null; } }, []);
  return cell;
}`,
      },
    });
    const ignoredDirectory = path.join(projectDirectory, "src", "ignored");
    fs.mkdirSync(ignoredDirectory);
    const provider = path.join(ignoredDirectory, "provider.ts");
    const stock = "export function configure(cell) { cell.current.update(); }";
    fs.writeFileSync(provider, stock);
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture key");
    createScanResultCache(projectDirectory).store(
      key,
      basePayload(projectDirectory, {
        analyzedFiles: ["src/App.tsx"],
      }),
    );
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    expect(
      lookup()?.crossFileClosureSnapshot?.contentPaths.map((filename) => path.normalize(filename)),
    ).toContain(path.normalize(provider));
    fs.writeFileSync(provider, "export function configure(cell) { cell.current = 7; }");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.writeFileSync(provider, stock);
    expect(lookup()).not.toBeNull();
    fs.unlinkSync(provider);
    expect(lookup()).toBeNull();
  });

  it("invalidates Node timer results when ignored nested runtime inputs change", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "node-timer-closure", {
      packageJsonExtras: { private: true, engines: { node: ">=22" } },
      files: {
        ".gitignore": "/src/polling/package.json\n/src/polling/rollup.config.mjs\n",
        "src/polling/App.tsx": String.raw`import { setInterval } from "node\x3atimers";
import { useLayoutEffect as usePollingLayout } from "react";
export function App() {
  usePollingLayout(() => {
    const timer = setInterval(() => refresh(), 1000);
    return () => timer[Symbol.dispose]();
  }, []);
  return null;
}`,
      },
    });
    const pollingDirectory = path.join(projectDirectory, "src", "polling");
    const nestedManifest = path.join(pollingDirectory, "package.json");
    const nestedConfig = path.join(pollingDirectory, "rollup.config.mjs");
    const supportedManifest = '{"engines":{"node":">=22"}}';
    fs.writeFileSync(nestedManifest, supportedManifest);
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");
    const payload = basePayload(projectDirectory, { analyzedFiles: ["src/polling/App.tsx"] });
    const store = () => createScanResultCache(projectDirectory).store(key, payload);
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    store();
    const snapshot = lookup()?.crossFileClosureSnapshot;
    expect(snapshot?.contentPaths.map((filename) => path.normalize(filename))).toContain(
      nestedManifest,
    );
    expect(snapshot?.existencePaths.map((filename) => path.normalize(filename))).toContain(
      nestedConfig,
    );

    fs.writeFileSync(nestedManifest, '{"engines":{"node":">=22 || ^18.17"}}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.writeFileSync(nestedManifest, supportedManifest);
    expect(lookup()).not.toBeNull();

    fs.writeFileSync(nestedConfig, "export default {};");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(nestedConfig);
    expect(lookup()).not.toBeNull();

    fs.unlinkSync(nestedManifest);
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    store();
    expect(lookup()).not.toBeNull();
    fs.writeFileSync(nestedManifest, supportedManifest);
    expect(lookup()).toBeNull();
  });

  it("invalidates cached numeric state history results when the React provider changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "numeric-history-closure", {
      files: {
        ".gitignore": "node_modules/\n/src/tsconfig.json\n",
        "src/use-total.ts": String.raw`import { useSt\u0061te as readState, useEffect as register } from "react";
export const useTotal = (input) => {
  const step = typeof input === "number" ? 2 : 1;
  const [total, setTotal] = readState(0);
  const add = (increment) => {
    const next = total + increment;
    setTotal(next);
  };
  register(() => { add(step); }, [input]);
  return total;
};`,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");
    const payload = basePayload(projectDirectory, { analyzedFiles: ["src/use-total.ts"] });
    const store = () => createScanResultCache(projectDirectory).store(key, payload);
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);

    const config = path.join(projectDirectory, "src", "tsconfig.json");
    const renderer = path.join(projectDirectory, "src", "node_modules", "react-dom");
    const manifest = path.join(renderer, "package.json");
    store();
    expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(renderer);
    expect(lookup()?.crossFileClosureSnapshot?.contentPaths).toContain(config);

    fs.mkdirSync(renderer, { recursive: true });
    fs.writeFileSync(manifest, '{"name":"react-dom","version":"0.0.0"}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    store();
    expect(lookup()?.crossFileClosureSnapshot?.contentPaths).toContain(manifest);

    fs.writeFileSync(config, '{"compilerOptions":{"paths":{"react":["./renderer"]}}}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(config);
    expect(lookup()).not.toBeNull();

    fs.writeFileSync(manifest, '{"name":"react-dom","version":"0.0.1"}');
    expect(lookup()).toBeNull();
  });

  it("invalidates cached parent snapshot results when their React renderer resolution changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "snapshot-renderer-closure", {
      files: {
        ".gitignore": "/src/report/tsconfig.json\n/src/report/package.json\nnode_modules/\n",
        "src/report/App.tsx": String.raw`import { createElement, useEffect, useState } from "react";
import { createRoot } from "react-dom\x2fclient";
const Report = () => null;
createRoot(document.body).render(createElement(Report, { committed: "ready" }));`,
      },
    });
    const ownerDirectory = path.join(projectDirectory, "src", "report");
    const resolver = path.join(ownerDirectory, "tsconfig.json");
    const manifest = path.join(ownerDirectory, "package.json");
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");
    const payload = basePayload(projectDirectory, { analyzedFiles: ["src/report/App.tsx"] });
    const store = () => createScanResultCache(projectDirectory).store(key, payload);
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    store();
    expect(lookup()?.crossFileClosureSnapshot?.contentPaths).toContain(resolver);
    expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(manifest);

    for (const installedPackage of ["react", "react-dom"]) {
      const providerDirectory = path.join(ownerDirectory, "node_modules", installedPackage);
      expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(providerDirectory);
      fs.mkdirSync(providerDirectory, { recursive: true });
      fs.writeFileSync(
        path.join(providerDirectory, "package.json"),
        JSON.stringify({ name: installedPackage, version: "0.0.0" }),
      );
      expect(await cacheKey(projectDirectory, options)).toBe(key);
      expect(lookup()).toBeNull();
      store();
      expect(lookup()?.crossFileClosureSnapshot?.contentPaths).toContain(
        path.join(providerDirectory, "package.json"),
      );
      fs.rmSync(providerDirectory, { recursive: true });
      expect(lookup()).toBeNull();
      store();
    }

    fs.writeFileSync(resolver, '{"compilerOptions":{"paths":{"react-dom/client":["./renderer"]}}}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(resolver);
    expect(lookup()).not.toBeNull();

    fs.writeFileSync(manifest, '{"dependencies":{"react-dom":"npm:custom-renderer@1.0.0"}}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    store();
    expect(lookup()).not.toBeNull();
    fs.unlinkSync(manifest);
    expect(lookup()).toBeNull();
  });

  it("preserves each native React provider decision across whole and sidecar cache writes", async () => {
    const file = "src/nested/Panel.tsx";
    const config = "src/nested/vite.config.ts";
    const projectDirectory = setupReactProject(tempDirectory, "frozen-react-state-provider", {
      files: {
        ".gitignore": config + "\n",
        [file]: `
          import { useState as useReactState, useEffect } from "react";
          const identity = (value: number) => value;
          const keep = identity;
          export function Panel({ reset }: { reset: number }) {
            const [source, setSource] = useReactState(0);
            const update = setSource;
            const [view, setView] = useReactState("");
            useEffect(() => { update(keep); }, [reset]);
            useEffect(() => { setView("Value: " + source); }, [source]);
            return <button onClick={() => setSource(5)}>{view}</button>;
          }
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");
    const absoluteConfig = path.join(projectDirectory, config);
    const addConfig = () =>
      fs.writeFileSync(
        absoluteConfig,
        'export default { resolve: { alias: { react: "./alternate-react.cjs" } } };',
      );
    const removeConfig = () => fs.unlinkSync(absoluteConfig);
    const project = buildTestProject({ rootDirectory: projectDirectory });
    const scan = async (afterObservation?: () => void) => {
      let observed: ReactStateProviderSnapshot | undefined;
      const diagnostics = await runOxlint({
        rootDirectory: projectDirectory,
        project,
        perFileLintCacheEnabled: true,
        sidecarLintCacheEnabled: true,
        userConfig: { rules: { "react-doctor/no-effect-chain": "warn" } },
        onReactStateProviderSnapshot: (snapshot) => {
          observed = snapshot;
          afterObservation?.();
        },
      });
      if (!observed) throw new Error("missing the native provider observation");
      const warnings = diagnostics.filter(({ rule }) => rule === "no-effect-chain");
      const payload = basePayload(projectDirectory, {
        analyzedFiles: [file],
        diagnostics: warnings,
        reactStateProviderSnapshot: observed,
      });
      createScanResultCache(projectDirectory).store(key, payload);
      return warnings;
    };
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);

    expect(await scan()).toHaveLength(0);
    expect(lookup()?.diagnostics).toHaveLength(0);
    expect(await scan(addConfig)).toHaveLength(0);
    expect(lookup()).toBeNull();

    const configured = await scan();
    expect(configured).toHaveLength(1);
    expect(lookup()?.diagnostics).toEqual(configured);
    expect(await scan(removeConfig)).toEqual(configured);
    expect(lookup()).toBeNull();

    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(await scan()).toHaveLength(0);
    expect(lookup()?.diagnostics).toHaveLength(0);
  });

  it("merges entries stored by independently loaded cache instances", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "merged-writers", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const firstCache = createScanResultCache(projectDirectory);
    const secondCache = createScanResultCache(projectDirectory);

    firstCache.store("first", basePayload(projectDirectory));
    secondCache.store("second", basePayload(projectDirectory));

    const reloadedCache = createScanResultCache(projectDirectory);
    expect(reloadedCache.lookup("first")).not.toBeNull();
    expect(reloadedCache.lookup("second")).not.toBeNull();
  });

  it("drops malformed persisted payloads instead of throwing during lookup", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "malformed-payload", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const cacheFilePath = path.join(
      resolveReactDoctorCacheDir(projectDirectory),
      SCAN_RESULT_CACHE_FILENAME,
    );
    fs.mkdirSync(path.dirname(cacheFilePath), { recursive: true });
    fs.writeFileSync(
      cacheFilePath,
      JSON.stringify({
        version: SCAN_RESULT_CACHE_SCHEMA_VERSION,
        entries: [{ key: "malformed", createdAtMs: Date.now(), payload: { diagnostics: [] } }],
      }),
    );

    expect(createScanResultCache(projectDirectory).lookup("malformed")).toBeNull();
  });

  it("honors REACT_DOCTOR_CACHE_DIR so the action-persisted dir carries the scan cache", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "cache-dir-override", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const overrideDirectory = path.join(tempDirectory, "ci-cache");
    const previousValue = process.env.REACT_DOCTOR_CACHE_DIR;
    try {
      process.env.REACT_DOCTOR_CACHE_DIR = overrideDirectory;
      const key = await cacheKey(projectDirectory, baseOptions());
      expect(key).not.toBeNull();
      if (key === null) return;
      createScanResultCache(projectDirectory).store(key, basePayload(projectDirectory));

      const persistedFiles = fs.readdirSync(overrideDirectory, { recursive: true });
      expect(persistedFiles.some((entry) => String(entry).endsWith("scan-cache.json"))).toBe(true);
      expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
    } finally {
      if (previousValue === undefined) delete process.env.REACT_DOCTOR_CACHE_DIR;
      else process.env.REACT_DOCTOR_CACHE_DIR = previousValue;
    }
  });

  it("keys identically across a fresh-checkout mtime bump of config and dotenv files", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "fresh-checkout", {
      files: {
        "src/App.tsx": "export const App = () => <div />;\n",
        "doctor.config.json": JSON.stringify({ warnings: true }),
        ".gitignore": ".env\n",
        ".env": "API_KEY=value\n",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const keyBefore = await cacheKey(projectDirectory, baseOptions());
    expect(keyBefore).not.toBeNull();

    // A fresh CI checkout re-creates every file: same bytes, new mtimes.
    const bumpedDate = new Date(Date.now() + 60_000);
    for (const fileName of ["package.json", "doctor.config.json", ".env"]) {
      fs.utimesSync(path.join(projectDirectory, fileName), bumpedDate, bumpedDate);
    }
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(keyBefore);
  });

  // The cache is deliberately NOT keyed on `--max-duration`: it's safe to serve
  // a stored payload to a budgeted run because only COMPLETE scans are ever
  // stored. A budget-truncated run (lint partial or dead-code skipped) must be
  // barred here, so a `--max-duration` cache hit can only ever be a complete
  // result — honoring the max budget without replaying a stale partial.
  it("never stores a budget-truncated (or otherwise incomplete) scan", async () => {
    const directory = tempDirectory;
    expect(shouldStoreScanPayload(basePayload(directory))).toBe(true);
    expect(
      shouldStoreScanPayload(
        basePayload(directory, {
          lintPartialFailures: ["12 file(s) skipped — max scan duration reached (a.tsx, +11 more)"],
        }),
      ),
    ).toBe(false);
    expect(shouldStoreScanPayload(basePayload(directory, { didDeadCodeFail: true }))).toBe(false);
    expect(shouldStoreScanPayload(basePayload(directory, { didLintFail: true }))).toBe(false);
  });

  it("misses when commit, config, version, or selected files change", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "miss", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions();
    const originalKey = await cacheKey(projectDirectory, options);
    expect(originalKey).not.toBeNull();

    expect(await cacheKey(projectDirectory, options, "999.0.0")).not.toBe(originalKey);
    expect(
      await cacheKey(projectDirectory, baseOptions({ includePaths: ["src/App.tsx"] })),
    ).not.toBe(originalKey);
    expect(
      await cacheKey(
        projectDirectory,
        baseOptions({ excludedProjectDirectories: [path.join(projectDirectory, "packages/web")] }),
      ),
    ).not.toBe(originalKey);
    // `--no-supply-chain` must not share a key with a supply-chain-on run at the
    // same commit — the flag no longer rides the keyed `userConfig` blob.
    expect(await cacheKey(projectDirectory, baseOptions({ supplyChain: false }))).not.toBe(
      originalKey,
    );
    expect(
      await cacheKey(
        projectDirectory,
        baseOptions({ includedTags: new Set(["design"]), includeTagDefaults: true }),
      ),
    ).not.toBe(originalKey);
    const alternateNodeBinaryPath = path.join(tempDirectory, "fake-node");
    fs.writeFileSync(alternateNodeBinaryPath, "node-a");
    expect(await cacheKey(projectDirectory, options, VERSION, alternateNodeBinaryPath)).not.toBe(
      originalKey,
    );

    fs.writeFileSync(
      path.join(projectDirectory, "doctor.config.json"),
      JSON.stringify({ rules: {} }),
    );
    // An uncommitted config no longer bails the key — the dirty-worktree
    // fingerprint folds it in, so the key exists but differs from clean.
    expect(await cacheKey(projectDirectory, options)).not.toBeNull();
    expect(await cacheKey(projectDirectory, options)).not.toBe(originalKey);

    commitAll(projectDirectory, "config");
    const configCommitKey = await cacheKey(projectDirectory, options);
    expect(configCommitKey).not.toBeNull();
    expect(configCommitKey).not.toBe(originalKey);

    fs.writeFileSync(
      path.join(projectDirectory, "src", "App.tsx"),
      "export const App = () => <main />;\n",
    );
    commitAll(projectDirectory, "source");
    expect(await cacheKey(projectDirectory, options)).not.toBe(configCommitKey);
  });

  it("misses when the lint batch ordering changes", async () => {
    // Batch ordering (`cost` vs `arrival`) can change which files trip the
    // spawn timeout and get dropped, so a `cost` payload must not be served to
    // an `arrival` lookup at the same commit.
    const projectDirectory = setupReactProject(tempDirectory, "ordering", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions();
    const previousOrdering = process.env.REACT_DOCTOR_LINT_BATCH_ORDERING;
    try {
      delete process.env.REACT_DOCTOR_LINT_BATCH_ORDERING;
      const defaultOrderingKey = await cacheKey(projectDirectory, options);
      expect(defaultOrderingKey).not.toBeNull();
      // The default ordering is `cost`; rolling back to `arrival` must change the key.
      process.env.REACT_DOCTOR_LINT_BATCH_ORDERING = "arrival";
      expect(await cacheKey(projectDirectory, options)).not.toBe(defaultOrderingKey);
    } finally {
      if (previousOrdering === undefined) {
        delete process.env.REACT_DOCTOR_LINT_BATCH_ORDERING;
      } else {
        process.env.REACT_DOCTOR_LINT_BATCH_ORDERING = previousOrdering;
      }
    }
  });

  it("honors REACT_DOCTOR_NO_CACHE", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "disabled", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const previousValue = process.env.REACT_DOCTOR_NO_CACHE;
    try {
      process.env.REACT_DOCTOR_NO_CACHE = "true";
      expect(await cacheKey(projectDirectory, baseOptions())).toBeNull();
    } finally {
      if (previousValue === undefined) {
        delete process.env.REACT_DOCTOR_NO_CACHE;
      } else {
        process.env.REACT_DOCTOR_NO_CACHE = previousValue;
      }
    }
  });

  it("does not cache when git hides tracked file changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "hidden-state", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    spawnSync("git", ["update-index", "--assume-unchanged", "src/App.tsx"], {
      cwd: projectDirectory,
    });

    expect(await cacheKey(projectDirectory, baseOptions())).toBeNull();
  });

  it("does not cache a .git-less checkout git resolves to an enclosing repository", async () => {
    // The mining/benchmark layout: an enclosing "runner" repo gitignores a
    // clones/ directory into which different projects are materialized at the
    // same path with .git stripped. Every git probe from the clone resolves
    // the runner repo — whose HEAD and worktree state cannot see the clone's
    // contents — so without the tracking-state gate two different projects at
    // this path key identically and replay each other's diagnostics.
    const runnerDirectory = path.join(tempDirectory, "runner");
    fs.mkdirSync(runnerDirectory, { recursive: true });
    fs.writeFileSync(path.join(runnerDirectory, ".gitignore"), "clones/\n");
    initGitRepo(runnerDirectory, { commit: true });
    const projectDirectory = setupReactProject(runnerDirectory, "clones/app", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });

    expect(await cacheKey(projectDirectory, baseOptions())).toBeNull();
  });

  it("still caches a tracked workspace-member subdirectory", async () => {
    const repositoryDirectory = path.join(tempDirectory, "workspace");
    fs.mkdirSync(repositoryDirectory, { recursive: true });
    const projectDirectory = setupReactProject(repositoryDirectory, "packages/app", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(repositoryDirectory, { commit: true });

    expect(await cacheKey(projectDirectory, baseOptions())).not.toBeNull();
  });

  describe("replay verification", () => {
    it("misses when the manifest content changed since the payload was stored", async () => {
      const projectDirectory = setupReactProject(tempDirectory, "manifest-drift", {
        files: { "src/App.tsx": "export const App = () => <div />;\n" },
      });
      initGitRepo(projectDirectory, { commit: true });
      const key = await cacheKey(projectDirectory, baseOptions());
      expect(key).not.toBeNull();
      if (key === null) return;
      createScanResultCache(projectDirectory).store(key, basePayload(projectDirectory));
      expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();

      // A different project materialized at the same path (same cache key by
      // hypothesis of a keying bug) must read as a miss, not a replay.
      fs.writeFileSync(
        path.join(projectDirectory, "package.json"),
        JSON.stringify({ name: "different-project", dependencies: { react: "^19.0.0" } }),
      );
      expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    });

    it("misses when the stored payload describes another directory", async () => {
      const projectDirectory = setupReactProject(tempDirectory, "directory-drift", {
        files: { "src/App.tsx": "export const App = () => <div />;\n" },
      });
      initGitRepo(projectDirectory, { commit: true });
      const key = await cacheKey(projectDirectory, baseOptions());
      expect(key).not.toBeNull();
      if (key === null) return;
      const cache = createScanResultCache(projectDirectory);
      cache.store(
        key,
        basePayload(projectDirectory, { directory: path.join(tempDirectory, "elsewhere") }),
      );

      expect(cache.lookup(key)).toBeNull();
    });
  });

  it("handles git output larger than Node's default maxBuffer", async () => {
    // `git ls-files -v` exceeds execFileSync's 1 MiB default on repos with
    // ~15-25k tracked files (getsentry/sentry: 1.25 MB); the resulting ENOBUFS
    // surfaced as `null`, which the cache gates read as hidden tracked state —
    // silently disabling the whole-repo cache on exactly the largest repos.
    // A shell alias emits 2 MiB through the production helper without needing
    // a giant fixture repo.
    const projectDirectory = setupReactProject(tempDirectory, "large-output", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });

    const outputSizeChars = 2 * 1024 * 1024;
    const nodeBinaryForShell = process.execPath.replaceAll("\\", "/");
    const output = runGit(projectDirectory, [
      "-c",
      `alias.emit-large-output=!"${nodeBinaryForShell}" -e "process.stdout.write('x'.repeat(${outputSizeChars}))"`,
      "emit-large-output",
    ]);
    expect(output?.length).toBe(outputSizeChars);
  });

  describe("dirty worktree fingerprint", () => {
    const setupCleanProject = (caseId: string): string => {
      const projectDirectory = setupReactProject(tempDirectory, caseId, {
        files: { "src/App.tsx": "export const App = () => <div />;\n" },
      });
      initGitRepo(projectDirectory, { commit: true });
      return projectDirectory;
    };

    it("keys a clean tree identically across runs", async () => {
      const projectDirectory = setupCleanProject("clean-stable");
      const firstKey = await cacheKey(projectDirectory, baseOptions());
      expect(firstKey).not.toBeNull();
      expect(await cacheKey(projectDirectory, baseOptions())).toBe(firstKey);
    });

    it("keys an untracked file distinctly from clean, stably across identical states", async () => {
      const projectDirectory = setupCleanProject("untracked");
      const cleanKey = await cacheKey(projectDirectory, baseOptions());
      fs.writeFileSync(path.join(projectDirectory, "scratch.txt"), "x\n");
      const dirtyKey = await cacheKey(projectDirectory, baseOptions());
      expect(dirtyKey).not.toBeNull();
      expect(dirtyKey).not.toBe(cleanKey);
      expect(await cacheKey(projectDirectory, baseOptions())).toBe(dirtyKey);
    });

    it("misses when dirty content is edited, and rejoins the clean key when reverted", async () => {
      const projectDirectory = setupCleanProject("edited");
      const cleanKey = await cacheKey(projectDirectory, baseOptions());
      const appPath = path.join(projectDirectory, "src", "App.tsx");
      const committedSource = fs.readFileSync(appPath, "utf8");
      fs.writeFileSync(appPath, "export const App = () => <main />;\n");
      const firstDirtyKey = await cacheKey(projectDirectory, baseOptions());
      expect(firstDirtyKey).not.toBeNull();
      expect(firstDirtyKey).not.toBe(cleanKey);
      fs.writeFileSync(appPath, "export const App = () => <section />;\n");
      const secondDirtyKey = await cacheKey(projectDirectory, baseOptions());
      expect(secondDirtyKey).not.toBe(firstDirtyKey);
      expect(secondDirtyKey).not.toBe(cleanKey);
      fs.writeFileSync(appPath, committedSource);
      expect(await cacheKey(projectDirectory, baseOptions())).toBe(cleanKey);
    });

    it("keys staged and unstaged states of the same content differently", async () => {
      const projectDirectory = setupCleanProject("staged");
      fs.writeFileSync(
        path.join(projectDirectory, "src", "App.tsx"),
        "export const App = () => <main />;\n",
      );
      const unstagedKey = await cacheKey(projectDirectory, baseOptions());
      spawnSync("git", ["add", "src/App.tsx"], { cwd: projectDirectory });
      const stagedKey = await cacheKey(projectDirectory, baseOptions());
      expect(unstagedKey).not.toBeNull();
      expect(stagedKey).not.toBeNull();
      expect(stagedKey).not.toBe(unstagedKey);
    });

    it("keys a deleted file distinctly from clean and from a modified one", async () => {
      const projectDirectory = setupCleanProject("deleted");
      const cleanKey = await cacheKey(projectDirectory, baseOptions());
      const appPath = path.join(projectDirectory, "src", "App.tsx");
      fs.writeFileSync(appPath, "export const App = () => <main />;\n");
      const modifiedKey = await cacheKey(projectDirectory, baseOptions());
      fs.rmSync(appPath);
      const deletedKey = await cacheKey(projectDirectory, baseOptions());
      expect(deletedKey).not.toBeNull();
      expect(deletedKey).not.toBe(cleanKey);
      expect(deletedKey).not.toBe(modifiedKey);
      expect(await cacheKey(projectDirectory, baseOptions())).toBe(deletedKey);
    });

    it("parses rename records (including paths with spaces) into a stable key", async () => {
      const projectDirectory = setupCleanProject("renamed");
      const cleanKey = await cacheKey(projectDirectory, baseOptions());
      spawnSync("git", ["mv", "src/App.tsx", "src/My App.tsx"], { cwd: projectDirectory });
      const renamedKey = await cacheKey(projectDirectory, baseOptions());
      expect(renamedKey).not.toBeNull();
      expect(renamedKey).not.toBe(cleanKey);
      expect(await cacheKey(projectDirectory, baseOptions())).toBe(renamedKey);
    });

    it("fingerprints files inside untracked directories individually", async () => {
      const projectDirectory = setupCleanProject("untracked-dir");
      fs.mkdirSync(path.join(projectDirectory, "notes"));
      fs.writeFileSync(path.join(projectDirectory, "notes", "todo.txt"), "a\n");
      const firstKey = await cacheKey(projectDirectory, baseOptions());
      expect(firstKey).not.toBeNull();
      fs.writeFileSync(path.join(projectDirectory, "notes", "todo.txt"), "b\n");
      expect(await cacheKey(projectDirectory, baseOptions())).not.toBe(firstKey);
    });

    it("bails to null when the dirty set exceeds the entry bound", async () => {
      const projectDirectory = setupCleanProject("oversized");
      const scratchDirectory = path.join(projectDirectory, "scratch");
      fs.mkdirSync(scratchDirectory);
      for (
        let fileIndex = 0;
        fileIndex <= SCAN_RESULT_CACHE_MAX_DIRTY_STATUS_ENTRY_COUNT;
        fileIndex += 1
      ) {
        fs.writeFileSync(path.join(scratchDirectory, `file-${fileIndex}.txt`), String(fileIndex));
      }
      expect(await cacheKey(projectDirectory, baseOptions())).toBeNull();
    });

    it("disables caching when an oversized dirty file cannot be content-hashed", async () => {
      const projectDirectory = setupCleanProject("oversized-file");
      const pluginPath = path.join(projectDirectory, "custom-rule.cjs");
      const fileSize = SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES + 1;
      fs.writeFileSync(pluginPath, "a".repeat(fileSize));
      const originalStat = fs.statSync(pluginPath);
      expect(await cacheKey(projectDirectory, baseOptions())).toBeNull();

      fs.writeFileSync(pluginPath, "b".repeat(fileSize));
      fs.utimesSync(pluginPath, originalStat.atime, originalStat.mtime);
      expect(await cacheKey(projectDirectory, baseOptions())).toBeNull();
    });

    it("keys gitignored dotenv files the security scan reads", async () => {
      const projectDirectory = setupReactProject(tempDirectory, "dotenv", {
        files: {
          "src/App.tsx": "export const App = () => <div />;\n",
          ".gitignore": ".env\n",
          ".env": "API_KEY=first\n",
        },
      });
      initGitRepo(projectDirectory, { commit: true });
      const firstKey = await cacheKey(projectDirectory, baseOptions());
      expect(firstKey).not.toBeNull();
      fs.writeFileSync(path.join(projectDirectory, ".env"), "API_KEY=second-value\n");
      expect(await cacheKey(projectDirectory, baseOptions())).not.toBe(firstKey);
    });
  });

  it("reuses diagnostics when rerendering with verbose enabled", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "verbose", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    const quietOptions = baseOptions();
    const firstResult = await inspect(projectDirectory, {
      lint: false,
      deadCode: false,
      noScore: true,
      silent: true,
    });
    const key = await cacheKey(projectDirectory, quietOptions);
    expect(key).not.toBeNull();
    if (key === null) return;

    createScanResultCache(projectDirectory).store(key, {
      diagnostics: [diagnostic(projectDirectory)],
      score: firstResult.score,
      project: firstResult.project,
      userConfig: null,
      didLintFail: false,
      lintFailureReason: null,
      lintPartialFailures: [],
      didDeadCodeFail: false,
      deadCodeFailureReason: null,
      deadCodeOverlapped: false,
      directory: projectDirectory,
      scannedFileCount: firstResult.scannedFileCount ?? firstResult.project.sourceFileCount,
      scannedFilePaths: firstResult.scannedFilePaths ?? [],
      scanElapsedMilliseconds: firstResult.scanElapsedMilliseconds ?? 0,
      baselineDelta: undefined,
      lintFailureReasonKind: null,
      supplyChainOverlapTimedOut: false,
      suppressedRuleCounts: [],
    });

    const verboseResult = await inspect(projectDirectory, {
      lint: false,
      deadCode: false,
      noScore: true,
      silent: true,
      verbose: true,
    });

    expect(verboseResult.diagnostics).toEqual([diagnostic(projectDirectory)]);
  });
});
