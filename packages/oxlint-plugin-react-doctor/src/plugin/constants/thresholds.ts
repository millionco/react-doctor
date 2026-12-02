export const GIANT_COMPONENT_LINE_THRESHOLD = 300;
export const REACT_FUNCTION_CYCLOMATIC_COMPLEXITY_THRESHOLD = 15;
export const REACT_FUNCTION_COGNITIVE_COMPLEXITY_THRESHOLD = 15;
export const RELATED_USE_STATE_THRESHOLD = 5;
export const DEEP_NESTING_THRESHOLD = 3;
export const DUPLICATE_STORAGE_READ_THRESHOLD = 2;
export const SEQUENTIAL_AWAIT_THRESHOLD = 3;
export const PROPERTY_ACCESS_REPEAT_THRESHOLD = 3;
export const BOOLEAN_PROP_THRESHOLD = 4;
export const JSX_DESCENDANT_SCAN_NODE_BUDGET = 200;
export const RENDER_PROP_PROLIFERATION_THRESHOLD = 3;
// Distinct boolean props a single component must use as the test of a
// two-sided JSX ternary before `prefer-explicit-variants` fires. Two is
// the "several variants jammed into one component" signal — a lone
// `isMobile ? <Mobile /> : <Desktop />` switch is legitimate and stays quiet.
export const BOOLEAN_PROP_VARIANT_BRANCH_THRESHOLD = 2;
export const GET_HANDLER_BINDING_RESOLUTION_DEPTH = 3;
// Same-file wrapper hops `no-impure-state-updater` follows from a call
// site to the React setter that receives the forwarded updater
// (`update(fn)` → `(updater) => setCount(updater)`).
export const UPDATER_WRAPPER_RESOLUTION_DEPTH = 3;
export const SYNCHRONOUS_THROW_RESOLUTION_DEPTH = 3;
export const FUNCTION_RESOLUTION_MAX_DEPTH = 15;
export const HOOK_FREE_DATA_EXPRESSION_MAX_DEPTH = 128;
// How many identifier→initializer hops jsx-key follows when proving a
// `{...spread}` after an explicit `key` cannot carry a `key` of its own
// (`const tokenProps = { ... }` chains). Bounded so a pathological
// alias chain can't loop.
export const SPREAD_KEY_RESOLUTION_DEPTH = 3;
// Chains rooted in a literal array `[a, b, c].map(...).filter(...)` at
// or below this length are skipped by the iteration-combination rules
// (js-combine-iterations, js-flatmap-filter) — iterating 8-element-
// or-fewer literals twice is trivial cost, the rewrite is pure
// ceremony at this scale.
export const SMALL_LITERAL_ARRAY_MAX_ELEMENTS = 8;
// A nine-column UI schema remains a fixed tiny input where fusing
// iterations adds ceremony without a material runtime benefit.
export const JS_COMBINE_ITERATIONS_SMALL_LITERAL_ARRAY_MAX_ELEMENTS = 9;
// `Math.min(...array)` passes one call argument per element and engines
// cap argument counts (the smallest common limits are in the tens of
// thousands); 1024 keeps the suggested rewrite far under any of them.
export const MATH_EXTREMUM_SPREAD_MAX_ELEMENT_COUNT = 1024;

// Materiality gate for `rendering-svg-precision`: a single stray
// over-precise coordinate in a one-off hand-written glyph saves only a
// handful of bytes once — not a download cost worth a diagnostic. Real
// machine-exported / wasteful attributes carry the over-precise tokens
// repeatedly (Inkscape's uniform-scale matrix repeats ONE factor twice;
// exported paths carry many). Require at least this many over-precise
// token occurrences before reporting.
export const MIN_OVERPRECISE_SVG_TOKEN_OCCURRENCES = 2;

// Cross-file resolution bounds for the reducer / cross-file rules.
// `CROSS_FILE_PARSE_MAX_BYTES` skips parsing generated / vendored files
// large enough to slow a lint run; `CROSS_FILE_BARREL_FOLLOW_DEPTH`
// caps how many re-export hops the barrel resolver chases before
// giving up.
export const CROSS_FILE_PARSE_MAX_BYTES = 2_000_000;
// Most parsed Programs a worker keeps alive at once (see parse-source-file.ts).
export const CROSS_FILE_PARSE_CACHE_MAX_ENTRIES = 256;
export const REGEXP_TOKEN_PROJECT_MAX_FILES = 128;
export const REGEXP_TOKEN_PROP_MAX_HOPS = 2;
export const STATIC_VIRTUAL_MODULE_MAX_IDS = 128;
export const STATIC_VIRTUAL_MODULE_MAX_SOURCE_CHARS = 32768;
export const STATIC_VIRTUAL_MODULE_MAX_PACKAGE_ANCESTORS = 16;
export const STATIC_VIRTUAL_MANIFEST_MAX_ID_CHARS = 64;
export const STATIC_VIRTUAL_MANIFEST_MAX_DATA_DEPTH = 12;
export const STATIC_VIRTUAL_MANIFEST_MAX_MODULES = 8;
export const STATIC_VIRTUAL_MANIFEST_MAX_EDGES = 16;
export const STATIC_VIRTUAL_MANIFEST_MAX_AST_NODES = 8_000;
export const STATIC_VIRTUAL_GENERATED_MODULE_MAX_BYTES = 8 * 1024 * 1024;
export const STATIC_VIRTUAL_GENERATED_MODULE_TOTAL_MAX_BYTES = 64 * 1024 * 1024;
export const CROSS_FILE_BARREL_FOLLOW_DEPTH = 4;
export const DAYJS_STATE_UPDATER_DEPENDENCY_FOLLOW_DEPTH = CROSS_FILE_BARREL_FOLLOW_DEPTH * 2;
export const KATEX_CROSS_FILE_PROOF_MAX_DEPTH = 2;
export const CUSTOM_HOOK_DEPENDENCY_FORWARD_DEPTH = 4;
export const CREATE_REF_PROP_FLOW_MAX_DEPTH = 12;

// Bounds for upward directory walks used by cross-file resolvers:
// `CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS` caps how many parent
// directories we climb looking for a `tsconfig.json` (alias resolution)
// or an ancestor `layout.tsx` (App Router Suspense boundary), so a file
// deep outside any project can't trigger an unbounded climb to the
// filesystem root. `TSCONFIG_EXTENDS_MAX_DEPTH` caps `extends` chains.
export const CROSS_FILE_DIRECTORY_WALK_MAX_LEVELS = 30;
export const TSCONFIG_EXTENDS_MAX_DEPTH = 8;

// Upper bound on the number of distinct control-flow path states the
// reducer mutation analyzer tracks before bailing out. A reducer with N
// sequential non-returning `if`s forks 2^N path states; without this
// cap a deeply-branched reducer would blow up time + memory. Bailing is
// safe — it can only cause missed diagnostics, never false positives.
export const REDUCER_PATH_STATE_LIMIT = 1000;
export const MAX_MEMO_COMPARATOR_SYMBOLIC_ATOM_COUNT = 8;
export const LARGE_TEXT_OPTIMIZATION_THRESHOLD_CHARS = 1000;
export const STATIC_STRING_VALUE_LIMIT = 32;
export const FROZEN_COLLECTION_PROPERTY_KEY_MAX_EXPRESSIONS = 64;
export const FROZEN_COLLECTION_PROPERTY_KEY_MAX_CHARS = 256;
export const INERT_REF_ONE_SHOT_TIMER_MAX_DELAY_MS = 300;

export const RETAINED_CLEANUP_SMALL_HANDLER_COUNT = 500;
export const RETAINED_CLEANUP_LARGE_HANDLER_COUNT = 2500;
export const RETAINED_CLEANUP_MAXIMUM_VISIT_SCALING_MULTIPLIER = 15;
export const NON_REACT_UTILITY_WORK_SMALL_CALL_COUNT = 32;
export const NON_REACT_UTILITY_WORK_LARGE_CALL_COUNT = 128;

export const NUMERIC_DATA_SMALL_READ_COUNT = 100;
export const NUMERIC_DATA_LARGE_READ_COUNT = 500;
export const NUMERIC_DATA_MAXIMUM_VISIT_SCALING_MULTIPLIER = 8;

export const LOCAL_REACT_STATE_SMALL_CALL_COUNT = 16;
export const LOCAL_REACT_STATE_LARGE_CALL_COUNT = 64;
export const LOCAL_REACT_STATE_MAXIMUM_LOOKUP_SCALING_MULTIPLIER = 6;

export const STRING_RECORD_CALLBACK_MAX_PARAMETER_COUNT = 2;
export const FRESH_RECORD_PRODUCER_MAX_STATEMENT_COUNT = 2;
export const STRING_SPLIT_MAX_ARGUMENT_COUNT = 2;

export const ERROR_PROSE_WORK_SMALL_RECORD_COUNT = 32;

export const ERROR_PROSE_WORK_LARGE_RECORD_COUNT = 128;

export const ERROR_PROSE_LITERAL_LOOKUP_OVERHEAD_READ_COUNT = 12;

export const REF_RELAY_WORKSPACE_MAX_DIRECTORIES = 10_000;

export const TANSTACK_FORM_WORK_SMALL_COMPONENT_COUNT = 32;

export const TANSTACK_FORM_WORK_LARGE_COMPONENT_COUNT = 128;

export const NITRO_GETTER_PROPERTY_PROOF_READ_MULTIPLIER = 2;

export const NITRO_GETTER_PROPERTY_PROOF_FIXED_READ_COUNT = 1;

export const MUTATION_PAIRING_RESULT_COUNTS = [800, 4_000];
export const MUTATION_PAIRING_ROOT_CHECK_COUNT = 1;

export const IMPORTED_CLASS_PROJECT_MAX_ENTRY_COUNT = 65_536;
export const IMPORTED_CLASS_PROJECT_MAX_FILE_COUNT = 2_048;
export const IMPORTED_CLASS_PROJECT_MAX_DEPTH = 32;
export const IMPORTED_CLASS_PROJECT_MAX_TOTAL_BYTES = 64 * 1024 * 1024;
