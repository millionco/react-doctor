# react-doctor

## 0.9.24

### Patch Changes

- [#2272](https://github.com/millionco/react-doctor/pull/2272) [`556dbb3`](https://github.com/millionco/react-doctor/commit/556dbb3e02e94a4a76bfa886855bca7aaeff3e4f) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a match already proven by a supported ancestor finder when the immediately following declaration extracts it only in the result's truthy ternary branch. Support a read-only string snapshot in a closed two-statement predicate when both matches use equivalent regex literals. Preserve warnings for uncertain providers, mismatched patterns and paths, and intervening mutations.

- [#2362](https://github.com/millionco/react-doctor/pull/2362) [`17d8ee9`](https://github.com/millionco/react-doctor/commit/17d8ee9724641fd0987aa44f980a51eee2eae065) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve array iteration chains whose later callback needs the completed intermediate array.

- [#2262](https://github.com/millionco/react-doctor/pull/2262) [`6c88a6b`](https://github.com/millionco/react-doctor/commit/6c88a6b4b377f8df76a2bcc886b980c3d5507235) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify button-has-type advice for curated scans and upstream plugin mode without changing which buttons are reported.

- [#2105](https://github.com/millionco/react-doctor/pull/2105) [`5ab931d`](https://github.com/millionco/react-doctor/commit/5ab931d586c32a952ad688d511b1833715ebf3b8) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a closed canonical Shopify SDK validation result gate before webhook body dispatch. Unsupported providers, mutable request or result carriers, and unguarded failure paths retain the existing warning.

  Bound repeated readonly-reference and request-header proofs while rechecking provider file contents on every scan.

- [#2301](https://github.com/millionco/react-doctor/pull/2301) [`e1d5855`](https://github.com/millionco/react-doctor/commit/e1d58557898662f222c922f9ce6e2044eccee527) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe shared React Compiler findings as analysis diagnostics and ask users to review the original reason before changing code, without claiming a measured rendering regression.

- [#2413](https://github.com/millionco/react-doctor/pull/2413) [`0cd8b7d`](https://github.com/millionco/react-doctor/commit/0cd8b7ddec7830409c8b66c61b7fd638c9c80901) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify why a `Math.random()` call is reported and distinguish the guidance for security tokens from safe temporary file or directory creation.

- [#2015](https://github.com/millionco/react-doctor/pull/2015) [`ae278ae`](https://github.com/millionco/react-doctor/commit/ae278aea4c9ecc9dcf0a0113114fcf50f006448b) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid warning about a returned ref cleanup when an intrinsic element's null-detach branch already performs the same direct action.

- [#2053](https://github.com/millionco/react-doctor/pull/2053) [`9b37066`](https://github.com/millionco/react-doctor/commit/9b37066b0234fde4c505bc3fe6917656b350206c) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe the configured JSX component naming convention without claiming that React treats uppercase component names as HTML tags.

- [#2408](https://github.com/millionco/react-doctor/pull/2408) [`fa8880c`](https://github.com/millionco/react-doctor/commit/fa8880cee4ba8a2d9c0f94833cb9e6ed6fcf4a2d) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify the `no-reset-all-state-on-prop-change` advice: use a key only when the entire subtree should remount. Keep the owner of state, requests, or subscriptions that must survive mounted and reset only the affected UI state.

- [#2367](https://github.com/millionco/react-doctor/pull/2367) [`819428d`](https://github.com/millionco/react-doctor/commit/819428de0477bda6e8c415b1dc80b5d087ee4f6e) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid reporting an all-state reset when each closed Boolean state slot has one private setter call that preserves its initial value behind the matching state guard.

- [#1984](https://github.com/millionco/react-doctor/pull/1984) [`48def48`](https://github.com/millionco/react-doctor/commit/48def48cc6460dcff9e6f3d055edef4fcea5ab95) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid classifying non-first function component parameters as props when checking mutating array methods. Preserve shared array input checks for every positional parameter of recognized custom hooks.

- [#2056](https://github.com/millionco/react-doctor/pull/2056) [`2719e10`](https://github.com/millionco/react-doctor/commit/2719e1070aeb5e7ab2ad7a9f8a8b4522d110f823) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe legacy class lifecycle concurrency risks without asserting that React 19 removed the APIs, and recommend choosing replacements by the work they perform.

- [#2014](https://github.com/millionco/react-doctor/pull/2014) [`bbe98c1`](https://github.com/millionco/react-doctor/commit/bbe98c1baadd17b9912ffce7ee537cb3d20392bb) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve image parent box evidence through a JSX conditional result branch.

- [#2055](https://github.com/millionco/react-doctor/pull/2055) [`bb265e0`](https://github.com/millionco/react-doctor/commit/bb265e0e047ed9e5d2608876b52172f8737cf9a9) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe Touchable value imports as Pressable migration candidates and require preserving interaction and accessibility behavior before replacement.

- [#2337](https://github.com/millionco/react-doctor/pull/2337) [`931427e`](https://github.com/millionco/react-doctor/commit/931427e4b4a2af653115eb71557abbfbc3b36c06) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid reporting fresh context values inside callbacks that a local helper replaces before invoking, including replacements in catch or finally after a synchronous throw from an awaited operand. Allow unused trailing helper parameters with pure literal or literal-function defaults in the closed replacement proof. Preserve warnings when replacement occurs only after asynchronous suspension.

- [#1945](https://github.com/millionco/react-doctor/pull/1945) [`b3c1f86`](https://github.com/millionco/react-doctor/commit/b3c1f8649057c4918d295289f7a2223e00344fed) Thanks [@aidenybai](https://github.com/aidenybai)! - Report missing callback dependencies when a parameter or destructured prop has a default function that callers can replace.

- [#2369](https://github.com/millionco/react-doctor/pull/2369) [`307d82f`](https://github.com/millionco/react-doctor/commit/307d82f2988dca9b8509c53e8f954887cb353884) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep Next.js image advice out of Docusaurus Link children when the package and import identify a Docusaurus page. Keep the warning when Next.js or a possible import remap is present.

- [#2266](https://github.com/millionco/react-doctor/pull/2266) [`b006aa3`](https://github.com/millionco/react-doctor/commit/b006aa3a61eb619ad8953ebea63d152e70d593fa) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a preceding boolean-state early return that guards a one-shot state transition in useFrame.

- [#1944](https://github.com/millionco/react-doctor/pull/1944) [`1241b39`](https://github.com/millionco/react-doctor/commit/1241b392c81461ff7e06a43c80804aa2d91b499d) Thanks [@aidenybai](https://github.com/aidenybai)! - Prevent external-store analysis from crashing on useState calls without an initializer.

- [#2451](https://github.com/millionco/react-doctor/pull/2451) [`05dfafe`](https://github.com/millionco/react-doctor/commit/05dfafe5c1872c7f65bdf06c307eaeafb3e58549) Thanks [@aidenybai](https://github.com/aidenybai)! - Show the actual failure reason when maintainability or another analysis cannot complete in the terminal report. Preserve each project's reason in workspace summaries instead of only displaying a generic incomplete-results notice.

- [#2270](https://github.com/millionco/react-doctor/pull/2270) [`9413f2d`](https://github.com/millionco/react-doctor/commit/9413f2dccfb2c26cd6f47e17aca670aef7c9c632) Thanks [@aidenybai](https://github.com/aidenybai)! - Allow function components to forward event-handler props through any props parameter name.
  Avoid repeated analysis when a component forwards many event-handler props.

  Keep handler naming warnings when destructuring or loop targets replace those event-handler properties.

  Keep warnings when a component declaration's own name is called, passed elsewhere, or reassigned.

  Cache binding-symbol lookups within each file to avoid repeated module scans when checking many components.

- [#2271](https://github.com/millionco/react-doctor/pull/2271) [`fd71f6f`](https://github.com/millionco/react-doctor/commit/fd71f6f5677273b553d6d26ebd2a8aad912ba0f2) Thanks [@aidenybai](https://github.com/aidenybai)! - Explain nested callback Hook violations with top-level placement guidance instead of claiming the callback changes Hook order. Use a neutral Rules of Hooks title while preserving existing detection and conditional-order advice.

- [#2359](https://github.com/millionco/react-doctor/pull/2359) [`e1c9dab`](https://github.com/millionco/react-doctor/commit/e1c9dab651ca8af59c37848787fa58059e813a4b) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid warning when a fresh ReactDOM root synchronously renders a precomputed node or primitive literal during private setup. Keep warnings for inline JSX, uncertain callers, reused or escaped roots, provider mutations, and unrelated callback work.

- [#2710](https://github.com/millionco/react-doctor/pull/2710) [`1039662`](https://github.com/millionco/react-doctor/commit/1039662d3b3c9f8ffc0c424b4086720c9cd37985) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid reporting writes to a private state updater copy when its guard and own data property can be proven.

- [#2363](https://github.com/millionco/react-doctor/pull/2363) [`37371f2`](https://github.com/millionco/react-doctor/commit/37371f2c85d1f85675e5dd2e519f9901cb425bb2) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid index-key warnings when an immutable captured key is proved non-null inside a branch. Keep warnings for reachable index fallbacks, nullable guards, mutable or shadowed values, and keys that remain index-derived.

- [#2727](https://github.com/millionco/react-doctor/pull/2727) [`0fa1831`](https://github.com/millionco/react-doctor/commit/0fa18317597c03ed4dfdbb4baf7025a967c170a9) Thanks [@aidenybai](https://github.com/aidenybai)! - Honor workspace ignore files when scanning individual packages and apply directory patterns to explicitly selected source files.

- [#2402](https://github.com/millionco/react-doctor/pull/2402) [`ddf8c7b`](https://github.com/millionco/react-doctor/commit/ddf8c7b4e056775fc41f510b685b4fe4d17ee341) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid server-render browser-global warnings for private handlers used only as native button click callbacks.

- [#2084](https://github.com/millionco/react-doctor/pull/2084) [`7a7226f`](https://github.com/millionco/react-doctor/commit/7a7226f215411ef0df86735be3d84acb08ac836f) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve native Image for readonly imported maps of static bundled assets in Expo projects.

  Keep erased bindings from hiding runtime provider writes and reuse immutable export and map proofs for repeated image references.

- [#2387](https://github.com/millionco/react-doctor/pull/2387) [`a2289de`](https://github.com/millionco/react-doctor/commit/a2289de773f6d0acc0b569448ca4498aa85c515f) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep supported inline Next.js Server Action declarations out of module-scope helper advice.

- [#2393](https://github.com/millionco/react-doctor/pull/2393) [`eba6b5f`](https://github.com/millionco/react-doctor/commit/eba6b5f774701d9dcb51ac42fbbc0f16087f79a3) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix a false positive in `only-export-components` for named default components with TypeScript overload signatures.

- [#2704](https://github.com/millionco/react-doctor/pull/2704) [`c494482`](https://github.com/millionco/react-doctor/commit/c4944822820738fb021420e482d1c46a2e0537da) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize matched unary listener cleanup when both methods use the same private Set and the effect captures a memoized callback.

- [#2682](https://github.com/millionco/react-doctor/pull/2682) [`5e99644`](https://github.com/millionco/react-doctor/commit/5e99644b2815cab50f9e40311a38d779c1bf86bb) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip minified, hashed Vite entry bundles whose module preload prelude masks the dense generated code from the source-file filter.

- [#2717](https://github.com/millionco/react-doctor/pull/2717) [`464089c`](https://github.com/millionco/react-doctor/commit/464089c946da259c1361b6fa2bcc8687c16eb9ac) Thanks [@aidenybai](https://github.com/aidenybai)! - Resolve the actual bindings in `no-mutable-in-deps` so local values that share a browser global or React ref name do not trigger the rule.

  Respect lexical shadowing in `no-effect-event-in-deps` so a regular callback can share an Effect Event's name without inheriting its diagnostic.

- [#2047](https://github.com/millionco/react-doctor/pull/2047) [`4d6dc59`](https://github.com/millionco/react-doctor/commit/4d6dc59e79236307406be73924af0846782e1e65) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize literal children props as label text on self-closing native buttons.

- [#2381](https://github.com/millionco/react-doctor/pull/2381) [`faf4db6`](https://github.com/millionco/react-doctor/commit/faf4db65e4bdcb18326501dc1597d9d4c91d8ed2) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize native Node timer imports and their matching cleanup in React effects.

- [#2450](https://github.com/millionco/react-doctor/pull/2450) [`0914288`](https://github.com/millionco/react-doctor/commit/0914288ea5fdc27f82fd38845e3c3aa53c174322) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an `onlyExportComponents` config option that forwards `customHOCs`, `allowExportNames`, `allowConstantExport`, and `checkJS` to the `only-export-components` rule, so exports wrapped in project HOCs (for example `export const Screen = withErrorBoundary(ScreenContent)`) stop being reported.

- [#2048](https://github.com/millionco/react-doctor/pull/2048) [`38a3c97`](https://github.com/millionco/react-doctor/commit/38a3c976aa4705dfef4c537d4f25aa1d42c70ac8) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating opaque imported function results as parent callback props solely because their arguments depend on props.

- [#2542](https://github.com/millionco/react-doctor/pull/2542) [`865bc78`](https://github.com/millionco/react-doctor/commit/865bc78b2a9efd6092ecc854bbb1c6fb9fa6b79b) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize ref-owned object URLs revoked behind a direct native availability check when React registers disposal before setup allocates the URL. Preserve warnings when revocation can be skipped or the setup lifetime is uncertain.

- [#2168](https://github.com/millionco/react-doctor/pull/2168) [`97e8627`](https://github.com/millionco/react-doctor/commit/97e8627d66d124ef809425f32ba0d8b61573b32d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize listeners released by guarded destruction of an owned Splide instance in a React class lifecycle. Keep reporting when cleanup is missing or ownership and lifecycle calls cannot be established.

- [#2703](https://github.com/millionco/react-doctor/pull/2703) [`630e4b8`](https://github.com/millionco/react-doctor/commit/630e4b8f5efd2bb29de229b5475a25a5b8828065) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize paired document listeners replaced and released through a private ref while a private React component is mounted.

- [#2334](https://github.com/millionco/react-doctor/pull/2334) [`731b1fc`](https://github.com/millionco/react-doctor/commit/731b1fc56fdd620d8a7ba4572feefa8f3200c3f7) Thanks [@aidenybai](https://github.com/aidenybai)! - Resolve parameter defaults and computed destructuring keys outside function body declarations. This prevents false ref-mutation warnings and unsafe Math recommendations when a body binding shadows the provider used by a default expression.

  Track incoming parameter values copied into same-name body vars when checking helper mutations and escapes. This preserves passive-listener and synchronous-XHR recommendations only when the native method remains unmodified.

- [#2003](https://github.com/millionco/react-doctor/pull/2003) [`0640e2b`](https://github.com/millionco/react-doctor/commit/0640e2b0222f71a3c7c1d383ca10a91465fa219f) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize custom Hook arrow fields on plain class instances while preserving Hook control-flow checks.

- [#2565](https://github.com/millionco/react-doctor/pull/2565) [`6a33f25`](https://github.com/millionco/react-doctor/commit/6a33f25d15317e1afbf74fb9d08bd5ea82dd233f) Thanks [@aidenybai](https://github.com/aidenybai)! - Reuse pooled sidecar lint results when dependency contents are unchanged.

- [#2688](https://github.com/millionco/react-doctor/pull/2688) [`40e2f32`](https://github.com/millionco/react-doctor/commit/40e2f3246a8c3f3ca41b7409f175746781759aae) Thanks [@aidenybai](https://github.com/aidenybai)! - Prefer exact TypeScript path aliases over equally specific wildcards when resolving cross-file rule inputs.

- [#2027](https://github.com/millionco/react-doctor/pull/2027) [`d2368eb`](https://github.com/millionco/react-doctor/commit/d2368eb113f6298150f7a93727ea7b2a9248bcc8) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid numeric conditional-render warnings for readonly results of closed local formatters that return only strings or undefined.

- [#2030](https://github.com/millionco/react-doctor/pull/2030) [`0633b35`](https://github.com/millionco/react-doctor/commit/0633b354cffd6553fdd8833e89a7e9ce78584b37) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop reporting supported React Native Dimensions.addEventListener subscriptions as a removed API while preserving existing Dimensions.get checks.

- [#2065](https://github.com/millionco/react-doctor/pull/2065) [`1cdd786`](https://github.com/millionco/react-doctor/commit/1cdd786705e114139aa6e8f76ef1be5b1ec8f245) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating non-rendering native button and canonical Button click callbacks as nested components. Preserve warnings for actual component uses and unsupported callback shapes.

- [#2706](https://github.com/millionco/react-doctor/pull/2706) [`5e88a10`](https://github.com/millionco/react-doctor/commit/5e88a1077364892f14e61ab3b2633949ba95135d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize private one-way initialization flags in prop-dependent effects and keep reporting other state resets.

- [#2144](https://github.com/millionco/react-doctor/pull/2144) [`4f2bfec`](https://github.com/millionco/react-doctor/commit/4f2bfec1b74aad6ec07f8e642ecf47de43c80fd3) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe copied prop state as a potential stale-value risk instead of an observed user-visible failure. Preserve the rule's matching behavior.

- [#2265](https://github.com/millionco/react-doctor/pull/2265) [`1d4f24d`](https://github.com/millionco/react-doctor/commit/1d4f24d560c91b15c7ae041d6ed479a058b786ca) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid warning about queried DOM style mutations when only other style properties have dynamic values.

- [#2264](https://github.com/millionco/react-doctor/pull/2264) [`f28d56b`](https://github.com/millionco/react-doctor/commit/f28d56b5a9f3b77148d86050159ca105ad85281a) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify that React can overwrite imperative DOM edits when state/props change the same style property or className on that node.

- [#2373](https://github.com/millionco/react-doctor/pull/2373) [`2deb7ff`](https://github.com/millionco/react-doctor/commit/2deb7ff8cf1bb9c1bb726e92f6859a948c7c892d) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid unsafe new-tab warnings for native anchors whose explicit href is definitely undefined.

- [#2396](https://github.com/millionco/react-doctor/pull/2396) [`4a54181`](https://github.com/millionco/react-doctor/commit/4a54181e8a131ace52063c9a5b44e54bea586a85) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid a fetch status warning when a JSON parse has an inert fallback and the same response's status is checked before the payload is used.

- [#2358](https://github.com/millionco/react-doctor/pull/2358) [`2bc3dbf`](https://github.com/millionco/react-doctor/commit/2bc3dbf286b80bc4a163d29ce311da4ed861c50e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize guarded lifecycle state updates from closed class methods returning primitive constants or readonly prop projections.

- [#2268](https://github.com/millionco/react-doctor/pull/2268) [`1dbabbf`](https://github.com/millionco/react-doctor/commit/1dbabbf642cfdb1fa7fbab0e26145d4a687c6215) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid a synchronous effect-state warning for local async helpers whose state updates follow a proven inert async producer.

- [#2385](https://github.com/millionco/react-doctor/pull/2385) [`4245d4d`](https://github.com/millionco/react-doctor/commit/4245d4d55ba26f3d9c79f8741d2ecc70917be6e4) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid a missing keyboard handler warning on a dialog backdrop when a native button inside the dialog performs the same dismissal.

- [#2172](https://github.com/millionco/react-doctor/pull/2172) [`e05c6f4`](https://github.com/millionco/react-doctor/commit/e05c6f4080a523e1d20bac493b5a524f2d30c12b) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid display-name warnings for callbacks nested in default-exported objects and arrays. Continue reporting anonymous components in recognized component positions.

- [#2729](https://github.com/millionco/react-doctor/pull/2729) [`5dcf746`](https://github.com/millionco/react-doctor/commit/5dcf74654db14a95a9472744d665a680fc2072fa) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize writes to fresh records built by inline array reducers inside React state updaters.

- [#2442](https://github.com/millionco/react-doctor/pull/2442) [`661cb18`](https://github.com/millionco/react-doctor/commit/661cb187fbfe4e992acc89f76933e4f51244639f) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept composition early returns using logical OR without accepting partial AND guards. Skip Git-ignored source security findings while preserving scans of ignored browser build artifacts.

- [#2360](https://github.com/millionco/react-doctor/pull/2360) [`5677e66`](https://github.com/millionco/react-doctor/commit/5677e66fcdbff91abc1c951a679daa28237af73e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize closed local fetch helpers with owned cancellation guards, including private shared request caches, without warning on their managed effect subscribers.

- [#2394](https://github.com/millionco/react-doctor/pull/2394) [`90dfa5e`](https://github.com/millionco/react-doctor/commit/90dfa5ee09e049862e1529b0acaea164f3264d32) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid recommending lookup indexes for array searches that cannot repeat within a loop.

- [#1975](https://github.com/millionco/react-doctor/pull/1975) [`308b61e`](https://github.com/millionco/react-doctor/commit/308b61e93058f9b7684eee6a9d08d4234f6e76ca) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid hydration branch warnings when a proven server snapshot keeps the initial server and client output the same. Keep warnings when the hook binding is reassigned or its defining module may use direct `eval` to change it.

- [#2255](https://github.com/millionco/react-doctor/pull/2255) [`b55ed61`](https://github.com/millionco/react-doctor/commit/b55ed617c39544fe42220cb6c48ab1483a0cbf35) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve exact Unicode ID values and use HTML ASCII whitespace when checking duplicate referenced IDs.

- [#2173](https://github.com/millionco/react-doctor/pull/2173) [`fc7bdef`](https://github.com/millionco/react-doctor/commit/fc7bdef6630f2d66d20bba4aabab072645259a1c) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid Rules of Hooks warnings for the non-React `usePlyrLayoutClasses` utility imported directly from `vidstack`. Keep checking genuine hooks, unknown exports, and reassigned bindings.

- [#2098](https://github.com/millionco/react-doctor/pull/2098) [`27cc96b`](https://github.com/millionco/react-doctor/commit/27cc96b72f21e77788c7a30e774e66e839ed988d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize readonly owner snapshots that guard request-scoped error clearing after the final suspension.

- [#2689](https://github.com/millionco/react-doctor/pull/2689) [`75d2eb4`](https://github.com/millionco/react-doctor/commit/75d2eb4a77c31ec2cf512af31604d09eaa06d0af) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize direct arithmetic state accumulation in effects.

- [#2692](https://github.com/millionco/react-doctor/pull/2692) [`c975342`](https://github.com/millionco/react-doctor/commit/c97534221661f063a5c874ebfa41655ee354f4e6) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize safe explicit promise inputs to `Promise.allSettled` when checking loading flag resets.

- [#2686](https://github.com/millionco/react-doctor/pull/2686) [`ed93f67`](https://github.com/millionco/react-doctor/commit/ed93f67c93eca2bd96d37e7a38cd0cd44cd7810e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize state setters wired through a private local component to an editable input.

- [#2395](https://github.com/millionco/react-doctor/pull/2395) [`e1f5724`](https://github.com/millionco/react-doctor/commit/e1f5724a19fa238556f6f431707200fabb31d2c7) Thanks [@aidenybai](https://github.com/aidenybai)! - In curated mode, avoid `display-name` warnings when every call to a private `forwardRef` factory immediately names its own result.

- [#2691](https://github.com/millionco/react-doctor/pull/2691) [`ad75e59`](https://github.com/millionco/react-doctor/commit/ad75e599ba6569bd386f7bfc710fed1d7e576265) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize directly returned cleanup callbacks from locally defined event listener registrations.

- [#1973](https://github.com/millionco/react-doctor/pull/1973) [`1471ac5`](https://github.com/millionco/react-doctor/commit/1471ac5b822aac54b0b9bc251611c66be049282d) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve state used by local helpers invoked during component rendering.

- [#2063](https://github.com/millionco/react-doctor/pull/2063) [`4628244`](https://github.com/millionco/react-doctor/commit/462824494c27602862e699a8b6601453f3ba2e8a) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect direct calls to readonly inline callback parameters that are also rendered as JSX components.

- [#2709](https://github.com/millionco/react-doctor/pull/2709) [`37bdab6`](https://github.com/millionco/react-doctor/commit/37bdab6d76b8cc5a4ad79f13c973289b949972bc) Thanks [@aidenybai](https://github.com/aidenybai)! - Invalidate cached lint results when a linked package moves or a file symlink is retargeted, even when the target files have identical contents.

- [#2123](https://github.com/millionco/react-doctor/pull/2123) [`217e89a`](https://github.com/millionco/react-doctor/commit/217e89a7aab01dcaaa4b4a1b494bfaa807415c5f) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve runtime value references and writes when erased TypeScript declarations share their names, so provider exposure cannot bypass diagnostic proofs.

- [#2718](https://github.com/millionco/react-doctor/pull/2718) [`990b1ba`](https://github.com/millionco/react-doctor/commit/990b1ba18659c8dd638f8c0bcfd26538c56fc707) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid fresh dependency warnings when a local initializer is replaced unconditionally by a stable value or a local constructor returns the same shared object.

- [#2388](https://github.com/millionco/react-doctor/pull/2388) [`48469cd`](https://github.com/millionco/react-doctor/commit/48469cdd2808b1fd14f8ef9953a83d6e6f80ea9e) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid attributing listener resubscriptions to a stable callback returned by a resolved local Hook.

- [#2322](https://github.com/millionco/react-doctor/pull/2322) [`dc3b1ab`](https://github.com/millionco/react-doctor/commit/dc3b1ab53a84c8862a3b3afda88282f0e458a64f) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep block function bindings local in explicit ES modules so they no longer hide outer functions or native timers from rules.

- [#2276](https://github.com/millionco/react-doctor/pull/2276) [`8c25a92`](https://github.com/millionco/react-doctor/commit/8c25a920c18a9faa39d817ab82d9bedd0ee2fa16) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid requesting a keyboard equivalent for an exact empty-string click prop. The invalid React event prop still needs to be removed or replaced with a callable handler.

- [#1946](https://github.com/millionco/react-doctor/pull/1946) [`e03c66c`](https://github.com/millionco/react-doctor/commit/e03c66c43b229f1d6841a0a0403a8540e35f71e8) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize unshadowed `global.document` DOM receivers so focus effects can clear their request flags without a false state-adjustment warning. Preserve warnings for shadowed globals and unrelated prop resets.

- [#2357](https://github.com/millionco/react-doctor/pull/2357) [`dbc4cac`](https://github.com/millionco/react-doctor/commit/dbc4cacbeaa84aa9eb3787681d84dc03e2b6a51c) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve sequential VS Code QuickPick calls that share the current input UI.

- [#2361](https://github.com/millionco/react-doctor/pull/2361) [`d558ba8`](https://github.com/millionco/react-doctor/commit/d558ba8a6535d2389cacbfcbc475f69e568a1ecc) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid recommending Map indexes for small local lookup tables whose literal contents and readonly uses are proven.

- [#2036](https://github.com/millionco/react-doctor/pull/2036) [`c8141a6`](https://github.com/millionco/react-doctor/commit/c8141a6492774077333a615b6de551bd33f2215e) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep uninitialized typed state declarations quiet when constructor state initialization is required. Explicit state field initializers and the alternate constructor mode retain their existing diagnostics.

- [#1968](https://github.com/millionco/react-doctor/pull/1968) [`da2550e`](https://github.com/millionco/react-doctor/commit/da2550e1f4b2ce0d5d8ae808e2aa986016573169) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip handler-only state warnings for declarations after an unconditional component return or throw.

- [#2449](https://github.com/millionco/react-doctor/pull/2449) [`23bad1e`](https://github.com/millionco/react-doctor/commit/23bad1e9a9650a49378ede3affb4b1e15de951a0) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve guarded state self-sync through direct readonly helpers with closed primitive reset values. Keep warnings for unrelated state writes and unsupported helper shapes.

- Updated dependencies [[`da13d04`](https://github.com/millionco/react-doctor/commit/da13d04d0b2fae94d39d824f034cc33b471d501b), [`556dbb3`](https://github.com/millionco/react-doctor/commit/556dbb3e02e94a4a76bfa886855bca7aaeff3e4f), [`257f349`](https://github.com/millionco/react-doctor/commit/257f34977150a23f4f78bb3a9a022e4e6b8d7829), [`b6ba66e`](https://github.com/millionco/react-doctor/commit/b6ba66ef427bf81995555e380eeba679f8b5d305), [`17d8ee9`](https://github.com/millionco/react-doctor/commit/17d8ee9724641fd0987aa44f980a51eee2eae065), [`8e41245`](https://github.com/millionco/react-doctor/commit/8e412453cee7ef47df3b03ce1ec3a119730d1a7f), [`6c88a6b`](https://github.com/millionco/react-doctor/commit/6c88a6b4b377f8df76a2bcc886b980c3d5507235), [`5ab931d`](https://github.com/millionco/react-doctor/commit/5ab931d586c32a952ad688d511b1833715ebf3b8), [`cf96c0e`](https://github.com/millionco/react-doctor/commit/cf96c0e2b7fa0cbc35d1956084ec7dede38a5ce4), [`0cd8b7d`](https://github.com/millionco/react-doctor/commit/0cd8b7ddec7830409c8b66c61b7fd638c9c80901), [`490ca1c`](https://github.com/millionco/react-doctor/commit/490ca1c7d6c49006591b3351d5780495cc26d809), [`d8fc780`](https://github.com/millionco/react-doctor/commit/d8fc7809b1eeefd8c9b1d5470331b9445f581d42), [`b722efc`](https://github.com/millionco/react-doctor/commit/b722efc36a73bc9b9422b2808e222e26c5121253), [`7309d70`](https://github.com/millionco/react-doctor/commit/7309d70bf2b9536f987673dd5f435ac1127d97e2), [`ae278ae`](https://github.com/millionco/react-doctor/commit/ae278aea4c9ecc9dcf0a0113114fcf50f006448b), [`9b37066`](https://github.com/millionco/react-doctor/commit/9b37066b0234fde4c505bc3fe6917656b350206c), [`fa8880c`](https://github.com/millionco/react-doctor/commit/fa8880cee4ba8a2d9c0f94833cb9e6ed6fcf4a2d), [`819428d`](https://github.com/millionco/react-doctor/commit/819428de0477bda6e8c415b1dc80b5d087ee4f6e), [`b57e331`](https://github.com/millionco/react-doctor/commit/b57e331015c3b6c5bfc0702c1433b9e9959e068e), [`48def48`](https://github.com/millionco/react-doctor/commit/48def48cc6460dcff9e6f3d055edef4fcea5ab95), [`2719e10`](https://github.com/millionco/react-doctor/commit/2719e1070aeb5e7ab2ad7a9f8a8b4522d110f823), [`bbe98c1`](https://github.com/millionco/react-doctor/commit/bbe98c1baadd17b9912ffce7ee537cb3d20392bb), [`bb265e0`](https://github.com/millionco/react-doctor/commit/bb265e0e047ed9e5d2608876b52172f8737cf9a9), [`931427e`](https://github.com/millionco/react-doctor/commit/931427e4b4a2af653115eb71557abbfbc3b36c06), [`b3c1f86`](https://github.com/millionco/react-doctor/commit/b3c1f8649057c4918d295289f7a2223e00344fed), [`307d82f`](https://github.com/millionco/react-doctor/commit/307d82f2988dca9b8509c53e8f954887cb353884), [`b006aa3`](https://github.com/millionco/react-doctor/commit/b006aa3a61eb619ad8953ebea63d152e70d593fa), [`1241b39`](https://github.com/millionco/react-doctor/commit/1241b392c81461ff7e06a43c80804aa2d91b499d), [`1ba8240`](https://github.com/millionco/react-doctor/commit/1ba82402048a0318eab02052b2f35e8bfa87a02f), [`dbfab57`](https://github.com/millionco/react-doctor/commit/dbfab574e5d91cbaacf65ee89a1a0ecbe4f96810), [`7070d80`](https://github.com/millionco/react-doctor/commit/7070d80aa2e18b260b63cce129df5945ac1ecd42), [`9413f2d`](https://github.com/millionco/react-doctor/commit/9413f2dccfb2c26cd6f47e17aca670aef7c9c632), [`fd71f6f`](https://github.com/millionco/react-doctor/commit/fd71f6f5677273b553d6d26ebd2a8aad912ba0f2), [`2f08bec`](https://github.com/millionco/react-doctor/commit/2f08bec370f16ddc24715bcca8eb7c3ef300afc0), [`e1c9dab`](https://github.com/millionco/react-doctor/commit/e1c9dab651ca8af59c37848787fa58059e813a4b), [`dbfab57`](https://github.com/millionco/react-doctor/commit/dbfab574e5d91cbaacf65ee89a1a0ecbe4f96810), [`1039662`](https://github.com/millionco/react-doctor/commit/1039662d3b3c9f8ffc0c424b4086720c9cd37985), [`3774da9`](https://github.com/millionco/react-doctor/commit/3774da92021d59073ed9034a73793e84692eaada), [`190b5b6`](https://github.com/millionco/react-doctor/commit/190b5b69d1acd304976aab09f5ad8d86274310ef), [`37371f2`](https://github.com/millionco/react-doctor/commit/37371f2c85d1f85675e5dd2e519f9901cb425bb2), [`ddf8c7b`](https://github.com/millionco/react-doctor/commit/ddf8c7b4e056775fc41f510b685b4fe4d17ee341), [`5564a3f`](https://github.com/millionco/react-doctor/commit/5564a3fb66d3ef7c71f1e02d52565118636fee49), [`2dfb5ea`](https://github.com/millionco/react-doctor/commit/2dfb5ea9c955ecc86643d496492decb2b7ef6121), [`7a7226f`](https://github.com/millionco/react-doctor/commit/7a7226f215411ef0df86735be3d84acb08ac836f), [`3da2eed`](https://github.com/millionco/react-doctor/commit/3da2eed1111e84aa1c8297915aecce7d19456d9d), [`a2289de`](https://github.com/millionco/react-doctor/commit/a2289de773f6d0acc0b569448ca4498aa85c515f), [`eba6b5f`](https://github.com/millionco/react-doctor/commit/eba6b5f774701d9dcb51ac42fbbc0f16087f79a3), [`2c6783e`](https://github.com/millionco/react-doctor/commit/2c6783e80b82e160884751a2f32939c015c93652), [`086937f`](https://github.com/millionco/react-doctor/commit/086937f2cbe2c4a8133fb685a625f245ac1d593d), [`5095425`](https://github.com/millionco/react-doctor/commit/50954251fab8ed09c19ed0d91fb72591d75d5b40), [`20ef75a`](https://github.com/millionco/react-doctor/commit/20ef75a649c1dd4607dde5aff97d07fa65dd20b9), [`c494482`](https://github.com/millionco/react-doctor/commit/c4944822820738fb021420e482d1c46a2e0537da), [`464089c`](https://github.com/millionco/react-doctor/commit/464089c946da259c1361b6fa2bcc8687c16eb9ac), [`4d6dc59`](https://github.com/millionco/react-doctor/commit/4d6dc59e79236307406be73924af0846782e1e65), [`6822806`](https://github.com/millionco/react-doctor/commit/68228068fcce5af5ee8d511f2876fcb05569cb6c), [`faf4db6`](https://github.com/millionco/react-doctor/commit/faf4db65e4bdcb18326501dc1597d9d4c91d8ed2), [`9603f65`](https://github.com/millionco/react-doctor/commit/9603f65a8e147a588388810f5a1c84c58cea78e1), [`4f9c118`](https://github.com/millionco/react-doctor/commit/4f9c118373d247d83075f9177e9b483c4c620faf), [`38a3c97`](https://github.com/millionco/react-doctor/commit/38a3c976aa4705dfef4c537d4f25aa1d42c70ac8), [`865bc78`](https://github.com/millionco/react-doctor/commit/865bc78b2a9efd6092ecc854bbb1c6fb9fa6b79b), [`97e8627`](https://github.com/millionco/react-doctor/commit/97e8627d66d124ef809425f32ba0d8b61573b32d), [`630e4b8`](https://github.com/millionco/react-doctor/commit/630e4b8f5efd2bb29de229b5475a25a5b8828065), [`031d6a2`](https://github.com/millionco/react-doctor/commit/031d6a206447bcf35d3fd52791c0786d747c81e6), [`731b1fc`](https://github.com/millionco/react-doctor/commit/731b1fc56fdd620d8a7ba4572feefa8f3200c3f7), [`b219b34`](https://github.com/millionco/react-doctor/commit/b219b3447ab6c82d4e302f7f58e65658488ad7a3), [`0640e2b`](https://github.com/millionco/react-doctor/commit/0640e2b0222f71a3c7c1d383ca10a91465fa219f), [`40e2f32`](https://github.com/millionco/react-doctor/commit/40e2f3246a8c3f3ca41b7409f175746781759aae), [`591be59`](https://github.com/millionco/react-doctor/commit/591be59b9eacb80e4f6988b717f121250a15edeb), [`80725c4`](https://github.com/millionco/react-doctor/commit/80725c4f882e21e70753630016b934b80a7c7a29), [`d2368eb`](https://github.com/millionco/react-doctor/commit/d2368eb113f6298150f7a93727ea7b2a9248bcc8), [`5068759`](https://github.com/millionco/react-doctor/commit/50687597bd6478a826aad052fa91b4e78350cb68), [`0633b35`](https://github.com/millionco/react-doctor/commit/0633b354cffd6553fdd8833e89a7e9ce78584b37), [`1cdd786`](https://github.com/millionco/react-doctor/commit/1cdd786705e114139aa6e8f76ef1be5b1ec8f245), [`2d1fe39`](https://github.com/millionco/react-doctor/commit/2d1fe39bc914d305a0937f2031d414462642c957), [`4c029a3`](https://github.com/millionco/react-doctor/commit/4c029a35372ce46b7b3a42b4a76cffb66d080c7e), [`5e88a10`](https://github.com/millionco/react-doctor/commit/5e88a1077364892f14e61ab3b2633949ba95135d), [`fb84f78`](https://github.com/millionco/react-doctor/commit/fb84f7828c29f652d4a5cfbe792dcbf6ae45c009), [`2781467`](https://github.com/millionco/react-doctor/commit/27814675d10e446616d0d18b96617995c0af10a4), [`7912175`](https://github.com/millionco/react-doctor/commit/791217515572409483f7796b1887e22eadbe28dc), [`c40ef65`](https://github.com/millionco/react-doctor/commit/c40ef65d62cddda4615d0ad8d3880019b8b3b6a3), [`079bf9a`](https://github.com/millionco/react-doctor/commit/079bf9a3e45dc9f93e1a13646ff5084f7ee45383), [`4f2bfec`](https://github.com/millionco/react-doctor/commit/4f2bfec1b74aad6ec07f8e642ecf47de43c80fd3), [`11f6113`](https://github.com/millionco/react-doctor/commit/11f611389b7bb0e4efad7bb7295d71d4a9473eb0), [`4d87215`](https://github.com/millionco/react-doctor/commit/4d87215e9800e152a2e9e8770cd348b51d14518f), [`3fb7f73`](https://github.com/millionco/react-doctor/commit/3fb7f7323cf7e856276633031e29e21dc61ac200), [`5776cd5`](https://github.com/millionco/react-doctor/commit/5776cd5355215dbd7603e2e43e58b5d2b8bb9aaa), [`04a65f2`](https://github.com/millionco/react-doctor/commit/04a65f247d59b6bbead53e9027ca774802ba99c6), [`1d4f24d`](https://github.com/millionco/react-doctor/commit/1d4f24d560c91b15c7ae041d6ed479a058b786ca), [`f28d56b`](https://github.com/millionco/react-doctor/commit/f28d56b5a9f3b77148d86050159ca105ad85281a), [`2deb7ff`](https://github.com/millionco/react-doctor/commit/2deb7ff8cf1bb9c1bb726e92f6859a948c7c892d), [`4a54181`](https://github.com/millionco/react-doctor/commit/4a54181e8a131ace52063c9a5b44e54bea586a85), [`2bc3dbf`](https://github.com/millionco/react-doctor/commit/2bc3dbf286b80bc4a163d29ce311da4ed861c50e), [`4245d4d`](https://github.com/millionco/react-doctor/commit/4245d4d55ba26f3d9c79f8741d2ecc70917be6e4), [`e05c6f4`](https://github.com/millionco/react-doctor/commit/e05c6f4080a523e1d20bac493b5a524f2d30c12b), [`5dcf746`](https://github.com/millionco/react-doctor/commit/5dcf74654db14a95a9472744d665a680fc2072fa), [`661cb18`](https://github.com/millionco/react-doctor/commit/661cb187fbfe4e992acc89f76933e4f51244639f), [`834a7a3`](https://github.com/millionco/react-doctor/commit/834a7a34ff60db630083552e360f0615582a26c9), [`71663ed`](https://github.com/millionco/react-doctor/commit/71663eda34cd5ea73a0417c57a8cf76f8326996d), [`5677e66`](https://github.com/millionco/react-doctor/commit/5677e66fcdbff91abc1c951a679daa28237af73e), [`90dfa5e`](https://github.com/millionco/react-doctor/commit/90dfa5ee09e049862e1529b0acaea164f3264d32), [`308b61e`](https://github.com/millionco/react-doctor/commit/308b61e93058f9b7684eee6a9d08d4234f6e76ca), [`b55ed61`](https://github.com/millionco/react-doctor/commit/b55ed617c39544fe42220cb6c48ab1483a0cbf35), [`fc7bdef`](https://github.com/millionco/react-doctor/commit/fc7bdef6630f2d66d20bba4aabab072645259a1c), [`45a6f4e`](https://github.com/millionco/react-doctor/commit/45a6f4e67a839a59324830b6d406e248860be665), [`27cc96b`](https://github.com/millionco/react-doctor/commit/27cc96b72f21e77788c7a30e774e66e839ed988d), [`580a358`](https://github.com/millionco/react-doctor/commit/580a358a4f12fc62a3da13b215bee13491ad4580), [`996fa94`](https://github.com/millionco/react-doctor/commit/996fa947a515ec3ed19609bdbb5fde3ad08fbdfb), [`550b81b`](https://github.com/millionco/react-doctor/commit/550b81b6ae6be9fdebaa34918586b1330d97a28a), [`3aa15ad`](https://github.com/millionco/react-doctor/commit/3aa15ad1deabde3591de2712ab2cff8bb96e9b62), [`6294cf6`](https://github.com/millionco/react-doctor/commit/6294cf6867913f3c4376fab7c87a6c7d5e5c9646), [`aeeb686`](https://github.com/millionco/react-doctor/commit/aeeb686875181ab92b5e286d03a6c773ead08bd8), [`eeff4d4`](https://github.com/millionco/react-doctor/commit/eeff4d40b7a4d5ee6f6c4e99ec1e6032d7b75a24), [`01aa681`](https://github.com/millionco/react-doctor/commit/01aa6811fb73a54de4a5205e98a7e0550b12647c), [`75d2eb4`](https://github.com/millionco/react-doctor/commit/75d2eb4a77c31ec2cf512af31604d09eaa06d0af), [`3fc216f`](https://github.com/millionco/react-doctor/commit/3fc216f5437e2ce287dd4e69e49760ca0810a8b1), [`c2b95c8`](https://github.com/millionco/react-doctor/commit/c2b95c8a73713349e9d87d15a57e0e51a8f6b6b7), [`c975342`](https://github.com/millionco/react-doctor/commit/c97534221661f063a5c874ebfa41655ee354f4e6), [`cc4331b`](https://github.com/millionco/react-doctor/commit/cc4331bbc30ec578cf484b2347337486ebeade5b), [`4bdc3e9`](https://github.com/millionco/react-doctor/commit/4bdc3e9d53a7f1878c12a025a5b9c2b8b84d5da0), [`43a7014`](https://github.com/millionco/react-doctor/commit/43a70146fad7a9ef1de04c14b0856992fbbb58bf), [`41433a6`](https://github.com/millionco/react-doctor/commit/41433a6f0cc812409ea6a3178d643241728bc6e6), [`7ff17d8`](https://github.com/millionco/react-doctor/commit/7ff17d8ea88a6d81893f31d1962cb4466b25d365), [`cdd358e`](https://github.com/millionco/react-doctor/commit/cdd358ed3baed1c078cf10c1bc0fddd9321313e3), [`ff979a5`](https://github.com/millionco/react-doctor/commit/ff979a5f02dec8926b2fe5dd3bd085854791de6d), [`ed93f67`](https://github.com/millionco/react-doctor/commit/ed93f67c93eca2bd96d37e7a38cd0cd44cd7810e), [`a941e3a`](https://github.com/millionco/react-doctor/commit/a941e3a4e6fdecec83dedfd784987bfde8b89eec), [`0f31538`](https://github.com/millionco/react-doctor/commit/0f31538b537f45e7d245ce0f9b78f11c53dbdd69), [`0997c6f`](https://github.com/millionco/react-doctor/commit/0997c6f49333384e5ceb0d252f48713432dcccbb), [`04e7500`](https://github.com/millionco/react-doctor/commit/04e7500f0ab2fb6bc7d10cfbecd9d0170700f355), [`4cfdb9c`](https://github.com/millionco/react-doctor/commit/4cfdb9cd785edfebcdbef101970d98e0c13480a0), [`e1f5724`](https://github.com/millionco/react-doctor/commit/e1f5724a19fa238556f6f431707200fabb31d2c7), [`274fbae`](https://github.com/millionco/react-doctor/commit/274fbaedd3e3feff03affabc44219752798cbc6f), [`5f83b24`](https://github.com/millionco/react-doctor/commit/5f83b243599c6c6e9735fba535183964f3d9fa12), [`3c5285a`](https://github.com/millionco/react-doctor/commit/3c5285aab4ba63808e408a9fe632a9a32feeb8d5), [`66f5593`](https://github.com/millionco/react-doctor/commit/66f55932331eb3e0c61f7d041508c16d2e22c8d5), [`e0db812`](https://github.com/millionco/react-doctor/commit/e0db8127fda40dece8d0e1e1bc3c834da60bf863), [`f08beee`](https://github.com/millionco/react-doctor/commit/f08beee70e92f003948581ab33da47fb0fa4b247), [`0fb40cd`](https://github.com/millionco/react-doctor/commit/0fb40cda8d3585148bf3f36d0f33ea96c726842b), [`876a306`](https://github.com/millionco/react-doctor/commit/876a306886c9b5ee6550dff2236fc16848c86542), [`86f1980`](https://github.com/millionco/react-doctor/commit/86f19808d6c65a987446edad88363dcded63d76c), [`419fb31`](https://github.com/millionco/react-doctor/commit/419fb31b763f85060bf2bc04034c6a8cce79dbfb), [`a9f8f5e`](https://github.com/millionco/react-doctor/commit/a9f8f5e3ba3f319c618f6f0f2191d6c59e1d4312), [`8661add`](https://github.com/millionco/react-doctor/commit/8661add1a342ef35d975d84b98ccb0df25771c8e), [`0f4c35b`](https://github.com/millionco/react-doctor/commit/0f4c35be0344bfa859f6473a031c75cbc41688dc), [`ad75e59`](https://github.com/millionco/react-doctor/commit/ad75e599ba6569bd386f7bfc710fed1d7e576265), [`240ce01`](https://github.com/millionco/react-doctor/commit/240ce01195221c3493a9bd3b216e04d71f1912b3), [`731932d`](https://github.com/millionco/react-doctor/commit/731932daba317b85938e7b0e20d28f12a4739603), [`5647a0f`](https://github.com/millionco/react-doctor/commit/5647a0f67ab10128f4ad4916f5e3991720687c7d), [`144c404`](https://github.com/millionco/react-doctor/commit/144c404acb7456f1aa70ec68afa62288add97406), [`f3abd53`](https://github.com/millionco/react-doctor/commit/f3abd53f2cc3275fac9f70044368363fe3e55123), [`1471ac5`](https://github.com/millionco/react-doctor/commit/1471ac5b822aac54b0b9bc251611c66be049282d), [`4628244`](https://github.com/millionco/react-doctor/commit/462824494c27602862e699a8b6601453f3ba2e8a), [`315a4d1`](https://github.com/millionco/react-doctor/commit/315a4d14b90ab838a70c50a1bf61edd055938f8a), [`1ddd822`](https://github.com/millionco/react-doctor/commit/1ddd822739b6de649b359a2945fc29f627a7cacf), [`14c4d9c`](https://github.com/millionco/react-doctor/commit/14c4d9c529d1c72d58ef7950d91dbbec973a756c), [`dd52e4b`](https://github.com/millionco/react-doctor/commit/dd52e4bfb301f70f62a55f89a04795c6fcd9ab71), [`217e89a`](https://github.com/millionco/react-doctor/commit/217e89a7aab01dcaaa4b4a1b494bfaa807415c5f), [`da97966`](https://github.com/millionco/react-doctor/commit/da979660892d9399dd6ceea88e655521a7d65861), [`7f5442f`](https://github.com/millionco/react-doctor/commit/7f5442fe196087ae04bb7d5352e4013f20112cfb), [`990b1ba`](https://github.com/millionco/react-doctor/commit/990b1ba18659c8dd638f8c0bcfd26538c56fc707), [`48469cd`](https://github.com/millionco/react-doctor/commit/48469cdd2808b1fd14f8ef9953a83d6e6f80ea9e), [`dc3b1ab`](https://github.com/millionco/react-doctor/commit/dc3b1ab53a84c8862a3b3afda88282f0e458a64f), [`9e86fde`](https://github.com/millionco/react-doctor/commit/9e86fded5eb07d8282b447eba0664c15df211bfe), [`92a67db`](https://github.com/millionco/react-doctor/commit/92a67db962ccb5ea1934523cd11a4c5820a2f026), [`8c25a92`](https://github.com/millionco/react-doctor/commit/8c25a920c18a9faa39d817ab82d9bedd0ee2fa16), [`e03c66c`](https://github.com/millionco/react-doctor/commit/e03c66c43b229f1d6841a0a0403a8540e35f71e8), [`dbc4cac`](https://github.com/millionco/react-doctor/commit/dbc4cacbeaa84aa9eb3787681d84dc03e2b6a51c), [`d558ba8`](https://github.com/millionco/react-doctor/commit/d558ba8a6535d2389cacbfcbc475f69e568a1ecc), [`b45886c`](https://github.com/millionco/react-doctor/commit/b45886ce268503541452d124eefc74c4b8436f39), [`c8141a6`](https://github.com/millionco/react-doctor/commit/c8141a6492774077333a615b6de551bd33f2215e), [`da2550e`](https://github.com/millionco/react-doctor/commit/da2550e1f4b2ce0d5d8ae808e2aa986016573169), [`e50c77a`](https://github.com/millionco/react-doctor/commit/e50c77a298fdf6b8db9a2f633f2fd66d94eda65a), [`217e89a`](https://github.com/millionco/react-doctor/commit/217e89a7aab01dcaaa4b4a1b494bfaa807415c5f), [`23bad1e`](https://github.com/millionco/react-doctor/commit/23bad1e9a9650a49378ede3affb4b1e15de951a0)]:
  - oxlint-plugin-react-doctor@0.9.24

## 0.9.23

### Patch Changes

- [#2439](https://github.com/millionco/react-doctor/pull/2439) [`94a349b`](https://github.com/millionco/react-doctor/commit/94a349b8a38c4e80f7600a74766b00ef3a76fa39) Thanks [@aidenybai](https://github.com/aidenybai)! - Allow duplicate-JSX analysis to complete on larger projects with a bounded 500,000-node default. Explicit node limits still stop the scan, now with one global reason based on observed nodes instead of repeated per-file errors and continued parsing after exhaustion.

- [#2437](https://github.com/millionco/react-doctor/pull/2437) [`21eff89`](https://github.com/millionco/react-doctor/commit/21eff898bdba825f2df321844585936401117b7d) Thanks [@aidenybai](https://github.com/aidenybai)! - Run explicitly configured opt-in security-scan rules and honor their severity settings consistently in synchronous, cooperative, and normal inspect scans.

- [#2346](https://github.com/millionco/react-doctor/pull/2346) [`4989042`](https://github.com/millionco/react-doctor/commit/49890429e3652f017eeb4612ee3ef706b2c96f53) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid blanket-access warnings for direct Firebase conditions that combine sign-in with a stored-owner UID equality. Preserve broad-access findings and locate later unsafe statements after a protected condition.

- [#1958](https://github.com/millionco/react-doctor/pull/1958) [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a) Thanks [@skoshx](https://github.com/skoshx)! - Accept renamed listener receivers initialized from a declared callable subscription contract when cleanup releases the handle on every path.

- [#2435](https://github.com/millionco/react-doctor/pull/2435) [`e468c6f`](https://github.com/millionco/react-doctor/commit/e468c6f577ae628bf6545c4055f9ae2892b572d1) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize Alchemy server resource bundles instead of reporting browser exposure, and avoid source cryptography heuristics on generated bundles while retaining browser-artifact secret checks.

- [#2438](https://github.com/millionco/react-doctor/pull/2438) [`ec45ff9`](https://github.com/millionco/react-doctor/commit/ec45ff9928ef97bf66c23ac2458ab91545b91de6) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep a project's oxlint bulk suppressions from dropping React Doctor findings or failing its lint pass while preserving the project's file selection and ignore patterns.

- [#1958](https://github.com/millionco/react-doctor/pull/1958) [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a) Thanks [@skoshx](https://github.com/skoshx)! - Reduce startup work when collecting diagnostic evidence for reports.

- [#2400](https://github.com/millionco/react-doctor/pull/2400) [`0bebfec`](https://github.com/millionco/react-doctor/commit/0bebfec76df54a1013821da86ac9c20a30d81ff1) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize the `onUpdate` prop on Three.js lines rendered by React Three Fiber Canvas.

- [`ed2d826`](https://github.com/millionco/react-doctor/commit/ed2d826578337b36a9f35cc65e6b6d19f1adbf87) Thanks [@aidenybai](https://github.com/aidenybai)! - Snapshot adopted lint configs without executable plugins or out-of-repository config chains. Prevent Browserslist module loading during browser detection and compiler linting, reject symlinked audit-backup paths, remove source context and dependency metadata from crash reports, preserve lint-cache hash field boundaries, and pass source paths after the lint command option separator. Keep files whose names start with two dots eligible for scanning.

- [#2438](https://github.com/millionco/react-doctor/pull/2438) [`ec45ff9`](https://github.com/millionco/react-doctor/commit/ec45ff9928ef97bf66c23ac2458ab91545b91de6) Thanks [@aidenybai](https://github.com/aidenybai)! - Warn on unknown bundled rule IDs in configuration so typos and removed rule overrides do not silently weaken scan policies.

- Updated dependencies [[`359dc77`](https://github.com/millionco/react-doctor/commit/359dc77cf536f6a6601bb955967b48cca0f625a0), [`b8da6b9`](https://github.com/millionco/react-doctor/commit/b8da6b9b6997c9c30e85a786d7cfdc29edaa7de5), [`654e650`](https://github.com/millionco/react-doctor/commit/654e650b8cb62733e59b0f027dae340cf6d33ea1), [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a), [`4989042`](https://github.com/millionco/react-doctor/commit/49890429e3652f017eeb4612ee3ef706b2c96f53), [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a), [`ab7795b`](https://github.com/millionco/react-doctor/commit/ab7795b2e2c9237a95251bb354fa50d0804c54dc), [`ec45ff9`](https://github.com/millionco/react-doctor/commit/ec45ff9928ef97bf66c23ac2458ab91545b91de6), [`e468c6f`](https://github.com/millionco/react-doctor/commit/e468c6f577ae628bf6545c4055f9ae2892b572d1), [`a182cd2`](https://github.com/millionco/react-doctor/commit/a182cd22dd31ea2c634be454e0b5129adeeaecf0), [`0bebfec`](https://github.com/millionco/react-doctor/commit/0bebfec76df54a1013821da86ac9c20a30d81ff1), [`3eda1c1`](https://github.com/millionco/react-doctor/commit/3eda1c1e208d509373eb2851f712841acfec3bc8), [`1cc1c94`](https://github.com/millionco/react-doctor/commit/1cc1c947afc87c40f8e864104e30bd65d586e518), [`8177197`](https://github.com/millionco/react-doctor/commit/8177197ade847406a800ddf5a103ac342a3618f9)]:
  - oxlint-plugin-react-doctor@0.9.23

## 0.9.22

### Patch Changes

- [#2327](https://github.com/millionco/react-doctor/pull/2327) [`49ee624`](https://github.com/millionco/react-doctor/commit/49ee624f171fce1a6cf479489a4125ea385898ab) Thanks [@aidenybai](https://github.com/aidenybai)! - Pin `eslint-plugin-react-hooks` to 7.1.1, the version the lockfile resolves, so `react-hooks-js/*` diagnostics do not change when a new plugin release ships.

- [#2328](https://github.com/millionco/react-doctor/pull/2328) [`13ff2a0`](https://github.com/millionco/react-doctor/commit/13ff2a07484b71dc6f155d829189bd8d37a15326) Thanks [@aidenybai](https://github.com/aidenybai)! - `--scope changed --include-untracked` now treats a tracked file that was deleted and recreated at an untracked path as a rename, so its existing findings match the base instead of being reported as new and fixed.

- Updated dependencies [[`ad51b5a`](https://github.com/millionco/react-doctor/commit/ad51b5a6b1a67106fce8015439f868940cc884f4)]:
  - oxlint-plugin-react-doctor@0.9.22

## 0.9.21

### Patch Changes

- Updated dependencies [[`5a2c6f5`](https://github.com/millionco/react-doctor/commit/5a2c6f541f9ee031e99fc1704637265d4367b55b), [`39152dc`](https://github.com/millionco/react-doctor/commit/39152dc5abf64d927ceb9c4ce79c7e8ab8a95823)]:
  - oxlint-plugin-react-doctor@0.9.21

## 0.9.20

### Patch Changes

- Updated dependencies [[`2c5d72c`](https://github.com/millionco/react-doctor/commit/2c5d72c6f89e7a5c523fa2db22f73e1927b7daa0), [`8a7c60a`](https://github.com/millionco/react-doctor/commit/8a7c60aef10140662db12ef22281a50150f93a34), [`b713862`](https://github.com/millionco/react-doctor/commit/b713862d9681855fb861a481d4b4f76b0e371a7e)]:
  - oxlint-plugin-react-doctor@0.9.20

## 0.9.19

### Patch Changes

- [#2000](https://github.com/millionco/react-doctor/pull/2000) [`9a79847`](https://github.com/millionco/react-doctor/commit/9a79847f0e4086ac06edb552afe9ed754e4b0000) Thanks [@aidenybai](https://github.com/aidenybai)! - Let rules declare the code that owns a finding separately from its diagnostic location. With `--scope contextual`, `exhaustive-deps` now reports existing dependency findings when their hook call or resolved local callback changes. Ownership survives lint-cache replay and stays out of public JSON reports and score requests.

  Add JSX element scope for `alt-text` and `click-events-have-key-events`, and function scope for `rules-of-hooks`. Existing scan defaults and other scopes are unchanged.

- [#2310](https://github.com/millionco/react-doctor/pull/2310) [`3fd747e`](https://github.com/millionco/react-doctor/commit/3fd747e2393613ec914cc565944f43ca84885db8) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect render-time ref.current writes made through Object.assign while preserving predictable guarded initialization and deferred effect or event writes. Keep semantic analysis lazy for unrelated calls. Exclude calls to an overridden Object.assign.

- [#1983](https://github.com/millionco/react-doctor/pull/1983) [`a1df4e5`](https://github.com/millionco/react-doctor/commit/a1df4e54f13073acaa1fe72f945f226bb4a75451) Thanks [@skoshx](https://github.com/skoshx)! - Skip .open-next build output in security scan

  The security scan now skips `.open-next/` directories (OpenNext build output) the same way it skips `.next/` and `.vercel/`, preventing false positive security findings from bundled library code.

- Updated dependencies [[`9a79847`](https://github.com/millionco/react-doctor/commit/9a79847f0e4086ac06edb552afe9ed754e4b0000), [`813bd63`](https://github.com/millionco/react-doctor/commit/813bd634f30eaf611f7b2c54425df85a259fa923), [`be55f78`](https://github.com/millionco/react-doctor/commit/be55f78c9f32a1bdd0e6d79c18819f45e54f2254), [`e5c7c99`](https://github.com/millionco/react-doctor/commit/e5c7c99b1623e951e724b22338947c6cfa74e40e), [`a4bcd7f`](https://github.com/millionco/react-doctor/commit/a4bcd7f896d454c3e69becc8671786d0e5608819), [`84ad0c8`](https://github.com/millionco/react-doctor/commit/84ad0c8d0df7a3ab7d26946367fae3bc39c100d0), [`95cd1d4`](https://github.com/millionco/react-doctor/commit/95cd1d426118821fc4f0259595d4b71e39bde5eb), [`3fd747e`](https://github.com/millionco/react-doctor/commit/3fd747e2393613ec914cc565944f43ca84885db8), [`a1df4e5`](https://github.com/millionco/react-doctor/commit/a1df4e54f13073acaa1fe72f945f226bb4a75451)]:
  - oxlint-plugin-react-doctor@0.9.19

## 0.9.18

### Patch Changes

- [#1386](https://github.com/millionco/react-doctor/pull/1386) [`041d1ab`](https://github.com/millionco/react-doctor/commit/041d1ab1cd36e6cbf5fab2c044509132d648c1f1) Thanks [@skoshx](https://github.com/skoshx)! - Record the GitHub Action clean-comment preference in anonymized scan telemetry and document the workflow input.

- [#1943](https://github.com/millionco/react-doctor/pull/1943) [`6932e7d`](https://github.com/millionco/react-doctor/commit/6932e7de483214c12b04341d1cfbc59e10ceeaca) Thanks [@aidenybai](https://github.com/aidenybai)! - Match API Platform subscription IDs to the provider's resource-and-IDs unsubscribe contract.

- [#1920](https://github.com/millionco/react-doctor/pull/1920) [`0298eb8`](https://github.com/millionco/react-doctor/commit/0298eb876f8511a703b1eb7d6693f0ee0f612b0a) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not infer React hooks from relative helper imports in Angular component classes. Continue to check React and React ecosystem imports.

- [#1926](https://github.com/millionco/react-doctor/pull/1926) [`012e208`](https://github.com/millionco/react-doctor/commit/012e208ae71d9f60df476043adf01f332df040ed) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not classify a local state transition as a prop-driven adjustment when its only prop dependencies are called notifications. Keep checks for prop values used in guards, results, or reset dependencies.

- [#1911](https://github.com/millionco/react-doctor/pull/1911) [`bb00a27`](https://github.com/millionco/react-doctor/commit/bb00a277d9a321116ad6e715b27f06f4ad1ec648) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not recommend lazy state initialization for cheap primitive toString calls, including numeric React Native Dimensions values. Keep warnings for unproven receivers and nested expensive calls.

- [#1919](https://github.com/millionco/react-doctor/pull/1919) [`1f6b98a`](https://github.com/millionco/react-doctor/commit/1f6b98aeb7469caa700a9e8b7bc88d8c6342426e) Thanks [@aidenybai](https://github.com/aidenybai)! - Report inaccessible parent click actions when descendant handlers stop keyboard-generated clicks from reaching them.

- [#1928](https://github.com/millionco/react-doctor/pull/1928) [`a68f193`](https://github.com/millionco/react-doctor/commit/a68f1933e218671a60ae422ee70d56c8612c6031) Thanks [@aidenybai](https://github.com/aidenybai)! - Match listener cleanup when both branches of conditional options have the same capture value. Keep warnings for differing capture values, changed options, and missing cleanup.

  Recognize exhaustive listener-removal loops extracted into a synchronous helper when the cleanup only invokes that helper.

- [#1965](https://github.com/millionco/react-doctor/pull/1965) [`695e46e`](https://github.com/millionco/react-doctor/commit/695e46eee203a5d1855020191aa7e9c010a1250e) Thanks [@aidenybai](https://github.com/aidenybai)! - Add the opt-in `--scope contextual` reporting mode. Selected rules report existing findings when their owning function, JSX element, or file changes. Other rules retain line filtering. Support deletion-only edits, staged scans, untracked files, and separate result-cache entries while preserving existing scope defaults and diagnostic locations.

- [#1933](https://github.com/millionco/react-doctor/pull/1933) [`72fab66`](https://github.com/millionco/react-doctor/commit/72fab6670c3419bb193751fe35eae99bd500d107) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve count-based placeholder identity through a local array before mapping wrappers.

- [#1907](https://github.com/millionco/react-doctor/pull/1907) [`e2b047b`](https://github.com/millionco/react-doctor/commit/e2b047bcdcb7d8e6f13ea1f6c3ef027fbd0fc79e) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve numeric placeholder-loop identity through local key aliases, including constant-prefix keys. Continue reporting index aliases for loops over array data.

- [#1905](https://github.com/millionco/react-doctor/pull/1905) [`a1cff2e`](https://github.com/millionco/react-doctor/commit/a1cff2e7d1939a23776316950eb040bf4d5b6402) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep browser reads in helpers defined inside React effects out of server-render diagnostics. Preserve warnings for render callbacks and shadowed effect functions.

- [#1924](https://github.com/millionco/react-doctor/pull/1924) [`89c6701`](https://github.com/millionco/react-doctor/commit/89c67017c1634cd22457a616545da05c2ceba0da) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not classify zero-argument effect notifications as state payloads sent to a parent. Continue to report callbacks that pass local state.

- [#1850](https://github.com/millionco/react-doctor/pull/1850) [`ab39ac4`](https://github.com/millionco/react-doctor/commit/ab39ac4a853aad38720904aa459fff56fe91859c) Thanks [@skoshx](https://github.com/skoshx)! - Install and manage GitHub Actions workflows at the repository root when invoked from a nested package or linked worktree.

- [#1852](https://github.com/millionco/react-doctor/pull/1852) [`d53c820`](https://github.com/millionco/react-doctor/commit/d53c820dc65d7d2d4ab931a921507d81163540ec) Thanks [@skoshx](https://github.com/skoshx)! - Exclude `.cloudflare` build output directory from source file discovery. Cloudflare's `cf` CLI stores compiled Worker bundles and cache state there, mirroring the existing `.wrangler` exclusion.

- [#1964](https://github.com/millionco/react-doctor/pull/1964) [`5f322ad`](https://github.com/millionco/react-doctor/commit/5f322ad4920cc06b9388d7402fc7091be1f0739e) Thanks [@aidenybai](https://github.com/aidenybai)! - Honor explicit `rules` settings of `"warn"` or `"error"` for ported rules when `customRulesOnly` is enabled. Current and legacy rule keys both work. Other ported rules and the React Compiler plugin stay disabled, and project requirements and tag exclusions still apply.

- [#1883](https://github.com/millionco/react-doctor/pull/1883) [`909b8e5`](https://github.com/millionco/react-doctor/commit/909b8e5f1bbbdfbd58f5f6b3bf0b031d1afd0c0b) Thanks [@skoshx](https://github.com/skoshx)! - fix(effect-needs-cleanup): accept Promise timer that resets its own handle in callback

  Fixes [#1882](https://github.com/millionco/react-doctor/issues/1882). The rule no longer flags a timer created in a Promise callback when the timer's own callback resets the handle to `null` or `undefined`. This is safe because the timer has already fired when the reset happens, so no live handle is lost.

- [#1631](https://github.com/millionco/react-doctor/pull/1631) [`f8e6ea4`](https://github.com/millionco/react-doctor/commit/f8e6ea4fa335405d19299a88e1590d783ced4538) Thanks [@skoshx](https://github.com/skoshx)! - Fix `--staged` refusing to scan in linked git worktrees when `GIT_DIR` is set. Clear the inherited `GIT_DIR` environment variable in the staged divergence check so git status resolves paths correctly, matching the fix for scoped scans in [#1516](https://github.com/millionco/react-doctor/issues/1516).

- [#1869](https://github.com/millionco/react-doctor/pull/1869) [`7bebcfc`](https://github.com/millionco/react-doctor/commit/7bebcfc1e01445f8fde181e8b8cf1619f836955d) Thanks [@aidenybai](https://github.com/aidenybai)! - Use constant Boolean initializers before treating numeric-looking JSX guard names as numbers. Preserve warnings for mutable bindings, destructuring defaults, and numeric values.

- [#1873](https://github.com/millionco/react-doctor/pull/1873) [`6790398`](https://github.com/millionco/react-doctor/commit/67903983c48c59129f08142734e63c9f005bd1ee) Thanks [@aidenybai](https://github.com/aidenybai)! - Require root route error boundaries only for data routers, since declarative useRoutes configurations do not use data-router error handling.

- [#1875](https://github.com/millionco/react-doctor/pull/1875) [`ad8bca6`](https://github.com/millionco/react-doctor/commit/ad8bca6335a66f1aeb432b8bc3dd86f895f8f02c) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize legacy React.createClass components so render callbacks retain their instance this instead of being treated as function components.

- [#1874](https://github.com/millionco/react-doctor/pull/1874) [`c92fec1`](https://github.com/millionco/react-doctor/commit/c92fec1c3ea96cf21ab761118d24358df2476eea) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept direct anchor children owned by an imported Next Link component, including the legacy Link child API.

- [#1872](https://github.com/millionco/react-doctor/pull/1872) [`2825dfd`](https://github.com/millionco/react-doctor/commit/2825dfd67e0049f3247cf033ea7769e4fc3ec90c) Thanks [@aidenybai](https://github.com/aidenybai)! - Allow state updater callbacks to reassign their local parameter while still reporting writes to prior-state properties and captured values.

- [#1878](https://github.com/millionco/react-doctor/pull/1878) [`cc78fa3`](https://github.com/millionco/react-doctor/commit/cc78fa3bb38594bbeea7040fe1e144d19b0eaaf5) Thanks [@aidenybai](https://github.com/aidenybai)! - Respect the installed or declared React Native version before reporting removed AsyncStorage and WebView exports. Reuse package-version resolution and track manifests for diagnostic cache invalidation.

- [#1871](https://github.com/millionco/react-doctor/pull/1871) [`4f8866c`](https://github.com/millionco/react-doctor/commit/4f8866ce3122b5155c0bd37756e030b952e9cddd) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop reporting the core SafeAreaView export as removed. It remains implemented even where it is deprecated.

- [#1880](https://github.com/millionco/react-doctor/pull/1880) [`96bf20f`](https://github.com/millionco/react-doctor/commit/96bf20fb5fe084d2ca436c1206fb34696226f15e) Thanks [@aidenybai](https://github.com/aidenybai)! - Restrict App Router path checks to the project app or src/app directory so nested Pages Router paths do not trigger App Router rules.

- [#1877](https://github.com/millionco/react-doctor/pull/1877) [`4899bc4`](https://github.com/millionco/react-doctor/commit/4899bc4914bdf956c119ad360958ed83c40c537d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize optional-chain and TypeScript-wrapped response status guards before fetch body reads.

- [#1879](https://github.com/millionco/react-doctor/pull/1879) [`45f9769`](https://github.com/millionco/react-doctor/commit/45f97697cb966e6a0bf7214b95087ab09f483900) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating promise-returning query APIs as array find calls. Keep reports for known arrays and known predicates.

- [#1866](https://github.com/millionco/react-doctor/pull/1866) [`dfb598a`](https://github.com/millionco/react-doctor/commit/dfb598a46bcc4865b639c1a347dbc681b673f819) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize static import and require paths wrapped in TypeScript assertions, while retaining warnings for dynamic paths inside those wrappers.

- [#1870](https://github.com/millionco/react-doctor/pull/1870) [`a293fac`](https://github.com/millionco/react-doctor/commit/a293facac53cfd06840a75e57e18b263a629ef50) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve state used by a render-phase throw, including Suspense promises and errors, instead of recommending a ref.

- [#1876](https://github.com/millionco/react-doctor/pull/1876) [`1b149ba`](https://github.com/millionco/react-doctor/commit/1b149bae5f6ecf350b689148b751f0e69afbdb3a) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize either global timer-clear API as releasing a matching timeout or interval handle, including exhaustive retained timer collections.

- [#1867](https://github.com/millionco/react-doctor/pull/1867) [`888dc2a`](https://github.com/millionco/react-doctor/commit/888dc2a199a1cc6d6d75c30dbba1975936a2026f) Thanks [@aidenybai](https://github.com/aidenybai)! - Allow author-provided accessible names on the tooltip role. Preserve naming restrictions on roles that prohibit them and warnings for unsupported tooltip states.

- [#1868](https://github.com/millionco/react-doctor/pull/1868) [`7e24c41`](https://github.com/millionco/react-doctor/commit/7e24c411ddc8a0cb4b99c70652fdc2fa26e5c891) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip missing image sizes advice when next/image explicitly disables optimization, since that path does not generate responsive source candidates.

- [#1915](https://github.com/millionco/react-doctor/pull/1915) [`c1181f0`](https://github.com/millionco/react-doctor/commit/c1181f06681aa7ad41c70b04fac66374a5b46495) Thanks [@aidenybai](https://github.com/aidenybai)! - Report array-index keys passed as React cloneElement overrides, including imported aliases and static computed keys.

- [#1902](https://github.com/millionco/react-doctor/pull/1902) [`9e9680b`](https://github.com/millionco/react-doctor/commit/9e9680b743153e5674b70b96177d8f49309afd91) Thanks [@aidenybai](https://github.com/aidenybai)! - Allow updater callbacks to mutate a local container when both branches of its conditional initializer create a fresh container. Continue reporting mutations of prior state and shared collections.

- [#1940](https://github.com/millionco/react-doctor/pull/1940) [`a47c7e0`](https://github.com/millionco/react-doctor/commit/a47c7e07bf7a9f87153b98b7d239029fb5143e32) Thanks [@aidenybai](https://github.com/aidenybai)! - Ignore unreachable fresh fallbacks inside a controlled-state selection when the value type excludes null.

- [#1937](https://github.com/millionco/react-doctor/pull/1937) [`2c5d1a1`](https://github.com/millionco/react-doctor/commit/2c5d1a1cc1f057c02d644e00d4222aea7d085e08) Thanks [@aidenybai](https://github.com/aidenybai)! - Use the properties read by a resolved local helper when checking object argument dependencies.

- [#1923](https://github.com/millionco/react-doctor/pull/1923) [`ab83f31`](https://github.com/millionco/react-doctor/commit/ab83f31399c05801e10d6d0c2e52611e3a26b1bf) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept positional keys for immutable arrays of identical literal placeholders. Keep checks for distinct values, records, spreads, and mutated arrays.

- [#1942](https://github.com/millionco/react-doctor/pull/1942) [`a410280`](https://github.com/millionco/react-doctor/commit/a410280ed979dc00ef2826f81e2f873a48bc5da4) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect fresh cleanup callbacks through local imported wrappers of DOM event listener APIs.

- [#1934](https://github.com/millionco/react-doctor/pull/1934) [`7ad2c9b`](https://github.com/millionco/react-doctor/commit/7ad2c9b9ad1d6819996c4c38afaf0557e704887e) Thanks [@aidenybai](https://github.com/aidenybai)! - Track subscriptions pushed into arrays that already contain other owned handles.

- [#1936](https://github.com/millionco/react-doctor/pull/1936) [`03b21c8`](https://github.com/millionco/react-doctor/commit/03b21c8b367ff16057c91e77178a3c7ec60cb597) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not classify paired Layer.extend lifecycle methods as React event handlers.

- [#1904](https://github.com/millionco/react-doctor/pull/1904) [`55c2235`](https://github.com/millionco/react-doctor/commit/55c22359ea964386e0c2fdc087abeed8d5a5e86f) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize deterministic lazy ref initialization through an immediately preceding local assignment. Check the resolved value for non-deterministic initialization hidden by aliases.

- [#1912](https://github.com/millionco/react-doctor/pull/1912) [`683d0c2`](https://github.com/millionco/react-doctor/commit/683d0c2a93c0698b67c19e115733785687f22fbc) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid parent-notification warnings when a local memoized loader only reads props and updates local state. Keep warnings for actual parent callback calls, including asynchronous and direct callback wrappers.

- [#1909](https://github.com/millionco/react-doctor/pull/1909) [`45f5620`](https://github.com/millionco/react-doctor/commit/45f5620c63551e3fbb0f9c3befd4a4c3cc4b34e5) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize named functions passed to React memo and forwardRef as render scopes in rules-of-hooks, including nonstandard internal names. Keep conditional and nested hook checks active.

- [#1908](https://github.com/millionco/react-doctor/pull/1908) [`738b340`](https://github.com/millionco/react-doctor/commit/738b340ffc476d373a789b8a7d95667d5edfc618) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize object URL cleanup returned on every path after URL creation, including effects that return early before they allocate a URL.

- [#1906](https://github.com/millionco/react-doctor/pull/1906) [`130fc45`](https://github.com/millionco/react-doctor/commit/130fc45da44e2e1b6d989fd51f6c801bfa7c3801) Thanks [@aidenybai](https://github.com/aidenybai)! - Prevent boolean-toggle cleanup analysis from crashing when an effect omits its dependency array. Preserve the existing toggle diagnostic and functional-update exemption.

- [#1931](https://github.com/millionco/react-doctor/pull/1931) [`6ee5988`](https://github.com/millionco/react-doctor/commit/6ee5988e679d3366b940f59c2e0374548cc97cbc) Thanks [@aidenybai](https://github.com/aidenybai)! - Follow guarded observer setup helpers invoked by effect-owned listeners.

- [#1935](https://github.com/millionco/react-doctor/pull/1935) [`5b301c9`](https://github.com/millionco/react-doctor/commit/5b301c9f5103e257cb6d88985b846bcc725ea7b3) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize loading-set resets paired with cancellation of owned request-map entries.

- [#1918](https://github.com/millionco/react-doctor/pull/1918) [`b6b2d68`](https://github.com/millionco/react-doctor/commit/b6b2d6842f3ff5d5b0976dae9750d48865166846) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize react_ujs useContext and useContexts as component registration methods rather than React hooks. Support stable CommonJS and ES module bindings.

- [#1921](https://github.com/millionco/react-doctor/pull/1921) [`f986f15`](https://github.com/millionco/react-doctor/commit/f986f15faf94b37e084f58d8cf92e421c0299e38) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not classify an imported use-prefixed function as a React hook when its resolved implementation only returns static data.

- [#1925](https://github.com/millionco/react-doctor/pull/1925) [`1451cdb`](https://github.com/millionco/react-doctor/commit/1451cdb65b25f9a61deaf7774fe84a56847b067c) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept positional keys for plain text rows from string splitting and Boolean filtering. Keep checks for stateful children, unknown split methods, and changed token arrays.

- [#1929](https://github.com/millionco/react-doctor/pull/1929) [`67531cc`](https://github.com/millionco/react-doctor/commit/67531cc656ef74fc126f7b8df2cc0e912ddaac6a) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize portal readiness state after DOM container discovery.

- [#1927](https://github.com/millionco/react-doctor/pull/1927) [`9e305df`](https://github.com/millionco/react-doctor/commit/9e305dff22273ae9b39c5bb03482c37da457178e) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept index keys for identical map slots that ignore the item and collection values and use the index only as a key. Keep warnings when output depends on an item or an indexed record.

- [#1913](https://github.com/millionco/react-doctor/pull/1913) [`83bf9ad`](https://github.com/millionco/react-doctor/commit/83bf9ad82c9ccca753bbaf744b2aa14cc84ddd6f) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize fresh const aliases of effect cancellation guards after await. Keep warnings when a snapshot was captured before suspension or another await can make it stale.

- [#1930](https://github.com/millionco/react-doctor/pull/1930) [`8bfb598`](https://github.com/millionco/react-doctor/commit/8bfb5983478efa72021d17e8dfc6c8919248ebcc) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize primitive cumulative labels in stateless index-keyed rows.

- [#1922](https://github.com/millionco/react-doctor/pull/1922) [`4fd3e87`](https://github.com/millionco/react-doctor/commit/4fd3e87bbaf437efa72f296d19bfa071f98c23dc) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept positional keys for Array.from slots whose count comes from a property or expression. Keep checks when the index reads external records or the source has record entries.

- [#1901](https://github.com/millionco/react-doctor/pull/1901) [`295becb`](https://github.com/millionco/react-doctor/commit/295becbdf0d3f68b3d222df6855098492bd524ea) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect unstable nested components created inside React forwardRef and memo render callbacks, including import aliases and TypeScript wrappers.

- [#1916](https://github.com/millionco/react-doctor/pull/1916) [`8fdead9`](https://github.com/millionco/react-doctor/commit/8fdead90749f5eb2282b028c81ccbab4b0c1a1f0) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize request ownership predicates and loading resets on proven view, close, and unmount paths. Keep warnings when an invalidated request can leave the loading flag set.

- [#1917](https://github.com/millionco/react-doctor/pull/1917) [`6331b39`](https://github.com/millionco/react-doctor/commit/6331b393c0556a18a08ccacc0aa7c001fb3ca4ce) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep React hook ordering checks out of files that use a proven non-React JSX runtime. Mixed React files retain the checks.

- [#1900](https://github.com/millionco/react-doctor/pull/1900) [`6ff6710`](https://github.com/millionco/react-doctor/commit/6ff671033ec1c2a39ead71a596d12977b6b6311c) Thanks [@aidenybai](https://github.com/aidenybai)! - Add `--warning-exit-code <code>` for non-blocking warnings, including GitLab CI jobs that use `allow_failure.exit_codes`. Accept integers from 2 to 255. Preserve existing blocking rules, CI surface filters, and default exit codes across text, JSON, and interactive reports.

- [#1939](https://github.com/millionco/react-doctor/pull/1939) [`0179427`](https://github.com/millionco/react-doctor/commit/01794275bcc8f6ecc7bae843600b6c2d0a433f7b) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize object URLs retained in React refs when replacement and unmount both revoke the owned value.

- [#1932](https://github.com/millionco/react-doctor/pull/1932) [`6bed9f6`](https://github.com/millionco/react-doctor/commit/6bed9f6e63e75d012717703e01100e39fd7206a9) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize clearing the state handle of an object URL after revocation.

- [#1938](https://github.com/millionco/react-doctor/pull/1938) [`a26bc44`](https://github.com/millionco/react-doctor/commit/a26bc446384717f175189f954f6663489767c3da) Thanks [@aidenybai](https://github.com/aidenybai)! - Follow synchronous cleanup helpers that invoke a retained listener disposer on unmount.

- [#1903](https://github.com/millionco/react-doctor/pull/1903) [`4bcbcd9`](https://github.com/millionco/react-doctor/commit/4bcbcd932b04e3d6c4b8bea1b98c8c1cb1d22678) Thanks [@aidenybai](https://github.com/aidenybai)! - Do not treat directly returned component functions as JSX rendered by their factory. Keep detecting direct component calls and executed render callbacks.

- [#1910](https://github.com/millionco/react-doctor/pull/1910) [`943ca32`](https://github.com/millionco/react-doctor/commit/943ca324c3182f9506ed1a6e9384d20d351b4eb3) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid cleanup warnings for local functions and state setters named setInterval or setTimeout. Require a global timer or a matching Node timers import before classifying these calls as timer allocations.

- [#1941](https://github.com/millionco/react-doctor/pull/1941) [`b880403`](https://github.com/millionco/react-doctor/commit/b88040353a46500eb839d6d46e685d4ea60132d0) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize the stable send result of XState React v1 useService when its interpreter is a module singleton.

- Updated dependencies [[`6932e7d`](https://github.com/millionco/react-doctor/commit/6932e7de483214c12b04341d1cfbc59e10ceeaca), [`0298eb8`](https://github.com/millionco/react-doctor/commit/0298eb876f8511a703b1eb7d6693f0ee0f612b0a), [`012e208`](https://github.com/millionco/react-doctor/commit/012e208ae71d9f60df476043adf01f332df040ed), [`bb00a27`](https://github.com/millionco/react-doctor/commit/bb00a277d9a321116ad6e715b27f06f4ad1ec648), [`1f6b98a`](https://github.com/millionco/react-doctor/commit/1f6b98aeb7469caa700a9e8b7bc88d8c6342426e), [`a68f193`](https://github.com/millionco/react-doctor/commit/a68f1933e218671a60ae422ee70d56c8612c6031), [`695e46e`](https://github.com/millionco/react-doctor/commit/695e46eee203a5d1855020191aa7e9c010a1250e), [`72fab66`](https://github.com/millionco/react-doctor/commit/72fab6670c3419bb193751fe35eae99bd500d107), [`e2b047b`](https://github.com/millionco/react-doctor/commit/e2b047bcdcb7d8e6f13ea1f6c3ef027fbd0fc79e), [`a1cff2e`](https://github.com/millionco/react-doctor/commit/a1cff2e7d1939a23776316950eb040bf4d5b6402), [`89c6701`](https://github.com/millionco/react-doctor/commit/89c67017c1634cd22457a616545da05c2ceba0da), [`e18d7da`](https://github.com/millionco/react-doctor/commit/e18d7daaa0c6bb2203de7546c2a870d4d0c02fef), [`f3f167e`](https://github.com/millionco/react-doctor/commit/f3f167e742f0a84aa5e01d3b31a748f552eba9e9), [`909b8e5`](https://github.com/millionco/react-doctor/commit/909b8e5f1bbbdfbd58f5f6b3bf0b031d1afd0c0b), [`281fdc9`](https://github.com/millionco/react-doctor/commit/281fdc965635f0c7e3ad7d80d2c98bdf3d92ae52), [`a3cbae0`](https://github.com/millionco/react-doctor/commit/a3cbae0151f12172d4e178450e9ffd961b430486), [`a3cbae0`](https://github.com/millionco/react-doctor/commit/a3cbae0151f12172d4e178450e9ffd961b430486), [`7bebcfc`](https://github.com/millionco/react-doctor/commit/7bebcfc1e01445f8fde181e8b8cf1619f836955d), [`6790398`](https://github.com/millionco/react-doctor/commit/67903983c48c59129f08142734e63c9f005bd1ee), [`ad8bca6`](https://github.com/millionco/react-doctor/commit/ad8bca6335a66f1aeb432b8bc3dd86f895f8f02c), [`c92fec1`](https://github.com/millionco/react-doctor/commit/c92fec1c3ea96cf21ab761118d24358df2476eea), [`2825dfd`](https://github.com/millionco/react-doctor/commit/2825dfd67e0049f3247cf033ea7769e4fc3ec90c), [`cc78fa3`](https://github.com/millionco/react-doctor/commit/cc78fa3bb38594bbeea7040fe1e144d19b0eaaf5), [`4f8866c`](https://github.com/millionco/react-doctor/commit/4f8866ce3122b5155c0bd37756e030b952e9cddd), [`96bf20f`](https://github.com/millionco/react-doctor/commit/96bf20fb5fe084d2ca436c1206fb34696226f15e), [`4899bc4`](https://github.com/millionco/react-doctor/commit/4899bc4914bdf956c119ad360958ed83c40c537d), [`45f9769`](https://github.com/millionco/react-doctor/commit/45f97697cb966e6a0bf7214b95087ab09f483900), [`dfb598a`](https://github.com/millionco/react-doctor/commit/dfb598a46bcc4865b639c1a347dbc681b673f819), [`a293fac`](https://github.com/millionco/react-doctor/commit/a293facac53cfd06840a75e57e18b263a629ef50), [`1b149ba`](https://github.com/millionco/react-doctor/commit/1b149bae5f6ecf350b689148b751f0e69afbdb3a), [`888dc2a`](https://github.com/millionco/react-doctor/commit/888dc2a199a1cc6d6d75c30dbba1975936a2026f), [`7e24c41`](https://github.com/millionco/react-doctor/commit/7e24c411ddc8a0cb4b99c70652fdc2fa26e5c891), [`e50ba27`](https://github.com/millionco/react-doctor/commit/e50ba271d99c9c27a132852c4d60f6484371cddd), [`91b6991`](https://github.com/millionco/react-doctor/commit/91b6991584d6e5676bbf4c83022b58afe51d933d), [`d8c0517`](https://github.com/millionco/react-doctor/commit/d8c0517cbf594fd3b88486c116beb58ffcedb7c8), [`0d99110`](https://github.com/millionco/react-doctor/commit/0d991100a78f74ecb834af1c0367d1d2046f32d3), [`712a08a`](https://github.com/millionco/react-doctor/commit/712a08a5f0f389424278ca3b3a1621437cee350e), [`e6457e3`](https://github.com/millionco/react-doctor/commit/e6457e3572d872a157bb335b32f63cfdae31ee52), [`d1cd769`](https://github.com/millionco/react-doctor/commit/d1cd7699164dbcd3b1f19ebd978a7aaefb0cb723), [`0a8982b`](https://github.com/millionco/react-doctor/commit/0a8982be0bc2ba54975d10377daccbcff57eabf5), [`c1181f0`](https://github.com/millionco/react-doctor/commit/c1181f06681aa7ad41c70b04fac66374a5b46495), [`9e9680b`](https://github.com/millionco/react-doctor/commit/9e9680b743153e5674b70b96177d8f49309afd91), [`a47c7e0`](https://github.com/millionco/react-doctor/commit/a47c7e07bf7a9f87153b98b7d239029fb5143e32), [`2c5d1a1`](https://github.com/millionco/react-doctor/commit/2c5d1a1cc1f057c02d644e00d4222aea7d085e08), [`ab83f31`](https://github.com/millionco/react-doctor/commit/ab83f31399c05801e10d6d0c2e52611e3a26b1bf), [`a410280`](https://github.com/millionco/react-doctor/commit/a410280ed979dc00ef2826f81e2f873a48bc5da4), [`7ad2c9b`](https://github.com/millionco/react-doctor/commit/7ad2c9b9ad1d6819996c4c38afaf0557e704887e), [`03b21c8`](https://github.com/millionco/react-doctor/commit/03b21c8b367ff16057c91e77178a3c7ec60cb597), [`55c2235`](https://github.com/millionco/react-doctor/commit/55c22359ea964386e0c2fdc087abeed8d5a5e86f), [`683d0c2`](https://github.com/millionco/react-doctor/commit/683d0c2a93c0698b67c19e115733785687f22fbc), [`45f5620`](https://github.com/millionco/react-doctor/commit/45f5620c63551e3fbb0f9c3befd4a4c3cc4b34e5), [`738b340`](https://github.com/millionco/react-doctor/commit/738b340ffc476d373a789b8a7d95667d5edfc618), [`130fc45`](https://github.com/millionco/react-doctor/commit/130fc45da44e2e1b6d989fd51f6c801bfa7c3801), [`6ee5988`](https://github.com/millionco/react-doctor/commit/6ee5988e679d3366b940f59c2e0374548cc97cbc), [`5b301c9`](https://github.com/millionco/react-doctor/commit/5b301c9f5103e257cb6d88985b846bcc725ea7b3), [`b6b2d68`](https://github.com/millionco/react-doctor/commit/b6b2d6842f3ff5d5b0976dae9750d48865166846), [`f986f15`](https://github.com/millionco/react-doctor/commit/f986f15faf94b37e084f58d8cf92e421c0299e38), [`1451cdb`](https://github.com/millionco/react-doctor/commit/1451cdb65b25f9a61deaf7774fe84a56847b067c), [`67531cc`](https://github.com/millionco/react-doctor/commit/67531cc656ef74fc126f7b8df2cc0e912ddaac6a), [`9e305df`](https://github.com/millionco/react-doctor/commit/9e305dff22273ae9b39c5bb03482c37da457178e), [`83bf9ad`](https://github.com/millionco/react-doctor/commit/83bf9ad82c9ccca753bbaf744b2aa14cc84ddd6f), [`8bfb598`](https://github.com/millionco/react-doctor/commit/8bfb5983478efa72021d17e8dfc6c8919248ebcc), [`4fd3e87`](https://github.com/millionco/react-doctor/commit/4fd3e87bbaf437efa72f296d19bfa071f98c23dc), [`295becb`](https://github.com/millionco/react-doctor/commit/295becbdf0d3f68b3d222df6855098492bd524ea), [`8fdead9`](https://github.com/millionco/react-doctor/commit/8fdead90749f5eb2282b028c81ccbab4b0c1a1f0), [`6331b39`](https://github.com/millionco/react-doctor/commit/6331b393c0556a18a08ccacc0aa7c001fb3ca4ce), [`0179427`](https://github.com/millionco/react-doctor/commit/01794275bcc8f6ecc7bae843600b6c2d0a433f7b), [`6bed9f6`](https://github.com/millionco/react-doctor/commit/6bed9f6e63e75d012717703e01100e39fd7206a9), [`a26bc44`](https://github.com/millionco/react-doctor/commit/a26bc446384717f175189f954f6663489767c3da), [`4bcbcd9`](https://github.com/millionco/react-doctor/commit/4bcbcd932b04e3d6c4b8bea1b98c8c1cb1d22678), [`943ca32`](https://github.com/millionco/react-doctor/commit/943ca324c3182f9506ed1a6e9384d20d351b4eb3), [`b880403`](https://github.com/millionco/react-doctor/commit/b88040353a46500eb839d6d46e685d4ea60132d0)]:
  - oxlint-plugin-react-doctor@0.9.18

## 0.9.17

### Patch Changes

- [#1864](https://github.com/millionco/react-doctor/pull/1864) [`fcfb6ea`](https://github.com/millionco/react-doctor/commit/fcfb6ea06717886c210bac1c93cf1c154076af76) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix false new findings in `--baseline` and `--scope changed` after formatting or editing existing flagged code. Compare finding counts per file and rule, then use fingerprints, messages, and Git line shifts to identify added findings. Skip location matching when counts do not increase. Apply portable config filters to saved baseline findings and reject reports with missing or incompatible source-dependent filter settings; regenerate those base reports with the current version and settings.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.9.17

## 0.9.16

### Patch Changes

- [#1860](https://github.com/millionco/react-doctor/pull/1860) [`8ed70df`](https://github.com/millionco/react-doctor/commit/8ed70df0fee3be3f7a2cf75e0cbb9f12ae930f6f) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix changed-scope scans to compare findings for uncommitted changes and use flagged source spans instead of whole lines. Match duplicate findings by count and limit cross-file matches to Git renames.

  Add `--baseline <report.json>` to reuse a saved scan. JSON reports now include stable finding fingerprints, the source revision, the comparison source, and the number of matched base findings. Gates and summary counts use only new findings.

- [#1846](https://github.com/millionco/react-doctor/pull/1846) [`6313667`](https://github.com/millionco/react-doctor/commit/631366777e01637f3c36b8a8c2ae8f19ba1060e8) Thanks [@aidenybai](https://github.com/aidenybai)! - Disable `require-pnpm-hardening` by default; enable it explicitly through `rules` when wanted. Describe await parallelization as a conditional opportunity, preserving ordering, resource limits, and error semantics. Recognize local Promise.all/allSettled collectors and stop describing async array callbacks as sequential.

- [#1832](https://github.com/millionco/react-doctor/pull/1832) [`8a950f0`](https://github.com/millionco/react-doctor/commit/8a950f04477696e1dee1a509b3c25780f2837389) Thanks [@skoshx](https://github.com/skoshx)! - Fix `effect-needs-cleanup` false positive for React 19 callback ref cleanup returns. React 19 callback refs can return cleanup functions with the signature `(node: T | null) => void | (() => void)`. The rule now correctly handles cases where cleanup is only returned after resource usage (e.g., after `ResizeObserver.observe()`), allowing `void` returns on the null branch.

- Updated dependencies [[`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`6313667`](https://github.com/millionco/react-doctor/commit/631366777e01637f3c36b8a8c2ae8f19ba1060e8), [`3242a81`](https://github.com/millionco/react-doctor/commit/3242a81b1596055da3207f735e873b4ce81fae13), [`8a950f0`](https://github.com/millionco/react-doctor/commit/8a950f04477696e1dee1a509b3c25780f2837389), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147)]:
  - oxlint-plugin-react-doctor@0.9.16

## 0.9.15

### Patch Changes

- [#1819](https://github.com/millionco/react-doctor/pull/1819) [`260b448`](https://github.com/millionco/react-doctor/commit/260b448cdd742e9e62d7029a8d69b0410732ee52) Thanks [@aidenybai](https://github.com/aidenybai)! - Prevent Bun scans from crashing when its child-process IPC channel omits Node's `ref` and `unref` methods.

- [#1814](https://github.com/millionco/react-doctor/pull/1814) [`499a020`](https://github.com/millionco/react-doctor/commit/499a0208fca5c0422b713bdedf2b83fcc8e29d20) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop `no-impure-state-updater` reporting callbacks handed to a helper that merely runs them (`run(async () => setValue("x"))`). Only a wrapper that forwards its parameter into a React setter's updater slot still counts as an updater.

  Stop `nextjs-no-side-effect-in-get-handler` reporting `.set()` on a `Headers` object the helper constructs itself; mutations on stores the helper did not create still report.

  Treat a ternary between static values (`hasHeader ? 0 : 16`) as static spacing in `rn-scrollview-dynamic-padding`, and reword its recommendation to name the matching `contentInset` edge and its iOS-only scope.

  Accept a Zustand `store.setState(awaitedValue)` re-sync as a cache update in `query-mutation-missing-invalidation`; plain UI-state writes and non-store bindings still report.

- [#1803](https://github.com/millionco/react-doctor/pull/1803) [`922616f`](https://github.com/millionco/react-doctor/commit/922616f08db7d48463b1495e4dbdb699fc3d7c34) Thanks [@aidenybai](https://github.com/aidenybai)! - Speed up scans without changing any diagnostic: lint batches are planned for every pooled oxlint worker, sidecar cache probes are interned into a per-bucket table (a 27 MB cache file becomes about 2.5 MB) and collected by the idle pool workers instead of the parent thread, source files are listed once per scan and shared with the duplicate-JSX pass, workers import the rule plugin while they boot, cross-file targets are parsed with oxc raw transfer, the whole-repo cache identity resolves its git calls concurrently, and TypeScript, conf, prompts and agent-install load on first use instead of at startup. The CLI now also starts the scan's git commands, the oxlint worker processes, and a React Compiler detection worker thread before its bundle finishes loading (only when no whole-repo cache can replay), parses tsconfig files as JSONC, and skips parsing build configs that cannot reference unplugin-auto-import, so the TypeScript compiler stays off the main thread's path to the first lint batch.

- Updated dependencies [[`83466a8`](https://github.com/millionco/react-doctor/commit/83466a8faae436c902e8f602e7363ea3e23354d5), [`499a020`](https://github.com/millionco/react-doctor/commit/499a0208fca5c0422b713bdedf2b83fcc8e29d20), [`922616f`](https://github.com/millionco/react-doctor/commit/922616f08db7d48463b1495e4dbdb699fc3d7c34)]:
  - oxlint-plugin-react-doctor@0.9.15

## 0.9.14

### Patch Changes

- [#1783](https://github.com/millionco/react-doctor/pull/1783) [`1239043`](https://github.com/millionco/react-doctor/commit/1239043c65a55c1e1755087536fdb3f3f18c5734) Thanks [@aidenybai](https://github.com/aidenybai)! - Upgrade oxlint to 1.81 and oxc-parser to 0.148.

- [#1777](https://github.com/millionco/react-doctor/pull/1777) [`52ab4f5`](https://github.com/millionco/react-doctor/commit/52ab4f5bb2631b8df24f71e82a749e8d30802234) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect React Compiler when `@vitejs/plugin-react` is called with an enabled `compiler` option (`react({ compiler: true })` or `react({ compiler: { ... } })`), including aliased, namespace, and CommonJS forms of the default export. `compiler: false` and unrelated objects with a `compiler` property stay undetected, so rules disabled under React Compiler now switch off for these Vite projects.

- [#1778](https://github.com/millionco/react-doctor/pull/1778) [`1279996`](https://github.com/millionco/react-doctor/commit/1279996ea1936d8fc31489f0bc03ddfc18934dd0) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip source files that Git still tracks but that no longer exist in the working tree (for example a deleted root `index.html` in a TanStack Start app) instead of failing the scan with `ENOENT` while preparing lint sources.

- [#1780](https://github.com/millionco/react-doctor/pull/1780) [`7c31dc7`](https://github.com/millionco/react-doctor/commit/7c31dc7355c60a6f4d45e073b0d4a4d20bcc6579) Thanks [@aidenybai](https://github.com/aidenybai)! - Exclude every discovered nested workspace project from an ancestor scan, whether or not it was selected. Scanning only the root of a monorepo previously pulled a nested app's files into the root scan and judged them against the root's framework and React Compiler settings, so a compiler-enabled Expo app inside a Vite workspace reported compiler-gated rules like `prefer-module-scope-pure-function` that its own config suppresses. A nested project's files are now only checked by that project's scan, matching what selecting both projects already did.

- [#1779](https://github.com/millionco/react-doctor/pull/1779) [`9b1fbf4`](https://github.com/millionco/react-doctor/commit/9b1fbf4ab64743af5ebd4e0e11d32223b261db5b) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep `--scope changed` in baseline mode when the change set deletes a source file. A deleted file that cannot be read or linted at the base commit no longer degrades the whole comparison to a plain diff; only an unreadable or unlinted base file that still exists at head does, since that is the only gap that could surface a pre-existing finding as new.

- [#1781](https://github.com/millionco/react-doctor/pull/1781) [`dfcde10`](https://github.com/millionco/react-doctor/commit/dfcde1035aca34e7bb8fbeea8da78cead7cc20e9) Thanks [@aidenybai](https://github.com/aidenybai)! - Speed up large-repository scans: reuse warm oxlint worker processes across projects, overlap project discovery with linting, and trim rule hot paths (2.4–5.5x faster wall-clock on the large-repo corpus).

- [#1801](https://github.com/millionco/react-doctor/pull/1801) [`fd64d26`](https://github.com/millionco/react-doctor/commit/fd64d2605481e241ada5561b01a635f2cd923b6a) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop reporting local service `.use()` methods as React hooks. Preserve diagnostics for React namespace calls, including aliases and CommonJS imports.

  Only recommend `setAnimationLoop` when a recursive animation frame callback renders through a known Three.js renderer. Leave independent 2D canvas and DOM loops alone, including files that also import Three.js.

- [#1802](https://github.com/millionco/react-doctor/pull/1802) [`c9e3e15`](https://github.com/millionco/react-doctor/commit/c9e3e1590e06ed3b776af5f21dda38a060b9eef9) Thanks [@aidenybai](https://github.com/aidenybai)! - Retire 33 low-value rule IDs while keeping them registered as silent compatibility entries. Make 26 cleanup, migration, performance, and security-review rules opt-in. Existing rule configurations still load; default scans no longer report these recommendations as defects.

- [#1776](https://github.com/millionco/react-doctor/pull/1776) [`8956a92`](https://github.com/millionco/react-doctor/commit/8956a92efea13259937f89c325a2e67a402759d6) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip TypeScript files without JSX support (`.ts`, `.mts`, and `.cts`, including declarations) before applying JSX duplication analysis budgets. Large generated type files no longer make the maintainability scan incomplete or consume its source-file budget. JSX-capable files retain the existing limits.

- [#1753](https://github.com/millionco/react-doctor/pull/1753) [`ce5ce93`](https://github.com/millionco/react-doctor/commit/ce5ce930de300c7dcddb44819cdecb93de336bfd) Thanks [@skoshx](https://github.com/skoshx)! - Increase runtime trace finalization timeout from 10 to 60 seconds to handle large traces from longer recording sessions

- Updated dependencies [[`1239043`](https://github.com/millionco/react-doctor/commit/1239043c65a55c1e1755087536fdb3f3f18c5734), [`ff7dd67`](https://github.com/millionco/react-doctor/commit/ff7dd679e8b9939a7dd8f828a530559a275836f7), [`0fbef9b`](https://github.com/millionco/react-doctor/commit/0fbef9b01162d301167be6ca6b5263714610f4e5), [`6ac8b71`](https://github.com/millionco/react-doctor/commit/6ac8b71985123ce43f7219965e188bdecf11f7b8), [`dfcde10`](https://github.com/millionco/react-doctor/commit/dfcde1035aca34e7bb8fbeea8da78cead7cc20e9), [`fd64d26`](https://github.com/millionco/react-doctor/commit/fd64d2605481e241ada5561b01a635f2cd923b6a), [`576d756`](https://github.com/millionco/react-doctor/commit/576d7563ffc7a6208cd77d3e3ec81d7f91bf6143), [`2e3f6eb`](https://github.com/millionco/react-doctor/commit/2e3f6eb98a0eec411b3adf87d8205d3d654538ac), [`c9e3e15`](https://github.com/millionco/react-doctor/commit/c9e3e1590e06ed3b776af5f21dda38a060b9eef9)]:
  - oxlint-plugin-react-doctor@0.9.14

## 0.9.13

### Patch Changes

- [`28a1a9f`](https://github.com/millionco/react-doctor/commit/28a1a9fd35d41b6871a6696ea8e04494aab907ba) Thanks [@aidenybai](https://github.com/aidenybai)! - Add bippy as a runtime dependency.

- [#1695](https://github.com/millionco/react-doctor/pull/1695) [`ac87f7d`](https://github.com/millionco/react-doctor/commit/ac87f7d7f64d77cc0a648ee863dd50b3c69c0257) Thanks [@skoshx](https://github.com/skoshx)! - Preserve plugin settings when React Doctor adopts an existing lint config.

- [#1651](https://github.com/millionco/react-doctor/pull/1651) [`ffc2d14`](https://github.com/millionco/react-doctor/commit/ffc2d142545167107b11908f004d764ac4e31399) Thanks [@aidenybai](https://github.com/aidenybai)! - Upgrade the Oxc parser and Oxlint runtime while preserving hard failures for broken JS plugins.

- [#1689](https://github.com/millionco/react-doctor/pull/1689) [`1d3e4a6`](https://github.com/millionco/react-doctor/commit/1d3e4a606192ac949360371d98838abb1fb9e47d) Thanks [@skoshx](https://github.com/skoshx)! - Use pnpm's strict dependency layout and declare the runtime dependencies that the CLI imports directly.

- [#1646](https://github.com/millionco/react-doctor/pull/1646) [`05ef989`](https://github.com/millionco/react-doctor/commit/05ef98926de787b01e817c8853101d6c31e2071a) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep the interactive score header intact in narrow split views and invalidate locally stale scan results when rule implementations change.

  Report standalone Three.js render loops that use `requestAnimationFrame` instead of the renderer-managed `setAnimationLoop` API.

  Include standalone Three.js, supported React framework, Remotion, and React Three Fiber ecosystem packages in automatic workspace project discovery.

- [#1714](https://github.com/millionco/react-doctor/pull/1714) [`013f737`](https://github.com/millionco/react-doctor/commit/013f7373f91a3b9e68bd1dc7d4d354f4b041b117) Thanks [@aidenybai](https://github.com/aidenybai)! - Clean leading npm messages from GitHub Action JSON reports before later steps read them.

- [#1697](https://github.com/millionco/react-doctor/pull/1697) [`0557145`](https://github.com/millionco/react-doctor/commit/0557145cf3d10ab0a6359babb1604208c1e65863) Thanks [@skoshx](https://github.com/skoshx)! - Stop multi-project scans from recommending GitHub Actions when the root workflow is already configured.

- [#1730](https://github.com/millionco/react-doctor/pull/1730) [`adc3a91`](https://github.com/millionco/react-doctor/commit/adc3a9129190315263a5fa92bda7ea3e3e2ba94a) Thanks [@skoshx](https://github.com/skoshx)! - Fix `rn-no-raw-text` false positives in components that return only direct `<fbt>` or `<fbs>` elements.

- [#1723](https://github.com/millionco/react-doctor/pull/1723) [`e1d4c51`](https://github.com/millionco/react-doctor/commit/e1d4c51abfd9d15ec96f5001259c3e8f332f7d50) Thanks [@skoshx](https://github.com/skoshx)! - Prevent `rn-no-raw-text` reports for `<fbt>` content passed through verified React Native text wrappers.

- [#1693](https://github.com/millionco/react-doctor/pull/1693) [`4e04921`](https://github.com/millionco/react-doctor/commit/4e049212052a5433e1995cc6353a0fcde3c8a2e1) Thanks [@skoshx](https://github.com/skoshx)! - Show an npm-native recovery command when an incomplete npx installation is missing Ajv meta-schema files.

- [#1734](https://github.com/millionco/react-doctor/pull/1734) [`025d69d`](https://github.com/millionco/react-doctor/commit/025d69d701581092632caa87ea59e5a719094ab9) Thanks [@skoshx](https://github.com/skoshx)! - Fix `js-set-map-lookups` false positives for substring checks on values returned by the global `String` constructor.

- [#1725](https://github.com/millionco/react-doctor/pull/1725) [`0f59a3b`](https://github.com/millionco/react-doctor/commit/0f59a3b84dd5233f6bcf5e4a621da6699c432405) Thanks [@aidenybai](https://github.com/aidenybai)! - Run `test-noise` rules in ambiguous product-named directories such as `tools`, `demo`, and `migrations` when they are below a recognized application source root. Explicit test surfaces and root-level tooling or example directories remain excluded.

- [#1688](https://github.com/millionco/react-doctor/pull/1688) [`72a4f46`](https://github.com/millionco/react-doctor/commit/72a4f4684cca91b823162c226c6b310c6321462b) Thanks [@skoshx](https://github.com/skoshx)! - Make generated GitHub workflows explain how to pin the action to an immutable commit SHA.

- [#1663](https://github.com/millionco/react-doctor/pull/1663) [`2b0f06e`](https://github.com/millionco/react-doctor/commit/2b0f06ec70943f083d8893f8a1b989eba2ae40c6) Thanks [@aidenybai](https://github.com/aidenybai)! - Improve repeated effect analysis and deeply nested JSX performance, preserve derived-state detection through transparent TypeScript wrappers, and upgrade Oxc parser and linter dependencies.

- [#1650](https://github.com/millionco/react-doctor/pull/1650) [`0b670aa`](https://github.com/millionco/react-doctor/commit/0b670aa6f58c7458f69feca132db9ae33146b891) Thanks [@aidenybai](https://github.com/aidenybai)! - Run installed Claude Code and Cursor hooks once at the end of an agent turn, include untracked files in the changed-file scan, and migrate existing per-tool React Doctor hooks automatically.

- [#1746](https://github.com/millionco/react-doctor/pull/1746) [`ca30808`](https://github.com/millionco/react-doctor/commit/ca30808bd3581ca5a4ea0b85dc405b149baf741a) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept source file paths as positional CLI arguments.

- [#1624](https://github.com/millionco/react-doctor/pull/1624) [`8c2f03a`](https://github.com/millionco/react-doctor/commit/8c2f03aea9885f24da8f2002e85a32ac186bf5bf) Thanks [@aidenybai](https://github.com/aidenybai)! - Make React cleanup a first-class part of React Doctor with diagnostics for complex React functions and repeated JSX composition. Keep whole-project unused file, export, type, dependency, and import-cycle analysis as explicit opt-in rules while removing the separate Deslop packages, experimental language server, and IDE extensions.

- [#1653](https://github.com/millionco/react-doctor/pull/1653) [`1971506`](https://github.com/millionco/react-doctor/commit/1971506440b74715e8115e321286112b895ed0a5) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an interactive URL scan and `/performance` skill that record Chrome DevTools traces, flash live component render outlines, and return agent-readable React performance context.

- [#1654](https://github.com/millionco/react-doctor/pull/1654) [`6416370`](https://github.com/millionco/react-doctor/commit/6416370836deaa0a09189343a8579fb3f5d13494) Thanks [@aidenybai](https://github.com/aidenybai)! - Add component-composition and correctness rules for shadcn, Radix UI, Base UI, React Aria, TanStack Table, and TanStack Virtual behind six new project capabilities (`shadcn` from `components.json`; the rest from their package dependencies). Dialog surfaces that render no title part and carry no accessible name are reported across all three libraries (shadcn DialogContent/SheetContent/AlertDialogContent/DrawerContent, Radix Dialog.Content and AlertDialog.Content, Base UI Dialog.Popup and AlertDialog.Popup). Icon-sized shadcn Buttons with no accessible name, shadcn FormItem fields wrapping a FormControl without a FormLabel, and Base UI Field.Root controls without a Field.Label are reported as unlabeled. Raw Input, Textarea, and Button controls placed directly inside shadcn InputGroup are reported in favor of its InputGroupInput, InputGroupTextarea, and InputGroupAddon parts, and presence-only `data-[selected]:` / `data-[disabled]:` Tailwind variants on command items are reported because cmdk renders both attributes as `"true"` or `"false"`. TanStack Form submit handlers that call the form's `handleSubmit` without `event.preventDefault()` are reported because the browser still performs a native full-page submission. Tabs triggers provably inside the root without the list part are reported for shadcn, Radix, and Base UI; the existing `shadcn-tabs-trigger-requires-list` rule is now enabled by default for shadcn projects through the capability gate and no longer risks false positives on extracted trigger subcomponents. React Aria Dialogs without a Heading or aria-label are reported as unnamed. TanStack Table `data`/`columns` options that provably get a new array identity every render (inline literals, render-scoped const arrays, fresh `?? []` fallbacks, inline `.filter()`/`.map()` transforms) are reported for rebuilding row and column models each render and looping auto-reset features, and elements measured by TanStack Virtual's `measureElement` without a `data-index` attribute are reported because the virtualizer drops the measurement.

- [#1743](https://github.com/millionco/react-doctor/pull/1743) [`6f3dd03`](https://github.com/millionco/react-doctor/commit/6f3dd033d5697b73b7c47eb0d47a92795cedf12b) Thanks [@aidenybai](https://github.com/aidenybai)! - Normalize Oxlint file URLs before applying ignore patterns and writing report-relative diagnostic paths.

- Updated dependencies [[`ffc2d14`](https://github.com/millionco/react-doctor/commit/ffc2d142545167107b11908f004d764ac4e31399), [`f7efb7d`](https://github.com/millionco/react-doctor/commit/f7efb7d1c4fc564fa647a0dc26c48867da9166c9), [`05ef989`](https://github.com/millionco/react-doctor/commit/05ef98926de787b01e817c8853101d6c31e2071a), [`a04b933`](https://github.com/millionco/react-doctor/commit/a04b933c027f6addf4161ba0df1c11eb8922b879), [`adc3a91`](https://github.com/millionco/react-doctor/commit/adc3a9129190315263a5fa92bda7ea3e3e2ba94a), [`2c4560f`](https://github.com/millionco/react-doctor/commit/2c4560fc0abbf70f1574fe847402d320347d061e), [`e1d4c51`](https://github.com/millionco/react-doctor/commit/e1d4c51abfd9d15ec96f5001259c3e8f332f7d50), [`905607f`](https://github.com/millionco/react-doctor/commit/905607f7fc2240304cbad5f41d3ad496eab06b17), [`17eeeb5`](https://github.com/millionco/react-doctor/commit/17eeeb5367177e6a3ba814ca8d107d009addc9dc), [`afa1780`](https://github.com/millionco/react-doctor/commit/afa1780254bfd72175e6d0025841560582d32ad1), [`025d69d`](https://github.com/millionco/react-doctor/commit/025d69d701581092632caa87ea59e5a719094ab9), [`0f59a3b`](https://github.com/millionco/react-doctor/commit/0f59a3b84dd5233f6bcf5e4a621da6699c432405), [`5bc88ae`](https://github.com/millionco/react-doctor/commit/5bc88ae6a0cd7518ffa8c6348f9176868d00ea77), [`4bf7aff`](https://github.com/millionco/react-doctor/commit/4bf7aff4398383adb6b3dace48f72050dfd195a6), [`bd08406`](https://github.com/millionco/react-doctor/commit/bd08406381618785181aedf8bee956047ad107d3), [`2b0f06e`](https://github.com/millionco/react-doctor/commit/2b0f06ec70943f083d8893f8a1b989eba2ae40c6), [`8c2f03a`](https://github.com/millionco/react-doctor/commit/8c2f03aea9885f24da8f2002e85a32ac186bf5bf), [`6416370`](https://github.com/millionco/react-doctor/commit/6416370836deaa0a09189343a8579fb3f5d13494), [`28d4343`](https://github.com/millionco/react-doctor/commit/28d4343e4d90a8d80c0fdb5eac0173bdd8826866)]:
  - oxlint-plugin-react-doctor@0.9.13

## 0.9.12

### Patch Changes

- [#1623](https://github.com/millionco/react-doctor/pull/1623) [`55f11e3`](https://github.com/millionco/react-doctor/commit/55f11e35ca90a2bbc4e2c6cdea14af140eec66bd) Thanks [@aidenybai](https://github.com/aidenybai)! - Restore the option to copy the full fix prompt from the interactive report.

- [#1622](https://github.com/millionco/react-doctor/pull/1622) [`8606ddd`](https://github.com/millionco/react-doctor/commit/8606ddd089f667ac780938326393986d3bccd41c) Thanks [@aidenybai](https://github.com/aidenybai)! - Ignore Git-ignored configuration files when checking staged scan snapshot divergence.

- [#1617](https://github.com/millionco/react-doctor/pull/1617) [`51e198d`](https://github.com/millionco/react-doctor/commit/51e198db8bcbd61ad896098bb4985376641a0f69) Thanks [@aidenybai](https://github.com/aidenybai)! - Upgrade the Oxc toolchain to the latest releases.

- [#1643](https://github.com/millionco/react-doctor/pull/1643) [`0f3995b`](https://github.com/millionco/react-doctor/commit/0f3995b822ad9fdbd355eda05c8568f67643a31c) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize every detected framework and library capability as a supported scan target, including plain Three.js projects and React-backed frameworks without direct React declarations, and anchor remote-installer diagnostics on the executable download command.

- [#1636](https://github.com/millionco/react-doctor/pull/1636) [`cd2b22e`](https://github.com/millionco/react-doctor/commit/cd2b22e8c86777125a8d1ba9880a7511fcc41906) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid crashing when oxlint emits a code-less diagnostic while scanning Astro files.

- [#1641](https://github.com/millionco/react-doctor/pull/1641) [`b49f499`](https://github.com/millionco/react-doctor/commit/b49f49984055a505b80de2bb1530efe7e7286619) Thanks [@aidenybai](https://github.com/aidenybai)! - Make `react-doctor/no-multi-comp` faithfully enforce Oxlint's one-component-per-file contract, and preserve React Doctor's lower-noise default behavior under `react-doctor/no-multi-component-file`.

- [#1632](https://github.com/millionco/react-doctor/pull/1632) [`a546cd5`](https://github.com/millionco/react-doctor/commit/a546cd53ce2514955c51c30f9187d87bfa6f826b) Thanks [@aidenybai](https://github.com/aidenybai)! - Reduce the CLI dependency graph by replacing narrow code-frame and terminal-symbol helpers with local implementations.

- Updated dependencies [[`f1899d2`](https://github.com/millionco/react-doctor/commit/f1899d2e57ad35f016323e77592e000dce293439), [`7b7bfe7`](https://github.com/millionco/react-doctor/commit/7b7bfe7c1ecc1d31a5fb591756ef34060fd916f1), [`d908bb1`](https://github.com/millionco/react-doctor/commit/d908bb115210e3b412a83ae66780d8596125f838), [`51e198d`](https://github.com/millionco/react-doctor/commit/51e198db8bcbd61ad896098bb4985376641a0f69), [`0f3995b`](https://github.com/millionco/react-doctor/commit/0f3995b822ad9fdbd355eda05c8568f67643a31c), [`bea01b8`](https://github.com/millionco/react-doctor/commit/bea01b8cf5e6d29db7793f86ce6a13f0b3c7823e), [`8dfb013`](https://github.com/millionco/react-doctor/commit/8dfb01306772760201e75ea1478368390eddf58f), [`b49f499`](https://github.com/millionco/react-doctor/commit/b49f49984055a505b80de2bb1530efe7e7286619)]:
  - oxlint-plugin-react-doctor@0.9.12
  - deslop-js@0.9.12

## 0.9.11

### Patch Changes

- Updated dependencies [[`27a39de`](https://github.com/millionco/react-doctor/commit/27a39dede7ae41adb8895aefc589800bc56e6bc9)]:
  - oxlint-plugin-react-doctor@0.9.11
  - deslop-js@0.9.11

## 0.9.10

### Patch Changes

- [#1610](https://github.com/millionco/react-doctor/pull/1610) [`e69faca`](https://github.com/millionco/react-doctor/commit/e69facac7e7ec455c7ad63c771c4a76f5cd0862c) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Send traces and metrics to Axiom instead of Sentry. Sentry keeps crash reporting,
  where its source-map symbolication, issue grouping, and quotable event ids have no
  Axiom equivalent — so error reports are unchanged, and the JSON report's
  `sentryEventId` field keeps its meaning.

  Two user-visible changes: `--debug` now prints the run's Axiom trace id (crash
  reports carry the same id as a tag, so one id resolves in both backends), and
  `REACT_DOCTOR_NO_TELEMETRY` is now honored by the CLI as well as the language
  server. `--no-score` and `--no-telemetry` are unchanged and still disable
  everything.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.9.10
  - deslop-js@0.9.10

## 0.9.9

### Patch Changes

- Updated dependencies [[`7f028ea`](https://github.com/millionco/react-doctor/commit/7f028ea904da08bba8e108b92a0d2bfb84254f2e)]:
  - oxlint-plugin-react-doctor@0.9.9
  - deslop-js@0.9.9

## 0.9.8

### Patch Changes

- [#1590](https://github.com/millionco/react-doctor/pull/1590) [`13138a4`](https://github.com/millionco/react-doctor/commit/13138a4af515938a49a2e467d3922d2ef4f35fb4) Thanks [@aidenybai](https://github.com/aidenybai)! - Harden scan orchestration and cache persistence, modernize the Effect runtime, simplify package boundaries and analyzers, share cycle and suppression analysis, keep workflow paths inside the repository, and remove unused internals.

- Updated dependencies [[`f27fd5d`](https://github.com/millionco/react-doctor/commit/f27fd5d136371c8164675ddf52da3742e248f7d8), [`13138a4`](https://github.com/millionco/react-doctor/commit/13138a4af515938a49a2e467d3922d2ef4f35fb4)]:
  - oxlint-plugin-react-doctor@0.9.8
  - deslop-js@0.9.8

## 0.9.7

### Patch Changes

- Updated dependencies [[`3299454`](https://github.com/millionco/react-doctor/commit/3299454344b7ad44909a2d758fe1d4352b5e3e73)]:
  - oxlint-plugin-react-doctor@0.9.7
  - deslop-js@0.9.7

## 0.9.6

### Patch Changes

- [#1592](https://github.com/millionco/react-doctor/pull/1592) [`ac4e51f`](https://github.com/millionco/react-doctor/commit/ac4e51f6856dd0df091eed6ed4cdcb190574c048) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect React Compiler transforms passed through an installed `@rolldown/plugin-babel` wrapper.

- [#1584](https://github.com/millionco/react-doctor/pull/1584) [`4b03b15`](https://github.com/millionco/react-doctor/commit/4b03b15cbea22802990e66a4dbbf067930be6361) Thanks [@aidenybai](https://github.com/aidenybai)! - Load standard JavaScript and TypeScript Knip configuration files when collecting dead-code entry and ignore patterns.

- [#1596](https://github.com/millionco/react-doctor/pull/1596) [`d62caa5`](https://github.com/millionco/react-doctor/commit/d62caa575f9bcf2abca5933f2899dd907a3d344d) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept trailing loading resets after non-rethrowing catch handlers, and preserve effect-local cleanup helpers with deterministic false-positive and false-negative fuzz replay.

- Updated dependencies [[`2b8bc5c`](https://github.com/millionco/react-doctor/commit/2b8bc5cf9d524594e3a3f923e463f128fd4a7ac9), [`a4d2c5c`](https://github.com/millionco/react-doctor/commit/a4d2c5c8bf45c3e38f07e2ffbaae5fe4443f5754), [`4ffeb2c`](https://github.com/millionco/react-doctor/commit/4ffeb2cb71e195d21d3693a7578be7f74ee78d19), [`d62caa5`](https://github.com/millionco/react-doctor/commit/d62caa575f9bcf2abca5933f2899dd907a3d344d)]:
  - deslop-js@0.9.6
  - oxlint-plugin-react-doctor@0.9.6

## 0.9.5

### Patch Changes

- [#1581](https://github.com/millionco/react-doctor/pull/1581) [`274bd39`](https://github.com/millionco/react-doctor/commit/274bd39ae75e887e62af36469b6e5ad8cbe9076b) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep transient project selection out of terminal history, and preserve final interactive results when Ctrl-C prints the cancellation footer without printing a second completed-scan footer.

- [#1572](https://github.com/millionco/react-doctor/pull/1572) [`212b8b4`](https://github.com/millionco/react-doctor/commit/212b8b41131dcc486ffbfde19e84b2043a9a3470) Thanks [@aidenybai](https://github.com/aidenybai)! - Prevent interactive-report crashes under Bun and pnpm, harden project and config discovery against cyclic or inaccessible inputs, and handle operational failures without reporting product crashes.

- [#1573](https://github.com/millionco/react-doctor/pull/1573) [`25dbf6d`](https://github.com/millionco/react-doctor/commit/25dbf6d92524f2495e6f81bdc68b710ce434bc69) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize callable listener disposers, exhaustive cleanup of mapped subscription collections, and guarded timers owned by effect-local helpers in `effect-needs-cleanup`.

- [#1577](https://github.com/millionco/react-doctor/pull/1577) [`60e4d8e`](https://github.com/millionco/react-doctor/commit/60e4d8e102f289ebf265a9c650a8737a4d88b79c) Thanks [@aidenybai](https://github.com/aidenybai)! - Bundle the interactive Ink renderer with its own React runtime so scans cannot load a missing or incompatible React version from the inspected project.

- [#1578](https://github.com/millionco/react-doctor/pull/1578) [`da0647e`](https://github.com/millionco/react-doctor/commit/da0647e275c75494ec00b3657b34a17235a0f85b) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep interactive scans in the Ink dashboard when using scoped scans, verbose output, diagnostic dumps, debug mode, and deprecated compatibility flags.

- [#1580](https://github.com/millionco/react-doctor/pull/1580) [`459c5d3`](https://github.com/millionco/react-doctor/commit/459c5d34dcfd4dfadbbb5fa181e124b66afe2981) Thanks [@aidenybai](https://github.com/aidenybai)! - Remove the legacy terminal renderer while preserving concise headless output for CI, pipes, staged hooks, score, JSON, and diagnostic dumps.

- Updated dependencies [[`8b97fdc`](https://github.com/millionco/react-doctor/commit/8b97fdcb4014160bb2df916ad6dead9924f10266), [`25dbf6d`](https://github.com/millionco/react-doctor/commit/25dbf6d92524f2495e6f81bdc68b710ce434bc69), [`881ecfe`](https://github.com/millionco/react-doctor/commit/881ecfe674b8ae630953b5f31f418ac1f52730e1), [`0efadda`](https://github.com/millionco/react-doctor/commit/0efadda676fb773dad60b311d4d5d46c2f99be71), [`bafef41`](https://github.com/millionco/react-doctor/commit/bafef41699dec8ec228d89c831ff16c2f09f28a1)]:
  - oxlint-plugin-react-doctor@0.9.5
  - deslop-js@0.9.5

## 0.9.4

### Patch Changes

- [#1542](https://github.com/millionco/react-doctor/pull/1542) [`c3683a2`](https://github.com/millionco/react-doctor/commit/c3683a2850eaf7f8cf5ff4345db3cd8ae3aea7db) Thanks [@aidenybai](https://github.com/aidenybai)! - Make the interactive report the default in supported terminals, while preserving the existing renderer for CI, pipes, older Node versions, and machine-readable or scoped output modes. Improve the report with a stable score and action menu, responsive details, clickable links, guided GitHub Actions setup, and agent handoff. Keep navigation predictable when users go back or resize the terminal, report clipboard failures, run confirmed CI setup, keep ordinary quits quiet, and show helpful resources after cancellation.

- [#1023](https://github.com/millionco/react-doctor/pull/1023) [`45e818a`](https://github.com/millionco/react-doctor/commit/45e818a34b2a9d8c18643511c86bb9f619a4e796) Thanks [@cursor](https://github.com/apps/cursor)! - Honor legacy rule aliases in `ignore.overrides` and use current `why` command wording in project-selection errors.

- [#1562](https://github.com/millionco/react-doctor/pull/1562) [`cc28626`](https://github.com/millionco/react-doctor/commit/cc2862666bf694fe8de84d66f3d276ce023c3c41) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an opt-in diagnostic for effects that let externally controlled selection changes move focus.

- [#1563](https://github.com/millionco/react-doctor/pull/1563) [`85e1052`](https://github.com/millionco/react-doctor/commit/85e1052289a7a9cb7ba09bf5fb6d991415bca979) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an opt-in diagnostic for stale-request guards backed by passively synchronized owner refs.

- [#1549](https://github.com/millionco/react-doctor/pull/1549) [`48ec9a8`](https://github.com/millionco/react-doctor/commit/48ec9a802077749f3ec7534a5cac00397d4dd4df) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep large workspace scans responsive by reducing TUI redraws, cooperatively enumerating source files, excluding source explicitly marked generated or vendored by repository attributes, precomputing workspace project file counts in one pass, reusing source listings for configured ignores, reusing repository cache fingerprints across workspace projects, running root-owned dead-code analysis once instead of again for every child project, sizing that shared pass from the full workspace tree, balancing lint batches, detecting cross-file renderer capabilities once before workers start, skipping unnecessary whole-project source indexes, capping automatic lint parallelism before its contention cliff, removing redundant binding-marker work from semantic analysis, and lowering lint subprocess priority so foreground applications remain responsive. Remove implicit lint and whole-scan deadlines while enforcing explicitly configured deadlines on active subprocesses, preserve partial security findings without marking disabled passes incomplete, list queued projects skipped at the deadline, show every incomplete-result warning, retry scores after a contended workspace pool settles, terminate every subprocess and clear the active TUI on cancellation or quit, suppress bundled Browserslist maintenance warnings, memoize module-resolution filesystem probes, path-compress config lookup walks, bound recursive helper analysis, index repeated class-member lookups, and visit each alias binding once. Project selection now uses a disposable terminal screen while bounded scan progress and the final report stay inline, workspace indexing is labeled immediately, scan progress uses a smoother spinner, long score fallbacks wrap within the terminal, incomplete analysis is no longer mislabeled as a score API outage, `--no-cache` disables every cache layer for the run, precomputed project counts remain accurate across discovery-cache hits, fixed command literals no longer trigger imported-metadata security findings, and extensionless module paths passed to dynamic loaders no longer produce unused-file findings.

- [#1559](https://github.com/millionco/react-doctor/pull/1559) [`afd60db`](https://github.com/millionco/react-doctor/commit/afd60dbe694a20feeba3b15e594ebf36d15f9af5) Thanks [@skoshx](https://github.com/skoshx)! - Recognize callable listener disposers, exhaustive cleanup of mapped subscription collections, and guarded timers owned by effect-local helpers in `effect-needs-cleanup`.

- [#1566](https://github.com/millionco/react-doctor/pull/1566) [`ba04952`](https://github.com/millionco/react-doctor/commit/ba04952cb30067eb74899d9451683872f4a04525) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep terminal history visible while selecting workspace projects in the interactive CLI.

- [#948](https://github.com/millionco/react-doctor/pull/948) [`c825c59`](https://github.com/millionco/react-doctor/commit/c825c59550ead37dab9c04f7e30e168804a74ccb) Thanks [@cursor](https://github.com/apps/cursor)! - Avoid showing the AI-training license notice for broad development, credential, hardware, and service configuration variables that do not prove a training job is active.

- Updated dependencies [[`f7dbdfa`](https://github.com/millionco/react-doctor/commit/f7dbdfa399bddb16c5d0e4ba180fb3a1d297448d), [`44922d6`](https://github.com/millionco/react-doctor/commit/44922d67821680d6622809be43bc5b951e294a6e), [`cc28626`](https://github.com/millionco/react-doctor/commit/cc2862666bf694fe8de84d66f3d276ce023c3c41), [`b02bc69`](https://github.com/millionco/react-doctor/commit/b02bc694f134fc856ad1e17304a93e0aba3e31a6), [`85e1052`](https://github.com/millionco/react-doctor/commit/85e1052289a7a9cb7ba09bf5fb6d991415bca979), [`4c61080`](https://github.com/millionco/react-doctor/commit/4c610803cb5af467776a275a7c27c9e916c08280), [`02e3188`](https://github.com/millionco/react-doctor/commit/02e3188d4b307c04cc8cbf0395b50fe20755d7c7), [`48ec9a8`](https://github.com/millionco/react-doctor/commit/48ec9a802077749f3ec7534a5cac00397d4dd4df), [`afd60db`](https://github.com/millionco/react-doctor/commit/afd60dbe694a20feeba3b15e594ebf36d15f9af5), [`3466fe1`](https://github.com/millionco/react-doctor/commit/3466fe11d7b2962ec26f9853d573a5d886a6b441), [`4e4740d`](https://github.com/millionco/react-doctor/commit/4e4740dde3bd9c4c62a7efdf5c858293fab7b5eb), [`a34d6a1`](https://github.com/millionco/react-doctor/commit/a34d6a159e9eed004ba3d2b1f37b4dc463a08482), [`91ebe85`](https://github.com/millionco/react-doctor/commit/91ebe85fdc3731219d558f7253cfee7976783c41), [`3a93a34`](https://github.com/millionco/react-doctor/commit/3a93a34beb050a4b55a34b5ac3f6f5b23a07be58), [`8a22de1`](https://github.com/millionco/react-doctor/commit/8a22de1263826531e7c0c5eeccac860739570b2a), [`19f2148`](https://github.com/millionco/react-doctor/commit/19f2148e0004278b31d63863d9116b9a4f1f1c0f), [`7f29eca`](https://github.com/millionco/react-doctor/commit/7f29ecaa32a1b399098d531e4002bb2f666158db), [`37427c9`](https://github.com/millionco/react-doctor/commit/37427c915ca3d7ae219900f3c17d04e6840a8796)]:
  - oxlint-plugin-react-doctor@0.9.4
  - deslop-js@0.9.4

## 0.9.3

### Patch Changes

- [#1519](https://github.com/millionco/react-doctor/pull/1519) [`83f3ff8`](https://github.com/millionco/react-doctor/commit/83f3ff8ac7c231603e9488e322039b021099a85b) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect Astro projects, run template design rules through Astro's compiler with source-mapped diagnostics, and keep Astro's default `sharp` image service out of unused-dependency findings.

- [#1470](https://github.com/millionco/react-doctor/pull/1470) [`f1a1b16`](https://github.com/millionco/react-doctor/commit/f1a1b16eb51ca89fb152cd2b472065e73bc51cac) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect React Compiler transforms passed through bundled config wrappers such as Vite's `defineConfig`.

- [#1533](https://github.com/millionco/react-doctor/pull/1533) [`2db2a97`](https://github.com/millionco/react-doctor/commit/2db2a972833dd2bf618af08be8d7bfb7beaa4f73) Thanks [@aidenybai](https://github.com/aidenybai)! - Reduce scan startup time and workspace contention by loading lightweight rule
  metadata, sharing Oxlint subprocess capacity across projects, and reusing
  semantic and filesystem analysis within each scan. Keep cached diagnostics
  correct when imported browser guards, Next.js manifests, nested project
  targets, or TypeScript path configuration change, and ignore explicitly
  disabled inline CSS animations and transitions in Remotion rules.

- [#1457](https://github.com/millionco/react-doctor/pull/1457) [`b31fd85`](https://github.com/millionco/react-doctor/commit/b31fd85b9ee469c6b588d4e446f44385466193a2) Thanks [@skoshx](https://github.com/skoshx)! - Keep baseline comparisons accurate when the GitHub Action scans a `rootDir` subdirectory.

- [#1540](https://github.com/millionco/react-doctor/pull/1540) [`5268cb4`](https://github.com/millionco/react-doctor/commit/5268cb4c5df8ed9fd69b8d679c026bb0fcf561b7) Thanks [@skoshx](https://github.com/skoshx)! - fix(server-auth-actions): skip credential-establishing actions via SDK detection

  The `server-auth-actions` rule now correctly skips server actions that perform credential-establishing operations (signup, signin, OTP verification, password reset) by detecting calls to auth SDK methods like `supabase.auth.signUp()`, `auth.signInWithPassword()`, and `auth.verifyOtp()`. These actions legitimately run for anonymous callers, so requiring authentication would be incorrect.

  This resolves the documented false positive where credential-establishing endpoints were incorrectly flagged as unauthenticated privileged operations.

  Closes [#1538](https://github.com/millionco/react-doctor/issues/1538)

- [#1467](https://github.com/millionco/react-doctor/pull/1467) [`3728102`](https://github.com/millionco/react-doctor/commit/3728102af1143bfae5fbfa6fb3356491ee567289) Thanks [@aidenybai](https://github.com/aidenybai)! - Upgrade the Oxc toolchain to the latest releases.

- [#1488](https://github.com/millionco/react-doctor/pull/1488) [`d6f02bb`](https://github.com/millionco/react-doctor/commit/d6f02bbcbf00f472b48761ae22b7efe77f694edc) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect browser-dependent hydration branches through render-time helpers, mutable aliases, state initializers, and compiled React output.

- [#1426](https://github.com/millionco/react-doctor/pull/1426) [`3f3197f`](https://github.com/millionco/react-doctor/commit/3f3197f8e33e9800b08751d813fe484c3ab12867) Thanks [@aidenybai](https://github.com/aidenybai)! - Show scan progress immediately after interactive project selection while Git and project setup continue. Keep the experimental TUI usable across terminal sizes with a compact visual hierarchy, balanced report layouts, readable active findings, and a theme-safe action menu. Render repeated live diagnostics without React key warnings.

- [#1516](https://github.com/millionco/react-doctor/pull/1516) [`86add14`](https://github.com/millionco/react-doctor/commit/86add142688fa951a456d86c006f3f8c7c36c070) Thanks [@aidenybai](https://github.com/aidenybai)! - `--staged` now honors `--project` and the config's `projects` field, so a monorepo pre-commit scan stops reporting clean with every React rule gated off. Each selected package brings its own `package.json` / `tsconfig` / config into the staged snapshot, and every staged path belongs to exactly one package. Selecting a package also makes the `--json` report package-scoped, so `packageRoot` is no longer always the report's `directory`; diagnostic ids are unchanged, so baselines still match.

  Selecting several packages prints the aggregate project summary rather than a single-scan report, notes how many staged files fell outside the selected projects, and writes `--output-dir` on a quiet (`--json` / `--score`) run where it previously wrote nothing.

  Failures stay out of the committer's way. A `projects` entry that no longer resolves, or that points outside the scanned tree, warns and falls back to a root scan rather than blocking every commit; an explicit `--project` still fails, since it was typed this run. A staged run whose git index cannot be read fails rather than treating it as empty, but individual paths that cannot be snapshotted are reported and skipped, and when nothing is left to scan the run warns and exits 0 — nobody can act on an oversized blob mid-commit, and failing would only send them to `--no-verify`.

- Updated dependencies [[`83f3ff8`](https://github.com/millionco/react-doctor/commit/83f3ff8ac7c231603e9488e322039b021099a85b), [`3d67ca1`](https://github.com/millionco/react-doctor/commit/3d67ca13a209401e90b132529437e453e13cf06e), [`1098b9c`](https://github.com/millionco/react-doctor/commit/1098b9c10ee33403665eac10dd834381b038af63), [`c126684`](https://github.com/millionco/react-doctor/commit/c126684f01b3726745c6fce2b58a61e63691e5e6), [`992205a`](https://github.com/millionco/react-doctor/commit/992205a31b77a7fd6d81273908c349a2d8757bca), [`8402820`](https://github.com/millionco/react-doctor/commit/840282041174b4a95e894e812bddaeb9a7df5cc5), [`de6d280`](https://github.com/millionco/react-doctor/commit/de6d2802c47869fbde38340c3c9716b8ddf3a394), [`0cc5efb`](https://github.com/millionco/react-doctor/commit/0cc5efbf210439d76b7c78a90e826a0ccdb49b08), [`d81eeda`](https://github.com/millionco/react-doctor/commit/d81eedac8e006dec65db8c610ae966c2c5136be9), [`16972ae`](https://github.com/millionco/react-doctor/commit/16972aeb834ed29914ea9d948f0caa6efa23a7e4), [`5f23826`](https://github.com/millionco/react-doctor/commit/5f23826cea5f828e821cec5dd60d7fa94d2c3e5a), [`c6bdd2d`](https://github.com/millionco/react-doctor/commit/c6bdd2d42b8543727696ed53e956224a4adb4bc0), [`57743f8`](https://github.com/millionco/react-doctor/commit/57743f827d17ec5e70fb33d386ea3f7f622c5479), [`1938763`](https://github.com/millionco/react-doctor/commit/19387631f2c49342c51597445459ce621ff4df21), [`29e35d5`](https://github.com/millionco/react-doctor/commit/29e35d59bd1ab5ee50caee836b2c29f06ab6ac08), [`01ca0b3`](https://github.com/millionco/react-doctor/commit/01ca0b3f1ea0222615c9713a3cbf426b18edd44b), [`69d19b5`](https://github.com/millionco/react-doctor/commit/69d19b516fc323aad3e2f0cd4f3fd52a7b949031), [`2db2a97`](https://github.com/millionco/react-doctor/commit/2db2a972833dd2bf618af08be8d7bfb7beaa4f73), [`5268cb4`](https://github.com/millionco/react-doctor/commit/5268cb4c5df8ed9fd69b8d679c026bb0fcf561b7), [`3728102`](https://github.com/millionco/react-doctor/commit/3728102af1143bfae5fbfa6fb3356491ee567289), [`b10cd4c`](https://github.com/millionco/react-doctor/commit/b10cd4c6a198e4af9837354071436dbf22f86578), [`9418a1c`](https://github.com/millionco/react-doctor/commit/9418a1c01f462fd4ac9abae92fb9f2a0e5e26fb6), [`444e177`](https://github.com/millionco/react-doctor/commit/444e177e2fa96816ec75e9f67d01ba524a597180), [`8170ba2`](https://github.com/millionco/react-doctor/commit/8170ba24e8e5e5bbf44c32c2d1ecdd19ee9090b4), [`65539af`](https://github.com/millionco/react-doctor/commit/65539afe9b9bd32967057055c0f07f6117aead9a), [`b07af9d`](https://github.com/millionco/react-doctor/commit/b07af9db5f89175c9637040bab67599ca773d5ad), [`d6f02bb`](https://github.com/millionco/react-doctor/commit/d6f02bbcbf00f472b48761ae22b7efe77f694edc), [`9512488`](https://github.com/millionco/react-doctor/commit/9512488a5e99a6b0354dc6def2acd92494ac6084), [`adcee58`](https://github.com/millionco/react-doctor/commit/adcee586ad407574d98600bd0361efb18be69136), [`1f6e181`](https://github.com/millionco/react-doctor/commit/1f6e181d389e0b731d1b5c3681e48f702e8e6c8e), [`6b64dfa`](https://github.com/millionco/react-doctor/commit/6b64dfaf9e973139d1df2d09f405c9d916e158a3), [`c672551`](https://github.com/millionco/react-doctor/commit/c672551e42ab3634de809a080cbf5ba1a1ebe432), [`a81b3d6`](https://github.com/millionco/react-doctor/commit/a81b3d657314d0d9c21c6a71db6ca12fe3eb949f), [`660200e`](https://github.com/millionco/react-doctor/commit/660200e54a330df587e2a9357aac5f7602f18093), [`8715808`](https://github.com/millionco/react-doctor/commit/8715808c20a3761330cafb0a97ee5419bbfdbcee), [`3a0b9a0`](https://github.com/millionco/react-doctor/commit/3a0b9a0c5e88c2b330bc300342cc5fc91df70ca9), [`2992a03`](https://github.com/millionco/react-doctor/commit/2992a03f2ecb029dad5e5c021404adb8b3c548d8), [`443082a`](https://github.com/millionco/react-doctor/commit/443082ae30224a2b004e9aeaa4784582a60d53c0), [`bf470d5`](https://github.com/millionco/react-doctor/commit/bf470d50fedfd03ddf977018a6a1969b565244ce), [`b479d7d`](https://github.com/millionco/react-doctor/commit/b479d7d7771d59c642849e32c5a6c804197a50c6), [`a9a1f40`](https://github.com/millionco/react-doctor/commit/a9a1f40c8b45aae1e1bb29eecfb62588644f0918), [`5dc936e`](https://github.com/millionco/react-doctor/commit/5dc936e111fda0d77bc7a8a36ece3b1ec6b9bf27), [`fb5f881`](https://github.com/millionco/react-doctor/commit/fb5f881e74b5793cf9469d7a31dcda57aa1a5086), [`a8115b8`](https://github.com/millionco/react-doctor/commit/a8115b8257314356820701c4094823bd945d98bf), [`3bc63ea`](https://github.com/millionco/react-doctor/commit/3bc63ea399ee4d8983364fa97416fa27a89a27aa), [`811a2ff`](https://github.com/millionco/react-doctor/commit/811a2ff33a52b7cdce8ab8d6a51cba5ff9d019d8)]:
  - deslop-js@0.9.3
  - oxlint-plugin-react-doctor@0.9.3

## 0.9.2

### Patch Changes

- [#1451](https://github.com/millionco/react-doctor/pull/1451) [`4fbab2d`](https://github.com/millionco/react-doctor/commit/4fbab2ddc8a3e808afe90a291325b4da0f7817ab) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect TanStack Start root documents that omit client scripts and unsafe filesystem containment checks that compare resolved paths with a bare string prefix.

- [#1454](https://github.com/millionco/react-doctor/pull/1454) [`4ebd0a0`](https://github.com/millionco/react-doctor/commit/4ebd0a0706a4014edb62ec5bcfd369bac3a23901) Thanks [@aidenybai](https://github.com/aidenybai)! - Add opt-in diagnostics for auto-scrolling content, decorative radial effects, pulsing status dots, repeated container copy, and shape-assembled illustrations. Improve existing design and copy diagnostics with stricter visibility, cascade, motion, contrast, and structural analysis.

- [#1450](https://github.com/millionco/react-doctor/pull/1450) [`7ee59d3`](https://github.com/millionco/react-doctor/commit/7ee59d3125b28984fa02c0a8c2e6780bbac8e2bb) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect active React Compiler transforms referenced through Node `require.resolve`.

- [#1461](https://github.com/millionco/react-doctor/pull/1461) [`80e89c5`](https://github.com/millionco/react-doctor/commit/80e89c5ff563c88a2cc720afabf924062c103382) Thanks [@skoshx](https://github.com/skoshx)! - Fix a stack overflow in React Compiler project discovery when nested configuration helpers forward same-named parameters or config bindings resolve cyclically.

- [#1445](https://github.com/millionco/react-doctor/pull/1445) [`b1b62db`](https://github.com/millionco/react-doctor/commit/b1b62db71d43b6d34ca5108f5598b9e2f6392f91) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid `jsx-no-undef` false positives for identifiers confirmed by an active `unplugin-auto-import` configuration and its current generated ESLint globals.

- [#1458](https://github.com/millionco/react-doctor/pull/1458) [`1aa6b12`](https://github.com/millionco/react-doctor/commit/1aa6b12fd69c01abfe17b5bb417c2d7ee3cae42e) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect active React Compiler transforms imported recursively from dependency packages.

- [#1443](https://github.com/millionco/react-doctor/pull/1443) [`8534d86`](https://github.com/millionco/react-doctor/commit/8534d864e4f94b90e964d56a4f741cc1596d63db) Thanks [@aidenybai](https://github.com/aidenybai)! - Scan JavaScript in standard inline HTML script blocks, including Three.js code, while preserving HTML file paths and source locations in diagnostics.

- [#1427](https://github.com/millionco/react-doctor/pull/1427) [`5d2f66d`](https://github.com/millionco/react-doctor/commit/5d2f66d055447e3d91b725564e735fb87c25f8d9) Thanks [@aidenybai](https://github.com/aidenybai)! - Add React Native diagnostics for Reanimated 4 migrations, Gorhom Bottom Sheet integration, Expo platform tree shaking, Babel plugin order, and Android release shrinking. Expand recycler support to current Legend List and animated FlashList entrypoints, follow proven same-file renderer indirection, tighten heterogeneous recycler detection, and refresh outdated React Native recommendations.

- Updated dependencies [[`4fbab2d`](https://github.com/millionco/react-doctor/commit/4fbab2ddc8a3e808afe90a291325b4da0f7817ab), [`4ebd0a0`](https://github.com/millionco/react-doctor/commit/4ebd0a0706a4014edb62ec5bcfd369bac3a23901), [`49c5c1e`](https://github.com/millionco/react-doctor/commit/49c5c1e8370ed153bc66bb36142e6e20341ae428), [`846c2df`](https://github.com/millionco/react-doctor/commit/846c2df84465d6ebce31ea894669afc5c28ae01f), [`b1b62db`](https://github.com/millionco/react-doctor/commit/b1b62db71d43b6d34ca5108f5598b9e2f6392f91), [`5d2f66d`](https://github.com/millionco/react-doctor/commit/5d2f66d055447e3d91b725564e735fb87c25f8d9)]:
  - oxlint-plugin-react-doctor@0.9.2
  - deslop-js@0.9.2

## 0.9.1

### Patch Changes

- [#1428](https://github.com/millionco/react-doctor/pull/1428) [`1e67af0`](https://github.com/millionco/react-doctor/commit/1e67af03fec0991aaa9607fdf1b7e8719a63614c) Thanks [@aidenybai](https://github.com/aidenybai)! - Add seven conservative diagnostics for responsive accessible names, reduced-motion content, animation ownership and focus timing, loading-control identity, request error states, and composite-widget feedback. Keep project-wide reduced-motion policy on the existing `require-reduced-motion` diagnostic instead of introducing a duplicate rule.

- [#1437](https://github.com/millionco/react-doctor/pull/1437) [`30369b6`](https://github.com/millionco/react-doctor/commit/30369b6000d2bcb08ec34e07f1486ef1fbe482de) Thanks [@skoshx](https://github.com/skoshx)! - Detect React Compiler from its compatibility runtime so compiler-gated diagnostics stay disabled when configuration lives outside the scanned package.

- [#1434](https://github.com/millionco/react-doctor/pull/1434) [`db9d300`](https://github.com/millionco/react-doctor/commit/db9d30034303d1e1b959441e036df14afc81957d) Thanks [@aidenybai](https://github.com/aidenybai)! - Make every design-tagged rule opt-in during general scans while keeping the focused design command and explicit rule configuration able to enable them.

- Updated dependencies [[`1e67af0`](https://github.com/millionco/react-doctor/commit/1e67af03fec0991aaa9607fdf1b7e8719a63614c), [`707378a`](https://github.com/millionco/react-doctor/commit/707378adbff159480c1182a578f109bc97014624), [`8765ca3`](https://github.com/millionco/react-doctor/commit/8765ca32742e03957957dcc5f12d3c913c46a4bc), [`db9d300`](https://github.com/millionco/react-doctor/commit/db9d30034303d1e1b959441e036df14afc81957d)]:
  - oxlint-plugin-react-doctor@0.9.1
  - deslop-js@0.9.1

## 0.9.0

### Minor Changes

- [#979](https://github.com/millionco/react-doctor/pull/979) [`9155bc0`](https://github.com/millionco/react-doctor/commit/9155bc0bc9c64a2831bc3fe755f75b3e73b5e289) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an experimental Ink TUI at `react-doctor experimental-tui`. It streams diagnostics during the scan, then renders the complete score-sorted report with keyboard navigation, inline code frames, focused fix prompts, and optional agent handoff. Monorepos get interactive project selection and one combined report with project-qualified paths. Ink and React load lazily, so the default static, JSON, and score-only paths are unaffected.

### Patch Changes

- [#1423](https://github.com/millionco/react-doctor/pull/1423) [`3d7ea66`](https://github.com/millionco/react-doctor/commit/3d7ea66c3f45fa55828559fce5cc38e879b9907a) Thanks [@aidenybai](https://github.com/aidenybai)! - Speed up custom Hook and wildcard re-export analysis, and upgrade the Oxc toolchain.

- [#1424](https://github.com/millionco/react-doctor/pull/1424) [`76263ec`](https://github.com/millionco/react-doctor/commit/76263ecc08496003fd7f8e750cc0b044b427a042) Thanks [@aidenybai](https://github.com/aidenybai)! - Add direct Three.js and WebGL diagnostics derived from the React Three Fiber suite, covering hot animation and pointer paths, render-time construction, resource cleanup, device pixel ratio, shadowed point lights, frame delta, instance-buffer and projection updates, WebGPU legacy APIs, TSL uniform branches, and synchronous GPU readbacks. Prevent cyclic config bindings from crashing project discovery.

- Updated dependencies [[`3d7ea66`](https://github.com/millionco/react-doctor/commit/3d7ea66c3f45fa55828559fce5cc38e879b9907a), [`599e30d`](https://github.com/millionco/react-doctor/commit/599e30d9e1ce4a526e5ba28d801452938f5618c0), [`76263ec`](https://github.com/millionco/react-doctor/commit/76263ecc08496003fd7f8e750cc0b044b427a042)]:
  - deslop-js@0.9.0
  - oxlint-plugin-react-doctor@0.9.0

## 0.8.3

### Patch Changes

- [`8d4d5a8`](https://github.com/millionco/react-doctor/commit/8d4d5a82d945a02efec4a4fe033b8851df3b6729) Thanks [@aidenybai](https://github.com/aidenybai)! - Remove extraneous usage copy from the package README.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.8.3
  - deslop-js@0.8.3

## 0.8.2

### Patch Changes

- [#1419](https://github.com/millionco/react-doctor/pull/1419) [`8c4959b`](https://github.com/millionco/react-doctor/commit/8c4959bb7400a6d5f21cc35a8d54d0ed7faf6971) Thanks [@aidenybai](https://github.com/aidenybai)! - Correct false positives and false negatives found by an all-rules 2,000-project parity audit. Tighten project capability detection, browser-target compatibility, React Compiler configuration reachability, Tailwind conflict handling, JSX attribute ordering, accessible-name evidence, server-action provenance, state/effect execution analysis, image and motion evidence, and framework export handling.

- [#1337](https://github.com/millionco/react-doctor/pull/1337) [`0b0b5ac`](https://github.com/millionco/react-doctor/commit/0b0b5ac52301cbfbb5abdffe4d0d9bf673325a94) Thanks [@aidenybai](https://github.com/aidenybai)! - Add deterministic design-quality lint rules spanning motion performance, accessibility, and Tailwind/JSX hygiene.

  Add `react-doctor design [directory]` for a focused UI audit. The command runs the complete design-rule bucket plus other explicitly design-tagged rules, deliberately activates that family's focused opt-in diagnostics, respects explicit per-rule disablements, and skips unrelated analyzers, external lint configuration, custom plugins, and health scoring.

  **Motion**

  - **`motion-create-in-render`** — Motion component factories executed during a component or custom-hook render, including synchronous iteration callbacks. Module scope, event/effect callbacks, and stable React initializers remain valid.
  - **`motion-value-constructor-in-render`** — manual `motionValue()` objects recreated during React render. Recommends `useMotionValue()` while preserving module-scope and explicitly stabilized values.
  - **`motion-use-transform-range-length`** — statically provable `useTransform()` input and output arrays with different lengths. Aliased and namespace imports are resolved; dynamic and spread-backed ranges are skipped.
  - **`motion-keyframe-times-mismatch`** — static Motion keyframe arrays whose transition `times` count does not match the keyframe count, including transition objects nested inside `animate`.
  - **`motion-value-subscription-in-render`** — `.on()` subscriptions attached to proven hook-created Motion values during render. Effect/event subscriptions and `useMotionValueEvent()` remain valid.
  - **`motion-imperative-animation-in-render`** — imperative `animate()` calls, animation-control starts, and Motion-value writes executed during React render. Resolves imported APIs, aliases, and `useAnimate()` tuple bindings while preserving effects, event handlers, deferred callbacks, and userland lookalikes.
  - **`motion-animate-presence-must-outlive-child`** — presence boundaries removed by the same condition as an exit-bearing child, which prevents Motion from observing the child leave. Stable outer boundaries, correctly propagated nested boundaries, and JSX hidden inside uninvoked callbacks remain valid.
  - **`motion-unstable-layout-id-in-iteration`** — repeated literal or index-derived `layoutId` values inside `map()` and `flatMap()` callbacks. Stable item-derived IDs, conditional shared markers, and item-scoped layout groups remain valid.
  - **`motion-layout-on-inline-element`** — proven Motion layout animations attached to an explicitly inline element, where transform-based layout animation cannot take effect. Static inline styles and unvariant Tailwind display utilities are resolved with CSS precedence.
  - **`motion-drag-axis-constraint-mismatch`** — x-axis drags constrained only by vertical bounds, y-axis drags constrained only by horizontal bounds, and statically inverted numeric intervals. Refs, dynamic objects, spreads, and userland lookalikes remain valid.
  - **`waapi-animation-in-render`** — `Element.animate()` calls on proven DOM receivers during component or custom-hook render, including synchronous callbacks and memo initializers. Effects, handlers, deferred work, module scope, and userland methods remain valid.
  - **`web-animation-offsets-valid`** — Web Animations keyframe offsets outside `[0, 1]` or in descending order, across array-form and property-indexed keyframes. Equal, missing, null, dynamic, and spread-backed offsets remain valid.
  - **`no-conflicting-spring-options`** — proven Motion transition objects that combine physics spring controls (`stiffness`, `damping`, or `mass`) with duration controls (`duration` or `bounce`) that Motion ignores. Handles direct and nested transition objects while skipping dynamic and spread-overridden configurations.
  - **`prefer-motion-transform-property`** — opt-in guidance for compositor-critical Motion animations that use individual transform keys instead of one directly accelerated `transform` value. Scope resolution limits findings to actual Motion components.
  - **`pointer-capture-needs-cancel-handler`** — manual intrinsic-element drags that capture their pointer and define move/up handling without a pointer-cancel or lost-capture cleanup path. Requires a proven local `event.currentTarget.setPointerCapture(event.pointerId)` call and skips spreads, custom components, nested callbacks, and uncertain handlers.
  - **`no-unthrottled-scroll-mutation`** — direct animation-style writes or `Element.animate()` calls from an unthrottled native scroll listener. Read-only handlers, small class toggles, non-animation style changes, timer throttles, and unknown emitters remain valid.
  - **`no-unbounded-animation-frame-loop`** — opt-in detection for a self-rescheduling `requestAnimationFrame` callback with no stop gate and no retained request ID.
  - **`no-layout-property-animation`** (extended) — now inspects statically provable Web Animations API keyframes in addition to Motion props.
  - **`no-large-animated-blur`** (extended) — now covers Motion and Web Animations keyframes while no longer misclassifying a static inline blur as animation.
  - **`no-permanent-will-change`** (extended) — now recognizes permanently active static Tailwind `will-change-*` utilities while preserving state-prefixed and scroll-position cases.
  - **`no-global-css-variable-animation`** (narrowed) — reports animated variables only on the document root or body, avoiding false positives for variables deliberately scoped to one element.
  - **`no-transition-all`** (extended) — now also flags the Tailwind `transition-all` class (was inline-`style`-only). Animating every property that changes includes expensive layout properties and instant ones like focus rings; name the properties (`transition-colors`, `transition-transform`).
  - **`no-tailwind-layout-transition`** — Tailwind arbitrary `transition-[width|height|top|left|right|bottom|margin|padding]`, which animates layout properties the browser recomputes every frame. Animate `transform`/`opacity` instead.
  - **`no-ease-in-motion`** — exact inline, Motion, and Tailwind `ease-in` timing that delays the visible response, including transition configuration nested inside static Motion animation targets; preserves `ease-in-out` and dynamic timing values.
  - **`no-long-transition-duration`** (extended) — now covers static Motion transition objects, including nested transition configuration, while preserving perpetual loops, decorative hidden motion, dynamic values, unproven components, and duration values ignored by physics-based springs.
  - **`no-scale-from-zero`** (extended) — now covers inline transform transitions and Tailwind scale transitions in addition to proven Motion components.
  - **`no-excessive-motion-stagger`** — opt-in detection for proven Motion stagger intervals above 80 ms, including `staggerChildren` and scope-resolved `stagger()` calls used by `delayChildren`.
  - **`no-hover-only-reveal`** (extended) — now recognizes statically hidden Motion opacity states revealed by `whileHover` without an equivalent `whileFocus` state, in addition to Tailwind hover utilities.

  **Accessibility**

  - **`no-static-motion-config-never`** — root application Motion policies that permanently opt out of the user's reduced-motion setting. Subtree policies, dynamic user preferences, aliases, development conditionals, spreads, and non-Motion components remain valid.
  - **`no-blocked-paste`** — password, username, and one-time-code inputs whose paste handler definitely prevents the event, while preserving conditional policies, custom controls, spread-owned handlers, and non-authentication confirmation fields.
  - **`no-autoplay-without-muted`** — `<video autoPlay>` / `<audio autoPlay>` missing `muted` (sound-on autoplay is hostile to users and browser-blocked). Skips dynamic `autoPlay`, spreads, and truthy/dynamic `muted`.
  - **`no-uninformative-aria-label`** — an `aria-label` whose value is a content-free element-type word (`"icon"`, `"button"`, `"image"`, `"link"`, …) that tells screen-reader users nothing about the action.
  - **`no-invalid-progress-range`** — statically impossible native and ARIA progress ranges, including nonpositive native maxima, inverted ARIA bounds, and current values outside their declared range. Dynamic values and spread-owned props remain valid.
  - **`role-button-requires-complete-keyboard-activation`** — custom intrinsic elements with `role="button"` whose statically resolved keyboard activation handles Enter or Space but not both. Native buttons, opaque handlers, spreads, and uncertain control flow remain valid.
  - **`no-low-contrast-inline-style`** — computes the real WCAG 2.1 contrast ratio from a co-located inline `color` + `backgroundColor` and flags pairs below 4.5:1 (3:1 for large/bold text). Only fires on opaque, statically-resolvable colors (skips alpha, `var()`, gradients).
  - **`no-broken-image-source`** — intrinsic `<img>` elements with missing, empty, or hash-only static sources; skips dynamic and spread-provided sources.
  - **`no-placeholder-only-field`** — text inputs and textareas that rely on placeholder text without an associated label; recognizes wrapping labels, `htmlFor`, explicit ARIA names, and uncertain spread props.
  - **`no-all-caps-body-text`** — long semantic body passages transformed to uppercase or authored entirely in capitals; short labels and headings remain valid.
  - **`no-tight-body-leading`** — long body copy with a statically proven line-height ratio below 1.3, including precise inline values and Tailwind's tight leading utilities.
  - **`no-crushed-letter-spacing`** — static inline or arbitrary Tailwind tracking below -0.08em on text-bearing elements.
  - **`no-overwide-text-measure`** — explicit body-text widths above 80ch in inline styles or arbitrary Tailwind utilities.
  - **`no-skipped-heading-level`** — opt-in analysis of explicit heading sequences inside static page or article trees, without inferring across component boundaries.
  - **`no-cramped-container-padding`** — text inside an explicitly bounded or colored surface with less than 8px of static padding.
  - **`no-assertive-status`**: flags status regions that use assertive live announcements instead of a deliberate alert.
  - **`no-focusable-content-in-aria-hidden`**: finds statically focusable descendants inside an `aria-hidden` subtree.
  - **`no-multiple-unlabeled-navigation-landmarks`**: finds static JSX trees with multiple unnamed navigation landmarks.
  - **`no-aria-invalid-without-description`**: opt-in detection for invalid controls that do not reference explanatory text.
  - **`details-requires-summary`**: opt-in detection for native disclosure widgets without a first-child summary.
  - **`fieldset-requires-legend`**: opt-in detection for field groups with multiple controls but no direct legend.
  - **`data-table-requires-accessible-name`**: opt-in detection for tables with header cells but no caption or ARIA name.
  - **`no-multiple-main-landmarks`**: finds static JSX trees with multiple main landmarks.
  - **`no-nonresizable-textarea`**: opt-in detection for textareas that disable both resize axes.
  - **`form-control-requires-name`**: opt-in detection for native form controls that cannot contribute a name to form submission.
  - **`no-ungated-tailwind-animation`**: opt-in detection for continuous Tailwind animations without a reduced-motion gate.
  - **`no-transitioned-focus-ring`** — detects Tailwind focus rings or outlines whose box-shadow/outline transition delays visible keyboard focus; color-only hover transitions remain valid.
  - **`aria-braille-equivalent`** — opt-in detection for nonempty braille labels or role descriptions without a provable non-braille accessible equivalent.
  - **`no-aria-hidden-on-body`** — opt-in detection for a statically true `aria-hidden` on the document body.
  - **`no-focusable-content-in-role-text`** — opt-in detection for intrinsic focusable controls whose semantics are flattened by a static `role="text"` ancestor.
  - **`empty-table-header`** — opt-in detection for native or ARIA table headers with no accessible content or explicit name.
  - **`html-xml-lang-mismatch`** — opt-in detection for conflicting static base languages in root `lang` and `xml:lang` declarations.
  - **`no-duplicate-static-id-reference`** — opt-in static-tree detection for duplicated literal IDs used by labels or ARIA ID references.
  - **`iframe-title-unique`** — opt-in static-tree detection for frames whose normalized literal titles are duplicated.
  - **`no-server-side-image-map`** — opt-in detection for statically enabled server-side image maps.
  - **`no-presentation-role-conflict`** — opt-in detection for presentational elements that remain focusable or expose global ARIA state.
  - **`html-no-nested-interactive`** (extended) — now catches statically focusable descendants inside roles whose children become presentational, including controls with a negative `tabIndex`.

  **Design / Tailwind hygiene**

  - **`no-redundant-display-class`** — a display utility matching the element's default (`block` on a `<div>`, `inline` on a `<span>`); skips variant-prefixed and meaningful displays (`flex`, `grid`, `hidden`).
  - **`prefer-truncate-shorthand`** — `overflow-hidden text-ellipsis whitespace-nowrap` collapses to the single `truncate` utility.
  - **`no-full-viewport-width`** — `w-screen` / `w-[100vw]` / inline `100vw`, which overflows horizontally when a scrollbar is visible; prefer `w-full` / `width: 100%`.
  - **`no-svg-currentcolor-with-fill-class`** — `fill="currentColor"` / `stroke="currentColor"` fighting a `fill-*` / `stroke-*` color class (the class silently wins); keep one, or use `fill-current`.
  - **`no-pointer-disabled-enabled-control`** — opt-in detection for enabled native controls that statically disable pointer input through inline styles or an unvariant Tailwind utility. Disabled, inert, hidden, nonfocusable, dynamic, and variant-scoped cases remain valid.
  - **`no-clipped-overlay`** — absolute menus, listboxes, dialogs, and tooltips nested under `overflow-hidden` or `overflow-clip` containers.
  - **`no-nested-card-surface`** — opt-in detection for a complete rounded, bounded card treatment nested inside another card surface.
  - **`no-side-tab-border`** (extended) — also recognizes heavy top or bottom accents on rounded surfaces while preserving square dividers.
  - **`no-oversized-long-heading`** — opt-in detection for sentence-length `<h1>` copy set at an explicit hero display size.
  - **`no-italic-serif-display-heading`** — opt-in detection for oversized headings that combine serif and italic treatments.
  - **`no-repeated-kicker-labels`** — opt-in file-level detection for three or more short uppercase tracked labels immediately preceding headings.
  - **`no-numbered-section-markers`** — opt-in detection for consecutive decorative number labels preceding section headings.
  - **`no-image-hover-transform`** — opt-in detection for images that scale or rotate on hover through static Tailwind utilities.
  - **`no-repeating-gradient-decoration`** — opt-in detection for repeating CSS gradients used as generic surface texture.
  - **`no-hairline-border-wide-shadow`** — opt-in detection for card treatments that combine a one-pixel border with a broad shadow.
  - **`no-icon-tile-heading-stack`** — opt-in detection for repeated card composition built from a colored icon tile followed by a heading.
  - **`no-hero-eyebrow-chip`** — opt-in detection for tracked uppercase eyebrow copy placed immediately before an oversized hero heading.
  - **`no-common-root-font`** — opt-in detection for page roots that explicitly select a commonly reused UI font.
  - **`no-default-warm-page-surface`** — opt-in detection for full-page warm-neutral Tailwind surfaces.
  - **`no-default-purple-page-gradient`** — opt-in detection for full-page purple-to-blue or purple-to-cyan Tailwind gradients.
  - **`no-generic-purple-blue-icon-gradient`** — opt-in detection for compact, rounded purple-to-blue gradient tiles used as generic icons or avatars.
  - **`no-dynamic-tailwind-class-fragment`** — opt-in detection for Tailwind utilities assembled across runtime template interpolations, which the Tailwind source scanner cannot discover as complete class names.
  - **`no-emoji-heading-decoration`** — opt-in detection for decorative emoji embedded in static native heading copy while preserving dynamic content, icon components, and non-product example paths.
  - **`no-inert-pointer-affordance`** — opt-in detection for noninteractive native elements that advertise clickability with `cursor-pointer` but have no local or delegated interaction signal.
  - **`no-repeated-placeholder-navigation`** — opt-in detection for navigation containers that repeat bare `href="#"` destinations while preserving real fragment links and isolated scroll-to-top anchors.
  - **`no-tiny-uppercase-tracked-label`** — opt-in detection for static labels that combine an explicit font size of 11 px or less with uppercase transformation and non-default tracking, while preserving code-like values, dynamic copy, responsive-only styles, and readable sizes.

  Tailwind-specific design detectors now require a detected Tailwind dependency, and JSX-only design detectors require React. The newest visual heuristics also abstain when spreads, custom-component forwarding, later utility precedence, or semantic emoji placement make the verdict uncertain.

  - **`no-flat-page-type-scale`** — opt-in page-level analysis for three or more explicit text sizes compressed into less than a 2× range.
  - **`no-monotonous-page-spacing`** — opt-in page-level analysis for a dominant spacing value repeated across a sufficiently large static sample.
  - **`no-generic-marketing-copy`** — opt-in detection for broad promotional phrases in static page or article copy.
  - **`no-manufactured-contrast-copy`** — opt-in detection for pages that repeatedly frame claims as short artificial contrasts.
  - **`no-decorative-grid-background`** — opt-in detection for layered one-pixel linear gradients that draw a coordinate grid outside data-visualization contexts.
  - **`no-smooth-scroll-without-reduced-motion`**: opt-in detection for smooth-scrolling utilities without a reduced-motion override.
  - **`no-inert-sticky-position`**: opt-in detection for sticky elements without a static inset anchor.
  - **`no-img-without-dimensions`**: opt-in detection for images without intrinsic dimensions or a statically reserved CSS box.
  - **`no-small-form-control-text`**: opt-in detection for native controls with a static font size below 16 px.
  - **`no-undersized-icon-button`**: opt-in detection for icon-only buttons with a provable target below 24 px on either axis.
  - **`no-layout-shifting-interaction-state`**: opt-in detection for interaction utilities that change layout geometry or font metrics.
  - **`no-hover-only-reveal`**: opt-in detection for content revealed on hover without an equivalent keyboard-focus state.
  - **`no-invisible-focus-control`**: opt-in detection for fully transparent native controls whose proxy surface provides no visible keyboard-focus treatment.
  - **`no-fixed-inside-transformed-ancestor`**: opt-in detection for fixed descendants whose static ancestor establishes a containing block.
  - **`no-decorative-blur-orb`** — opt-in detection for empty, absolutely positioned, strongly blurred circular color fields used as generic decoration.
  - **`no-repeated-glass-surfaces`** — opt-in page-level detection for three or more complete translucent, blurred, bordered, and rounded surface treatments.
  - **`no-excessive-pill-treatment`** — opt-in page-level detection for five or more short labels or actions presented as filled or outlined pills.
  - **`no-uniform-feature-card-grid`** — opt-in detection for grids whose direct children all repeat the same complete card, heading, and paragraph composition.
  - **`no-excessive-centered-copy`** — opt-in page-level detection for repeated substantial paragraphs set as centered copy.
  - **`no-full-viewport-centered-hero`** — opt-in detection for structurally simple hero sections that combine full-viewport height, centered layout, and a primary heading.
  - **`no-repeated-emoji-tiles`** — opt-in page-level detection for three or more emoji-only glyphs placed in small, rounded, colored square tiles.
  - **`no-uppercase-mono-label`** — opt-in detection for static short labels that combine monospace, uppercase, and explicit tracking while preserving code elements and dynamic identifiers.
  - **`no-tight-display-tracking`** — opt-in detection for static primary headings using Tailwind's tightest built-in letter spacing.
  - **`no-excessive-card-surfaces`** — opt-in page-level detection for six or more complete card surfaces in a static page tree.
  - **`no-repeated-section-shells`** — opt-in detection for pages that repeat the same large vertical section padding and centered max-width wrapper structure at least three times.
  - **`no-pure-black-shadow`** — opt-in detection for visible inline or Tailwind shadows colored with opaque or translucent pure black.
  - **`no-decorative-pulse`** — opt-in detection for stable text that pulses continuously outside a proven loading or progress state.
  - **`no-excessive-font-families`** — opt-in page-level detection for four or more literal font families while preserving tokenized font variables.
  - **`no-fake-browser-chrome`** — opt-in detection for framed previews that recreate empty red, yellow, and green browser controls as decoration.
  - **`no-overloaded-hover-state`** — opt-in detection for a single hover state that stacks three or more effect families such as motion, color, shadow, opacity, or filters.
  - **`no-placeholder-persona-copy`** — opt-in detection for generic sample identities rendered in top-level page copy.
  - **`no-repeated-hover-scale`** — opt-in page-level detection for the same hover scale repeated on at least three elements within one static page root.
  - **`no-tight-all-caps-heading`** — opt-in detection for long all-caps headings with a statically proven line-height below 1.0.
  - **`prefer-tabular-numeric-data`** — opt-in detection for dynamically formatted numeric table cells without inherited tabular or monospace figures.
  - **`require-autoplay-video-poster`** — opt-in detection for statically autoplaying intrinsic videos without a poster frame.
  - **`no-empty-card-shell`** — opt-in detection for empty elements styled as complete card surfaces.
  - **`no-mixed-icon-libraries`** — opt-in file-level detection for JSX that mixes imports from multiple icon-system families.
  - **`no-pill-navigation-count`** — opt-in detection for bare numeric navigation counts styled as generic pills instead of semantic badges.
  - **`no-redundant-title-tooltip`** — opt-in detection for `title` text that merely repeats an element's visible static label.
  - **`no-symmetric-text-button-padding`** — opt-in detection for text buttons whose static Tailwind padding is symmetric on both axes.
  - **`no-uppercase-tracked-navigation-label`** — opt-in detection for static navigation labels combining uppercase and expanded tracking.
  - **`require-scale-reveal-transform-origin`** — opt-in detection for proven Motion reveal elements that animate scale without a static transform origin.
  - **`no-gradient-text`** (extended) — now recognizes Tailwind v4 linear, radial, conic, numeric-angle, and arbitrary gradient background utilities without combining utilities across variants.
  - **`design-no-three-period-ellipsis`** (extended) — now checks static placeholders, titles, alternative text, and ARIA labels in addition to JSX text.
  - **`design-no-vague-button-label`** (narrowed) — preserves conventional Continue navigation when the same form proves a Back or Previous action.
  - **`design-no-em-dash-in-jsx-text`** (narrowed) — skips files in conventional long-form documentation, article, blog, content, and post paths.
  - **`no-cramped-container-padding`** (narrowed) — no longer treats a one-sided table or layout divider as a closed container around text.

  **Render lifecycle**

  - **`no-create-object-url-in-render`** — detects global `URL.createObjectURL()` calls in component or custom-hook render, including memo and state initializers, where discarded renders can leak disposable browser resources.

  **HTML and component contracts**

  - **`html-no-nested-form`**: finds statically nested native forms, which HTML parsing and submission do not support.
  - **`html-label-has-single-control`**: finds labels that statically contain more than one labelable control.
  - **`motion-animate-presence-requires-key`**: requires keys on direct static children of proven Motion `AnimatePresence` components.
  - **`motion-animate-presence-wait-single-child`**: finds `mode="wait"` instances with multiple direct static children.
  - **`no-mixed-srcset-descriptors`**: finds `srcSet` candidates that mix width and pixel-density descriptor modes.
  - **`shadcn-tabs-trigger-requires-list`**: opt-in detection for proven shadcn-style tab triggers outside a corresponding tab list.
  - **`no-srcset-without-sizes`**: requires `sizes` when an intrinsic image uses width descriptors in a static `srcSet`.

  **Metadata**

  - **`nextjs-metadata-url-consistency`** — statically provable disagreement between a Next.js page's canonical URL and `openGraph.url`, with normalization for equivalent trailing slashes and no claims about dynamic or inherited values.

  **Tailwind canonicalization** (distilled from ui.sh's canonicalize-tailwind guidance)

  - **`no-deprecated-tailwind-class`** — Tailwind v4 renamed/removed `bg-gradient-*` → `bg-linear-*`, `flex-shrink-*` → `shrink-*`, `flex-grow-*` → `grow-*`, `overflow-ellipsis` → `text-ellipsis`. Gated on a new `tailwind:4` capability so v3 projects are unaffected.
  - **`no-arbitrary-px-font-size`** — `text-[13px]` doesn't scale with the user's root font size; use rem (`text-[0.8125rem]`). Pixels stay fine for `border-*`/`outline-*`.
  - **`prefer-dvh-over-vh`** — `h-screen`/`min-h-screen`/`h-[100vh]` overflow under mobile browser chrome; prefer `dvh` (`h-dvh`/`min-h-dvh`). Gated on `tailwind:3.4`.

  Also adds a `tailwind:4` project capability to `@react-doctor/core` for version-gated Tailwind rules.

  React Compiler detection now recognizes the Vite 6 `reactCompilerPreset()` integration, the supported JavaScript, TypeScript, CommonJS, and ESM Babel configuration filenames, and the official Rsbuild and Rspack `reactCompiler` configuration. This keeps compiler-redundant diagnostics disabled when those integrations are active without changing the JSON report shape.

  Large-corpus validation keeps the highest-noise visual heuristics (`no-arbitrary-px-font-size`, `no-cramped-container-padding`, `no-full-viewport-width`, and `prefer-motion-transform-property`) in the focused design scan instead of the general scan. It also avoids diagnostics for responsive navigation variants and opaque navigation wrappers, translated fragment content, custom label components, display-sized paragraphs, test image mocks, imperatively sourced image refs, non-production placeholder fields, link-named editor actions, image boxes controlled by unresolved CSS, card-styled controls and code blocks, and terminal-style technical labels.

- [#1403](https://github.com/millionco/react-doctor/pull/1403) [`3598138`](https://github.com/millionco/react-doctor/commit/3598138c7bdd55dac55bf17bc72ccfef1e4c2efd) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix false positives in React Hooks, server action authentication, server prop deduplication, MDX execution risk, public debug artifact, secret fallback, and React Native Babel preset diagnostics. Detect server actions exported through later named or default exports, and gate the legacy Metro preset diagnostic on React Native version and actual package resolution.

- [#1402](https://github.com/millionco/react-doctor/pull/1402) [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1) Thanks [@aidenybai](https://github.com/aidenybai)! - Add library-version capabilities, cross-file resolution, cache fingerprinting, shared rule-analysis utilities, and mock-fixture filename recognition.

- [#1411](https://github.com/millionco/react-doctor/pull/1411) [`f5f13b8`](https://github.com/millionco/react-doctor/commit/f5f13b877ab2096312e60d5b3413fc3bcf35f428) Thanks [@aidenybai](https://github.com/aidenybai)! - Add 38 React Router diagnostics with installed-version, Framework/Data mode, and package-boundary gating.

- [#1381](https://github.com/millionco/react-doctor/pull/1381) [`f5f6a79`](https://github.com/millionco/react-doctor/commit/f5f6a79ba247128ae48493cd58bbca9c1e16c1ff) Thanks [@aidenybai](https://github.com/aidenybai)! - Treat set-state-in-effect as advisory render guidance instead of a compiler bailout

- [#1376](https://github.com/millionco/react-doctor/pull/1376) [`1839566`](https://github.com/millionco/react-doctor/commit/18395664810b9e08d024f4b679d7ab2089b05b7e) Thanks [@aidenybai](https://github.com/aidenybai)! - Match baseline diagnostics by rule, message, and normalized source evidence, using side-aware Git snapshots and parser-proven handler forwarding so unchanged findings can move safely while changed or additional findings remain reportable.

- Updated dependencies [[`5b468f8`](https://github.com/millionco/react-doctor/commit/5b468f8a929cd210c93d015f1ba9cb9987e1d7b5), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`b4556e3`](https://github.com/millionco/react-doctor/commit/b4556e31d8804e4c8442ae6a5f198373b94fd378), [`7eca0ee`](https://github.com/millionco/react-doctor/commit/7eca0eebf94abba3e79143cbc08c03bd1da38b1c), [`82c4a12`](https://github.com/millionco/react-doctor/commit/82c4a125c538fd1fd5982c459154fc19388d6ed4), [`f4aa821`](https://github.com/millionco/react-doctor/commit/f4aa8214bfac4b52c5613f25bbad29e68cbeb28d), [`5332cb6`](https://github.com/millionco/react-doctor/commit/5332cb66cf73086cb8c53cbbdbb379d74e5a2e24), [`8c4959b`](https://github.com/millionco/react-doctor/commit/8c4959bb7400a6d5f21cc35a8d54d0ed7faf6971), [`0b0b5ac`](https://github.com/millionco/react-doctor/commit/0b0b5ac52301cbfbb5abdffe4d0d9bf673325a94), [`284b4e4`](https://github.com/millionco/react-doctor/commit/284b4e4e93da7b9ed72f2cbddd72c378737aa0a1), [`6fcd9c9`](https://github.com/millionco/react-doctor/commit/6fcd9c957671b5b7d0b9657260ea1706f73869e2), [`21221c2`](https://github.com/millionco/react-doctor/commit/21221c2d4bc1b9448a32928a582c34ef088236c8), [`fc1b3a3`](https://github.com/millionco/react-doctor/commit/fc1b3a3984e5993c1eb25478cf1c154d3d4ceddc), [`26b4a0c`](https://github.com/millionco/react-doctor/commit/26b4a0ceb1da349ea61073a78f12723e4336c2dc), [`61bf03e`](https://github.com/millionco/react-doctor/commit/61bf03eedcc602b2e21c45e1a5f2e3f012c7201c), [`af33723`](https://github.com/millionco/react-doctor/commit/af337232873fa5c96ec69fac453868f14a9be071), [`8e5ae45`](https://github.com/millionco/react-doctor/commit/8e5ae45dd3e93e6df263b37d0179403da5a9a170), [`3598138`](https://github.com/millionco/react-doctor/commit/3598138c7bdd55dac55bf17bc72ccfef1e4c2efd), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`f5f13b8`](https://github.com/millionco/react-doctor/commit/f5f13b877ab2096312e60d5b3413fc3bcf35f428), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`f5f6a79`](https://github.com/millionco/react-doctor/commit/f5f6a79ba247128ae48493cd58bbca9c1e16c1ff), [`d970055`](https://github.com/millionco/react-doctor/commit/d9700556d14a2c48e644512e70c5affe703cba2a), [`b852961`](https://github.com/millionco/react-doctor/commit/b8529619bdb06251314dd398c650207732ab5024), [`e6a1557`](https://github.com/millionco/react-doctor/commit/e6a155763ee4a1dd23be6dd60e4beecaf7182ae0), [`fe241a9`](https://github.com/millionco/react-doctor/commit/fe241a9723c12673f40d6e3ab42a1fa32e1238b2), [`a4eaedd`](https://github.com/millionco/react-doctor/commit/a4eaeddefecba43688c61edaad3452621ceb73de), [`a667b45`](https://github.com/millionco/react-doctor/commit/a667b4590700c052124994d73ae1aac202655cf0), [`c9f2c4b`](https://github.com/millionco/react-doctor/commit/c9f2c4be53a64dc99bbd2f83ae4e563557add007), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`5774353`](https://github.com/millionco/react-doctor/commit/57743539079f8a8c49fe9d2119822b27603e3a04), [`a2f9bf4`](https://github.com/millionco/react-doctor/commit/a2f9bf42c0dbc012dab41938008d90c0bd2dc77f), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1)]:
  - oxlint-plugin-react-doctor@0.8.2
  - deslop-js@0.8.2

## 0.8.1

### Patch Changes

- [#1377](https://github.com/millionco/react-doctor/pull/1377) [`eb2d687`](https://github.com/millionco/react-doctor/commit/eb2d687503168b06bdda4737b9d3b443527bddf4) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve production routes named test or tests in scoring and CI, and add file-context controls for restoring test or story diagnostics.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.8.1
  - deslop-js@0.8.1

## 0.8.0

### Minor Changes

- [#1326](https://github.com/millionco/react-doctor/pull/1326) [`2450582`](https://github.com/millionco/react-doctor/commit/2450582318b34654a2128832f2187af207187dfa) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep diagnostics from test and story files visible in raw output while excluding them from the production-health score and CI gate by default. Existing per-surface rule, category, and tag includes can opt individual findings back in.

### Patch Changes

- [#1302](https://github.com/millionco/react-doctor/pull/1302) [`f3f73ec`](https://github.com/millionco/react-doctor/commit/f3f73eceb6d96090db00fb1abfa81619163a5875) Thanks [@aidenybai](https://github.com/aidenybai)! - Require React Compiler transform evidence before enabling transform-only diagnostics while preserving compatibility lint rules.

- [#1372](https://github.com/millionco/react-doctor/pull/1372) [`842a55f`](https://github.com/millionco/react-doctor/commit/842a55fb6afcae60a3f4adccde13a6f7c40a3ea5) Thanks [@aidenybai](https://github.com/aidenybai)! - Ignore user-configured external Git diff renderers when computing changed files and line ranges.

- [#1370](https://github.com/millionco/react-doctor/pull/1370) [`2979a9b`](https://github.com/millionco/react-doctor/commit/2979a9bc1b1f18c685bafe6d92edb20b4b1a8707) Thanks [@aidenybai](https://github.com/aidenybai)! - Exclude untracked TypeScript emit output from the scan: a .js file is dropped only when a complete untracked emit quartet (.js, .js.map, .d.ts, .d.ts.map) with exact source-map targets and matching sourceMappingURL references proves it duplicates a tracked same-stem .ts/.tsx source. Tracked JavaScript files and incomplete or mismatched output sets are still scanned.

- [#1374](https://github.com/millionco/react-doctor/pull/1374) [`51ecd7b`](https://github.com/millionco/react-doctor/commit/51ecd7b5df75ec50bb72bfdc2b54fb8508c8417a) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve scrubbed diagnostic file paths in hosted score requests so scoring can distinguish findings without transmitting home-directory identities or embedded secrets.

- [#1305](https://github.com/millionco/react-doctor/pull/1305) [`10dd2ba`](https://github.com/millionco/react-doctor/commit/10dd2bacfc963d97e0698f2a23f4b7e2e87282fd) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve `react-hooks-js/error-boundaries` as a Bugs diagnostic about uncaught child render failures instead of rewriting it as a React Compiler performance bailout.

- Updated dependencies [[`cf7ada5`](https://github.com/millionco/react-doctor/commit/cf7ada5839156399e054b8e47bba1d54122f75b8), [`ac392cb`](https://github.com/millionco/react-doctor/commit/ac392cbbc02e77d7e62aa30d34ed6985860b394c), [`b30fb80`](https://github.com/millionco/react-doctor/commit/b30fb80a6d96de3a4d4c7f5d12cebb9acc5474a8), [`0ff57fa`](https://github.com/millionco/react-doctor/commit/0ff57fa57c6f81330f804d9ca94cab3139c20545), [`b2f3c9c`](https://github.com/millionco/react-doctor/commit/b2f3c9c463f5f04dd6d7c2d09621ff9edcc7144f), [`9aa98b9`](https://github.com/millionco/react-doctor/commit/9aa98b94e301f4038a1b6cf85301f6fe872d4d8a), [`44d3ad8`](https://github.com/millionco/react-doctor/commit/44d3ad879d28ea47248a8060485ee9d08e8b0c89), [`3c90f14`](https://github.com/millionco/react-doctor/commit/3c90f14c906778515fabab8615117ce5770b6ae2), [`f563205`](https://github.com/millionco/react-doctor/commit/f563205ee092aa93202964c05ff739c00ba74541), [`7eb7428`](https://github.com/millionco/react-doctor/commit/7eb74283d0ede1749c24f7b21818ac3a7ddcbfc7), [`f59ec54`](https://github.com/millionco/react-doctor/commit/f59ec540c751078decf4599ad52046c97c217ca2), [`a86b5b0`](https://github.com/millionco/react-doctor/commit/a86b5b0e9571e120fd38e3ebffcd0c78a3d458d7), [`d7d38d7`](https://github.com/millionco/react-doctor/commit/d7d38d7c881d8b6d31728fbed28a0ee5974bc818), [`52fc179`](https://github.com/millionco/react-doctor/commit/52fc179e82afbb43f5d562e0c81c2a4def638e94), [`1adf327`](https://github.com/millionco/react-doctor/commit/1adf3278df268d752a6eb3f40c62ebd7e8d84004), [`194cc06`](https://github.com/millionco/react-doctor/commit/194cc06e8c83decb1be71fecb9124009f5b8a837), [`c88a39a`](https://github.com/millionco/react-doctor/commit/c88a39a936c2c96dfd282d3ac74f9264dcd68fea), [`3e6dcfc`](https://github.com/millionco/react-doctor/commit/3e6dcfc21712a8cdb7a43ac63c0ed466039852e1), [`be6d64b`](https://github.com/millionco/react-doctor/commit/be6d64b466596e40a4ee1233b9c6f260944c4286), [`0fbf728`](https://github.com/millionco/react-doctor/commit/0fbf728ec1d6cc70f55d70cea431081b641726e7), [`30e0ff0`](https://github.com/millionco/react-doctor/commit/30e0ff015e974bc9cc5ad22988fb4da1d0884e01), [`11388bf`](https://github.com/millionco/react-doctor/commit/11388bfe2dd82851e46970ffea05d2a87a8fdf29), [`71892af`](https://github.com/millionco/react-doctor/commit/71892afc4651f9354baeb645a0fb77693fbf6f92), [`81da42b`](https://github.com/millionco/react-doctor/commit/81da42bc05a6097d6fd5c4d34afe6c87dc935917), [`e5d5753`](https://github.com/millionco/react-doctor/commit/e5d57534a7bd4b3a42f9f9cc5cb7c3e4f82ee7d2), [`66a1db8`](https://github.com/millionco/react-doctor/commit/66a1db84f4925b2bd919960af6e02b9f66dfaf1a), [`b392093`](https://github.com/millionco/react-doctor/commit/b3920938da9f8d3badbffca0f972f0b583c19a86), [`6c5c91b`](https://github.com/millionco/react-doctor/commit/6c5c91b68c7e089b0dcd7a269a44b8052f846888), [`d8a20e0`](https://github.com/millionco/react-doctor/commit/d8a20e0de7f3707ff9fca132a59f429384d5cc7a), [`f441f59`](https://github.com/millionco/react-doctor/commit/f441f598bb172a92a70c4f425934949042427a51), [`174955c`](https://github.com/millionco/react-doctor/commit/174955c25558a45dc3c8667c6efebb1af16ba8b4), [`bd3655c`](https://github.com/millionco/react-doctor/commit/bd3655c13d25fd43a9946a98a3643235d72ac55d), [`db5fe10`](https://github.com/millionco/react-doctor/commit/db5fe10229150da08d83f808809bbcd1c640351c), [`c1e75f0`](https://github.com/millionco/react-doctor/commit/c1e75f06bab2042469f9e61a23de5efef2b6fbb6), [`796a56d`](https://github.com/millionco/react-doctor/commit/796a56d4f9f86d451568218dd28c1f4edd11ef98), [`558118c`](https://github.com/millionco/react-doctor/commit/558118ca1fe556a2d563b8208d33fe9cd1a65e3d), [`d4db626`](https://github.com/millionco/react-doctor/commit/d4db626555cf2b9eb19e2824ca21a08a37fde631), [`a16e452`](https://github.com/millionco/react-doctor/commit/a16e452648eda8a2c05504219d1af66fd428dbf8), [`d3f54c4`](https://github.com/millionco/react-doctor/commit/d3f54c4c1ddbdd4bf0472c8e74e2c0dccc692a5a), [`e5a5f73`](https://github.com/millionco/react-doctor/commit/e5a5f736992f42f67eaf01db056180eb8ed319cb), [`6325f9c`](https://github.com/millionco/react-doctor/commit/6325f9cea5bef7ae66860835e4251250c522055b), [`e86bc57`](https://github.com/millionco/react-doctor/commit/e86bc57911b836e07227aa213b40130136ae423d), [`4f3848b`](https://github.com/millionco/react-doctor/commit/4f3848b0019590ef38d74e09296059ea6fbc5292), [`093619c`](https://github.com/millionco/react-doctor/commit/093619c3d8a9990586af270c00ed267b027506b4), [`21827da`](https://github.com/millionco/react-doctor/commit/21827da9079291ffdec247a907ff16b796912e95), [`12e9592`](https://github.com/millionco/react-doctor/commit/12e9592da8a7b95c3726ca439c334be7ab2f7ab8), [`c7f61cd`](https://github.com/millionco/react-doctor/commit/c7f61cd4f53fd864bc3299b7f2e359f161aae522), [`95f9937`](https://github.com/millionco/react-doctor/commit/95f99372c0498cc48a3c8829b63511518bf26085), [`0f11de1`](https://github.com/millionco/react-doctor/commit/0f11de18bd9ab6e02019b2e49ac7e19f1216135b), [`1b86dae`](https://github.com/millionco/react-doctor/commit/1b86dae52c98d58e79ece863eee616008b0e0612), [`1a30f2c`](https://github.com/millionco/react-doctor/commit/1a30f2caac12f1678243cb8733dd7bc1b598a9da), [`9e55e1f`](https://github.com/millionco/react-doctor/commit/9e55e1f83f3668e4fc39c8e158984f7976e5c12d), [`c41f271`](https://github.com/millionco/react-doctor/commit/c41f271c3124d5f64cc7149195e93c4ed97fb6a6), [`7e6cdf9`](https://github.com/millionco/react-doctor/commit/7e6cdf920b972a035cc7c5fd405049dbc060ed57), [`544356c`](https://github.com/millionco/react-doctor/commit/544356cb0edcc7240f0268dcc6279fa06dab19ee), [`cc96f47`](https://github.com/millionco/react-doctor/commit/cc96f473248c63e6c058827fc688579ee33aeb5e), [`5f3ba37`](https://github.com/millionco/react-doctor/commit/5f3ba376289fa07ab9e44c649eb290a967009536), [`cf9acf2`](https://github.com/millionco/react-doctor/commit/cf9acf26c22fde1a0a7874efdf598a78b94c4808), [`f94d7b1`](https://github.com/millionco/react-doctor/commit/f94d7b189b5b143c556209a67958556fed53875a), [`c245b9d`](https://github.com/millionco/react-doctor/commit/c245b9d05d7d0c48dc33891b037da21386061955), [`ef328c4`](https://github.com/millionco/react-doctor/commit/ef328c457115ff5e352e7016330b0c6a51386589), [`b51022f`](https://github.com/millionco/react-doctor/commit/b51022f8e055ee0db07cce63b6d6e8cf795c4ba5), [`21043e0`](https://github.com/millionco/react-doctor/commit/21043e024e77e65f0df5122d4330b7c759f0187e), [`418e0b2`](https://github.com/millionco/react-doctor/commit/418e0b210de5cb2c628baeda6704294b4c3b5b13), [`b76aef7`](https://github.com/millionco/react-doctor/commit/b76aef71635c85260fa76c4ab4d02830077a06f3), [`61111f1`](https://github.com/millionco/react-doctor/commit/61111f192a52e8c296b3b0ec7201e4ce3f4b84ae), [`c8a2918`](https://github.com/millionco/react-doctor/commit/c8a29185a03737dea64839d1a8063fbb8b892d79), [`8835214`](https://github.com/millionco/react-doctor/commit/88352149101497bbac80dfef98e07e1f2e6b7747), [`2ba83c3`](https://github.com/millionco/react-doctor/commit/2ba83c3201e364939c76187be2725ed0bbf9daa5)]:
  - oxlint-plugin-react-doctor@0.8.0
  - deslop-js@0.8.0

## 0.7.9

### Patch Changes

- Updated dependencies [[`9256423`](https://github.com/millionco/react-doctor/commit/9256423342c830e41a2ab71d940e1306b91de91e), [`4829841`](https://github.com/millionco/react-doctor/commit/4829841a4d4a77e64b7fd22faee4446ba2ff955d)]:
  - oxlint-plugin-react-doctor@0.7.9
  - deslop-js@0.7.9

## 0.7.8

### Patch Changes

- [#1238](https://github.com/millionco/react-doctor/pull/1238) [`ed3e941`](https://github.com/millionco/react-doctor/commit/ed3e9411a1876348239032c78c289cded953b05b) Thanks [@aidenybai](https://github.com/aidenybai)! - Require executable motion-library usage and semantic reduced-motion handling before reporting the project-level accessibility diagnostic.

- [#1257](https://github.com/millionco/react-doctor/pull/1257) [`e632f8a`](https://github.com/millionco/react-doctor/commit/e632f8a6c4d5a9ba1eddfb5a01d5dd0d109cce22) Thanks [@aidenybai](https://github.com/aidenybai)! - Give same-site diagnostics distinct deterministic occurrence IDs in JSON reports and editor actions.

- Updated dependencies [[`4a73399`](https://github.com/millionco/react-doctor/commit/4a73399f529580b18546df6addee71b53982f30c), [`760a3b0`](https://github.com/millionco/react-doctor/commit/760a3b009eb445dc3234c923f2ae33e0441f0e60), [`af58965`](https://github.com/millionco/react-doctor/commit/af58965a7233b5b66283ad35b3a651435f1e0de9), [`ed241c3`](https://github.com/millionco/react-doctor/commit/ed241c35e66b6b3759f49390ddcdcf92dcee1921), [`4190897`](https://github.com/millionco/react-doctor/commit/41908971fdb67be57afe862b0717f79f810bc5cf), [`4fce1c1`](https://github.com/millionco/react-doctor/commit/4fce1c1bff8af9adb66edad3ee66c25c20c5bd1e), [`c79c897`](https://github.com/millionco/react-doctor/commit/c79c897ec6128a3155ae23d10dda3f77e28683a5), [`517f87a`](https://github.com/millionco/react-doctor/commit/517f87a19f50893c4c19e79e6cdb37be12e71f01), [`ec144d9`](https://github.com/millionco/react-doctor/commit/ec144d99c9fb45698250b5ec47edbe1305cbfdbc), [`afed801`](https://github.com/millionco/react-doctor/commit/afed80154512c3fc4d55f3fe5c01bbc38afae627), [`9c612c5`](https://github.com/millionco/react-doctor/commit/9c612c57e4da1d48a489a6b9dcbbc532126904a0), [`9fab4fc`](https://github.com/millionco/react-doctor/commit/9fab4fc77e24d17079815edd0b2590615822ef6a), [`04c7e36`](https://github.com/millionco/react-doctor/commit/04c7e36b28b57ae4973662637946485504bc30af), [`165a6cb`](https://github.com/millionco/react-doctor/commit/165a6cbd9c454f1eaff4f353f063503c808bd634), [`287dff7`](https://github.com/millionco/react-doctor/commit/287dff742b8d90274ce6ff2298daeee8e7441bcd), [`9fc93f8`](https://github.com/millionco/react-doctor/commit/9fc93f865c7ef2638bfa802f0544256fd5fc85e5), [`43327b5`](https://github.com/millionco/react-doctor/commit/43327b535c90fa29a266dc0627030f1b6e6cb925), [`30b7eeb`](https://github.com/millionco/react-doctor/commit/30b7eebaeb1344b342ee2d59413cd5ef6e213f7a), [`89dbf08`](https://github.com/millionco/react-doctor/commit/89dbf08d76beeb93d3959d7ea2e2d4a77cdd5c3d), [`12e7193`](https://github.com/millionco/react-doctor/commit/12e719358046afde6294b5b620e735f8993ec56a), [`fbc804e`](https://github.com/millionco/react-doctor/commit/fbc804e6768b292b63fe6d8c249469e32d8b8899), [`046329c`](https://github.com/millionco/react-doctor/commit/046329caf3fdf99924e4b97ffe7b71106922787c), [`79abd71`](https://github.com/millionco/react-doctor/commit/79abd7177928fc79a91706cc2866b8097c7cd09c), [`a468589`](https://github.com/millionco/react-doctor/commit/a4685891b8ee768176741a74eb7db2f4d0724bdc)]:
  - oxlint-plugin-react-doctor@0.7.8
  - deslop-js@0.7.8

## 0.7.7

### Patch Changes

- [#1186](https://github.com/millionco/react-doctor/pull/1186) [`0a8d30b`](https://github.com/millionco/react-doctor/commit/0a8d30b6df0a6b8336cee7ea1e30a18441a1780a) Thanks [@aidenybai](https://github.com/aidenybai)! - Add `--include-untracked` to fold ordinary (non-ignored) untracked files into the `files`, `changed`, and `lines` scopes. Off by default, so the existing scopes are unchanged; Git ignore rules are always respected. The flag requires one of those working-tree scopes — it errors when no scope (or `--scope full`/`--staged`) is set.

- [#1173](https://github.com/millionco/react-doctor/pull/1173) [`eb09902`](https://github.com/millionco/react-doctor/commit/eb09902290462cbffa254fb2e9abcb817a33a05e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize React dependencies in UTF-8 BOM-prefixed package manifests.

- [#1165](https://github.com/millionco/react-doctor/pull/1165) [`82e10cd`](https://github.com/millionco/react-doctor/commit/82e10cdc5c897069fa0fed0d124376d831109e48) Thanks [@aidenybai](https://github.com/aidenybai)! - Prevent CLI and editor caches from replaying diagnostics after equal-metadata content changes.

- [#1168](https://github.com/millionco/react-doctor/pull/1168) [`e026a23`](https://github.com/millionco/react-doctor/commit/e026a23c30265c84847d8deb9a08db9da6d8559b) Thanks [@aidenybai](https://github.com/aidenybai)! - Scan supported non-JSX JavaScript and TypeScript modules in partial and explicit-path scans.

- [#1187](https://github.com/millionco/react-doctor/pull/1187) [`1fa3a20`](https://github.com/millionco/react-doctor/commit/1fa3a209072f9d59889eead4de507f631ebcc4ea) Thanks [@aidenybai](https://github.com/aidenybai)! - Reject staged scans when configuration differs between the Git index and worktree, preventing mixed-snapshot false positives and false negatives.

- [#1200](https://github.com/millionco/react-doctor/pull/1200) [`9c3c38f`](https://github.com/millionco/react-doctor/commit/9c3c38fd6e84d8d8d48269603246b1dcb95d3d5c) Thanks [@aidenybai](https://github.com/aidenybai)! - Report one actionable conditional Hook violation when React Doctor and React Compiler flag the same source location, while preserving either finding when the other is suppressed. Overlapping derived-state findings now collapse to the most specific rule even when a severity override makes their severities differ, and the surviving diagnostic carries the highest severity of the collapsed pair. The sidecar lint cache schema version is bumped so previously cached winner-only diagnostic sets are re-linted instead of replayed.

- [#1185](https://github.com/millionco/react-doctor/pull/1185) [`115fccf`](https://github.com/millionco/react-doctor/commit/115fccf2666bd78a4d7de332a9ce8599ed4f0373) Thanks [@aidenybai](https://github.com/aidenybai)! - Exit nonzero when the lint pass hard-fails (a configured plugin or engine failure) instead of silently reporting a clean scan. Routine code-less diagnostics (unparseable files, unused-directive warnings) no longer reject the whole lint pass, fail-open degradations (`--no-lint`, `--max-duration` truncation, supply-chain/security skips) stay advisory, and `--blocking none` keeps the scan advisory.

- [#1171](https://github.com/millionco/react-doctor/pull/1171) [`f215ace`](https://github.com/millionco/react-doctor/commit/f215aced22c1bb733662e809dd4b437699b2715b) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep diagnostics whose multiline source spans intersect changed lines in line-scoped scans.

- Updated dependencies [[`c1916d5`](https://github.com/millionco/react-doctor/commit/c1916d577d90df5a6587e8a98f28bb1b12168554), [`8528def`](https://github.com/millionco/react-doctor/commit/8528deff881314adaf72bb17da1f1dabdcf58b5c), [`a01249a`](https://github.com/millionco/react-doctor/commit/a01249aa37f9ac4b693c1d8d162b58463b10d250), [`dfd47a7`](https://github.com/millionco/react-doctor/commit/dfd47a75a29f36df2b6799d57ef9695a7174b3f6), [`0150fc9`](https://github.com/millionco/react-doctor/commit/0150fc901cd5d85c5631e975510d51e48372bdde), [`4fb3694`](https://github.com/millionco/react-doctor/commit/4fb3694e186db0287cc0d49f72a44a38ad63a26e), [`da3a6e0`](https://github.com/millionco/react-doctor/commit/da3a6e019141ee9c598a661c07171591f7db5f55), [`a8cd24e`](https://github.com/millionco/react-doctor/commit/a8cd24e2fedbd6c9697266b09e92e9b685d07abf), [`778f1a2`](https://github.com/millionco/react-doctor/commit/778f1a2cc4a2be3863e79236db143677ae4192e1), [`5699529`](https://github.com/millionco/react-doctor/commit/5699529155f3735a2d75c56715d3edeb88e791f8), [`55cebeb`](https://github.com/millionco/react-doctor/commit/55cebebfd98eeb4cfb9f30f1b2bd137521d620dc), [`37c53d6`](https://github.com/millionco/react-doctor/commit/37c53d6ebf607a9b3942314cdc13700a876cefcc), [`8ee2977`](https://github.com/millionco/react-doctor/commit/8ee2977e174f0b1dd46554eea785cba853ff2207), [`c5a06bd`](https://github.com/millionco/react-doctor/commit/c5a06bd8c0d5ade974549326b9131fa9b6ae8e6e), [`1f14fa1`](https://github.com/millionco/react-doctor/commit/1f14fa1bf33530e46e900780d606d246c71da8b0), [`0d11bd5`](https://github.com/millionco/react-doctor/commit/0d11bd54717cc61fff2341eb0a3b1d25d4f645ad), [`d674163`](https://github.com/millionco/react-doctor/commit/d6741631233fe3622ff165740f1c260635abfa18), [`5fdc445`](https://github.com/millionco/react-doctor/commit/5fdc445783c626605b293283a2dd709c00575d83), [`64950ba`](https://github.com/millionco/react-doctor/commit/64950ba2879e7ccd11ee1a6599d1474992c22558), [`4753290`](https://github.com/millionco/react-doctor/commit/4753290a1ce3d1aadbe8fec11a7296fd575e9350), [`c6f996e`](https://github.com/millionco/react-doctor/commit/c6f996ec0183f34bff7fd99593028c15d91f0634), [`1d7b6e2`](https://github.com/millionco/react-doctor/commit/1d7b6e2887c8478df738d21e1422daac51ffb334), [`8c9a6c4`](https://github.com/millionco/react-doctor/commit/8c9a6c49ab09beabaf8fc47f406ffb9f29a95b34), [`79105a3`](https://github.com/millionco/react-doctor/commit/79105a3b97238d2db1b4011cf7774c8c8b592253), [`81e6647`](https://github.com/millionco/react-doctor/commit/81e6647f3c4c0dbc90881b199753a9d341cf7963), [`fbd85e3`](https://github.com/millionco/react-doctor/commit/fbd85e388c12e6d8ea2c2fcf2e9d8405379dd245), [`b550b32`](https://github.com/millionco/react-doctor/commit/b550b327ece611503d0565c3d1a9cf0f8e3c7246), [`55dcb93`](https://github.com/millionco/react-doctor/commit/55dcb937fbfa6fb58309d5779b4c9b97afd8731c), [`a6c24a8`](https://github.com/millionco/react-doctor/commit/a6c24a867e8b17b65fa8a278945fd351643fe05b), [`47beb25`](https://github.com/millionco/react-doctor/commit/47beb255f228eef2386e0ecd61a0b122d366ac09), [`acf14c4`](https://github.com/millionco/react-doctor/commit/acf14c4fc9774f53a82a7394cd50e09f02a9e7d6), [`b36e439`](https://github.com/millionco/react-doctor/commit/b36e439c26a81b20ede762fdc2f32d50968c7ff3)]:
  - oxlint-plugin-react-doctor@0.7.7
  - deslop-js@0.7.7

## 0.7.6

### Patch Changes

- [#1159](https://github.com/millionco/react-doctor/pull/1159) [`3aef25a`](https://github.com/millionco/react-doctor/commit/3aef25a158c94fa9c0571b2f937daa10601c93ba) Thanks [@aidenybai](https://github.com/aidenybai)! - Assign derived-state effect writes to one stable rule owner instead of emitting overlapping sibling diagnostics.

- [#1114](https://github.com/millionco/react-doctor/pull/1114) [`76cd6be`](https://github.com/millionco/react-doctor/commit/76cd6bea69e1f453805a054e8d648abc97ef3384) Thanks [@aidenybai](https://github.com/aidenybai)! - Reduce cold full-scan CPU and allocation overhead with comment-tolerant security-rule content gates, semantic analysis only for rules that consume it, cached binding-mutation scans, analysis-local scope and reference caches, host-native component/export collection, combined state observation passes, single-pass control-flow construction, allocation-free and decorator-aware visitor-key traversal for closure-capture, effect cleanup, and React render analysis, lazy shadow-binding sets, constant-time dependency checks, compatible React Compiler plugin resolution, and newer Oxc parser and resolver releases. Preserve ESLint filename fallbacks, decorator scope semantics, scope-aware React HOC identity, and bodyless TypeScript declarations across the optimized analysis paths.

- Updated dependencies [[`dbd4067`](https://github.com/millionco/react-doctor/commit/dbd4067fce8ce9e734738af27b751992ea6bb483), [`bc49aaa`](https://github.com/millionco/react-doctor/commit/bc49aaa383da79ac3b31c4f99436bdf26f95495b), [`3075e10`](https://github.com/millionco/react-doctor/commit/3075e10babeb7dfd2ee531572454120df40fa904), [`0654849`](https://github.com/millionco/react-doctor/commit/06548498e257accee8a186762ace7557900d31cc), [`18e8717`](https://github.com/millionco/react-doctor/commit/18e8717ec18f2221953e9b8ae810c4a8464e7b6f), [`a240f8b`](https://github.com/millionco/react-doctor/commit/a240f8b7d94baf6d5d3eabdf313a91c296ce197e), [`76cd6be`](https://github.com/millionco/react-doctor/commit/76cd6bea69e1f453805a054e8d648abc97ef3384), [`8fc5848`](https://github.com/millionco/react-doctor/commit/8fc58480f83895fd64d51758cccd393c3d493515), [`22bb155`](https://github.com/millionco/react-doctor/commit/22bb1557282fbcf47c6fa865ca7ddca050f21b8f), [`21da48f`](https://github.com/millionco/react-doctor/commit/21da48ffb694ac857b5cf6336f56923ac411cb59), [`20cd922`](https://github.com/millionco/react-doctor/commit/20cd922e9a2908b20a36b9e728932975018207a1), [`d9676e2`](https://github.com/millionco/react-doctor/commit/d9676e2597fe01a8db537928b7e02cd82b1e3582), [`3afd146`](https://github.com/millionco/react-doctor/commit/3afd14670042fe8ffb85bd8cc04b15a2987eac52), [`70eff9a`](https://github.com/millionco/react-doctor/commit/70eff9a493f35eb6bdfedbe35ccadec3908ba132)]:
  - oxlint-plugin-react-doctor@0.7.6
  - deslop-js@0.7.6

## 0.7.5

### Patch Changes

- [#1117](https://github.com/millionco/react-doctor/pull/1117) [`99ac4ff`](https://github.com/millionco/react-doctor/commit/99ac4ff842ea8819b4cfce2548bddf0f5b47e6df) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix project discovery failing with "No React project found" when the resolved `typescript` package loads as CJS without named ESM exports (e.g. typescript@5.3 under pnpm's isolated layout): import the TypeScript compiler API via its default export, and surface unexpected discovery exceptions as a new `ProjectDiscoveryFailed` error instead of masking them as `ProjectNotFound`. ([#1115](https://github.com/millionco/react-doctor/issues/1115))

- [#1120](https://github.com/millionco/react-doctor/pull/1120) [`9380081`](https://github.com/millionco/react-doctor/commit/938008119a288f2fb47c66a69cd9279a21f31784) Thanks [@aidenybai](https://github.com/aidenybai)! - Emit JSON report schema version 3 with deterministic diagnostic identities and exact per-project scan coverage while retaining v1 and v2 decoding.

- Updated dependencies [[`d4f2209`](https://github.com/millionco/react-doctor/commit/d4f22093a15ab937d40c7f40c1637ea3e53f6e26), [`5113067`](https://github.com/millionco/react-doctor/commit/5113067458f03349922bdd0a22ad564574ca74c2), [`118f806`](https://github.com/millionco/react-doctor/commit/118f80616fb1771f39a5c9a2afa1a5c8eb08120c), [`63fc41f`](https://github.com/millionco/react-doctor/commit/63fc41f4af69dcc1c8b1f39bf944e7201830be8f), [`98005f2`](https://github.com/millionco/react-doctor/commit/98005f2c3dc70debcd5fa5f95ce28aa9f32b5f7e), [`7bbb792`](https://github.com/millionco/react-doctor/commit/7bbb792e983318453118d1662dc4b4ac5c2d9dc0), [`5aa82e8`](https://github.com/millionco/react-doctor/commit/5aa82e86d065221e249b6e7c454c8411887bda23), [`11333b9`](https://github.com/millionco/react-doctor/commit/11333b9e7db0a8735baa4316f0e0c010b701ed8e), [`b47d053`](https://github.com/millionco/react-doctor/commit/b47d05302bfd8d465c468a65809ad5c7a2b0bdd7), [`a31f5e8`](https://github.com/millionco/react-doctor/commit/a31f5e8eb87d4e4b889f5ba293189a9a92829771), [`a989008`](https://github.com/millionco/react-doctor/commit/a989008fec7afce1039978c3355aadc5b8eea147), [`6610ea9`](https://github.com/millionco/react-doctor/commit/6610ea9ea4ce3a75b6502f89ed7ce4cbf0915eff), [`6292f89`](https://github.com/millionco/react-doctor/commit/6292f891f699654147608bc6a09d64ea5959737e), [`593824d`](https://github.com/millionco/react-doctor/commit/593824de1a156677db33de41e2579280d1a5e65b), [`2b5a18e`](https://github.com/millionco/react-doctor/commit/2b5a18ea3aedb476cf66d21347708102460f218e), [`6821fe0`](https://github.com/millionco/react-doctor/commit/6821fe08bb22ba4f58b7971f4d8026525ee4295c), [`3ec8e1e`](https://github.com/millionco/react-doctor/commit/3ec8e1e85957c446c13a459acf167e9407234746), [`b686594`](https://github.com/millionco/react-doctor/commit/b686594dfacbf4362780b25210d450e7eb4a9260), [`4a5d9bb`](https://github.com/millionco/react-doctor/commit/4a5d9bbe75f5400913f3cf943e3a4ed1beb4d32c), [`3867cf1`](https://github.com/millionco/react-doctor/commit/3867cf1ae77750f8c824181aac2187204348ad60), [`70b5d99`](https://github.com/millionco/react-doctor/commit/70b5d99db9f499c65e5dae95663f0497fd5ef420)]:
  - oxlint-plugin-react-doctor@0.7.5
  - deslop-js@0.7.5

## 0.7.4

### Patch Changes

- Updated dependencies [[`f91ede7`](https://github.com/millionco/react-doctor/commit/f91ede75c5d03970f4d30d66e862ce56e179c290), [`6b70b32`](https://github.com/millionco/react-doctor/commit/6b70b3231c5d9531f72e39b0e99550fbe850d86b), [`82187a3`](https://github.com/millionco/react-doctor/commit/82187a3b31fb38b622c911e92d70db95e9154ea4)]:
  - oxlint-plugin-react-doctor@0.7.4
  - deslop-js@0.7.4

## 0.7.3

### Patch Changes

- [#978](https://github.com/millionco/react-doctor/pull/978) [`b97a92f`](https://github.com/millionco/react-doctor/commit/b97a92f6111394d6fc01fae5b43b2bb5bf892b64) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix [#976](https://github.com/millionco/react-doctor/issues/976): Next.js projects using `output: "export"` (static export) no longer receive server-only fix recommendations that are impossible without a request-time server. `server-fetch-without-revalidate` is gated off, `nextjs-no-client-side-redirect` keeps firing but its advice drops the middleware / `getServerSideProps` clause (recommending a render-time or client-side redirect instead), and `no-prevent-default` emits the framework-neutral `<form>` message rather than recommending Server Actions. The detection also works when the static export lives in a workspace: a monorepo-root scan whose `apps/web` sets `output: "export"` is now recognized (the config is read next to the manifest that supplies the `next` dependency).

  Under the hood this refactors framework gating into one typed capability vocabulary — a `Capability` union both `requires`/`disabledWhen` metadata and the runtime `hasCapability(settings, …)` check compile against, so a misspelled token fails `tsc` instead of silently never matching. Rules own their capability-conditioned prose via a new `recommendationFor(hasCapability)` hook (core no longer rewrites specific rules' advice), and `no-prevent-default`'s hardcoded SPA framework list is replaced by the new `client-only` capability. ESLint-plugin users who suppressed the `<form>` variant via `settings["react-doctor"].framework` should now set `settings["react-doctor"].capabilities: ["client-only"]`.

  Project discovery now traverses workspaces once instead of up to ~7 times (one pass collects react/tailwind/zod/framework, React Native awareness, reanimated, expo, flash-list, and next facts), and workspace precedence is sorted-deterministic instead of filesystem readdir order — on multi-workspace repos where several packages could supply the framework or React version signal, the first in sorted walk order now consistently wins.

- [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4) Thanks [@aidenybai](https://github.com/aidenybai)! - New rule `no-locale-format-in-render` (warn, SSR-capable projects only): flags locale/timezone-dependent formatting evaluated during render — `toLocaleString` / `toLocaleDateString` / `toLocaleTimeString` on date-shaped receivers, `Intl.DateTimeFormat(...).format(...)`, and `Date` default stringification — because the server's locale and timezone differ from the browser's, causing hydration mismatches. Number formatting (`Intl.NumberFormat`, bare `toLocaleString()` on numbers) is deliberately out of scope: its only environment input is the ICU locale, a far weaker mismatch signal that was almost always client-fetched dashboard data in corpus validation. Formatting with an explicit locale and timeZone, inside event handlers or effects, behind client-only guards, or under `suppressHydrationWarning` stays unflagged. `rendering-hydration-no-flicker` gained a matching escape so the recommended post-mount `useEffect` + state fix is never flagged as a flicker.

- [#1103](https://github.com/millionco/react-doctor/pull/1103) [`08b768b`](https://github.com/millionco/react-doctor/commit/08b768bb4a7ce80927f7ad15bc3850a1f7585457) Thanks [@aidenybai](https://github.com/aidenybai)! - Rescue oxlint OOM-dropped files with a serial replay instead of reporting a partial scan. When a parallel lint pass drops files because oxlint's native binding SIGABRT'd under memory pressure (oxc's fixed-size allocator panics when N concurrent oxlint processes compete for memory on very large packages), those files are now replayed once, serially, one single-file batch each — the memory pressure is usually a function of sibling processes, not the file itself, so the replay typically completes the scan. Only files that still fail alone stay dropped and reported.

- [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4) Thanks [@aidenybai](https://github.com/aidenybai)! - prefer-use-sync-external-store now detects hand-rolled module-scope stores: a mutable module binding plus a listener registry and same-file subscribe function, consumed as `useState(sharedState)` with a `useEffect(() => subscribe(setState), [])`. Publishes fired between the render-time snapshot and the effect-time subscription are lost and concurrent renders can tear — `useSyncExternalStore(subscribe, getSnapshot)` is the fix. Genuine `useSyncExternalStore` usage, imported subscribe functions, and effects with non-empty dependencies stay unflagged.

- [#1102](https://github.com/millionco/react-doctor/pull/1102) [`da7bb4b`](https://github.com/millionco/react-doctor/commit/da7bb4bfc685e2436bf5202c17ac7596d86ae270) Thanks [@aidenybai](https://github.com/aidenybai)! - no-react19-deprecated-apis no longer flags `useContext`. React 19's `use()` is an additive alternative — `useContext` remains a fully supported, non-deprecated API, so calling it deprecated was misinformation. The rule still flags `forwardRef` (both named imports and `React.forwardRef` member access) on React 19+ projects.

- [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4) Thanks [@aidenybai](https://github.com/aidenybai)! - Detection robustness against verdict-preserving source rewrites: rules no longer go silent when the same defect is spelled with a slightly different shape. `Date.now()` / `Math.random()` / `performance.now()` / `crypto.randomUUID()` and namespace-import calls like `React.forwardRef` now match through TS cast wrappers (`(Date as any).now()`, `(React!).forwardRef`); `prefer-use-sync-external-store` recognizes resync handlers written as block-bodied returns (`() => { return setX(read()); }`); and effect-body analyses (`no-derived-state-effect`, `rendering-hydration-no-flicker`, and everything on `getCallbackStatements`) skip no-op statements (`void 0;`, stray directives) instead of letting them flip a "body contains only setState" check.

- Updated dependencies [[`cb8f726`](https://github.com/millionco/react-doctor/commit/cb8f7268530911910bc572bf697614d32674e56a), [`b1bf6b9`](https://github.com/millionco/react-doctor/commit/b1bf6b9c31975620e8ff979d98b337328d75fa7f), [`ee9948a`](https://github.com/millionco/react-doctor/commit/ee9948af13715741788f2ed81cb738a35a0dce35), [`82e0475`](https://github.com/millionco/react-doctor/commit/82e0475b0b5af5e17a2714862d2a717a5a914e90), [`f10f9ca`](https://github.com/millionco/react-doctor/commit/f10f9ca8a622befea1e1972cd25ceb5e3ecb3f30), [`b1bf6b9`](https://github.com/millionco/react-doctor/commit/b1bf6b9c31975620e8ff979d98b337328d75fa7f), [`6680538`](https://github.com/millionco/react-doctor/commit/6680538e14dcff2f2cac36422b124e0df3912798), [`b1bf6b9`](https://github.com/millionco/react-doctor/commit/b1bf6b9c31975620e8ff979d98b337328d75fa7f), [`fb8ffb0`](https://github.com/millionco/react-doctor/commit/fb8ffb0f769532c035baac27443738f4ba84870b), [`b97a92f`](https://github.com/millionco/react-doctor/commit/b97a92f6111394d6fc01fae5b43b2bb5bf892b64), [`ea3e94e`](https://github.com/millionco/react-doctor/commit/ea3e94e37c467ab958190094dad2b582580be9c0), [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4), [`11e9c87`](https://github.com/millionco/react-doctor/commit/11e9c87340eb3b83e604107f8c264417be178b0a), [`63e0657`](https://github.com/millionco/react-doctor/commit/63e065739f615310922041866b742f23e57c8a12), [`2953b25`](https://github.com/millionco/react-doctor/commit/2953b2592d464afd3dde8eba85f5400fb7863a90), [`02b1f82`](https://github.com/millionco/react-doctor/commit/02b1f82dd0c6fdf5a8fbbe5bab16c2384ae41bd0), [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4), [`da7bb4b`](https://github.com/millionco/react-doctor/commit/da7bb4bfc685e2436bf5202c17ac7596d86ae270), [`f83092d`](https://github.com/millionco/react-doctor/commit/f83092d9313bc1cae41d8e0a154bd943b7414dd3), [`dfdc763`](https://github.com/millionco/react-doctor/commit/dfdc763bad8a068aaf4b47aaf23b6f83d720cf40), [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4)]:
  - oxlint-plugin-react-doctor@0.7.3
  - deslop-js@0.7.3

## 0.7.2

### Patch Changes

- [#1077](https://github.com/millionco/react-doctor/pull/1077) [`9cb4149`](https://github.com/millionco/react-doctor/commit/9cb414905de7b360d728ca08d45167116a94ee90) Thanks [@aidenybai](https://github.com/aidenybai)! - Align 30+ rules with their documented behavior, fixing the false-positive clusters confirmed by a validation pass of 2,143 sampled diagnostics against the official rule prompts. Highlights: `jsx-key` now flags key-after-spread (the documented hazard) instead of the safe key-before-spread shape and exempts props rest parameters; `no-did-update-set-state` honors the prop-comparison guard exemption; `no-console` skips Node CLI scripts; `circular-dependency` skips type-only, lazy-import, and render-time-only cycles; `query-mutation-missing-invalidation` exempts read-only mutations; `insecure-crypto-risk` requires cryptographic context instead of matching identifier names; `no-unknown-property` allows valid hyphenated SVG attributes; `no-aria-hidden-on-focusable` verifies the element is actually focusable; `no-flush-sync` implements the documented DOM-measurement carve-out.

- [#1069](https://github.com/millionco/react-doctor/pull/1069) [`5809083`](https://github.com/millionco/react-doctor/commit/5809083017d77962e22d257578458dc02cdebe14) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add `--supply-chain` / `--no-supply-chain` CLI flags to toggle the dependency supply-chain scan, mirroring `--lint`/`--no-lint` and `--dead-code`/`--no-dead-code`. Supply-chain enablement now resolves as a scan option (`InspectOptions.supplyChain`) against `supplyChain.enabled` — the flag wins — so it takes precedence over per-project config on every scan (a workspace module's config can't undo `--no-supply-chain`), and config isn't mutated so `scan.hasCustomConfig` telemetry stays accurate. The enabled state also rides the per-scan wide event as `scan.supplyChain`.

- [#1083](https://github.com/millionco/react-doctor/pull/1083) [`5d2f17f`](https://github.com/millionco/react-doctor/commit/5d2f17f71c9fb8e0d8d649da1b26de8f5cfe6c34) Thanks [@skoshx](https://github.com/skoshx)! - `query-destructure-result` no longer classifies rest-destructuring (`const { data, ...rest } = query`) — that shape is `query-no-rest-destructuring`'s territory, and claiming it in both rules reported the same line twice ([#1082](https://github.com/millionco/react-doctor/issues/1082)). The rule now fires only on the consumption it uniquely owns: spreading the whole TanStack Query result into JSX (`<Inner {...query} />`) or an object literal, which enumerates every field and subscribes the component to all of them.

- [#1070](https://github.com/millionco/react-doctor/pull/1070) [`64452aa`](https://github.com/millionco/react-doctor/commit/64452aacab9770ac8a01ebab221addeedb594b77) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix whole-repo scan cache replaying another project's diagnostics when a .git-less checkout sits inside an unrelated repository (e.g. a gitignored benchmark/mining clone directory reused across projects). The cache key's git identity (HEAD sha, worktree fingerprint) resolved from the enclosing repository, which cannot see the checkout's files, so two different projects materialized at the same path keyed identically. The key now requires the fingerprinted repository to actually track files under the project directory (cache off otherwise), and every cache hit re-verifies the stored payload's directory and `package.json` content hash so any future keying bug of this class degrades to a miss instead of a cross-project replay.

- [#1077](https://github.com/millionco/react-doctor/pull/1077) [`9cb4149`](https://github.com/millionco/react-doctor/commit/9cb414905de7b360d728ca08d45167116a94ee90) Thanks [@aidenybai](https://github.com/aidenybai)! - Third-round FP sweep: honor `eslint-disable react-hooks/<rule>` spellings for React Compiler diagnostics, suppress `immutability` findings inside Reanimated worklets, skip the vulnerability axis for devDependencies in supply-chain scoring, suppress `query-no-usequery-for-mutation` for polled/read-verb POST endpoints, prune compile-time-erased edges from circular-dependency detection, and fix unused-export/unused-file/unused-dev-dependency false positives in deslop-js.

- Updated dependencies [[`9cb4149`](https://github.com/millionco/react-doctor/commit/9cb414905de7b360d728ca08d45167116a94ee90), [`1880b15`](https://github.com/millionco/react-doctor/commit/1880b152e4d6aedd5c06cf2ca51783e53cfb4004), [`5d2f17f`](https://github.com/millionco/react-doctor/commit/5d2f17f71c9fb8e0d8d649da1b26de8f5cfe6c34), [`9cb4149`](https://github.com/millionco/react-doctor/commit/9cb414905de7b360d728ca08d45167116a94ee90)]:
  - oxlint-plugin-react-doctor@0.7.2
  - deslop-js@0.7.2

## 0.7.1

### Patch Changes

- [#1062](https://github.com/millionco/react-doctor/pull/1062) [`6b21b70`](https://github.com/millionco/react-doctor/commit/6b21b70d1acf50c23df170f3751479b2cb295909) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Surface when a scan target had no discoverable React project, so a gated-off run can't pass for a clean one.

  - The JSON report now carries `reactDetected: false` (additive optional field on schemaVersion 1 and 2) when no scanned project resolved a React or Preact runtime — the case where every React-runtime rule family gates off and the report would otherwise be byte-indistinguishable from a genuinely clean scan. It's `true` when any project resolved a runtime, and absent when nothing was scanned or the run errored. Consumers gating on the report (CI, verifiers, pre-commit hooks) should treat `reactDetected === false` as "wrong scan target", not "all clear"; per-project detail is already available via `projects[].project.reactVersion` / `preactVersion`.
  - The CLI prints a stderr warning in the same case: "No React project detected at <path> — React rules were gated off; this is not the same as a clean scan."
  - The programmatic API mirrors the signal: `diagnose()` results carry `reactDetected` (`DiagnoseResult.reactDetected`, per-project on `ProjectResultOk`, aggregate on `DiagnoseProjectsResult` — absent when no project scanned successfully), and the `hasReactRuntime(project)` predicate is exported from `react-doctor/api` and `@react-doctor/api`.

- Updated dependencies [[`c0c3fc1`](https://github.com/millionco/react-doctor/commit/c0c3fc170972876c8bbc2419b32e66b9c864df85)]:
  - oxlint-plugin-react-doctor@0.7.1
  - deslop-js@0.7.1

## 0.7.0

### Patch Changes

- [#1060](https://github.com/millionco/react-doctor/pull/1060) [`ced746f`](https://github.com/millionco/react-doctor/commit/ced746f518f11e8283d488c4ff31c44e478bb0e5) Thanks [@rayhanadev](https://github.com/rayhanadev)! - The whole cache stack now survives CI's fresh checkouts, so the GitHub Action's persisted `REACT_DOCTOR_CACHE_DIR` actually warms every layer instead of only the content-addressed ones. The whole-repo scan-result cache moves under the shared per-project cache root (honoring `REACT_DOCTOR_CACHE_DIR` like the lint, sidecar, dead-code, and supply-chain caches — previously it silently escaped the action's cache into `node_modules/.cache` or the OS temp dir), and its key drops every stat-based fingerprint that a re-clone rotates: config files and gitignored dotenv files are now content-hashed, and the toolchain is keyed by package versions (matching the lint ruleset hash) rather than install mtimes. The stat-fingerprinted dead-code caches gain mtime repair (the ninja/restat pattern): entries carry a content-hash witness, and a stat mismatch over identical bytes — every file after a fresh checkout — re-hashes once, accepts the entry, and persists the refreshed stat so the cost is paid once per checkout, not per run. This covers core's whole-project dead-code result cache (per-file `(mtime, size, hash)` records replacing the stats-in-key fingerprint) and deslop-js's incremental summary store (parse summaries, package-reference facts, and the manifest/bundler-config fingerprints feeding the collect/resolution hashes). Expired supply-chain score entries are also pruned past their TTL so restored cache directories stop accumulating dead purls. Everything stays fail-open and byte-identical to an uncached scan; on a re-cloned repo with one changed file, a warm scan now replays ~100% of lint, sidecar, and parse work instead of starting cold.

- [#1056](https://github.com/millionco/react-doctor/pull/1056) [`20d81f6`](https://github.com/millionco/react-doctor/commit/20d81f6f26dc8f0562118076f835da2468591d5f) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Hardened the dead-code result cache key against two silent-staleness classes. The fingerprinted extension and manifest name lists are now imported from `deslop-js/analyzed-inputs` — a new dependency-free subpath export assembled from the same constants deslop's own readers consume — so a deslop upgrade that widens its walk can never under-invalidate the cache. And the key now includes `@react-doctor/core`'s own version, so upgrading react-doctor re-analyzes instead of replaying cached diagnostics shaped by an older core's post-processing. The cache schema-version constant remains for cache-format changes only.

- [#1053](https://github.com/millionco/react-doctor/pull/1053) [`e257a5e`](https://github.com/millionco/react-doctor/commit/e257a5ed3fb17286a9f55dfec0772ab8a91574b1) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Rescans now skip the dead-code analysis entirely when nothing it reads has changed. The pass persists its diagnostics keyed by a fingerprint over the analyzed source tree (stat-based, so additions, deletions, and edits all invalidate), the project's manifests, tsconfigs, lockfiles, knip/entry/ignore configuration, and the analyzer version — on an unchanged-input rerun the stored result replays instead of re-walking the whole import graph, cutting several seconds off warm rescans of large repos. Only complete, successful passes are stored; `REACT_DOCTOR_NO_CACHE` (or the granular `REACT_DOCTOR_NO_DEAD_CODE_CACHE`) disables it.

- [#1057](https://github.com/millionco/react-doctor/pull/1057) [`ce49250`](https://github.com/millionco/react-doctor/commit/ce4925008d37d7c86a234e6b9c7c2c3afe873405) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Dead-code analysis is now incremental across scans. deslop-js gains an opt-in `incrementalCachePath` config field: one stat walk per run (following directory symlinks, like the glob scans it stands in for) validates four independently keyed layers — per-file parse summaries (mtime+size), the collected file list, the module-resolution map (dropped whenever the file set or a bundler/tsconfig-like config changes, since resolution is file-set-dependent), and the per-file package-reference facts behind the unused-dependency content scans. The same walk also answers the stale-package file-discovery globs (config/docs/rescue/package.json/nx/tsconfig scans, verified byte-identical against fast-glob), so a cached run never re-walks the tree for them. Entry resolution deliberately stays live every run (it reads config/doc/sibling-source content no fingerprint can validate); on cached runs it moves to a dedicated worker thread so its filesystem work overlaps the main-thread analysis instead of serializing after it. Every layer fails open — corrupt, truncated, or version/config-mismatched stores degrade to a fresh computation, never a wrong result — writes are atomic and skipped when clean, and results are byte-identical to an uncached run. Unused-export detection also indexes re-export edges by source module, dropping an O(entry points × edges) scan that dominated the detector on large repos.

  react-doctor points the analysis worker at a per-project summary store next to the existing whole-result dead-code cache, so a changed-files rescan of a large repo re-parses only what changed (sentry, 9k files: ~8.0s → ~3.2s with 0-10 files edited; ~4.0s after adding a file; the cache-fill run costs the same as an uncached scan). The worker also stops running the discarded DRY-pattern redundancy detectors (`reportRedundancy: false`), which shrinks the summary store by dropping fields only those detectors read, and reports the cache outcome as `deadCode.summaryCacheHits` / `deadCode.summaryCacheMisses` in anonymized telemetry (absent whenever no analysis consulted the store). `REACT_DOCTOR_NO_CACHE` (or the granular `REACT_DOCTOR_NO_DEAD_CODE_CACHE`) disables it.

- [#1054](https://github.com/millionco/react-doctor/pull/1054) [`8c004f0`](https://github.com/millionco/react-doctor/commit/8c004f07fa69fdbed5f2f2ad19cfabfbf9d670e3) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Instant reruns now also work with uncommitted changes: the whole-repo scan-result cache no longer requires a clean worktree — it keys on the exact dirty state (every modified, staged, renamed, deleted, and untracked path plus a hash of its content), so rescanning the same work-in-progress tree hits the cache while any edit still invalidates it.

- [#1052](https://github.com/millionco/react-doctor/pull/1052) [`1571119`](https://github.com/millionco/react-doctor/commit/157111917d2e4d4834c70cfdd18ed7858f33b632) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Restore instant reruns on large repos: raise `runGit`'s output cap so the whole-repo scan-result cache works past ~15k tracked files.

  The cache's clean-worktree gates shell out to git through a helper that used Node's default 1 MiB `maxBuffer`. On repos with roughly 15-25k tracked files (getsentry/sentry: 20,343), `git ls-files -v` alone exceeds that, `execFileSync` throws ENOBUFS, the helper swallows it into `null`, and the gates read `null` as "hidden tracked state" — so the cache silently never stored or served a scan on exactly the repos where the instant-rerun path saves the most time. The helper now runs with an explicit 64 MiB cap, which clears monorepos with hundreds of thousands of files while still bounding a pathological child process.

- [#1058](https://github.com/millionco/react-doctor/pull/1058) [`ea9a775`](https://github.com/millionco/react-doctor/commit/ea9a77511760635f09022d48b29fefb5602c07e8) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Warm rescans now skip the cross-file lint sidecar for files whose dependencies are unchanged. Previously the per-file lint cache replayed most rules but re-linted EVERY file with the cross-file ruleset (`no-barrel-import`, the Next.js metadata/Suspense rules, `no-mutating-reducer-state`, the React Native text rules) on every scan, because a sibling edit can flip an unchanged file's verdict. Each file now carries a dependency fingerprint — the exact set of filesystem probes (resolved import targets, barrel chains, ancestor layouts, nearest package.json/tsconfig, and the negative resolution candidates that catch shadowing) its cross-file rules consulted — and the sidecar replays the stored diagnostics when every probe still answers the same, re-linting only files whose dependency set changed. Every entry fails open (corrupt store, unparseable file, partial lint → fresh re-lint), a cross-file rule without a registered dependency collector re-lints everywhere, and `REACT_DOCTOR_NO_CACHE` (or the granular `REACT_DOCTOR_NO_SIDECAR_CACHE`) disables it.

- [#1059](https://github.com/millionco/react-doctor/pull/1059) [`bdf8074`](https://github.com/millionco/react-doctor/commit/bdf80748eb0d186456b30aee30dbe731c06293b3) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Added cache-temperature telemetry to the per-scan Sentry wide event, so cache effectiveness is queryable at a glance instead of being inferred from per-subsystem dims. `cache.temperature` classifies every scan as `turbo` (whole-repo scan-result replay — now marked by an explicit `wholeRepoCacheHit` flag on the replay path, never inferred from absent dims), `warm` (any incremental reuse across the per-file lint, sidecar, or dead-code caches), `cold` (caches on, zero reuse), or `disabled` (the global `REACT_DOCTOR_NO_CACHE` off-switch). `cache.warmth` is the numeric headline magnitude in [0, 1] — the plain mean of the known subsystem reuse fractions, skipping subsystems that never consulted a cache. The existing per-subsystem dims (`lint.cacheHitRatio`, `lint.sidecarReplayRatio`, `deadCode.cacheHit`, `deadCode.summaryCacheHits/Misses`) are unchanged. Telemetry-only: no new counters, no JSON-report or cache-schema changes.

- Updated dependencies [[`ced746f`](https://github.com/millionco/react-doctor/commit/ced746f518f11e8283d488c4ff31c44e478bb0e5), [`20d81f6`](https://github.com/millionco/react-doctor/commit/20d81f6f26dc8f0562118076f835da2468591d5f), [`ce49250`](https://github.com/millionco/react-doctor/commit/ce4925008d37d7c86a234e6b9c7c2c3afe873405)]:
  - deslop-js@0.7.0
  - oxlint-plugin-react-doctor@0.7.0

## 0.6.3

### Patch Changes

- [#1045](https://github.com/millionco/react-doctor/pull/1045) [`fc75a3e`](https://github.com/millionco/react-doctor/commit/fc75a3e361251885c7325324f2ab6812255b0c18) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Balance lint batches by file size (LPT) so one oversized batch no longer sets the whole scan's wall clock. The full-scan batcher greedily filled 100-file chunks in discovery order, so a directory of large files (generated modules, vendored bundles, big test fixtures — adjacent in `git ls-files` order) all landed in ONE batch: on a 619-file corpus with six ~240 KB files that straggler batch ran ~7.5 s while the other six workers finished in ~1 s and idled — and a big enough cluster can trip the 60 s per-batch timeout and drop files. The planner now keeps the same batch count (and therefore the same subprocess count and CPU) but assigns files largest-first to the least-loaded batch, so every batch carries an even share of files and bytes: 2.2× faster wall clock on the skewed corpus (9.7 s → 4.3 s), no measurable change on uniform repos, and diagnostics verified byte-identical on both. Splitting into MORE batches to feed idle workers was measured to regress (each extra concurrent subprocess pays a contended cold start that outweighs its smaller file share) and is deliberately not done. `REACT_DOCTOR_LINT_BATCH_ORDERING=arrival` rolls back to the old greedy chunking; the previous opt-in `cost` mode (sort-descending-then-chunk, which concentrated the heavy files instead of spreading them) is superseded by the balanced plan.

- [#1046](https://github.com/millionco/react-doctor/pull/1046) [`59e8178`](https://github.com/millionco/react-doctor/commit/59e817858240d4a4986ff03b8bb4f7d3355e22c6) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Stop lint's pre-spawn setup from starving the overlapped security-scan and supply-chain passes.

  The security scan already runs on a cooperative background fiber that overlaps the lint pass, but a forked fiber only advances when the main thread yields — and lint's synchronous pre-spawn prefix (full-scan file discovery plus the per-file cache's content-hash partition over every candidate file) held the event loop until the first oxlint subprocess spawned. The overlapped passes now start immediately: the lint runner hands the loop back once before discovery and yields on the shared cooperative time budget while hashing, and the security scan's own directory walk (previously one unyielding readdir+classify burst before its first budget checkpoint) yields walk-progress markers so large trees can't stall lint subprocess draining or concurrently-scanning sibling projects. Diagnostics are byte-identical and the report order is unchanged.

- Updated dependencies [[`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`b4faf74`](https://github.com/millionco/react-doctor/commit/b4faf74744c730d0836235854b0233ce59a42566), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`b4faf74`](https://github.com/millionco/react-doctor/commit/b4faf74744c730d0836235854b0233ce59a42566), [`b4faf74`](https://github.com/millionco/react-doctor/commit/b4faf74744c730d0836235854b0233ce59a42566), [`072d37e`](https://github.com/millionco/react-doctor/commit/072d37e8e4f82454d2e187114d0194f26efc1bf0), [`2980d0f`](https://github.com/millionco/react-doctor/commit/2980d0f4ed6abfee061ac02f3a0820806f942b95), [`5fec491`](https://github.com/millionco/react-doctor/commit/5fec491e6844d73f658f355ae2cbe86285068f0e), [`05f6399`](https://github.com/millionco/react-doctor/commit/05f639910abf2b3bfc0802e9ad568ecd2b7ce13d), [`a1c8ee1`](https://github.com/millionco/react-doctor/commit/a1c8ee110e137bbc8771c8a471c20287cccd2b38), [`fa61c20`](https://github.com/millionco/react-doctor/commit/fa61c2056951df2429e79d888e5f7334aaf61cfd), [`ac71a3b`](https://github.com/millionco/react-doctor/commit/ac71a3b8cfc8bdd157f0f1bcd242b61ec69f9c17), [`d8628d7`](https://github.com/millionco/react-doctor/commit/d8628d7f21e60b0e6dfd98d76c9f24e03f7afe24), [`ebeee56`](https://github.com/millionco/react-doctor/commit/ebeee568abf9a7ed37ed9fe0bba695e4f2a11c9f), [`da3b19c`](https://github.com/millionco/react-doctor/commit/da3b19c79c27945d873eb24e34431cbefa8f9938), [`6a9a73b`](https://github.com/millionco/react-doctor/commit/6a9a73b14908272535aabab6742258b61bc2ee5c), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b)]:
  - oxlint-plugin-react-doctor@0.6.3
  - deslop-js@0.6.3

## 0.6.2

### Patch Changes

- [#1028](https://github.com/millionco/react-doctor/pull/1028) [`f07ee37`](https://github.com/millionco/react-doctor/commit/f07ee37598360b7d761505afe6960f9fd2f93595) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Undo the 0.6.0 scan-time regression and cut lint CPU ~30% below it (~20% below 0.5.8). Diagnostics are byte-identical throughout; verified per-change on a 1.8k-file monorepo.

  - Share the plugin's scope and control-flow analyses across every rule linting a file. The semantic-context wrapper cached each analysis in a per-rule closure, so every scope-reading rule re-ran the full O(file) analysis on the same AST (~20% of plugin lint CPU, and the multiplier grew as 0.6.0 added scope-hungry false-positive guards — the main driver of the regression). One analysis per Program node now serves all rules.
  - Stop wrapping every visitor of every rule in a root-capture closure — Program enter fires first, so capturing there removes a function call per (node × rule).
  - Yield the cooperative security scan by time budget instead of file count. It yielded every 16 files, so one large minified bundle could hold the event loop for its whole rule set — and lint's child processes are spawned and drained from main-thread continuations, so each stall idled the whole worker pool (worst on 2-core CI runners). It now hands the loop back after any 12ms slice, checked between every (file, rule) step.
  - Memoize `isTestlikeFilename` (every rule re-ran ~70 substring scans per file), collect imports from `Program.body` instead of a whole-program recursion, and skip the generated-image (OG/satori) sweep when the module imports no image-response library.
  - Defer `js-combine-iterations`' generator-name collection to the first chained-iteration candidate, and collect only the node kinds `only-export-components` consumes instead of materializing every node in the program.
  - Stop double-linting cache misses. With the per-file lint cache enabled, every miss ran twice — once in the cacheable pass, again in the always-fresh cross-file sidecar over every file — so a cold-cache scan (every CI run) paid ~2× the lint parse and spawn cost. Misses now run the full config once and hits get the sidecar only; the fresh output is partitioned by rule id, so cache contents, staleness guarantees, and reported diagnostics are unchanged (cold-cache lint CPU −40% measured).

- Updated dependencies [[`f07ee37`](https://github.com/millionco/react-doctor/commit/f07ee37598360b7d761505afe6960f9fd2f93595)]:
  - oxlint-plugin-react-doctor@0.6.2
  - deslop-js@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies [[`5f60bef`](https://github.com/millionco/react-doctor/commit/5f60befa8f954d3daf6e790670be8a170683e708), [`6885698`](https://github.com/millionco/react-doctor/commit/6885698cda0bc35446a13a1af7327f62c9c68025)]:
  - oxlint-plugin-react-doctor@0.6.1
  - deslop-js@0.6.1

## 0.6.0

### Minor Changes

- [#955](https://github.com/millionco/react-doctor/pull/955) [`e2393c4`](https://github.com/millionco/react-doctor/commit/e2393c4a6b842efc72d5c225273c0de918a13450) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add `react-doctor ci <install|upgrade|config>`, a dedicated command for managing React Doctor in CI.

  - `ci install` adds a workflow that scans every pull request. It auto-detects the provider (GitHub Actions or GitLab CI), bakes a gate from `--blocking`/`--scope`/`--comment`/`--review-comments`/`--commit-status`, and can open a pull request with `--pr`.
  - `ci config` walks you through the gate, scan scope, and pull-request reporting interactively (with a plain-language recap of what each setting does), or applies the same flags non-interactively. It edits any workflow that contains the React Doctor action step in place — preserving your other steps, jobs, inputs, and comments — and only prints a paste snippet when the file has no React Doctor step.
  - `ci upgrade` bumps the GitHub Action to its current floating major.

  GitHub Actions is fully supported; GitLab CI gets a gate-only scaffold. The `install` command's CI setup is unchanged; `ci` is the focused home for managing CI on its own.

### Patch Changes

- [#936](https://github.com/millionco/react-doctor/pull/936) [`ba2af1b`](https://github.com/millionco/react-doctor/commit/ba2af1b7faa5ef4e1ae39e6c3b786259fba23f1f) Thanks [@aidenybai](https://github.com/aidenybai)! - Update the license to MIT with additional restrictions: the software may not be used as training, fine-tuning, or evaluation data for machine-learning models or AI systems, nor sold or resold as a commercial product or service (e.g. a paid API, SaaS, or hosted/managed service) whose value derives substantially from the software, without prior written permission (contact founders@million.dev). Each version's additional restrictions expire on the second anniversary of its release, after which that version is available under the standard MIT License (an FSL-style grant of future license). Each published package now ships its own up-to-date `LICENSE` file so the terms travel with the tarball.

  The `react-doctor` CLI also now prints a one-time notice (once per run) when it detects it is running inside an AI/ML training pipeline or agent sandbox, pointing to the license terms.

- [#1019](https://github.com/millionco/react-doctor/pull/1019) [`88a5c3c`](https://github.com/millionco/react-doctor/commit/88a5c3cb49dded93128ea61b8fc352039ee82913) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Surface when a compare (PR-introduced-issues) scan couldn't reach the base and fell back to reporting every issue in the changed files.

  - The JSON report now carries `baselineDegraded: true` (schemaVersion 1) when a `changed`-scope run intended a baseline comparison but couldn't compute it — most often a shallow CI checkout with no merge base. Previously the run silently degraded to a plain diff with no signal in the report or the PR comment.
  - The scaffolded GitHub Actions workflow (`react-doctor ci install` / `install`) now checks out with `fetch-depth: 0`, so PR runs have the full history needed to find the merge base and report only the issues the PR introduces instead of all pre-existing ones.

- [#1020](https://github.com/millionco/react-doctor/pull/1020) [`2af7322`](https://github.com/millionco/react-doctor/commit/2af7322f897aaa938445805871a9112b4e9baa56) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix category-level severities silently force-enabling opt-out rules. A config that only re-stamps category severities (e.g. `categories: { "Maintainability": "warn" }`) no longer activates `defaultEnabled: false` rules such as `forbid-component-props`, `react-in-jsx-scope`, `no-danger`, or `design-no-redundant-size-axes` in that category — enabling an opt-out rule now requires pinning the rule itself (or a legacy alias key) to `"warn"`/`"error"` under `rules`, matching the documented contract. Category severities still re-stamp the severity of already-enabled rules, and `react-doctor rules` now previews the same behavior.

- [#1014](https://github.com/millionco/react-doctor/pull/1014) [`d241e51`](https://github.com/millionco/react-doctor/commit/d241e5105e36297be9eebc5796f1d59ae9905c7d) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - CLI audit fixes:

  - Windows agent hooks no longer report false findings on every edit (cmd.exe's exit 9009 falls through, the local bin is probed as the runnable `.cmd` shim, 16 MiB output buffer, guarded output read).
  - Legacy `.sh` agent hooks (≤0.5.8) are upgraded to the current Node hook by a once-per-repo migration on your next interactive scan (and on re-install) instead of scanning every edit twice; the cleanup is anchored to the exact legacy install paths and never touches unrelated hook groups in your settings.
  - `ci upgrade --pr` restores the workflow file and explains an already-open React Doctor PR instead of silently claiming success; `ci config` bails to the apply-by-hand snippet on YAML syntax errors instead of crashing.
  - The action-pin migration only rewrites `millionco/react-doctor` refs (in any owner casing) — a fork's `@main` is no longer rewritten to a tag that may not exist on the fork.
  - Baseline and `--staged` scans resolve `config.plugins` from the real config directory, so custom-plugin findings are no longer mislabeled as newly introduced.
  - A workspace module's `noScore: true` survives workspace scans, and the multi-project share prompt honors each project's merged `noScore`/`share` — any opted-out project now suppresses the aggregate share link.
  - Degraded baseline results are no longer cached, and older binaries treat a newer CLI state schema as read-only (reads never rewrite the state file).

- [#1011](https://github.com/millionco/react-doctor/pull/1011) [`8232e96`](https://github.com/millionco/react-doctor/commit/8232e967238ff7943c0cac0d0b2a2f9d349c89dd) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Make file discovery deterministic and artifact-free, and add `--max-duration` for graceful partial results on slow scans.

  - File discovery is now identical between the git-tracked path (`git ls-files`) and the filesystem walk: the walk descends into non-ignored dot-directories (e.g. `.dumi`, `.storybook`) instead of skipping every dot-directory, and its output is sorted. Repeated scans of the same tree produce the same file set regardless of which discovery path runs.
  - Committed build output (`dist/`, `build/`, `out/`, `.next/`, `coverage/`, `storybook-static/`, …) is excluded from both discovery paths by path-segment filtering. Previously `git ls-files` listed tracked bundles (gitignore only hides untracked files), so bundled artifacts like `ai/dist/mcp-server.js` were linted.
  - New `--max-duration <seconds>` flag: when the budget is spent, remaining lint batches and the dead-code pass are skipped and the scan returns partial results with the skipped files reported explicitly, instead of a SIGTERM'd empty `{"ok":false,"projects":[]}` report. The budget applies once to the whole invocation — every project of a workspace scan shares it — and a scan whose dead-code pass failed or was truncated reports a `null` score rather than one computed from an incomplete diagnostic set.

- [#941](https://github.com/millionco/react-doctor/pull/941) [`5774deb`](https://github.com/millionco/react-doctor/commit/5774debe1e912b109ca4d9e4093a92426c221218) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Speed up cold scans and bound dead-code memory on multi-project workspaces.

  - Overlap the project security scan with the lint pass instead of running it synchronously beforehand. The content-regex security sweep (shipped artifacts, dotenv, SQL — files lint never parses) was the single heaviest CPU phase on real repos and blocked the event loop the whole time. It now runs on a cooperative background fiber that yields between file chunks, so its cost hides under the subprocess-bound lint pass and stops starving a multi-project scan's concurrent git/network work. Cold scans are measurably faster (~30% on a mid-size project and workspace in local benchmarks); diagnostics are byte-identical.
  - Cap concurrent dead-code (deslop) workers by a memory budget so a multi-project scan can't oversubscribe memory with many simultaneous worker processes on a small CI runner. On a roomy machine the cap exceeds the project count, so nothing serializes and scan time is unchanged.

- [#929](https://github.com/millionco/react-doctor/pull/929) [`5f2bd72`](https://github.com/millionco/react-doctor/commit/5f2bd7254362109555194e43a019824478cb9ab5) Thanks [@skoshx](https://github.com/skoshx)! - fix: validate string array config fields (projects, textComponents, etc.)

  Non-string entries in `config.projects` caused `selectProjects` to crash with `requestedName.trim is not a function`. The validator now filters non-string entries from `projects`, `textComponents`, `rawTextWrapperComponents`, and `serverAuthFunctionNames` with warnings instead of crashing.

  Fixes [#921](https://github.com/millionco/react-doctor/issues/921) (Sentry REACT-DOCTOR-1R)

- [#940](https://github.com/millionco/react-doctor/pull/940) [`441e6af`](https://github.com/millionco/react-doctor/commit/441e6afb55ee154e70e56f10a79565b9fd1f3295) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Stop a scan from crashing when a git subprocess fails synchronously (fixes REACT-DOCTOR-1E, REACT-DOCTOR-1P, REACT-DOCTOR-20). Unlike a missing binary (`ENOENT`, which arrives on the catchable `'error'` event), `child_process.spawn` **throws synchronously** when the working directory isn't a directory (`ENOTDIR`) or the argument list exceeds the OS command-line limit (`ENAMETOOLONG` — e.g. `--scope lines` on a 1,000+-file diff on Windows). That throw escaped Effect's error channel entirely and took down the whole scan (reported to Sentry as a raw `spawn` error). The git runner now pre-flights both conditions and fails on its normal channel, so the existing fallbacks recover instead: a bad working directory degrades like an unavailable git, and an over-long `--scope lines` diff degrades to file-level scope.

- [#966](https://github.com/millionco/react-doctor/pull/966) [`bd0f465`](https://github.com/millionco/react-doctor/commit/bd0f465e61ffb93b5716cd056b0e288365cb32ea) Thanks [@skoshx](https://github.com/skoshx)! - Fix Cursor agent handoff on Windows. Cursor installs its CLI as a PowerShell-wrapped `.cmd` that Node's `spawn()` cannot execute without `shell: true` (which would mangle the multi-line handoff prompt). The launcher now resolves Cursor's bundled `node.exe` + `index.js` under `%LOCALAPPDATA%\cursor-agent\versions\<latest>\` and spawns it directly — preserving argv integrity and bypassing the PowerShell hop. Closes [#964](https://github.com/millionco/react-doctor/issues/964).

- [#974](https://github.com/millionco/react-doctor/pull/974) [`b6d1a87`](https://github.com/millionco/react-doctor/commit/b6d1a87cb86113a7caae072f5c9c2e1ba8ca3e31) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Show staged findings in the pre-commit hook instead of swallowing them

  The generated pre-commit hook captured react-doctor's output to a temp file and
  deleted it before printing, so a failing scan showed only a generic "found
  staged regressions" notice — never the actual findings ([#969](https://github.com/millionco/react-doctor/issues/969)). The hook now
  writes the scan output to stderr before cleanup, in both the raw hook and the
  hook-manager command. It stays non-blocking by design (the commit still
  proceeds); the diagnostics are simply visible now so you know what to fix.

- [#1017](https://github.com/millionco/react-doctor/pull/1017) [`c2af308`](https://github.com/millionco/react-doctor/commit/c2af3082bfcb85c97e4bfa0d0d71f20478cebe9b) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix four false positives found by React Doctor reviewing real, idiomatic React code (the Ink TUI in [#979](https://github.com/millionco/react-doctor/issues/979)):

  - `no-derived-state` no longer flags state accumulators — a `setState` inside an effect whose functional updater computes the new value from its own parameter (`setKeys((previous) => new Set(previous).add(key))`, `setTotal((prev) => prev + count)`, `setItems((prev) => [...prev, item])`). Accumulated history is by definition not derivable from the current props/state. The spread-only object merge (`setForm((prev) => ({ ...prev, field: <derived> }))`) still reports.
  - `no-array-index-as-key` no longer flags positional rendering of string fragments (characters, lines, tokens): `[...str]` and `Array.from(str)` where the source is provably a string (literal, template, `String()` call, or a binding/prop typed `string` in the same file), plus any `str.split(...)` receiver (only strings have `.split`, so no proof is needed) — including a local binding initialized from one (`const parts = line.split(" "); parts.map(...)`). Fragment position is the stable identity there — nothing reorders, filters, or carries per-item state. Data lists still report.
  - `prefer-useReducer` now requires an actual co-update signal instead of merely counting `useState` calls: it reports only when the threshold number of distinct setters are called together as sibling statements of one handler/effect block. Independent state updated from separate handlers or separate keyboard-handler branches stays quiet, and the message no longer claims each `useState` "can trigger a separate render" (wrong since React 18 automatic batching) — it now explains the real rationale: state that changes together is easier to keep consistent as a single reducer action.
  - `jsx-no-jsx-as-prop` only claims what it can prove: when the receiving component is not resolvable in the current file (imported), the message uses conditional wording ("If this child is memoized, …") instead of asserting a memo bailout that may not exist. Same-file components provably wrapped in `memo()` (or MobX `observer()`) keep the assertive message; provably plain function components already stayed quiet.
  - `lazy()` / `React.lazy()` components are no longer treated as memoized — `lazy` defers loading but does not skip re-renders. `jsx-no-jsx-as-prop` now uses the conditional wording for them, and the memoised-consumer-gated rules (`jsx-no-new-object-as-prop`, `jsx-no-new-array-as-prop`, `jsx-no-new-function-as-prop`, `prefer-stable-empty-fallback`) no longer report fresh-reference props passed to a `lazy()` component, matching their premise of a provably defeated memo bailout.

- [#963](https://github.com/millionco/react-doctor/pull/963) [`03b7a5f`](https://github.com/millionco/react-doctor/commit/03b7a5f79e50d42f1d4f1aaddb2587605c8edde0) Thanks [@skoshx](https://github.com/skoshx)! - Exclude TypeScript 6.x to fix bunx installation crash

  TypeScript 6.0.3 has an internal circular dependency with its `Comparison` enum
  that triggers a known Bun module loader bug, causing `bunx react-doctor install`
  to crash with "ReferenceError: Cannot access 'Comparison' before initialization".
  Narrow the dependency range to `>=5.0.4 <6` until Bun fixes enum initialization
  order (see oven-sh/bun#12805).

  The constraint covers both `react-doctor` (whose CLI imports `typescript` at
  startup) and `deslop-js` (loaded by the dead-code scan, which can run under bun),
  so no published package pulls TypeScript 6.x into a consumer's install tree.

  `npx` continues to work because npm's resolver handles the circular dependency
  correctly. TypeScript 5.9.3 is stable and tested; TypeScript 6.x support will
  return once the upstream bug is resolved.

  Closes [#962](https://github.com/millionco/react-doctor/issues/962)

- [#1012](https://github.com/millionco/react-doctor/pull/1012) [`80e3093`](https://github.com/millionco/react-doctor/commit/80e3093815ecc40f29442ef44b4fee9accd76e8a) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Core-engine reliability and security fixes from the 20-day audit. The lint binary-split retry budget is now scoped per batch and anchored at the first failure, so one pathological batch no longer starves the rest of the scan's recovery (and drop reasons name the limit that fired). `REACT_DOCTOR_SUPPLY_CHAIN_TIMEOUT_MS` can now raise the supply-chain budget instead of only lowering it. A corrupt per-file lint cache no longer fails every warm scan until hand-deleted, and the cache now busts when the oxlint child runs a different Node than the CLI (nvm fallback). The `/tmp` fallback cache directory is scoped per user so another local user can't pre-create and poison it, and the auto-detected default branch is validated before reaching git argv. The spawn argv guard is platform-sized (Windows 24k chars, macOS 800k, other POSIX 1.5M), so large `--scope lines` diffs no longer silently degrade to file scope on Linux/macOS. A security-scan I/O failure now skips that pass instead of failing the whole scan, and is reported on the run's telemetry as `securityScan.failed`. Note: the per-file lint cache is invalidated once on upgrade (its ruleset-hash separators changed).

- [#934](https://github.com/millionco/react-doctor/pull/934) [`970babc`](https://github.com/millionco/react-doctor/commit/970babcb09a597f2d0891b283c2bac7f8afaef1d) Thanks [@skoshx](https://github.com/skoshx)! - Fix `--project` resolution when scanning from within a project directory whose basename matches the requested project name.

  When running react-doctor from a subdirectory (e.g., `apps/website`) and passing `--project website`, the CLI now correctly recognizes that the current directory is the requested project instead of failing with "Project 'website' is not a directory under /path/to/apps/website."

  This affects users who scan a single (non-workspace) project directory and pass that directory's own name as the project — e.g. `directory: apps/website` together with `--project website` (or `projects: ["website"]` in config). The `*` ("all projects") default is unaffected: it short-circuits to the root directory and never goes through name resolution.

- [#984](https://github.com/millionco/react-doctor/pull/984) [`0b64af5`](https://github.com/millionco/react-doctor/commit/0b64af58b16329c5cae7a210463d2842e34b150d) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop `no-eval` and `auth-token-in-web-storage` from firing in non-production files

  `eval` / `new Function` / a stringy `setTimeout`, and a token written to web
  storage, are only vulnerabilities in code that ships to users. Both rules now
  skip test, spec, fixture, story, and script files (`isTestlikeFilename`), so a
  `new Function(...)` inside a `*.test.ts` or a throwaway token in `__tests__/` is
  no longer reported. The rules stay fully enabled in production code.

- [#938](https://github.com/millionco/react-doctor/pull/938) [`229ea2e`](https://github.com/millionco/react-doctor/commit/229ea2e12e95e8af3279988c6c1c7a653bf5f6c5) Thanks [@skoshx](https://github.com/skoshx)! - fix(staged): log warning when getStagedSourceFiles encounters git errors

  When git commands fail (missing git binary, corrupted repo, permission errors), `getStagedSourceFiles` now logs a warning message showing the error instead of silently returning an empty array. This makes `--staged` failures much easier to debug while still gracefully degrading.

- [#957](https://github.com/millionco/react-doctor/pull/957) [`5893a56`](https://github.com/millionco/react-doctor/commit/5893a56f03c70eb9ca1ff5f88879a9acf3306f36) Thanks [@skoshx](https://github.com/skoshx)! - Fix mojibake (`ÔÇö`, `├ù`) in CLI output on Windows. The console was decoding
  react-doctor's UTF-8 bytes with a non-UTF-8 code page (CP-850/437 in cmd.exe),
  so `—`, `×`, `›`, and box-drawing rendered as garbage — including in VS Code's
  terminal. Switch the Windows console to UTF-8 (code page 65001) once at CLI
  startup (console-only, best-effort), which fixes every glyph at the source
  rather than swapping individual characters for ASCII. Closes [#956](https://github.com/millionco/react-doctor/issues/956).

- [#967](https://github.com/millionco/react-doctor/pull/967) [`43267da`](https://github.com/millionco/react-doctor/commit/43267da930fa25b9fa78e30de80f8d102c753a45) Thanks [@skoshx](https://github.com/skoshx)! - Install agent hooks (Cursor, Claude Code) as a Node `.mjs` runner invoked via `node` instead of a `#!/bin/sh` script, so they run on Windows without Git Bash/WSL/Cygwin. Closes [#965](https://github.com/millionco/react-doctor/issues/965).

- [#930](https://github.com/millionco/react-doctor/pull/930) [`ea4d9af`](https://github.com/millionco/react-doctor/commit/ea4d9afd4f2afc15c5d52217c3d001bd02b84046) Thanks [@skoshx](https://github.com/skoshx)! - Degrade gracefully when git is unavailable or diff base ref is missing (fixes REACT-DOCTOR-F, REACT-DOCTOR-1K, REACT-DOCTOR-14, REACT-DOCTOR-22). CI containers without git installed and shallow clones missing the diff base ref now fall back to a full scan with a clear warning instead of crashing and reporting to Sentry.

- [#926](https://github.com/millionco/react-doctor/pull/926) [`b8188e0`](https://github.com/millionco/react-doctor/commit/b8188e096bd0107e6ed350c7d77f582c99f79bbc) Thanks [@skoshx](https://github.com/skoshx)! - Fix `react-doctor install` crashes on pre-existing malformed/conflicting agent config. The install command now handles three user-environment failure modes gracefully with clear error messages instead of unhandled exceptions:

  1. Malformed JSON in `~/.claude/settings.json` or `~/.cursor/hooks.json` (REACT-DOCTOR-25)
  2. Directory path blocked by an existing file at `~/.claude/skills` or parent paths (REACT-DOCTOR-17)
  3. Permission denied when target directories aren't writable (REACT-DOCTOR-1A)

  These errors are now treated as expected user-environment conditions (not react-doctor bugs) and surface actionable messages without Sentry reports.

- [#939](https://github.com/millionco/react-doctor/pull/939) [`986557d`](https://github.com/millionco/react-doctor/commit/986557d4ccebe26d16f73468773bed6cefa7d52f) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Align `react-doctor install`'s agent selection with the Vercel `skills` CLI so it stops scattering skill directories across your project. The prompt previously detected every agent with a config dir anywhere in `$HOME` (`~/.codebuddy`, `~/.crush`, `~/.goose`, `~/.kilocode`, …) and **pre-selected all of them**, so a single Enter copied `.codebuddy/`, `.crush/`, `.goose/`, … into the project root.

  Now, following that CLI's heuristic, the default selection is:

  - your **remembered** last pick (persisted globally, like `skills`' `lastSelectedAgents` lock), else
  - a small curated set of popular agents (`claude-code`, `cursor`, `codex`, `opencode`), else
  - a lone detected agent when that's the only one — and otherwise nothing, so you make a deliberate choice.

  Every detected agent is still shown so the rest are one keystroke away; they're just no longer pre-checked. A non-interactive run (`--yes` / CI) still installs to all detected agents, matching `skills`' `--yes`.

- [#947](https://github.com/millionco/react-doctor/pull/947) [`05cafc6`](https://github.com/millionco/react-doctor/commit/05cafc669a5ff1e6c87daf83e9fa2972fe90c7e4) Thanks [@skoshx](https://github.com/skoshx)! - Add `--json-out <path>` flag to write JSON reports to a file instead of stdout

- [#944](https://github.com/millionco/react-doctor/pull/944) [`0c19858`](https://github.com/millionco/react-doctor/commit/0c198589d81702cc0b59cfe6d41e63329154e203) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Organize the per-scan Sentry "wide event" under dotted namespaces. The root-span attributes had accreted into a flat, half-namespaced set (~50 keys, most bare); each now carries a namespace matching its concept — `scan.*` (config + `scan.fileCount`), `action.*` (CI/action knobs), `outcome.*` (verdict), `diag.*` (findings), `score.*`, `lint.*`, `deadCode.*`, `supplyChain.*`, `timing.*` — alongside the already-namespaced `migration.*`/`baseline.*`. Applied via a single `withNamespace` helper so the prefix lives in one place instead of being hand-spelled per key. Pure rename: value types are preserved (numbers stay numeric so `p75`/`avg` keep working) and the keys stay filter-/group-/aggregate-able in Sentry's Spans dataset. Run/project base tags and all metrics are unchanged.

- [#917](https://github.com/millionco/react-doctor/pull/917) [`7a673d2`](https://github.com/millionco/react-doctor/commit/7a673d20238903b4ef2d2b525379bec96cec2642) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Remember the post-scan "What would you like to do next?" pick. The interactive handoff prompt now pre-selects whatever the user chose last (an agent, "copy to clipboard", or "skip"), so the common "always hand off to the same agent" path is a single Enter. The choice is remembered per user in the existing CLI state file via a new `Preference` lifecycle primitive; a remembered agent that's since been uninstalled falls back to highlighting the first option, and pressing Esc leaves the prior preference untouched.

- [#1016](https://github.com/millionco/react-doctor/pull/1016) [`f028d8b`](https://github.com/millionco/react-doctor/commit/f028d8b19daec982c6248ffc067ee37f8fb700a4) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add anonymized telemetry for which rules users silence. A `rule.disabled` counter records config off-switches (`rules: "off"` and `ignore.rules`, keyed by canonicalized rule + source) once per scan, and a `rule.suppressed` counter records findings the diagnostic pipeline dropped per user intent — config off-switch, per-path `ignore.overrides` entry, or inline `react-doctor-disable*` comment — with per-source rollups (`diag.suppressed*`) on the per-scan wide event. No rule identity ever rode telemetry for silenced rules before, so rule-rejection (the strongest false-positive signal) was unmeasurable.

- [#928](https://github.com/millionco/react-doctor/pull/928) [`734c564`](https://github.com/millionco/react-doctor/commit/734c564db30507b99246f08308fa4ab68235194b) Thanks [@skoshx](https://github.com/skoshx)! - Stop reporting unactionable environment errors to Sentry. A narrow set of filesystem conditions react-doctor cannot fix — a full disk (`ENOSPC`), a failing or read-only disk (`EIO`/`EROFS`), denied permissions (`EACCES`/`EPERM`), a path blocked by a file (`ENOTDIR`), or a missing binary (`spawn … ENOENT`) — now exit cleanly with an actionable message instead of crashing with a stack trace and appearing as product defects in Sentry. The set is deliberately narrow: codes that usually indicate a react-doctor bug (a missing file we expected, or an over-long argv such as `ENAMETOOLONG`) keep reaching Sentry. A low-cardinality `cli.env_error` metric, keyed by code, tracks how often these occur without inflating the crash dashboard. Closes REACT-DOCTOR-13, REACT-DOCTOR-1V, REACT-DOCTOR-24.

- Updated dependencies [[`ba2af1b`](https://github.com/millionco/react-doctor/commit/ba2af1b7faa5ef4e1ae39e6c3b786259fba23f1f), [`b69f4a7`](https://github.com/millionco/react-doctor/commit/b69f4a75360ad17d1d149aeb9de16835e792606a), [`7ef9f0e`](https://github.com/millionco/react-doctor/commit/7ef9f0eb7c026b4f9003902d1ab66d232e8ab43f), [`a7ad969`](https://github.com/millionco/react-doctor/commit/a7ad969e5621ce1f61422b9bf578da600220d3e2), [`c2af308`](https://github.com/millionco/react-doctor/commit/c2af3082bfcb85c97e4bfa0d0d71f20478cebe9b), [`03b7a5f`](https://github.com/millionco/react-doctor/commit/03b7a5f79e50d42f1d4f1aaddb2587605c8edde0), [`c72b560`](https://github.com/millionco/react-doctor/commit/c72b560682f1254aa4dd793898f2eed48afdbe27), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`0b64af5`](https://github.com/millionco/react-doctor/commit/0b64af58b16329c5cae7a210463d2842e34b150d), [`5639b1e`](https://github.com/millionco/react-doctor/commit/5639b1e40e66650cb7042206b19807b2f785d8ff), [`988ce57`](https://github.com/millionco/react-doctor/commit/988ce5701af82aef406be48190dace1449a5393c), [`f69f216`](https://github.com/millionco/react-doctor/commit/f69f21681dd7f17d632a09d742d501ef0b9b3047), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`6339f71`](https://github.com/millionco/react-doctor/commit/6339f715cc1a30521a699b818140ec2fae6f569e), [`7f9e7f4`](https://github.com/millionco/react-doctor/commit/7f9e7f42832f40a32d7583126c096067f948856f)]:
  - oxlint-plugin-react-doctor@0.6.0
  - deslop-js@0.6.0

## 0.5.8

### Patch Changes

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Bound every long-running scan phase with a hard, runtime-independent timeout so a single wedged dependency socket, quadratic file, or starved event loop can no longer hang a scan for hours (production traces showed `runInspect` up to 16h and `Linter.run` up to 7.5h).

  - **Binary-split cascade** (`spawnLintBatches`): a cumulative split-time budget (`OXLINT_SPLIT_TOTAL_BUDGET_MS`, 3 min) and a recursion-depth cap (`OXLINT_SPLIT_MAX_DEPTH`, 8) now drop the remaining files of a pathological batch into the existing `onPartialFailure` / `skippedCheckReasons["lint:partial"]` channel instead of re-waiting a full spawn timeout at every split level.
  - **Supply-chain check**: a whole-check cap (`SUPPLY_CHAIN_TOTAL_TIMEOUT_MS`, 90s) fails open (no diagnostics) on a many-socket pileup that ignores the per-fetch abort — the same fail-open contract the per-package lookup already had.
  - **Dead-code & lint phases**: Effect-level caps (`REACT_DOCTOR_DEAD_CODE_PHASE_TIMEOUT_MS`, default 2.5 min; `REACT_DOCTOR_LINT_PHASE_TIMEOUT_MS`, default 5 min) sit above the existing per-unit timeouts and fold a timeout into the existing skipped-check / lint-failure contracts so the rest of the scan still completes. On interruption the dead-code worker and any in-flight oxlint subprocesses are SIGKILL'd (the `AbortSignal` is threaded down to both), so the cap actually reclaims the work instead of leaving orphaned processes running.
  - **Overall deadline**: `REACT_DOCTOR_SCAN_DEADLINE_MS` (default 15 min) backstops any phase not individually capped, raising the new `ScanDeadlineExceeded` reason on the `ReactDoctorError` union. It sits above the sum of the per-phase caps so a scan that legitimately uses those budgets degrades gracefully rather than hard-failing.

  All four caps are env-tunable so the budgets can be raised without a redeploy. The defaults sit well above measured p95, so only the pathological tail is affected — no behavior change for normal scans.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Run dead-code analysis sequentially by default and scale its timeout to the repo size — fixing a silent drop of all dead-code findings on large supply-chain scans.

  Dead-code (deslop reachability) is CPU-bound, like the oxlint lint pass. Running them concurrently oversubscribed the cores: deslop's parse pool and the oxlint pool each size to all cores, so together they demanded ~2x the cores, thrashed, and the parse pass missed its in-worker timeout. On a large repo (where the pass already runs near the cap) the supply-chain pass bleeding into the dead-code phase was enough to tip it over, and the fail-open path then silently dropped EVERY dead-code finding — observed dropping all ~349 findings on ~2/3 of supply-chain-on Sentry scans, with no user-visible error.

  Dead-code now runs strictly after lint with the full core budget — fastest per-phase and never oversubscribed (overlapping two CPU-bound passes buys no wall-clock anyway). `REACT_DOCTOR_DEAD_CODE_OVERLAP=on` still forces the overlap, but the two pools now SPLIT the core budget — deslop's parse pool is capped via the new `DESLOP_PARSE_CONCURRENCY` env and lint shrinks to the remainder — so they sum to the cores instead of doubling them.

  The dead-code phase + in-worker timeouts now scale with the project's source-file count (and inversely with the dead-code core share when overlapped) instead of a flat cap, so a large repo's legitimately-long pass isn't reclaimed before it finishes; the ceiling still reclaims a genuinely wedged worker, and an explicit `REACT_DOCTOR_DEAD_CODE_PHASE_TIMEOUT_MS` override is honored verbatim. This supersedes the previous memory-gated dead-code overlap and replaces the flat dead-code phase cap with the size-scaled budget.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Skip the deslop analysis passes whose output react-doctor discards — an ~8.5x speedup of the dead-code phase on large repos.

  react-doctor consumes only deslop's graph dead-code findings: unused files, unused exports, unused dependencies, and circular dependencies. The dead-code worker projects exactly those four off deslop's result (`check-dead-code.ts` `normalizeResult`); the other ~18 fields deslop computes never cross the worker boundary. Two of deslop's passes produce only discarded output and are the bulk of the runtime: the full-TypeScript-Program **semantic** pass (unused types / enum & class members / misclassified deps), and a set of **code-quality** detectors (duplicate-block / copy-paste detection, complexity hotspots, feature flags, TypeScript smells, private-type leaks, re-export cycles). Profiling a ~9k-file repo (Sentry) showed `generateReport` was ~90% of the phase and duplicate-block detection alone was ~83s of ~130s.

  deslop gains a `reportCodeQuality` flag (default `true`, so deslop used standalone is unchanged) that gates those six code-quality detectors — they were the only expensive detectors still running unconditionally while the cheaper redundancy detectors were already opt-in. react-doctor's dead-code worker now passes both `semantic: { enabled: false }` and `reportCodeQuality: false`.

  Measured on Sentry: deslop drops from ~132s to ~15.5s (8.5x) with byte-identical consumed findings (198 unused files, 10 unused exports, 4 unused deps, 137 cycles), and a full supply-chain-on scan drops from ~142s to ~40s. Skipping these is provably safe — each consumed finding comes from its own detector, independent of the disabled passes — and a parity test locks the invariant so a future deslop change that ever coupled a consumed finding to either pass fails CI first.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Diagnostics are now emitted in a deterministic order across runs (JSON report, terminal output, on-disk dump, and the agent handoff), so two runs of the same repo produce byte-identical ordering instead of the parallel lint pass's arrival order. Lint scans also schedule the largest source files first (LPT batch ordering) for better wall-clock on large repos — a free reordering using the file size the minified-file gate already stat'd. Set `REACT_DOCTOR_LINT_BATCH_ORDERING=arrival` to fall back to discovery order. The diagnostics array content (and the JSON `schemaVersion`) is unchanged — only the ordering becomes deterministic.

- [#906](https://github.com/millionco/react-doctor/pull/906) [`8b91ac8`](https://github.com/millionco/react-doctor/commit/8b91ac8206aa840724420862927b2d3e5200ba36) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix the GitHub Actions setup flow opening duplicate PRs and bundling unrelated local changes ([#904](https://github.com/millionco/react-doctor/issues/904)). Before creating a branch, `openWorkflowPullRequest` now checks for an already-open React Doctor setup PR and surfaces it instead of minting a second timestamped branch, and it bails when the working tree has tracked changes other than the workflow file (which `git checkout -b` + the whole-index `git commit` would otherwise sweep into the PR), falling back to staging the workflow file.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Memoize the large-minified-file stat/sniff so each source path is statted and content-sniffed at most once per process. A full scan enumerates the source tree more than once — `countSourceFiles` during discovery, `listSourceFiles` during the lint pass, and `collectSecurityScanFiles` during the env-check phase — and every `≥20KB` candidate was `statSync`'d (plus a 64KB content read) on each walk. A module-scope path-keyed cache collapses that to a single stat/sniff per file, wired into the existing `clearCaches()` invalidation contract so long-running `diagnose()` consumers still re-read files that change between calls. Behavior is unchanged (identical diagnostics and `sourceFileCount`); this only removes redundant pre-lint syscalls on full scans.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Replace the fixed 16-worker lint ceiling with a memory-and-core-budgeted auto count (up to 32). The auto path now picks `min(cores, floor(availableMemory / 1 GiB))` clamped to `[1, 32]`, where `availableMemory` is `os.totalmem()` floored by the container's cgroup memory limit (read directly, since Node's memory APIs report the host total inside a container). `os.freemem()` is deliberately not used — it excludes reclaimable page cache and reads near-zero on macOS / cache-heavy Linux, which would have collapsed the default scan to a single worker.

  The 1 GiB/worker budget matches the per-worker footprint the old fixed-16 ceiling already tolerated (16 workers on a typical 16 GiB CI box), so machines with at least ~1 GiB per core stay core-bound and unchanged. A 32/64-core runner with enough memory now uses up to 32 workers instead of idling cores behind the old 16; a high-core but memory-starved box or container uses fewer workers so the oxlint native binding doesn't OOM (the existing `EAGAIN`/`ENOMEM` serial replay remains the runtime backstop). Past ~10 workers parallel efficiency already flattens, so this is headroom and OOM-safety, not a proportional speedup.

  The cgroup v2 limit is read from the mount-root `memory.max`, which is the container's limit under the standard cgroup-namespace setup CI runners use; a non-namespaced nested cgroup falls back to the host total (with the serial replay as the backstop).

  Note for `diagnose({ projects })` batch scans: each project's lint pass is budgeted independently against the whole machine, so a batch (default 4 concurrent projects) can now spawn up to `4 × 32` concurrent oxlint processes on a large runner (was `4 × 16`). The per-project `EAGAIN`/`ENOMEM` serial replay still backstops any over-subscription; dividing the per-project memory budget by the batch concurrency is a possible follow-up.

  Explicit `REACT_DOCTOR_PARALLEL=N` and `inspect({ concurrency: N })` pins are now clamped to 32 (was 16). The `[~N workers]` scan suffix can show more than 16 on large runners, and the `oxlint.workers` telemetry distribution (plus the wide-event `workerCount` / `parallel`) now reports the real resolved worker count on the default auto path instead of only when a count was pinned.

- [#908](https://github.com/millionco/react-doctor/pull/908) [`2cadd3f`](https://github.com/millionco/react-doctor/commit/2cadd3fe2cb5b0476b35b1581c0a4c99bcdf1306) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add a once-per-repo migration that pins a mutable `@main` / `@master` React Doctor GitHub Action reference in `.github/workflows/*.yml` to the recommended floating major (`@v2`).

  An unpinned `@main` runs whatever the action's HEAD points to with the workflow's write permissions — a supply-chain risk ([#299](https://github.com/millionco/react-doctor/issues/299)) — and the rewrite also moves the workflow onto the current install- and scan-cached action release. Pinned tags / commit SHAs are deliberate and left untouched, and a different action on `@main` (e.g. `actions/checkout@main`) is ignored. Runs once per repo like the legacy-config migration, rewrites only the ref (owner, comments, and the action's `version:` input are preserved), and logs the change for the user to review and commit (or revert if they intentionally track main).

- [#907](https://github.com/millionco/react-doctor/pull/907) [`7e10716`](https://github.com/millionco/react-doctor/commit/7e10716ae1d3a9b1a9fb7657841c76e5f856a8f0) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Rework the CLI's per-user state tracking into a small lifecycle framework. All onboarding, growth, and migration state now lives behind one store (`cli-state-store.ts`) and one set of primitives (`cli-lifecycle.ts`): **gates** (fire once per machine or per repo, with an outcome and a version), **migrations** (run a code/config update once per repo, tracked), and **invalidation** (bump a gate's/migration's version to re-fire). Onboarding, the CI pitch, the action-upgrade offer, the agent install hint, and the legacy `react-doctor.config.json` → `doctor.config.ts` migration are all expressed on it. The on-disk state file upgrades itself in place on first read, preserving every recorded answer — no user is re-prompted. No change to commands, flags, or output.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add a per-file content-addressed lint cache so repeat scans re-lint only the files whose content changed. On a warm scan the oxlint pass partitions the file list by content hash: unchanged files replay their cached raw diagnostics, and only changed files are re-linted. The five cross-file rules (`no-barrel-import`, `nextjs-missing-metadata`, `nextjs-no-use-search-params-without-suspense`, `no-mutating-reducer-state`, `rn-prefer-expo-image`) — whose verdict for a file can depend on _other_ files — always run fresh in a never-cached sidecar pass, so a dependency change can never serve a stale verdict. Output is byte-identical with the cache on or off (the design invariant), so the score, JSON report, and `inspect()`/`diagnose()` return values are unchanged.

  The cache is on by default and content-hashed (so it survives CI re-clones), and is automatically bypassed in audit mode, when an `extends` lint config is adopted, or when user plugins are configured. Disable it with `REACT_DOCTOR_NO_FILE_CACHE=1`; the existing `REACT_DOCTOR_NO_CACHE=1` now disables both the whole-repo scan cache and this per-file cache. A `cross-file-rules` guard test fails if a future rule starts reading other files without being carved into the always-fresh sidecar. The CLI reports cache effectiveness on its Sentry run event as `lintCacheHitRatio`.

  `oxlint-plugin-react-doctor` now exports `CROSS_FILE_RULE_IDS`, the canonical set of rules whose verdict can depend on other files.

- [#908](https://github.com/millionco/react-doctor/pull/908) [`2cadd3f`](https://github.com/millionco/react-doctor/commit/2cadd3fe2cb5b0476b35b1581c0a4c99bcdf1306) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Persist react-doctor's scan caches across CI runs (plan 10).

  In CI every commit is a fresh, SHA-scoped checkout, so the project-local `node_modules/.cache` never survives between commits — every run recomputes from scratch. This makes the engine's caches survivable:

  - **`REACT_DOCTOR_CACHE_DIR`** (new env): an operator/CI-pinned cache root. The GitHub Action points it at a stable `${runner.temp}` path and persists it with `actions/cache`, so the per-file content-addressed lint cache restores across runs — a PR re-lints only its changed files instead of the whole project. Keyed on the react-doctor version + lockfile + os/arch, with a `restore-keys` partial-hit fallback; the engine re-validates every restored entry by content hash + ruleset hash, so a stale entry simply misses and recomputes (no correctness risk).
  - **Supply-chain on-disk cache** (new): per-PURL Socket artifacts are cached under the cache dir with a 24h TTL (`SUPPLY_CHAIN_CACHE_TTL_MS`), so unchanged dependencies skip the network on repeated scans — locally and in CI — removing the bulk of the Socket fetches a full scan makes. Fail-open (a cache miss/error just fetches; a write failure never sinks the scan) and disabled by the existing `REACT_DOCTOR_NO_CACHE` off-switch.

  The `action.yml` cache wiring ships as an action release (cut a tag after dogfooding). A `--print-cache-key` flag for a tighter (ruleset-exact) actions/cache key is a possible follow-up; the version+lockfile key already restores soundly today.

- [#903](https://github.com/millionco/react-doctor/pull/903) [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Overlap the Socket.dev supply-chain check with the lint pass. The supply-chain
  score lookup is ~100% network-bound and the lint pass is ~100% CPU/subprocess-
  bound, but they previously ran back-to-back. The check now runs on a background
  fiber whose wall-clock overlaps the lint pass, collapsing the two serial phases
  into roughly `max(supplyChain, lint)`. A generous wall-clock budget bounds a
  hung network socket so it can never drag out a scan; on expiry the check fails
  open to no diagnostics — the same outcome as an existing Socket API outage. The
  diagnostic set, ordering, and score are unchanged.
- Updated dependencies [[`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae), [`8bbcca8`](https://github.com/millionco/react-doctor/commit/8bbcca87daf06e60d0fa3005f8ad636fc929e513), [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae), [`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae)]:
  - deslop-js@0.5.8
  - oxlint-plugin-react-doctor@0.5.8

## 0.5.7

### Patch Changes

- [#881](https://github.com/millionco/react-doctor/pull/881) [`50999f4`](https://github.com/millionco/react-doctor/commit/50999f4a09c992d534c86fe248bfdb65dd8ef377) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add a `--debug` flag that prints the run's Sentry trace id at the end of a scan.

  When something looks wrong, run `react-doctor --debug`: it forces a Sentry performance trace for that run (even if `SENTRY_TRACES_SAMPLE_RATE` was turned down) and prints `Sentry trace (mention this when reporting): <id>` as the last line so the id can be pasted into a bug report for maintainers to pull the full trace. It prints on both outcomes — a clean run and a crash (the crash's trace is surfaced even when it happens before the scan span starts). The line goes to stderr, so `--json` / `--score` stdout stays machine-clean. Combining `--debug` with `--no-score` / `--no-telemetry` is rejected up front, since those flags disable the Sentry reporting `--debug` depends on. Telemetry also gains a low-cardinality `debug` run tag so adoption of the flag is visible.

- [#864](https://github.com/millionco/react-doctor/pull/864) [`b317164`](https://github.com/millionco/react-doctor/commit/b317164e3e6bc9a5d7fc0fa4870187a17ba73493) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Make `file:line` diagnostic locations clickable in the terminal, and record which terminal each run uses.

  Diagnostic locations are now wrapped in OSC 8 hyperlinks pointing at each file's absolute path, so supporting terminals (iTerm2, WezTerm, Kitty, Windows Terminal, VS Code, and other VTE-based emulators) turn them into click-to-open links — even in monorepo scans where the displayed path is relative to a sub-project root rather than the terminal's cwd. The visible text is unchanged (`src/App.tsx:12`), the link rides in escape sequences, and terminals without OSC 8 support print it exactly as before. Hyperlinks are auto-detected per terminal and can be forced on/off with the standard `FORCE_HYPERLINK` env var; they are off for non-TTYs, CI, and coding agents (whose output parsers shouldn't see the escapes).

  Telemetry also gains a `terminalKind` run tag (neovim, vscode, iterm, wezterm, kitty, windows-terminal, …) so we can see where React Doctor is actually run. It is a low-cardinality enum with no path, username, or secret.

- [#863](https://github.com/millionco/react-doctor/pull/863) [`740211c`](https://github.com/millionco/react-doctor/commit/740211cf201ee28910c105b59b79e9aa73e1bd45) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add a per-project `scannedFileCount` to the JSON report's `projects[]` entries —
  the number of source files the scan's linter examined (the changed React-eligible
  files in diff mode, the whole source tree in a full scan). It's additive and
  optional, so the `schemaVersion` is unchanged and existing consumers are unaffected.

  This lets the GitHub Action tell "a PR that changed no React-eligible files" (the
  linter examined nothing — `scannedFileCount: 0` for every project) apart from "a
  clean scan of real React changes" (`scannedFileCount >= 1`), which previously
  produced identical reports. The Action now treats the former as a no-op: it skips
  the sticky PR comment entirely and the commit status reads "Skipped — no React
  files changed" instead of a zero-filled score line. A clean scan of real React
  changes still posts its "no issues 🎉" comment.

- [#844](https://github.com/millionco/react-doctor/pull/844) [`eafac9d`](https://github.com/millionco/react-doctor/commit/eafac9d4f1d52f68258306ad037841a981a9d6cf) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Stop recommending the deprecated `--diff` flag in agent-facing guidance ([#834](https://github.com/millionco/react-doctor/issues/834)).

  The CLI "Agent guidance" section, the installed agent hooks, and the `--help` examples all advised running `react-doctor --verbose --diff`, which now prints a deprecation warning on every run. They now recommend the supported `--scope changed` (pass `--base <ref>` to pin the base). The website `llms.txt` and the `react-doctor` skill reference were updated to match.

- [#832](https://github.com/millionco/react-doctor/pull/832) [`f45cb29`](https://github.com/millionco/react-doctor/commit/f45cb297ef89320bfa0b8f5d52ecbfdb3ad3552c) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Fix a false-positive `deslop/unused-file` for a file imported only by a file in `ignore.files`. Ignored files are now kept in the dead-code dependency graph (only their reporting is suppressed), so a module reachable solely through an ignored file is no longer flagged as unused.

- [#851](https://github.com/millionco/react-doctor/pull/851) [`1e260c5`](https://github.com/millionco/react-doctor/commit/1e260c5d219391dbdf18e1cfd729dbc97b3806fb) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Show the "Add React Doctor to CI" and "install React Doctor" pitches once per repo instead of on every scan.

  The post-scan handoff re-asked the CI question on every run, and the agent install hint re-printed every run because its opt-out store was built but never written. Both now record a per-repo answer (reusing the existing once-per-repo `Conf` pattern) and stay quiet afterward — the first-run experience is unchanged, only the repetition stops.

  The agent copy-prompt no longer carries the CI marketing preamble at all. The interactive handoff prompt is now the single once-per-repo pitch, so the agent is never instructed to re-ask what the user was just asked — capable agents were flagging that preamble as social-engineering and it was eroding trust in the actual diagnostics.

- [#848](https://github.com/millionco/react-doctor/pull/848) [`431e515`](https://github.com/millionco/react-doctor/commit/431e515260a209088c2305c6372249009dd95474) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Stop a broken `eslint-plugin-react-hooks` install from sinking the whole lint pass, and fix the misleading error it produced (issue [#833](https://github.com/millionco/react-doctor/issues/833)).

  When the optional `react-hooks-js` (React Compiler) plugin can't be imported in the user's environment, oxlint fails the entire config load — which previously dropped every curated react-doctor diagnostic too and left the scan with `skippedChecks: ["lint"]` and zero results. The oxlint error is also multi-line, and the 200-char error preview truncated its plugin path mid-string (often right at `…/node_modules/`), so it read as react-doctor passing an invalid directory rather than a plugin that failed to load.

  - **Graceful degradation:** the oxlint runner now detects a `react-hooks-js` plugin-load failure and retries once with that plugin (and its compiler rules) dropped — mirroring the existing adopted-`extends` fallback. The curated react-doctor rules, dead-code, and environment checks all still run; only the React Compiler rules are skipped, surfaced as a clear `lint:partial` note that includes oxlint's real underlying reason.
  - **Readable error:** the unparseable-output preview grew from 200 to 600 chars so the full plugin path and the underlying `Error:` line survive instead of being cut at `…/node_modules/`.

- [#857](https://github.com/millionco/react-doctor/pull/857) [`17389ba`](https://github.com/millionco/react-doctor/commit/17389ba4feb07a54727100623b1b5a4ecc061e85) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Show a syntax-highlighted source snippet in `react-doctor why <file>:<line>`.

  The `buildCodeFrame` util already powers the source frames in the scan summary, but the `why` command (the single-location explain path) never called it — so explaining a diagnostic printed the rule, category, help, and suppression hint with no view of the offending code. It now renders the same code frame directly under the headline, with the caret on the offending column (or the whole line span for a multi-site diagnostic). When the file can't be read or the line is minified, it falls back to the existing text-only output.

- [#882](https://github.com/millionco/react-doctor/pull/882) [`a9d2713`](https://github.com/millionco/react-doctor/commit/a9d27134c4a5124b30f7a82f4ac3e4fd3339845c) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Group findings that a single fix resolves into one root-cause task.

  Several findings can share one fix — e.g. four `useEffect`s that reset state on the same prop change all clear with a single `key` prop. Those findings now carry a shared `fixGroupId` in the JSON report and the on-disk `diagnostics.json` dump, so a tool that turns findings into work items counts one fix as one task instead of N. The terminal labels such a group "One fix clears all N findings", and the agent handoff frames it as a single task ("one fix · N sites") and tells the agent to group by `fixGroupId`.

  Grouping is presentation-only and keyed on identical (file, rule, message) for an allowlist of rules where the same message means the same fix — the state-on-prop-change family today (`no-derived-state-effect`, `no-adjust-state-on-prop-change`, `no-reset-all-state-on-prop-change`, and the `no-derived-state` / `no-derived-useState` rules). The score is unchanged — it already de-weights repeated same-rule findings and never reads the new field. `fixGroupId` is an additive optional field, so existing JSON consumers are unaffected.

- [#859](https://github.com/millionco/react-doctor/pull/859) [`44db3e0`](https://github.com/millionco/react-doctor/commit/44db3e0546fe0518b79e0aa2636754dcccda2939) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Improve disable-directive handling for react-doctor rules:

  - `// react-doctor-disable-line` / `-next-line` (and `ignore.rules` / rule lookups) now accept a rule's bare short id, e.g. `no-eval` for `react-doctor/no-eval` — the unqualified form people reach for first.
  - When an `eslint-disable` / `oxlint-disable` directive names a react-doctor rule by an id oxlint can't bind to a plugin rule — a bare short id (`no-eval`) or a legacy plugin prefix (`react/jsx-key`), whether inline or as a file-level block disable — the diagnostic now carries a hint to use the full `react-doctor/<id>` key.

- [#884](https://github.com/millionco/react-doctor/pull/884) [`869f220`](https://github.com/millionco/react-doctor/commit/869f220d97c1c30cb3e0d6897833f9db372667bb) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Warn before mass-fixing a migration-scale bucket. When a single rule spans dozens of files (≥ `MIGRATION_SCALE_RULE_FILE_COUNT`, default 40), the report now prints a "Migration-scale change: sample before you sweep" advisory. It names the rule(s), explains the review risk, and points at `npx react-doctor@latest <path>` to scope the work down one area at a time.

  The same guidance reaches coding agents. A new "Agent guidance" line and an inline note on any migration-scale bucket in the agent handoff prompt tell the agent to fix a representative sample, confirm the recipe holds, and get the code owner's sign-off before changing the rest, instead of mass-fixing a broad pattern in one unreviewed pass.

  A new wide-event attribute (`migration.largestRuleBucketFiles`, plus `migration.largestRuleBucketSites` and `migration.largestRuleBucketRule`) records the widest-blast-radius rule per scan, so the threshold can be calibrated against real runs. No change to the score, exit code, or JSON report.

- Updated dependencies [[`424d8f9`](https://github.com/millionco/react-doctor/commit/424d8f9f914ff98b791af6b1f88337922c80c8ef), [`81bbfcc`](https://github.com/millionco/react-doctor/commit/81bbfcc39a0ae2f7d92ebb8860d854d09a60344d), [`937a7ca`](https://github.com/millionco/react-doctor/commit/937a7ca8a1b066a62210dc4a11149b9180dc9851), [`b8170f8`](https://github.com/millionco/react-doctor/commit/b8170f814c079d7bbc9e7796dd13646a6e8175fe), [`3f7d0e7`](https://github.com/millionco/react-doctor/commit/3f7d0e7ddb055b4970cba2b393ce14f6615732e4), [`6b8e756`](https://github.com/millionco/react-doctor/commit/6b8e756c40fe300634aec766edb00cbec73d8bc4), [`03301fc`](https://github.com/millionco/react-doctor/commit/03301fcdf4adcf256ef7ef7ed83f5566181ab371), [`44db3e0`](https://github.com/millionco/react-doctor/commit/44db3e0546fe0518b79e0aa2636754dcccda2939), [`5b742fa`](https://github.com/millionco/react-doctor/commit/5b742fa28c96443bd5bbd6348ad5aba55e17405c), [`8908f98`](https://github.com/millionco/react-doctor/commit/8908f98d02ad65e58d740ab948f8111948592cb9), [`451beeb`](https://github.com/millionco/react-doctor/commit/451beeb28405aa6810946e3311dfc7fb8de74632)]:
  - oxlint-plugin-react-doctor@0.5.7

## 0.5.6

### Patch Changes

- [#812](https://github.com/millionco/react-doctor/pull/812) [`ea3b827`](https://github.com/millionco/react-doctor/commit/ea3b8278996613114c9c671afe292193388741c0) Thanks [@aidenybai](https://github.com/aidenybai)! - Add five `security-scan` rules distilled from security-researcher writeups and the deepsec scanner-matcher catalog, closing CWE shapes the bucket didn't cover:

  - **`unsafe-json-in-html`** — `JSON.stringify(...)` embedded in `dangerouslySetInnerHTML` or inline `<script>` markup. `JSON.stringify` does not HTML-escape, so data containing `</script>` or `<` breaks out — the classic SSR data-hydration XSS. Suppressed when an HTML-safe serializer (serialize-javascript, devalue, superjson) or `\u003c` escaping is used.
  - **`jwt-insecure-verification`** — the JWT `none` algorithm (`alg: none` / `algorithms: ["none"]`), which disables signature verification and lets any forged token through. (Detecting an unpinned `jwt.verify` precisely needs scope-aware analysis, so that is left to a future AST rule.)
  - **`secret-in-fallback`** — a secret-shaped env var with a hardcoded string fallback (`process.env.STRIPE_SECRET_KEY ?? "<hardcoded>"`): a committed secret that also makes the app fail open when the var is unset. Skips public vars (PUBLIC/PUBLISHABLE/ANON) and placeholder defaults.
  - **`request-body-mass-assignment`** — spreading or merging request input (`{ ...req.body }`, `Object.assign(target, req.body)`, lodash `merge`/`defaultsDeep`) without a field allowlist: mass assignment (client-set owner/role/price columns) or prototype pollution.
  - **`insecure-session-cookie`** — auth/session cookies exposed to JavaScript: `httpOnly: false`, set via `document.cookie`, or a bare `res.cookie("session", value)` / `cookies().set(...)` with no options.

  All five register through `defineRule` with a project-level `scan`, carry the `Security` category and `security-scan` tag, and are silenced by `react-doctor rules ignore-tag security-scan` like the rest of the family.

- [#824](https://github.com/millionco/react-doctor/pull/824) [`cf9e05b`](https://github.com/millionco/react-doctor/commit/cf9e05be8ee1f1781878c28b8342490ec11c176f) Thanks [@aidenybai](https://github.com/aidenybai)! - Show the full file total when the scan hands off to dead-code analysis, so the live counter no longer looks stuck below `N` ([#815](https://github.com/millionco/react-doctor/issues/815)).

  The linter already emits a final `(N, N)` progress tick when its last batch finishes, but ora throttles renders to its frame interval — that last frame was overwritten by the `"Analyzing dead code…"` text before it ever painted, so the spinner appeared to freeze at whatever value the smooth-creep timer last drew (e.g. `80/165`). Every file was always scanned; only the counter looked short. The dead-code phase now reads `Scanned N files, analyzing dead code…`, keeping the complete count visible for the whole (longer) dead-code pass.

- [#819](https://github.com/millionco/react-doctor/pull/819) [`5fc0e27`](https://github.com/millionco/react-doctor/commit/5fc0e270c9a15d25be96ef982755cea81065d141) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix false positives reported in the security and TanStack rules:

  - **`query-destructure-result`** ([#818](https://github.com/millionco/react-doctor/issues/818)): only flags `useQuery`/`useSuspenseQuery`/… when they actually come from a TanStack Query package (`@tanstack/*-query`, legacy `react-query`). A same-named hook imported from elsewhere — notably Convex's `useQuery` from `convex/react`, which returns the data directly — is no longer flagged.
  - **`artifact-env-leak` / `artifact-secret-leak`** ([#816](https://github.com/millionco/react-doctor/issues/816), [#817](https://github.com/millionco/react-doctor/issues/817)): no longer treat server-side or dev-mode Next.js output as browser artifacts. `.next/dev/server/**` (dev source maps), any `.next/**/server/**`, `.output/server/**`, and the dev server's `.next/dev/**` output are excluded; production browser bundles (`.next/static`, `dist/assets`, `public/`, …) are still scanned.
  - **`repository-secret-file`** / **`key-lifecycle-risk`** ([#813](https://github.com/millionco/react-doctor/issues/813)): no longer flag a credential/key file that git ignores — a local-only, gitignored `.env` is not "checked into the repository". Findings are dropped only when git definitively reports the path as ignored (the finding stands when there is no repo or git is unavailable).
  - **`webhook-signature-risk`** ([#814](https://github.com/millionco/react-doctor/issues/814)): recognizes a delegated verification helper (a call pairing a verify-ish verb with a security noun, e.g. `isValidSecret(...)`, `verifySignature(...)`, `checkWebhookHmac(...)`) as verification evidence, so an extracted `timingSafeEqual` comparison in another module no longer trips the rule.

- [#812](https://github.com/millionco/react-doctor/pull/812) [`ea3b827`](https://github.com/millionco/react-doctor/commit/ea3b8278996613114c9c671afe292193388741c0) Thanks [@aidenybai](https://github.com/aidenybai)! - Add a `supabase-table-missing-rls` security-scan rule. It flags a Supabase migration (`supabase/migrations/**`, `supabase/schemas/**`) that runs `create table` for a public-schema table but never enables Row Level Security — the highest-impact and most common Supabase misconfiguration, because RLS is OFF by default for SQL-created tables, so every row is readable and writable with the public anon key. It targets the same misconfiguration Supabase's own `rls_disabled_in_public` database linter flags, and the gap that turns the public anon key into the service key.

  The existing `supabase-rls-policy-risk` only caught an explicit `disable row level security`; this complements it by catching the far more common "never enabled it" case. RLS is checked per table — each `create table` must have an `alter table <name> enable row level security` for that same table, after the create (a sibling table enabling RLS, or a policy without enabling it, does not vouch). SQL comments and string literals are ignored, non-public/Supabase-managed schemas (`auth.`, `storage.`, a `private.` schema, …) are skipped, and the rule is scoped to the `supabase/` directory so plain Drizzle/Prisma `.sql` migrations are not flagged. The scan runs per migration file, so enabling RLS in a _different_ migration than the `create table` is not detected — the same-file pattern (what Supabase tooling emits) is the supported case. Like the rest of the family it carries the `security-scan` tag and is silenced by `react-doctor rules ignore-tag security-scan`.

- [#823](https://github.com/millionco/react-doctor/pull/823) [`bac7c82`](https://github.com/millionco/react-doctor/commit/bac7c82950e2392ac4b21448f3e9cf86b605567f) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix a supply-chain scan crash on npm dist-tags and wildcards ([#807](https://github.com/millionco/react-doctor/issues/807)).

  `resolveConcreteVersion` called `semver.minVersion(spec)` directly, but `semver` **throws** (`TypeError: Invalid comparator: latest`) on a non-range spec instead of returning `null`. Any full scan — or PR scan touching `package.json` — containing a dist-tag like `"trigger.dev": "latest"` (or `"next"`) crashed before the Socket fail-open path could run (regression from [#804](https://github.com/millionco/react-doctor/issues/804), affecting 0.5.3–0.5.5).

  The spec is now validated with `semver.validRange` before resolving its floor: dist-tags and other non-ranges are skipped (nothing to score), as is a wildcard-only range (`*`/`x`/`X`), which previously resolved to a synthetic `0.0.0` and scored a version nobody pinned. Real ranges (`^1.2.3`, `1.x`, `>=2 <3`) and protocol/URL specs (`workspace:`, `file:`, `npm:`, `git+…`) are unchanged.

- Updated dependencies [[`ea3b827`](https://github.com/millionco/react-doctor/commit/ea3b8278996613114c9c671afe292193388741c0), [`5fc0e27`](https://github.com/millionco/react-doctor/commit/5fc0e270c9a15d25be96ef982755cea81065d141), [`ea3b827`](https://github.com/millionco/react-doctor/commit/ea3b8278996613114c9c671afe292193388741c0)]:
  - oxlint-plugin-react-doctor@0.5.6

## 0.5.5

### Patch Changes

- Updated dependencies [[`e90eb7a`](https://github.com/millionco/react-doctor/commit/e90eb7acbfc4e06de68de2cb6a96d3242f72963e)]:
  - oxlint-plugin-react-doctor@0.5.5

## 0.5.4

### Patch Changes

- [#744](https://github.com/millionco/react-doctor/pull/744) [`eacdcf2`](https://github.com/millionco/react-doctor/commit/eacdcf2e65d6755fc000c6e05d8b76a49440adfb) Thanks [@aidenybai](https://github.com/aidenybai)! - Add a project-level security file scan: 36 first-class scan rules (leaked artifact secrets and env dumps, permissive Firebase/Supabase rules, raw SQL injection risk, unsafe webhook signature comparisons, committed private key material, public debug artifacts, …) ship in the oxlint plugin as ordinary `defineRule` modules that declare a project-level `scan` instead of AST visitors and run in `@react-doctor/core`'s environment-check phase over one bounded whole-tree walk — covering shipped bundles, dotenv/config files, SQL, and Firebase rules files that per-file linting never sees.

  Scan rules register metadata (id, title, severity, recommendation, `Security` category, `security-scan` tag) like any other rule but carry a project-level `scan` instead of AST visitors, so their findings flow through the standard diagnostic pipeline: per-rule and per-category severity overrides, inline disables, and output `surfaces` now apply to scan-rule diagnostics, and `react-doctor rules ignore-tag security-scan` (config `ignore.tags`) silences the whole family. They never appear in generated oxlint configs or the ESLint presets — they only execute through React Doctor's scan. A plain `--diff` / `--staged` scan skips them like the other whole-project checks, and the gate is now diff mode itself rather than the presence of include paths, so projects configuring `ignore.files` get the security scan too.

- [#744](https://github.com/millionco/react-doctor/pull/744) [`eacdcf2`](https://github.com/millionco/react-doctor/commit/eacdcf2e65d6755fc000c6e05d8b76a49440adfb) Thanks [@aidenybai](https://github.com/aidenybai)! - Remove the `--sfw` demo flag (the standalone Socket.dev supply-chain score listing that printed every direct dependency's score and exited).

  The Socket.dev supply-chain **check** is unaffected — it still runs during normal full scans (and on diff scans whose `package.json` changed) and its scores still appear in the JSON report. Only the standalone listing is gone, along with its demo-only internals (`collectSupplyChainScores`, the `DependencyScore` type, the monorepo-wide dependency collector, and the score-table renderer).

- Updated dependencies [[`eacdcf2`](https://github.com/millionco/react-doctor/commit/eacdcf2e65d6755fc000c6e05d8b76a49440adfb), [`eacdcf2`](https://github.com/millionco/react-doctor/commit/eacdcf2e65d6755fc000c6e05d8b76a49440adfb)]:
  - oxlint-plugin-react-doctor@0.5.4

## 0.5.3

### Patch Changes

- [#804](https://github.com/millionco/react-doctor/pull/804) [`022790b`](https://github.com/millionco/react-doctor/commit/022790bf9e62a69a9649910edf5a07e1ee8c639d) Thanks [@NisargIO](https://github.com/NisargIO)! - Clearer Socket supply-chain diagnostics (`socket/low-supply-chain-score`). When Socket returns a concrete alert, the message now names it — e.g. a critical "known malware" alert, the offending file, and a one-line description — instead of only a bare score; when it doesn't (metric-driven dips like CVE-only scores), the message explains what the failing axis means. The help is now axis-aware: remove a package flagged as compromised, upgrade past known vulnerabilities (`npm audit`), or vet-and-raise the threshold — rather than a generic "update or replace". The headline leads with the exact failing axis and collapses the redundant "declared as X, scored at X" phrasing (a range now reads `pkg@floor (lowest version "^x.y.z" allows)`). JSON report shape is unchanged (`schemaVersion: 1`).

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.5.3

## 0.5.2

### Patch Changes

- [#767](https://github.com/millionco/react-doctor/pull/767) [`486c68f`](https://github.com/millionco/react-doctor/commit/486c68f655117819dc268f2b0715ed5b5bebce84) Thanks [@rayhanadev](https://github.com/rayhanadev)! - The GitHub Action's `blocking` input now defaults to `none` (advisory) instead of `error`. Every PR still gets the full React Doctor report — the sticky summary comment, inline review comments, and a commit status with the health score — but the check no longer fails on findings, so a brand-new install can't red-X a teammate's PR on day one (trust-before-gate). To turn the gate back on, set `blocking: warning` (fail on any finding) or `blocking: error` (fail on error-severity findings) on the action. The generated `react-doctor.yml` documents this inline.

  Note: this changes behavior for existing `millionco/react-doctor@v2` workflows that never set `blocking` — they were gating on error-severity findings and will now run advisory. Add `blocking: error` to the action's `with:` block to keep the previous behavior.

  The CLI / config default is unchanged: `react-doctor` (and `--blocking` / the `blocking` config key) still defaults to `error`, so local runs, pre-commit hooks, and non-action CI keep failing on error-severity findings.

- [#766](https://github.com/millionco/react-doctor/pull/766) [`94f9f4f`](https://github.com/millionco/react-doctor/commit/94f9f4fe98207181958f82275b41d94963bc73a2) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Bump `engines.node` to `^20.19.0 || >=22.13.0` so the declared support range matches transitive dependencies (`eslint-scope@9`, `eslint-visitor-keys@5` require `^22.13.0`), preventing EBADENGINE warnings on npm and hard install failures on Yarn 1 under Node 22.12.x.

- [#731](https://github.com/millionco/react-doctor/pull/731) [`1ca6f0e`](https://github.com/millionco/react-doctor/commit/1ca6f0ead3d69ddf4feababb54ddeea8d8c0d01d) Thanks [@aidenybai](https://github.com/aidenybai)! - Bundle Effect into the published CLI so `npx react-doctor@latest` no longer installs Effect's `ini@7` dependency and avoids the Node 22.19 engine warning.

- [#791](https://github.com/millionco/react-doctor/pull/791) [`22268f7`](https://github.com/millionco/react-doctor/commit/22268f70ac2a557dd6170fb582eb020c4e9d3cf0) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Cap the `oxlint` dependency to `>=1.66.0 <1.67.0`. oxlint 1.67.0 added an optional peer dependency on `vite-plus`, which in pnpm workspaces that install `vite-plus` at the root forces a second peer-resolution context for the Vite+ toolchain. That split installs a duplicate copy of the Vitest fork (`@voidzero-dev/vite-plus-test`), and test runs fail at collection with `Vitest failed to find the current suite` because hooks register in one copy while suites live in the other ([#699](https://github.com/millionco/react-doctor/issues/699)). Pinning below 1.67 keeps react-doctor's oxlint free of the `vite-plus` peer edge, so pnpm dedupes the toolchain back to a single instance.

- [#793](https://github.com/millionco/react-doctor/pull/793) [`9cc6555`](https://github.com/millionco/react-doctor/commit/9cc655591e85b90734f23a19f3181cbe1625fae8) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Carry the React Compiler bail-out reason in the primary diagnostic message. `react-hooks-js/*` diagnostics previously all rendered the same generic "This component misses React Compiler's automatic memoization…" message, with the specific reason relegated to `help`. The message now includes the first line of the compiler's reason (e.g. `useMemo() callbacks may not be async or generator functions`) so contexts that only show the message explain _why_ the compiler bailed; the reason's remaining lines stay in `help`, so the rendered message + suggestion never repeat the same sentence. `todo` diagnostics keep the generic message — their reasons are compiler-internal work notes, not user-facing copy. Because diagnostics dedupe on their full message, two _different_ bail-out reasons anchored at the same source location now survive as two diagnostics instead of collapsing into one, so counts can rise slightly on affected projects.

- [#800](https://github.com/millionco/react-doctor/pull/800) [`3de9106`](https://github.com/millionco/react-doctor/commit/3de910612de481a063ff19c6c7b2c62f0098411a) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Load `doctor.config.ts` files that import `defineConfig` from `react-doctor/api` even when the scanned repo has no installed node_modules (e.g. the GitHub Action runs the CLI via `npm exec` without installing the repo's dependencies). The config loader now retries the load with `react-doctor/api` aliased to the running package's own copy instead of silently falling back to default config.

- [#769](https://github.com/millionco/react-doctor/pull/769) [`2f26228`](https://github.com/millionco/react-doctor/commit/2f26228e36cfe64a430a41596d7b1053d6d7d307) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Consolidate the scan-scope controls into one `--scope` flag (and `scope` config option) with four values, shared verbatim by the CLI and the GitHub Action:

  - `full` (default) — the whole project, every issue. Whole-project checks (dead-code, environment, supply-chain) run only here.
  - `files` — only the files changed vs the base, with all issues in them (no compare-to-main). What `--staged` and an uncommitted `--diff` did.
  - `changed` — only issues the change introduced vs the base (the baseline delta). What `--diff <base>` and the action's `scope: changed` did.
  - `lines` — only issues on the lines the change actually touched. New: previously this scoping existed only inside the GitHub Action's inline-review-comment step; it now lives in the engine, so the CI gate, score display, summary, and inline comments all honor one scope.

  `--base <ref>` sets the comparison base for `files` / `changed` / `lines` (auto-detected when omitted). Behavior is unchanged by default: the CLI `--scope` defaults to `full` and the action `scope` input still defaults to `changed`. `--diff` / `config.diff` keep working as a deprecated alias (`--diff <base>` → `--scope changed --base <base>`, `--diff false` → `--scope full`) and emit a one-time deprecation warning; `--staged` is retained as the source selector and composes with `--scope files` / `--scope lines`.

- [#795](https://github.com/millionco/react-doctor/pull/795) [`04e72a4`](https://github.com/millionco/react-doctor/commit/04e72a4d563b792af09c15f069ce9d523a9c538c) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Diagnostics in test, spec, fixture, and Storybook files are now labeled with their file context. The terminal report and the per-rule text dumps tag those sites as `(test file)` / `(story file)` so a finding in a spec doesn't read as a production problem, and each diagnostic in the JSON report carries an optional `fileContext` field (`"test"` / `"story"`; omitted for production files). The classification reuses the same path heuristics that already drive test-noise auto-suppression, so the label and the suppression can never disagree.

- [#784](https://github.com/millionco/react-doctor/pull/784) [`038aaf7`](https://github.com/millionco/react-doctor/commit/038aaf78c12f7f9a2699f46d3a6aa304dc69fc12) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix a false positive in `nextjs-missing-metadata` ([#775](https://github.com/millionco/react-doctor/issues/775)): an App Router page is no longer flagged as "missing metadata for search previews" when it inherits `metadata` / `generateMetadata` from a co-located or ancestor `layout.*`. Next.js merges metadata down the segment chain, so a page covered by a parent layout's title/description already has search-preview metadata. The rule now walks up the App Router directory tree (bounded, stopping at `app/`) and stays quiet when an ancestor layout supplies metadata; pages with no metadata anywhere in the chain are still flagged.

- [#768](https://github.com/millionco/react-doctor/pull/768) [`a64093c`](https://github.com/millionco/react-doctor/commit/a64093c8a14255dc2108d834d56f4d21b9d9ac60) Thanks [@rayhanadev](https://github.com/rayhanadev)! - CI onboarding now resolves the repository's actual default branch instead of assuming `main`. The pull request opened during setup asks GitHub (`gh repo view`) for the default branch — falling back to `origin/HEAD`, then `main`/`master` — and uses it as the PR base, and the installed workflow's push trigger scans that same branch (`master`, `develop`, …) so the health-score trend works on repos whose default branch isn't `main`.

- [#783](https://github.com/millionco/react-doctor/pull/783) [`a48fb06`](https://github.com/millionco/react-doctor/commit/a48fb06ffbe7221655e18529fcc954ecae17a22f) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Add a `--output-dir <dir>` flag that writes the full diagnostics dump (diagnostics.json + one .txt per rule) to a directory of your choice instead of a random temp folder, prints the written path whenever the flag is set (previously `--verbose`-only), and makes the agent handoff reuse that directory instead of writing a second temp copy. Without the flag, behavior is unchanged.

- [#792](https://github.com/millionco/react-doctor/pull/792) [`19d99ee`](https://github.com/millionco/react-doctor/commit/19d99eee1e91d1748fe7e80776fe3d5e6a1c59f2) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Title `react-hooks-js/todo` diagnostics "React Compiler doesn't support this syntax" instead of the generic "React Compiler can't optimize this" headline. The `todo` rule fires when the compiler bails out on syntax it doesn't handle yet, so the headline now says what actually happened.

- [#801](https://github.com/millionco/react-doctor/pull/801) [`0f91fa3`](https://github.com/millionco/react-doctor/commit/0f91fa36b8b26ef78f2fc64b5cba2ff2e3ba4e9b) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Add `rn-no-metro-babel-runtime-version` — warns when a babel config uses `module:@react-native/babel-preset` without an `enableBabelRuntime` version. Without a version the preset can duplicate Babel runtime helpers across files instead of importing them once from `@babel/runtime`, increasing the JS bundle (facebook/react-native#57123). It fires as a `warning` (a bundle-size optimization, not a broken build, so it never blocks CI on the default React Native config), only when the preset is referenced as a real string literal (Expo's `babel-preset-expo` and comment mentions are unaffected), and treats `enableBabelRuntime: true`/`false` as still missing a version.

- [#790](https://github.com/millionco/react-doctor/pull/790) [`f52bd07`](https://github.com/millionco/react-doctor/commit/f52bd0737527df9ab81f3746e64bdb5ac1defbc7) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Fix false positives in `rn-no-raw-text` ([#788](https://github.com/millionco/react-doctor/issues/788)) for custom components that forward their children into a `<Text>`: the in-file wrapper detection now recognizes components that render `{children}` (or `{props.children}`) inside a nested `<Text>` (the `<View><Text>{children}</Text></View>` shape), not just components whose returned root is a `<Text>`. Detection also handles parenthesized `return (...)` bodies, `memo`/`forwardRef`-wrapped components, fragment roots, conditional and logical returns, early returns inside `if` branches, renamed destructured children (`{ children: content }`), the `<Text children={children} />` prop form, wrappers that forward through another in-file wrapper, children aliased to a variable or destructured from props in the body, props spreads that carry children (`<Text {...props} />`, `<Text {...rest} />`, `<Text {...this.props} />`), class components, and `styled(Text)` / `styled.Text` factories. The rule is also tagged `test-noise`, so it no longer fires in test/story files — raw text rendered through React Native Testing Library never ships to users, and cross-file wrappers (an imported `<Chip>Test Chip</Chip>` in a `.test.tsx`) were the main source of unfixable noise there.

- [#780](https://github.com/millionco/react-doctor/pull/780) [`f5f539a`](https://github.com/millionco/react-doctor/commit/f5f539a1a3c6609136808a0d0e091669d8443584) Thanks [@rayhanadev](https://github.com/rayhanadev)! - The Socket supply-chain check now gates on the security axes (supply chain, vulnerability) instead of Socket's `overall` score, and the diagnostic names the exact axis that failed. Socket's `overall` is its lowest axis, so a package with perfect security scores could fail the Security gate purely on quality/maintenance — `@types/bun` was reported as having a "supply-chain score of 48" while socket.dev showed Supply Chain 100 (issue [#770](https://github.com/millionco/react-doctor/issues/770)). Known-bad packages (`event-stream@3.3.6`, vulnerable `minimist`/`lodash` releases) are still flagged via their vulnerability axis, and the reported number now always matches the axis named on the socket.dev package page.

- Updated dependencies [[`94f9f4f`](https://github.com/millionco/react-doctor/commit/94f9f4fe98207181958f82275b41d94963bc73a2), [`038aaf7`](https://github.com/millionco/react-doctor/commit/038aaf78c12f7f9a2699f46d3a6aa304dc69fc12), [`fee3fc4`](https://github.com/millionco/react-doctor/commit/fee3fc436e502ad4a6609ab8bda9c9a782d8ecd7), [`c4f0e60`](https://github.com/millionco/react-doctor/commit/c4f0e607b6092485d226c0d67c783270f4eec8b2), [`f52bd07`](https://github.com/millionco/react-doctor/commit/f52bd0737527df9ab81f3746e64bdb5ac1defbc7), [`7c88165`](https://github.com/millionco/react-doctor/commit/7c8816575aff26f11b5099c7ef009c4793fe260f)]:
  - oxlint-plugin-react-doctor@0.5.2

## 0.5.1

### Patch Changes

- Updated dependencies [[`77a70ab`](https://github.com/millionco/react-doctor/commit/77a70ab8a78dd21dc305a6c2b924e4bbc44058ce)]:
  - oxlint-plugin-react-doctor@0.5.1

## 0.5.0

### Minor Changes

- [#756](https://github.com/millionco/react-doctor/pull/756) [`93d4eec`](https://github.com/millionco/react-doctor/commit/93d4eecdb8e9e339f4258e67fcfc3649e2024ede) Thanks [@NisargIO](https://github.com/NisargIO)! - React Doctor now runs on repositories that don't depend on React. Previously a scan hard-failed with `No React project found` / `No React dependency`, even though many checks (security, bundle size, JS performance, architecture, and the Zod rules) are framework-agnostic and apply to any TypeScript / JavaScript codebase.

  A project is now analyzable when it has source files, with or without React. A bare directory of TypeScript files — including a monorepo's `packages/` subfolder that has no `package.json` of its own — is scanned by inheriting dependency/framework detection from the enclosing workspace root.

  React-flavoured rules stay off without React. A new `react` capability (set only when React or Preact is present) gates every React-runtime rule family (hooks, JSX, accessibility, render performance, React state) plus any rule tagged `react-jsx-only`, so hook/component-name heuristics like `rules-of-hooks`, `no-legacy-class-lifecycles`, and `no-nested-component-definition` can't false-fire on ordinary TypeScript. Once React (or Preact) is detected, every rule behaves exactly as before.

- [#747](https://github.com/millionco/react-doctor/pull/747) [`a254414`](https://github.com/millionco/react-doctor/commit/a2544146668e8cbaa77d0d846eb252acf083a0ba) Thanks [@NisargIO](https://github.com/NisargIO)! - Add a `--sfw` demo flag that prints the Socket.dev supply-chain score (0–100) of every direct dependency — across every workspace `package.json` in a monorepo, de-duplicated by `name@version` — color-coded and sorted worst-first, then exits without running a scan. Scores come from Socket's free, keyless PURL endpoint (the same one the supply-chain check uses).

- [#747](https://github.com/millionco/react-doctor/pull/747) [`a254414`](https://github.com/millionco/react-doctor/commit/a2544146668e8cbaa77d0d846eb252acf083a0ba) Thanks [@NisargIO](https://github.com/NisargIO)! - Add a Socket.dev supply-chain score check. Every direct dependency in `package.json` is scored against Socket's free, keyless PURL endpoint (the same lookup Socket Firewall's free tier uses) and any dependency whose Socket score falls below `supplyChain.minScore` (default `50`, 0–100 scale) produces a `Security` diagnostic anchored at the offending `package.json` entry. At the default `severity: "error"` a low score fails the scan at the standard `blocking` gate.

  The check runs by default; opt out with `supplyChain: { enabled: false }`. It is fail-open (per-package timeouts / network failures are skipped, never sinking the scan). A plain `--diff` / `--staged` scan skips it like the other whole-project checks, but a diff that edits a `package.json` (including any workspace's in a monorepo) still scores that project's dependencies — so a PR that adds or bumps a dependency is covered. `next` is excluded (its framework-specific risks are already covered by the Next.js / server-components rules).

### Patch Changes

- [#739](https://github.com/millionco/react-doctor/pull/739) [`829655c`](https://github.com/millionco/react-doctor/commit/829655c4049342fc0b967e8c60c865f1586875a4) Thanks [@NisargIO](https://github.com/NisargIO)! - CI setup: collapsed the multi-line inline comments in the generated `.github/workflows/react-doctor.yml` to a single explanatory sentence per trigger and one line for the concurrency block, and dropped the permissions comment (the four well-named keys are self-explanatory). The resulting workflow still configures the same triggers, permissions, and action ref — just with less scrolling for new users.

- [#729](https://github.com/millionco/react-doctor/pull/729) [`25cc69b`](https://github.com/millionco/react-doctor/commit/25cc69bd8fb64d395d33562439e8f50660f9b7b2) Thanks [@aidenybai](https://github.com/aidenybai)! - Fold the standalone `doctor-explain` skill into the `react-doctor` skill as `references/explain.md`.

  Rule-explanation and config-tuning guidance now ships as an on-demand reference inside the primary skill (per the agentskills.io `references/` convention) instead of a separate sibling skill. `react-doctor install` installs a single skill, and the dead bundled-sibling-skill install machinery is removed.

- [#752](https://github.com/millionco/react-doctor/pull/752) [`5b06a86`](https://github.com/millionco/react-doctor/commit/5b06a865faf1cb02acbd9492eeaa9abe92336aa7) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Name every unused dependency in the verbose warning tail.

  Unused-dependency warnings all report at the same line-less location (`package.json:0`), so the dim location header collapsed every finding into one line and dropped the package names — leaving only a generic `deslop/unused-dependency ×N` line ([#690](https://github.com/millionco/react-doctor/issues/690)). `react-doctor --verbose` now lists each `deslop/unused-dependency` and `deslop/unused-dev-dependency` by name, with the shared "why" explanation shown once instead of repeated per package. Errors and code-frame rendering are unchanged.

- Updated dependencies [[`b4b79ad`](https://github.com/millionco/react-doctor/commit/b4b79addce225c47048127e04be2670c13bca332), [`af98f83`](https://github.com/millionco/react-doctor/commit/af98f83614526cca30f3a31ec2507a5df5da2bed), [`93d4eec`](https://github.com/millionco/react-doctor/commit/93d4eecdb8e9e339f4258e67fcfc3649e2024ede)]:
  - oxlint-plugin-react-doctor@0.5.0

## 0.4.2

### Patch Changes

- [#721](https://github.com/millionco/react-doctor/pull/721) [`d17dc87`](https://github.com/millionco/react-doctor/commit/d17dc87865e059f21534990d0925115db439dc3e) Thanks [@aidenybai](https://github.com/aidenybai)! - Add a `defineConfig` helper for authoring a typed `doctor.config.{ts,js,mjs,cjs}` and read `react-doctor.config.json` as a deprecated fallback.

  `defineConfig` is exported from `react-doctor/api` (and `@react-doctor/api` / `@react-doctor/core`) as an identity helper that gives editor autocomplete and type-checking without an explicit `satisfies ReactDoctorConfig` annotation:

  ```ts
  // doctor.config.ts
  import { defineConfig } from "react-doctor/api";

  export default defineConfig({
    lint: true,
    rules: { "react-doctor/no-array-index-as-key": "off" },
  });
  ```

  The pre-migration `react-doctor.config.json` filename is now read as the lowest-priority fallback (after `doctor.config.*` and `package.json#reactDoctor`) instead of being ignored, so an un-migrated config keeps applying. It still emits a deprecation warning nudging a rename, and interactive runs continue to auto-migrate it to `doctor.config.ts`. A present-but-broken legacy file stops config resolution (it won't silently inherit an ancestor repo's config), and `react-doctor rules <...>` migrates a legacy file to `doctor.config.json` on write rather than editing it in place.

  Note: a `react-doctor.config.json` that was previously ignored in non-interactive runs (CI, coding agents, `--json`/`--score`/`--staged`) is now honored again, which can change which rules fire, the score, and PR gating for projects that still have one. Rename it to `doctor.config.json` (or delete it) to avoid surprises.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.4.2

## 0.4.1

### Patch Changes

- [#711](https://github.com/millionco/react-doctor/pull/711) [`36ecd05`](https://github.com/millionco/react-doctor/commit/36ecd053cfe22e16678ac2ff307e015b6f9a2859) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Fix false positive in `require-reduced-motion`: the check now searches untracked files so newly created source (e.g. a `providers.tsx` with `<MotionConfig reducedMotion="user">` not yet committed) is detected.

- [#706](https://github.com/millionco/react-doctor/pull/706) [`15bd9d8`](https://github.com/millionco/react-doctor/commit/15bd9d861703c6d3b0e2fd8ffad82b7b6a922b00) Thanks [@rayhanadev](https://github.com/rayhanadev)! - CI setup now offers a one-time, per-repo prompt to upgrade an existing React Doctor GitHub Actions workflow from `@v1` to `@v2` — accepting opens a PR with the bump, declining is remembered so it never asks again. The generated / "Add to CI" workflow now pins `millionco/react-doctor@v2` and grants `statuses: write`, so the action can publish the score as a commit status (and surface results on pushes to the default branch).

- Updated dependencies [[`dc35070`](https://github.com/millionco/react-doctor/commit/dc35070a5066f9864a7565b952dec2f81bff1223), [`b1a22ef`](https://github.com/millionco/react-doctor/commit/b1a22efdf7b18f2cc8b7af6c0b12173ed3c76d34), [`73dcb20`](https://github.com/millionco/react-doctor/commit/73dcb2040dc6aa207beea074f846fd675c30bd2b), [`64667da`](https://github.com/millionco/react-doctor/commit/64667dae16b812ad9b4304bd7906d5ddbb50921a), [`ee9ab33`](https://github.com/millionco/react-doctor/commit/ee9ab336d3b2918d319bc048b5b164f58611df83), [`fe5f3de`](https://github.com/millionco/react-doctor/commit/fe5f3de330c5c55f6bcbed68070296eb67c2ec5b), [`831cf3f`](https://github.com/millionco/react-doctor/commit/831cf3fbfd703f5048de5c2c3258e47988a2cce0)]:
  - oxlint-plugin-react-doctor@0.4.1

## 0.4.0

### Minor Changes

- [#663](https://github.com/millionco/react-doctor/pull/663) [`9a8ad6e`](https://github.com/millionco/react-doctor/commit/9a8ad6e40d9ed1fbe7ddb1f1c57bfd5c791a4b9e) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Rework CI reporting: a renamed `blocking` gate, PR-introduced-issues-only baselines, inline PR review comments, and a simpler CLI flag surface.

  **CI gate**

  - **`fail-on` is renamed to `blocking`** (CLI `--blocking <level>`, config `blocking`, GitHub Action `blocking` input). Same `error | warning | none` values, default `error`: a scan fails CI when an `error`-severity diagnostic reaches the `ciFailure` surface; `warning` blocks on any diagnostic; `none` stays advisory (always exits 0). `--fail-on` / `failOn` still work as a deprecated, warned alias hidden from `--help`.
  - `--blocking warning` now wins over `--no-warnings` (it previously silently no-op'd the gate — you can't block on warnings you've hidden).

  **Baseline — report only the issues a PR introduces (Codecov-style)**

  - In `--diff <base>` mode, react-doctor runs a second lint pass over the changed files as they existed at the base merge-base and reports only the diagnostics the change introduced; pre-existing findings that merely shifted lines are matched out by a content fingerprint (`file + rule + flagged-line hash`). The head project-health **score is unchanged**; the gate fails on newly-introduced errors only. If the baseline can't be computed (base unreachable, or a lint pass failed), the run degrades to a plain diff — all findings stay visible and CI isn't gated on findings whose new-vs-pre-existing attribution is unknown.
  - **New core API:** `computeDiagnosticDelta`, `Git.showRefContent` / `Git.mergeBase`, `materializeSourceTree`, and `InspectOptions.baseline` / `InspectResult.baselineDelta`.
  - **JSON report v2:** baseline runs emit `schemaVersion: 2` with a `baseline` block (`newCount`, `fixedCount`, `baseTotalCount`) and `mode: "baseline"`; `summary.score` stays the head score. v1 reports are unchanged.

  **GitHub Action**

  - Posts **inline PR review comments** on the changed lines that triggered each diagnostic (with fix guidance + a docs link), plus a restyled CLI-style sticky summary with linkable findings and the new / fixed delta. The `annotations` input was removed.
  - On pull requests it fetches the base commit for baselining — use `fetch-depth: 0` on `actions/checkout`. New `fixed-issues` output. Defaults: `project: "*"`, `node-version: 24`.

  **CLI flags (fewer flags, fewer footguns)**

  - `--explain` / `--why` → the `react-doctor why <file>:<line>` subcommand (`rules explain <rule>` still explains what a rule means).
  - Removed `--full` (use `--diff false` to force a full scan), `--pr-comment` (the Action renders its comment from `--json`), and the positive `--respect-inline-disables` (already the default; use `--no-respect-inline-disables` for audit mode). The internal `--changed-files-from` is hidden from `--help`.
  - Removed flags now fail with a migration error instead of being silently dropped, and an empty `--project` filter (e.g. `--project ","`) is rejected.

### Patch Changes

- [#681](https://github.com/millionco/react-doctor/pull/681) [`915745e`](https://github.com/millionco/react-doctor/commit/915745ef7b88730e153d93bf52ce48bce2806495) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add `react-doctor experimental-lsp`, an experimental language server that surfaces React Doctor diagnostics directly in your editor — VS Code, Cursor, Zed, Neovim, Sublime Text, Emacs, Helix, or any LSP client. It is gated behind the `experimental-` prefix while its protocol, caching, and diagnostics stabilize. It scans the file you are editing live from the unsaved buffer, underlines the exact offending token via precise ranges, shows rich hovers (rule, category, recommendation, docs link), and offers quick fixes (disable-for-this-line with the correct comment style, suppress-all-in-file, explain, open docs, report false positive). It discovers every React project across workspace folders and monorepo packages, runs offline (no score lookup, no git), prioritizes open-buffer scans, supports push and pull diagnostics, and invalidates caches when config / package.json / lockfiles change. The background workspace scan is chunked so diagnostics stream in progressively (seconds to first results on large repos), parallelizes across all CPU cores, reserves a slot so edits stay responsive while it runs, and cancels in-flight work when config changes. Results are cached per file (by content metadata, invalidated on config change) and persisted to disk, so re-opening the editor or re-scanning surfaces diagnostics almost instantly — on an ~8,800-file repo a cold scan is ~27s and a warm scan ~2s.

  Start it with `react-doctor experimental-lsp --stdio` (or `npx react-doctor@latest experimental-lsp --stdio`). A `scanOnType` initialization option toggles live-as-you-type scanning, with first-class companion extensions for VS Code/Cursor and Zed.

  Like the CLI, the language server reports anonymized usage analytics to Sentry — a per-workspace-scan wide event plus session/scan counters — sharing the CLI's IP-stripping and path/secret scrubbing. Opt out with `REACT_DOCTOR_NO_TELEMETRY=1` (or by launching it with `--no-telemetry`).

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.4.0

## 0.3.0

### Minor Changes

- [#658](https://github.com/millionco/react-doctor/pull/658) [`cbdff62`](https://github.com/millionco/react-doctor/commit/cbdff6203d8ebb95adeea2c875938a6d811259bd) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an "Add to CI" path to the post-scan handoff and make `install` set up CI by default.

  The post-scan prompt now leads with an "Add to CI" choice (the default) that installs the `react-doctor` dev dependency + `doctor` script and writes a `.github/workflows/react-doctor.yml` GitHub Actions workflow so every pull request is scanned. When you instead hand off to an agent, the generated prompt now asks the agent to offer CI setup first. The `install` subcommand pre-selects the workflow and `install --yes` now writes it by default. The workflow's action is pinned to the `@v1` floating major (never `@main`, per the supply-chain guidance in issue [#299](https://github.com/millionco/react-doctor/issues/299)).

### Patch Changes

- [#676](https://github.com/millionco/react-doctor/pull/676) [`08e1d55`](https://github.com/millionco/react-doctor/commit/08e1d55da45d8b4afae1861484b2366743871e31) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - `react-doctor --full --yes` no longer errors with "Cannot combine --yes and --full; pick one."

  `--yes` (skip prompts, scan all workspace projects) and `--full` (force a full scan, overriding any `diff` value) control orthogonal concerns, so combining them is a valid request — "scan every workspace project fully, without prompting." The mutual-exclusion check that rejected the pair has been removed.

- [#674](https://github.com/millionco/react-doctor/pull/674) [`6851a78`](https://github.com/millionco/react-doctor/commit/6851a786e57e875fe4e9afbbd239397e99bf854b) Thanks [@aidenybai](https://github.com/aidenybai)! - Bump bundled `deslop-js` to `^0.0.17`, which stops `deslop/unused-dev-dependency` from false-positiving on dependencies referenced in a `package.json` script as a flag argument rather than the leading command — e.g. `jest --testResultsProcessor jest-sonar-reporter` or `--reporters=jest-junit` ([#653](https://github.com/millionco/react-doctor/issues/653)).

- [#668](https://github.com/millionco/react-doctor/pull/668) [`3c05fc4`](https://github.com/millionco/react-doctor/commit/3c05fc4d63993055469e8c8a18f151ba95a3a36e) Thanks [@aidenybai](https://github.com/aidenybai)! - Update the dead-code analysis engine (`deslop-js`) to `0.0.16`.

- [#655](https://github.com/millionco/react-doctor/pull/655) [`d594f69`](https://github.com/millionco/react-doctor/commit/d594f69f26efaab9b2d0a78140ff97a3ff497ab0) Thanks [@rayhanadev](https://github.com/rayhanadev)! - react-doctor no longer crashes when the `--changed-files-from` file can't be read.

  `--changed-files-from <file>` is user input, so an unreadable file — missing, a directory, permission-denied, or a stale pipe/process-substitution descriptor (`EBADF`, REACT-DOCTOR-V) — is an invocation mistake, not a bug. It now exits non-zero with a clean, single-line message telling you to pass a readable text file, instead of printing the generic "Something went wrong" block and reporting the read failure to Sentry.

- [#660](https://github.com/millionco/react-doctor/pull/660) [`e3b106e`](https://github.com/millionco/react-doctor/commit/e3b106e19156ddc508b92c80776237e3ebce1453) Thanks [@rayhanadev](https://github.com/rayhanadev)! - react-doctor now records a single anonymized per-scan "wide event" on its Sentry run span — the full run/CI/project/outcome context (scan mode, score, diagnostics by severity and category, top rule, lint/dead-code state, and, in CI, the GitHub event, an official-action marker, the forwarded action inputs, and the pull-request gate) — so usage and CI behavior can be analyzed by querying spans instead of pre-aggregated counters.

  It also mints a random per-run `runId` attached to the Sentry run context (never as a tag or metric dimension) to correlate the spans of a single run. Telemetry stays anonymized — no repo, owner, username, branch, or path is sent to Sentry — and `--no-score` / `--no-telemetry` still opts out entirely. The official GitHub Action forwards its inputs (fail-on, non-blocking, comment, annotations, version) so action configuration is visible in telemetry.

- [#658](https://github.com/millionco/react-doctor/pull/658) [`cbdff62`](https://github.com/millionco/react-doctor/commit/cbdff6203d8ebb95adeea2c875938a6d811259bd) Thanks [@aidenybai](https://github.com/aidenybai)! - Polished the first-run onboarding experience — the animated welcome scene now plays on every interactive regular-mode run (not just the first) but at half the cadence for returning users (`hasCompletedOnboarding()`), `--verbose` skips the intro entirely and goes straight to the static branded header, and the closing `"Let's scan your codebase..."` typewriter beat was cut so the intro ends on the tagline.

  Restructured the scan-report layout so the top-errors detail (code frames + fixes) leads the report and the per-category breakdown moves down as a wrap-up overview directly above the score. The breakdown now has its own bold `All N issues` header (mirroring `Top N errors you should fix`) with the total folded into the header text, categories sort in a fixed Security → Bugs → Performance → Accessibility → Maintainability order, and warnings no longer get boxed code frames in `--verbose` (errors still do) so a long warning tail stops drowning the report. The trailing `--verbose` CTA drops the redundant `+N more rules and +N optional warnings` stats (the breakdown above already carries those) and reads as a clean `Run npx react-doctor@latest --verbose to list every error and warning`.

  Quieted the "Add to CI" handoff: it no longer runs the local dev-dep install (the `doctor` package script and the GitHub workflow both invoke `npx react-doctor@latest`, so a local copy adds nothing and on pnpm with a beta channel it noisily trips the supply-chain trust guard for zero user benefit). The trust-policy skip on the `react-doctor install` path now renders as a yellow `⚠` warning with a tightened one-liner and a dim follow-up showing the manual install command, instead of a red `✖` that read like a crash next to its own "React Doctor still works" reassurance.

  Made the case for GitHub Actions before the handoff prompt instead of after it. The scan-report footer now closes with a `GitHub Actions: https://react.doctor/ci` entry (matching the `Share` / `Docs` / `GitHub` bold label + dim description shape) carrying the strongest reasons in two short lines: `Scan every pull request: new PRs stay clean while you fix the backlog` + `Used by teams at PayPal, Rippling, and Alibaba`. Sitting last in the footer makes it the final thing read before the handoff prompt that recommends the same action. The prompt's choice reads as `Add to GitHub Actions (recommended)` (or `(already configured)`) with a description of what gets set up; the state tag lives in the title so the description always describes what the option _does_, not the project's current state. The post-pick message drops the social-proof + backlog framing (now redundant — the footer already showed it) and just confirms what changed plus the docs link.

- [#667](https://github.com/millionco/react-doctor/pull/667) [`4dc48d7`](https://github.com/millionco/react-doctor/commit/4dc48d7bc5dbb5ba46cd63e5bd20082485630f97) Thanks [@aidenybai](https://github.com/aidenybai)! - React Compiler projects no longer report `jsx-no-constructed-context-values` for fresh context provider values that the compiler memoizes automatically.

- [#654](https://github.com/millionco/react-doctor/pull/654) [`eab6dc2`](https://github.com/millionco/react-doctor/commit/eab6dc27477998c31bfa6fc100c50b33af449795) Thanks [@rayhanadev](https://github.com/rayhanadev)! - react-doctor no longer crashes when a directory can't be enumerated during project discovery.

  The recursive subproject crawl reads directories best-effort and already skipped ones it couldn't open for permission or missing-path reasons (`EACCES`/`EPERM`/`ENOENT`/`ENOTDIR`). It now also skips directories the underlying filesystem rejects outright — `EINVAL` on `scandir` (REACT-DOCTOR-N, seen on special/virtual mounts), plus symlink loops (`ELOOP`) and over-long paths (`ENAMETOOLONG`) — instead of throwing and reporting the environment issue to Sentry. The crawl continues past the unreadable directory.

- [#666](https://github.com/millionco/react-doctor/pull/666) [`5d7b36b`](https://github.com/millionco/react-doctor/commit/5d7b36bc315ba4c0a8ba6b60bd781a11efbed94f) Thanks [@aidenybai](https://github.com/aidenybai)! - Retires `rn-animate-layout-property`. Reanimated `useAnimatedStyle` runs entirely on the UI thread, so layout-affecting style animations driven by helpers like `withTiming` or `withSpring` are valid and should not be flagged.

- [#645](https://github.com/millionco/react-doctor/pull/645) [`4aadaab`](https://github.com/millionco/react-doctor/commit/4aadaabfd488055a4323cc8b7f816c75601e40f1) Thanks [@aidenybai](https://github.com/aidenybai)! - Two React Native rules no longer false-positive on Expo Universal UI (`@expo/ui`).

  `@expo/ui` is a native UI layer (it delegates to SwiftUI / Jetpack Compose), not React Native's core primitives, so several RN-core assumptions don't hold for its components:

  - **`rn-no-raw-text`**: Universal UI's `<ListItem>` renders its raw string children inside the native headline text area, and its compound slot markers (`<ListItem.Leading>`, `<ListItem.Supporting>`, `<ListItem.Trailing>`) forward strings into native text too — so raw text inside them is safe, unlike React Native's core `<View>`. The rule now recognizes them as text-handling.
  - **`rn-no-scrollview-mapped-list`**: Universal UI's `<ScrollView>` is a native scroll container; React Native's virtualized lists (`FlashList`/`FlatList`) can't compose inside its `<Host>` tree, and `@expo/ui` ships its own virtualized `<List>`. The rule no longer flags mapped children inside an `@expo/ui` `ScrollView`.

  Both checks are gated on the `@expo/ui` import (root, `@expo/ui/swift-ui`, or `@expo/ui/jetpack-compose`, including renamed and namespace imports), so same-named components from other libraries — or with no import — still report.

- [#672](https://github.com/millionco/react-doctor/pull/672) [`8e7fb33`](https://github.com/millionco/react-doctor/commit/8e7fb3366fc4b56a60bceb97195309f782c51541) Thanks [@aidenybai](https://github.com/aidenybai)! - `prefer-module-scope-static-value` ("Static value rebuilt every render") is now disabled when React Compiler is enabled.

  React Compiler already hoists and caches per-render array/object allocations, so both halves of the recommendation — avoid the re-allocation and preserve referential equality for memoized children — are handled automatically, making the warning pure noise on a compiler-enabled codebase ([#669](https://github.com/millionco/react-doctor/issues/669)). The rule now carries `disabledBy: ["react-compiler"]`, matching the `jsx-no-new-*-as-prop` rules that gate on the same capability.

- [#650](https://github.com/millionco/react-doctor/pull/650) [`3cc9971`](https://github.com/millionco/react-doctor/commit/3cc997108be438d0fc13b00529159c88984ed36a) Thanks [@rayhanadev](https://github.com/rayhanadev)! - A terminal hangup during an interactive prompt no longer crashes the CLI. When the terminal/PTY backing a prompt goes away mid-read (closing the tab, a dropped SSH/tmux session, sleep/wake), Node raises `read EIO` on the raw-mode stdin handle; the CLI now exits cleanly (code 129) instead of surfacing it as a fatal uncaught exception and reporting it to crash telemetry. Genuine stdin errors still funnel to the error reporter unchanged.

- [#673](https://github.com/millionco/react-doctor/pull/673) [`68a0bef`](https://github.com/millionco/react-doctor/commit/68a0befa1a688d591ddeeefe03b334c515654942) Thanks [@aidenybai](https://github.com/aidenybai)! - `no-wide-letter-spacing` no longer false-positives on uppercase labels styled through a wrapper component prop.

  The rule exempts wide tracking on uppercase text, but it could only see `textTransform: 'uppercase'` written inline in the same style object. Design-system text components routinely apply the transform from a prop instead (`<SSText uppercase style={{ letterSpacing: 2 }}>`), which the rule can't see inside the component ([#671](https://github.com/millionco/react-doctor/issues/671)). It now also treats a sibling `uppercase` boolean prop or a `textTransform="uppercase"` prop on the same element as the uppercase signal, so those short labels stay quiet.

- Updated dependencies [[`eba20ae`](https://github.com/millionco/react-doctor/commit/eba20ae9a708af81c7d95dbdadf16c8e5c6d21f9), [`5d7b36b`](https://github.com/millionco/react-doctor/commit/5d7b36bc315ba4c0a8ba6b60bd781a11efbed94f)]:
  - oxlint-plugin-react-doctor@0.3.0

## 0.2.18

### Patch Changes

- [#640](https://github.com/millionco/react-doctor/pull/640) [`b336f54`](https://github.com/millionco/react-doctor/commit/b336f54d664bf49e0c7b9575b7dcd374eebfd9c6) Thanks [@aidenybai](https://github.com/aidenybai)! - The interactive category breakdown now reveals issues one at a time — a category's errors before its warnings, top to bottom — instead of every count easing up in parallel, holds for a beat once it settles, and finally plays on monorepo (multi-project) scans too.

  Previously the count-up only animated on single-project scans; the multi-project aggregate report rendered the breakdown (and the score projection) statically. Both now share the same interactive reveal, gated on the same real-TTY predicate, so a monorepo's report animates like a single project's. Small and medium breakdowns step one issue per frame; very large ones grow the per-step increment so the reveal still resolves quickly.

- [#643](https://github.com/millionco/react-doctor/pull/643) [`0c8b797`](https://github.com/millionco/react-doctor/commit/0c8b797d18d7d8d0b347fbea0da111b38075eb5d) Thanks [@rayhanadev](https://github.com/rayhanadev)! - react-doctor no longer crashes when `git` isn't installed.

  During a normal scan, diff auto-detection reads the current branch first. When the `git` binary couldn't be spawned (e.g. a bare container with no git on `PATH`), that best-effort read threw instead of degrading, crashing the scan and reporting an environment issue to Sentry (REACT-DOCTOR-F). It now degrades to "unknown branch" — matching how a non-zero `git` exit was already handled — so the scan continues without git context.

- [#642](https://github.com/millionco/react-doctor/pull/642) [`2aa96f3`](https://github.com/millionco/react-doctor/commit/2aa96f39b56555722b7121569a5bbd9caa10dc44) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Expected, user-actionable failures are no longer reported to Sentry or rendered as crashes.

  When react-doctor exits because of the user's project or invocation — not a bug — it now prints a clean, single-line message and exits non-zero, instead of the generic "Something went wrong, open a prefilled issue" block. These cases are also no longer sent to Sentry or counted in the alertable error-rate metric. This was flooding crash reporting with non-bugs from CI, coding agents, and sandboxes.

  Covered cases:

  - **No React / no project / missing path** — every project-discovery failure (`NoReactDependencyError`, `ProjectNotFoundError`, `PackageJsonNotFoundError`, `NotADirectoryError`, `AmbiguousProjectError`) is now treated as a clean user error (REACT-DOCTOR-1, -4, -6, -7). When the scan target simply doesn't exist on disk, the message now says the path doesn't exist instead of the misleading "Expected a package.json…" guidance.
  - **CLI invocation mistakes** — a malformed `<file>:<line>` argument, mutually exclusive flags (e.g. `--yes` + `--full`), and an unknown `--project` name now render as clean errors (REACT-DOCTOR-B, -D, -G, -H).
  - **Read-only config directory** — react-doctor no longer crashes when it can't create/read its global setup-prompt store on a locked-down or read-only filesystem; it degrades gracefully (REACT-DOCTOR-E).

  The fix is enforced centrally in `reportErrorToSentry`, so the CLI entry point, `inspect`, and `install` all benefit.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.18

## 0.2.17

### Patch Changes

- [#638](https://github.com/millionco/react-doctor/pull/638) [`114893e`](https://github.com/millionco/react-doctor/commit/114893e07d83d143aa3cdddc9fb178137b786f47) Thanks [@aidenybai](https://github.com/aidenybai)! - Redesigned the interactive scan report and added a first-run onboarding reveal.

  The default single-project report now reads top-to-bottom the way a human scans it: the category tally, then the score box (with the total issue count inline on the score line, e.g. `7 / 100 Critical   295 issues`), the projection, the top fixes one by one, the warning roll-up, a single merged `+N more errors and +N more warnings` overflow line, and finally Share / Docs / Tip. The per-section `+N more rules` lines, the `N warnings` sub-header, and the `Top N errors you should fix` header were removed for a cleaner read. CI, coding-agent, git-hook, and verbose runs keep the classic information-dense layout (diagnostics first, then agent guidance and score).

  On a user's first interactive run it plays as an onboarding sequence: a happy React Doctor "welcome" scene opens, the scan runs, the category tallies count up from zero in parallel, and then each section — and each of the top errors — reveals on an ~850ms beat (quickening to ~680ms once the score lands) instead of a wall of text. It runs only once (a marker persisted in the global config records that it was shown), and is skipped entirely in CI, under coding agents, and on any non-TTY / score-only / JSON run.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.17

## 0.2.16

### Patch Changes

- [#637](https://github.com/millionco/react-doctor/pull/637) [`8162bfb`](https://github.com/millionco/react-doctor/commit/8162bfb7ca0948b137dd75a22776e55cab99b740) Thanks [@aidenybai](https://github.com/aidenybai)! - Redesign the scan output's summary and footer. The default (non-verbose) run no longer lists every warning rule — warnings are rolled into a single overflow line alongside the hidden errors (e.g. `+4 more rules and +50 optional warnings — run npx react-doctor@latest --verbose for details`). `--verbose` now renders warnings in the same boxed, titled, code-framed format as errors (with a "Learn more" docs link), instead of a separate compact list. The closing footer is restructured into a `Share:` / `Docs:` / `GitHub:` block (each with a one-line description) separated by a divider, and the share link now appears for monorepo runs too (gated the same way as single-project: shown unless CI, `--no-score`, or `share: false`). The scan spinner's worker count now reads as a dimmed `[~N workers]`.

- [#633](https://github.com/millionco/react-doctor/pull/633) [`520b0a9`](https://github.com/millionco/react-doctor/commit/520b0a9235d37074821c12fd73455d8462128a75) Thanks [@rayhanadev](https://github.com/rayhanadev)! - `--diff` now accepts git commit ranges, and a bad `--diff` value is no longer treated as a crash.

  - `--diff A..B` (two-dot, diff A directly against B) and `--diff A...B` (three-dot, diff from the merge-base of A and B to B) are now supported, matching git's own range syntax — an empty endpoint defaults to `HEAD` (`main..` ⇒ `main..HEAD`). Previously any value containing `..` was rejected outright, so `react-doctor --diff 7694215..c4de712` failed. Each range endpoint is still individually validated against the anti-injection guard, so a range can't smuggle a `--upload-pack=…`-style option past it.
  - An invalid `--diff` value (a malformed ref/range or a base branch that hasn't been fetched) is now rendered as a clean, single-line message and exits non-zero — it no longer prints the generic "Something went wrong, open a prefilled issue" block or reports the expected user error to Sentry.

- [#635](https://github.com/millionco/react-doctor/pull/635) [`bd8298d`](https://github.com/millionco/react-doctor/commit/bd8298d6cf3484ef7f2898fe981442706ffea3ce) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Lint in parallel by default. React Doctor now fans the lint pass across your CPU cores out of the box (previously serial) and automatically falls back to a single worker if a parallel run exhausts system resources (`EAGAIN`/`EMFILE`/`ENFILE`/`ENOMEM`); any other failure still surfaces. Pass `--no-parallel` (or set `REACT_DOCTOR_PARALLEL=0`) to force serial linting, or set `REACT_DOCTOR_PARALLEL=<n>` to pin a worker count. The experimental `--experimental-parallel` flag is replaced by `--no-parallel`.

- [#634](https://github.com/millionco/react-doctor/pull/634) [`17e722e`](https://github.com/millionco/react-doctor/commit/17e722ee074d10a5c4082b9f0a6b40ccaf3bed3b) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add anonymized Sentry Application Metrics (counters + distributions) to the CLI, alongside the existing crash reporting and tracing, so we can track reliability/performance and prioritize work.

  - **Counters & distributions**: each run records `cli.invoked` (per command), `scan.completed`, `scan.duration`/`scan.files`/`scan.score`, `project.detected` (anonymous project shape), `rule.fired` (a per-rule counter keyed by `rule`/`plugin`/`category`/`severity`, so we can see which rules actually catch issues, which are noisy, and which never fire), `lint.failed`/`deadcode.failed`/`scan.check_skipped`/`score.unavailable`, `cli.error`, plus growth/activation signals on `install` (which coding agents, git hook, CI workflow, agent hooks, dependency outcome), the agent-handoff fix loop (`agent.handoff`), and `rules` config changes (`rules.changed`/`rules.queried`).
  - **Trace-connected & enabled by default**: metrics use `Sentry.metrics.*` (SDK ≥ 10.25), flow independently of `SENTRY_TRACES_SAMPLE_RATE`, and carry the run snapshot + project shape (rebuilt per emit, mirroring the per-event run tags).
  - **Anonymized by default**: a `beforeSendMetric` hook drops the `server.address` hostname attribute and scrubs home-directory paths + known secrets from attribute values via the same redactor used for events, dropping the metric on failure. Attributes are enums/booleans/counts/rule names only — no source code or specific findings.
  - **Opt-out unchanged**: `--no-score` (and its `--no-telemetry` alias) disables metrics along with crash reporting and tracing; metrics are skipped under test runs, and the programmatic `@react-doctor/api` library never initializes Sentry.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.16

## 0.2.15

### Patch Changes

- [#612](https://github.com/millionco/react-doctor/pull/612) [`3ceb748`](https://github.com/millionco/react-doctor/commit/3ceb7480c1f1b61a45a728274940f9e3de74a462) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Stop flagging known public client keys in `no-secrets-in-client-code`. Keys that vendors design to ship in the browser bundle — RevenueCat public SDK keys (`appl_`/`goog_`/`amzn_`/`strp_`), Stripe/Clerk publishable keys (`pk_live_`/`pk_test_`), Supabase publishable keys (`sb_publishable_`), PostHog project keys (`phc_`), Stytch public tokens (`public-token-`), and Mapbox public access tokens (`pk.`) — are now allowlisted, so the variable-name heuristic no longer reports them as hardcoded secrets. Ambiguous shapes that can be either public or sensitive (Google/Firebase `AIza…` browser keys, and bare Supabase `anon`/`service_role` JWTs) are intentionally still flagged.

- [#596](https://github.com/millionco/react-doctor/pull/596) [`6e59f10`](https://github.com/millionco/react-doctor/commit/6e59f10ef8b2173f0c98a653b13702d84f6471e7) Thanks [@aidenybai](https://github.com/aidenybai)! - Diagnostic ranking now depends solely on the score API's per-rule priority. The hand-rolled severity/category-stakes weighting (and the offline priority midpoints) is gone: when the API priority is unavailable (`--no-score`, offline, or API failure) rules and categories keep their scan order, with categories falling back to alphabetical for determinism.

- [#619](https://github.com/millionco/react-doctor/pull/619) [`b3c3aa9`](https://github.com/millionco/react-doctor/commit/b3c3aa94018bfde765431f6a5612435c621eb925) Thanks [@aidenybai](https://github.com/aidenybai)! - Treat `CI=1` and `CI=True` as CI environments, not just `CI=true`. CI-only behavior (suppressing the share URL, marking the run as CI-originated for scoring) now triggers consistently across providers that set `CI` to a truthy value other than the literal string `"true"`; explicit `CI=false` / `CI=0` are still treated as non-CI.

  A present-but-unparseable `react-doctor.config.json` at the scanned root no longer silently falls through to a parent directory's config. The tool stops there instead of letting an ancestor repo's config govern the project; a `package.json` `reactDoctor` config in the same directory is still used as a fallback.

- [#605](https://github.com/millionco/react-doctor/pull/605) [`4861f37`](https://github.com/millionco/react-doctor/commit/4861f37a55eb12909c7faca170ec5c9fd636f9a9) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Update the dead-code analysis engine (`deslop-js`) to `0.0.14` so the published CLI's unused-file / dead-code detection runs on the latest release. The CLI previously pinned `^0.0.13` while the internal core engine was already on `0.0.14`; this aligns both on a single version and drops the duplicate from the lockfile.

- [#596](https://github.com/millionco/react-doctor/pull/596) [`6e59f10`](https://github.com/millionco/react-doctor/commit/6e59f10ef8b2173f0c98a653b13702d84f6471e7) Thanks [@aidenybai](https://github.com/aidenybai)! - Collapse diagnostic categories into five clear, outcome-based buckets: **Security**, **Bugs**, **Performance**, **Accessibility**, and **Maintainability**. The previous fine-grained labels (Correctness, State & Effects, React Compiler, Next.js, React Native, Server, TanStack Query/Start, Preact → Bugs; Bundle Size → Performance; Architecture/Design → Maintainability) now roll up so the scan output reads as plain issue types at a glance.

  This changes the `category` value on every diagnostic (CLI output, the per-error headline prefix like `Security: Use of eval()`, and JSON/programmatic output). If you key `categories` severity overrides off the old names, update them to the new buckets. Dead-code findings (unused files/exports/dependencies, circular imports) now report `Maintainability` instead of `Dead Code`. Bundle-size findings now sort with `Performance` (higher stakes) rather than near the bottom of the top-errors block.

- [#623](https://github.com/millionco/react-doctor/pull/623) [`b9e9bcb`](https://github.com/millionco/react-doctor/commit/b9e9bcbc08985f4bd77df1f354713d2cdbdaf2ec) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Align the CLI with the clig.dev and 12-factor CLI guidelines:

  - `--color` / `--no-color` flags force or disable colored output, with app-specific `REACT_DOCTOR_NO_COLOR` / `REACT_DOCTOR_FORCE_COLOR` env overrides. Flags win over env vars, which win over picocolors' built-in `NO_COLOR` / `FORCE_COLOR` / `TERM` / TTY detection; the preference is resolved before parsing so it reaches every surface (scan report, branded header, score, prompts, errors).
  - `react-doctor --help` and `react-doctor install --help` now lead with worked examples and link to where to report feedback.
  - New `react-doctor version` subcommand prints the version with Node and platform info (e.g. `react-doctor/0.2.14 darwin-arm64 node-v24.14.0`); `-v` / `-V` / `--version` stay terse for scripts.
  - `react-doctor help` and `react-doctor help <command>` now show help instead of failing by trying to scan a directory named "help".

- [#583](https://github.com/millionco/react-doctor/pull/583) [`4bc8a73`](https://github.com/millionco/react-doctor/commit/4bc8a73d247d9b8378616e738780af3794f0b97f) Thanks [@aidenybai](https://github.com/aidenybai)! - Port expo-doctor's project-level checks as Expo-gated diagnostics. When an Expo project is detected (`expoVersion !== null`), react-doctor now runs the statically-determinable subset of expo-doctor's check suite during the environment-checks phase (skipped in diff/staged mode):

  - `expo-no-unimodules-packages` — legacy `@unimodules/*` / `react-native-unimodules` packages (IllegalPackageCheck).
  - `expo-no-cli-dependencies` — `expo-cli` / `eas-cli` listed as project dependencies (GlobalPackageInstalledLocallyCheck).
  - `expo-no-redundant-dependency` — packages Expo installs transitively or that were removed/deprecated (`expo-modules-core`, `@expo/metro-config`, `@types/react-native`, `expo-permissions`, the `expo-firebase-*` family, …), each SDK-version gated (DirectPackageInstallCheck).
  - `expo-no-conflicting-dependency-override` — `overrides`/`resolutions`/`pnpm.overrides` that pin SDK-critical packages like `@expo/cli` or `metro*` (DependencyVersionOverrideCheck).
  - `expo-router-no-react-navigation` — direct `@react-navigation/*` alongside `expo-router` on the SDK 56 line only (`>=56 <57`, matching expo-doctor's range) (ExpoRouterReactNavigationCheck).
  - `expo-vector-icons-conflict` — scoped icon packages mixed with `@expo/vector-icons` / `react-native-vector-icons` (VectorIconsCheck).
  - `expo-package-json-conflict` — `expo`/`react-native` scripts shadowing node_modules bins, and a package name colliding with a dependency (PackageJsonCheck).
  - `expo-lockfile` — missing or multiple lock files at the workspace root (LockfileCheck).
  - `expo-gitignore` — a committed `.expo/` directory, or local module native dirs that are gitignored (ProjectSetupCheck).
  - `expo-env-local-not-gitignored` — committed `.env*.local` files (EnvLocalFilesCheck).
  - `expo-metro-config` — a metro config that doesn't extend `expo/metro-config`, while tolerating known wrappers that extend it internally such as Sentry's `getSentryExpoConfig` (MetroConfigCheck).

  The remaining expo-doctor checks require running the Expo CLI, querying the Expo API, or inspecting native iOS/Android projects — none of which fit react-doctor's offline, static model — so they're intentionally out of scope.

- [#583](https://github.com/millionco/react-doctor/pull/583) [`4bc8a73`](https://github.com/millionco/react-doctor/commit/4bc8a73d247d9b8378616e738780af3794f0b97f) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect Expo projects independently of the single-valued `framework` hint. Project discovery now surfaces an `expoVersion` signal (the declared `expo` package spec, looked up in the project or any of its workspace packages, or `null`), paralleling `reactVersion`. The `expo` capability is keyed off `expoVersion !== null` rather than `framework === "expo"`, so Expo-specific rules now load on web-rooted monorepos whose `apps/mobile` workspace targets Expo, and on projects that declare both `expo` and a web bundler (where `vite` / `next` previously won framework detection and silently dropped the `expo` capability). The file-level package boundary in `oxlint-plugin-react-doctor` still keeps Expo-only rules quiet on web workspaces.

- [#615](https://github.com/millionco/react-doctor/pull/615) [`8b313ba`](https://github.com/millionco/react-doctor/commit/8b313badda74de19ba56a242d965c54399d39b9c) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix two dead-code / fix-recipe papercuts surfaced on alias-heavy Next.js projects.

  **Dead-code no longer mis-flags `@/…` (and other) imports as unused.** The dead-code pass resolves imports through `oxc-resolver`, which returns realpath'd (symlink-free) paths, but built its module graph from the scan root as-is. When the project root sat behind a symlink — e.g. a macOS iCloud-synced `~/Documents` / `~/Desktop`, or a symlinked checkout — the two path spaces diverged, every import edge dropped, and files reachable only through those imports (in an alias-heavy codebase, every `@/…` target) were reported as "unused / unreachable". The scan root is now canonicalized before analysis so the module graph and the resolver agree. This was never specific to `@/*` aliases; relative imports were affected the same way.

  **Per-rule fix-recipe URLs are only shown when a recipe exists.** Findings advertised a "fetch the canonical fix recipe" URL (`/prompts/rules/<plugin>/<rule>.md`) for every diagnostic, but recipes are only published for react-doctor's own engine rules. Dead-code (`deslop/*`), the environment / supply-chain checks (`require-reduced-motion`, `require-pnpm-hardening`), and adopted third-party plugins (`eslint`, `unicorn`, `react-hooks-js`, …) have no recipe, so their links 404. The directive is now gated to engine rules, so agents are no longer sent to dead links.

- [#607](https://github.com/millionco/react-doctor/pull/607) [`5dff3b5`](https://github.com/millionco/react-doctor/commit/5dff3b5a5da033e0ae4cd5dd432a74d36ca7d143) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix `react-doctor --staged` (and other scans) hanging after the diagnostics summary is already printed. When an adopted lint config crashed oxlint on the first attempt, the oxlint runner's per-batch progress timer was left running while the scan silently retried with `extends` stripped — so the run finished and printed results, but the orphaned `setInterval` kept the Node event loop alive and the process never returned control to the shell. The batch loop now clears the timer in a `finally`, so it's always cleaned up even when a batch throws. See [#599](https://github.com/millionco/react-doctor/issues/599).

- [#614](https://github.com/millionco/react-doctor/pull/614) [`daef23c`](https://github.com/millionco/react-doctor/commit/daef23ceff93634ffdb34c8e22e41610a07a596b) Thanks [@aidenybai](https://github.com/aidenybai)! - `jsx-key` no longer reports a missing key when a list element spreads the whole iteration item — `items.map((item) => <Item {...item} />)`. Spreading the row object is the canonical "this row carries its own identity" shape and was the dominant source of `jsx-key` noise on real lists, while rarely catching a genuine reorder bug. Genuine keyless lists still report: `items.map((item) => <Item name={item.name} />)`, index keys, array literals (`[<Item {...item} />]`), and spreads of anything other than the iteration variable.

- [#614](https://github.com/millionco/react-doctor/pull/614) [`daef23c`](https://github.com/millionco/react-doctor/commit/daef23ceff93634ffdb34c8e22e41610a07a596b) Thanks [@aidenybai](https://github.com/aidenybai)! - App-only heuristics now stay quiet in published libraries, and React Compiler memoization-cleanup is demoted to a warning.

  - `react-hooks-js/static-components` and `no-render-prop-children` no longer fire on files in a published library — a non-`private` `package.json` that declares the publish contract (`name` + `exports`). They still fire in applications (including private monorepo apps that live under `packages/` or declare a niche internal `exports` map) and in any package without that contract, and an explicit per-rule severity in config always re-enables them.
  - `react-compiler-no-manual-memoization` now defaults to `warn` instead of `error` when React Compiler is detected — redundant `useMemo` / `useCallback` / `memo` is correctness-neutral cleanup, so it's hidden from the default report. The external `react-hooks-js/*` compiler rules stay `error` because each marks code the compiler could not optimize (a real perf regression).
  - New `buckets` config field: set `{ "buckets": { "compiler-cleanup": "error" } }` to re-enable strict errors for the redundant-memoization rule. A per-rule override still wins over a bucket.

- [#613](https://github.com/millionco/react-doctor/pull/613) [`6448d5b`](https://github.com/millionco/react-doctor/commit/6448d5bfe1a920003a0d74d4080351d973dcbc0b) Thanks [@NisargIO](https://github.com/NisargIO)! - Speed up scans of effect-heavy codebases by memoizing `getDownstreamRefs` in the State & Effects rule helpers. `ascend()` re-descended the same large definition subtrees on every recursion step, so the seven effect rules (led by `no-pass-data-to-parent`) blew up superlinearly on big components with many `useEffect`s — re-walking and re-scoping identical bodies across recursion, across effects, and across rules. Caching the downstream-reference lookup per Program node (a `WeakMap` keyed on the per-`Program` analysis singleton, GC-bound with the file) collapses that to a single descent.

  On an 866-file Next.js app this cut ~9s (~24%) off a full scan — the worst rule on the largest file (a 1,159-line component with 10 effects) dropped from ~9.5s to ~0.18s, and the hot lint batch from ~13.5s to ~2.5s. Diagnostics are byte-identical (verified by a SHA-256 fingerprint over every diagnostic before/after); the cache only stores arrays callers already read and never mutate.

- [#616](https://github.com/millionco/react-doctor/pull/616) [`bb15252`](https://github.com/millionco/react-doctor/commit/bb15252940bbd598846d7f7018df3fb86f11ea9f) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add an `--experimental-parallel [workers]` flag that runs the oxlint lint pass across multiple worker processes instead of one batch at a time. React Doctor's rules are oxlint JS plugins (single-threaded per process), so a serial scan only ever pins one core; `--experimental-parallel` fans the file batches out across the requested number of concurrent oxlint subprocesses, which scales the scan nearly linearly with CPU cores (measured ~3.5–4.6x on a 1,500-file project and ~4.6x on Sentry's 8,773 files) while producing byte-identical diagnostics.

  `--experimental-parallel` with no value auto-detects available cores; `--experimental-parallel <n>` caps the worker count; `REACT_DOCTOR_PARALLEL=<n>` seeds the default for flag-less / CI runs. The worker count is clamped to a safe range to bound peak memory, and the default remains serial so resource usage stays opt-in.

- [#601](https://github.com/millionco/react-doctor/pull/601) [`5f7cc7c`](https://github.com/millionco/react-doctor/commit/5f7cc7c36ed62b0c2264916f2aeb694e5713e821) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Publish a JSON Schema for `react-doctor.config.json` at `https://react.doctor/schema/config.json`.

  Pointing `$schema` at the URL enables editor autocomplete, hover docs from the interface JSDoc, and typo warnings in any editor that understands JSON Schema. Closes [#497](https://github.com/millionco/react-doctor/issues/497).

  ```jsonc
  {
    "$schema": "https://react.doctor/schema/config.json",
    "lint": true
  }
  ```

  The schema is generated from `packages/core/src/types/config.ts` via `pnpm build:schema` and checked into `packages/website/public/schema/config.json`.

- [#606](https://github.com/millionco/react-doctor/pull/606) [`fe01e57`](https://github.com/millionco/react-doctor/commit/fe01e573a91a36316c858ad1e7c12a5fe18c1039) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Redact secrets and PII from diagnostic output. Every diagnostic's `message`/`help` is now scrubbed for API keys, tokens, private keys, JWTs, credentialed URLs, and email addresses before it reaches the terminal, the JSON report, or the score API — so react-doctor never echoes or transmits a secret embedded in your source. Provider tokens keep their non-secret, type-identifying prefix (e.g. `sk_live_<redacted>`, `ghp_<redacted>`) so you can tell which credential leaked while the secret itself stays masked.

- [#625](https://github.com/millionco/react-doctor/pull/625) [`bdb9e36`](https://github.com/millionco/react-doctor/commit/bdb9e36b0e8f27e04104f676bffd8c6091b65cc5) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Add 10 React Native & Expo diagnostics (researched against first-party docs/RFCs and validated against an OSS corpus). Six are oxlint AST rules; four are project-level checks gated on the React Native / Expo capability and run in the environment-checks phase (skipped in diff/staged mode).

  AST rules:

  - `rn-no-deep-imports` — deep imports of public symbols from `react-native/Libraries/*` (RFC 0894; breaks on upgrade). Curated to symbols re-exported from the root, with a tailored message for the relocated `NewAppScreen`; skips type-only imports and the Codegen/TurboModule authoring surface.
  - `rn-no-set-native-props` — `ref.current(?.).setNativeProps(...)`, a silent no-op under the New Architecture (Fabric).
  - `rn-no-image-children` — children inside react-native's `<Image>` (which renders none); use `<ImageBackground>`. Resolves the element to the `react-native` import so `expo-image`/custom `Image` are ignored.
  - `rn-no-panresponder` — `PanResponder` imported from `react-native` (JS-thread gestures); use `react-native-gesture-handler`.
  - `rn-detox-missing-await` — un-awaited Detox actions / `waitFor` / `expect(element(...))` in `*.e2e.*` files.
  - `expo-no-non-inlined-env` — computed `process.env[...]` and `process.env` destructuring, which `babel-preset-expo` can't inline (value is `undefined` at runtime); scoped to Expo client files.

  Project-level checks:

  - `rn-no-metro-babel-preset` — `module:metro-react-native-babel-preset` in a babel config (renamed to `@react-native/babel-preset`; uninstalled on RN 0.73+).
  - `rn-library-react-in-dependencies` — a `react-native-builder-bob` library listing `react`/`react-native` in `dependencies` instead of `peerDependencies` (duplicate-React / duplicate-native-module crashes).
  - `expo-reanimated-v4-requires-new-arch` — `react-native-reanimated` v4 with `newArchEnabled: false` in the app config (first-launch crash).
  - `expo-updates-no-unsafe-production-config` — `updates.disableAntiBrickingMeasures: true` in the app config (can brick installed apps).

- [#614](https://github.com/millionco/react-doctor/pull/614) [`daef23c`](https://github.com/millionco/react-doctor/commit/daef23ceff93634ffdb34c8e22e41610a07a596b) Thanks [@aidenybai](https://github.com/aidenybai)! - `rn-no-raw-text` now auto-detects in-file custom text wrappers, cutting false positives on design-system `<Text>` forwarders. A component whose returned root is a `<Text>` — e.g. `const Banner = ({ children }) => <Text>{children}</Text>` or `export const Caption = (props) => <Text {...props} />` — is treated as a string-only text forwarder, so raw text passed to it (`<Banner>Hello</Banner>`) no longer reports. Mixed children still report (`<Banner><Icon /> hi</Banner>`) because a single-`<Text>` forwarder can't be trusted to route a JSX child into text. Components only referenced (not defined) in the file keep the existing name-heuristic behavior, and the config-driven `textComponents` / `rawTextWrapperComponents` overrides are unchanged.

- [#617](https://github.com/millionco/react-doctor/pull/617) [`9777f1a`](https://github.com/millionco/react-doctor/commit/9777f1ac453d8211e90c66852e0527a0ec386bc6) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Configure React Doctor with `doctor.config.{ts,js,mjs,cjs,mts,cts,json}` (or a `package.json#reactDoctor` key), and add `react-doctor rules` commands to list, explain, and configure rules without hand-editing config.

  - **TS-first config.** Author `doctor.config.ts` (or any JS/JSON variant) — TypeScript and ESM configs load via `jiti`, and JSON configs allow comments and trailing commas (JSONC).
  - **`rules` commands.** `rules list` shows every rule and the severity it runs at; `rules explain <rule>` describes why a rule matters and how to tune it; and `rules set` / `enable` / `disable` / `category` / `ignore-tag` / `unignore-tag` edit your config for you. TS/JS configs are edited in place via `magicast` (formatting and comments preserved); JSON and `package.json` are edited as data; a `doctor.config.json` is created when no config exists. Rule references accept the full key (`react-doctor/no-danger`), the bare id (`no-danger`), or a legacy key (`react/no-danger`).
  - **`doctor-explain` skill** (alias `doctor-config`), shipped via `react-doctor install`, teaches coding agents to explain a rule before disabling it and to pick the narrowest control (rule severity vs category vs tag vs `surfaces`).

  **Breaking:** the config file is now `doctor.config.*` instead of `react-doctor.config.json`. The next time you run `react-doctor` interactively, an existing `react-doctor.config.json` is automatically migrated to a typed `doctor.config.ts` (settings preserved, `$schema` dropped) and you're told once — CI, coding-agent, `--staged`, JSON/score, and non-TTY runs are left untouched (a warning still nudges them). The `package.json#reactDoctor` key is unchanged.

- [#596](https://github.com/millionco/react-doctor/pull/596) [`6e59f10`](https://github.com/millionco/react-doctor/commit/6e59f10ef8b2173f0c98a653b13702d84f6471e7) Thanks [@aidenybai](https://github.com/aidenybai)! - Cleaner scan output and smarter file scoping:

  - The post-scan summary now leads with a "Top errors you should fix" block — each error shows a plain-language explanation and an inline code frame, with the rule's human title prefixed by its category (e.g. `Security: Use of eval()`) instead of its id, so it's clear at a glance what kind of problem it is.
  - Security rules now read as security findings: `dangerouslySetInnerHTML` (XSS) is categorized under Security, and security messages use explicit vulnerability language (code injection, XSS, reverse tabnabbing, CSRF, secret exposure).
  - Every rule's messages were rewritten to be short, plain, and dash-free, and each rule now carries a short `title`.
  - Generated bundler output (`*.iife.js`, `*.umd.js`, `*.global.js`, `*.min.js`) is now excluded from scans by default. As a result `project.sourceFileCount` (and the scanned-file totals) no longer count these generated bundles.
  - Minified files that carry an ordinary extension (e.g. a one-line `public/inject.js` bundle) are now detected by content and skipped, so they no longer flood the report with noise. Any diagnostic that still lands on an overlong single line falls back to a `file:line` reference instead of rendering an unreadable code frame.
  - Multi-project scans now report the number of UNIQUE files scanned, so nested workspace packages (a parent whose tree contains a child package) are no longer double-counted in the "Scanned N files" total.

- [#621](https://github.com/millionco/react-doctor/pull/621) [`24425b1`](https://github.com/millionco/react-doctor/commit/24425b113adcd965545b8c790af85c13a0d86c86) Thanks [@NisargIO](https://github.com/NisargIO)! - Add Sentry crash reporting to the CLI. Uncaught errors that reach the CLI's error funnels are now captured via `@sentry/node` and flushed before the process exits, each enriched with a `run` context snapshot (version, node/platform/arch, the invocation `command`/`argv`, `cwd`, CI provider, coding agent, interactivity, and JSON mode) to make crashes triage-able. Sentry initializes as the first statement of the CLI entry so its global handlers are armed before any command runs, and it's scoped to the CLI only — the programmatic `@react-doctor/api` library never initializes Sentry.

  Reporting is opt-out: pass `--no-score` to disable crash reporting along with the hosted score API and share URL. The SDK is also skipped under test runs (`VITEST` / `NODE_ENV=test`).

- [#628](https://github.com/millionco/react-doctor/pull/628) [`e9e71bb`](https://github.com/millionco/react-doctor/commit/e9e71bbc2f98e7175136918b1a3de134e9d7cb87) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Deepen the CLI's Sentry integration: uploaded source maps, unified tracing, and richer run context.

  - **Source maps**: the CLI bundle is now built with source maps, and the release pipeline injects Sentry Debug IDs into `dist/cli.js` and uploads the maps (`scripts/sentry-sourcemaps.mjs`, run from `pnpm release` and the `@dev` publish job) so crash stack traces are fully de-minified. Maps are uploaded to Sentry, not shipped in the npm tarball. Wired for both tagged releases and `@dev` snapshots; a no-op unless the `SENTRY_AUTH_TOKEN` / `SENTRY_ORG` / `SENTRY_PROJECT` CI secrets are configured.
  - **Tracing / OpenTelemetry**: each run is now a Sentry transaction, and the existing Effect instrumentation (`runInspect` plus every `Effect.fn("Service.method")` span) is bridged straight into Sentry as one unified per-run trace. If a user has their own OTLP backend configured (`REACT_DOCTOR_OTLP_*`), that still wins and the Effect trace is additionally parented under the Sentry trace so the two share a `trace_id`. Tracing is tunable via `SENTRY_TRACES_SAMPLE_RATE` (set to `0` to disable; default samples every run).
  - **Crash references**: when an error is reported, the Sentry event id is surfaced as a reference — printed in the CLI's error output ("Reference (mention this when reporting): …") and added to the prefilled GitHub issue — so a user-reported crash can be located in Sentry by id. Errors thrown during a scan are also linked back to that run's transaction trace (same `trace_id`) so the crash and its spans appear together.
  - **Environment / run information**: events now carry a Sentry `environment` (`production` / `development`, overridable via `SENTRY_ENVIRONMENT`), a `react-doctor@<version>` `release` that matches the uploaded source-map artifacts, and the full run snapshot as searchable tags on _every_ event (not just exceptions) — including which command ran (`command`, `argv`), where it ran (`origin` = cli/ci/agent/git-hook, plus `ci`/`ciProvider`), the launching package manager (`invokedVia`, e.g. npm vs. pnpm dlx), and Node major version.
  - **Project information**: the anonymous project shape we already detect during a scan is attached to crashes and the run transaction as soon as it's discovered — searchable `project.*` tags (framework, React major, TypeScript, React Compiler, Expo, React Native) plus a `project` context block (versions of React/Tailwind/Zod/Preact/Expo, TanStack Query, Reanimated, source-file count). The identifying `projectName`/`rootDirectory` are deliberately excluded; no source code or diagnostic findings are sent.
  - **Anonymized by default**: every event and transaction is scrubbed before it leaves the machine — `sendDefaultPii` is off (no IP), the hostname/`server_name`/device name and captured local variables are stripped, the OS username is removed from all paths (home directory → `~`) across cwd, argv, stack frames, and span attributes (e.g. the `inspect.directory` path), and known secrets/emails are masked via the same redactor used for diagnostics. If scrubbing ever fails, the event is dropped rather than sent.
  - **Configuration**: `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE`, `SENTRY_TRACES_SAMPLE_RATE`, and `SENTRY_DEBUG` are all honored at runtime.

  Reporting remains opt-out and CLI-only: `--no-score` disables Sentry entirely (crash reporting and tracing), it's skipped under test runs, and the programmatic `@react-doctor/api` library never initializes Sentry.

- [#622](https://github.com/millionco/react-doctor/pull/622) [`0938376`](https://github.com/millionco/react-doctor/commit/0938376e9c60dcc52fdf4691c15db49feb603033) Thanks [@NisargIO](https://github.com/NisargIO)! - Show `"warning"`-severity diagnostics by default again. A scan that reports only errors is too generous a bar for a health check, so warnings surface on every surface (CLI, PR comment, score, `--fail-on`) out of the box. Opt out with `--no-warnings` or `"warnings": false`; per-rule / per-category severity overrides still win as before.

- [#596](https://github.com/millionco/react-doctor/pull/596) [`6e59f10`](https://github.com/millionco/react-doctor/commit/6e59f10ef8b2173f0c98a653b13702d84f6471e7) Thanks [@aidenybai](https://github.com/aidenybai)! - Hide `warning`-severity diagnostics by default — a clean scan now reports only `error`-severity findings (errors always show). Opt warnings back in with the `--warnings` flag or `"warnings": true` config option; `--no-warnings` / `"warnings": false` is the explicit default-off. The toggle is the master switch and runs after per-rule / per-category severity overrides, so a rule explicitly set to `"warn"` via `rules` / `categories` still shows even when warnings are hidden.

  Because dead-code analysis only emits `warning`-severity findings, it's now skipped entirely when warnings are hidden (its results would be filtered out anyway) — avoiding an expensive analysis pass on the default path. `--warnings` / `"warnings": true` (and `--fail-on warning`) re-enable it.

- Updated dependencies [[`6e59f10`](https://github.com/millionco/react-doctor/commit/6e59f10ef8b2173f0c98a653b13702d84f6471e7), [`75c1f99`](https://github.com/millionco/react-doctor/commit/75c1f99e062a8fc3e5e4ba294208dbc56bca5f6f)]:
  - oxlint-plugin-react-doctor@0.2.15

## 0.2.14

### Patch Changes

- [#593](https://github.com/millionco/react-doctor/pull/593) [`ac14db3`](https://github.com/millionco/react-doctor/commit/ac14db31e2b1cb77143bf74676d599a7b4eeedfe) Thanks [@aidenybai](https://github.com/aidenybai)! - Guard the startup `process.stdin` unref on `process.stdin.isTTY` so interactive prompts no longer exit by themselves. The startup unref (added so one-shot non-interactive runs like `--json` from an eval runner holding the stdin pipe open can exit cleanly) was applied unconditionally, including on a real terminal. On a TTY `prompts` never re-refs the unref'd stdin handle — `readline.createInterface` + `setRawMode(true)` do not re-ref it — so the multiselect ("Select projects") rendered and the CLI then drained the event loop and exited (code 0) before the user could answer. Skipping the unref when stdin is a TTY keeps the one-shot exit fix for non-interactive pipes/sockets while leaving interactive terminals untouched. Adds an in-process behavioral test and a real-PTY CI smoke (`pnpm smoke:tty-prompt`).

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.14

## 0.2.13

### Patch Changes

- [#586](https://github.com/millionco/react-doctor/pull/586) [`9d20182`](https://github.com/millionco/react-doctor/commit/9d20182ac14c7d89d52de98d2a8bfa9bad74f99e) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix the CLI hanging after the post-scan prompts. Interactive prompts re-ref stdin via `readline` and never release it on close, undoing the startup `unrefStdin()` and holding the one-shot CLI's event loop open. The shared `prompts` wrapper now re-unrefs stdin once each prompt settles.

- [`d40a933`](https://github.com/millionco/react-doctor/commit/d40a9339cfacd818b199be5b87bb68129d07b336) Thanks [@aidenybai](https://github.com/aidenybai)! - Trigger a release.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.13

## 0.2.12

### Patch Changes

- [#570](https://github.com/millionco/react-doctor/pull/570) [`d917f62`](https://github.com/millionco/react-doctor/commit/d917f62ed6215e9a984c9bfa83940bba723ff5de) Thanks [@aidenybai](https://github.com/aidenybai)! - Add the `no-prop-types` architecture rule. React 19 removed runtime `propTypes` validation entirely — React no longer reads `Component.propTypes`, so invalid props that used to log a console warning now pass silently. The rule flags `Component.propTypes = { ... }` assignments and `static propTypes` class fields on component-cased identifiers, and is version-gated to React 19+ (`requires: ["react:19"]`) so projects where `propTypes` still runs stay quiet. It steers users toward TypeScript prop types plus explicit runtime validation. See [#460](https://github.com/millionco/react-doctor/issues/460).

- [#582](https://github.com/millionco/react-doctor/pull/582) [`b2934f9`](https://github.com/millionco/react-doctor/commit/b2934f93e439027ed132e40688d45ef682f05efb) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix a `rn-no-raw-text` false positive on fbtee translation tags. fbtee's `<fbt>` / `<fbs>` (and namespaced children like `<fbt:param>`) are compile-time translation tags that disappear at build time, so text inside `<Text><fbt>…</fbt></Text>` is really rendered inside `<Text>` and is safe on React Native. The rule now treats `fbt` / `fbs` as transparent wrappers when every ancestor up to a text-handling component is also transparent, while still reporting raw text when an `<fbt>` is used outside a `<Text>` boundary. See [#581](https://github.com/millionco/react-doctor/issues/581).

- [#557](https://github.com/millionco/react-doctor/pull/557) [`67848ae`](https://github.com/millionco/react-doctor/commit/67848aec9cba76fc44ec7e36ac3a2b0717f5bd28) Thanks [@aidenybai](https://github.com/aidenybai)! - Scope React subproject discovery so running `react-doctor` from a home directory no longer reports unrelated, vendored projects as ambiguous candidates. When the scan root has no `package.json` or workspace manifest, the filesystem crawl now skips OS/editor app-data directories (`AppData`, `Library`, …) and stops descending past a fixed depth. Previously a home-directory scan could surface React packages bundled inside editor installs (e.g. a VS Code extension under `AppData`) alongside real projects, aborting with `Multiple React projects found`. See [#545](https://github.com/millionco/react-doctor/issues/545).

- [#576](https://github.com/millionco/react-doctor/pull/576) [`e7a998a`](https://github.com/millionco/react-doctor/commit/e7a998a9fa00a894177d9afc22e3a78b814392f1) Thanks [@aidenybai](https://github.com/aidenybai)! - Unref `process.stdin` at CLI startup so an inherited stdin pipe/socket can no longer keep the event loop alive after a scan completes. Previously `react-doctor --json` (and other one-shot runs) could finish the scan and flush the full report yet never exit when launched by a parent that holds the stdin write-end open (eval runners, CI harnesses, editor integrations) — Node kept the loop alive on the idle `Socket fd=0`. Interactive prompts are unaffected because `prompts`' `readline` interface re-refs stdin on demand.

- Updated dependencies [[`d917f62`](https://github.com/millionco/react-doctor/commit/d917f62ed6215e9a984c9bfa83940bba723ff5de), [`d0f5206`](https://github.com/millionco/react-doctor/commit/d0f52062e09c7bfe11eda2c06ad6e9ab0ab7da58), [`b2934f9`](https://github.com/millionco/react-doctor/commit/b2934f93e439027ed132e40688d45ef682f05efb)]:
  - oxlint-plugin-react-doctor@0.2.12

## 0.2.11

### Patch Changes

- Updated dependencies [[`6f8640f`](https://github.com/millionco/react-doctor/commit/6f8640f6d98a75db90d28b56fdaf5abc81a53163)]:
  - oxlint-plugin-react-doctor@0.2.11

## 0.2.10

### Patch Changes

- Add Preact project detection so `react-doctor inspect` recognizes Preact workspaces, including Vite + Preact projects that still report `vite` as their framework, and enables the bundled Preact rule family.

- Bundle new diagnostics across the rule set: Preact compatibility checks, HTML correctness and dialog accessibility rules, `hooks-no-nan-in-deps`, Jotai atom diagnostics, React Native performance rules, `js-async-reduce-without-awaited-acc`, and React 19.2 `<Activity>` effect-boundary checks.

- Fix CLI reliability around dead-code scans and setup prompts. Dead-code analysis now runs with a bounded worker path instead of freezing the scan, monorepo scans still show the setup prompt, and repeated setup questions collapse into one install flow.

- Inherit false-positive fixes for `control-has-associated-label` and `no-giant-component`.

- Dependency bump: `oxlint-plugin-react-doctor@0.2.10`.

## 0.2.9

### Patch Changes

- Publish workflow now uses npm trusted publishing through GitHub OIDC, including an npm version with provenance support. Releases no longer need a long-lived npm token.

- Dependency bump: `oxlint-plugin-react-doctor@0.2.9`.

## 0.2.8

### Patch Changes

- add react-doctor.config.json schema field

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.8

## 0.2.7

### Patch Changes

- **Animated score progress bar.** The CLI health score now renders with a smooth progress-bar animation, automatically skipped in CI and coding-agent environments.

- **CI and agent detection.** New `isCiOrAgent` utility detects CI providers and coding agents (Cursor, Claude Code, Codex, etc.) and suppresses interactive prompts, animations, and the onboarding flow so scans run non-interactively where appropriate.

- **Concurrent lint + dead-code analysis.** The `inspect` command now runs linting and dead-code detection in parallel instead of sequentially, reducing wall-clock scan time.

- **Agent install hint.** When running inside a coding agent, the CLI suggests `react-doctor install` to set up the agent skill for in-editor diagnostics.

- **Skip prefilled project question.** The monorepo project-selection prompt is skipped when there is only one scannable project, removing an unnecessary interactive step.

- **`/doctor` triage skill.** The React Doctor agent skill now includes a `/doctor` command that fetches the canonical playbook for full-project triage.

- Bundle `eslint-plugin-react-hooks` as a direct dependency so React Compiler rules work out of the box.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.7

## 0.2.6

### Patch Changes

- Remove `design-no-bold-heading` rule - the heuristic produced too many false positives in design systems where headings intentionally vary weight.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.6

## 0.2.5

### Patch Changes

- **First-run onboarding.** New users see a brief walkthrough on their first `react-doctor` invocation explaining what the tool does and how to read the report.

- **Node 20 support.** Fix runtime dependency resolution so the CLI runs correctly on Node 20 without requiring Node 22+ built-ins.

- Cover child workspace diff include paths so `--diff` mode in monorepos correctly scans files changed inside nested workspace packages.

- Stop `jsx-key` from flagging shorthand JSX fragments (`<>...</>`) which cannot accept a `key` prop.

- Normalize static template literal handling so rules treat `` `hello` `` the same as `"hello"`.

- Add `require-pnpm-hardening` environment check that warns when `pnpm` is detected without strict lockfile settings.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.5

## 0.2.4

### Patch Changes

- **Effect v4 runtime migration.** The entire scan pipeline is rebuilt on Effect v4 - tagged errors, dependency-injected services, generator-based control flow, and `Context.Reference` ambient config replace the previous imperative architecture.

- **New `@react-doctor/api` package.** Programmatic `diagnose()` entry point backed by the same `runInspect` orchestrator the CLI uses, with typed `ReactDoctorError` failures and `Effect.catchReasons` dispatch.

- **`inspect()` rewired through `runInspect`.** The CLI `inspect` command now delegates to the core streaming orchestrator instead of managing the scan loop directly, aligning CLI and API behavior.

- **Native agent hook installer.** `react-doctor install` writes post-checkout / post-merge git hooks that auto-run the scan on relevant file changes.

- **Opt-in OpenTelemetry.** `REACT_DOCTOR_OTLP_ENDPOINT` + `REACT_DOCTOR_OTLP_AUTH_HEADER` ship every service span to an OTLP backend.

- **User-plugin extension.** `config.plugins: [...]` loads custom oxlint plugin packages alongside the built-in rules.

- **Security hardening.** Pin CI workflow permissions, add fork guards, fix four pre-existing audit findings.

- Collapse `@react-doctor/types` and `@react-doctor/project-info` into `@react-doctor/core`.

- Adopt `Effect.Console` throughout - drop the custom `Logger` service.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.4

## 0.2.3

### Patch Changes

- Fix vite build configuration for bundling workspace dependencies so `npx react-doctor` resolves internal workspace imports correctly.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.3

## 0.2.2

### Patch Changes

- Restore `eslint-plugin-react-hooks` as a hard dependency so React Compiler rules resolve without requiring users to install the peer separately.

- [#273](https://github.com/millionco/react-doctor/pull/273) [`47772b7`](https://github.com/millionco/react-doctor/commit/47772b7da4f6e412b09e3a4f74d888307faf74a1) - Natively port the 8 rules from `eslint-plugin-react-you-might-not-need-an-effect`
  (NickvanDyke, MIT) into `oxlint-plugin-react-doctor`. They now ship as
  `react-doctor/*` rules and no longer require the optional peer
  dependency. The optional peer-dep surface (`effect/*` rules,
  `resolveYouMightNotNeedEffectPlugin`,
  `YOU_MIGHT_NOT_NEED_EFFECT_NAMESPACE`) is removed from
  `@react-doctor/core`.

  The ports use a real `eslint-scope` ScopeManager (cached per Program
  via `WeakMap`) - same `references` / `resolved.defs[].node.init` /
  `isEventualCallTo` chasing the upstream plugin uses. Diagnostic
  messages match upstream verbatim with template variables substituted
  in JS.

  | Rule (now `react-doctor/<id>`)      | What it catches                                                          |
  | ----------------------------------- | ------------------------------------------------------------------------ |
  | `no-derived-state`                  | Storing derived state via a useEffect instead of computing during render |
  | `no-chain-state-updates`            | Chaining state updates across effects                                    |
  | `no-event-handler`                  | Using state + a guarded effect as an event handler                       |
  | `no-adjust-state-on-prop-change`    | Adjusting state in an effect when a prop changes                         |
  | `no-reset-all-state-on-prop-change` | Resetting all state in an effect (use a `key` prop)                      |
  | `no-pass-live-state-to-parent`      | Pushing live state to a parent via a callback in an effect               |
  | `no-pass-data-to-parent`            | Passing fetched data to a parent via a callback in an effect             |
  | `no-initialize-state`               | Initializing state inside a mount-only effect                            |

  Parity coverage: 195 of 196 upstream test cases pass (the 1 remaining
  case is upstream's own `todo: true`, "Set derived state via identical
  intermediate setter").

  These coexist with React Doctor's existing thematically-related rules
  (`no-derived-state-effect`, `no-effect-chain`, `no-event-trigger-state`,
  `no-prop-callback-in-effect`) - different IDs, different shapes,
  different messages.

- Updated dependencies [[`47772b7`](https://github.com/millionco/react-doctor/commit/47772b7da4f6e412b09e3a4f74d888307faf74a1)]:
  - oxlint-plugin-react-doctor@0.2.2

## 0.2.1

### Patch Changes

- Make filesystem walks tolerate EPERM/EACCES (macOS Library)

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.1

## 0.2.0

### Minor Changes

- [`5be2ead`](https://github.com/millionco/react-doctor/commit/5be2eadd90b2248b28b228fad306808cec1bf758) - Add configuration-level controls for React Doctor's rule output. Users can now set top-level `rules` and `categories` severity overrides, tune individual output surfaces (`cli`, `prComment`, `score`, and `ciFailure`) by tag/category/rule id, and rely on registered rule-family tags such as `design`, `react-native`, `server-action`, `test-noise`, and `migration-hint` for broad filtering.

  The scan pipeline now applies those controls both when generating the oxlint config and when post-processing diagnostics, so `"off"` can skip rules before they run while `"warn"` / `"error"` restamp emitted diagnostics consistently across the CLI, score, PR comments, and CI failure gate. The oxlint plugin also exposes shared rule-set maps that the ESLint plugin reuses for its flat configs.

  Expose the GitHub Action's `annotations` input so workflow users can opt into inline PR annotations without dropping down to the raw CLI.

- [`809e38c`](https://github.com/millionco/react-doctor/commit/809e38cebabc15c42b3c40ee8c7a753c3d7549d0) - Extract project / dependency / framework detection, the oxlint runner +
  scoring engine, and the shared TypeScript type layer out of the
  `react-doctor` monolith into three new public workspace packages:
  `@react-doctor/types`, `@react-doctor/project-info`, and
  `@react-doctor/core` ([#249](https://github.com/millionco/react-doctor/issues/249)). The oxlint plugin is restructured into
  per-rule modules under `src/plugin/rules/<category>/<rule>.ts` with a
  codegen'd `rule-registry.ts` ([#218](https://github.com/millionco/react-doctor/issues/218), [#228](https://github.com/millionco/react-doctor/issues/228), [#230](https://github.com/millionco/react-doctor/issues/230), [#231](https://github.com/millionco/react-doctor/issues/231), [#234](https://github.com/millionco/react-doctor/issues/234), [#235](https://github.com/millionco/react-doctor/issues/235), [#236](https://github.com/millionco/react-doctor/issues/236),
  [#242](https://github.com/millionco/react-doctor/issues/242)). Land the user-feedback sweep ([#208](https://github.com/millionco/react-doctor/issues/208)): scoring transparency hooks,
  per-rule severity + rule-set selection config options, and reduced
  false positives across the design / Tailwind / state-and-effects rule
  families. Reorganise the CLI into `cli/commands/` + `cli/utils/`
  ([#250](https://github.com/millionco/react-doctor/issues/250)), and forward `reactMajorVersion` through programmatic
  `diagnose()` ([#174](https://github.com/millionco/react-doctor/issues/174)).

### Patch Changes

- [`29b7229`](https://github.com/millionco/react-doctor/commit/29b7229ea144cfe80c4401391eed3aa035071bcd) - Add `oxlint-plugin-react-doctor` to `dependencies` so it is installed
  alongside the CLI. The bundler correctly externalises the plugin (oxlint
  loads it by file path at runtime) but it was missing from the published
  dependency list, causing `ERR_MODULE_NOT_FOUND` on `npx react-doctor`.

- [`99f6a6a`](https://github.com/millionco/react-doctor/commit/99f6a6ad1cc41828172b26f17a84bcf2d66ff17c) - Rule-fix wave for the 0.2.0-beta.5 release:

  - Scope `no-secrets-in-client-code` to client-reachable bindings -
    skips server-only modules, public env-prefixed values, and
    locally-classified safe files ([#252](https://github.com/millionco/react-doctor/issues/252)).
  - `nextjs-no-side-effect-in-get-handler` stops flagging
    `response.headers.set(...)` and locally-constructed `Map` / `Set` /
    `Headers` inside GET handlers; the same safe-bindings classifier
    benefits `server-auth-actions` and the TanStack Start
    `get-mutation` rule ([#260](https://github.com/millionco/react-doctor/issues/260)).
  - `async-defer-await` no longer reports awaits inside destructured
    patterns with defaults, bare-statement early-returns, or awaits
    guarded by an earlier `if … return …` ([#265](https://github.com/millionco/react-doctor/issues/265)).
  - `js-length-check-first` detects length guards anywhere earlier in
    an `&&` chain, not only as the immediate left operand ([#269](https://github.com/millionco/react-doctor/issues/269)).
  - `async-parallel` is suppressed in test files, browser-fixture /
    Playwright helpers, and ordered UI flows where serial awaits are
    deliberate ([#270](https://github.com/millionco/react-doctor/issues/270)).
  - `js-combine-iterations` skips lazy `Iterator` helper chains
    (`Iterator.from`, `Iterator.prototype.{map,filter,take,drop,…}`)
    whose evaluation semantics differ from `Array.prototype` ([#272](https://github.com/millionco/react-doctor/issues/272),
    resolves [#205](https://github.com/millionco/react-doctor/issues/205)).
  - `no-prevent-default` is framework-aware: Remix / Next.js
    progressive-enhancement form handlers, synthetic event types with
    no documented alternative, and form `onSubmit` handlers that
    subsequently call `fetch` / a server action no longer trip ([#274](https://github.com/millionco/react-doctor/issues/274)).
  - New per-surface diagnostic controls in `@react-doctor/core` +
    `react-doctor`: design and Tailwind cleanup categories are demoted
    from the default PR-comment surface while staying visible in the
    CLI report and at the CI failure gate ([#271](https://github.com/millionco/react-doctor/issues/271)).

- [`10d5de8`](https://github.com/millionco/react-doctor/commit/10d5de804fe9c03fa9f18e5350bb26965a5108ac) - Fix workspace packages not being bundled into dist, causing
  `ERR_MODULE_NOT_FOUND: Cannot find package '@react-doctor/core'`
  when running the published CLI.

- [#284](https://github.com/millionco/react-doctor/pull/284) [`b34c5c4`](https://github.com/millionco/react-doctor/commit/b34c5c4db28539d9407fc08600e0e8c28dea67cd) - Harden glob pattern compilation against ReDoS:

  - Replace the hand-rolled glob-to-regex compiler with [`picomatch`](https://github.com/micromatch/picomatch), the proven matcher behind `chokidar`, `fast-glob`, and `micromatch`. The previous compiler turned patterns like `**/**/**/**/**/foo.tsx` into nested optional `(?:.+/)?` groups whose backtracking is exponential in the number of `**` segments - a 20-deep pattern hung for over 30 seconds on a 60-character non-matching input.
  - Reject obviously pathological patterns early with a clear `InvalidGlobPatternError` carrying the offending pattern and a human-readable reason, instead of crashing the scan. Limits live in `@react-doctor/core/constants` (`MAX_GLOB_PATTERN_LENGTH_CHARS = 1024`, `MAX_GLOB_PATTERN_WILDCARD_COUNT = 24`) and bound worst-case work regardless of the underlying engine. Real-world ignore patterns like `**/foo/**/bar/**/*.tsx` sit well under the cap.
  - Surface invalid `ignore.files` and `ignore.overrides[*].files` entries as `[react-doctor] …` warnings on stderr and skip just the bad pattern, so a single typo no longer takes the whole scan down.
  - Add regression tests covering the worst-case patterns (deeply-stacked globstars and dense `a*a*a*…` alternations) and the validation surface.

- [#266](https://github.com/millionco/react-doctor/pull/266) [`529015d`](https://github.com/millionco/react-doctor/commit/529015d1d89441c4708f49413ecd540db7c04255) - Scope React Native rules to per-package boundaries. Previously every
  `rn-*` rule fired on every file in a project whose top-level framework
  was detected as React Native or Expo - even on sibling workspaces that
  were clearly web targets. In a mixed RN + web monorepo (`apps/mobile`
  alongside `apps/web` and `packages/storybook`) the rules would noisily
  report issues against Next.js, Vite, Docusaurus, Storybook, and plain
  React DOM packages where they don't apply.

  React Native rules now walk up to the file's nearest `package.json`
  before running. The rule body is skipped when the package declares a
  web-only framework (`next`, `vite`, `react-scripts`, `gatsby`,
  `@remix-run/react`, `@docusaurus/core`, `@storybook/*`, or plain
  `react-dom` without an RN sibling) and stays active when the package
  declares `react-native`, `expo`, `react-native-tvos`, `react-native-windows`,
  `react-native-macos`, anything under the `@react-native/` or
  `@react-native-` community namespaces (`@react-native-firebase/*`,
  `@react-native-async-storage/*`, `@react-native-community/*`, …), or
  Metro's top-level `"react-native"` resolution field.

  The detection is bidirectional: a web-rooted monorepo (root
  `package.json` declares `next` or `vite`) still loads `rn-*` rules
  when any workspace targets React Native or Expo, so the rules now
  fire on `apps/mobile` of a `next`-rooted repo as well as the inverse
  layout that the file-level boundary alone covered.

  `rn-no-raw-text` additionally skips raw text inside `Platform.OS === "web"`
  branches: `if`, `?:`, and `&&` / `||` short-circuits, the mirror
  `Platform.OS !== "web"` else branches, `switch (Platform.OS) { case "web": … }`
  case bodies, and the `web` arm of `Platform.select({ web: …, default: … })`.
  Optional chaining (`Platform?.OS`) and the TS non-null assertion
  (`Platform.OS!`) parse the same way as the bare form. The walker stops
  at function and `Program` boundaries so JSX defined inside a callback
  hoisted out of a `Platform.OS` branch does not inherit the parent
  guard.

  Native-only file extensions (`.ios.tsx`, `.android.tsx`, `.native.tsx`)
  keep the rule active even when the surrounding package classification
  is ambiguous.

- [`99f6a6a`](https://github.com/millionco/react-doctor/commit/99f6a6ad1cc41828172b26f17a84bcf2d66ff17c) - False-positive sweep across the rule plugin and the oxlint runner:

  - Gate React-19-only rules on the detected React major version so they
    stay silent on React 18 projects, with hardened catalog / peer-range /
    workspace traversal in `@react-doctor/project-info` ([#254](https://github.com/millionco/react-doctor/issues/254)).
  - Treat early-return guards as render-reachable state reads so
    `rerender-state-only-in-handlers` / `no-event-trigger-state` stop
    recommending `useRef` for state that gates render output ([#255](https://github.com/millionco/react-doctor/issues/255)).
  - Narrow `no-effect-event-handler` - DOM imperatives, prop callbacks
    invoked from effects, and side effects routed through a stable ref
    are no longer reclassified as handler-only ([#256](https://github.com/millionco/react-doctor/issues/256)).
  - Suppress rules-of-hooks diagnostics on locally-defined `useX`
    helpers that are not React hooks, and add the `no-em-dash-in-jsx-text`
    / `no-three-period-ellipsis` typography rules ([#257](https://github.com/millionco/react-doctor/issues/257)).
  - Collapse duplicate oxlint diagnostics and recover diagnostics from
    large monorepo projects via batched runs + a new
    `dedupe-diagnostics` helper in `@react-doctor/core` ([#262](https://github.com/millionco/react-doctor/issues/262)).

- [#202](https://github.com/millionco/react-doctor/pull/202) [`53fa4df`](https://github.com/millionco/react-doctor/commit/53fa4dffe837e0157fb850fef700fccaaec191ea) - Detect the project's Tailwind version (`tailwindcss` in `package.json`,
  including pnpm and Bun catalog references) and gate Tailwind-aware
  rules on it. `design-no-redundant-size-axes` (which suggests collapsing
  `w-N h-N` → `size-N`) now stays silent on Tailwind v3.0 … v3.3 - those
  versions predate the `size-N` shorthand and the suggestion would
  generate classes that don't compile. The rule still fires on Tailwind
  v3.4+, v4+, and when the Tailwind version cannot be resolved.

  A new `tailwindVersion` field is added to `ProjectInfo` and printed
  during scans so it's visible alongside the detected React version and
  framework.

- Updated dependencies [[`99f6a6a`](https://github.com/millionco/react-doctor/commit/99f6a6ad1cc41828172b26f17a84bcf2d66ff17c), [`529015d`](https://github.com/millionco/react-doctor/commit/529015d1d89441c4708f49413ecd540db7c04255), [`5be2ead`](https://github.com/millionco/react-doctor/commit/5be2eadd90b2248b28b228fad306808cec1bf758), [`99f6a6a`](https://github.com/millionco/react-doctor/commit/99f6a6ad1cc41828172b26f17a84bcf2d66ff17c), [`809e38c`](https://github.com/millionco/react-doctor/commit/809e38cebabc15c42b3c40ee8c7a753c3d7549d0)]:
  - oxlint-plugin-react-doctor@0.2.0

## 0.2.0-beta.6

### Minor Changes

- Add configuration-level controls for React Doctor's rule output. Users can now set top-level `rules` and `categories` severity overrides, tune individual output surfaces (`cli`, `prComment`, `score`, and `ciFailure`) by tag/category/rule id, and rely on registered rule-family tags such as `design`, `react-native`, `server-action`, `test-noise`, and `migration-hint` for broad filtering.

  The scan pipeline now applies those controls both when generating the oxlint config and when post-processing diagnostics, so `"off"` can skip rules before they run while `"warn"` / `"error"` restamp emitted diagnostics consistently across the CLI, score, PR comments, and CI failure gate. The oxlint plugin also exposes shared rule-set maps that the ESLint plugin reuses for its flat configs.

  Expose the GitHub Action's `annotations` input so workflow users can opt into inline PR annotations without dropping down to the raw CLI.

### Patch Changes

- [#284](https://github.com/millionco/react-doctor/pull/284) [`b34c5c4`](https://github.com/millionco/react-doctor/commit/b34c5c4db28539d9407fc08600e0e8c28dea67cd) - Harden glob pattern compilation against ReDoS:

  - Replace the hand-rolled glob-to-regex compiler with [`picomatch`](https://github.com/micromatch/picomatch), the proven matcher behind `chokidar`, `fast-glob`, and `micromatch`. The previous compiler turned patterns like `**/**/**/**/**/foo.tsx` into nested optional `(?:.+/)?` groups whose backtracking is exponential in the number of `**` segments - a 20-deep pattern hung for over 30 seconds on a 60-character non-matching input.
  - Reject obviously pathological patterns early with a clear `InvalidGlobPatternError` carrying the offending pattern and a human-readable reason, instead of crashing the scan. Limits live in `@react-doctor/core/constants` (`MAX_GLOB_PATTERN_LENGTH_CHARS = 1024`, `MAX_GLOB_PATTERN_WILDCARD_COUNT = 24`) and bound worst-case work regardless of the underlying engine. Real-world ignore patterns like `**/foo/**/bar/**/*.tsx` sit well under the cap.
  - Surface invalid `ignore.files` and `ignore.overrides[*].files` entries as `[react-doctor] …` warnings on stderr and skip just the bad pattern, so a single typo no longer takes the whole scan down.
  - Add regression tests covering the worst-case patterns (deeply-stacked globstars and dense `a*a*a*…` alternations) and the validation surface.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.6

## 0.2.0-beta.5

### Patch Changes

- [#271](https://github.com/millionco/react-doctor/pull/271) [`7a7ec84`](https://github.com/millionco/react-doctor/commit/7a7ec84fad631d96f70279394be5f086b8424d17) - **Per-surface diagnostic controls (CLI).** New
  `cli/utils/inspect-flags.ts` flag + companion
  `cli/utils/resolve-cli-inspect-options.ts` and
  `cli/utils/validate-mode-flags.ts` plumbing wire the new
  `@react-doctor/core` surface filter into `cli/commands/inspect.ts`
  and `inspect.ts`. Design + Tailwind cleanup categories are demoted
  from the default PR-comment surface so they no longer dominate code
  review output, while still appearing in the CLI report and at the
  CI failure gate. Documented in the package README and the new
  `action.yml` knobs.

- Inherits the rule-fix wave from
  `oxlint-plugin-react-doctor@0.2.0-beta.5` (rules are bundled into
  the CLI):
  `no-secrets-in-client-code` scoping
  ([#252](https://github.com/millionco/react-doctor/pull/252)),
  `nextjs-no-side-effect-in-get-handler` safe local bindings
  ([#260](https://github.com/millionco/react-doctor/pull/260)),
  `async-defer-await` false-positive fixes
  ([#265](https://github.com/millionco/react-doctor/pull/265)),
  `js-length-check-first` `&&`-chain detection
  ([#269](https://github.com/millionco/react-doctor/pull/269)),
  `async-parallel` test / browser-fixture suppression
  ([#270](https://github.com/millionco/react-doctor/pull/270)),
  `js-combine-iterations` lazy `Iterator` skip
  ([#272](https://github.com/millionco/react-doctor/pull/272)), and
  `no-prevent-default` framework awareness
  ([#274](https://github.com/millionco/react-doctor/pull/274)).

- [#266](https://github.com/millionco/react-doctor/pull/266) [`529015d`](https://github.com/millionco/react-doctor/commit/529015d1d89441c4708f49413ecd540db7c04255) - Scope React Native rules to per-package boundaries. Previously every
  `rn-*` rule fired on every file in a project whose top-level framework
  was detected as React Native or Expo - even on sibling workspaces that
  were clearly web targets. In a mixed RN + web monorepo (`apps/mobile`
  alongside `apps/web` and `packages/storybook`) the rules would noisily
  report issues against Next.js, Vite, Docusaurus, Storybook, and plain
  React DOM packages where they don't apply.

  React Native rules now walk up to the file's nearest `package.json`
  before running. The rule body is skipped when the package declares a
  web-only framework (`next`, `vite`, `react-scripts`, `gatsby`,
  `@remix-run/react`, `@docusaurus/core`, `@storybook/*`, or plain
  `react-dom` without an RN sibling) and stays active when the package
  declares `react-native`, `expo`, `react-native-tvos`, `react-native-windows`,
  `react-native-macos`, anything under the `@react-native/` or
  `@react-native-` community namespaces (`@react-native-firebase/*`,
  `@react-native-async-storage/*`, `@react-native-community/*`, …), or
  Metro's top-level `"react-native"` resolution field.

  The detection is bidirectional: a web-rooted monorepo (root
  `package.json` declares `next` or `vite`) still loads `rn-*` rules
  when any workspace targets React Native or Expo, so the rules now
  fire on `apps/mobile` of a `next`-rooted repo as well as the inverse
  layout that the file-level boundary alone covered.

  `rn-no-raw-text` additionally skips raw text inside `Platform.OS === "web"`
  branches: `if`, `?:`, and `&&` / `||` short-circuits, the mirror
  `Platform.OS !== "web"` else branches, `switch (Platform.OS) { case "web": … }`
  case bodies, and the `web` arm of `Platform.select({ web: …, default: … })`.
  Optional chaining (`Platform?.OS`) and the TS non-null assertion
  (`Platform.OS!`) parse the same way as the bare form. The walker stops
  at function and `Program` boundaries so JSX defined inside a callback
  hoisted out of a `Platform.OS` branch does not inherit the parent
  guard.

  Native-only file extensions (`.ios.tsx`, `.android.tsx`, `.native.tsx`)
  keep the rule active even when the surrounding package classification
  is ambiguous.

- Updated dependencies [[`529015d`](https://github.com/millionco/react-doctor/commit/529015d1d89441c4708f49413ecd540db7c04255)]:
  - oxlint-plugin-react-doctor@0.2.0-beta.5

## 0.2.0-beta.4

### Patch Changes

- Add `oxlint-plugin-react-doctor` to `dependencies` so it is installed
  alongside the CLI. The bundler correctly externalises the plugin (oxlint
  loads it by file path at runtime) but it was missing from the published
  dependency list, causing `ERR_MODULE_NOT_FOUND` on `npx react-doctor`.
- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.4

## 0.2.0-beta.3

### Patch Changes

- [`10d5de8`](https://github.com/millionco/react-doctor/commit/10d5de804fe9c03fa9f18e5350bb26965a5108ac) - Fix workspace packages
  (`@react-doctor/core`, `@react-doctor/project-info`,
  `@react-doctor/types`) not being bundled into the published `dist/`
  output, which caused
  `ERR_MODULE_NOT_FOUND: Cannot find package '@react-doctor/core'`
  on `npx react-doctor` after the package extraction in beta.2.
  Vite config now treats the workspace dependencies as bundle-time
  inputs.

- Inherits the
  [#253](https://github.com/millionco/react-doctor/pull/253) `no-barrel-import`
  index-resolution fix from
  `oxlint-plugin-react-doctor@0.2.0-beta.3` (rules are bundled into
  the CLI).

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.3

## 0.2.0-beta.2

### Minor Changes

- [#249](https://github.com/millionco/react-doctor/pull/249) [`f0198e2`](https://github.com/millionco/react-doctor/commit/f0198e2f2d9560a15bdb4a78f4a378ca2ac5fcdd) - **Internal-package extraction.** The CLI no longer vendors project
  detection, the oxlint runner, scoring, or the shared type layer
  inline - those modules now live in
  `@react-doctor/types`, `@react-doctor/project-info`, and
  `@react-doctor/core` and are consumed as workspace dependencies.
  Bundled into `dist/` on publish (see also
  [#253](https://github.com/millionco/react-doctor/pull/253) bundler
  follow-up in beta.3). The `react-doctor`, `react-doctor inspect`,
  and `react-doctor install` binaries are surface-compatible with
  0.1.6.

- [#250](https://github.com/millionco/react-doctor/pull/250) [`6e2ee9d`](https://github.com/millionco/react-doctor/commit/6e2ee9d474fddbde4c1246ff65b2f3e5bb3a42fc) - **CLI reorganised.** `src/cli/` is now split into `commands/` +
  `utils/`, mirroring the layout ported from `react-grab`. Each
  subcommand has a dedicated module (`inspect`, `install`, version /
  help). No user-visible change to flags or output.

### Patch Changes

- [#208](https://github.com/millionco/react-doctor/pull/208) [`8556b31`](https://github.com/millionco/react-doctor/commit/8556b31d8e4e165f791db0aa60a6b038b18ec777) - **User-feedback sweep.** Reduce false positives across the design /
  Tailwind / state-and-effects rule groups, surface per-rule scoring
  contributions in `react-doctor inspect`, and add `--severity` /
  `--rule-set` CLI options plus their `react-doctor.config.json`
  counterparts. Closes the bulk of the feedback collected on 0.1.x.

- [#174](https://github.com/millionco/react-doctor/pull/174) - Forward
  `reactMajorVersion` through the programmatic `diagnose()` entry
  point so embedders running react-doctor inside their own pipeline
  (Vercel AI Code Review sandbox and friends) get the same React-19
  rule gating the CLI gets.

- [#202](https://github.com/millionco/react-doctor/pull/202) [`53fa4df`](https://github.com/millionco/react-doctor/commit/53fa4dffe837e0157fb850fef700fccaaec191ea) - Detect the project's Tailwind version (`tailwindcss` in `package.json`,
  including pnpm and Bun catalog references) and gate Tailwind-aware
  rules on it. `design-no-redundant-size-axes` (which suggests collapsing
  `w-N h-N` → `size-N`) now stays silent on Tailwind v3.0 … v3.3 - those
  versions predate the `size-N` shorthand and the suggestion would
  generate classes that don't compile. The rule still fires on Tailwind
  v3.4+, v4+, and when the Tailwind version cannot be resolved.

  A new `tailwindVersion` field is added to `ProjectInfo` and printed
  during scans so it's visible alongside the detected React version and
  framework.

## 0.1.6

### Patch Changes

- [`e9e4217`](https://github.com/millionco/react-doctor/commit/e9e4217711341cf2bfb7c1b11f37caaae44df7c3) - Harden `discover-project` and `resolve-diagnose-target`: tighter
  workspace-root detection constants, additional regression coverage in
  `tests/diagnose.test.ts` and `tests/discover-project.test.ts` for the
  nested-subproject fallback added in 0.1.5.

## 0.1.5

### Patch Changes

- [`b06b768`](https://github.com/millionco/react-doctor/commit/b06b768) ([#193](https://github.com/millionco/react-doctor/pull/193)) - `diagnose()` now falls back to the first nested React subproject when the
  requested directory has no root `package.json`, instead of crashing with
  `No package.json found in <directory>`. This unblocks external review
  runners (e.g. the Vercel AI Code Review sandbox) that point `diagnose()`
  at the cloned repo root for projects whose `package.json` lives in a
  subfolder like `apps/web`. When neither the root nor any nested
  subdirectory contains a React project, `diagnose()` now throws a clearer
  `No React project found in <directory>` error.

- [#200](https://github.com/millionco/react-doctor/pull/200) - Typed
  errors from `diagnose()` plus a `rootDir` config option so embedders
  can target a specific subdirectory without relying on cwd inference.

- [#201](https://github.com/millionco/react-doctor/pull/201) - Integrate
  `eslint-plugin-react-you-might-not-need-an-effect` into the curated
  rule set so its useEffect-elimination diagnostics flow into the score
  alongside react-doctor's own state-and-effects rules.

- [#194](https://github.com/millionco/react-doctor/pull/194) - Resolve
  the React version from Bun grouped catalogs (in addition to pnpm
  catalogs) so monorepos using Bun for dependency hoisting still get an
  accurate React major back from the catalog resolver.

- [#196](https://github.com/millionco/react-doctor/pull/196) - Match
  `react-doctor-disable*` suppression comments that carry descriptive
  trailing text (e.g. `// react-doctor-disable-next-line rule -- why`)
  instead of requiring a bare comment. Resolves
  [#159](https://github.com/millionco/react-doctor/issues/159).

- [#198](https://github.com/millionco/react-doctor/pull/198) - Expose
  `--why` as a documented public alias for `--explain` in the CLI.
  Resolves [#161](https://github.com/millionco/react-doctor/issues/161).

- [#195](https://github.com/millionco/react-doctor/pull/195) - The
  GitHub Action's score step is output-only and never fails the job, so
  consumers can gate on the score themselves without losing the run.
  Resolves [#190](https://github.com/millionco/react-doctor/issues/190).

- [#197](https://github.com/millionco/react-doctor/pull/197) - Docs:
  clarify that `ignore.overrides` covers per-file rule ignores.

- [#199](https://github.com/millionco/react-doctor/pull/199) - Docs:
  full GitHub Actions workflow example and inputs reference.

## 0.1.4

### Patch Changes

- [`a63d5d5`](https://github.com/millionco/react-doctor/commit/a63d5d5d0bbff26e7367a0b6d634aeb089a935ef) - CLI scan output reformat. Adds `utils/wrap-indented-text.ts` for
  consistent wrapping of multi-line diagnostic recommendations, expands
  the scan-summary types to carry per-line wrap state, and threads the
  helper through `scan.ts`. Backed by the new `wrap-indented-text.test.ts`
  unit suite and a `cli-and-output` regression suite that snapshots the
  rendered CLI output.

## 0.1.3

### Patch Changes

- [#184](https://github.com/millionco/react-doctor/pull/184) - Add a
  `rawTextWrapperComponents` config option so projects can teach
  `rn-no-raw-text` about their own `<Text>` wrappers (e.g. design-system
  primitives that render `Text` internally). Resolves
  [#183](https://github.com/millionco/react-doctor/issues/183).

- [#182](https://github.com/millionco/react-doctor/pull/182) - Restore
  React Compiler rules to `error` severity. They had silently regressed
  to `warn` in 0.1.0 when the plugin-resolution gating landed, masking
  Compiler-blocking violations behind the warning lane.

- [#181](https://github.com/millionco/react-doctor/pull/181) - Website
  fix: keep the diagnostic count next to the rule name on narrow widths
  in the leaderboard / diagnostic listings.

- [`cca5808`](https://github.com/millionco/react-doctor/commit/cca5808) - Promote `react-hooks-js/*` diagnostics to errors so projects with
  React Hooks rule violations no longer pass with a clean score.

- [`9ee3a6d`](https://github.com/millionco/react-doctor/commit/9ee3a6d) - Refresh the website's terminal demo to match the new CLI output
  format introduced in 0.1.1 / 0.1.4.

## 0.1.2

### Patch Changes

- [`6ddb02c`](https://github.com/millionco/react-doctor/commit/6ddb02c6b08fbfb06e2429d3cabd338c91891cd6) - Polish follow-up to the 0.1.1 CLI redesign. Consolidates duplicated
  scan-summary literals into `constants.ts`, simplifies `scan.ts` to
  drop a redundant branch (-9 LOC), and tightens the `spinner.ts`
  helper so its cleanup is symmetric with start. No user-visible
  behaviour change.

## 0.1.1

### Patch Changes

- [#178](https://github.com/millionco/react-doctor/pull/178) - CLI
  scan-summary redesign. The final report now inlines a category
  breakdown (state-and-effects / design / bundle-size / …) and a
  compact rule list grouped under each category, replacing the
  previous single-line counts. Verbose mode keeps the per-diagnostic
  listing.

## 0.1.0

### Minor Changes

- d71a6bf: feat(react-doctor): ship rules as an ESLint plugin (`react-doctor/eslint-plugin`)

  The same React Doctor rule set that powers the CLI scan and the
  `react-doctor/oxlint-plugin` export is now available as a first-class
  ESLint plugin. Drop it into your `eslint.config.js` flat config and
  diagnostics surface inline through whichever IDE / agent / pre-commit
  hook already speaks ESLint - no separate `react-doctor` invocation
  needed.

  ```js
  // eslint.config.js
  import reactDoctor from "react-doctor/eslint-plugin";

  export default [
    reactDoctor.configs.recommended,
    reactDoctor.configs.next, // composable framework presets
    reactDoctor.configs["react-native"],
    reactDoctor.configs["tanstack-start"],
    reactDoctor.configs["tanstack-query"],
    // reactDoctor.configs.all, // every rule at react-doctor's default severity
  ];
  ```

  The exported `recommended`, `next`, `react-native`, `tanstack-start`,
  `tanstack-query`, and `all` configs reuse the exact severity maps the
  react-doctor CLI emits to oxlint, so behavior stays in lock-step
  between engines. You can also cherry-pick individual rules under the
  `react-doctor/*` namespace.

  The visitor signatures inside each rule are already ESLint-compatible
  (`create(context) => visitors`); the new export wraps each rule with
  the ESLint-required `meta` (`type`, `docs.url`, `schema`) and exposes
  the plugin shape ESLint v9 flat configs expect. Closes
  [#143](https://github.com/millionco/react-doctor/issues/143).

- d71a6bf: feat(react-doctor): adopt the project's existing oxlint / eslint config and factor those rules into the score

  When a project has a JSON-format oxlint or eslint config (`.oxlintrc.json`
  or `.eslintrc.json`) at the scanned directory or any ancestor up to the
  nearest project boundary (`.git` directory or monorepo root),
  react-doctor now folds that config into the same scan via oxlint's
  `extends` field. The user's existing rules fire alongside the curated
  react-doctor rule set, and the resulting diagnostics count toward the
  0–100 health score - no separate `oxlint` / `eslint` invocation needed.

  **Behavior change on upgrade.** Projects with an existing
  `.oxlintrc.json` / `.eslintrc.json` will see new diagnostics flow into
  the score on first run; the score may drop. Set
  `"adoptExistingLintConfig": false` in `react-doctor.config.json` (or the
  `"reactDoctor"` key in `package.json`) to preserve the previous
  behavior. `customRulesOnly: true` also implies opt-out, since that mode
  runs only the `react-doctor/*` plugin.

  **Resilience.** If oxlint can't load the user's config (broken JSON,
  missing plugin, unknown rule name), react-doctor logs the reason on
  stderr and retries the scan once without `extends` so the score is
  still computed off the curated rule set instead of failing the whole
  lint pass.

  **Coverage broadened.** Diagnostics on `.ts` and `.js` files are now
  reported (previously the parser dropped everything that wasn't `.tsx`
  / `.jsx`). This affects react-doctor's own JS-performance / bundle-size
  rules in addition to adopted user rules.

  **Limitations.** Only JSON configs are picked up: oxlint's `extends`
  cannot evaluate JS or TS, so flat configs (`eslint.config.js`),
  `.eslintrc.{js,cjs}`, and `oxlint.config.ts` are silently skipped.
  Rule-level severities (`"rules": {...}`) flow through, but
  category-level enables (`"categories": {...}`) do not - react-doctor's
  local categories block always wins. Closes #143.

- d71a6bf: feat(react-doctor): add 11 new lint rules - 3 state / correctness, 8 design system

  **3 new state / correctness rules** (all `warn`):

  - `react-doctor/no-direct-state-mutation` - flags `state.foo = x` and
    in-place array mutators (`push` / `pop` / `shift` / `unshift` /
    `splice` / `sort` / `reverse` / `fill` / `copyWithin`) on `useState`
    values. Tracks shadowed names through nested function params and
    locals so a handler that re-binds the state name doesn't
    false-positive.
  - `react-doctor/no-set-state-in-render` - flags only **unconditional**
    top-level setter calls so the canonical
    `if (prev !== prop) setPrev(prop)` derive-from-props pattern stays
    clean.
  - `react-doctor/no-uncontrolled-input` - catches `<input value={…}>`
    without `onChange` / `readOnly`, `value` + `defaultValue` conflicts,
    and `useState()` flip-from-undefined. Bails on JSX spread props
    (`{...register(…)}`, Headless UI, Radix) where `onChange` may come
    from spread.

  **8 new design-system rules in `react-ui.ts`** (all `warn`):

  - `react-doctor/design-no-bold-heading` -
    `font-bold` / `font-extrabold` / `font-black` or inline
    `fontWeight ≥ 700` on `h1`–`h6`.
  - `react-doctor/design-no-redundant-padding-axes` - collapse
    `px-N py-N` → `p-N`.
  - `react-doctor/design-no-redundant-size-axes` - collapse `w-N h-N` →
    `size-N`.
  - `react-doctor/design-no-space-on-flex-children` - use `gap-*` over
    `space-*-*`.
  - `react-doctor/design-no-em-dash-in-jsx-text` - em dashes in JSX
    text.
  - `react-doctor/design-no-three-period-ellipsis` - `Loading...` →
    `Loading…`.
  - `react-doctor/design-no-default-tailwind-palette` -
    `indigo-*` / `gray-*` / `slate-*` reads as the Tailwind template
    default; reports every offending token in the className (not just
    the first).
  - `react-doctor/design-no-vague-button-label` - `OK` / `Continue` /
    `Submit` etc.; recurses into `<>…</>` fragment children.

  Each new rule has dedicated regression tests covering both the
  positive trigger and the false-positive cases above.

  **Other**

  - Hoists shared regex / token patterns into the appropriate
    `constants.ts` per AGENTS.md.

- d71a6bf: remove(react-doctor): drop browser entrypoints, browser CLI, and the
  `react-doctor-browser` workspace package

  **Removed package exports.** `react-doctor/browser` and
  `react-doctor/worker` are no longer published. Imports of either subpath
  will fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`. If you depended on the
  in-browser diagnostics pipeline (caller-supplied `projectFiles` map +
  `runOxlint` callback running oxlint in a Web Worker), pin
  `react-doctor@0.0.47` or vendor the relevant modules from the
  `archive/browser` git branch.

  **Removed CLI subcommand.** `react-doctor browser …` (`start`, `stop`,
  `status`, `snapshot`, `screenshot`, `playwright`) is gone. The
  long-running headless Chrome session, ARIA snapshot helpers, screenshot
  capture, and `--eval` Playwright harness are no longer available from
  the CLI.

  **Removed companion package.** The `react-doctor-browser` npm package
  (headless browser automation, CDP discovery, system Chrome launcher,
  cross-browser cookie extraction) has been removed from the workspace.
  The last published version remains installable on npm but will not
  receive further updates.

  **Why.** The browser surface area was unused inside the monorepo (the
  website does not import it) and added a heavy dependency footprint
  (`playwright`, `libsql`, etc.) for a public API with no known internal
  consumers. Removing it tightens what `react-doctor` is responsible for:
  the diagnostics CLI, the Node `react-doctor/api`, and the
  `react-doctor/eslint-plugin` / `react-doctor/oxlint-plugin` exports.

  The full removed source remains available on the `archive/browser`
  branch for anyone who wants to fork or vendor the modules.

### Patch Changes

- 2aebfa6: fix(react-doctor): support block comment forms of `react-doctor-disable-line` / `react-doctor-disable-next-line`

  The inline-suppression matcher previously only recognized line comments
  (`// react-doctor-disable-…`). Block comments - including the JSX form
  `{/* react-doctor-disable-next-line … */}`, which is the only suppression
  form legal directly inside JSX - were silently ignored, forcing users to
  write `{/* // react-doctor-disable-line … */}` as a workaround. Both forms
  now work, and either accepts a comma- or whitespace-separated rule list
  or no rule id (suppress every diagnostic on the targeted line). Closes #144.

- 2aebfa6: fix(react-doctor): stop flagging `useState` as `useRef` when state reaches render through `useMemo`, derived values, or context `value`

  `rerender-state-only-in-handlers` (the rule that suggests "use `useRef`
  because this state is never read in render") only checked whether the
  state name appeared by name in the component's `return` JSX. That
  heuristic produced loud false positives for ordinary patterns:

  - state filtered/derived through `useMemo` → JSX uses the memo result
  - state passed as the `value` of a React Context Provider
  - state combined with other variables into a rendered constant

  Following the bad hint and converting these to `useRef` silently broke
  apps because `ref.current = …` does not trigger a re-render - search
  results stopped updating, dialogs stayed open, and context consumers
  saw stale snapshots.

  The rule now performs a transitive "render-reachable" analysis on
  top-level component bindings. A `useState` is only flagged when neither
  the value itself nor anything derived from it (recursively) appears
  anywhere in the rendered JSX, including attribute values like
  `<Context value={…}>`, `style={…}`, `className={…}`, etc. Truly
  transient state (e.g. a scroll position only stored to be ignored)
  still fires. Closes #146.

- [#148](https://github.com/millionco/react-doctor/pull/148) ([`3f5c031`](https://github.com/millionco/react-doctor/commit/3f5c031)) - Add the (now-removed in 0.1.0) `react-doctor browser` CLI subcommand
  and 11 new lint rules: 3 state / correctness rules
  (`no-direct-state-mutation`, `no-set-state-in-render`,
  `no-uncontrolled-input`) and 8 design-system rules (see the
  dedicated bullet above).

- [#152](https://github.com/millionco/react-doctor/pull/152) ([`8f10098`](https://github.com/millionco/react-doctor/commit/8f10098)) - 4 new React 18→19 migration rules: pre-flight checks for the
  `forwardRef`-deprecation / new context API / new ref-callback
  cleanup / `use()` adoption migration paths.

- [#154](https://github.com/millionco/react-doctor/pull/154) ([`276ea2f`](https://github.com/millionco/react-doctor/commit/276ea2f)) - Add `prefer-use-sync-external-store` rule. Catches `useEffect`-based
  subscriptions that should be `useSyncExternalStore` (concurrent-mode
  safe, tearing-resistant).

- [#155](https://github.com/millionco/react-doctor/pull/155) ([`2240b1f`](https://github.com/millionco/react-doctor/commit/2240b1f)) - Add `no-event-trigger-state` rule. Flags state that is only ever
  written from an event handler and only read from the rendered JSX
  return - a frequent prop-derivation antipattern.

- [#156](https://github.com/millionco/react-doctor/pull/156) ([`4b92f50`](https://github.com/millionco/react-doctor/commit/4b92f50)) - Add `no-effect-chain` rule. Flags `useEffect` chains where one
  effect's setState triggers another effect, which is almost always a
  signal to collapse the chain into a derived value or event handler.

- [#157](https://github.com/millionco/react-doctor/pull/157) ([`0be99ad`](https://github.com/millionco/react-doctor/commit/0be99ad)) - Comprehensive useEffect analyzer: three new rules
  (`no-mutable-in-deps`, `no-mirror-prop-effect`, `effect-needs-cleanup`)
  plus shared dependency-tracking infrastructure.

- [#162](https://github.com/millionco/react-doctor/pull/162) ([`945138d`](https://github.com/millionco/react-doctor/commit/945138d)) - Gate `prefer-use-effect-event` behind React 19+ so the suggestion
  doesn't fire on React 18 projects (where `useEffectEvent` is not
  available).

- [#163](https://github.com/millionco/react-doctor/pull/163) ([`c20857e`](https://github.com/millionco/react-doctor/commit/c20857e)) - `no-effect-event-handler` honors empty-frame barriers in prop-stack
  lookups so callbacks hoisted out of effects don't inherit the
  surrounding effect classification.

- [#165](https://github.com/millionco/react-doctor/pull/165) ([`78db3b2`](https://github.com/millionco/react-doctor/commit/78db3b2)) - Multi-line JSX and stacked suppression comments, per-file rule
  overrides, and near-miss hints for misspelled rule ids.

- [#166](https://github.com/millionco/react-doctor/pull/166) ([`8745c34`](https://github.com/millionco/react-doctor/commit/8745c34)) - Suppression follow-ups: audit-mode handling, overrides-config
  validation, `--explain` working inside monorepos, JSX generics
  parsing, line-comment skip semantics, and a single-pass evaluator
  for the suppression matcher.

- [#167](https://github.com/millionco/react-doctor/pull/167) ([`d3e26d6`](https://github.com/millionco/react-doctor/commit/d3e26d6)) - Refactor: consolidate state-and-effects rule plumbing.

- [#169](https://github.com/millionco/react-doctor/pull/169) ([`50d08fd`](https://github.com/millionco/react-doctor/commit/50d08fd)) - AGENTS.md compliance pass on the state-and-effects rule directory.

- [#170](https://github.com/millionco/react-doctor/pull/170) ([`97cb1bb`](https://github.com/millionco/react-doctor/commit/97cb1bb)) - Collapse non-verbose CLI diagnostics to the top 3 rules so the
  default scan output stays scannable on large projects; `--verbose`
  restores the full listing.

- [#172](https://github.com/millionco/react-doctor/pull/172) ([`2a1b0ae`](https://github.com/millionco/react-doctor/commit/2a1b0ae)) - Tighten state-and-effects rules against false positives across the
  rules-of-hooks / handler-detection / render-reachable code paths.

- [#174](https://github.com/millionco/react-doctor/pull/174) ([`4fb4d27`](https://github.com/millionco/react-doctor/commit/4fb4d27)) - Forward `reactMajorVersion` through the programmatic `diagnose()`
  entry point so embedders get the same React-19 rule gating the CLI
  uses.

- [#177](https://github.com/millionco/react-doctor/pull/177) ([`01c38a7`](https://github.com/millionco/react-doctor/commit/01c38a7)) - Harden rules against prototype-pollution false positives and quiet
  the adopt-config noise introduced in `d71a6bf` when the user's
  config contains unknown rules.

## 0.0.47

### Patch Changes

- 6a0e6d6: chore(react-doctor): bump oxlint to ^1.62.0

  Pulls in oxlint v1.61.0 + v1.62.0 improvements (additional Vue rules,
  jest/vitest rule splits, autofix for prefer-template, no-unknown-property
  support for React 19's precedence prop, jsx-a11y/anchor-is-valid attribute
  settings, and various correctness fixes). The release-line breaking
  changes are internal Rust API only - oxlint's CLI and config schema
  are unchanged.

- dbf200d: fix(react-doctor): filter React Compiler rules to those the loaded `eslint-plugin-react-hooks` actually exports

  Follow-up to the #141 fix in 0.0.46. The peer range `^6 || ^7` allows
  v6.x of `eslint-plugin-react-hooks`, which doesn't expose the
  `void-use-memo` rule (added in v7). When a v6 user had React
  Compiler detected, oxlint failed with
  `Rule 'void-use-memo' not found in plugin 'react-hooks-js'`. The
  config now introspects the loaded plugin's `rules` map and only
  enables `react-hooks-js/*` entries that the installed version
  actually exports - so future rule additions or removals can no
  longer crash a scan.

## 0.0.46

### Patch Changes

- c13a8df: fix(react-doctor): skip React Compiler rules when `eslint-plugin-react-hooks` isn't installed

  When a project had React Compiler detected but the optional peer
  `eslint-plugin-react-hooks` was not installed, oxlint failed with
  `react-hooks-js not found` because the React Compiler rules were
  emitted into the config without the corresponding plugin entry.
  Gate `REACT_COMPILER_RULES` on successful plugin resolution so a
  missing optional peer silently skips them instead of crashing the
  scan (#141).

## 0.0.45

### Patch Changes

- 6b07924: `react-doctor install` now delegates skill installation to
  [`agent-install`](https://www.npmjs.com/package/agent-install) `0.0.4`,
  which natively models **54 supported coding agents** (up from the 8 we
  previously hand-rolled).

  Behavior changes:

  - **Detection** is now the union of CLI binaries on `$PATH` (the previous
    signal) and config dirs in `$HOME` (`~/.claude`, `~/.cursor`,
    `~/.codex`, `~/.factory`, `~/.pi`, etc.). This catches agents the user
    has run at least once even if the CLI is no longer on `$PATH`, and vice
    versa.
  - **All 8 originally documented agents stay supported**: Claude Code,
    Codex, Cursor, Factory Droid, Gemini CLI, GitHub Copilot, OpenCode, Pi.
  - **46 newly supported agents** via upstream `agent-install@0.0.4`:
    Goose, Windsurf, Roo Code, Cline, Kilo Code, Warp, Replit, OpenHands,
    Qwen Code, Continue, Aider Desk, Augment, Cortex, Devin, Junie, Kiro
    CLI, Crush, Mux, Pochi, Qoder, Trae, Zencoder, and many more.
  - **Bug fix**: malformed `SKILL.md` frontmatter now surfaces as an error
    instead of a silent "installed for ..." success with zero files
    written. Build-time validation in `vite.config.ts` also catches this
    before publish.

## 0.0.44

### Patch Changes

- [`57467cd`](https://github.com/millionco/react-doctor/commit/57467cd) - Patch follow-up to the 0.0.43 ignore-respecting refactor: misc
  rough edges in the new ignore-pattern collector and inline-disable
  matcher.

## 0.0.43

### Patch Changes

- **Respect existing eslint / oxlint / prettier ignores by default.** React Doctor now honors `.gitignore`, `.eslintignore`, `.oxlintignore`, `.prettierignore`, and `.gitattributes` `linguist-vendored` / `linguist-generated` annotations, plus inline `// eslint-disable*` and `// oxlint-disable*` comments. Previously inline disable comments were neutralized so react-doctor saw through every prior suppression - this surprised users who had `eslint-disable` in place for legitimate reasons. **Behavior change:** existing users may see fewer findings (previously-suppressed code is now correctly suppressed). To restore the old "audit everything" behavior, set `"respectInlineDisables": false` in `react-doctor.config.json` or pass `--no-respect-inline-disables` on the CLI.
- **Internals:** the ignore-pattern collector now writes a single combined `--ignore-path` file rather than passing N `--ignore-pattern` args; this removes a `baseArgs`-length pressure point that could shrink batch sizes on large diffs. Boolean config fields (`lint`, `deadCode`, `verbose`, `customRulesOnly`, `share`, `respectInlineDisables`) are now coerced from the common `"true"` / `"false"` JSON-string typo at config-load time, with a warning. The `parseOxlintOutput` "no files to lint" workaround is now locale-agnostic (it skips any noise before the first `{`). The non-git audit-mode fallback walks the project tree directly instead of silently no-op'ing when `git grep` isn't available. New regression suite covers all of the above end-to-end.

## 0.0.42

### Patch Changes

- 79fb877: Fix `Dead code detection failed (non-fatal, skipping)` (#135). The plugin-failure detector now walks the error cause chain, matches Windows-style paths, plugin configs without a leading directory, and parser errors, so knip plugin loading errors are recovered from in more environments. The retry loop also now surfaces the original knip error after exhausting attempts (previously could throw a generic `Unreachable` error) and only disables knip plugin keys it actually recognizes. Dead-code and lint failures are now reported with the full cause chain instead of a single wrapped `Error loading …` line.
- 391b751: Fix knip step ignoring workspace-local config in monorepos (#136). When a workspace owns its own knip config (`knip.json`, `knip.jsonc`, `knip.ts`, etc.), `runKnip` now runs knip with `cwd = workspaceDirectory` so the config is discovered, instead of running from the monorepo root with `--workspace` and silently falling back to knip's defaults - which mass-flagged every file as `Unused file` for setups like TanStack Start whose entry layout doesn't match the defaults. Behavior for monorepos with a root-level `knip.json` containing a `workspaces` mapping is unchanged.

## 0.0.41

### Patch Changes

- [`1fdc9a0`](https://github.com/millionco/react-doctor/commit/1fdc9a0) - Patch follow-up to the 0.0.39 browser-entrypoint work: misc
  bundling fixes for the now-removed `react-doctor/browser` and
  `react-doctor/worker` subpath exports.

## 0.0.40

### Patch Changes

- [`874f7bc`](https://github.com/millionco/react-doctor/commit/874f7bc) - Publishing-pipeline retry of 0.0.39 (no code delta).

## 0.0.39

### Patch Changes

- [#134](https://github.com/millionco/react-doctor/pull/134) ([`7da4ce4`](https://github.com/millionco/react-doctor/commit/7da4ce4)) - Fix `TypeError: issues.files is not iterable` crash during dead-code
  detection. Knip 6.x returns `issues.files` as an `IssueRecords`
  object instead of a `Set<string>`. The dead-code pass now handles
  both shapes (and arrays) defensively.

- [`5238e7b`](https://github.com/millionco/react-doctor/commit/5238e7b) / [`061a794`](https://github.com/millionco/react-doctor/commit/061a794) - Add the `react-doctor/browser` entrypoint and a `diagnoseBrowser` /
  `processBrowserDiagnostics` API so the website's in-browser
  demo can run the same scoring + rule pipeline as the CLI without
  shelling out. Shared diagnose helpers and the browser scorer are
  extracted so bundles can omit the proxy-fetch path. (The browser
  surface was later removed in 0.1.0 - see that section.)

- [`b5519b6`](https://github.com/millionco/react-doctor/commit/b5519b6) - Inject the browser scorer at build time so the bundled
  `react-doctor/browser` output omits the proxy-fetch / Node-only score
  path.

## 0.0.38

### Patch Changes

- [`8b0485a`](https://github.com/millionco/react-doctor/commit/8b0485a) - GitHub Action improvements (input validation + step output cleanups),
  clickable file paths in CLI diagnostic output (terminal hyperlinks
  via OSC-8), and a website hydration fix.

- [`bb5188f`](https://github.com/millionco/react-doctor/commit/bb5188f) - Document every config option supported by `react-doctor.config.json`
  in the README.

- [`100731c`](https://github.com/millionco/react-doctor/commit/100731c) - `install-skill` and `detect-agents` formatting fixes so CI's
  `format:check` step stays green.

## 0.0.37

### Patch Changes

- [`f1bd776`](https://github.com/millionco/react-doctor/commit/f1bd776) - Republish 0.0.36 after a botched skill payload - the
  `install-skill` SKILL.md frontmatter was malformed and the prior
  publish shipped an unusable skill. No code delta vs 0.0.36 beyond
  the SKILL.md regeneration.

## 0.0.36

### Patch Changes

- [#131](https://github.com/millionco/react-doctor/pull/131) ([`ff5b637`](https://github.com/millionco/react-doctor/commit/ff5b637)) - Frontend design-quality rules (initial cut of the design-system
  rule family - bold headings, redundant padding/size axes, vague
  button labels, etc.). Expanded substantially in 0.1.0.

- [`074f854`](https://github.com/millionco/react-doctor/commit/074f854) - Add the `react-doctor install` subcommand that installs the
  React Doctor SKILL.md into the user's configured coding agents.

## 0.0.35

### Patch Changes

- [`7136aa5`](https://github.com/millionco/react-doctor/commit/7136aa5) - Republish 0.0.34 after a packaging hiccup; no code delta.

## 0.0.34

### Patch Changes

- [#124](https://github.com/millionco/react-doctor/pull/124) ([`0eb635a`](https://github.com/millionco/react-doctor/commit/0eb635a)) - Add TanStack Start rule family (router conventions, server-function
  hygiene, `useServerFn` adoption hints).

- [#129](https://github.com/millionco/react-doctor/pull/129) ([`47105e9`](https://github.com/millionco/react-doctor/commit/47105e9)) - Fix false positives for Next.js redirect guidance and React Compiler
  detection.

## 0.0.33

### Patch Changes

- [`87d4b86`](https://github.com/millionco/react-doctor/commit/87d4b86) - Republish 0.0.32 after a packaging hiccup; no code delta.

## 0.0.32

### Patch Changes

- [#120](https://github.com/millionco/react-doctor/pull/120) ([`10bd788`](https://github.com/millionco/react-doctor/commit/10bd788)) - Address multiple GitHub issues (#117, #113, #119, #106): assorted
  rule false-positive fixes, CLI option polish, and detection
  hardening.

- [#122](https://github.com/millionco/react-doctor/pull/122) ([`901fce5`](https://github.com/millionco/react-doctor/commit/901fce5)) - Restrict setter detection to direct `Identifier` callees so dynamic
  / member-expression accessors no longer count as setter invocations.

## 0.0.31

### Patch Changes

- [#108](https://github.com/millionco/react-doctor/pull/108) ([`1aef45a`](https://github.com/millionco/react-doctor/commit/1aef45a)) - Resolve 7 GitHub issues across catalog resolution, file-ignore
  semantics, CLI ergonomics, React Native detection, Next.js
  detection, the `--offline` flag, and monorepo discovery.

- [#110](https://github.com/millionco/react-doctor/pull/110) ([`720f421`](https://github.com/millionco/react-doctor/commit/720f421)) - Apply `ignore.files` as a pre-filter so ignored files are skipped
  before linting starts (previously they were linted then filtered).

## 0.0.30

### Patch Changes

- [`c405f4a`](https://github.com/millionco/react-doctor/commit/c405f4a) - Resolve multiple GitHub issues (#71, #72, #76, #77, #83, #84, #86,
  #87, #89, #92, #93, #94): broad rule false-positive sweep across
  detection, scoring, and rule output formatting.

- [`97b21f1`](https://github.com/millionco/react-doctor/commit/97b21f1) - Replace `fs.existsSync` with the shared `isFile` utility for
  consistent file checks across the codebase.

## 0.0.29

### Patch Changes

- [#63](https://github.com/millionco/react-doctor/pull/63) ([`9f51b9d`](https://github.com/millionco/react-doctor/commit/9f51b9d)) - GitHub Action: add a `diff` input so the action can scan only files
  changed in the PR, plus optional PR-comment posting from the action
  step.

- [#64](https://github.com/millionco/react-doctor/pull/64) ([`79af7ca`](https://github.com/millionco/react-doctor/commit/79af7ca)) - Detect Expo and React Native and enable the RN-specific rule
  family when a project targets them.

- [#68](https://github.com/millionco/react-doctor/pull/68) ([`1947859`](https://github.com/millionco/react-doctor/commit/1947859)) - Rule / detection false-positive fixes (issue rollup).

## 0.0.28

### Patch Changes

- [`bd949cc`](https://github.com/millionco/react-doctor/commit/bd949cc) - Bump the Node version requirement, enhance the linting process with
  improved error handling, and tighten the CI matrix.

## 0.0.27

### Patch Changes

- [`370ea4c`](https://github.com/millionco/react-doctor/commit/370ea4c) - Refactor CLI option handling and improve automated-environment
  detection (CI / agent contexts).

- [`051a02c`](https://github.com/millionco/react-doctor/commit/051a02c) - Score-calculation refactor: extract shared constants and add the
  proxy-fetch fallback used by the in-browser scorer.

- [`bf21a87`](https://github.com/millionco/react-doctor/commit/bf21a87) - Fix `--fix` deeplink rendering issues introduced when the install
  prompt was integrated into the CLI workflow.

## 0.0.26

### Patch Changes

- [`7716d6c`](https://github.com/millionco/react-doctor/commit/7716d6c) - Integrate the SKILL.md installation prompt directly into the CLI
  workflow so first-run users get the skill installed without a
  separate command.

## 0.0.25

### Patch Changes

- [#44](https://github.com/millionco/react-doctor/pull/44) ([`dcf4276`](https://github.com/millionco/react-doctor/commit/dcf4276)) - Remove the silent global install introduced in 0.0.9; the CLI no
  longer auto-installs itself globally on first run. Resolves
  [#43](https://github.com/millionco/react-doctor/issues/43).

- [`7e20da1`](https://github.com/millionco/react-doctor/commit/7e20da1) - Refactor the diagnostic payload structure used by the
  score-estimation API and tighten its validation.

- [`da83168`](https://github.com/millionco/react-doctor/commit/da83168) - Enhance the React Doctor skill installation script with detailed
  usage instructions and support for multiple platforms.

## 0.0.24

### Patch Changes

- [#33](https://github.com/millionco/react-doctor/pull/33) ([`c2b687a`](https://github.com/millionco/react-doctor/commit/c2b687a)) - Detect React Compiler in Expo projects.

- [#37](https://github.com/millionco/react-doctor/pull/37) ([`7f49833`](https://github.com/millionco/react-doctor/commit/7f49833)) - Chore: add node.js to leaderboard.

## 0.0.23

### Patch Changes

- [`c05f4b0`](https://github.com/millionco/react-doctor/commit/c05f4b0) / [`b33976c`](https://github.com/millionco/react-doctor/commit/b33976c) - Patch sweep - assorted rule and CLI false-positive fixes.

## 0.0.22

### Patch Changes

- [`84bb6d5`](https://github.com/millionco/react-doctor/commit/84bb6d5) / [`61406e0`](https://github.com/millionco/react-doctor/commit/61406e0) / [`1b07fa2`](https://github.com/millionco/react-doctor/commit/1b07fa2) / [`0299fc4`](https://github.com/millionco/react-doctor/commit/0299fc4) - Patch sweep - rule false-positive fixes and formatting follow-ups.

## 0.0.21

### Patch Changes

- [`73da9e2`](https://github.com/millionco/react-doctor/commit/73da9e2) - Add the `--offline` flag so the CLI skips network calls (telemetry,
  the leaderboard upload step) for users behind firewalls or in
  air-gapped CI.

## 0.0.20

### Patch Changes

- [`45a3d33`](https://github.com/millionco/react-doctor/commit/45a3d33) / [`d90a60d`](https://github.com/millionco/react-doctor/commit/d90a60d) / [`b2d0b64`](https://github.com/millionco/react-doctor/commit/b2d0b64) - Surface stderr from `oxlint` / `knip` invocations so failures
  produce diagnosable error messages instead of a silent non-zero
  exit. Also updates CLI option docs.

## 0.0.19

### Patch Changes

- [`b8cc03a`](https://github.com/millionco/react-doctor/commit/b8cc03a) / [`2d2f7a1`](https://github.com/millionco/react-doctor/commit/2d2f7a1) - Update CLI options, enhance configuration documentation, and
  miscellaneous fixes.

## 0.0.18

### Patch Changes

- [#17](https://github.com/millionco/react-doctor/pull/17) ([`64d837b`](https://github.com/millionco/react-doctor/commit/64d837b)) - Add `typescript` as a direct dependency to resolve the knip peer
  requirement; previously users without TypeScript installed got a
  warning on every scan.

## 0.0.17

### Patch Changes

- [`5c2119b`](https://github.com/millionco/react-doctor/commit/5c2119b) / [`116d6cd`](https://github.com/millionco/react-doctor/commit/116d6cd) - Enhance error handling in dead-code detection so a knip failure no
  longer drops the rest of the scan output.

## 0.0.16

### Patch Changes

- [`06fb14e`](https://github.com/millionco/react-doctor/commit/06fb14e) - Improve error handling in the linting and dead-code analysis paths
  so failures log a useful message instead of a stack trace.

- [`595ca55`](https://github.com/millionco/react-doctor/commit/595ca55) - Remove the video package from `main` (kept on a separate branch for
  asset generation).

## 0.0.15

### Patch Changes

- [`e8cfef0`](https://github.com/millionco/react-doctor/commit/e8cfef0) / [`1410650`](https://github.com/millionco/react-doctor/commit/1410650) - Update `react-doctor` package configuration / constants and refresh
  the README with usage docs for the published node API.

## 0.0.14

### Patch Changes

- [`90ffa0a`](https://github.com/millionco/react-doctor/commit/90ffa0a) - Add `llms.txt` so models discovering the package via the npm
  registry can find structured docs.

- [`e218d63`](https://github.com/millionco/react-doctor/commit/e218d63) - Format the leaderboard data files to satisfy CI `format:check`.

## 0.0.13

### Patch Changes

- [#11](https://github.com/millionco/react-doctor/pull/11) ([`2d2f779`](https://github.com/millionco/react-doctor/commit/2d2f779)) - React Doctor branding refresh: theme-aware README logo + asset
  refresh. Reverted in [`28d820a`](https://github.com/millionco/react-doctor/commit/28d820a) when the assets failed to render
  correctly on npm.

- [#12](https://github.com/millionco/react-doctor/pull/12) ([`5fc130d`](https://github.com/millionco/react-doctor/commit/5fc130d)) - Fix the favicon badge ring cutout.

- [#14](https://github.com/millionco/react-doctor/pull/14) ([`67bad8f`](https://github.com/millionco/react-doctor/commit/67bad8f)) - Set the Twitter image to the brand banner.

## 0.0.12

### Patch Changes

- [`b200689`](https://github.com/millionco/react-doctor/commit/b200689) / [`4519747`](https://github.com/millionco/react-doctor/commit/4519747) / [`7f0b4d2`](https://github.com/millionco/react-doctor/commit/7f0b4d2) / [`6d1ae5e`](https://github.com/millionco/react-doctor/commit/6d1ae5e) / [`5688c1f`](https://github.com/millionco/react-doctor/commit/5688c1f) / [`6dd481a`](https://github.com/millionco/react-doctor/commit/6dd481a) / [`ce8437e`](https://github.com/millionco/react-doctor/commit/ce8437e) - Iteration sweep on detection / output formatting / README copy
  during the pre-1.0 stabilization push.

## 0.0.11

### Patch Changes

- [`db319d0`](https://github.com/millionco/react-doctor/commit/db319d0) / [`358750a`](https://github.com/millionco/react-doctor/commit/358750a) - Environment-variable handling fix: thread the documented
  `REACT_DOCTOR_*` env vars through the score-estimation API call so
  CI overrides actually take effect.

## 0.0.10

### Patch Changes

- [`e5ef934`](https://github.com/millionco/react-doctor/commit/e5ef934) - "Almost ready" milestone - the rule pipeline + scoring + CLI surface
  are end-to-end functional for the first time. No discrete commits
  between 0.0.9 and 0.0.10 beyond the version bump itself.

## 0.0.9

### Patch Changes

- [#2](https://github.com/millionco/react-doctor/pull/2) ([`1ae6094`](https://github.com/millionco/react-doctor/commit/1ae6094)) - Improve the `--prompt` clipboard output emitted for agent fixes
  (Ami-style copy block formatting).

- [#3](https://github.com/millionco/react-doctor/pull/3) ([`f664ca2`](https://github.com/millionco/react-doctor/commit/f664ca2)) - Fix the multiselect `a`-key select-all behavior in the interactive
  CLI prompt.

- [#4](https://github.com/millionco/react-doctor/pull/4) ([`940e82a`](https://github.com/millionco/react-doctor/commit/940e82a)) - Indent multi-line diagnostic help output in the CLI scan summary.

- [#5](https://github.com/millionco/react-doctor/pull/5) ([`00f21ec`](https://github.com/millionco/react-doctor/commit/00f21ec)) - Color diagnostic counts by severity in the CLI summary.

- [#6](https://github.com/millionco/react-doctor/pull/6) ([`c55edc9`](https://github.com/millionco/react-doctor/commit/c55edc9)) - Add severity icons to the summary counts.

- [#7](https://github.com/millionco/react-doctor/pull/7) ([`8894a54`](https://github.com/millionco/react-doctor/commit/8894a54)) - Frame the summary footer output (boxed border around the final
  score line).

- [#9](https://github.com/millionco/react-doctor/pull/9) ([`a66c977`](https://github.com/millionco/react-doctor/commit/a66c977)) - Move the website video overlays to a bottom-gradient layout and
  darken them.

- [`b5ea69b`](https://github.com/millionco/react-doctor/commit/b5ea69b) - Add the GitHub Action for CI integration and fix monorepo scanning
  inside CI environments.

- [`578e75a`](https://github.com/millionco/react-doctor/commit/578e75a) - Auto-install globally in the background when run via `npx`. (Later
  removed in 0.0.25 / #44 because it surprised users.)

- [`bde1167`](https://github.com/millionco/react-doctor/commit/bde1167) - Add the video package and Ami skills for marketing-asset
  generation.

## 0.0.8

### Patch Changes

- [`19fa34b`](https://github.com/millionco/react-doctor/commit/19fa34b) - Resolve a merge conflict in `cli.ts` introduced in 0.0.7.

- [`eef87e0`](https://github.com/millionco/react-doctor/commit/eef87e0) - Use a single deeplink for `--fix` instead of the two-step deeplink

  - sleep dance.

- [`9cf691d`](https://github.com/millionco/react-doctor/commit/9cf691d) / [`21c0d61`](https://github.com/millionco/react-doctor/commit/21c0d61) - Skill install prompt copy refresh and README cleanup (remove the
  rules table, promote `install` above `options`).

## 0.0.7

### Patch Changes

- [`2ae9b87`](https://github.com/millionco/react-doctor/commit/2ae9b87) - Fix the `--fix` deeplink to open the project with the correct cwd
  and autosend the prompt.

## 0.0.6

### Patch Changes

- [`f9157c7`](https://github.com/millionco/react-doctor/commit/f9157c7) - Add the `no-side-effect-in-get-handler` rule and export the oxlint
  plugin as a standalone entrypoint.

- [`9965871`](https://github.com/millionco/react-doctor/commit/9965871) / [`80d676e`](https://github.com/millionco/react-doctor/commit/80d676e) - Add the website with the animated CLI terminal landing page, and
  update the README with consumer-friendly docs.

- [`8379064`](https://github.com/millionco/react-doctor/commit/8379064) / [`de1cbd4`](https://github.com/millionco/react-doctor/commit/de1cbd4) - Add `fix` and `install-ami` commands that deeplink into Ami for
  automated rule application.

- [`330afc2`](https://github.com/millionco/react-doctor/commit/330afc2) / [`7aa7b3f`](https://github.com/millionco/react-doctor/commit/7aa7b3f) / [`05d2f79`](https://github.com/millionco/react-doctor/commit/05d2f79) / [`4dfaeab`](https://github.com/millionco/react-doctor/commit/4dfaeab) - Add ASCII doctor face / box branding to the CLI score output and
  the website terminal.

- [`b1f1abc`](https://github.com/millionco/react-doctor/commit/b1f1abc) - Add the CI workflow for e2e tests, lint, and format.

- [`4b481c8`](https://github.com/millionco/react-doctor/commit/4b481c8) - Add the React Doctor skill and the install prompt on first run.

## 0.0.5

### Patch Changes

- [`ccf404a`](https://github.com/millionco/react-doctor/commit/ccf404a) - Gracefully handle failures in `oxlint`, the reduced-motion check,
  and summary-file writing so a single subsystem can't take down the
  scan.

- [`f1407d7`](https://github.com/millionco/react-doctor/commit/f1407d7) - Gracefully handle knip failures on non-React config files.

- Project scoring (the 0–100 health score) lands in this release.

## 0.0.4

### Patch Changes

- [`2d9a69b`](https://github.com/millionco/react-doctor/commit/2d9a69b) - Add actionable help text, animation rules, per-rule summary files,
  and strengthen the framework / dependency detection.

- [`327c076`](https://github.com/millionco/react-doctor/commit/327c076) - Move the website source into `packages/website`.

## 0.0.3

### Patch Changes

- [`680e7c4`](https://github.com/millionco/react-doctor/commit/680e7c4) - Reduce default scan noisiness - tighter default rule severity
  thresholds for the first user-facing prerelease.

## 0.0.2

### Patch Changes

- [`a8770b7`](https://github.com/millionco/react-doctor/commit/a8770b7) - Add CLI scaffolding with the initial oxlint integration: scan
  command, oxlint runner, diagnostic-collection pipeline.

## 0.0.1

### Patch Changes

- [`f50426b`](https://github.com/millionco/react-doctor/commit/f50426b) - Initial publish - empty package scaffold to claim the npm name.
