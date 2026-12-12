import { INK_RULE_IDS } from "./ink.js";

// Rules whose verdict for a file can depend on the content of OTHER files at
// lint time. The per-file lint cache (`@react-doctor/core`'s `file-lint-cache`)
// keys cached diagnostics on a single file's own content, so it would serve
// STALE results for these rules when a dependency file changes. They are
// therefore run in a separate "sidecar" pass whose caching is guarded by
// per-file dependency fingerprints (`cross-file-dependencies.ts`) rather than
// content alone — a rule here without a dependency collector re-lints every
// file on every scan.
//
// Two flavors live here:
//   - Source-file readers — resolve imports / walk ancestor layouts and read
//     OTHER source files (`no-barrel-import`, the `nextjs-*` rules,
//     `no-mutating-reducer-state`, and `rn-no-raw-text`, which resolves an
//     imported component to see whether it forwards its children into a
//     `<Text>` or a non-text host).
//   - Project-config readers — these classify the owning package by reading
//     the nearest `package.json`. That input is not folded into the ruleset
//     hash, so they are carved here too. `rn-prefer-expo-image` reads the
//     package-platform classification; `no-dynamic-import-path` and
//     `no-full-lodash-import` read the manifest's `bin` field
//     (`is-inside-node-cli-package.ts`); `prefer-dynamic-import` reads the
//     publishable-library shape (`is-published-library-package.ts`);
//     `no-indeterminate-attribute`, `rendering-hydration-mismatch-time`,
//     `no-locale-format-in-render`, and `no-match-media-in-state-initializer`
//     read the package-platform classification to skip React Native files;
//     every React Router rule reads the nearest manifest to gate itself by
//     the installed package version and Framework/Data/Declarative mode;
//     `rn-no-legacy-shadow-styles` and `rn-style-prefer-boxshadow` read the
//     manifest's react-native version plus `android/gradle.properties` and
//     static Expo app configs (`is-legacy-arch-react-native-file.ts`) to stay
//     silent on legacy-architecture apps where `boxShadow` is unsupported.
//     `no-array-index-as-key` resolves tsconfig/jsconfig aliases for the
//     React memo import used by its fixed ordinal renderer exception.
//
// `cross-file-rule-ids.test.ts` reproduces the transitive import-graph
// analysis and fails if a rule reaching a cross-file primitive is missing from
// this set — turning a future silent staleness bug into a failing test. It
// also forces every rule here into the bounded/unbounded classification in
// `cross-file-dependencies.ts`.
import { REACT_ROUTER_RULE_IDS } from "./react-router.js";

export const CROSS_FILE_RULE_IDS: ReadonlySet<string> = new Set([
  "no-direct-state-mutation",
  "no-pass-data-to-parent",
  "no-pass-live-state-to-parent",
  ...INK_RULE_IDS,
  "advanced-event-handler-refs",
  "async-await-in-loop",
  "client-passive-event-listeners",
  "class-component-missing-component-will-unmount-teardown",
  "effect-needs-cleanup",
  "no-effect-chain",
  "effect-observer-needs-disconnect",
  "effect-listener-cleanup-reference-mismatch",
  "anchor-target-exists",
  "exhaustive-deps",
  "hook-use-state",
  "jsx-no-useless-fragment",
  "motion-animate-presence-requires-key",
  "no-effect-chain",
  "no-barrel-import",
  "no-array-index-as-key",
  "no-prop-callback-in-effect",
  "no-effect-chain",
  "nextjs-async-dynamic-api-not-awaited",
  "nextjs-missing-metadata",
  "nextjs-no-img-element",
  "nextjs-no-use-search-params-without-suspense",
  "no-array-index-as-key",
  "no-dynamic-import-path",
  "no-full-lodash-import",
  "no-hydration-branch-on-browser-global",
  "no-img-without-dimensions",
  "no-indeterminate-attribute",
  "no-unknown-property",
  "no-loading-flag-reset-outside-finally",
  "no-locale-format-in-render",
  "no-match-media-in-state-initializer",
  "no-create-ref-in-function-component",
  "no-ref-current-in-render",
  "no-reset-all-state-on-prop-change",
  "no-side-effect-in-state-updater-function",
  "no-adjust-state-on-prop-change",
  "no-chain-state-updates",
  "no-set-state-after-await-in-effect",
  "forwarded-set-state-in-effect",
  "no-derived-state",
  "no-derived-useState",
  "no-derived-state-effect",
  "no-effect-chain",
  "no-event-handler",
  "no-initialize-state",
  "no-mutating-reducer-state",
  "no-spread-accumulator-in-reduce",
  "only-export-components",
  "no-unguarded-browser-global-at-module-scope",
  "no-unguarded-browser-global-in-render-or-hook-init",
  "window-open-without-noopener",
  "prefer-dynamic-import",
  "rendering-hydration-mismatch-time",
  "rendering-hydration-no-flicker",
  "remotion-calculate-metadata-fetch-signal",
  "remotion-deterministic-randomness",
  "remotion-no-css-animation",
  "remotion-no-css-transition",
  "remotion-no-css-url-assets",
  "remotion-no-native-media-elements",
  "remotion-no-next-image",
  "rerender-memo-with-default-value",
  "react-in-jsx-scope",
  "rules-of-hooks",
  "no-promise-then-side-effect-in-effect-without-catch",
  "server-sequential-independent-await",
  "rn-no-deprecated-modules",
  "rn-no-legacy-shadow-styles",
  "rn-no-raw-text",
  "rn-prefer-expo-image",
  "rn-style-prefer-boxshadow",
  ...REACT_ROUTER_RULE_IDS,
]);
