import type {
  DiagnosticFileContext,
  DiagnosticSurface,
  FixedIndexKeyListConfig,
  OnlyExportComponentsConfig,
  ReactDoctorConfig,
  ReactDoctorIgnoreOverride,
  RuleSeverityOverride,
  SurfaceControls,
} from "./types/index.js";
import { DIAGNOSTIC_SURFACES, isDiagnosticSurface } from "./diagnostic-surface.js";
import { DIAGNOSTIC_CATEGORY_BUCKETS } from "./constants.js";
import { isRecord } from "./utils/is-record.js";
import { getUnknownBundledRuleKeys } from "./utils/get-unknown-bundled-rule-keys.js";
import { warnConfigIssue } from "./utils/warn-config-issue.js";

const VALID_RULE_SEVERITIES: ReadonlyArray<RuleSeverityOverride> = ["error", "warn", "off"];
const VALID_INCLUDED_FILE_CONTEXTS: ReadonlyArray<Exclude<DiagnosticFileContext, "production">> = [
  "test",
  "story",
];

// The pre-collapse category names live on in old configs. They no longer
// match any diagnostic's `category` (everything now rolls up into the five
// buckets), so a `categories` / `surfaces.*` entry keyed on one is silently
// inert. We intentionally do NOT auto-remap them — an old `"Correctness"`
// bucket is a strict subset of today's `"Bugs"`, so remapping would silence
// far more than the user asked. Instead we warn so the stale key is visible.
const KNOWN_CATEGORY_LABEL = DIAGNOSTIC_CATEGORY_BUCKETS.join(", ");

const isDiagnosticCategoryBucket = (value: string): boolean =>
  (DIAGNOSTIC_CATEGORY_BUCKETS as ReadonlyArray<string>).includes(value);

// Drops `surfaces.*.{include,exclude}Categories` entries that aren't one of
// the five buckets (e.g. a stale pre-collapse `"Bundle Size"`), warning so
// the dead entry is visible instead of silently matching nothing.
const filterKnownCategories = (fieldName: string, categories: string[]): string[] =>
  categories.filter((category) => {
    if (isDiagnosticCategoryBucket(category)) return true;
    warnConfigIssue(
      `config field "${fieldName}" lists "${category}", which is not a known category (expected one of: ${KNOWN_CATEGORY_LABEL}); ignoring the entry.`,
    );
    return false;
  });

// Boolean fields where the user might write `"true"` / `"false"` strings
// in JSON by mistake. We coerce-and-warn rather than silently accept the
// string (which JS treats as truthy and bypasses the negation path).
const BOOLEAN_FIELD_NAMES = [
  "lint",
  "deadCode",
  "verbose",
  "warnings",
  "customRulesOnly",
  "share",
  "noScore",
  "respectInlineDisables",
  "adoptExistingLintConfig",
] as const satisfies ReadonlyArray<keyof ReactDoctorConfig>;

const STRING_FIELD_NAMES = ["rootDir"] as const satisfies ReadonlyArray<keyof ReactDoctorConfig>;

const STRING_ARRAY_FIELD_NAMES = [
  "projects",
  "textComponents",
  "rawTextWrapperComponents",
  "runtimeGlobals",
  "automaticJsxRuntimeFiles",
  "serverAuthFunctionNames",
] as const satisfies ReadonlyArray<keyof ReactDoctorConfig>;

const SURFACE_CONTROL_FIELD_NAMES = [
  "includeTags",
  "excludeTags",
  "includeCategories",
  "excludeCategories",
  "includeRules",
  "excludeRules",
] as const satisfies ReadonlyArray<keyof SurfaceControls>;

const isIncludedFileContext = (
  value: string,
): value is Exclude<DiagnosticFileContext, "production"> =>
  VALID_INCLUDED_FILE_CONTEXTS.some((fileContext) => fileContext === value);

const SEVERITY_FIELD_NAMES = ["rules", "categories"] as const satisfies ReadonlyArray<
  keyof ReactDoctorConfig
>;

const formatType = (value: unknown): string =>
  typeof value === "string" ? `"${value}"` : typeof value;

const isRuleSeverity = (value: unknown): value is RuleSeverityOverride =>
  typeof value === "string" && (VALID_RULE_SEVERITIES as ReadonlyArray<string>).includes(value);

const coerceMaybeBooleanString = (fieldName: string, value: unknown): boolean | undefined => {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "false") {
    const coerced = value === "true";
    warnConfigIssue(
      `config field "${fieldName}" is the string "${value}"; treating as boolean ${coerced}.`,
    );
    return coerced;
  }
  warnConfigIssue(
    `config field "${fieldName}" must be a boolean (got ${typeof value}); ignoring this field.`,
  );
  return undefined;
};

const validateString = (fieldName: string, value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  warnConfigIssue(
    `config field "${fieldName}" must be a string (got ${typeof value}); ignoring this field.`,
  );
  return undefined;
};

const validateStringArrayField = (fieldName: string, value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) {
    warnConfigIssue(
      `config field "${fieldName}" must be an array of strings (got ${typeof value}); ignoring this field.`,
    );
    return undefined;
  }
  return value.filter((entry): entry is string => {
    if (typeof entry === "string") return true;
    warnConfigIssue(
      `config field "${fieldName}" contains a non-string entry (${typeof entry}); ignoring the entry.`,
    );
    return false;
  });
};

const validateFixedIndexKeyLists = (value: unknown): FixedIndexKeyListConfig[] | undefined => {
  if (!Array.isArray(value)) {
    warnConfigIssue('config field "fixedIndexKeyLists" must be an array; ignoring this field.');
    return undefined;
  }
  return value.flatMap((entry: unknown, index) => {
    if (
      isRecord(entry) &&
      typeof entry.file === "string" &&
      !/[:\\]/.test(entry.file) &&
      entry.file.split("/").every((part) => part !== "" && part !== "." && part !== "..") &&
      typeof entry.componentExport === "string" &&
      entry.componentExport.trim().length > 0 &&
      Array.isArray(entry.propPath) &&
      entry.propPath.length > 0 &&
      entry.propPath.every((part): part is string => typeof part === "string" && part.length > 0)
    ) {
      return [
        { file: entry.file, componentExport: entry.componentExport, propPath: entry.propPath },
      ];
    }
    warnConfigIssue(
      `config field "fixedIndexKeyLists[${index}]" must name a project-relative file, a component export and a nonempty prop path; ignoring this entry.`,
    );
    return [];
  });
};

const validateIgnoreOverride = (
  rawOverride: unknown,
  index: number,
): ReactDoctorIgnoreOverride | undefined => {
  const fieldName = `ignore.overrides[${index}]`;
  if (!isRecord(rawOverride)) {
    warnConfigIssue(
      `config field "${fieldName}" must be an object (got ${typeof rawOverride}); ignoring this override.`,
    );
    return undefined;
  }
  const files = validateStringArrayField(`${fieldName}.files`, rawOverride.files);
  if (files === undefined) return undefined;
  const validatedOverride: ReactDoctorIgnoreOverride = { files };
  if (rawOverride.rules !== undefined) {
    const rules = validateStringArrayField(`${fieldName}.rules`, rawOverride.rules);
    if (rules !== undefined) validatedOverride.rules = rules;
  }
  return validatedOverride;
};

const validateIgnoreField = (
  rawIgnore: unknown,
): NonNullable<ReactDoctorConfig["ignore"]> | undefined => {
  if (!isRecord(rawIgnore)) {
    warnConfigIssue(
      `config field "ignore" must be an object (got ${typeof rawIgnore}); ignoring this field.`,
    );
    return undefined;
  }
  const validatedIgnore: NonNullable<ReactDoctorConfig["ignore"]> = {};
  for (const fieldName of ["rules", "files", "tags"] as const) {
    if (rawIgnore[fieldName] === undefined) continue;
    const validatedValues = validateStringArrayField(`ignore.${fieldName}`, rawIgnore[fieldName]);
    if (validatedValues !== undefined) validatedIgnore[fieldName] = validatedValues;
  }
  if (rawIgnore.overrides !== undefined) {
    if (!Array.isArray(rawIgnore.overrides)) {
      warnConfigIssue(
        `config field "ignore.overrides" must be an array (got ${typeof rawIgnore.overrides}); ignoring this field.`,
      );
    } else {
      validatedIgnore.overrides = rawIgnore.overrides.flatMap((rawOverride, index) => {
        const validatedOverride = validateIgnoreOverride(rawOverride, index);
        return validatedOverride ? [validatedOverride] : [];
      });
    }
  }
  return validatedIgnore;
};

const validateSurfaceControls = (
  surface: DiagnosticSurface,
  rawControls: unknown,
): SurfaceControls | undefined => {
  if (!isRecord(rawControls)) {
    warnConfigIssue(
      `config field "surfaces.${surface}" must be an object (got ${typeof rawControls}); ignoring this surface.`,
    );
    return undefined;
  }
  const validatedSurfaceControls: SurfaceControls = {};
  if (rawControls.includeFileContexts !== undefined) {
    const qualifiedName = `surfaces.${surface}.includeFileContexts`;
    const result = validateStringArrayField(qualifiedName, rawControls.includeFileContexts);
    if (result !== undefined) {
      validatedSurfaceControls.includeFileContexts = result.filter(
        (fileContext): fileContext is Exclude<DiagnosticFileContext, "production"> => {
          if (isIncludedFileContext(fileContext)) return true;
          warnConfigIssue(
            `config field "${qualifiedName}" lists "${fileContext}", which is not a non-production file context (expected one of: ${VALID_INCLUDED_FILE_CONTEXTS.join(", ")}); ignoring the entry.`,
          );
          return false;
        },
      );
    }
  }
  for (const fieldName of SURFACE_CONTROL_FIELD_NAMES) {
    if (rawControls[fieldName] === undefined) continue;
    const qualifiedName = `surfaces.${surface}.${fieldName}`;
    const result = validateStringArrayField(qualifiedName, rawControls[fieldName]);
    if (result === undefined) continue;
    validatedSurfaceControls[fieldName] =
      fieldName === "includeCategories" || fieldName === "excludeCategories"
        ? filterKnownCategories(qualifiedName, result)
        : result;
  }
  return validatedSurfaceControls;
};

const validateSurfacesField = (
  rawSurfaces: unknown,
): Partial<Record<DiagnosticSurface, SurfaceControls>> | undefined => {
  if (!isRecord(rawSurfaces)) {
    warnConfigIssue(
      `config field "surfaces" must be an object (got ${typeof rawSurfaces}); ignoring this field.`,
    );
    return undefined;
  }
  const validated: Partial<Record<DiagnosticSurface, SurfaceControls>> = {};
  for (const [key, value] of Object.entries(rawSurfaces)) {
    if (!isDiagnosticSurface(key)) {
      warnConfigIssue(
        `config field "surfaces.${key}" is not a known surface (expected one of: ${DIAGNOSTIC_SURFACES.join(", ")}); ignoring.`,
      );
      continue;
    }
    const controls = validateSurfaceControls(key, value);
    if (controls !== undefined) validated[key] = controls;
  }
  return validated;
};

// Validates one of the top-level severity maps (`rules` / `categories`) —
// the ESLint / oxlint-shaped severity surface. Returns the validated map,
// dropping invalid entries with a warning. When `keysAreCategories` is set
// (the `categories` field) each key must be one of the five buckets; a
// stale pre-collapse name (e.g. `"Correctness"`) is dropped with a warning
// rather than silently doing nothing.
const validateSeverityMap = (
  fieldName: string,
  rawMap: unknown,
  keysAreCategories = false,
): Record<string, RuleSeverityOverride> | undefined => {
  if (!isRecord(rawMap)) {
    warnConfigIssue(
      `config field "${fieldName}" must be an object (got ${typeof rawMap}); ignoring this field.`,
    );
    return undefined;
  }
  const validated: Record<string, RuleSeverityOverride> = {};
  for (const [key, value] of Object.entries(rawMap)) {
    if (key.length === 0) {
      warnConfigIssue(`config field "${fieldName}" has an empty key; ignoring the entry.`);
      continue;
    }
    if (keysAreCategories && !isDiagnosticCategoryBucket(key)) {
      warnConfigIssue(
        `config field "${fieldName}.${key}" is not a known category (expected one of: ${KNOWN_CATEGORY_LABEL}); ignoring the entry.`,
      );
      continue;
    }
    if (!isRuleSeverity(value)) {
      warnConfigIssue(
        `config field "${fieldName}.${key}" must be one of: ${VALID_RULE_SEVERITIES.join(", ")} (got ${formatType(value)}); ignoring the entry.`,
      );
      continue;
    }
    validated[key] = value;
  }
  return validated;
};

const ONLY_EXPORT_COMPONENTS_STRING_ARRAY_KEYS = ["allowExportNames", "customHOCs"] as const;
const ONLY_EXPORT_COMPONENTS_BOOLEAN_KEYS = ["allowConstantExport", "checkJS"] as const;

const validateOnlyExportComponentsField = (
  rawOptions: unknown,
): OnlyExportComponentsConfig | undefined => {
  if (!isRecord(rawOptions)) {
    warnConfigIssue(
      `config field "onlyExportComponents" must be an object (got ${typeof rawOptions}); ignoring this field.`,
    );
    return undefined;
  }
  const validated: OnlyExportComponentsConfig = {};
  for (const [key, value] of Object.entries(rawOptions)) {
    const fieldName = `onlyExportComponents.${key}`;
    const stringArrayKey = ONLY_EXPORT_COMPONENTS_STRING_ARRAY_KEYS.find(
      (candidateKey) => candidateKey === key,
    );
    if (stringArrayKey !== undefined) {
      const entries = validateStringArrayField(fieldName, value);
      if (entries !== undefined) validated[stringArrayKey] = entries;
      continue;
    }
    const booleanKey = ONLY_EXPORT_COMPONENTS_BOOLEAN_KEYS.find(
      (candidateKey) => candidateKey === key,
    );
    if (booleanKey !== undefined) {
      const flag = coerceMaybeBooleanString(fieldName, value);
      if (flag !== undefined) validated[booleanKey] = flag;
      continue;
    }
    warnConfigIssue(
      `config field "${fieldName}" is not a known option (expected one of: ${[...ONLY_EXPORT_COMPONENTS_STRING_ARRAY_KEYS, ...ONLY_EXPORT_COMPONENTS_BOOLEAN_KEYS].join(", ")}); ignoring.`,
    );
  }
  return validated;
};

// Applies a validator to one config field: undefined skips, an `undefined`
// return strips the field, anything else replaces it. Keeps the main
// loop free of the repeating "if (raw === undefined) continue; result =
// validator(...); if (result === undefined) delete; else assign" dance.
const applyFieldValidator = <Key extends keyof ReactDoctorConfig>(
  config: ReactDoctorConfig,
  validated: ReactDoctorConfig,
  fieldName: Key,
  validator: (value: unknown) => ReactDoctorConfig[Key] | undefined,
): void => {
  const raw = (config as Record<string, unknown>)[fieldName];
  if (raw === undefined) return;
  const result = validator(raw);
  if (result === undefined) {
    delete (validated as Record<string, unknown>)[fieldName];
  } else {
    (validated as Record<string, unknown>)[fieldName] = result;
  }
};

// Returns a config with boolean fields coerced from common JSON-typing
// mistakes (string "true"/"false") and other invalid types stripped.
// Non-validated fields pass through untouched — consumers still do their
// own runtime checks for those.
export const validateConfigTypes = (config: ReactDoctorConfig): ReactDoctorConfig => {
  const validated: ReactDoctorConfig = { ...config };
  for (const fieldName of BOOLEAN_FIELD_NAMES) {
    applyFieldValidator(config, validated, fieldName, (value) =>
      coerceMaybeBooleanString(fieldName, value),
    );
  }
  for (const fieldName of STRING_FIELD_NAMES) {
    applyFieldValidator(config, validated, fieldName, (value) => validateString(fieldName, value));
  }
  for (const fieldName of STRING_ARRAY_FIELD_NAMES) {
    applyFieldValidator(config, validated, fieldName, (value) =>
      validateStringArrayField(fieldName, value),
    );
  }
  applyFieldValidator(config, validated, "fixedIndexKeyLists", validateFixedIndexKeyLists);
  applyFieldValidator(config, validated, "ignore", validateIgnoreField);
  applyFieldValidator(config, validated, "surfaces", validateSurfacesField);
  applyFieldValidator(config, validated, "onlyExportComponents", validateOnlyExportComponentsField);
  for (const fieldName of SEVERITY_FIELD_NAMES) {
    applyFieldValidator(config, validated, fieldName, (value) =>
      validateSeverityMap(fieldName, value, fieldName === "categories"),
    );
  }
  applyFieldValidator(config, validated, "plugins", (value) =>
    validateStringArrayField("plugins", value),
  );
  for (const ruleKey of getUnknownBundledRuleKeys(validated.rules)) {
    warnConfigIssue(
      `config field "rules.${ruleKey}" is not a known bundled rule; this override has no effect. Run "react-doctor rules list" to find its rule ID.`,
    );
  }
  return validated;
};
