import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { ReactDoctorConfig } from "@react-doctor/core";
import { validateConfigTypes } from "@react-doctor/core";

// HACK: validator writes warnings directly to `process.stderr` so they
// stay visible in `--json` mode (where the logger is silenced). Spy on
// `process.stderr.write` to assert.
let stderrSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
});

afterEach(() => {
  stderrSpy.mockRestore();
});

describe("validateConfigTypes", () => {
  it("passes through proper boolean values untouched", () => {
    const input: ReactDoctorConfig = {
      lint: true,
      verbose: true,
      noScore: true,
      respectInlineDisables: false,
    };
    expect(validateConfigTypes(input)).toEqual(input);
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it('coerces the string `"true"` to boolean true and writes to stderr', () => {
    const result = validateConfigTypes({
      respectInlineDisables: "true" as unknown as boolean,
    });
    expect(result.respectInlineDisables).toBe(true);
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("respectInlineDisables"));
  });

  it("passes through adoptExistingLintConfig and coerces stringy variants", () => {
    expect(validateConfigTypes({ adoptExistingLintConfig: false }).adoptExistingLintConfig).toBe(
      false,
    );
    expect(
      validateConfigTypes({ adoptExistingLintConfig: "false" as unknown as boolean })
        .adoptExistingLintConfig,
    ).toBe(false);
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("adoptExistingLintConfig"));
  });

  it('coerces the string `"false"` to boolean false and writes to stderr', () => {
    const result = validateConfigTypes({
      respectInlineDisables: "false" as unknown as boolean,
    });
    expect(result.respectInlineDisables).toBe(false);
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("respectInlineDisables"));
  });

  it("strips invalid types (numbers, objects) with a warning so the field falls back to the default", () => {
    const result = validateConfigTypes({
      lint: 42 as unknown as boolean,
      verbose: {} as unknown as boolean,
    });
    expect(result.lint).toBeUndefined();
    expect(result.verbose).toBeUndefined();
    expect(stderrSpy).toHaveBeenCalledTimes(2);
  });

  it("validates automatic JSX runtime paths as a string array", () => {
    expect(validateConfigTypes({ automaticJsxRuntimeFiles: ["src/Panel.tsx"] })).toEqual({
      automaticJsxRuntimeFiles: ["src/Panel.tsx"],
    });
    expect(
      validateConfigTypes({
        automaticJsxRuntimeFiles: "src/Panel.tsx" as unknown as string[],
      }).automaticJsxRuntimeFiles,
    ).toBeUndefined();
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("automaticJsxRuntimeFiles"));
  });

  it("keeps only well-formed fixed index key list declarations", () => {
    const entry = {
      file: "src/Banner.tsx",
      componentExport: "default",
      propPath: ["banner", "labels"],
    };
    const config: ReactDoctorConfig = {
      fixedIndexKeyLists: [
        entry,
        { ...entry, file: "/src/Banner.tsx" },
        { ...entry, file: "src/../Banner.tsx" },
        { ...entry, componentExport: "" },
        { ...entry, propPath: ["labels", 42] },
        { ...entry, propPath: [] },
      ] as unknown as ReactDoctorConfig["fixedIndexKeyLists"],
    };
    expect(validateConfigTypes(config).fixedIndexKeyLists).toEqual([entry]);
    expect(stderrSpy).toHaveBeenCalledTimes(5);
    expect(
      validateConfigTypes({ fixedIndexKeyLists: {} } as ReactDoctorConfig).fixedIndexKeyLists,
    ).toBeUndefined();
  });

  it("preserves valid ignore fields", () => {
    const input: ReactDoctorConfig = {
      ignore: {
        rules: ["react/no-danger"],
        files: ["dist/**"],
        tags: ["design"],
        overrides: [{ files: ["legacy/**"], rules: ["react/no-danger"] }],
      },
      textComponents: ["MyText"],
    };
    expect(validateConfigTypes(input)).toEqual(input);
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("strips malformed ignore fields and override entries", () => {
    const result = validateConfigTypes({
      ignore: {
        rules: "react/no-danger",
        files: ["dist/**", 42],
        tags: null,
        overrides: [
          { files: ["legacy/**", false], rules: ["react/no-danger", null] },
          { files: "generated/**" },
          "invalid",
        ],
      } as unknown as NonNullable<ReactDoctorConfig["ignore"]>,
    });

    expect(result.ignore).toEqual({
      files: ["dist/**"],
      overrides: [{ files: ["legacy/**"], rules: ["react/no-danger"] }],
    });
    expect(stderrSpy).toHaveBeenCalled();
  });

  describe("surfaces", () => {
    it("passes through a well-formed surfaces config untouched", () => {
      const input: ReactDoctorConfig = {
        surfaces: {
          prComment: {
            includeFileContexts: ["story"],
            includeTags: ["design"],
            excludeCategories: ["Performance"],
          },
          ciFailure: { excludeRules: ["react-doctor/no-vague-button-label"] },
        },
      };
      expect(validateConfigTypes(input)).toEqual(input);
      expect(stderrSpy).not.toHaveBeenCalled();
    });

    it("drops unknown surface keys with a stderr warning", () => {
      const result = validateConfigTypes({
        surfaces: {
          prComment: { excludeTags: ["design"] },
          dashboard: { excludeTags: ["foo"] },
        } as unknown as ReactDoctorConfig["surfaces"],
      });
      expect(result.surfaces).toEqual({ prComment: { excludeTags: ["design"] } });
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("dashboard"));
    });

    it("strips non-string entries from include/exclude arrays", () => {
      const result = validateConfigTypes({
        surfaces: {
          score: {
            excludeTags: ["design", 42, null] as unknown as string[],
          },
        },
      });
      expect(result.surfaces).toEqual({ score: { excludeTags: ["design"] } });
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("excludeTags"));
    });

    it("drops unknown included file contexts with a stderr warning", () => {
      const result = validateConfigTypes({
        surfaces: {
          score: {
            includeFileContexts: ["test", "production"] as unknown as Array<"test">,
          },
        },
      });
      expect(result.surfaces).toEqual({ score: { includeFileContexts: ["test"] } });
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("production"));
    });

    it("drops the entire surfaces field if it isn't an object", () => {
      const result = validateConfigTypes({
        surfaces: "all" as unknown as ReactDoctorConfig["surfaces"],
      });
      expect(result.surfaces).toBeUndefined();
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("surfaces"));
    });
  });

  describe("severity (top-level rules / categories)", () => {
    it("passes through the ESLint-shaped top-level severity fields untouched", () => {
      const input: ReactDoctorConfig = {
        rules: { "react-doctor/no-array-index-as-key": "error" },
        categories: { Performance: "warn" },
      };
      expect(validateConfigTypes(input)).toEqual(input);
      expect(stderrSpy).not.toHaveBeenCalled();
    });

    it("drops invalid severity values with a stderr warning, keeping valid siblings", () => {
      const result = validateConfigTypes({
        categories: { Maintainability: "loud", Performance: "warn" } as unknown as Record<
          string,
          "warn"
        >,
      });
      expect(result.categories).toEqual({ Performance: "warn" });
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining(`categories.Maintainability`));
    });

    it("drops a stale pre-collapse category key with a stderr warning, keeping valid buckets", () => {
      const result = validateConfigTypes({
        categories: { "State & Effects": "off", Bugs: "warn" } as unknown as Record<string, "warn">,
      });
      expect(result.categories).toEqual({ Bugs: "warn" });
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining(`categories.State & Effects`));
    });

    it("warns on a stale category key in surfaces include/exclude, keeping valid buckets", () => {
      const result = validateConfigTypes({
        surfaces: {
          score: { excludeCategories: ["Bundle Size", "Performance"] },
        },
      });
      expect(result.surfaces?.score?.excludeCategories).toEqual(["Performance"]);
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining(`Bundle Size`));
    });

    it("drops the entire rules field when it isn't an object", () => {
      const result = validateConfigTypes({
        rules: "off" as unknown as ReactDoctorConfig["rules"],
      });
      expect(result.rules).toBeUndefined();
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining(`config field "rules"`));
    });

    it("drops arrays passed where a severity map is expected, keeping valid siblings", () => {
      const result = validateConfigTypes({
        categories: ["off"] as unknown as ReactDoctorConfig["categories"],
        rules: { "react-doctor/no-array-index-as-key": "error" },
      });
      expect(result.categories).toBeUndefined();
      expect(result.rules).toEqual({ "react-doctor/no-array-index-as-key": "error" });
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining(`config field "categories"`));
    });
  });

  describe("string array fields (projects, textComponents, etc.)", () => {
    it("passes through valid string arrays untouched", () => {
      const input: ReactDoctorConfig = {
        projects: ["app", "packages/core"],
        textComponents: ["MyText", "Label"],
        rawTextWrapperComponents: ["Button"],
        serverAuthFunctionNames: ["requireAuth", "checkPermissions"],
      };
      expect(validateConfigTypes(input)).toEqual(input);
      expect(stderrSpy).not.toHaveBeenCalled();
    });

    it("filters out non-string entries from projects array with warnings", () => {
      const result = validateConfigTypes({
        projects: [42, "valid-project", null, { name: "obj" }] as unknown as string[],
      });
      expect(result.projects).toEqual(["valid-project"]);
      expect(stderrSpy).toHaveBeenCalledTimes(3);
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining('config field "projects"'));
    });

    it("filters out non-string entries from textComponents", () => {
      const result = validateConfigTypes({
        textComponents: ["Text", 123, "Label", false] as unknown as string[],
      });
      expect(result.textComponents).toEqual(["Text", "Label"]);
      expect(stderrSpy).toHaveBeenCalledTimes(2);
    });

    it("drops the entire field when it isn't an array", () => {
      const result = validateConfigTypes({
        projects: "app" as unknown as string[],
        textComponents: 42 as unknown as string[],
      });
      expect(result.projects).toBeUndefined();
      expect(result.textComponents).toBeUndefined();
      expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining('config field "projects"'));
      expect(stderrSpy).toHaveBeenCalledWith(
        expect.stringContaining('config field "textComponents"'),
      );
    });

    it("handles empty arrays", () => {
      const input: ReactDoctorConfig = {
        projects: [],
        serverAuthFunctionNames: [],
      };
      expect(validateConfigTypes(input)).toEqual(input);
      expect(stderrSpy).not.toHaveBeenCalled();
    });

    it("handles arrays with all invalid entries", () => {
      const result = validateConfigTypes({
        projects: [null, 42, {}] as unknown as string[],
      });
      expect(result.projects).toEqual([]);
      expect(stderrSpy).toHaveBeenCalledTimes(3);
    });
  });

  describe("onlyExportComponents", () => {
    it("passes through valid options untouched", () => {
      const input: ReactDoctorConfig = {
        onlyExportComponents: {
          customHOCs: ["withErrorBoundary", "withScreenBoundary"],
          allowExportNames: ["meta"],
          allowConstantExport: false,
          checkJS: true,
        },
      };
      expect(validateConfigTypes(input)).toEqual(input);
      expect(stderrSpy).not.toHaveBeenCalled();
    });

    it("drops a non-object value with a warning", () => {
      const result = validateConfigTypes({
        onlyExportComponents: [
          "withErrorBoundary",
        ] as unknown as ReactDoctorConfig["onlyExportComponents"],
      });
      expect(result.onlyExportComponents).toBeUndefined();
      expect(stderrSpy).toHaveBeenCalledWith(
        expect.stringContaining('config field "onlyExportComponents" must be an object'),
      );
    });

    it("drops unknown keys, invalid entries, and coerces boolean strings", () => {
      const result = validateConfigTypes({
        onlyExportComponents: {
          customHOCs: ["withErrorBoundary", 42],
          allowConstantExport: "false",
          checkJs: true,
        } as unknown as ReactDoctorConfig["onlyExportComponents"],
      });
      expect(result.onlyExportComponents).toEqual({
        customHOCs: ["withErrorBoundary"],
        allowConstantExport: false,
      });
      expect(stderrSpy).toHaveBeenCalledWith(
        expect.stringContaining('config field "onlyExportComponents.customHOCs"'),
      );
      expect(stderrSpy).toHaveBeenCalledWith(
        expect.stringContaining('config field "onlyExportComponents.allowConstantExport"'),
      );
      expect(stderrSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'config field "onlyExportComponents.checkJs" is not a known option',
        ),
      );
    });
  });
});

describe("unknown bundled rule overrides", () => {
  it.each([
    "react-doctor/no-fetch-in-efect",
    "no-fetch-in-efect",
    "react-hooks/exhaustive-dep",
    "react-hooks-js/invalid-rule",
    "constructor",
  ])("warns for %s without discarding config", (key) => {
    const rules = { [key]: "error" } as const;
    expect(validateConfigTypes({ rules }).rules).toEqual(rules);
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining(`rules.${key}`));
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("rules list"));
  });

  it("accepts canonical, bare, legacy, opt-in, compiler and custom plugin rules", () => {
    validateConfigTypes({
      rules: {
        "react-doctor/no-fetch-in-effect": "error",
        "no-danger": "off",
        "react-hooks/exhaustive-deps": "warn",
        "react-hooks-js/incompatible-library": "warn",
        "react-doctor/agent-tool-capability-risk": "error",
        "my-plugin/custom-rule": "error",
      },
    });
    expect(stderrSpy).not.toHaveBeenCalled();
  });
});
