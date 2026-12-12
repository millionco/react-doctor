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
  type ReactDoctorConfig,
} from "@react-doctor/core";
import {
  captureJsxRuntimeConfigSnapshot,
  captureReactStateProviderSnapshot,
} from "oxlint-plugin-react-doctor/core";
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
  SCAN_RESULT_CACHE_WORKSPACE_DEPENDENCY_SECTIONS,
} from "../src/cli/utils/constants.js";
import { runGit } from "../src/cli/utils/git-hook-shared.js";
import * as delegatedIntervalCache from "../src/cli/utils/has-delegated-interval-evidence-candidate.js";
import { canUseWorkspaceIndependentScanCache } from "../src/cli/utils/can-use-workspace-independent-scan-cache.js";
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
  userConfig: ReactDoctorConfig | null = null,
): Promise<string | null> =>
  buildScanResultCacheKey({
    projectDirectory,
    version,
    nodeBinaryPath,
    options,
    userConfig,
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
  it.each(["vite build", "tsc && vite build"])(
    "bypasses only eligible standalone index-key lint replay for %s",
    async (build) => {
      const projectDirectory = setupReactProject(tempDirectory, "standalone-vite-index", {
        files: { "vite.config.ts": "export default {};" },
      });
      const manifestFile = path.join(projectDirectory, "package.json");
      const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
      fs.writeFileSync(
        manifestFile,
        JSON.stringify({ ...manifest, private: true, scripts: { build } }),
      );
      initGitRepo(projectDirectory, { commit: true });
      expect(await cacheKey(projectDirectory, baseOptions({ lint: true }))).toBeNull();
      expect(await cacheKey(projectDirectory, baseOptions({ lint: false }))).not.toBeNull();
      expect(
        await cacheKey(
          projectDirectory,
          baseOptions({ lint: true }),
          VERSION,
          null,
          createScanResultCacheInvocationState(),
          {
            rules: { "react-doctor/no-array-index-as-key": "off" },
          },
        ),
      ).not.toBeNull();
    },
  );

  it("keeps selected R3F replay independent of the Vite index-key rule", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "standalone-vite-r3f", {
      files: {
        "vite.config.ts": "export default {};",
        "package-lock.json": "{}",
        "node_modules/.package-lock.json": "{}",
        "node_modules/@react-three/fiber/package.json": '{"name":"@react-three/fiber"}',
        "node_modules/vite/package.json": '{"name":"vite"}',
      },
    });
    const manifestFile = path.join(projectDirectory, "package.json");
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    fs.writeFileSync(
      manifestFile,
      JSON.stringify({ ...manifest, private: true, scripts: { build: "tsc && vite build" } }),
    );
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = (rules: NonNullable<ReactDoctorConfig["rules"]>, requestedOptions = options) =>
      cacheKey(
        projectDirectory,
        requestedOptions,
        VERSION,
        null,
        createScanResultCacheInvocationState(),
        { rules },
      );
    expect(await key({ "react-doctor/no-array-index-as-key": "off" })).toBeNull();
    expect(await key({ "react-doctor/r3f-no-state-in-pointer-move": "off" })).toBeNull();
    expect(
      await key({
        "react-doctor/no-array-index-as-key": "off",
        "react-doctor/r3f-no-state-in-pointer-move": "off",
      }),
    ).not.toBeNull();
    fs.writeFileSync(manifestFile, JSON.stringify(manifest));
    const indexRuleOff = { "react-doctor/no-array-index-as-key": "off" } as const;
    expect(await key(indexRuleOff)).not.toBeNull();
    expect(
      await key(
        indexRuleOff,
        baseOptions({
          lint: true,
          baseline: { ref: "HEAD", baseFiles: ["src/App.tsx"], headFiles: ["src/App.tsx"] },
        }),
      ),
    ).toBeNull();
  });

  it("bypasses whole-scan replay when the opted-in CRA JSX compiler is present", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "cra-jsx-scope-cache", {
      files: { "src/App.jsx": "export const App = () => <main />;" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true, adoptExistingLintConfig: false });
    const jsxScope: ReactDoctorConfig = { rules: { "react-doctor/react-in-jsx-scope": "warn" } };
    const key = () =>
      cacheKey(
        projectDirectory,
        options,
        VERSION,
        null,
        createScanResultCacheInvocationState(),
        jsxScope,
      );
    expect(await key()).not.toBeNull();
    fs.mkdirSync(path.join(projectDirectory, "node_modules", "react-scripts"), {
      recursive: true,
    });
    expect(await key()).toBeNull();
    expect(await cacheKey(projectDirectory, options)).not.toBeNull();
  });

  it("bypasses a workspace Vite lint cache when the hotkeys provider appears", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "packages/ui", {
      files: {
        "vite.config.mts": "export default {};",
        "src/hooks.ts":
          'import { useEffect } from "react"; export const usePicker = () => useEffect(() => {}, []);',
      },
    });
    fs.writeFileSync(path.join(tempDirectory, ".gitignore"), "node_modules/\n");
    initGitRepo(tempDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    expect(await cacheKey(projectDirectory, options)).not.toBeNull();

    const supplier = path.join(tempDirectory, "node_modules", "hotkeys-js");
    fs.mkdirSync(supplier, { recursive: true });
    fs.writeFileSync(path.join(supplier, "package.json"), "{}");
    expect(await cacheKey(projectDirectory, options)).toBeNull();
  });

  it("bypasses lint replay when an ignored TSup config appears", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "tsup-runtime-cache", {
      files: {
        ".gitignore": "tsup.config.ts\n",
        "src/App.tsx":
          'import { useMemo } from "react"; export const App = () => useMemo(() => <main />, []);',
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const lint = baseOptions({ lint: true });
    expect(await cacheKey(projectDirectory, lint)).not.toBeNull();

    fs.writeFileSync(path.join(projectDirectory, "tsup.config.ts"), "export default {};");
    expect(await cacheKey(projectDirectory, lint)).toBeNull();
    expect(await cacheKey(projectDirectory, baseOptions({ lint: false }))).not.toBeNull();
  });

  it("bypasses whole-scan replay for verifier-dependent Vite and Jest loading ownership", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "vite-jest-loading-cache", {
      files: {
        "src/App.tsx": "export const App = () => <main />;",
        "vite.config.ts": "export default {};",
        "jest.config.cjs": "module.exports = {};",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    expect(await cacheKey(projectDirectory, baseOptions({ lint: true }))).not.toBeNull();
    fs.mkdirSync(path.join(projectDirectory, "node_modules", "vite"), { recursive: true });
    expect(await cacheKey(projectDirectory, baseOptions({ lint: true }))).toBeNull();
    expect(await cacheKey(projectDirectory, baseOptions({ lint: false }))).not.toBeNull();
  });

  it("rechecks live named Vite build inputs when linting is enabled", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "named-vite-cache", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(projectDirectory, { commit: true });

    expect(await cacheKey(projectDirectory, baseOptions({ lint: true }))).not.toBeNull();
    const devDirectory = path.join(projectDirectory, "dev");
    fs.mkdirSync(devDirectory);
    fs.writeFileSync(path.join(devDirectory, "vite.config.ts"), "export default {};\n");

    expect(await cacheKey(projectDirectory, baseOptions({ lint: true }))).toBeNull();
    expect(await cacheKey(projectDirectory, baseOptions())).not.toBeNull();
  });

  it.each(["react-doctor/react-in-jsx-scope", "react/react-in-jsx-scope", "react-in-jsx-scope"])(
    "bypasses whole-scan replay for Electron renderer compiler reads with %s enabled",
    async (ruleKey) => {
      const projectDirectory = setupReactProject(tempDirectory, "electron-renderer-cache", {
        files: {
          "src/renderer/src/App.jsx": "export const App = () => <main />;",
          "electron.vite.config.mjs": "export default {};",
        },
      });
      initGitRepo(projectDirectory, { commit: true });
      const options = baseOptions({ lint: true, adoptExistingLintConfig: false });
      expect(await cacheKey(projectDirectory, options)).not.toBeNull();
      expect(
        await cacheKey(
          projectDirectory,
          options,
          VERSION,
          null,
          createScanResultCacheInvocationState(),
          {
            rules: { [ruleKey]: "warn" },
          },
        ),
      ).toBeNull();
    },
  );

  it("bypasses whole-scan replay for classic Remix compiler reads with JSX scope enabled", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "classic-remix-cache", {
      files: {
        "app/routes/settings.tsx": "export const Settings = () => <main />;",
        "remix.config.js": "module.exports = {};",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true, adoptExistingLintConfig: false });
    expect(await cacheKey(projectDirectory, options)).not.toBeNull();
    expect(
      await cacheKey(
        projectDirectory,
        options,
        VERSION,
        null,
        createScanResultCacheInvocationState(),
        {
          rules: { "react-doctor/react-in-jsx-scope": "warn" },
        },
      ),
    ).toBeNull();
  });

  it("bypasses whole-scan replay for KKT compiler reads with JSX scope enabled", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "kkt-jsx-scope-cache", {
      files: { "src/App.tsx": "export const App = () => <main />;" },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true, adoptExistingLintConfig: false });
    const key = () =>
      cacheKey(projectDirectory, options, VERSION, null, createScanResultCacheInvocationState(), {
        rules: { "react-doctor/react-in-jsx-scope": "warn" },
      });
    expect(await key()).not.toBeNull();
    fs.writeFileSync(path.join(projectDirectory, ".kktrc.ts"), "export default {};");
    expect(await key()).toBeNull();
    expect(await cacheKey(projectDirectory, options)).not.toBeNull();
  });

  it("bypasses replay when Electron can adopt external lint rules", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "electron-adopted-lint", {
      files: {
        "src/renderer/src/App.jsx": "export const App = () => <main />;",
        "electron.vite.config.mjs": "export default {};",
        ".oxlintrc.json": "{}",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    expect(await cacheKey(projectDirectory, baseOptions({ lint: true }))).toBeNull();
    expect(
      await cacheKey(projectDirectory, baseOptions({ lint: true, adoptExistingLintConfig: false })),
    ).not.toBeNull();
  });

  it("keeps ordinary projects cacheable with the JSX scope rule enabled", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "ordinary-jsx-scope-cache", {
      files: { "src/App.jsx": "export const App = () => <main />;" },
    });
    initGitRepo(projectDirectory, { commit: true });
    expect(
      await cacheKey(
        projectDirectory,
        baseOptions({ lint: true }),
        VERSION,
        null,
        createScanResultCacheInvocationState(),
        {
          rules: { "react-doctor/react-in-jsx-scope": "warn" },
        },
      ),
    ).not.toBeNull();
  });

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

  it("reuses unrelated baseline results for delegated interval-shaped source", async () => {
    const filename = "App.jsx";
    const projectDirectory = setupReactProject(tempDirectory, "ordinary-delegated-interval-cache", {
      skipTsConfig: true,
      files: {
        [filename]: `import { createRoot } from "react-dom/client";
export const start = () => window.setInterval(() => {}, 100);
export const stop = (timer) => window.clearInterval(timer);
`,
      },
    });
    initGitRepo(projectDirectory);
    const ref = commitAll(projectDirectory, "Record an unrelated React 19 baseline");
    const options = baseOptions({
      lint: true,
      supplyChain: false,
      includePaths: [filename],
      baseline: { ref, baseFiles: [filename], headFiles: [filename] },
    });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("the ordinary baseline did not receive a scan cache key");
    const payload = basePayload(projectDirectory, {
      diagnostics: [
        { ...diagnostic(projectDirectory), filePath: path.join(projectDirectory, filename) },
      ],
      analyzedFiles: [filename],
      scannedFilePaths: [filename],
      jsxRuntimeConfigSnapshot: [],
    });
    createScanResultCache(projectDirectory).store(key, payload);

    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual(
      payload.diagnostics,
    );

    fs.writeFileSync(
      path.join(projectDirectory, "package.json"),
      JSON.stringify({
        name: "qualified-delegated-interval-cache",
        dependencies: { react: "18.3.1", "react-dom": "18.3.1", scheduler: "0.23.2" },
      }),
    );
    commitAll(projectDirectory, "Select the qualified package manifest");
    expect(await cacheKey(projectDirectory, options)).toBeNull();

    const fullKey = await cacheKey(projectDirectory, { ...options, baseline: null });
    if (fullKey === null) throw new Error("the qualified full scan did not receive a cache key");
    const canUseLegacyCache = vi
      .spyOn(delegatedIntervalCache, "hasDelegatedIntervalEvidenceCandidate")
      .mockReturnValue(false);
    try {
      createScanResultCache(projectDirectory).store("legacy", payload);
      expect(createScanResultCache(projectDirectory).lookup("legacy")?.diagnostics).toEqual(
        payload.diagnostics,
      );
    } finally {
      canUseLegacyCache.mockRestore();
    }

    expect(createScanResultCache(projectDirectory).lookup("legacy")).toBeNull();
    createScanResultCache(projectDirectory).store(fullKey, payload);
    expect(createScanResultCache(projectDirectory).lookup(fullKey)).toBeNull();
  });

  it("skips whole-result storage when a Stencil compiler collector cannot fingerprint the file", () => {
    const directory = setupReactProject(tempDirectory, "stencil-compiler-cache", {
      files: {
        "src/StencilPanel.tsx": `import { Component, h } from "@stencil/core";
@Component({ tag: "stencil-panel" })
export class StencilPanel {
  render() { return <div class="panel" />; }
}
`,
        "src/ReactPanel.tsx": "export const ReactPanel = () => <div />;\n",
      },
    });
    const cache = createScanResultCache(directory);
    const stencilFiles = ["src/StencilPanel.tsx"];
    const reactFiles = ["src/ReactPanel.tsx"];
    cache.store(
      "stencil",
      basePayload(directory, {
        analyzedFiles: stencilFiles,
        jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(directory, stencilFiles),
      }),
    );
    cache.store(
      "react",
      basePayload(directory, {
        analyzedFiles: reactFiles,
        jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(directory, reactFiles),
      }),
    );

    const reloaded = createScanResultCache(directory);
    expect(reloaded.lookup("stencil")).toBeNull();
    expect(reloaded.lookup("react")?.diagnostics).toEqual([diagnostic(directory)]);
  });

  it("revalidates nested JSX providers even when the Git key stays the same", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "nested-observer-provider", {
      files: {
        ".gitignore": "src/tsconfig.json\n",
        "src/App.tsx": "export const App = () => <div />; // MutationObserver + ResizeObserver\n",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    createScanResultCache(projectDirectory).store(key, {
      ...basePayload(projectDirectory),
      analyzedFiles: ["src/App.tsx"],
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, ["src/App.tsx"]),
    });
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();

    const config = path.join(projectDirectory, "src", "tsconfig.json");
    fs.writeFileSync(
      config,
      "\uFEFF" + JSON.stringify({ compilerOptions: { jsxImportSource: "preact" } }),
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    fs.unlinkSync(config);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
  });

  it("invalidates the same cache key when an ignored nested JSX configuration changes", async () => {
    const sourcePath = "src/nested/Items.tsx";
    const configPath = "src/nested/tsconfig.json";
    const projectDirectory = setupReactProject(tempDirectory, "nested-jsx-config", {
      files: {
        ".gitignore": configPath + "\n",
        [sourcePath]:
          "export const Items = () => <ul>{['a', 'b'].map((value, index) => <li key={index}>{value}</li>)}</ul>;\n",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions();
    const key = await cacheKey(projectDirectory, options);
    expect(key).not.toBeNull();
    if (key === null) return;
    const config = path.join(projectDirectory, configPath);
    const payload = basePayload(projectDirectory, { analyzedFiles: [sourcePath] });
    const observeCompiler = () => captureJsxRuntimeConfigSnapshot(projectDirectory, [sourcePath]);
    const store = (jsxRuntimeConfigSnapshot = observeCompiler()) => {
      createScanResultCache(projectDirectory).store(key, { ...payload, jsxRuntimeConfigSnapshot });
    };
    const storeAndReopen = () => {
      store();
      expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual([
        diagnostic(projectDirectory),
      ]);
    };

    storeAndReopen();
    const stockAtScanStart = observeCompiler();
    fs.writeFileSync(config, '{ "compilerOptions": { "jsxImportSource": "preact" } }');
    // The stock result completed after the ignored config changed. Its old
    // decision must survive serialization, and the current tree must miss.
    store(stockAtScanStart);
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    storeAndReopen();

    fs.writeFileSync(config, '{ "compilerOptions": { "jsxImportSource": "react" } }');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    storeAndReopen();

    fs.writeFileSync(config, '{ "compilerOptions": { "jsxImportSource": "preact" } }');
    const configuredAtScanStart = observeCompiler();
    fs.unlinkSync(config);
    store(configuredAtScanStart);
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
  });

  it.each(["physical", "linked"])(
    "uses the same compiler decision in native lint and per-file cache replay for a %s project",
    async (projectPath) => {
      const file = "src/nested/Items.tsx";
      const physicalProject = setupReactProject(tempDirectory, "frozen-jsx-config", {
        files: {
          [file]: `
          const rows = [{ title: "Menu", items: ["Home", "Settings"] }];
          const Items = () => (
            <section>
              {rows.map(({ title, items }) => (
                <article key={title}>
                  {items.map((item, index) => <p key={index}>{item}</p>)}
                </article>
              ))}
            </section>
          );
          export function App() { return <Items />; }
        `,
        },
      });
      const projectDirectory =
        projectPath === "linked" ? path.join(tempDirectory, "linked-project") : physicalProject;
      if (projectDirectory !== physicalProject) {
        fs.symlinkSync(physicalProject, projectDirectory, "junction");
      }
      const configPath = path.join(projectDirectory, "src/nested/tsconfig.app.json");
      const project = buildTestProject({ rootDirectory: projectDirectory });
      const scan = async (afterObservation?: () => void) => {
        const diagnostics = await runOxlint({
          rootDirectory: projectDirectory,
          project,
          perFileLintCacheEnabled: true,
          sidecarLintCacheEnabled: true,
          onJsxRuntimeConfigSnapshot: afterObservation,
          userConfig: { rules: { "react-doctor/no-array-index-as-key": "warn" } },
        });
        return diagnostics.filter(({ rule }) => rule === "no-array-index-as-key");
      };

      expect(
        await scan(() => {
          fs.writeFileSync(configPath, '{ "compilerOptions": { "jsxImportSource": "preact" } }');
        }),
      ).toHaveLength(0);
      const configured = await scan();
      expect(configured).toHaveLength(1);
      expect(await scan(() => fs.unlinkSync(configPath))).toEqual(configured);
      expect(await scan()).toHaveLength(0);
    },
  );

  it("bounds JSX compiler discovery to the materialized Git tree", () => {
    const materializedRoot = path.join(tempDirectory, "snapshot");
    const project = path.join(materializedRoot, "packages", "app");
    const source = "src/Items.tsx";
    fs.mkdirSync(path.join(project, "src"), { recursive: true });
    fs.writeFileSync(path.join(tempDirectory, ".babelrc.mts"), "export default {};\n");

    expect(captureJsxRuntimeConfigSnapshot(project, [source])).toEqual([
      { directory: path.join(project, "src"), stock: false },
    ]);
    expect(captureJsxRuntimeConfigSnapshot(project, [source], materializedRoot)).toEqual([
      { directory: path.join(project, "src"), stock: true },
    ]);
    fs.writeFileSync(path.join(materializedRoot, ".babelrc.mts"), "export default {};\n");
    expect(captureJsxRuntimeConfigSnapshot(project, [source], materializedRoot)).toEqual([
      { directory: path.join(project, "src"), stock: false },
    ]);
  });

  it("invalidates a baseline comparison when only its inherited JSX configuration changes", async () => {
    const file = "src/Items.tsx";
    const source = [
      'const rows = [{ title: "Menu", items: ["Home", "Settings"] }];',
      "const Items = () => (",
      "  <section>",
      "    {rows.map(({ title, items }) => (",
      "      <article key={title}>",
      "        {items.map((item, index) => <p key={index}>{item}</p>)}",
      "      </article>",
      "    ))}",
      "  </section>",
      ");",
      "export function App() { return <Items />; }",
      "",
    ].join("\n");
    const projectDirectory = setupReactProject(tempDirectory, "baseline-inherited-jsx", {
      files: {
        [file]: source,
        "doctor.config.json": '{"rules":{"react-doctor/no-array-index-as-key":"warn"}}',
      },
    });
    initGitRepo(projectDirectory);
    const ref = commitAll(projectDirectory, "Save the stock baseline");
    fs.writeFileSync(path.join(projectDirectory, file), source + "export const changed = true;\n");
    fs.writeFileSync(
      path.join(projectDirectory, "tsconfig.app.json"),
      '{"compilerOptions":{"jsxImportSource":"preact"}}',
    );
    commitAll(projectDirectory, "Select an alternate JSX runtime for the head");

    const scan = async () => {
      const result = await inspect(projectDirectory, {
        includePaths: [file],
        baseline: { ref, baseFiles: [file], headFiles: [file] },
        deadCode: false,
        supplyChain: false,
        noScore: true,
        silent: true,
      });
      expect(result.baselineDelta?.baseRef).toBe(ref);
      return result.diagnostics.filter(({ rule }) => rule === "no-array-index-as-key");
    };

    const inheritedConfig = path.join(tempDirectory, ".babelrc.mts");
    const stockBaseline = await scan();
    expect(stockBaseline).toHaveLength(1);
    expect(await scan()).toEqual(stockBaseline);
    fs.writeFileSync(inheritedConfig, "export default {};\n");
    const configuredBaseline = await scan();
    expect(configuredBaseline).toEqual([]);
    expect(await scan()).toEqual(configuredBaseline);
    fs.unlinkSync(inheritedConfig);
    expect(await scan()).toEqual(stockBaseline);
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
    const store = () =>
      createScanResultCache(projectDirectory).store(key, {
        ...payload,
        jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, [
          "src/report/App.tsx",
        ]),
      });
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

  it("invalidates cached Hook scope results when an ignored renderer configuration changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "private-root-hook-scope", {
      files: {
        ".gitignore": "/src/.babelrc.json\n",
        "src/App.tsx": String.raw`import { createElement, useState } from "react";
import { createRoot } from "react-dom\x2fclient";
function _3D() {
  const [size] = useState(12);
  return createElement("svg", { width: size });
}
createRoot(document.body).render(createElement(_3D, {}));`,
      },
    });
    const babelConfig = path.join(projectDirectory, "src", ".babelrc.json");
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");
    const cache = createScanResultCache(projectDirectory);
    const analyzedFiles = ["src/App.tsx"];
    cache.store(
      key,
      basePayload(projectDirectory, {
        analyzedFiles,
        jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
      }),
    );
    expect(
      cache
        .lookup(key)
        ?.crossFileClosureSnapshot?.existencePaths.map((filename) => path.normalize(filename)),
    ).toContain(babelConfig);

    fs.writeFileSync(babelConfig, "{}");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(cache.lookup(key)).toBeNull();
    fs.unlinkSync(babelConfig);
    expect(cache.lookup(key)).not.toBeNull();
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
    const analyzedFiles = ["src/slots.ts", "src/App.tsx"];
    const payload = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory).store(key, payload);
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    expect(lookup()?.serviceHookClosureSnapshot?.directoryPaths).toContain(ignoredDirectory);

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
      lookup()?.serviceHookClosureSnapshot?.contentPaths.map((contentPath) =>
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

  it("revalidates a shared window timeout when ignored React configuration changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "shared-window-timeout-provider", {
      files: {
        ".gitignore": "src/tsconfig.json\n",
        "src/App.tsx": `
          import { useEffect } from "react";
          export function App() {
            useEffect(() => {
              let handle: ReturnType<typeof setTimeout>;
              const focus = () => {
                clearTimeout(handle);
                handle = setTimeout(() => {}, 10);
              };
              const blur = () => {
                clearTimeout(handle);
                handle = setTimeout(() => {}, 10);
              };
              window.addEventListener("focus", focus);
              window.addEventListener("blur", blur);
              return () => {
                clearTimeout(handle);
                window.removeEventListener("focus", focus);
                window.removeEventListener("blur", blur);
              };
            }, []);
            return null;
          }
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    const stock = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory).store(key, stock);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
    const nested = path.join(projectDirectory, "src", "tsconfig.json");
    fs.writeFileSync(
      nested,
      JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory).store(key, {
      ...stock,
      diagnostics: [diagnostic(projectDirectory)],
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual([
      diagnostic(projectDirectory),
    ]);
    fs.unlinkSync(nested);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
  });

  it("revalidates a guarded callback provider when an ignored test config appears", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "nested-callback-provider", {
      files: {
        ".gitignore": "src/vitest.config.ts\n",
        "src/App.tsx": String.raw`
          import { "use\x43allback" as memo, "use\x52ef" as ref } from "react";
          export function App() {
            const holder = ref(null);
            if (!holder.current) holder.current = { items: [] };
            const store = holder.current;
            return memo(() => store.items, []);
          }
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    createScanResultCache(projectDirectory).store(key, {
      ...basePayload(projectDirectory),
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();

    const config = path.join(projectDirectory, "src", "vitest.config.ts");
    fs.writeFileSync(config, "export default {};\n");
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    fs.unlinkSync(config);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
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
      let jsxRuntimeConfigSnapshot: ReturnType<typeof captureJsxRuntimeConfigSnapshot> | undefined;
      const diagnostics = await runOxlint({
        rootDirectory: projectDirectory,
        project,
        perFileLintCacheEnabled: true,
        sidecarLintCacheEnabled: true,
        userConfig: { rules: { "react-doctor/no-effect-chain": "warn" } },
        onJsxRuntimeConfigSnapshot: (snapshot) => {
          jsxRuntimeConfigSnapshot = snapshot;
        },
        onReactStateProviderSnapshot: (snapshot) => {
          observed = snapshot;
          afterObservation?.();
        },
      });
      if (!observed || !jsxRuntimeConfigSnapshot)
        throw new Error("missing the native provider observation");
      const warnings = diagnostics.filter(({ rule }) => rule === "no-effect-chain");
      const payload = basePayload(projectDirectory, {
        analyzedFiles: [file],
        diagnostics: warnings,
        reactStateProviderSnapshot: observed,
        jsxRuntimeConfigSnapshot,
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

  it("rejects an append-only verdict captured before the installed provider changed", async () => {
    const file = "src/Registry.tsx";
    const projectDirectory = setupReactProject(tempDirectory, "stale-append-only-provider", {
      files: {
        [file]: `import { useSyncExternalStore } from "react";
          export const Registry = () => useSyncExternalStore(subscribe, getSnapshot)
            .map((Entry, index) => <Entry key={index} />);
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions({ lint: true }));
    if (key === null) throw new Error("missing fixture cache key");
    const analyzedFiles = [file];
    const snapshot = captureReactStateProviderSnapshot(projectDirectory, analyzedFiles);
    expect(snapshot).toMatchObject([
      {
        filename: path.join(projectDirectory, file),
        externalStoreProviders: [{ source: "react", stock: false }],
      },
    ]);
    const makePayload = (stock: boolean) =>
      basePayload(projectDirectory, {
        analyzedFiles,
        jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
        reactStateProviderSnapshot: snapshot.map((decision) => ({
          ...decision,
          externalStoreProviders: [{ source: "react", stock }],
        })),
      });
    createScanResultCache(projectDirectory).store(key, makePayload(true));
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory).store(key, makePayload(false));
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
  });

  it("revalidates an external-store diagnostic when the ignored installed React entry changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "installed-react-provider", {
      files: {
        ".gitignore": "node_modules/\n",
        "src/App.tsx":
          "import { useSyncExternalStore } from 'react'; const store = new Set(); const subscribe = () => () => {}; useSyncExternalStore(subscribe, () => store.size);",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    const payload = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory, true).store(key, payload);
    expect(createScanResultCache(projectDirectory, true).lookup(key)).not.toBeNull();

    const installed = path.join(projectDirectory, "src", "node_modules", "react");
    fs.mkdirSync(installed, { recursive: true });
    fs.writeFileSync(
      path.join(installed, "package.json"),
      JSON.stringify({
        name: "react",
        version: "19.2.5",
        main: "index.js",
        exports: { ".": "./index.js" },
      }),
    );
    const entry = path.join(installed, "index.js");
    fs.writeFileSync(entry, "exports.useSyncExternalStore = () => 0;");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory, true).store(key, {
      ...payload,
      diagnostics: [diagnostic(projectDirectory)],
    });
    expect(createScanResultCache(projectDirectory, true).lookup(key)?.diagnostics).toEqual([
      diagnostic(projectDirectory),
    ]);
    fs.rmSync(installed, { recursive: true, force: true });
    expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();
  });

  it("invalidates guarded timer results when an ignored React override changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "timer-listener-provider-closure", {
      files: {
        ".gitignore": "/src/tsconfig.json\n/src/nested/rollup.config.mjs\n/src/.babelrc.cjs\n",
        "src/nested/App.tsx": String.raw`import { useEffect as useListenerEffect } from "rea\x63t";
export function Panel({ enabled }: { enabled: boolean }) {
  useListenerEffect(() => {
    if (enabled) {
      const handler = () => {};
      const timer = setTimeo\u0075t(() => document.addEventListener("resize", handler), 50);
      return () => {
        clearTimeout(timer);
        document.removeEventListener("resize", handler);
      };
    }
  }, [enabled]);
  return null;
}`,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");

    const resolver = path.join(projectDirectory, "src", "tsconfig.json");
    const bundler = path.join(projectDirectory, "src", "nested", "rollup.config.mjs");
    const transform = path.join(projectDirectory, "src", ".babelrc.cjs");
    const analyzedFiles = ["src/nested/App.tsx"];
    const payload = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    createScanResultCache(projectDirectory).store(key, payload);
    expect(lookup()?.crossFileClosureSnapshot?.contentPaths).toContain(resolver);
    expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(bundler);
    expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(transform);

    fs.writeFileSync(resolver, '{"compilerOptions":{"paths":{"react":["./alternate"]}}}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(resolver);
    expect(lookup()).not.toBeNull();

    fs.writeFileSync(bundler, "export default {};");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(bundler);
    expect(lookup()).not.toBeNull();

    fs.writeFileSync(transform, "module.exports = {};");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(transform);
    expect(lookup()).not.toBeNull();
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
    const analyzedFiles = ["src/use-total.ts"];
    const payload = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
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

  it("invalidates class listener results when an ignored React override changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "class-listener-provider-closure", {
      files: {
        ".gitignore": "/src/tsconfig.json\n/src/nested/rollup.config.mjs\n/src/.babelrc.cjs\n",
        "src/nested/App.tsx": String.raw`import { useEffect as useListenerEffect } from "rea\x63t";
export function Panel() {
  const listener = () => {};
  class Registration {
    wat\u0063h() {
      document.addEventListener("keydown", listener);
      return () => document.removeEventListener("keydown", listener);
    }
  }
  useListenerEffect(() => new Registration().wat\u0063h(), []);
  return null;
}`,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const key = await cacheKey(projectDirectory, options);
    if (key === null) throw new Error("missing fixture cache key");

    const resolver = path.join(projectDirectory, "src", "tsconfig.json");
    const bundler = path.join(projectDirectory, "src", "nested", "rollup.config.mjs");
    const babel = path.join(projectDirectory, "src", ".babelrc.cjs");
    const analyzedFiles = ["src/nested/App.tsx"];
    const payload = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    const lookup = () => createScanResultCache(projectDirectory).lookup(key);
    createScanResultCache(projectDirectory).store(key, payload);
    expect(lookup()?.crossFileClosureSnapshot?.contentPaths).toContain(resolver);
    expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(bundler);
    expect(lookup()?.crossFileClosureSnapshot?.existencePaths).toContain(babel);

    fs.writeFileSync(resolver, '{"compilerOptions":{"paths":{"react":["./alternate"]}}}');
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(resolver);
    expect(lookup()).not.toBeNull();

    fs.writeFileSync(bundler, "export default {};");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(bundler);
    expect(lookup()).not.toBeNull();
    fs.writeFileSync(babel, "module.exports = {};");
    expect(await cacheKey(projectDirectory, options)).toBe(key);
    expect(lookup()).toBeNull();
    fs.unlinkSync(babel);
    expect(lookup()).not.toBeNull();
  });

  it("revalidates returned Motion cleanup after ignored provider edits", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "nested-motion-provider", {
      files: {
        ".gitignore": "src/tsconfig.json\nsrc/next.config.mjs\n",
        "src/App.tsx": String.raw`
          import * as React from "react";
          import { useScroll } from "framer\x2dmotion";
          export function App() {
            const { scrollY } = useScroll();
            React.useEffect(() => scrollY.on("change", () => {}), [scrollY]);
            return null;
          }
        `,
      },
    });
    const manifest = path.join(projectDirectory, "package.json");
    const original = JSON.parse(fs.readFileSync(manifest, "utf8"));
    fs.writeFileSync(
      manifest,
      JSON.stringify({
        ...original,
        dependencies: { ...original.dependencies, "framer-motion": "^11.11.1" },
      }),
    );
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    const stockPayload = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory).store(key, stockPayload);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();

    const tsconfig = path.join(projectDirectory, "src", "tsconfig.json");
    fs.writeFileSync(
      tsconfig,
      JSON.stringify({ compilerOptions: { paths: { "framer-motion": ["./provider"] } } }),
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory).store(key, {
      ...stockPayload,
      diagnostics: [diagnostic(projectDirectory)],
    });
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual([
      diagnostic(projectDirectory),
    ]);
    fs.unlinkSync(tsconfig);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory).store(key, stockPayload);
    const noRemap = JSON.stringify({
      compilerOptions: { paths: { "unused-motion": ["./provider"] } },
    });
    const withRemap = JSON.stringify({
      compilerOptions: { paths: { "framer-motion": ["./provider"] } },
    });
    expect(withRemap.length).toBe(noRemap.length);
    fs.writeFileSync(tsconfig, noRemap);
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    createScanResultCache(projectDirectory).store(key, {
      ...stockPayload,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
    fs.writeFileSync(tsconfig, withRemap);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    fs.unlinkSync(tsconfig);
    createScanResultCache(projectDirectory).store(key, stockPayload);

    fs.mkdirSync(tsconfig);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    fs.rmdirSync(tsconfig);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();

    const nextConfig = path.join(projectDirectory, "src", "next.config.mjs");
    fs.writeFileSync(nextConfig, "export default {};\n");
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    fs.unlinkSync(nextConfig);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
  });

  it("revalidates memoized listener cleanup when ignored React configuration changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "memo-listener-provider", {
      files: {
        ".gitignore": "src/tsconfig.json\n",
        "src/App.tsx": `
          import { useCallback, useEffect } from "react";
          export function App() {
            const attach = useCallback(() => {
              const listeners = new Set<() => void>();
              const channel = {
                on(fn: () => void) { listeners.add(fn); },
                off(fn: () => void) { listeners.delete(fn); },
              };
              const listener = () => {};
              channel.on(listener);
              return () => channel.off(listener);
            }, []);
            useEffect(() => attach(), [attach]);
            return null;
          }
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    const stock = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory, true).store(key, stock);
    expect(createScanResultCache(projectDirectory, true).lookup(key)).not.toBeNull();
    const nested = path.join(projectDirectory, "src", "tsconfig.json");
    fs.writeFileSync(
      nested,
      JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory, true).store(key, {
      ...stock,
      diagnostics: [diagnostic(projectDirectory)],
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    expect(createScanResultCache(projectDirectory, true).lookup(key)?.diagnostics).toEqual([
      diagnostic(projectDirectory),
    ]);
    fs.unlinkSync(nested);
    expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();
  });

  it("revalidates private mapped timeout cleanup when ignored React configuration changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "private-mapped-timeout-provider", {
      files: {
        ".gitignore": "src/tsconfig.json\n",
        "src/App.tsx": `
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
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    const stock = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory).store(key, stock);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
    const nested = path.join(projectDirectory, "src", "tsconfig.json");
    fs.writeFileSync(
      nested,
      JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory).store(key, {
      ...stock,
      diagnostics: [diagnostic(projectDirectory)],
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual([
      diagnostic(projectDirectory),
    ]);
    fs.unlinkSync(nested);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
  });

  it("revalidates memoized string tokens when ignored React configuration changes", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "tokenized-string-provider", {
      files: {
        ".gitignore": "src/vitest.config.ts\n",
        "src/App.tsx": `
import { useMemo } from "react";
export function useSelectedTokens(value: unknown) {
  const raw = typeof value === "string" ? value : "";
  const tokens = raw.split(",").map((token) => token.trim()).filter(Boolean);
  return useMemo(() => new Set(tokens), [raw]);
}
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;

    const analyzedFiles = ["src/App.tsx"];
    const stock = basePayload(projectDirectory, {
      analyzedFiles,
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
    });
    createScanResultCache(projectDirectory).store(key, stock);
    expect(createScanResultCache(projectDirectory).lookup(key)).not.toBeNull();
    const nested = path.join(projectDirectory, "src", "vitest.config.ts");
    fs.writeFileSync(nested, 'export default { resolve: { alias: { react: "./provider" } } };\n');
    expect(captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles)).toEqual(
      stock.jsxRuntimeConfigSnapshot,
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();

    createScanResultCache(projectDirectory).store(key, {
      ...stock,
      diagnostics: [diagnostic(projectDirectory)],
    });
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual([
      diagnostic(projectDirectory),
    ]);
    fs.unlinkSync(nested);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
  });

  it("refuses results linted before a private fluent class React provider changed", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "fluent-class-provider", {
      files: {
        ".gitignore": "src/vitest.config.ts\n",
        "src/Owner.ts": `
import { useEffect } from "react";
class Owner {
  handlers = new Map();
  on(key: string, callback: () => void) { this.handlers.set(key, callback); return this; }
  destroy() { this.handlers.clear(); }
}
export function useOwner() {
  useEffect(() => {
    const owner = new Owner().on("start", () => {}).on("stop", () => {});
    return () => owner.destroy();
  }, []);
}
        `,
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const key = await cacheKey(projectDirectory, baseOptions());
    expect(key).not.toBeNull();
    if (key === null) return;
    const analyzedFiles = ["src/Owner.ts"];
    const providers = captureReactStateProviderSnapshot(projectDirectory, analyzedFiles);
    expect(providers[0]?.fluentClassStock).toBe(true);
    const stock = basePayload(projectDirectory, {
      analyzedFiles,
      diagnostics: [],
      jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
      reactStateProviderSnapshot: providers,
    });
    createScanResultCache(projectDirectory).store(key, stock);
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual([]);

    fs.writeFileSync(
      path.join(projectDirectory, "src", "vitest.config.ts"),
      'export default { resolve: { alias: { react: "./provider" } } };\n',
    );
    expect(await cacheKey(projectDirectory, baseOptions())).toBe(key);
    expect(createScanResultCache(projectDirectory).lookup(key)).toBeNull();
    createScanResultCache(projectDirectory).store("late-result", stock);
    expect(createScanResultCache(projectDirectory).lookup("late-result")).toBeNull();

    const after = captureReactStateProviderSnapshot(projectDirectory, analyzedFiles);
    expect(after[0]?.fluentClassStock).toBe(false);
    const fresh = basePayload(projectDirectory, {
      ...stock,
      diagnostics: [diagnostic(projectDirectory)],
      reactStateProviderSnapshot: after,
    });
    createScanResultCache(projectDirectory).store(key, fresh);
    expect(createScanResultCache(projectDirectory).lookup(key)?.diagnostics).toEqual(
      fresh.diagnostics,
    );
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

  it("invalidates a workspace member when an untracked root lint ignore changes", async () => {
    const repositoryDirectory = setupReactProject(tempDirectory, "workspace-ignore-fingerprint", {
      packageJsonExtras: { workspaces: ["packages/*"] },
      files: { ".gitignore": ".prettierignore\n" },
    });
    const projectDirectory = setupReactProject(repositoryDirectory, "packages/app", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    initGitRepo(repositoryDirectory, { commit: true });

    const options = baseOptions({ lint: true });
    const before = await cacheKey(projectDirectory, options);
    expect(before).not.toBeNull();
    const ignorePath = path.join(repositoryDirectory, ".prettierignore");
    fs.writeFileSync(ignorePath, "compiled/\n");
    const withIgnore = await cacheKey(projectDirectory, options);
    expect(withIgnore).not.toBeNull();
    expect(withIgnore).not.toBe(before);
    fs.unlinkSync(ignorePath);
    expect(await cacheKey(projectDirectory, options)).toBe(before);
  });

  it("invalidates a lint result when an ignored Vite config appears", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "vite-config-fingerprint", {
      files: {
        "src/App.tsx": "export const App = () => <div />;\n",
        ".gitignore": "vite.config.ts\n",
      },
    });
    initGitRepo(projectDirectory, { commit: true });
    const options = baseOptions({ lint: true });
    const before = await cacheKey(projectDirectory, options);
    expect(before).not.toBeNull();
    fs.writeFileSync(path.join(projectDirectory, "vite.config.ts"), "export default {};\n");
    const after = await cacheKey(projectDirectory, options);
    expect(after).not.toBeNull();
    expect(after).not.toBe(before);
  });

  describe("replay verification", () => {
    it("rechecks a private watch disposer after an ignored React override", async () => {
      const projectDirectory = setupReactProject(tempDirectory, "watch-provider-drift", {
        files: {
          ".gitignore": "src/tsconfig.json\n",
          "src/App.tsx": `
import { useEffect } from "react";
interface Source {
  on: (name: string, listener: () => void) => void;
  off: (name: string, listener: () => void) => void;
}
class Watcher {
  private current: Source | null = null;
  watch(next: Source) {
    this.current = next;
    if (this.current) {
      const source = this.current;
      const handler = () => {};
      source.on("update", handler);
      return () => source.off("update", handler);
    }
    return undefined;
  }
}
export function useUpdates() {
  const listeners = new Set<() => void>();
  const source = {
    on(_event: string, listener: () => void) { listeners.add(listener); },
    off(_event: string, listener: () => void) { listeners.delete(listener); },
  };
  const watcher = new Watcher();
  useEffect(() => watcher.watch(source), [watcher, source]);
}`,
        },
      });
      initGitRepo(projectDirectory, { commit: true });
      const options = baseOptions({ lint: true });
      const key = await cacheKey(projectDirectory, options);
      expect(key).not.toBeNull();
      if (key === null) return;
      const analyzedFiles = ["src/App.tsx"];
      createScanResultCache(projectDirectory, true).store(key, {
        ...basePayload(projectDirectory),
        analyzedFiles,
        jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(projectDirectory, analyzedFiles),
      });
      expect(createScanResultCache(projectDirectory, true).lookup(key)).not.toBeNull();

      fs.writeFileSync(
        path.join(projectDirectory, "src", "tsconfig.json"),
        JSON.stringify({ compilerOptions: { paths: { react: ["./provider"] } } }),
      );
      expect(await cacheKey(projectDirectory, options)).toBe(key);
      expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();
    });

    it.each(["src/node_modules/react/package.json", "src/next.config.mjs"])(
      "rechecks loading provider changes at the same whole-report key: %s",
      async (alternate) => {
        const projectDirectory = setupReactProject(tempDirectory, "loading-provider-drift", {
          files: {
            "src/App.tsx":
              'import { useState, useEffect } from "react"; export const App = () => null;',
            ".gitignore": "node_modules/\nsrc/next.config.mjs\n",
          },
        });
        initGitRepo(projectDirectory, { commit: true });
        const options = baseOptions({ lint: true });
        const key = await cacheKey(projectDirectory, options);
        expect(key).not.toBeNull();
        if (key === null) return;
        const analyzedFiles = ["src/App.tsx"];
        const capturePayload = () =>
          basePayload(projectDirectory, {
            analyzedFiles,
            jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(
              projectDirectory,
              analyzedFiles,
            ),
          });
        createScanResultCache(projectDirectory, true).store(key, capturePayload());
        expect(createScanResultCache(projectDirectory, true).lookup(key)).not.toBeNull();

        const changedPath = path.join(projectDirectory, alternate);
        fs.mkdirSync(path.dirname(changedPath), { recursive: true });
        fs.writeFileSync(
          changedPath,
          alternate.endsWith(".json")
            ? '{"name":"react","version":"19.2.5","exports":"./replacement.js"}'
            : "export default { webpack(config) { return config; } };",
        );
        expect(await cacheKey(projectDirectory, options)).toBe(key);
        expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();
        createScanResultCache(projectDirectory, true).store(key, capturePayload());
        expect(createScanResultCache(projectDirectory, true).lookup(key)).not.toBeNull();

        if (alternate.endsWith(".json")) {
          fs.rmSync(path.dirname(changedPath), { recursive: true });
        } else {
          fs.unlinkSync(changedPath);
        }
        expect(await cacheKey(projectDirectory, options)).toBe(key);
        expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();
      },
    );

    it.each(["src/yield-to-host.ts", "src/yield-to-host.js"])(
      "does not replay lint after writing the ignored host-yield provider %s",
      async (changedProvider) => {
        const projectDirectory = setupReactProject(tempDirectory, "imported-host-yield", {
          files: {
            ".gitignore": `/${changedProvider}\n`,
            "src/App.tsx": `
            import { yieldToHost } from "./yield-to-host";
            export const App = () => null;
            export const run = async (items: string[]) => {
              for (const item of items) {
                await yieldToHost();
                consume(item);
              }
            };
          `,
            "src/yield-to-host.ts": `
            export async function yieldToHost(delay = 0) {
              await new Promise((resolve) => {
                setTimeout(() => resolve(), delay);
              });
            }
          `,
          },
        });
        initGitRepo(projectDirectory, { commit: true });
        const options = baseOptions({ lint: true });
        const key = await cacheKey(projectDirectory, options);
        expect(key).not.toBeNull();
        if (key === null) return;

        const analyzedFiles = ["src/App.tsx"];
        const payload = basePayload(projectDirectory, {
          analyzedFiles,
          jsxRuntimeConfigSnapshot: captureJsxRuntimeConfigSnapshot(
            projectDirectory,
            analyzedFiles,
          ),
        });
        createScanResultCache(projectDirectory, true).store(key, payload);
        fs.writeFileSync(
          path.join(projectDirectory, changedProvider),
          "export const yieldToHost = () => Promise.resolve();\n",
        );
        expect(await cacheKey(projectDirectory, options)).toBe(key);
        expect(createScanResultCache(projectDirectory, true).lookup(key)).toBeNull();
      },
    );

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

describe("workspace declaration scan-cache eligibility", () => {
  it.each(SCAN_RESULT_CACHE_WORKSPACE_DEPENDENCY_SECTIONS)(
    "reads %s again before reusing a repository identity",
    async (section) => {
      const projectDirectory = setupReactProject(tempDirectory, `transition-${section}`, {
        files: { "src/App.tsx": "export const App = () => <div />;\n" },
        packageJsonExtras: { [section]: { "relay-kit": "workspace:^" } },
      });
      initGitRepo(projectDirectory, { commit: true });
      const manifestPath = path.join(projectDirectory, "package.json");
      const originalManifest = fs.readFileSync(manifestPath, "utf8");
      const normalizedDate = new Date(fs.statSync(manifestPath).mtime.getTime());
      fs.utimesSync(manifestPath, normalizedDate, normalizedDate);
      const originalStats = fs.statSync(manifestPath);
      const invocationState = createScanResultCacheInvocationState();
      const initialKey = await cacheKey(
        projectDirectory,
        baseOptions(),
        VERSION,
        null,
        invocationState,
      );
      expect(initialKey).not.toBeNull();
      expect(invocationState.repositoryIdentityByRoot.size).toBe(1);
      const initialIdentities = [...invocationState.repositoryIdentityByRoot];
      const initialIdentityPromise = invocationState.firstProjectIdentity;
      const workspaceManifest = originalManifest.replace('"workspace:^"', '"workspace:*"');
      expect(workspaceManifest).not.toBe(originalManifest);
      expect(Buffer.byteLength(workspaceManifest)).toBe(Buffer.byteLength(originalManifest));
      fs.writeFileSync(manifestPath, workspaceManifest);
      fs.utimesSync(manifestPath, originalStats.atime, originalStats.mtime);
      expect(fs.statSync(manifestPath).size).toBe(originalStats.size);
      expect(fs.statSync(manifestPath).mtimeMs).toBe(originalStats.mtimeMs);
      expect(
        await cacheKey(projectDirectory, baseOptions(), VERSION, null, invocationState),
      ).toBeNull();
      expect([...invocationState.repositoryIdentityByRoot]).toEqual(initialIdentities);
      expect(invocationState.firstProjectIdentity).toBe(initialIdentityPromise);
      fs.writeFileSync(manifestPath, originalManifest);
      fs.utimesSync(manifestPath, originalStats.atime, originalStats.mtime);
      expect(await cacheKey(projectDirectory, baseOptions(), VERSION, null, invocationState)).toBe(
        initialKey,
      );
    },
  );

  it.each(["workspace:^", "workspace:~", "workspace:../relay-kit", "file:../relay-kit", "^1.0.0"])(
    "preserves eligibility for the unsupported relay protocol %s",
    (dependencyVersion) => {
      const projectDirectory = setupReactProject(tempDirectory, "ordinary-dependency", {
        packageJsonExtras: { dependencies: { "relay-kit": dependencyVersion } },
      });
      expect(canUseWorkspaceIndependentScanCache(projectDirectory)).toBe(true);
    },
  );

  it.each(SCAN_RESULT_CACHE_WORKSPACE_DEPENDENCY_SECTIONS)(
    "does not cache an uncertain %s shape",
    async (section) => {
      const projectDirectory = setupReactProject(tempDirectory, `malformed-${section}`, {
        files: { "src/App.tsx": "export const App = () => <div />;\n" },
      });
      initGitRepo(projectDirectory, { commit: true });
      const invocationState = createScanResultCacheInvocationState();
      expect(
        await cacheKey(projectDirectory, baseOptions(), VERSION, null, invocationState),
      ).not.toBeNull();
      for (const dependencies of [null, [], true, "workspace:*", { "relay-kit": null }]) {
        fs.writeFileSync(
          path.join(projectDirectory, "package.json"),
          JSON.stringify({ name: "uncertain-dependencies", [section]: dependencies }),
        );
        expect(
          await cacheKey(projectDirectory, baseOptions(), VERSION, null, invocationState),
        ).toBeNull();
      }
    },
  );

  it.each(["null", "[]", "true", '"package"', "{"])(
    "refuses an uncertain own manifest %s",
    (contents) => {
      const projectDirectory = setupReactProject(tempDirectory, "uncertain-own-manifest");
      fs.writeFileSync(path.join(projectDirectory, "package.json"), contents);
      expect(canUseWorkspaceIndependentScanCache(projectDirectory)).toBe(false);
    },
  );

  it("does not substitute an ancestor manifest when the own manifest disappears", async () => {
    const projectDirectory = setupReactProject(tempDirectory, "nested/consumer", {
      files: { "src/App.tsx": "export const App = () => <div />;\n" },
    });
    fs.writeFileSync(
      path.join(tempDirectory, "package.json"),
      JSON.stringify({ name: "ancestor" }),
    );
    initGitRepo(tempDirectory, { commit: true });
    const invocationState = createScanResultCacheInvocationState();
    expect(
      await cacheKey(projectDirectory, baseOptions(), VERSION, null, invocationState),
    ).not.toBeNull();
    fs.rmSync(path.join(projectDirectory, "package.json"));
    expect(
      await cacheKey(projectDirectory, baseOptions(), VERSION, null, invocationState),
    ).toBeNull();
  });

  it("refuses directory and oversized manifests", () => {
    const projectDirectory = setupReactProject(tempDirectory, "nonregular-manifest");
    const manifestPath = path.join(projectDirectory, "package.json");
    fs.rmSync(manifestPath);
    fs.mkdirSync(manifestPath);
    expect(canUseWorkspaceIndependentScanCache(projectDirectory)).toBe(false);
    fs.rmSync(manifestPath, { recursive: true });
    fs.writeFileSync(manifestPath, " ".repeat(SCAN_RESULT_CACHE_MAX_HASHED_FILE_SIZE_BYTES) + "{}");
    expect(canUseWorkspaceIndependentScanCache(projectDirectory)).toBe(false);
    expect(canUseWorkspaceIndependentScanCache(path.join(projectDirectory, "missing"))).toBe(false);
  });

  it("reads the canonical own manifest through a linked directory ancestor", () => {
    const projectDirectory = setupReactProject(tempDirectory, "canonical/consumer");
    const aliasDirectory = path.join(tempDirectory, "linked");
    fs.symlinkSync(path.dirname(projectDirectory), aliasDirectory, "junction");
    const aliasedProjectDirectory = path.join(aliasDirectory, "consumer");
    expect(canUseWorkspaceIndependentScanCache(aliasedProjectDirectory)).toBe(true);
    fs.writeFileSync(
      path.join(projectDirectory, "package.json"),
      JSON.stringify({ dependencies: { "relay-kit": "workspace:*" } }),
    );
    expect(canUseWorkspaceIndependentScanCache(aliasedProjectDirectory)).toBe(false);
  });

  it.skipIf(process.platform === "win32")("refuses a linked own manifest", () => {
    const projectDirectory = setupReactProject(tempDirectory, "linked-manifest");
    const manifestPath = path.join(projectDirectory, "package.json");
    const targetManifestPath = path.join(tempDirectory, "manifest-target.json");
    fs.renameSync(manifestPath, targetManifestPath);
    fs.symlinkSync(targetManifestPath, manifestPath, "file");
    expect(canUseWorkspaceIndependentScanCache(projectDirectory)).toBe(false);
  });
});
