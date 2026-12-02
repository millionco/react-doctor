import { fileURLToPath } from "node:url";
import { createOxlintConfig } from "../src/runners/oxlint/config.js";
import { createOxlintWorkerPool } from "../src/runners/oxlint/oxlint-worker-pool.js";
import * as workerPrespawn from "../src/runners/oxlint/oxlint-worker-prespawn.js";
import { parseOxlintOutput } from "../src/runners/oxlint/parse-output.js";
import {
  resolveOxlintPackageDirectory,
  resolvePluginPath,
} from "../src/runners/oxlint/resolve-paths.js";
import { createOxlintSpawnSlots } from "../src/utils/create-oxlint-spawn-slots.js";
import { hashFileContents } from "../src/utils/hash-file-contents.js";
import type { OxlintWorkerProbeResult } from "../src/start-oxlint-worker.js";
import { buildProject } from "./helpers/oxlint-parse-harness.js";
import { OXLINT_OUTPUT_MAX_BYTES, OXLINT_SPAWN_TIMEOUT_MS } from "../src/constants.js";
import * as fs from "node:fs";
import os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { Diagnostic } from "../src/types/index.js";
import {
  SIDECAR_LINT_CACHE_FILENAME,
  SIDECAR_LINT_CACHE_SCHEMA_VERSION,
} from "../src/constants.js";
import { createSidecarProbeAnswerResolver } from "../src/runners/oxlint/resolve-sidecar-probe-answer.js";
import { createSidecarLintCache } from "../src/runners/oxlint/sidecar-lint-cache.js";

import type {
  SidecarDependencyProbe,
  SidecarFileEntry,
  SidecarLintCache,
} from "../src/runners/oxlint/sidecar-lint-cache.js";

const tempRoots: string[] = [];
const makeCacheDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rd-sidecar-lint-cache-"));
  tempRoots.push(dir);
  return dir;
};

afterEach(() => {
  for (const root of tempRoots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

const diagnostic = (overrides: Partial<Diagnostic> = {}): Diagnostic => ({
  filePath: "src/app.tsx",
  plugin: "react-doctor",
  rule: "no-barrel-import",
  severity: "warning",
  message: "Import from a barrel file",
  help: "Import directly",
  line: 1,
  column: 1,
  category: "Bundle Size",
  ...overrides,
});

const PROBES: ReadonlyArray<SidecarDependencyProbe> = [
  { kind: "content", path: "src/components/index.ts", answer: "hash-index" },
  { kind: "exists", path: "src/components.tsx", answer: "none" },
];

const internProbes = (
  cache: SidecarLintCache,
  probes: ReadonlyArray<SidecarDependencyProbe> = PROBES,
): number[] => probes.map((probe) => cache.internProbe(probe.kind, probe.path, probe.answer));

const entry = (
  cache: SidecarLintCache,
  overrides: Partial<SidecarFileEntry> = {},
): SidecarFileEntry => ({
  probeIds: internProbes(cache),
  diagnostics: [diagnostic()],
  ...overrides,
});

const probesOf = (cache: SidecarLintCache, cached: SidecarFileEntry | null) =>
  cached?.probeIds.map((probeId) => cache.probeAt(probeId));

const answerFromProbes =
  (probes: ReadonlyArray<SidecarDependencyProbe>) =>
  (kind: SidecarDependencyProbe["kind"], probePath: string): string =>
    probes.find((probe) => probe.kind === kind && probe.path === probePath)?.answer ?? "absent";

describe("createSidecarLintCache", () => {
  it("invalidates a cached diagnostic when a byte-identical package link moves", () => {
    const root = makeCacheDir();
    const first = path.join(root, "first");
    const second = path.join(root, "second");
    const dependency = "linked/package.json";
    const link = path.join(root, "linked");
    for (const target of [first, second]) {
      fs.mkdirSync(target);
      fs.writeFileSync(path.join(target, "package.json"), '{"name":"library"}');
    }
    const resolveAnswers = () =>
      createSidecarProbeAnswerResolver({
        rootDirectory: root,
        contentHashByRelativePath: new Map(),
      });
    const kind = process.platform === "win32" ? "junction" : "dir";
    fs.symlinkSync(first, link, kind);
    const before = resolveAnswers();
    const cache = createSidecarLintCache(root, "workspace-identity");
    cache.store("source hash", {
      diagnostics: [diagnostic()],
      probeIds: [
        cache.internProbe("content", dependency, before.answerFor("content", dependency)),
        cache.internProbe("exists", dependency, before.answerFor("exists", dependency)),
        cache.internProbe("realpath", "linked", before.answerFor("realpath", "linked")),
      ],
    });
    cache.persist();
    const reloaded = createSidecarLintCache(root, "workspace-identity");
    const stored = reloaded.lookup("source hash")!;
    expect(reloaded.isReplayable(stored, before.answerFor)).toBe(true);
    fs.unlinkSync(link);
    fs.symlinkSync(second, link, kind);
    const after = resolveAnswers();
    expect(after.answerFor("content", dependency)).toBe(before.answerFor("content", dependency));
    expect(after.answerFor("exists", dependency)).toBe(before.answerFor("exists", dependency));
    const rescanned = createSidecarLintCache(root, "workspace-identity");
    const replayed = rescanned.lookup("source hash")!;
    expect(rescanned.isReplayable(replayed, after.answerFor)).toBe(false);
  });

  it("invalidates package probes when the canonical project root changes", () => {
    const root = makeCacheDir();
    const first = path.join(root, "first");
    const second = path.join(root, "second");
    const packageDirectory = path.join(first, "package");
    const projectLink = path.join(root, "project");
    fs.mkdirSync(packageDirectory, { recursive: true });
    fs.mkdirSync(second);
    const kind = process.platform === "win32" ? "junction" : "dir";
    const digest = () =>
      createSidecarProbeAnswerResolver({
        rootDirectory: root,
        projectRootDirectory: projectLink,
        contentHashByRelativePath: new Map(),
      }).answerFor("realpath", "first/package");
    fs.symlinkSync(first, projectLink, kind);
    const before = digest();
    fs.unlinkSync(projectLink);
    fs.symlinkSync(second, projectLink, kind);
    expect(digest()).not.toBe(before);
  });

  it.skipIf(process.platform === "win32")(
    "invalidates a launcher retargeted to identical bytes",
    () => {
      const root = makeCacheDir();
      const first = path.join(root, "stock");
      const second = path.join(root, "alternative");
      const launcher = path.join(root, "launcher");
      fs.writeFileSync(first, "same entry bytes");
      fs.writeFileSync(second, "same entry bytes");
      fs.symlinkSync(first, launcher);
      const resolve = () =>
        createSidecarProbeAnswerResolver({
          rootDirectory: root,
          contentHashByRelativePath: new Map(),
        });
      const cache = createSidecarLintCache(root, "launcher-test");
      const probe = cache.internProbe(
        "exists",
        "launcher",
        resolve().answerFor("exists", "launcher"),
      );
      const result = { probeIds: [probe], diagnostics: [] };
      cache.store("source unchanged", result);
      cache.persist();
      const restored = createSidecarLintCache(root, "launcher-test");
      const saved = restored.lookup("source unchanged")!;
      expect(restored.isReplayable(saved, resolve().answerFor)).toBe(true);
      fs.unlinkSync(launcher);
      fs.symlinkSync(second, launcher);
      const nextScan = createSidecarLintCache(root, "launcher-test");
      const nextSaved = nextScan.lookup("source unchanged")!;
      expect(nextScan.isReplayable(nextSaved, resolve().answerFor)).toBe(false);
    },
  );
  it("preserves explicit ownership through disk replay", () => {
    const cacheDirectory = makeCacheDir();
    const expected = diagnostic({ contextRanges: [{ offset: 12, length: 34 }] });
    const writer = createSidecarLintCache(cacheDirectory, "ownership");
    writer.store("app hash", { probeIds: [], diagnostics: [expected] });
    writer.persist();
    expect(
      createSidecarLintCache(cacheDirectory, "ownership").lookup("app hash")?.diagnostics[0],
    ).toMatchObject(expected);
  });
  it("round-trips probes + diagnostics across a persist + reload", () => {
    const cacheDir = makeCacheDir();
    const writer = createSidecarLintCache(cacheDir, "ruleset-1");
    writer.store("src/app.tsx hashA", entry(writer));
    writer.store("src/clean.tsx hashB", entry(writer, { diagnostics: [] }));
    writer.persist();

    const reader = createSidecarLintCache(cacheDir, "ruleset-1");
    const replayed = reader.lookup("src/app.tsx hashA");
    expect(replayed).not.toBeNull();
    expect(probesOf(reader, replayed)).toEqual(PROBES);
    expect(replayed?.diagnostics).toHaveLength(1);
    expect(reader.lookup("src/clean.tsx hashB")?.diagnostics).toEqual([]);
    expect(reader.lookup("src/never-seen.tsx hashZ")).toBeNull();
  });

  it("invalidates a persisted entry when a package link moves to identical source under the scan root", () => {
    const cacheDirectory = makeCacheDir();
    const rootDirectory = makeCacheDir();
    const outsidePackage = makeCacheDir();
    const insidePackage = path.join(rootDirectory, "inside");
    const linkedPackage = path.join(rootDirectory, "linked");
    fs.mkdirSync(insidePackage);
    const content = JSON.stringify({ dependencies: { react: "^19.0.0" } });
    for (const directory of [outsidePackage, insidePackage]) {
      fs.writeFileSync(path.join(directory, "package.json"), content);
    }
    fs.symlinkSync(outsidePackage, linkedPackage, "junction");

    const fileKey = "linked/page.tsx same-source";
    const createAnswers = () =>
      createSidecarProbeAnswerResolver({ rootDirectory, contentHashByRelativePath: new Map() });
    const before = createAnswers();
    const cache = createSidecarLintCache(cacheDirectory, "package-boundary");
    const initial = [
      cache.internProbe("exists", "linked", before.answerFor("exists", "linked")),
      cache.internProbe(
        "content",
        "linked/package.json",
        before.answerFor("content", "linked/package.json"),
      ),
    ];
    cache.store(fileKey, { probeIds: initial, diagnostics: [diagnostic()] });
    cache.persist();

    const reopenedCache = createSidecarLintCache(cacheDirectory, "package-boundary");
    const cachedEntry = reopenedCache.lookup(fileKey);
    if (!cachedEntry) throw new Error("Expected a persisted cache entry");
    expect(reopenedCache.isReplayable(cachedEntry, before.answerFor)).toBe(true);

    fs.unlinkSync(linkedPackage);
    fs.symlinkSync(insidePackage, linkedPackage, "junction");
    const after = createAnswers();
    expect(after.answerFor("content", "linked/package.json")).toBe(
      before.answerFor("content", "linked/package.json"),
    );
    expect(
      createSidecarLintCache(cacheDirectory, "package-boundary").isReplayable(
        cachedEntry,
        after.answerFor,
      ),
    ).toBe(false);
  });

  it.skipIf(process.platform === "win32")(
    "invalidates a persisted entry when a file link moves to an identical importer",
    () => {
      const cacheDirectory = makeCacheDir();
      const rootDirectory = makeCacheDir();
      const firstImporter = path.join(makeCacheDir(), "view.mjs");
      const secondImporter = path.join(makeCacheDir(), "view.mjs");
      const relativeLink = "importer.mjs";
      const link = path.join(rootDirectory, relativeLink);
      fs.writeFileSync(firstImporter, 'import "provider";');
      fs.copyFileSync(firstImporter, secondImporter);
      fs.symlinkSync(firstImporter, link, "file");

      const createAnswers = () =>
        createSidecarProbeAnswerResolver({ rootDirectory, contentHashByRelativePath: new Map() });
      const before = createAnswers();
      const writer = createSidecarLintCache(cacheDirectory, "physical-importer");
      const fileKey = "src/page.tsx same-source";
      const probeIds = [
        writer.internProbe("exists", relativeLink, before.answerFor("exists", relativeLink)),
        writer.internProbe("content", relativeLink, before.answerFor("content", relativeLink)),
      ];
      writer.store(fileKey, { probeIds, diagnostics: [diagnostic()] });
      writer.persist();
      const reopened = createSidecarLintCache(cacheDirectory, "physical-importer");
      const cached = reopened.lookup(fileKey);
      if (!cached) throw new Error("Expected a persisted cache entry");
      expect(reopened.isReplayable(cached, before.answerFor)).toBe(true);

      fs.unlinkSync(link);
      fs.symlinkSync(secondImporter, link, "file");
      const after = createAnswers();
      expect(after.answerFor("content", relativeLink)).toBe(
        before.answerFor("content", relativeLink),
      );
      expect(
        createSidecarLintCache(cacheDirectory, "physical-importer").isReplayable(
          cached,
          after.answerFor,
        ),
      ).toBe(false);
    },
  );

  it.each([
    { transition: "an ordinary package directory becomes a link", startsAsLink: false },
    { transition: "a package directory link is retargeted", startsAsLink: true },
  ])("invalidates cache when $transition with identical manifest bytes", ({ startsAsLink }) => {
    const rootDirectory = makeCacheDir();
    const packagePath = "node_modules/example";
    const manifestPath = `${packagePath}/package.json`;
    const packageDirectory = path.join(rootDirectory, packagePath);
    const originalPackage = startsAsLink
      ? path.join(rootDirectory, "original-example")
      : packageDirectory;
    const relocatedPackage = path.join(rootDirectory, "relocated-example");
    const manifest = JSON.stringify({ name: "example" });
    for (const directory of [originalPackage, relocatedPackage]) {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, "package.json"), manifest);
    }
    if (startsAsLink) {
      fs.mkdirSync(path.dirname(packageDirectory), { recursive: true });
      fs.symlinkSync(originalPackage, packageDirectory, "junction");
    }
    const createAnswers = () =>
      createSidecarProbeAnswerResolver({ rootDirectory, contentHashByRelativePath: new Map() });
    const before = createAnswers();
    const manifestHash = before.answerFor("content", manifestPath);
    const writer = createSidecarLintCache(rootDirectory, "ordinary-package");
    const key = "src/app.tsx hashA";
    writer.store(key, {
      probeIds: [
        writer.internProbe("content", manifestPath, manifestHash),
        writer.internProbe("exists", packagePath, before.answerFor("exists", packagePath)),
      ],
      diagnostics: [],
    });
    writer.persist();

    const baseline = createSidecarLintCache(rootDirectory, "ordinary-package");
    expect(baseline.isReplayable(baseline.lookup(key)!, createAnswers().answerFor)).toBe(true);

    if (startsAsLink) {
      fs.unlinkSync(packageDirectory);
    } else {
      fs.rmSync(packageDirectory, { recursive: true });
    }
    fs.symlinkSync(relocatedPackage, packageDirectory, "junction");

    const after = createAnswers();
    const reader = createSidecarLintCache(rootDirectory, "ordinary-package");
    expect(manifestHash).not.toBe("absent");
    expect(after.answerFor("content", manifestPath)).toBe(manifestHash);
    expect(reader.isReplayable(reader.lookup(key)!, after.answerFor)).toBe(false);
  });

  it("interns one record per distinct (kind, path, answer) across entries", () => {
    const cacheDir = makeCacheDir();
    const writer = createSidecarLintCache(cacheDir, "ruleset-1");
    writer.store("src/app.tsx hashA", entry(writer));
    writer.store("src/other.tsx hashB", entry(writer));
    const staleProbes = [{ ...PROBES[0], answer: "hash-index-old" }];
    writer.store("src/stale.tsx hashC", {
      probeIds: internProbes(writer, staleProbes),
      diagnostics: [],
    });
    writer.persist();

    const persisted = JSON.parse(
      fs.readFileSync(path.join(cacheDir, SIDECAR_LINT_CACHE_FILENAME), "utf8"),
    );
    const bucket = persisted.rulesets["ruleset-1"];
    expect(bucket.probes).toHaveLength(3);
    expect(bucket.files["src/app.tsx hashA"].probeIds).toEqual(
      bucket.files["src/other.tsx hashB"].probeIds,
    );

    const reader = createSidecarLintCache(cacheDir, "ruleset-1");
    const answerFor = answerFromProbes(PROBES);
    expect(reader.isReplayable(reader.lookup("src/app.tsx hashA")!, answerFor)).toBe(true);
    expect(reader.isReplayable(reader.lookup("src/stale.tsx hashC")!, answerFor)).toBe(false);
  });

  it("answers each distinct probe once per cache instance while verifying", () => {
    const cacheDir = makeCacheDir();
    const cache = createSidecarLintCache(cacheDir, "ruleset-1");
    const first = entry(cache);
    const second = entry(cache);
    let answerCount = 0;
    const answerFor = (kind: SidecarDependencyProbe["kind"], probePath: string): string => {
      answerCount += 1;
      return answerFromProbes(PROBES)(kind, probePath);
    };
    expect(cache.isReplayable(first, answerFor)).toBe(true);
    expect(cache.isReplayable(second, answerFor)).toBe(true);
    expect(answerCount).toBe(PROBES.length);
  });

  it("keeps sibling entries (re-interned) when persisting over a bucket another run wrote", () => {
    const cacheDir = makeCacheDir();
    const sibling = createSidecarLintCache(cacheDir, "ruleset-1");
    sibling.store("src/sibling.tsx hashS", entry(sibling));
    const ours = createSidecarLintCache(cacheDir, "ruleset-1");
    sibling.persist();
    ours.store("src/app.tsx hashA", entry(ours, { diagnostics: [] }));
    ours.persist();

    const reader = createSidecarLintCache(cacheDir, "ruleset-1");
    expect(probesOf(reader, reader.lookup("src/sibling.tsx hashS"))).toEqual(PROBES);
    expect(reader.lookup("src/app.tsx hashA")?.diagnostics).toEqual([]);
  });

  it("isolates entries by ruleset hash (a toolchain/config change is a clean miss)", () => {
    const cacheDir = makeCacheDir();
    const writer = createSidecarLintCache(cacheDir, "ruleset-1");
    writer.store("src/app.tsx hashA", entry(writer));
    writer.persist();

    expect(createSidecarLintCache(cacheDir, "ruleset-2").lookup("src/app.tsx hashA")).toBeNull();
  });

  it("degrades an entry with a malformed probe to a miss (never a partial guard)", () => {
    const cacheDir = makeCacheDir();
    fs.writeFileSync(
      path.join(cacheDir, SIDECAR_LINT_CACHE_FILENAME),
      JSON.stringify({
        version: SIDECAR_LINT_CACHE_SCHEMA_VERSION,
        rulesets: {
          "ruleset-1": {
            updatedAtMs: Date.now(),
            // A probe record missing its answer — replaying diagnostics
            // guarded by a truncated probe set could serve a stale verdict.
            probes: [["content", "src/components/index.ts"]],
            files: {
              "src/app.tsx hashA": {
                probeIds: [0],
                diagnostics: [diagnostic()],
              },
            },
          },
        },
      }),
    );
    expect(createSidecarLintCache(cacheDir, "ruleset-1").lookup("src/app.tsx hashA")).toBeNull();
  });

  it("degrades an entry referencing a probe id outside the table to a miss", () => {
    const cacheDir = makeCacheDir();
    fs.writeFileSync(
      path.join(cacheDir, SIDECAR_LINT_CACHE_FILENAME),
      JSON.stringify({
        version: SIDECAR_LINT_CACHE_SCHEMA_VERSION,
        rulesets: {
          "ruleset-1": {
            updatedAtMs: Date.now(),
            probes: [["content", "src/components/index.ts", "hash-index"]],
            files: {
              "src/app.tsx hashA": { probeIds: [0, 1], diagnostics: [diagnostic()] },
              "src/ok.tsx hashB": { probeIds: [0], diagnostics: [] },
            },
          },
        },
      }),
    );
    const cache = createSidecarLintCache(cacheDir, "ruleset-1");
    expect(cache.lookup("src/app.tsx hashA")).toBeNull();
    expect(cache.lookup("src/ok.tsx hashB")).not.toBeNull();
  });

  it("degrades an entry with a malformed diagnostic to a miss", () => {
    const cacheDir = makeCacheDir();
    fs.writeFileSync(
      path.join(cacheDir, SIDECAR_LINT_CACHE_FILENAME),
      JSON.stringify({
        version: SIDECAR_LINT_CACHE_SCHEMA_VERSION,
        rulesets: {
          "ruleset-1": {
            updatedAtMs: Date.now(),
            probes: [],
            files: {
              "src/app.tsx hashA": {
                probeIds: [],
                diagnostics: [{ notADiagnostic: true }],
              },
            },
          },
        },
      }),
    );
    expect(createSidecarLintCache(cacheDir, "ruleset-1").lookup("src/app.tsx hashA")).toBeNull();
  });

  it("fails open on a corrupt cache file (no throw, treated as empty)", () => {
    const cacheDir = makeCacheDir();
    fs.writeFileSync(path.join(cacheDir, SIDECAR_LINT_CACHE_FILENAME), "{ not json !!");
    const cache = createSidecarLintCache(cacheDir, "ruleset-1");
    expect(cache.lookup("src/app.tsx hashA")).toBeNull();
    cache.store("src/app.tsx hashA", entry(cache));
    expect(() => cache.persist()).not.toThrow();
    expect(
      createSidecarLintCache(cacheDir, "ruleset-1").lookup("src/app.tsx hashA"),
    ).not.toBeNull();
  });

  it("preserves sibling ruleset buckets when a different ruleset persists", () => {
    const cacheDir = makeCacheDir();
    const first = createSidecarLintCache(cacheDir, "ruleset-1");
    first.store("src/app.tsx hashA", entry(first));
    first.persist();

    const second = createSidecarLintCache(cacheDir, "ruleset-2");
    second.store("src/other.tsx hashB", entry(second, { diagnostics: [] }));
    second.persist();

    expect(
      createSidecarLintCache(cacheDir, "ruleset-1").lookup("src/app.tsx hashA"),
    ).not.toBeNull();
    expect(
      createSidecarLintCache(cacheDir, "ruleset-2").lookup("src/other.tsx hashB"),
    ).not.toBeNull();
  });
});

interface PooledSidecarScanResult {
  readonly diagnostics: ReadonlyArray<Diagnostic>;
  readonly replayed: boolean;
  readonly providerProbe: SidecarDependencyProbe;
}

it(
  "invalidates a keyed draft on a same-size provider edit in the same real worker pool",
  async () => {
    const rootDirectory = makeCacheDir();
    const primaryRelativePath = "src/Editor.tsx";
    const providerRelativePath = "src/entity.ts";
    const primaryPath = path.join(rootDirectory, primaryRelativePath);
    const providerPath = path.join(rootDirectory, providerRelativePath);
    const cacheDirectory = path.join(rootDirectory, "cache");
    const configPath = path.join(rootDirectory, "oxlintrc.json");
    const ruleId = "no-derived-useState";
    const ruleKey = `react-doctor/${ruleId}`;
    const primary = `import {useState} from 'react';
import type {Entity} from './entity';
const Editor=({entity}:{entity:Entity})=>{const[draft,setDraft]=useState(entity.label);return <input value={draft} onChange={event=>setDraft(event.target.value)}/>};
export const Screen=({entity}:{entity:Entity})=><Editor key={entity.slug} entity={entity}/>;
`;
    const stringProvider = "export interface Entity {slug:string;label:string}\n";
    const numberProvider = "export interface Entity {slug:number;label:string}\n";
    const timestamp = new Date("2025-01-01T00:00:00.000Z");
    fs.mkdirSync(path.dirname(primaryPath));
    fs.writeFileSync(primaryPath, primary);
    fs.writeFileSync(providerPath, stringProvider);
    fs.utimesSync(providerPath, timestamp, timestamp);
    expect(Buffer.byteLength(stringProvider)).toBe(Buffer.byteLength(numberProvider));
    const primaryHash = hashFileContents(primaryPath);
    if (!primaryHash) throw new Error("Primary source content hash unavailable");
    const fileKey = `${primaryRelativePath}\0${primaryHash}`;
    const project = buildProject({ rootDirectory, framework: "vite", hasReactCompiler: false });
    const pluginPath = resolvePluginPath();
    const generated = createOxlintConfig({
      pluginPath,
      project,
      customRulesOnly: true,
      disableReactHooksJsPlugin: true,
      ignoredTags: new Set(),
      severityControls: { rules: { [ruleKey]: "warn" } },
    });
    const config = {
      ...generated,
      rules: {
        ...Object.fromEntries(Object.keys(generated.rules).map((key) => [key, "off"])),
        [ruleKey]: "warn",
      },
    };
    fs.writeFileSync(configPath, JSON.stringify(config));
    const workerScriptPath = fileURLToPath(new URL("../dist/oxlint-worker.js", import.meta.url));
    expect(fs.existsSync(workerScriptPath)).toBe(true);
    expect(fs.existsSync(pluginPath)).toBe(true);
    const spawnObservation = vi.spyOn(workerPrespawn, "spawnOxlintWorkerProcess");
    const pool = createOxlintWorkerPool({
      nodeBinaryPath: process.execPath,
      workerScriptPath,
      oxlintPackageDirectory: resolveOxlintPackageDirectory(),
      pluginPath,
      maxWorkers: 1,
      environment: { ...process.env, REACT_DOCTOR_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" },
    });
    const scan = async (useCache: boolean): Promise<PooledSidecarScanResult> => {
      const epoch = createOxlintSpawnSlots(1).filesystemCacheEpoch;
      const cache = createSidecarLintCache(cacheDirectory, "real-keyed-draft-pooled-epoch");
      const answers = createSidecarProbeAnswerResolver({
        rootDirectory,
        contentHashByRelativePath: new Map([[primaryRelativePath, primaryHash]]),
      });
      const previous = useCache ? cache.lookup(fileKey) : null;
      const providerProbeOf = (entry: SidecarFileEntry): SidecarDependencyProbe => {
        const providerProbe = entry.probeIds
          .map(cache.probeAt)
          .find((probe) => probe.kind === "content" && probe.path === providerRelativePath);
        if (!providerProbe)
          throw new Error("Real collector omitted the type-provider content probe");
        return providerProbe;
      };
      if (previous && cache.isReplayable(previous, answers.answerFor)) {
        return {
          diagnostics: previous.diagnostics,
          replayed: true,
          providerProbe: providerProbeOf(previous),
        };
      }
      const job = {
        cwd: rootDirectory,
        timeoutMs: OXLINT_SPAWN_TIMEOUT_MS,
        outputMaxBytes: OXLINT_OUTPUT_MAX_BYTES,
        filesystemCacheEpoch: epoch,
      };
      const stdout = await pool.run({
        ...job,
        argumentsList: [
          "-c",
          configPath,
          "--format",
          "json",
          "--threads",
          "1",
          primaryRelativePath,
        ],
      });
      const diagnostics = parseOxlintOutput(stdout, project, rootDirectory);
      const probes: OxlintWorkerProbeResult = JSON.parse(
        await pool.run({
          ...job,
          argumentsList: [],
          probeRequest: { files: [primaryRelativePath], ruleIds: [ruleId] },
        }),
      );
      const trace = probes.traces.find((candidate) => candidate?.file === primaryRelativePath);
      if (!trace)
        throw new Error("Real worker did not return a complete provider dependency trace");
      const fresh: SidecarFileEntry = {
        diagnostics,
        probeIds: [
          ...trace.content.map((index) =>
            cache.internProbe(
              "content",
              probes.paths[index],
              answers.answerFor("content", probes.paths[index]),
            ),
          ),
          ...trace.existence.map((index) =>
            cache.internProbe(
              "exists",
              probes.paths[index],
              probes.existenceAnswers[index] ?? answers.answerFor("exists", probes.paths[index]),
            ),
          ),
        ],
      };
      if (useCache) {
        cache.store(fileKey, fresh);
        cache.persist();
      }
      return { diagnostics, replayed: false, providerProbe: providerProbeOf(fresh) };
    };
    try {
      const cold = await scan(true);
      expect(cold.replayed).toBe(false);
      expect(cold.diagnostics).toEqual([]);
      const warm = await scan(true);
      expect(warm.replayed).toBe(true);
      expect(warm.diagnostics).toEqual(cold.diagnostics);
      const beforeMetadata = fs.readFileSync(
        path.join(cacheDirectory, SIDECAR_LINT_CACHE_FILENAME),
        "utf8",
      );
      fs.writeFileSync(providerPath, numberProvider);
      fs.utimesSync(providerPath, timestamp, timestamp);
      expect(fs.statSync(providerPath).mtimeMs).toBe(timestamp.getTime());
      expect(fs.statSync(providerPath).size).toBe(Buffer.byteLength(stringProvider));
      expect(fs.readFileSync(primaryPath, "utf8")).toBe(primary);
      expect(hashFileContents(primaryPath)).toBe(primaryHash);
      const incremental = await scan(true);
      expect(incremental.replayed).toBe(false);
      expect(incremental.diagnostics).toHaveLength(1);
      expect(incremental.diagnostics[0]).toMatchObject({
        rule: ruleId,
        filePath: primaryRelativePath,
      });
      expect(incremental.providerProbe.answer).not.toBe(cold.providerProbe.answer);
      expect(
        fs.readFileSync(path.join(cacheDirectory, SIDECAR_LINT_CACHE_FILENAME), "utf8"),
      ).not.toBe(beforeMetadata);
      const full = await scan(false);
      expect(full.replayed).toBe(false);
      expect(full.diagnostics).toEqual(incremental.diagnostics);
      const warmAfter = await scan(true);
      expect(warmAfter.replayed).toBe(true);
      expect(warmAfter.diagnostics).toEqual(incremental.diagnostics);
      expect(pool.workerCount()).toBe(1);
      expect(spawnObservation).toHaveBeenCalledTimes(1);
      const spawned = spawnObservation.mock.results[0];
      if (spawned?.type !== "return") throw new Error("Real worker spawn was not observed");
      expect(spawned.value.pid).toBeGreaterThan(0);
    } finally {
      await pool.close();
      spawnObservation.mockRestore();
    }
  },
  OXLINT_SPAWN_TIMEOUT_MS,
);

it.skipIf(process.platform === "win32")(
  "invalidates an unchanged byte hash when an importer becomes a link",
  () => {
    const rootDirectory = makeCacheDir();
    const file = path.join(rootDirectory, "view.tsx");
    const target = path.join(rootDirectory, "alternate.tsx");
    fs.writeFileSync(file, "export const View = () => null;");
    fs.copyFileSync(file, target);
    const makeAnswers = () =>
      createSidecarProbeAnswerResolver({
        rootDirectory,
        contentHashByRelativePath: new Map([["view.tsx", "unchanged"]]),
      }).answerFor;
    const cache = createSidecarLintCache(rootDirectory, "link-change");
    const prior = makeAnswers();
    cache.store("app hash", {
      probeIds: [cache.internProbe("exists", "view.tsx", prior("exists", "view.tsx"))],
      diagnostics: [diagnostic()],
    });
    fs.unlinkSync(file);
    fs.symlinkSync(target, file);
    const current = makeAnswers();
    expect(current("content", "view.tsx")).toBe(prior("content", "view.tsx"));
    expect(current("exists", "view.tsx")).not.toBe(prior("exists", "view.tsx"));
    const cached = cache.lookup("app hash");
    expect(cached).not.toBeNull();
    expect(cache.isReplayable(cached!, current)).toBe(false);
  },
);
