import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import type { Diagnostic, InspectResult, ProjectInfo } from "@react-doctor/core";
import { buildRunEventAttributes } from "../src/cli/utils/build-run-event.js";
import type { RunEventInput } from "../src/cli/utils/build-run-event.js";
import { ACTION_INPUT_ENVIRONMENT_VARIABLES } from "../src/cli/utils/is-ci-environment.js";

// Cleared per test so the host CI environment can't leak into the CI/action
// attribute assertions.
const ENV_VARS = [
  "GITHUB_ACTIONS",
  "GITHUB_EVENT_NAME",
  "GITHUB_EVENT_PATH",
  "RUNNER_OS",
  "REACT_DOCTOR_GITHUB_ACTION",
  "REACT_DOCTOR_NO_CACHE",
  ...Object.values(ACTION_INPUT_ENVIRONMENT_VARIABLES),
] as const;

const projectInfo: ProjectInfo = {
  rootDirectory: "/workspace/project",
  projectName: "my-app",
  reactVersion: "18.3.1",
  reactMajorVersion: 18,
  tailwindVersion: null,
  zodVersion: null,
  zodMajorVersion: null,
  framework: "nextjs",
  hasTypeScript: true,
  hasReactCompiler: false,
  hasI18nLibrary: false,
  tanstackQueryVersion: null,
  mobxVersion: null,
  styledComponentsVersion: null,
  preactVersion: null,
  preactMajorVersion: null,
  nextjsVersion: null,
  nextjsMajorVersion: null,
  hasReactNativeWorkspace: false,
  expoVersion: null,
  shopifyFlashListVersion: null,
  shopifyFlashListMajorVersion: null,
  hasReanimated: false,
  isPreES2023Target: false,
  sourceFileCount: 100,
};

const buildDiagnostic = (overrides: Partial<Diagnostic> = {}): Diagnostic => ({
  filePath: "src/App.tsx",
  plugin: "react-doctor",
  rule: "no-array-index-as-key",
  severity: "warning",
  message: "Array index used as a key",
  help: "Use a stable id",
  line: 1,
  column: 1,
  category: "Bugs",
  ...overrides,
});

const buildResult = (overrides: Partial<InspectResult> = {}): InspectResult => ({
  diagnostics: [],
  score: null,
  skippedChecks: [],
  project: projectInfo,
  elapsedMilliseconds: 1200,
  scannedFileCount: 10,
  analyzedFiles: Array.from({ length: 10 }, (_unused, index) => `src/${index}.tsx`),
  scanElapsedMilliseconds: 900,
  ...overrides,
});

const baseInput = (overrides: Partial<RunEventInput> = {}): RunEventInput => ({
  mode: "full",
  scope: "full",
  parallel: true,
  workerCount: 4,
  maxDurationMs: null,
  lint: true,
  deadCode: true,
  supplyChain: true,
  scoreOnly: false,
  noScore: false,
  respectInlineDisables: true,
  showWarnings: true,
  usedOutputDir: false,
  ignoredTagCount: 0,
  hasCustomConfig: false,
  userConfig: null,
  didLintFail: false,
  lintFailureReasonKind: null,
  lintPartialFailureCount: 0,
  didDeadCodeFail: false,
  deadCodeOverlapped: false,
  ...overrides,
});

describe("buildRunEventAttributes", () => {
  it("counts findings with explicit owners without emitting their ranges", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({
          diagnostics: [
            buildDiagnostic({ contextRanges: [{ offset: 12, length: 34 }] }),
            buildDiagnostic(),
          ],
        }),
      }),
    );
    expect(attributes["diag.withExplicitContext"]).toBe(1);
    expect(JSON.stringify(attributes)).not.toContain("contextRanges");
  });
  it("records contextual scope for adoption measurement", () => {
    expect(buildRunEventAttributes(baseInput({ scope: "contextual" }))["scan.scope"]).toBe(
      "contextual",
    );
  });
  let savedEnv: Record<string, string | undefined>;

  beforeEach(() => {
    savedEnv = {};
    for (const name of ENV_VARS) {
      savedEnv[name] = process.env[name];
      delete process.env[name];
    }
  });

  afterEach(() => {
    for (const name of ENV_VARS) {
      const previous = savedEnv[name];
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    }
  });

  it("records how many surfaced diagnostics span multiple lines", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({
          diagnostics: [
            buildDiagnostic({ line: 2, endLine: 5 }),
            buildDiagnostic({ line: 8, endLine: 8 }),
            buildDiagnostic({ line: 10 }),
          ],
        }),
      }),
    );

    expect(attributes["scan.multilineDiagnosticCount"]).toBe(1);
  });

  it("classifies why a score is unavailable", () => {
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult() }))["score.unavailableReason"],
    ).toBe("api-unavailable");
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult(), didDeadCodeFail: true }))[
        "score.unavailableReason"
      ],
    ).toBe("analysis-incomplete");
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult(), noScore: true }))[
        "score.unavailableReason"
      ],
    ).toBe("disabled");
    expect(
      buildRunEventAttributes(
        baseInput({ result: buildResult({ score: { score: 90, label: "Great" } }) }),
      )["score.unavailableReason"],
    ).toBeUndefined();
  });

  it("records maintainability failure under the first-class namespace", () => {
    const attributes = buildRunEventAttributes(
      baseInput({ result: buildResult(), didDeadCodeFail: true }),
    );
    expect(attributes["maintainability.failed"]).toBe(true);
  });

  it("marks a finding-free run clean and drops absent CI signals", () => {
    const attributes = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(attributes["outcome.status"]).toBe("clean");
    expect(attributes["outcome.clean"]).toBe(true);
    expect(attributes["diag.total"]).toBe(0);
    expect(attributes["outcome.exitCode"]).toBe(0);
    expect(attributes["outcome.wouldBlock"]).toBe(false);
    // No GitHub signals in the cleared env -> these are dropped, not "null".
    expect(attributes["action.actorAssociation"]).toBeUndefined();
    expect(attributes["action.runnerOs"]).toBeUndefined();
    expect(attributes["action.versionPin"]).toBeUndefined();
    // Nothing fired -> no migration bucket to report (dropped, not "null").
    expect(attributes["migration.largestRuleBucketFiles"]).toBeUndefined();
    expect(attributes["migration.largestRuleBucketRule"]).toBeUndefined();
  });

  it("records exact scan completeness as one low-cardinality outcome attribute", () => {
    const completeAttributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({
          analyzedFiles: Array.from({ length: 10 }, (_unused, index) => `src/${index}.tsx`),
        }),
      }),
    );
    expect(completeAttributes["outcome.complete"]).toBe(true);
    expect(completeAttributes["scan.complete"]).toBeUndefined();

    const incompleteAttributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({ analyzedFiles: ["src/0.tsx"] }),
      }),
    );
    expect(incompleteAttributes["outcome.complete"]).toBe(false);
    expect(incompleteAttributes["outcome.status"]).toBe("ok");
    expect(incompleteAttributes["outcome.exitCode"]).toBe(0);
    expect(incompleteAttributes["outcome.wouldBlock"]).toBe(false);
    const partialCheckAttributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({
          analyzedFiles: Array.from({ length: 10 }, (_unused, index) => `src/${index}.tsx`),
          skippedCheckReasons: {
            "lint:partial": "React Hooks rules were skipped after their plugin failed to load.",
          },
        }),
      }),
    );
    expect(partialCheckAttributes["outcome.complete"]).toBe(false);
    expect(partialCheckAttributes["outcome.status"]).toBe("ok");
    expect(partialCheckAttributes["outcome.exitCode"]).toBe(0);
    expect(partialCheckAttributes["outcome.clean"]).toBe(false);
    expect(
      buildRunEventAttributes(baseInput({ error: new Error("boom") }))["outcome.complete"],
    ).toBe(false);
  });

  it("mirrors the exit-code gate for a hard lint failure, including `blocking: none`", () => {
    const hardFailedResult = buildResult({
      analyzedFiles: [],
      skippedChecks: ["lint"],
      skippedCheckReasons: { lint: "Failed to parse oxlint output: Error running JS plugin." },
    });

    const hardFailureAttributes = buildRunEventAttributes(baseInput({ result: hardFailedResult }));
    expect(hardFailureAttributes["outcome.complete"]).toBe(false);
    expect(hardFailureAttributes["outcome.status"]).toBe("error");
    expect(hardFailureAttributes["outcome.exitCode"]).toBe(1);
    expect(hardFailureAttributes["outcome.wouldBlock"]).toBe(false);

    const scoreOnlyAttributes = buildRunEventAttributes(
      baseInput({ result: hardFailedResult, scoreOnly: true }),
    );
    expect(scoreOnlyAttributes["outcome.exitCode"]).toBe(1);

    const advisoryAttributes = buildRunEventAttributes(
      baseInput({ result: hardFailedResult, userConfig: { blocking: "none" } }),
    );
    expect(advisoryAttributes["outcome.status"]).toBe("error");
    expect(advisoryAttributes["outcome.exitCode"]).toBe(0);
  });

  it("records the widest-blast-radius rule for migration-scale calibration", () => {
    const diagnostics: Diagnostic[] = [];
    for (let fileIndex = 0; fileIndex < 45; fileIndex += 1) {
      diagnostics.push(
        buildDiagnostic({
          rule: "react-compiler-no-manual-memoization",
          category: "Performance",
          filePath: `src/components/widget-${fileIndex}.tsx`,
        }),
      );
    }
    // A noisier-by-sites but narrow rule must NOT win: blast radius is files.
    diagnostics.push(
      buildDiagnostic({ rule: "no-array-index-as-key", filePath: "src/list.tsx", line: 1 }),
      buildDiagnostic({ rule: "no-array-index-as-key", filePath: "src/list.tsx", line: 2 }),
    );

    const attributes = buildRunEventAttributes(baseInput({ result: buildResult({ diagnostics }) }));

    expect(attributes["migration.largestRuleBucketFiles"]).toBe(45);
    expect(attributes["migration.largestRuleBucketSites"]).toBe(45);
    expect(attributes["migration.largestRuleBucketRule"]).toBe(
      "react-doctor/react-compiler-no-manual-memoization",
    );
  });

  it("rolls up diagnostics by severity, rule, and category", () => {
    // Pin the gate to `none` so the error diagnostic below doesn't flip the
    // outcome to "blocked" (default `blocking` is `error`); this test is
    // about the rollups, not the gate.
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.blocking] = "none";
    const result = buildResult({
      diagnostics: [
        buildDiagnostic({ severity: "error", rule: "no-foo", category: "Performance" }),
        buildDiagnostic({ severity: "warning", rule: "no-foo", category: "Performance" }),
        buildDiagnostic({
          severity: "warning",
          rule: "no-bar",
          category: "Bugs",
          filePath: "src/B.tsx",
        }),
      ],
      score: { score: 73, label: "Fair" },
    });
    const attributes = buildRunEventAttributes(baseInput({ result }));
    expect(attributes["outcome.status"]).toBe("ok");
    expect(attributes["diag.total"]).toBe(3);
    expect(attributes["diag.errors"]).toBe(1);
    expect(attributes["diag.warnings"]).toBe(2);
    expect(attributes["diag.affectedFiles"]).toBe(2);
    expect(attributes["diag.distinctRules"]).toBe(2);
    expect(attributes["diag.topRule"]).toBe("react-doctor/no-foo");
    expect(attributes["diag.category.performance"]).toBe(2);
    expect(attributes["diag.category.bugs"]).toBe(1);
    expect(attributes["score.value"]).toBe(73);
    expect(attributes["score.label"]).toBe("Fair");
    expect(attributes["score.available"]).toBe(true);
  });

  it("counts retained findings beyond the first occurrence at one rule site", () => {
    const result = buildResult({
      diagnostics: [
        buildDiagnostic({
          rule: "exhaustive-deps",
          message: "Cleanup may read a changed ref.",
          line: 122,
          column: 15,
        }),
        buildDiagnostic({
          rule: "exhaustive-deps",
          message: "The setter may loop without dependencies.",
          line: 122,
          column: 15,
        }),
        buildDiagnostic({ rule: "exhaustive-deps", line: 123, column: 15 }),
      ],
    });

    expect(buildRunEventAttributes(baseInput({ result }))["diag.sameSiteOccurrences"]).toBe(1);
  });

  it("flags a blocking run when the action blocking gate would trip", () => {
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.blocking] = "error";
    const result = buildResult({ diagnostics: [buildDiagnostic({ severity: "error" })] });
    const attributes = buildRunEventAttributes(baseInput({ result }));
    expect(attributes["outcome.blocking"]).toBe("error");
    expect(attributes["outcome.wouldBlock"]).toBe(true);
    expect(attributes["outcome.status"]).toBe("blocked");
    expect(attributes["outcome.exitCode"]).toBe(1);
  });

  it("derives wouldBlock from the CI-failure surface, not the full diagnostic list", () => {
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.blocking] = "error";
    const result = buildResult({
      diagnostics: [buildDiagnostic({ severity: "error", rule: "no-foo" })],
    });
    // No surface exclusion: the error trips the gate.
    expect(buildRunEventAttributes(baseInput({ result }))["outcome.wouldBlock"]).toBe(true);
    // Excluding the rule from the `ciFailure` surface (what the real CLI gate
    // does for weak-signal `design`-tagged rules) -> the wide event must agree
    // the run doesn't block, instead of disagreeing with the actual exit code.
    const excluded = buildRunEventAttributes(
      baseInput({
        result,
        userConfig: { surfaces: { ciFailure: { excludeRules: ["react-doctor/no-foo"] } } },
      }),
    );
    expect(excluded["outcome.wouldBlock"]).toBe(false);
    expect(excluded["outcome.status"]).toBe("ok");
    expect(excluded["outcome.exitCode"]).toBe(0);
  });

  it("counts non-production findings excluded from the CI gate", () => {
    const result = buildResult({
      diagnostics: [
        buildDiagnostic({
          filePath: "src/App.test.tsx",
          rule: "no-foo",
          fileContext: "test",
        }),
        buildDiagnostic({
          filePath: "src/App.stories.tsx",
          rule: "no-bar",
          fileContext: "story",
        }),
        buildDiagnostic({ filePath: "src/App.tsx", rule: "no-baz" }),
      ],
    });

    const defaultAttributes = buildRunEventAttributes(baseInput({ result }));
    expect(defaultAttributes["diag.nonProductionGateExcluded"]).toBe(2);

    const ruleIncludedAttributes = buildRunEventAttributes(
      baseInput({
        result,
        userConfig: { surfaces: { ciFailure: { includeRules: ["react-doctor/no-foo"] } } },
      }),
    );
    expect(ruleIncludedAttributes["diag.nonProductionGateExcluded"]).toBe(1);

    const categoryIncludedAttributes = buildRunEventAttributes(
      baseInput({
        result,
        userConfig: { surfaces: { ciFailure: { includeCategories: ["Bugs"] } } },
      }),
    );
    expect(categoryIncludedAttributes["diag.nonProductionGateExcluded"]).toBe(0);

    const fileContextIncludedAttributes = buildRunEventAttributes(
      baseInput({
        result,
        userConfig: {
          surfaces: { ciFailure: { includeFileContexts: ["test", "story"] } },
        },
      }),
    );
    expect(fileContextIncludedAttributes["diag.nonProductionGateExcluded"]).toBe(0);
  });

  it("never reports a blocked run in score-only mode (matches the CLI exit guard)", () => {
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.blocking] = "error";
    const result = buildResult({ diagnostics: [buildDiagnostic({ severity: "error" })] });
    // A normal run with these findings blocks...
    expect(buildRunEventAttributes(baseInput({ result }))["outcome.wouldBlock"]).toBe(true);
    // ...but `scoreOnly` runs never raise a non-zero exit, so the wide event
    // must not claim blocked/exitCode 1 when the process actually exits 0.
    const scoreOnly = buildRunEventAttributes(baseInput({ result, scoreOnly: true }));
    expect(scoreOnly["outcome.wouldBlock"]).toBe(false);
    expect(scoreOnly["outcome.status"]).toBe("ok");
    expect(scoreOnly["outcome.exitCode"]).toBe(0);
  });

  it("records the error taxonomy on the failure path", () => {
    const attributes = buildRunEventAttributes(
      baseInput({ result: undefined, error: new TypeError("boom") }),
    );
    expect(attributes["outcome.status"]).toBe("error");
    expect(attributes["outcome.knownError"]).toBe(false);
    expect(attributes["outcome.errorTag"]).toBe("TypeError");
    expect(attributes["outcome.exitCode"]).toBe(1);
    // No result -> no outcome rollups.
    expect(attributes["diag.total"]).toBeUndefined();
  });

  it("records the supply-chain overlap timeout outcome and drops it when absent", () => {
    // The healthy path reports `false`; the rare hung-socket guard reports
    // `true`. When the field is omitted (failure path / cache hit), it's dropped
    // rather than coerced to a misleading value.
    expect(
      buildRunEventAttributes(
        baseInput({ result: buildResult(), supplyChainOverlapTimedOut: true }),
      )["supplyChain.overlapTimedOut"],
    ).toBe(true);
    expect(
      buildRunEventAttributes(
        baseInput({ result: buildResult(), supplyChainOverlapTimedOut: false }),
      )["supplyChain.overlapTimedOut"],
    ).toBe(false);
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult() }))["supplyChain.overlapTimedOut"],
    ).toBeUndefined();
  });

  it("records the security-scan fail-open outcome and drops it when absent", () => {
    // Same contract as `supplyChain.overlapTimedOut`: `true` only when the
    // forked pass failed open to no diagnostics; omitted fields (pre-field
    // cached payloads / the failure path) are dropped, not coerced.
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult(), securityScanFailed: true }))[
        "securityScan.failed"
      ],
    ).toBe(true);
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult(), securityScanFailed: false }))[
        "securityScan.failed"
      ],
    ).toBe(false);
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult() }))["securityScan.failed"],
    ).toBeUndefined();
  });

  it("emits the baseline delta on a computed baseline run", () => {
    const result = buildResult({
      diagnostics: [buildDiagnostic(), buildDiagnostic({ filePath: "src/B.tsx" })],
      baselineDelta: {
        baseRef: "abc1234",
        fixedCount: 3,
        baseTotalCount: 7,
        crossFileMatchCount: 2,
        ruleCountMatchCount: 4,
      },
    });
    const attributes = buildRunEventAttributes(baseInput({ result, mode: "baseline" }));
    expect(attributes["baseline.new"]).toBe(2);
    expect(attributes["baseline.fixed"]).toBe(3);
    expect(attributes["baseline.baseTotal"]).toBe(7);
    expect(attributes["baseline.crossFileMatches"]).toBe(2);
    expect(attributes["baseline.ruleCountMatches"]).toBe(4);
    expect(attributes["baseline.degraded"]).toBe(false);
  });

  it("marks a degraded baseline run, omits the delta, and never blocks", () => {
    const result = buildResult({ diagnostics: [buildDiagnostic({ severity: "error" })] });
    const attributes = buildRunEventAttributes(
      baseInput({ result, mode: "diff", gateExempt: true }),
    );
    expect(attributes["baseline.degraded"]).toBe(true);
    expect(attributes["baseline.new"]).toBeUndefined();
    expect(attributes["baseline.fixed"]).toBeUndefined();
    // Gate-exempt: the degraded run never blocks even with an error finding.
    expect(attributes["outcome.wouldBlock"]).toBe(false);
  });

  it("captures forwarded action knobs and classifies the version pin", () => {
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.reviewComments] = "false";
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.version] = "latest";
    const attributes = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(attributes["action.reviewComments"]).toBe(false);
    expect(attributes["action.versionPin"]).toBe("latest");
    // `comment` env not set -> dropped, never coerced to a value.
    expect(attributes["action.comment"]).toBeUndefined();
    expect(attributes["action.commentOnClean"]).toBeUndefined();

    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.commentOnClean] = "false";
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult() }))["action.commentOnClean"],
    ).toBe(false);
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.commentOnClean] = "true";
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult() }))["action.commentOnClean"],
    ).toBe(true);

    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.version] = "1.2.3";
    expect(buildRunEventAttributes(baseInput({ result: buildResult() }))["action.versionPin"]).toBe(
      "pinned",
    );
    process.env[ACTION_INPUT_ENVIRONMENT_VARIABLES.version] = "./local/pkg";
    expect(buildRunEventAttributes(baseInput({ result: buildResult() }))["action.versionPin"]).toBe(
      "local",
    );
  });

  it("records lint.droppedFileCount when present and drops it when absent", () => {
    const withDrops = buildRunEventAttributes(
      baseInput({ result: buildResult(), lintDroppedFileCount: 4 }),
    );
    expect(withDrops["lint.droppedFileCount"]).toBe(4);

    // Not passed -> null -> dropped, never coerced to a misleading "null".
    const withoutDrops = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(withoutDrops["lint.droppedFileCount"]).toBeUndefined();
  });

  it("records lint.deadlineSkippedFileCount when present and drops it when absent", () => {
    const withSkips = buildRunEventAttributes(
      baseInput({ result: buildResult(), lintDeadlineSkippedFileCount: 12 }),
    );
    expect(withSkips["lint.deadlineSkippedFileCount"]).toBe(12);

    const withoutSkips = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(withoutSkips["lint.deadlineSkippedFileCount"]).toBeUndefined();
  });

  it("rolls suppressed findings up by source and drops the dims when tallies are absent", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult(),
        suppressedRuleCounts: [
          { rule: "react-doctor/no-danger", source: "config", count: 3 },
          { rule: "react-doctor/jsx-key", source: "inline", count: 2 },
          { rule: "react-doctor/alt-text", source: "inline", count: 1 },
          { rule: "react-hooks-js/refs", source: "foreign-inline", count: 2 },
        ],
      }),
    );
    expect(attributes["diag.suppressed"]).toBe(8);
    expect(attributes["diag.suppressedConfig"]).toBe(3);
    expect(attributes["diag.suppressedOverride"]).toBe(0);
    expect(attributes["diag.suppressedInline"]).toBe(3);
    expect(attributes["diag.suppressedForeignInline"]).toBe(2);

    // Absent tallies (e.g. the failure path) read as "unknown", not zero.
    const withoutTallies = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(withoutTallies["diag.suppressed"]).toBeUndefined();
  });

  it("marks a whole-repo replay turbo with full warmth and no subsystem dims", () => {
    // The cachedPayload branch passes the explicit flag and none of the
    // execution dims (no lint or maintainability analysis ran), so the subsystem dims stay
    // absent while the temperature is still unambiguous.
    const attributes = buildRunEventAttributes(
      baseInput({ result: buildResult(), wholeRepoCacheHit: true }),
    );
    expect(attributes["cache.temperature"]).toBe("turbo");
    expect(attributes["cache.warmth"]).toBe(1);
    expect(attributes["cache.wholeRepoHit"]).toBe(true);
    expect(attributes["lint.cacheHitRatio"]).toBeUndefined();
    expect(attributes["lint.sidecarReplayRatio"]).toBeUndefined();
  });

  it("marks a fresh scan with zero reuse cold, with warmth 0", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({ lintCacheHitFileCount: 0, lintCacheTotalFileCount: 40 }),
        wholeRepoCacheHit: false,
      }),
    );
    expect(attributes["cache.temperature"]).toBe("cold");
    expect(attributes["cache.warmth"]).toBe(0);
    expect(attributes["cache.wholeRepoHit"]).toBe(false);
    expect(attributes["lint.cacheHitRatio"]).toBe(0);
  });

  it("marks a REACT_DOCTOR_NO_CACHE run disabled, not cold, and drops warmth", () => {
    process.env.REACT_DOCTOR_NO_CACHE = "1";
    const attributes = buildRunEventAttributes(
      baseInput({ result: buildResult(), wholeRepoCacheHit: false }),
    );
    expect(attributes["cache.temperature"]).toBe("disabled");
    expect(attributes["cache.warmth"]).toBeUndefined();

    process.env.REACT_DOCTOR_NO_CACHE = "true";
    expect(
      buildRunEventAttributes(baseInput({ result: buildResult(), wholeRepoCacheHit: false }))[
        "cache.temperature"
      ],
    ).toBe("disabled");
  });

  it("marks a run warm when any single subsystem reused work", () => {
    const warmScenarios: Array<{ overrides: Partial<InspectResult>; expectedWarmth: number }> = [
      {
        overrides: { lintCacheHitFileCount: 30, lintCacheTotalFileCount: 100 },
        expectedWarmth: 0.3,
      },
      {
        overrides: { lintSidecarReplayedFileCount: 5, lintSidecarTotalFileCount: 10 },
        expectedWarmth: 0.5,
      },
    ];
    for (const { overrides, expectedWarmth } of warmScenarios) {
      const attributes = buildRunEventAttributes(
        baseInput({ result: buildResult(overrides), wholeRepoCacheHit: false }),
      );
      expect(attributes["cache.temperature"]).toBe("warm");
      expect(attributes["cache.warmth"]).toBeCloseTo(expectedWarmth, 10);
    }
  });

  it("computes warmth as the mean of the known subsystem ratios, skipping absent ones", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({
          lintCacheHitFileCount: 50,
          lintCacheTotalFileCount: 100,
          lintSidecarReplayedFileCount: 8,
          lintSidecarTotalFileCount: 10,
        }),
        wholeRepoCacheHit: false,
      }),
    );
    expect(attributes["cache.temperature"]).toBe("warm");
    expect(attributes["cache.warmth"]).toBeCloseTo(0.65, 10);
  });

  it("reads the legacy no-dims shape as cold and drops warmth and the flag", () => {
    // No wholeRepoCacheHit flag and no subsystem dims (a caller predating the
    // fields): nothing was reused, so the temperature still reads cold, while
    // the magnitude and the flag stay absent rather than asserted.
    const attributes = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(attributes["cache.temperature"]).toBe("cold");
    expect(attributes["cache.warmth"]).toBeUndefined();
    expect(attributes["cache.wholeRepoHit"]).toBeUndefined();
  });

  it("emits no cache dims on the failure path", () => {
    const attributes = buildRunEventAttributes(baseInput({ error: new Error("boom") }));
    expect(attributes["cache.temperature"]).toBeUndefined();
    expect(attributes["cache.warmth"]).toBeUndefined();
    expect(attributes["cache.wholeRepoHit"]).toBeUndefined();
  });

  it("captures config shape and drops null/undefined-valued attributes", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({ scannedFileCount: undefined, scanElapsedMilliseconds: undefined }),
        workerCount: undefined,
        ignoredTagCount: 2,
        hasCustomConfig: true,
        userConfig: {
          customRulesOnly: true,
          rules: { "react-doctor/no-foo": "off", "react-doctor/no-bar": "error" },
        },
      }),
    );
    expect(attributes["scan.mode"]).toBe("full");
    expect(attributes["scan.rulesConfigured"]).toBe(2);
    expect(attributes["scan.unknownBundledRuleCount"]).toBe(2);
    expect(attributes["scan.rulesDisabled"]).toBe(1);
    expect(attributes["scan.projectAnalysisRuleCount"]).toBe(0);
    expect(attributes["scan.ignoredTagCount"]).toBe(2);
    expect(attributes["scan.hasCustomConfig"]).toBe(true);
    expect(attributes["scan.customRulesOnly"]).toBe(true);
    expect(attributes["scan.workerCount"]).toBeUndefined();
    expect(attributes["scan.fileCount"]).toBeUndefined();
    expect(attributes["timing.scanMs"]).toBeUndefined();
  });

  it("counts explicitly enabled project graph rules", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        userConfig: {
          categories: { Maintainability: "error" },
          rules: {
            "deslop/unused-export": "warn",
            "react-doctor/unused-dependency": "error",
            "react-doctor/unused-type": "off",
          },
        },
      }),
    );
    expect(attributes["scan.projectAnalysisRuleCount"]).toBe(2);
  });

  it("records customRulesOnly as false when no config is provided", () => {
    const attributes = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(attributes["scan.customRulesOnly"]).toBe(false);
  });

  it("records automatic JSX configuration without sending source paths", () => {
    const attributes = buildRunEventAttributes(
      baseInput({ userConfig: { automaticJsxRuntimeFiles: ["src/modern/Panel.tsx"] } }),
    );
    expect(attributes["scan.automaticJsxRuntimeConfigured"]).toBe(true);
    expect(JSON.stringify(attributes)).not.toContain("src/modern/Panel.tsx");
    expect(buildRunEventAttributes(baseInput({}))["scan.automaticJsxRuntimeConfigured"]).toBe(
      false,
    );
  });

  it("records only whether fixed index key lists are configured", () => {
    const configured = buildRunEventAttributes(
      baseInput({
        userConfig: {
          fixedIndexKeyLists: [
            { file: "src/Banner.tsx", componentExport: "default", propPath: ["labels"] },
          ],
        },
      }),
    );
    expect(configured["scan.fixedIndexKeyListsConfigured"]).toBe(true);
    expect(JSON.stringify(configured)).not.toContain("src/Banner.tsx");
    expect(buildRunEventAttributes(baseInput({}))["scan.fixedIndexKeyListsConfigured"]).toBe(false);
  });

  it("records whether only-export-components options are configured", () => {
    const configured = buildRunEventAttributes(
      baseInput({ userConfig: { onlyExportComponents: { customHOCs: ["withErrorBoundary"] } } }),
    );
    const unconfigured = buildRunEventAttributes(baseInput({ result: buildResult() }));
    expect(configured["scan.onlyExportComponentsConfigured"]).toBe(true);
    expect(unconfigured["scan.onlyExportComponentsConfigured"]).toBe(false);
  });

  it("counts analyzed non-JSX source files for partial-scan coverage telemetry", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        scope: "changed",
        result: buildResult({
          analyzedFiles: ["src/App.tsx", "src/hooks.ts", "src/runtime.mjs", "src/View.jsx"],
          scannedFileCount: 4,
        }),
      }),
    );
    expect(attributes["scan.nonJsxFileCount"]).toBe(2);
  });

  it("counts analyzed HTML files for inline-script scan adoption telemetry", () => {
    const attributes = buildRunEventAttributes(
      baseInput({
        result: buildResult({
          analyzedFiles: ["src/App.tsx", "public/index.html", "examples/demo.HTML"],
        }),
      }),
    );

    expect(attributes["scan.htmlFileCount"]).toBe(2);
  });

  it("records each scan phase's enabled state, including supply-chain", () => {
    const enabled = buildRunEventAttributes(baseInput());
    expect(enabled["scan.lint"]).toBe(true);
    expect(enabled["scan.maintainability"]).toBe(true);
    expect(enabled["scan.supplyChain"]).toBe(true);

    const disabled = buildRunEventAttributes(
      baseInput({ lint: false, deadCode: false, supplyChain: false }),
    );
    expect(disabled["scan.lint"]).toBe(false);
    expect(disabled["scan.maintainability"]).toBe(false);
    expect(disabled["scan.supplyChain"]).toBe(false);
  });
});
