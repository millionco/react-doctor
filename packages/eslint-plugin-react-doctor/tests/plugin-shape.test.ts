import { describe, expect, it } from "vite-plus/test";
import oxlintPlugin, {
  ALL_REACT_DOCTOR_RULES,
  NEXTJS_RULES,
  PREACT_RULES,
  REACT_DOCTOR_RULES,
  REACT_NATIVE_RULES,
  RECOMMENDED_RULES,
  TANSTACK_QUERY_RULES,
  TANSTACK_START_RULES,
} from "oxlint-plugin-react-doctor";
import eslintPlugin from "../src/index.js";

describe("eslint-plugin-react-doctor", () => {
  it("exports the expected plugin shape", () => {
    expect(eslintPlugin.meta.name).toBe("react-doctor");
    expect(Object.keys(eslintPlugin.rules).length).toBeGreaterThan(0);
    expect(Object.keys(eslintPlugin.configs).sort()).toEqual([
      "all",
      "next",
      "preact",
      "react-native",
      "recommended",
      "tanstack-query",
      "tanstack-start",
    ]);
  });

  it("self-registers each flat config under the react-doctor namespace", () => {
    for (const flatConfig of Object.values(eslintPlugin.configs)) {
      expect(flatConfig.plugins["react-doctor"]).toBe(eslintPlugin);
    }
  });

  it("keeps every preset on React Doctor's curated rule behavior", () => {
    for (const flatConfig of Object.values(eslintPlugin.configs)) {
      expect(flatConfig.settings).toEqual({
        "react-doctor": { portedRuleMode: "curated" },
      });
    }
  });

  it("mirrors oxlint preset rule maps", () => {
    expect(eslintPlugin.configs.recommended.rules).toEqual(RECOMMENDED_RULES);
    expect(eslintPlugin.configs.next.rules).toEqual(NEXTJS_RULES);
    expect(eslintPlugin.configs["react-native"].rules).toEqual(REACT_NATIVE_RULES);
    expect(eslintPlugin.configs["tanstack-start"].rules).toEqual(TANSTACK_START_RULES);
    expect(eslintPlugin.configs["tanstack-query"].rules).toEqual(TANSTACK_QUERY_RULES);
    expect(eslintPlugin.configs.preact.rules).toEqual(PREACT_RULES);
  });

  // Bugbot #fa3d54f2: `RECOMMENDED_RULES` / `NEXTJS_RULES` / etc. (the
  // ESLint flat-config presets exported by `oxlint-plugin-react-doctor`
  // and consumed by `eslint-plugin-react-doctor`) used to include
  // every `framework: global` rule regardless of `defaultEnabled`. The
  // oxlint config builder honored the flag but the ESLint presets
  // didn't, so ESLint users on the `recommended` preset would
  // silently get every default-disabled rule. Regression test: confirm
  // none of the default-disabled rules leak into the recommended set.
  it("RECOMMENDED_RULES (ESLint preset) honors `defaultEnabled: false`", () => {
    const recommendedRuleKeys = new Set(Object.keys(RECOMMENDED_RULES));
    const defaultDisabledRules = [
      "react-doctor/react-in-jsx-scope",
      "react-doctor/forbid-component-props",
      "react-doctor/jsx-props-no-spreading",
      "react-doctor/no-unescaped-entities",
      "react-doctor/jsx-boolean-value",
      "react-doctor/jsx-curly-brace-presence",
      "react-doctor/self-closing-comp",
      "react-doctor/jsx-no-useless-fragment",
      "react-doctor/display-name",
      "react-doctor/no-set-state",
      "react-doctor/no-clone-element",
      "react-doctor/hook-use-state",
      "react-doctor/jsx-handler-names",
      "react-doctor/prefer-function-component",
      "react-doctor/jsx-fragments",
      "react-doctor/state-in-constructor",
      "react-doctor/jsx-filename-extension",
      "react-doctor/no-react-children",
    ];
    for (const ruleKey of defaultDisabledRules) {
      expect(recommendedRuleKeys.has(ruleKey)).toBe(false);
    }
  });

  // Same bug class as #fa3d54f2 for scan rules: they're
  // project-level scans executed by core's check-security-scan
  // environment check, and their oxlint visitor is a no-op. Core's
  // oxlint config builder skips them with its own filter (tested in
  // core's oxlint-config-settings suite), but the ESLint preset maps
  // are an independent code path — if `rules.ts` ever drops its
  // scan-rule filter, every preset would silently enable 42 no-op rules.
  it("ESLint presets exclude security-scan (scan) rules", () => {
    const scanRuleKeys = REACT_DOCTOR_RULES.filter((entry) => entry.rule.scan !== undefined).map(
      (entry) => entry.key,
    );
    expect(scanRuleKeys).toHaveLength(42);
    for (const key of scanRuleKeys) {
      expect(RECOMMENDED_RULES).not.toHaveProperty(key);
      expect(ALL_REACT_DOCTOR_RULES).not.toHaveProperty(key);
    }
  });

  it("only references wrapped rule ids from presets", () => {
    for (const flatConfig of Object.values(eslintPlugin.configs)) {
      for (const ruleKey of Object.keys(flatConfig.rules)) {
        const ruleName = ruleKey.replace(/^react-doctor\//, "");
        expect(eslintPlugin.rules[ruleName]).toBeDefined();
      }
    }
  });

  it("uses canonical rule metadata and docs URLs", () => {
    const ruleName = "no-array-index-as-key";
    const oxlintRule = oxlintPlugin.rules[ruleName];
    const eslintRule = eslintPlugin.rules[ruleName];
    expect(oxlintRule).toBeDefined();
    expect(eslintRule).toBeDefined();
    if (!oxlintRule || !eslintRule) return;

    expect(eslintRule.meta.docs.description).toBe("Array index used as a key");
    expect(eslintRule.meta.docs.description).toBe(oxlintRule.title);
    expect(eslintRule.meta.docs.url).toBe(
      "https://react.doctor/docs/rules/react-doctor/no-array-index-as-key",
    );
    expect(eslintRule.meta.type).toBe(oxlintRule.severity === "warn" ? "suggestion" : "problem");
  });
});
