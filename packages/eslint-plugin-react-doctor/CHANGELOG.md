# eslint-plugin-react-doctor

## 0.9.24

### Patch Changes

- [#2134](https://github.com/millionco/react-doctor/pull/2134) [`da13d04`](https://github.com/millionco/react-doctor/commit/da13d04d0b2fae94d39d824f034cc33b471d501b) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify state mutation guidance for nested records and updates that reuse the same state value.

- [#2272](https://github.com/millionco/react-doctor/pull/2272) [`556dbb3`](https://github.com/millionco/react-doctor/commit/556dbb3e02e94a4a76bfa886855bca7aaeff3e4f) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a match already proven by a supported ancestor finder when the immediately following declaration extracts it only in the result's truthy ternary branch. Support a read-only string snapshot in a closed two-statement predicate when both matches use equivalent regex literals. Preserve warnings for uncertain providers, mismatched patterns and paths, and intervening mutations.

- [#2546](https://github.com/millionco/react-doctor/pull/2546) [`257f349`](https://github.com/millionco/react-doctor/commit/257f34977150a23f4f78bb3a9a022e4e6b8d7829) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize direct Boolean conversion of parent configuration without treating the stock conversion function as child-owned data. Preserve warnings for child state, derived values, shadowed conversions, and reassigned bindings.

- [#2444](https://github.com/millionco/react-doctor/pull/2444) [`b6ba66e`](https://github.com/millionco/react-doctor/commit/b6ba66ef427bf81995555e380eeba679f8b5d305) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid incorrect array index key warnings for guarded string splits rendered as stateless text leaves.

- [#2362](https://github.com/millionco/react-doctor/pull/2362) [`17d8ee9`](https://github.com/millionco/react-doctor/commit/17d8ee9724641fd0987aa44f980a51eee2eae065) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve array iteration chains whose later callback needs the completed intermediate array.

- [#2262](https://github.com/millionco/react-doctor/pull/2262) [`6c88a6b`](https://github.com/millionco/react-doctor/commit/6c88a6b4b377f8df76a2bcc886b980c3d5507235) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify button-has-type advice for curated scans and upstream plugin mode without changing which buttons are reported.

- [#2105](https://github.com/millionco/react-doctor/pull/2105) [`5ab931d`](https://github.com/millionco/react-doctor/commit/5ab931d586c32a952ad688d511b1833715ebf3b8) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a closed canonical Shopify SDK validation result gate before webhook body dispatch. Unsupported providers, mutable request or result carriers, and unguarded failure paths retain the existing warning.

  Bound repeated readonly-reference and request-header proofs while rechecking provider file contents on every scan.

- [#2693](https://github.com/millionco/react-doctor/pull/2693) [`cf96c0e`](https://github.com/millionco/react-doctor/commit/cf96c0e2b7fa0cbc35d1956084ec7dede38a5ce4) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize cleanup that removes the same callback from a locally owned Cesium Event.

- [#2649](https://github.com/millionco/react-doctor/pull/2649) [`d8fc780`](https://github.com/millionco/react-doctor/commit/d8fc7809b1eeefd8c9b1d5470331b9445f581d42) Thanks [@aidenybai](https://github.com/aidenybai)! - Explain that retained callbacks can leave resources active when cleanup misses a registration, even when the component already has a teardown path.

- [#2416](https://github.com/millionco/react-doctor/pull/2416) [`b722efc`](https://github.com/millionco/react-doctor/commit/b722efc36a73bc9b9422b2808e222e26c5121253) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify when the no-flush-sync rule recommends a transition and when synchronous third-party integration still needs flushSync.

- [#1974](https://github.com/millionco/react-doctor/pull/1974) [`7309d70`](https://github.com/millionco/react-doctor/commit/7309d70bf2b9536f987673dd5f435ac1127d97e2) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid inferring parent state updates from setter-named object methods in custom hooks.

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

- [#2298](https://github.com/millionco/react-doctor/pull/2298) [`dbfab57`](https://github.com/millionco/react-doctor/commit/dbfab574e5d91cbaacf65ee89a1a0ecbe4f96810) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve accumulator-spread diagnostics for frozen imports when destructuring assignments, loop targets, or statically selected legacy accessors can replace native collection methods. Keep the bounded-source exception for passive destructuring reads.

- [#2290](https://github.com/millionco/react-doctor/pull/2290) [`7070d80`](https://github.com/millionco/react-doctor/commit/7070d80aa2e18b260b63cce129df5945ac1ecd42) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid redundant missing-root dependency warnings when direct numeric slot reads have matching dependency entries, while retaining complex-expression advice and warnings for unsupported accesses.

- [#2270](https://github.com/millionco/react-doctor/pull/2270) [`9413f2d`](https://github.com/millionco/react-doctor/commit/9413f2dccfb2c26cd6f47e17aca670aef7c9c632) Thanks [@aidenybai](https://github.com/aidenybai)! - Allow function components to forward event-handler props through any props parameter name.
  Avoid repeated analysis when a component forwards many event-handler props.

  Keep handler naming warnings when destructuring or loop targets replace those event-handler properties.

  Keep warnings when a component declaration's own name is called, passed elsewhere, or reassigned.

  Cache binding-symbol lookups within each file to avoid repeated module scans when checking many components.

- [#2271](https://github.com/millionco/react-doctor/pull/2271) [`fd71f6f`](https://github.com/millionco/react-doctor/commit/fd71f6f5677273b553d6d26ebd2a8aad912ba0f2) Thanks [@aidenybai](https://github.com/aidenybai)! - Explain nested callback Hook violations with top-level placement guidance instead of claiming the callback changes Hook order. Use a neutral Rules of Hooks title while preserving existing detection and conditional-order advice.

- [#2349](https://github.com/millionco/react-doctor/pull/2349) [`2f08bec`](https://github.com/millionco/react-doctor/commit/2f08bec370f16ddc24715bcca8eb7c3ef300afc0) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid deferred-effect state warnings when native scheduling APIs or Promise capabilities escape through containers, returned values, mutable aliases, or constructor arguments and can be replaced with synchronous implementations.

  Preserve native continuation detection after direct name and length metadata reads while continuing to reject modified or escaping scheduling capabilities.

- [#2359](https://github.com/millionco/react-doctor/pull/2359) [`e1c9dab`](https://github.com/millionco/react-doctor/commit/e1c9dab651ca8af59c37848787fa58059e813a4b) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid warning when a fresh ReactDOM root synchronously renders a precomputed node or primitive literal during private setup. Keep warnings for inline JSX, uncertain callers, reused or escaped roots, provider mutations, and unrelated callback work.

- [#2298](https://github.com/millionco/react-doctor/pull/2298) [`dbfab57`](https://github.com/millionco/react-doctor/commit/dbfab574e5d91cbaacf65ee89a1a0ecbe4f96810) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid accumulator-spread warnings for direct imports of frozen finite array and object literals. Keep warnings for mutable, unresolved, re-exported, and escaped values, and invalidate cached results when an imported provider changes.

- [#2448](https://github.com/millionco/react-doctor/pull/2448) [`190b5b6`](https://github.com/millionco/react-doctor/commit/190b5b69d1acd304976aab09f5ad8d86274310ef) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid effect-needs-cleanup false positives for cancellation-guarded async listener registration and guarded reconnect intervals released through local cleanup helpers. Preserve diagnostics when cancellation, registration identity, handle ownership, or cleanup coverage is incomplete.

- [#2363](https://github.com/millionco/react-doctor/pull/2363) [`37371f2`](https://github.com/millionco/react-doctor/commit/37371f2c85d1f85675e5dd2e519f9901cb425bb2) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid index-key warnings when an immutable captured key is proved non-null inside a branch. Keep warnings for reachable index fallbacks, nullable guards, mutable or shadowed values, and keys that remain index-derived.

- [#2402](https://github.com/millionco/react-doctor/pull/2402) [`ddf8c7b`](https://github.com/millionco/react-doctor/commit/ddf8c7b4e056775fc41f510b685b4fe4d17ee341) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid server-render browser-global warnings for private handlers used only as native button click callbacks.

- [#2305](https://github.com/millionco/react-doctor/pull/2305) [`2dfb5ea`](https://github.com/millionco/react-doctor/commit/2dfb5ea9c955ecc86643d496492decb2b7ef6121) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify the `no-img-without-dimensions` title and diagnostic message to describe a potentially incomplete size reservation, including images that specify only one dimension or an aspect ratio without a definite axis.

- [#2084](https://github.com/millionco/react-doctor/pull/2084) [`7a7226f`](https://github.com/millionco/react-doctor/commit/7a7226f215411ef0df86735be3d84acb08ac836f) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve native Image for readonly imported maps of static bundled assets in Expo projects.

  Keep erased bindings from hiding runtime provider writes and reuse immutable export and map proofs for repeated image references.

- [#2387](https://github.com/millionco/react-doctor/pull/2387) [`a2289de`](https://github.com/millionco/react-doctor/commit/a2289de773f6d0acc0b569448ca4498aa85c515f) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep supported inline Next.js Server Action declarations out of module-scope helper advice.

- [#2393](https://github.com/millionco/react-doctor/pull/2393) [`eba6b5f`](https://github.com/millionco/react-doctor/commit/eba6b5f774701d9dcb51ac42fbbc0f16087f79a3) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix a false positive in `only-export-components` for named default components with TypeScript overload signatures.

- [#2717](https://github.com/millionco/react-doctor/pull/2717) [`464089c`](https://github.com/millionco/react-doctor/commit/464089c946da259c1361b6fa2bcc8687c16eb9ac) Thanks [@aidenybai](https://github.com/aidenybai)! - Resolve the actual bindings in `no-mutable-in-deps` so local values that share a browser global or React ref name do not trigger the rule.

  Respect lexical shadowing in `no-effect-event-in-deps` so a regular callback can share an Effect Event's name without inheriting its diagnostic.

- [#2047](https://github.com/millionco/react-doctor/pull/2047) [`4d6dc59`](https://github.com/millionco/react-doctor/commit/4d6dc59e79236307406be73924af0846782e1e65) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize literal children props as label text on self-closing native buttons.

- [#2296](https://github.com/millionco/react-doctor/pull/2296) [`6822806`](https://github.com/millionco/react-doctor/commit/68228068fcce5af5ee8d511f2876fcb05569cb6c) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid decorative pulse warnings for explicitly labeled native indeterminate progress indicators in ordinary HTML contexts. Preserve warnings when values, attributes, or surrounding JSX leave those semantics uncertain.

- [#2381](https://github.com/millionco/react-doctor/pull/2381) [`faf4db6`](https://github.com/millionco/react-doctor/commit/faf4db65e4bdcb18326501dc1597d9d4c91d8ed2) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize native Node timer imports and their matching cleanup in React effects.

- [#2331](https://github.com/millionco/react-doctor/pull/2331) [`9603f65`](https://github.com/millionco/react-doctor/commit/9603f65a8e147a588388810f5a1c84c58cea78e1) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid reporting unrelated registration callbacks as external store listeners when only the first argument is registered.

  Preserve module-store detection when a listener collection receiver uses a TypeScript assertion or non-null assertion.

- [#2048](https://github.com/millionco/react-doctor/pull/2048) [`38a3c97`](https://github.com/millionco/react-doctor/commit/38a3c976aa4705dfef4c537d4f25aa1d42c70ac8) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating opaque imported function results as parent callback props solely because their arguments depend on props.

- [#2542](https://github.com/millionco/react-doctor/pull/2542) [`865bc78`](https://github.com/millionco/react-doctor/commit/865bc78b2a9efd6092ecc854bbb1c6fb9fa6b79b) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize ref-owned object URLs revoked behind a direct native availability check when React registers disposal before setup allocates the URL. Preserve warnings when revocation can be skipped or the setup lifetime is uncertain.

- [#2168](https://github.com/millionco/react-doctor/pull/2168) [`97e8627`](https://github.com/millionco/react-doctor/commit/97e8627d66d124ef809425f32ba0d8b61573b32d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize listeners released by guarded destruction of an owned Splide instance in a React class lifecycle. Keep reporting when cleanup is missing or ownership and lifecycle calls cannot be established.

- [#2334](https://github.com/millionco/react-doctor/pull/2334) [`731b1fc`](https://github.com/millionco/react-doctor/commit/731b1fc56fdd620d8a7ba4572feefa8f3200c3f7) Thanks [@aidenybai](https://github.com/aidenybai)! - Resolve parameter defaults and computed destructuring keys outside function body declarations. This prevents false ref-mutation warnings and unsafe Math recommendations when a body binding shadows the provider used by a default expression.

  Track incoming parameter values copied into same-name body vars when checking helper mutations and escapes. This preserves passive-listener and synchronous-XHR recommendations only when the native method remains unmodified.

- [#2547](https://github.com/millionco/react-doctor/pull/2547) [`b219b34`](https://github.com/millionco/react-doctor/commit/b219b3447ab6c82d4e302f7f58e65658488ad7a3) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize passive effect dependencies whose fresh array branch always triggers a render retry. Continue to report missing dependencies and allocations that can reach a committed effect.

- [#2003](https://github.com/millionco/react-doctor/pull/2003) [`0640e2b`](https://github.com/millionco/react-doctor/commit/0640e2b0222f71a3c7c1d383ca10a91465fa219f) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize custom Hook arrow fields on plain class instances while preserving Hook control-flow checks.

- [#2688](https://github.com/millionco/react-doctor/pull/2688) [`40e2f32`](https://github.com/millionco/react-doctor/commit/40e2f3246a8c3f3ca41b7409f175746781759aae) Thanks [@aidenybai](https://github.com/aidenybai)! - Prefer exact TypeScript path aliases over equally specific wildcards when resolving cross-file rule inputs.

- [#2669](https://github.com/millionco/react-doctor/pull/2669) [`591be59`](https://github.com/millionco/react-doctor/commit/591be59b9eacb80e4f6988b717f121250a15edeb) Thanks [@aidenybai](https://github.com/aidenybai)! - Evaluate state setter calls inside an await operand before the suspension when checking effects.

- [#2027](https://github.com/millionco/react-doctor/pull/2027) [`d2368eb`](https://github.com/millionco/react-doctor/commit/d2368eb113f6298150f7a93727ea7b2a9248bcc8) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid numeric conditional-render warnings for readonly results of closed local formatters that return only strings or undefined.

- [#2030](https://github.com/millionco/react-doctor/pull/2030) [`0633b35`](https://github.com/millionco/react-doctor/commit/0633b354cffd6553fdd8833e89a7e9ce78584b37) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop reporting supported React Native Dimensions.addEventListener subscriptions as a removed API while preserving existing Dimensions.get checks.

- [#2065](https://github.com/millionco/react-doctor/pull/2065) [`1cdd786`](https://github.com/millionco/react-doctor/commit/1cdd786705e114139aa6e8f76ef1be5b1ec8f245) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating non-rendering native button and canonical Button click callbacks as nested components. Preserve warnings for actual component uses and unsupported callback shapes.

- [#2409](https://github.com/millionco/react-doctor/pull/2409) [`2d1fe39`](https://github.com/millionco/react-doctor/commit/2d1fe39bc914d305a0937f2031d414462642c957) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify `no-adjust-state-on-prop-change` advice to preserve necessary effect work, such as canceling pending requests or ignoring stale responses.

- [#2650](https://github.com/millionco/react-doctor/pull/2650) [`fb84f78`](https://github.com/millionco/react-doctor/commit/fb84f7828c29f652d4a5cfbe792dcbf6ae45c009) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize matching unmount cleanup for an interval stored in a class-private field, including cleanup through a private helper.

- [#2350](https://github.com/millionco/react-doctor/pull/2350) [`7912175`](https://github.com/millionco/react-doctor/commit/791217515572409483f7796b1887e22eadbe28dc) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid reset warnings for pure identity state updaters that also appear as lazy initializers.

- [#2294](https://github.com/millionco/react-doctor/pull/2294) [`c40ef65`](https://github.com/millionco/react-doctor/commit/c40ef65d62cddda4615d0ad8d3880019b8b3b6a3) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify callback effect advice so an unknown callback does not imply a parent state update. Recommend shared state ownership or event handlers for redundant state mirrors, while preserving effects that synchronize with external systems.

- [#2648](https://github.com/millionco/react-doctor/pull/2648) [`079bf9a`](https://github.com/millionco/react-doctor/commit/079bf9a3e45dc9f93e1a13646ff5084f7ee45383) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe when a value is copied into state and qualify the derivation advice for state that can change independently.

- [#2144](https://github.com/millionco/react-doctor/pull/2144) [`4f2bfec`](https://github.com/millionco/react-doctor/commit/4f2bfec1b74aad6ec07f8e642ecf47de43c80fd3) Thanks [@aidenybai](https://github.com/aidenybai)! - Describe copied prop state as a potential stale-value risk instead of an observed user-visible failure. Preserve the rule's matching behavior.

- [#2297](https://github.com/millionco/react-doctor/pull/2297) [`11f6113`](https://github.com/millionco/react-doctor/commit/11f611389b7bb0e4efad7bb7295d71d4a9473eb0) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify function-hoisting advice when framework compilation can change allocations or function behavior. Keep existing diagnostics and capture analysis unchanged.

- [#2295](https://github.com/millionco/react-doctor/pull/2295) [`4d87215`](https://github.com/millionco/react-doctor/commit/4d87215e9800e152a2e9e8770cd348b51d14518f) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify hydration flicker advice to preserve matching server and initial client output. Explain intentional fallbacks and matching external-store snapshots without promising that a rewrite removes every visible change.

- [#2302](https://github.com/millionco/react-doctor/pull/2302) [`3fb7f73`](https://github.com/millionco/react-doctor/commit/3fb7f7323cf7e856276633031e29e21dc61ac200) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify `react-in-jsx-scope` advice by the selected JSX transform. Missing a source-level `React` binding does not establish a runtime crash: automatic runtimes, custom factories, and build-injected factories can render JSX without an application `React` import. Detection and the opt-in default stay unchanged.

- [#2415](https://github.com/millionco/react-doctor/pull/2415) [`5776cd5`](https://github.com/millionco/react-doctor/commit/5776cd5355215dbd7603e2e43e58b5d2b8bb9aaa) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify the warning and advice for passing live state to parent callbacks. Explain when mirroring can add a render, and preserve child-owned interaction state and required notification timing.

- [#2300](https://github.com/millionco/react-doctor/pull/2300) [`04a65f2`](https://github.com/millionco/react-doctor/commit/04a65f247d59b6bbead53e9027ca774802ba99c6) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify the `no-adjust-state-on-prop-change` diagnostic so an additional render is described as a possible outcome. Keep the rule's detection unchanged.

- [#2265](https://github.com/millionco/react-doctor/pull/2265) [`1d4f24d`](https://github.com/millionco/react-doctor/commit/1d4f24d560c91b15c7ae041d6ed479a058b786ca) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid warning about queried DOM style mutations when only other style properties have dynamic values.

- [#2264](https://github.com/millionco/react-doctor/pull/2264) [`f28d56b`](https://github.com/millionco/react-doctor/commit/f28d56b5a9f3b77148d86050159ca105ad85281a) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify that React can overwrite imperative DOM edits when state/props change the same style property or className on that node.

- [#2373](https://github.com/millionco/react-doctor/pull/2373) [`2deb7ff`](https://github.com/millionco/react-doctor/commit/2deb7ff8cf1bb9c1bb726e92f6859a948c7c892d) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid unsafe new-tab warnings for native anchors whose explicit href is definitely undefined.

- [#2396](https://github.com/millionco/react-doctor/pull/2396) [`4a54181`](https://github.com/millionco/react-doctor/commit/4a54181e8a131ace52063c9a5b44e54bea586a85) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid a fetch status warning when a JSON parse has an inert fallback and the same response's status is checked before the payload is used.

- [#2358](https://github.com/millionco/react-doctor/pull/2358) [`2bc3dbf`](https://github.com/millionco/react-doctor/commit/2bc3dbf286b80bc4a163d29ce311da4ed861c50e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize guarded lifecycle state updates from closed class methods returning primitive constants or readonly prop projections.

- [#2385](https://github.com/millionco/react-doctor/pull/2385) [`4245d4d`](https://github.com/millionco/react-doctor/commit/4245d4d55ba26f3d9c79f8741d2ecc70917be6e4) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid a missing keyboard handler warning on a dialog backdrop when a native button inside the dialog performs the same dismissal.

- [#2172](https://github.com/millionco/react-doctor/pull/2172) [`e05c6f4`](https://github.com/millionco/react-doctor/commit/e05c6f4080a523e1d20bac493b5a524f2d30c12b) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid display-name warnings for callbacks nested in default-exported objects and arrays. Continue reporting anonymous components in recognized component positions.

- [#2442](https://github.com/millionco/react-doctor/pull/2442) [`661cb18`](https://github.com/millionco/react-doctor/commit/661cb187fbfe4e992acc89f76933e4f51244639f) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept composition early returns using logical OR without accepting partial AND guards. Skip Git-ignored source security findings while preserving scans of ignored browser build artifacts.

- [#2291](https://github.com/millionco/react-doctor/pull/2291) [`834a7a3`](https://github.com/millionco/react-doctor/commit/834a7a34ff60db630083552e360f0615582a26c9) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix `no-pass-data-to-parent` assigning parent callback origin from an unselected sibling when a detached record member resolves to an import. Keep warnings for mutable, escaped, or unresolved records.

- [#2360](https://github.com/millionco/react-doctor/pull/2360) [`5677e66`](https://github.com/millionco/react-doctor/commit/5677e66fcdbff91abc1c951a679daa28237af73e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize closed local fetch helpers with owned cancellation guards, including private shared request caches, without warning on their managed effect subscribers.

- [#2394](https://github.com/millionco/react-doctor/pull/2394) [`90dfa5e`](https://github.com/millionco/react-doctor/commit/90dfa5ee09e049862e1529b0acaea164f3264d32) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid recommending lookup indexes for array searches that cannot repeat within a loop.

- [#1975](https://github.com/millionco/react-doctor/pull/1975) [`308b61e`](https://github.com/millionco/react-doctor/commit/308b61e93058f9b7684eee6a9d08d4234f6e76ca) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid hydration branch warnings when a proven server snapshot keeps the initial server and client output the same. Keep warnings when the hook binding is reassigned or its defining module may use direct `eval` to change it.

- [#2255](https://github.com/millionco/react-doctor/pull/2255) [`b55ed61`](https://github.com/millionco/react-doctor/commit/b55ed617c39544fe42220cb6c48ab1483a0cbf35) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve exact Unicode ID values and use HTML ASCII whitespace when checking duplicate referenced IDs.

- [#2173](https://github.com/millionco/react-doctor/pull/2173) [`fc7bdef`](https://github.com/millionco/react-doctor/commit/fc7bdef6630f2d66d20bba4aabab072645259a1c) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid Rules of Hooks warnings for the non-React `usePlyrLayoutClasses` utility imported directly from `vidstack`. Keep checking genuine hooks, unknown exports, and reassigned bindings.

- [#2098](https://github.com/millionco/react-doctor/pull/2098) [`27cc96b`](https://github.com/millionco/react-doctor/commit/27cc96b72f21e77788c7a30e774e66e839ed988d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize readonly owner snapshots that guard request-scoped error clearing after the final suspension.

- [#2678](https://github.com/millionco/react-doctor/pull/2678) [`580a358`](https://github.com/millionco/react-doctor/commit/580a358a4f12fc62a3da13b215bee13491ad4580) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep immutable aliases of ordinary local data functions out of Hook ordering diagnostics.

- [#2689](https://github.com/millionco/react-doctor/pull/2689) [`75d2eb4`](https://github.com/millionco/react-doctor/commit/75d2eb4a77c31ec2cf512af31604d09eaa06d0af) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize direct arithmetic state accumulation in effects.

- [#2692](https://github.com/millionco/react-doctor/pull/2692) [`c975342`](https://github.com/millionco/react-doctor/commit/c97534221661f063a5c874ebfa41655ee354f4e6) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize safe explicit promise inputs to `Promise.allSettled` when checking loading flag resets.

- [#2486](https://github.com/millionco/react-doctor/pull/2486) [`41433a6`](https://github.com/millionco/react-doctor/commit/41433a6f0cc812409ea6a3178d643241728bc6e6) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize predictable lazy initialization of a native image ref in a synchronous immediately invoked function. Keep reporting ref writes when the guard, browser constructor, or exclusive ref ownership is uncertain.

- [#2671](https://github.com/millionco/react-doctor/pull/2671) [`cdd358e`](https://github.com/millionco/react-doctor/commit/cdd358ed3baed1c078cf10c1bc0fddd9321313e3) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a local array literal rebound to a prop or hook result before mutating the new array.

- [#2667](https://github.com/millionco/react-doctor/pull/2667) [`ff979a5`](https://github.com/millionco/react-doctor/commit/ff979a5f02dec8926b2fe5dd3bd085854791de6d) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize a completed loading flag reset before later awaited work when the same request cannot reactivate the flag before that await.

- [#2686](https://github.com/millionco/react-doctor/pull/2686) [`ed93f67`](https://github.com/millionco/react-doctor/commit/ed93f67c93eca2bd96d37e7a38cd0cd44cd7810e) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize state setters wired through a private local component to an editable input.

- [#2395](https://github.com/millionco/react-doctor/pull/2395) [`e1f5724`](https://github.com/millionco/react-doctor/commit/e1f5724a19fa238556f6f431707200fabb31d2c7) Thanks [@aidenybai](https://github.com/aidenybai)! - In curated mode, avoid `display-name` warnings when every call to a private `forwardRef` factory immediately names its own result.

- [#2674](https://github.com/millionco/react-doctor/pull/2674) [`e0db812`](https://github.com/millionco/react-doctor/commit/e0db8127fda40dece8d0e1e1bc3c834da60bf863) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize an effect's owned abort signal checked immediately before its asynchronous state update.

- [#2685](https://github.com/millionco/react-doctor/pull/2685) [`876a306`](https://github.com/millionco/react-doctor/commit/876a306886c9b5ee6550dff2236fc16848c86542) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid subscription cleanup warnings for private coordinate subtraction methods that only return arithmetic on their arguments.

- [#2691](https://github.com/millionco/react-doctor/pull/2691) [`ad75e59`](https://github.com/millionco/react-doctor/commit/ad75e599ba6569bd386f7bfc710fed1d7e576265) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize directly returned cleanup callbacks from locally defined event listener registrations.

- [#2543](https://github.com/millionco/react-doctor/pull/2543) [`731932d`](https://github.com/millionco/react-doctor/commit/731932daba317b85938e7b0e20d28f12a4739603) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize loading resets after a terminal Promise catch that handles rejection with native logging and local React state in a statically resolved Vite project.

- [#2668](https://github.com/millionco/react-doctor/pull/2668) [`5647a0f`](https://github.com/millionco/react-doctor/commit/5647a0f67ab10128f4ad4916f5e3991720687c7d) Thanks [@aidenybai](https://github.com/aidenybai)! - Ignore callback ref cleanup returns that cannot execute.

- [#2672](https://github.com/millionco/react-doctor/pull/2672) [`535ad5d`](https://github.com/millionco/react-doctor/commit/535ad5d8c65c53ce3c28d1402257eaac277c3af1) Thanks [@aidenybai](https://github.com/aidenybai)! - Refresh project aliases and cross-file dependencies between ESLint runs.

- [#1973](https://github.com/millionco/react-doctor/pull/1973) [`1471ac5`](https://github.com/millionco/react-doctor/commit/1471ac5b822aac54b0b9bc251611c66be049282d) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve state used by local helpers invoked during component rendering.

- [#2063](https://github.com/millionco/react-doctor/pull/2063) [`4628244`](https://github.com/millionco/react-doctor/commit/462824494c27602862e699a8b6601453f3ba2e8a) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect direct calls to readonly inline callback parameters that are also rendered as JSX components.

- [#2379](https://github.com/millionco/react-doctor/pull/2379) [`dd52e4b`](https://github.com/millionco/react-doctor/commit/dd52e4bfb301f70f62a55f89a04795c6fcd9ab71) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep already escaped JSX entities quiet when the parser decodes their text values.

- [#2123](https://github.com/millionco/react-doctor/pull/2123) [`217e89a`](https://github.com/millionco/react-doctor/commit/217e89a7aab01dcaaa4b4a1b494bfaa807415c5f) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve runtime value references and writes when erased TypeScript declarations share their names, so provider exposure cannot bypass diagnostic proofs.

- [#2673](https://github.com/millionco/react-doctor/pull/2673) [`da97966`](https://github.com/millionco/react-doctor/commit/da979660892d9399dd6ceea88e655521a7d65861) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip prop callback diagnostics on branches that cannot execute during render or effects.

- [#2718](https://github.com/millionco/react-doctor/pull/2718) [`990b1ba`](https://github.com/millionco/react-doctor/commit/990b1ba18659c8dd638f8c0bcfd26538c56fc707) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid fresh dependency warnings when a local initializer is replaced unconditionally by a stable value or a local constructor returns the same shared object.

- [#2388](https://github.com/millionco/react-doctor/pull/2388) [`48469cd`](https://github.com/millionco/react-doctor/commit/48469cdd2808b1fd14f8ef9953a83d6e6f80ea9e) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid attributing listener resubscriptions to a stable callback returned by a resolved local Hook.

- [#2322](https://github.com/millionco/react-doctor/pull/2322) [`dc3b1ab`](https://github.com/millionco/react-doctor/commit/dc3b1ab53a84c8862a3b3afda88282f0e458a64f) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep block function bindings local in explicit ES modules so they no longer hide outer functions or native timers from rules.

- [#2293](https://github.com/millionco/react-doctor/pull/2293) [`92a67db`](https://github.com/millionco/react-doctor/commit/92a67db962ccb5ea1934523cd11a4c5820a2f026) Thanks [@aidenybai](https://github.com/aidenybai)! - Qualify unstable dependency warnings to describe possible recreation during render without claiming that every Hook callback runs.

- [#2276](https://github.com/millionco/react-doctor/pull/2276) [`8c25a92`](https://github.com/millionco/react-doctor/commit/8c25a920c18a9faa39d817ab82d9bedd0ee2fa16) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid requesting a keyboard equivalent for an exact empty-string click prop. The invalid React event prop still needs to be removed or replaced with a callable handler.

- [#1946](https://github.com/millionco/react-doctor/pull/1946) [`e03c66c`](https://github.com/millionco/react-doctor/commit/e03c66c43b229f1d6841a0a0403a8540e35f71e8) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize unshadowed `global.document` DOM receivers so focus effects can clear their request flags without a false state-adjustment warning. Preserve warnings for shadowed globals and unrelated prop resets.

- [#2357](https://github.com/millionco/react-doctor/pull/2357) [`dbc4cac`](https://github.com/millionco/react-doctor/commit/dbc4cacbeaa84aa9eb3787681d84dc03e2b6a51c) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve sequential VS Code QuickPick calls that share the current input UI.

- [#2361](https://github.com/millionco/react-doctor/pull/2361) [`d558ba8`](https://github.com/millionco/react-doctor/commit/d558ba8a6535d2389cacbfcbc475f69e568a1ecc) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid recommending Map indexes for small local lookup tables whose literal contents and readonly uses are proven.

- [#2273](https://github.com/millionco/react-doctor/pull/2273) [`b45886c`](https://github.com/millionco/react-doctor/commit/b45886ce268503541452d124eefc74c4b8436f39) Thanks [@aidenybai](https://github.com/aidenybai)! - Remove the unsupported assertion that a Tailwind `transition-all` finding proves users see janky animation.

- [#2036](https://github.com/millionco/react-doctor/pull/2036) [`c8141a6`](https://github.com/millionco/react-doctor/commit/c8141a6492774077333a615b6de551bd33f2215e) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep uninitialized typed state declarations quiet when constructor state initialization is required. Explicit state field initializers and the alternate constructor mode retain their existing diagnostics.

- [#1968](https://github.com/millionco/react-doctor/pull/1968) [`da2550e`](https://github.com/millionco/react-doctor/commit/da2550e1f4b2ce0d5d8ae808e2aa986016573169) Thanks [@aidenybai](https://github.com/aidenybai)! - Skip handler-only state warnings for declarations after an unconditional component return or throw.

- [#2449](https://github.com/millionco/react-doctor/pull/2449) [`23bad1e`](https://github.com/millionco/react-doctor/commit/23bad1e9a9650a49378ede3affb4b1e15de951a0) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve guarded state self-sync through direct readonly helpers with closed primitive reset values. Keep warnings for unrelated state writes and unsupported helper shapes.

- Updated dependencies [[`da13d04`](https://github.com/millionco/react-doctor/commit/da13d04d0b2fae94d39d824f034cc33b471d501b), [`556dbb3`](https://github.com/millionco/react-doctor/commit/556dbb3e02e94a4a76bfa886855bca7aaeff3e4f), [`257f349`](https://github.com/millionco/react-doctor/commit/257f34977150a23f4f78bb3a9a022e4e6b8d7829), [`b6ba66e`](https://github.com/millionco/react-doctor/commit/b6ba66ef427bf81995555e380eeba679f8b5d305), [`17d8ee9`](https://github.com/millionco/react-doctor/commit/17d8ee9724641fd0987aa44f980a51eee2eae065), [`8e41245`](https://github.com/millionco/react-doctor/commit/8e412453cee7ef47df3b03ce1ec3a119730d1a7f), [`6c88a6b`](https://github.com/millionco/react-doctor/commit/6c88a6b4b377f8df76a2bcc886b980c3d5507235), [`5ab931d`](https://github.com/millionco/react-doctor/commit/5ab931d586c32a952ad688d511b1833715ebf3b8), [`cf96c0e`](https://github.com/millionco/react-doctor/commit/cf96c0e2b7fa0cbc35d1956084ec7dede38a5ce4), [`0cd8b7d`](https://github.com/millionco/react-doctor/commit/0cd8b7ddec7830409c8b66c61b7fd638c9c80901), [`490ca1c`](https://github.com/millionco/react-doctor/commit/490ca1c7d6c49006591b3351d5780495cc26d809), [`d8fc780`](https://github.com/millionco/react-doctor/commit/d8fc7809b1eeefd8c9b1d5470331b9445f581d42), [`b722efc`](https://github.com/millionco/react-doctor/commit/b722efc36a73bc9b9422b2808e222e26c5121253), [`7309d70`](https://github.com/millionco/react-doctor/commit/7309d70bf2b9536f987673dd5f435ac1127d97e2), [`ae278ae`](https://github.com/millionco/react-doctor/commit/ae278aea4c9ecc9dcf0a0113114fcf50f006448b), [`9b37066`](https://github.com/millionco/react-doctor/commit/9b37066b0234fde4c505bc3fe6917656b350206c), [`fa8880c`](https://github.com/millionco/react-doctor/commit/fa8880cee4ba8a2d9c0f94833cb9e6ed6fcf4a2d), [`819428d`](https://github.com/millionco/react-doctor/commit/819428de0477bda6e8c415b1dc80b5d087ee4f6e), [`b57e331`](https://github.com/millionco/react-doctor/commit/b57e331015c3b6c5bfc0702c1433b9e9959e068e), [`48def48`](https://github.com/millionco/react-doctor/commit/48def48cc6460dcff9e6f3d055edef4fcea5ab95), [`2719e10`](https://github.com/millionco/react-doctor/commit/2719e1070aeb5e7ab2ad7a9f8a8b4522d110f823), [`bbe98c1`](https://github.com/millionco/react-doctor/commit/bbe98c1baadd17b9912ffce7ee537cb3d20392bb), [`bb265e0`](https://github.com/millionco/react-doctor/commit/bb265e0e047ed9e5d2608876b52172f8737cf9a9), [`931427e`](https://github.com/millionco/react-doctor/commit/931427e4b4a2af653115eb71557abbfbc3b36c06), [`b3c1f86`](https://github.com/millionco/react-doctor/commit/b3c1f8649057c4918d295289f7a2223e00344fed), [`307d82f`](https://github.com/millionco/react-doctor/commit/307d82f2988dca9b8509c53e8f954887cb353884), [`b006aa3`](https://github.com/millionco/react-doctor/commit/b006aa3a61eb619ad8953ebea63d152e70d593fa), [`1241b39`](https://github.com/millionco/react-doctor/commit/1241b392c81461ff7e06a43c80804aa2d91b499d), [`1ba8240`](https://github.com/millionco/react-doctor/commit/1ba82402048a0318eab02052b2f35e8bfa87a02f), [`dbfab57`](https://github.com/millionco/react-doctor/commit/dbfab574e5d91cbaacf65ee89a1a0ecbe4f96810), [`7070d80`](https://github.com/millionco/react-doctor/commit/7070d80aa2e18b260b63cce129df5945ac1ecd42), [`9413f2d`](https://github.com/millionco/react-doctor/commit/9413f2dccfb2c26cd6f47e17aca670aef7c9c632), [`fd71f6f`](https://github.com/millionco/react-doctor/commit/fd71f6f5677273b553d6d26ebd2a8aad912ba0f2), [`2f08bec`](https://github.com/millionco/react-doctor/commit/2f08bec370f16ddc24715bcca8eb7c3ef300afc0), [`e1c9dab`](https://github.com/millionco/react-doctor/commit/e1c9dab651ca8af59c37848787fa58059e813a4b), [`dbfab57`](https://github.com/millionco/react-doctor/commit/dbfab574e5d91cbaacf65ee89a1a0ecbe4f96810), [`1039662`](https://github.com/millionco/react-doctor/commit/1039662d3b3c9f8ffc0c424b4086720c9cd37985), [`3774da9`](https://github.com/millionco/react-doctor/commit/3774da92021d59073ed9034a73793e84692eaada), [`190b5b6`](https://github.com/millionco/react-doctor/commit/190b5b69d1acd304976aab09f5ad8d86274310ef), [`37371f2`](https://github.com/millionco/react-doctor/commit/37371f2c85d1f85675e5dd2e519f9901cb425bb2), [`ddf8c7b`](https://github.com/millionco/react-doctor/commit/ddf8c7b4e056775fc41f510b685b4fe4d17ee341), [`5564a3f`](https://github.com/millionco/react-doctor/commit/5564a3fb66d3ef7c71f1e02d52565118636fee49), [`2dfb5ea`](https://github.com/millionco/react-doctor/commit/2dfb5ea9c955ecc86643d496492decb2b7ef6121), [`7a7226f`](https://github.com/millionco/react-doctor/commit/7a7226f215411ef0df86735be3d84acb08ac836f), [`3da2eed`](https://github.com/millionco/react-doctor/commit/3da2eed1111e84aa1c8297915aecce7d19456d9d), [`a2289de`](https://github.com/millionco/react-doctor/commit/a2289de773f6d0acc0b569448ca4498aa85c515f), [`eba6b5f`](https://github.com/millionco/react-doctor/commit/eba6b5f774701d9dcb51ac42fbbc0f16087f79a3), [`2c6783e`](https://github.com/millionco/react-doctor/commit/2c6783e80b82e160884751a2f32939c015c93652), [`086937f`](https://github.com/millionco/react-doctor/commit/086937f2cbe2c4a8133fb685a625f245ac1d593d), [`5095425`](https://github.com/millionco/react-doctor/commit/50954251fab8ed09c19ed0d91fb72591d75d5b40), [`20ef75a`](https://github.com/millionco/react-doctor/commit/20ef75a649c1dd4607dde5aff97d07fa65dd20b9), [`c494482`](https://github.com/millionco/react-doctor/commit/c4944822820738fb021420e482d1c46a2e0537da), [`464089c`](https://github.com/millionco/react-doctor/commit/464089c946da259c1361b6fa2bcc8687c16eb9ac), [`4d6dc59`](https://github.com/millionco/react-doctor/commit/4d6dc59e79236307406be73924af0846782e1e65), [`6822806`](https://github.com/millionco/react-doctor/commit/68228068fcce5af5ee8d511f2876fcb05569cb6c), [`faf4db6`](https://github.com/millionco/react-doctor/commit/faf4db65e4bdcb18326501dc1597d9d4c91d8ed2), [`9603f65`](https://github.com/millionco/react-doctor/commit/9603f65a8e147a588388810f5a1c84c58cea78e1), [`4f9c118`](https://github.com/millionco/react-doctor/commit/4f9c118373d247d83075f9177e9b483c4c620faf), [`38a3c97`](https://github.com/millionco/react-doctor/commit/38a3c976aa4705dfef4c537d4f25aa1d42c70ac8), [`865bc78`](https://github.com/millionco/react-doctor/commit/865bc78b2a9efd6092ecc854bbb1c6fb9fa6b79b), [`97e8627`](https://github.com/millionco/react-doctor/commit/97e8627d66d124ef809425f32ba0d8b61573b32d), [`630e4b8`](https://github.com/millionco/react-doctor/commit/630e4b8f5efd2bb29de229b5475a25a5b8828065), [`031d6a2`](https://github.com/millionco/react-doctor/commit/031d6a206447bcf35d3fd52791c0786d747c81e6), [`731b1fc`](https://github.com/millionco/react-doctor/commit/731b1fc56fdd620d8a7ba4572feefa8f3200c3f7), [`b219b34`](https://github.com/millionco/react-doctor/commit/b219b3447ab6c82d4e302f7f58e65658488ad7a3), [`0640e2b`](https://github.com/millionco/react-doctor/commit/0640e2b0222f71a3c7c1d383ca10a91465fa219f), [`40e2f32`](https://github.com/millionco/react-doctor/commit/40e2f3246a8c3f3ca41b7409f175746781759aae), [`591be59`](https://github.com/millionco/react-doctor/commit/591be59b9eacb80e4f6988b717f121250a15edeb), [`80725c4`](https://github.com/millionco/react-doctor/commit/80725c4f882e21e70753630016b934b80a7c7a29), [`d2368eb`](https://github.com/millionco/react-doctor/commit/d2368eb113f6298150f7a93727ea7b2a9248bcc8), [`5068759`](https://github.com/millionco/react-doctor/commit/50687597bd6478a826aad052fa91b4e78350cb68), [`0633b35`](https://github.com/millionco/react-doctor/commit/0633b354cffd6553fdd8833e89a7e9ce78584b37), [`1cdd786`](https://github.com/millionco/react-doctor/commit/1cdd786705e114139aa6e8f76ef1be5b1ec8f245), [`2d1fe39`](https://github.com/millionco/react-doctor/commit/2d1fe39bc914d305a0937f2031d414462642c957), [`4c029a3`](https://github.com/millionco/react-doctor/commit/4c029a35372ce46b7b3a42b4a76cffb66d080c7e), [`5e88a10`](https://github.com/millionco/react-doctor/commit/5e88a1077364892f14e61ab3b2633949ba95135d), [`fb84f78`](https://github.com/millionco/react-doctor/commit/fb84f7828c29f652d4a5cfbe792dcbf6ae45c009), [`2781467`](https://github.com/millionco/react-doctor/commit/27814675d10e446616d0d18b96617995c0af10a4), [`7912175`](https://github.com/millionco/react-doctor/commit/791217515572409483f7796b1887e22eadbe28dc), [`c40ef65`](https://github.com/millionco/react-doctor/commit/c40ef65d62cddda4615d0ad8d3880019b8b3b6a3), [`079bf9a`](https://github.com/millionco/react-doctor/commit/079bf9a3e45dc9f93e1a13646ff5084f7ee45383), [`4f2bfec`](https://github.com/millionco/react-doctor/commit/4f2bfec1b74aad6ec07f8e642ecf47de43c80fd3), [`11f6113`](https://github.com/millionco/react-doctor/commit/11f611389b7bb0e4efad7bb7295d71d4a9473eb0), [`4d87215`](https://github.com/millionco/react-doctor/commit/4d87215e9800e152a2e9e8770cd348b51d14518f), [`3fb7f73`](https://github.com/millionco/react-doctor/commit/3fb7f7323cf7e856276633031e29e21dc61ac200), [`5776cd5`](https://github.com/millionco/react-doctor/commit/5776cd5355215dbd7603e2e43e58b5d2b8bb9aaa), [`04a65f2`](https://github.com/millionco/react-doctor/commit/04a65f247d59b6bbead53e9027ca774802ba99c6), [`1d4f24d`](https://github.com/millionco/react-doctor/commit/1d4f24d560c91b15c7ae041d6ed479a058b786ca), [`f28d56b`](https://github.com/millionco/react-doctor/commit/f28d56b5a9f3b77148d86050159ca105ad85281a), [`2deb7ff`](https://github.com/millionco/react-doctor/commit/2deb7ff8cf1bb9c1bb726e92f6859a948c7c892d), [`4a54181`](https://github.com/millionco/react-doctor/commit/4a54181e8a131ace52063c9a5b44e54bea586a85), [`2bc3dbf`](https://github.com/millionco/react-doctor/commit/2bc3dbf286b80bc4a163d29ce311da4ed861c50e), [`4245d4d`](https://github.com/millionco/react-doctor/commit/4245d4d55ba26f3d9c79f8741d2ecc70917be6e4), [`e05c6f4`](https://github.com/millionco/react-doctor/commit/e05c6f4080a523e1d20bac493b5a524f2d30c12b), [`5dcf746`](https://github.com/millionco/react-doctor/commit/5dcf74654db14a95a9472744d665a680fc2072fa), [`661cb18`](https://github.com/millionco/react-doctor/commit/661cb187fbfe4e992acc89f76933e4f51244639f), [`834a7a3`](https://github.com/millionco/react-doctor/commit/834a7a34ff60db630083552e360f0615582a26c9), [`71663ed`](https://github.com/millionco/react-doctor/commit/71663eda34cd5ea73a0417c57a8cf76f8326996d), [`5677e66`](https://github.com/millionco/react-doctor/commit/5677e66fcdbff91abc1c951a679daa28237af73e), [`90dfa5e`](https://github.com/millionco/react-doctor/commit/90dfa5ee09e049862e1529b0acaea164f3264d32), [`308b61e`](https://github.com/millionco/react-doctor/commit/308b61e93058f9b7684eee6a9d08d4234f6e76ca), [`b55ed61`](https://github.com/millionco/react-doctor/commit/b55ed617c39544fe42220cb6c48ab1483a0cbf35), [`fc7bdef`](https://github.com/millionco/react-doctor/commit/fc7bdef6630f2d66d20bba4aabab072645259a1c), [`45a6f4e`](https://github.com/millionco/react-doctor/commit/45a6f4e67a839a59324830b6d406e248860be665), [`27cc96b`](https://github.com/millionco/react-doctor/commit/27cc96b72f21e77788c7a30e774e66e839ed988d), [`580a358`](https://github.com/millionco/react-doctor/commit/580a358a4f12fc62a3da13b215bee13491ad4580), [`996fa94`](https://github.com/millionco/react-doctor/commit/996fa947a515ec3ed19609bdbb5fde3ad08fbdfb), [`550b81b`](https://github.com/millionco/react-doctor/commit/550b81b6ae6be9fdebaa34918586b1330d97a28a), [`3aa15ad`](https://github.com/millionco/react-doctor/commit/3aa15ad1deabde3591de2712ab2cff8bb96e9b62), [`6294cf6`](https://github.com/millionco/react-doctor/commit/6294cf6867913f3c4376fab7c87a6c7d5e5c9646), [`aeeb686`](https://github.com/millionco/react-doctor/commit/aeeb686875181ab92b5e286d03a6c773ead08bd8), [`eeff4d4`](https://github.com/millionco/react-doctor/commit/eeff4d40b7a4d5ee6f6c4e99ec1e6032d7b75a24), [`01aa681`](https://github.com/millionco/react-doctor/commit/01aa6811fb73a54de4a5205e98a7e0550b12647c), [`75d2eb4`](https://github.com/millionco/react-doctor/commit/75d2eb4a77c31ec2cf512af31604d09eaa06d0af), [`3fc216f`](https://github.com/millionco/react-doctor/commit/3fc216f5437e2ce287dd4e69e49760ca0810a8b1), [`c2b95c8`](https://github.com/millionco/react-doctor/commit/c2b95c8a73713349e9d87d15a57e0e51a8f6b6b7), [`c975342`](https://github.com/millionco/react-doctor/commit/c97534221661f063a5c874ebfa41655ee354f4e6), [`cc4331b`](https://github.com/millionco/react-doctor/commit/cc4331bbc30ec578cf484b2347337486ebeade5b), [`4bdc3e9`](https://github.com/millionco/react-doctor/commit/4bdc3e9d53a7f1878c12a025a5b9c2b8b84d5da0), [`43a7014`](https://github.com/millionco/react-doctor/commit/43a70146fad7a9ef1de04c14b0856992fbbb58bf), [`41433a6`](https://github.com/millionco/react-doctor/commit/41433a6f0cc812409ea6a3178d643241728bc6e6), [`7ff17d8`](https://github.com/millionco/react-doctor/commit/7ff17d8ea88a6d81893f31d1962cb4466b25d365), [`cdd358e`](https://github.com/millionco/react-doctor/commit/cdd358ed3baed1c078cf10c1bc0fddd9321313e3), [`ff979a5`](https://github.com/millionco/react-doctor/commit/ff979a5f02dec8926b2fe5dd3bd085854791de6d), [`ed93f67`](https://github.com/millionco/react-doctor/commit/ed93f67c93eca2bd96d37e7a38cd0cd44cd7810e), [`a941e3a`](https://github.com/millionco/react-doctor/commit/a941e3a4e6fdecec83dedfd784987bfde8b89eec), [`0f31538`](https://github.com/millionco/react-doctor/commit/0f31538b537f45e7d245ce0f9b78f11c53dbdd69), [`0997c6f`](https://github.com/millionco/react-doctor/commit/0997c6f49333384e5ceb0d252f48713432dcccbb), [`04e7500`](https://github.com/millionco/react-doctor/commit/04e7500f0ab2fb6bc7d10cfbecd9d0170700f355), [`4cfdb9c`](https://github.com/millionco/react-doctor/commit/4cfdb9cd785edfebcdbef101970d98e0c13480a0), [`e1f5724`](https://github.com/millionco/react-doctor/commit/e1f5724a19fa238556f6f431707200fabb31d2c7), [`274fbae`](https://github.com/millionco/react-doctor/commit/274fbaedd3e3feff03affabc44219752798cbc6f), [`5f83b24`](https://github.com/millionco/react-doctor/commit/5f83b243599c6c6e9735fba535183964f3d9fa12), [`3c5285a`](https://github.com/millionco/react-doctor/commit/3c5285aab4ba63808e408a9fe632a9a32feeb8d5), [`66f5593`](https://github.com/millionco/react-doctor/commit/66f55932331eb3e0c61f7d041508c16d2e22c8d5), [`e0db812`](https://github.com/millionco/react-doctor/commit/e0db8127fda40dece8d0e1e1bc3c834da60bf863), [`f08beee`](https://github.com/millionco/react-doctor/commit/f08beee70e92f003948581ab33da47fb0fa4b247), [`0fb40cd`](https://github.com/millionco/react-doctor/commit/0fb40cda8d3585148bf3f36d0f33ea96c726842b), [`876a306`](https://github.com/millionco/react-doctor/commit/876a306886c9b5ee6550dff2236fc16848c86542), [`86f1980`](https://github.com/millionco/react-doctor/commit/86f19808d6c65a987446edad88363dcded63d76c), [`419fb31`](https://github.com/millionco/react-doctor/commit/419fb31b763f85060bf2bc04034c6a8cce79dbfb), [`a9f8f5e`](https://github.com/millionco/react-doctor/commit/a9f8f5e3ba3f319c618f6f0f2191d6c59e1d4312), [`8661add`](https://github.com/millionco/react-doctor/commit/8661add1a342ef35d975d84b98ccb0df25771c8e), [`0f4c35b`](https://github.com/millionco/react-doctor/commit/0f4c35be0344bfa859f6473a031c75cbc41688dc), [`ad75e59`](https://github.com/millionco/react-doctor/commit/ad75e599ba6569bd386f7bfc710fed1d7e576265), [`240ce01`](https://github.com/millionco/react-doctor/commit/240ce01195221c3493a9bd3b216e04d71f1912b3), [`731932d`](https://github.com/millionco/react-doctor/commit/731932daba317b85938e7b0e20d28f12a4739603), [`5647a0f`](https://github.com/millionco/react-doctor/commit/5647a0f67ab10128f4ad4916f5e3991720687c7d), [`144c404`](https://github.com/millionco/react-doctor/commit/144c404acb7456f1aa70ec68afa62288add97406), [`f3abd53`](https://github.com/millionco/react-doctor/commit/f3abd53f2cc3275fac9f70044368363fe3e55123), [`1471ac5`](https://github.com/millionco/react-doctor/commit/1471ac5b822aac54b0b9bc251611c66be049282d), [`4628244`](https://github.com/millionco/react-doctor/commit/462824494c27602862e699a8b6601453f3ba2e8a), [`315a4d1`](https://github.com/millionco/react-doctor/commit/315a4d14b90ab838a70c50a1bf61edd055938f8a), [`1ddd822`](https://github.com/millionco/react-doctor/commit/1ddd822739b6de649b359a2945fc29f627a7cacf), [`14c4d9c`](https://github.com/millionco/react-doctor/commit/14c4d9c529d1c72d58ef7950d91dbbec973a756c), [`dd52e4b`](https://github.com/millionco/react-doctor/commit/dd52e4bfb301f70f62a55f89a04795c6fcd9ab71), [`217e89a`](https://github.com/millionco/react-doctor/commit/217e89a7aab01dcaaa4b4a1b494bfaa807415c5f), [`da97966`](https://github.com/millionco/react-doctor/commit/da979660892d9399dd6ceea88e655521a7d65861), [`7f5442f`](https://github.com/millionco/react-doctor/commit/7f5442fe196087ae04bb7d5352e4013f20112cfb), [`990b1ba`](https://github.com/millionco/react-doctor/commit/990b1ba18659c8dd638f8c0bcfd26538c56fc707), [`48469cd`](https://github.com/millionco/react-doctor/commit/48469cdd2808b1fd14f8ef9953a83d6e6f80ea9e), [`dc3b1ab`](https://github.com/millionco/react-doctor/commit/dc3b1ab53a84c8862a3b3afda88282f0e458a64f), [`9e86fde`](https://github.com/millionco/react-doctor/commit/9e86fded5eb07d8282b447eba0664c15df211bfe), [`92a67db`](https://github.com/millionco/react-doctor/commit/92a67db962ccb5ea1934523cd11a4c5820a2f026), [`8c25a92`](https://github.com/millionco/react-doctor/commit/8c25a920c18a9faa39d817ab82d9bedd0ee2fa16), [`e03c66c`](https://github.com/millionco/react-doctor/commit/e03c66c43b229f1d6841a0a0403a8540e35f71e8), [`dbc4cac`](https://github.com/millionco/react-doctor/commit/dbc4cacbeaa84aa9eb3787681d84dc03e2b6a51c), [`d558ba8`](https://github.com/millionco/react-doctor/commit/d558ba8a6535d2389cacbfcbc475f69e568a1ecc), [`b45886c`](https://github.com/millionco/react-doctor/commit/b45886ce268503541452d124eefc74c4b8436f39), [`c8141a6`](https://github.com/millionco/react-doctor/commit/c8141a6492774077333a615b6de551bd33f2215e), [`da2550e`](https://github.com/millionco/react-doctor/commit/da2550e1f4b2ce0d5d8ae808e2aa986016573169), [`e50c77a`](https://github.com/millionco/react-doctor/commit/e50c77a298fdf6b8db9a2f633f2fd66d94eda65a), [`217e89a`](https://github.com/millionco/react-doctor/commit/217e89a7aab01dcaaa4b4a1b494bfaa807415c5f), [`23bad1e`](https://github.com/millionco/react-doctor/commit/23bad1e9a9650a49378ede3affb4b1e15de951a0)]:
  - oxlint-plugin-react-doctor@0.9.24

## 0.9.23

### Patch Changes

- [#2410](https://github.com/millionco/react-doctor/pull/2410) [`359dc77`](https://github.com/millionco/react-doctor/commit/359dc77cf536f6a6601bb955967b48cca0f625a0) Thanks [@aidenybai](https://github.com/aidenybai)! - Accept ASCII case variants of valid HTML button type keywords.

- [#2433](https://github.com/millionco/react-doctor/pull/2433) [`b8da6b9`](https://github.com/millionco/react-doctor/commit/b8da6b9b6997c9c30e85a786d7cfdc29edaa7de5) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid inferring transition: all from unresolved custom Tailwind transition utilities paired with a duration.

- [#2434](https://github.com/millionco/react-doctor/pull/2434) [`654e650`](https://github.com/millionco/react-doctor/commit/654e650b8cb62733e59b0f027dae340cf6d33ea1) Thanks [@aidenybai](https://github.com/aidenybai)! - Report a timer that a named async function scheduled by `useEffect` creates after an `await` without checking an effect-local lifecycle guard, such as `const load = async () => { await fetch(url); timer = setTimeout(...) }; void load();`. The cleanup can run before the timer exists, so clearing the stored handle does not release it. The same code written as an async IIFE was already reported. A timer created before the first `await`, or one behind a guard that the cleanup invalidates, stays accepted. Guarded async work that restarts itself stays reported, as in [#1762](https://github.com/millionco/react-doctor/issues/1762).

- [#2346](https://github.com/millionco/react-doctor/pull/2346) [`4989042`](https://github.com/millionco/react-doctor/commit/49890429e3652f017eeb4612ee3ef706b2c96f53) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid blanket-access warnings for direct Firebase conditions that combine sign-in with a stored-owner UID equality. Preserve broad-access findings and locate later unsafe statements after a protected condition.

- [#1958](https://github.com/millionco/react-doctor/pull/1958) [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a) Thanks [@skoshx](https://github.com/skoshx)! - Accept renamed listener receivers initialized from a declared callable subscription contract when cleanup releases the handle on every path.

- [#2438](https://github.com/millionco/react-doctor/pull/2438) [`ec45ff9`](https://github.com/millionco/react-doctor/commit/ec45ff9928ef97bf66c23ac2458ab91545b91de6) Thanks [@aidenybai](https://github.com/aidenybai)! - Check cleanup for inline and named useFocusEffect callbacks from Expo Router and React Navigation without falsely flagging callbacks whose cleanup is owned by the hook.

- [#2435](https://github.com/millionco/react-doctor/pull/2435) [`e468c6f`](https://github.com/millionco/react-doctor/commit/e468c6f577ae628bf6545c4055f9ae2892b572d1) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize Alchemy server resource bundles instead of reporting browser exposure, and avoid source cryptography heuristics on generated bundles while retaining browser-artifact secret checks.

- [#2400](https://github.com/millionco/react-doctor/pull/2400) [`0bebfec`](https://github.com/millionco/react-doctor/commit/0bebfec76df54a1013821da86ac9c20a30d81ff1) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize the `onUpdate` prop on Three.js lines rendered by React Three Fiber Canvas.

- [#2289](https://github.com/millionco/react-doctor/pull/2289) [`3eda1c1`](https://github.com/millionco/react-doctor/commit/3eda1c1e208d509373eb2851f712841acfec3bc8) Thanks [@aidenybai](https://github.com/aidenybai)! - Prevent `no-reset-all-state-on-prop-change` from crashing when initial or next state expressions contain BigInt literals.

- [#2342](https://github.com/millionco/react-doctor/pull/2342) [`1cc1c94`](https://github.com/millionco/react-doctor/commit/1cc1c947afc87c40f8e864104e30bd65d586e518) Thanks [@aidenybai](https://github.com/aidenybai)! - Clarify that the iframe sandbox escape involving `allow-scripts` and `allow-same-origin` requires content with the same origin as its embedding page, and use a title covering both missing sandbox attributes and sandbox values. Diagnostic detection and rule identifiers are unchanged.

- [#2436](https://github.com/millionco/react-doctor/pull/2436) [`8177197`](https://github.com/millionco/react-doctor/commit/8177197ade847406a800ddf5a103ac342a3618f9) Thanks [@aidenybai](https://github.com/aidenybai)! - Respect React Compiler memoization for TanStack Table v9 useTable options while preserving checks for the v8 API and explicit compiler opt-outs.

- Updated dependencies [[`359dc77`](https://github.com/millionco/react-doctor/commit/359dc77cf536f6a6601bb955967b48cca0f625a0), [`b8da6b9`](https://github.com/millionco/react-doctor/commit/b8da6b9b6997c9c30e85a786d7cfdc29edaa7de5), [`654e650`](https://github.com/millionco/react-doctor/commit/654e650b8cb62733e59b0f027dae340cf6d33ea1), [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a), [`4989042`](https://github.com/millionco/react-doctor/commit/49890429e3652f017eeb4612ee3ef706b2c96f53), [`5364034`](https://github.com/millionco/react-doctor/commit/53640341fce83f618f4016999d2928f88585fb4a), [`ab7795b`](https://github.com/millionco/react-doctor/commit/ab7795b2e2c9237a95251bb354fa50d0804c54dc), [`ec45ff9`](https://github.com/millionco/react-doctor/commit/ec45ff9928ef97bf66c23ac2458ab91545b91de6), [`e468c6f`](https://github.com/millionco/react-doctor/commit/e468c6f577ae628bf6545c4055f9ae2892b572d1), [`a182cd2`](https://github.com/millionco/react-doctor/commit/a182cd22dd31ea2c634be454e0b5129adeeaecf0), [`0bebfec`](https://github.com/millionco/react-doctor/commit/0bebfec76df54a1013821da86ac9c20a30d81ff1), [`3eda1c1`](https://github.com/millionco/react-doctor/commit/3eda1c1e208d509373eb2851f712841acfec3bc8), [`1cc1c94`](https://github.com/millionco/react-doctor/commit/1cc1c947afc87c40f8e864104e30bd65d586e518), [`8177197`](https://github.com/millionco/react-doctor/commit/8177197ade847406a800ddf5a103ac342a3618f9)]:
  - oxlint-plugin-react-doctor@0.9.23

## 0.9.22

### Patch Changes

- Updated dependencies [[`ad51b5a`](https://github.com/millionco/react-doctor/commit/ad51b5a6b1a67106fce8015439f868940cc884f4)]:
  - oxlint-plugin-react-doctor@0.9.22

## 0.9.21

### Patch Changes

- [#2320](https://github.com/millionco/react-doctor/pull/2320) [`5a2c6f5`](https://github.com/millionco/react-doctor/commit/5a2c6f541f9ee031e99fc1704637265d4367b55b) Thanks [@aidenybai](https://github.com/aidenybai)! - Report an unguarded `useReducer` dispatch after `await` or inside a microtask or Promise callback when it goes through a transparent local setter helper, such as `queueMicrotask(() => assign(dispatch, action))`, exactly where the direct dispatch is reported. Only `no-set-state-after-await-in-effect` accepts the forwarded dispatch, because it already counts a direct dispatch. The prop-change rules, which compare writes against `useState` initializers, stay unchanged. Imported, reassigned, asynchronous, deferred and conditional helpers, and reassigned dispatch bindings, stay outside the proof.

- [#2319](https://github.com/millionco/react-doctor/pull/2319) [`39152dc`](https://github.com/millionco/react-doctor/commit/39152dc5abf64d927ceb9c4ce79c7e8ab8a95823) Thanks [@aidenybai](https://github.com/aidenybai)! - Report `react-hooks-js/set-state-in-effect` when an effect updates state synchronously through a transparent local setter helper, such as `useEffect(() => assign(setValue, next))`, which React Compiler does not follow. A new `forwarded-set-state-in-effect` rule finds the write with the forwarded setter proof, runs only when the compiler rule is enabled, and React Doctor reports its finding under the compiler's rule key, message and docs link, so `react-hooks/set-state-in-effect` disable comments, ignores and scoring treat it like the compiler finding. Compiler-visible synchronous setter calls retain duplicate suppression. Ref-derived measurements and guarded ref writes remain allowed. Imported, reassigned, asynchronous, deferred, conditional and multi-statement forwarding helpers stay outside the proof.

- Updated dependencies [[`5a2c6f5`](https://github.com/millionco/react-doctor/commit/5a2c6f541f9ee031e99fc1704637265d4367b55b), [`39152dc`](https://github.com/millionco/react-doctor/commit/39152dc5abf64d927ceb9c4ce79c7e8ab8a95823)]:
  - oxlint-plugin-react-doctor@0.9.21

## 0.9.20

### Patch Changes

- [#2317](https://github.com/millionco/react-doctor/pull/2317) [`2c5d72c`](https://github.com/millionco/react-doctor/commit/2c5d72c6f89e7a5c523fa2db22f73e1927b7daa0) Thanks [@aidenybai](https://github.com/aidenybai)! - Report an unguarded state update after `await` or inside a microtask or Promise callback when it goes through a transparent local setter helper, such as `queueMicrotask(() => assign(setValue, next))`, exactly where the direct setter call is reported. Cleanup guards still protect the forwarded write. Imported, reassigned, asynchronous, deferred, conditional, and multi-statement helpers stay outside the proof. Preserve transparent TypeScript setter arguments and implicit undefined writes, and exclude bound/call/apply argument shifts from the forwarding proof.

  Keep resource lifecycle exemptions when the same setter is forwarded through immutable aliases, and register the deferred-write rule in cross-file cache metadata.

- [#2315](https://github.com/millionco/react-doctor/pull/2315) [`8a7c60a`](https://github.com/millionco/react-doctor/commit/8a7c60aef10140662db12ef22281a50150f93a34) Thanks [@aidenybai](https://github.com/aidenybai)! - Report state adjusted after a prop change through a transparent local setter helper, such as `assign(setValue, "")`, exactly where the direct setter call is reported, including functional updaters and layout effects. Evaluate the forwarded write at its call site for the released object URL, portal mount, request map, resource lifecycle, and external work checks. Imported, reassigned, asynchronous, deferred, conditional, and multi-statement helpers stay outside the proof.

  Preserve resource lifecycle and asynchronous loading exemptions when related event or completion writers also use transparent setter helpers.

- [#2316](https://github.com/millionco/react-doctor/pull/2316) [`b713862`](https://github.com/millionco/react-doctor/commit/b713862d9681855fb861a481d4b4f76b0e371a7e) Thanks [@aidenybai](https://github.com/aidenybai)! - Report an effect that resets all state after a prop change through a transparent local setter helper, such as `assign(setKey, "")`, exactly where the direct reset is reported, including layout effects. A reload forwarded through the same helper from an asynchronous callback now counts as a loading lifecycle, and a handler that writes through the helper keeps the hidden-until-reset exemption. Imported, reassigned, asynchronous, deferred, conditional, and multi-statement helpers stay outside the proof.

  Keep setter identity stable across immutable aliases when counting reset state and recognizing asynchronous reloads. Resource lifecycle handlers retain their exemptions when their writes are forwarded through the same proven helper.

- Updated dependencies [[`2c5d72c`](https://github.com/millionco/react-doctor/commit/2c5d72c6f89e7a5c523fa2db22f73e1927b7daa0), [`8a7c60a`](https://github.com/millionco/react-doctor/commit/8a7c60aef10140662db12ef22281a50150f93a34), [`b713862`](https://github.com/millionco/react-doctor/commit/b713862d9681855fb861a481d4b4f76b0e371a7e)]:
  - oxlint-plugin-react-doctor@0.9.20

## 0.9.19

### Patch Changes

- [#2311](https://github.com/millionco/react-doctor/pull/2311) [`813bd63`](https://github.com/millionco/react-doctor/commit/813bd634f30eaf611f7b2c54425df85a259fa923) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize synchronous derived-state writes through transparent local helpers that receive a React state setter. Preserve external, deferred, mutable, and independently editable state, including event writes through readonly setter aliases for direct and forwarded effect writes. Compare forwarded values with their existing state initializer. Withhold the forwarding proof for reassigned helpers and parameters whose defaults or destructuring can perform additional work.

- [#2310](https://github.com/millionco/react-doctor/pull/2310) [`3fd747e`](https://github.com/millionco/react-doctor/commit/3fd747e2393613ec914cc565944f43ca84885db8) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect render-time ref.current writes made through Object.assign while preserving predictable guarded initialization and deferred effect or event writes. Keep semantic analysis lazy for unrelated calls. Exclude calls to an overridden Object.assign.

- Updated dependencies [[`9a79847`](https://github.com/millionco/react-doctor/commit/9a79847f0e4086ac06edb552afe9ed754e4b0000), [`813bd63`](https://github.com/millionco/react-doctor/commit/813bd634f30eaf611f7b2c54425df85a259fa923), [`be55f78`](https://github.com/millionco/react-doctor/commit/be55f78c9f32a1bdd0e6d79c18819f45e54f2254), [`e5c7c99`](https://github.com/millionco/react-doctor/commit/e5c7c99b1623e951e724b22338947c6cfa74e40e), [`a4bcd7f`](https://github.com/millionco/react-doctor/commit/a4bcd7f896d454c3e69becc8671786d0e5608819), [`84ad0c8`](https://github.com/millionco/react-doctor/commit/84ad0c8d0df7a3ab7d26946367fae3bc39c100d0), [`95cd1d4`](https://github.com/millionco/react-doctor/commit/95cd1d426118821fc4f0259595d4b71e39bde5eb), [`3fd747e`](https://github.com/millionco/react-doctor/commit/3fd747e2393613ec914cc565944f43ca84885db8), [`a1df4e5`](https://github.com/millionco/react-doctor/commit/a1df4e54f13073acaa1fe72f945f226bb4a75451)]:
  - oxlint-plugin-react-doctor@0.9.19

## 0.9.18

### Patch Changes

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

- [#1863](https://github.com/millionco/react-doctor/pull/1863) [`e18d7da`](https://github.com/millionco/react-doctor/commit/e18d7daaa0c6bb2203de7546c2a870d4d0c02fef) Thanks [@skoshx](https://github.com/skoshx)! - ESLint adapter now respects rule `requires` gates. Rules that require capabilities the project doesn't have (like `ssr` or `react-router:8`) are now correctly skipped when capabilities are declared, matching the CLI behavior. Fixes false errors on dependency bumps when using the ESLint adapter with explicit capabilities.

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

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.9.17

## 0.9.16

### Patch Changes

- [#1846](https://github.com/millionco/react-doctor/pull/1846) [`6313667`](https://github.com/millionco/react-doctor/commit/631366777e01637f3c36b8a8c2ae8f19ba1060e8) Thanks [@aidenybai](https://github.com/aidenybai)! - Disable `require-pnpm-hardening` by default; enable it explicitly through `rules` when wanted. Describe await parallelization as a conditional opportunity, preserving ordering, resource limits, and error semantics. Recognize local Promise.all/allSettled collectors and stop describing async array callbacks as sequential.

- Updated dependencies [[`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`6313667`](https://github.com/millionco/react-doctor/commit/631366777e01637f3c36b8a8c2ae8f19ba1060e8), [`3242a81`](https://github.com/millionco/react-doctor/commit/3242a81b1596055da3207f735e873b4ce81fae13), [`8a950f0`](https://github.com/millionco/react-doctor/commit/8a950f04477696e1dee1a509b3c25780f2837389), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147), [`23d6160`](https://github.com/millionco/react-doctor/commit/23d6160174fb92e9a66583eec51562ebd6554147)]:
  - oxlint-plugin-react-doctor@0.9.16

## 0.9.15

### Patch Changes

- [#1814](https://github.com/millionco/react-doctor/pull/1814) [`499a020`](https://github.com/millionco/react-doctor/commit/499a0208fca5c0422b713bdedf2b83fcc8e29d20) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop `no-impure-state-updater` reporting callbacks handed to a helper that merely runs them (`run(async () => setValue("x"))`). Only a wrapper that forwards its parameter into a React setter's updater slot still counts as an updater.

  Stop `nextjs-no-side-effect-in-get-handler` reporting `.set()` on a `Headers` object the helper constructs itself; mutations on stores the helper did not create still report.

  Treat a ternary between static values (`hasHeader ? 0 : 16`) as static spacing in `rn-scrollview-dynamic-padding`, and reword its recommendation to name the matching `contentInset` edge and its iOS-only scope.

  Accept a Zustand `store.setState(awaitedValue)` re-sync as a cache update in `query-mutation-missing-invalidation`; plain UI-state writes and non-store bindings still report.

- Updated dependencies [[`83466a8`](https://github.com/millionco/react-doctor/commit/83466a8faae436c902e8f602e7363ea3e23354d5), [`499a020`](https://github.com/millionco/react-doctor/commit/499a0208fca5c0422b713bdedf2b83fcc8e29d20), [`922616f`](https://github.com/millionco/react-doctor/commit/922616f08db7d48463b1495e4dbdb699fc3d7c34)]:
  - oxlint-plugin-react-doctor@0.9.15

## 0.9.14

### Patch Changes

- [#1801](https://github.com/millionco/react-doctor/pull/1801) [`fd64d26`](https://github.com/millionco/react-doctor/commit/fd64d2605481e241ada5561b01a635f2cd923b6a) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop reporting local service `.use()` methods as React hooks. Preserve diagnostics for React namespace calls, including aliases and CommonJS imports.

  Only recommend `setAnimationLoop` when a recursive animation frame callback renders through a known Three.js renderer. Leave independent 2D canvas and DOM loops alone, including files that also import Three.js.

- [#1802](https://github.com/millionco/react-doctor/pull/1802) [`c9e3e15`](https://github.com/millionco/react-doctor/commit/c9e3e1590e06ed3b776af5f21dda38a060b9eef9) Thanks [@aidenybai](https://github.com/aidenybai)! - Retire 33 low-value rule IDs while keeping them registered as silent compatibility entries. Make 26 cleanup, migration, performance, and security-review rules opt-in. Existing rule configurations still load; default scans no longer report these recommendations as defects.

- Updated dependencies [[`1239043`](https://github.com/millionco/react-doctor/commit/1239043c65a55c1e1755087536fdb3f3f18c5734), [`ff7dd67`](https://github.com/millionco/react-doctor/commit/ff7dd679e8b9939a7dd8f828a530559a275836f7), [`0fbef9b`](https://github.com/millionco/react-doctor/commit/0fbef9b01162d301167be6ca6b5263714610f4e5), [`6ac8b71`](https://github.com/millionco/react-doctor/commit/6ac8b71985123ce43f7219965e188bdecf11f7b8), [`dfcde10`](https://github.com/millionco/react-doctor/commit/dfcde1035aca34e7bb8fbeea8da78cead7cc20e9), [`fd64d26`](https://github.com/millionco/react-doctor/commit/fd64d2605481e241ada5561b01a635f2cd923b6a), [`576d756`](https://github.com/millionco/react-doctor/commit/576d7563ffc7a6208cd77d3e3ec81d7f91bf6143), [`2e3f6eb`](https://github.com/millionco/react-doctor/commit/2e3f6eb98a0eec411b3adf87d8205d3d654538ac), [`c9e3e15`](https://github.com/millionco/react-doctor/commit/c9e3e1590e06ed3b776af5f21dda38a060b9eef9)]:
  - oxlint-plugin-react-doctor@0.9.14

## 0.9.13

### Patch Changes

- [#1652](https://github.com/millionco/react-doctor/pull/1652) [`f7efb7d`](https://github.com/millionco/react-doctor/commit/f7efb7d1c4fc564fa647a0dc26c48867da9166c9) Thanks [@aidenybai](https://github.com/aidenybai)! - Keep ESLint presets on React Doctor's curated low-noise rule behavior and honor configured capabilities when a rule declares `disabledWhen`, including suppressing manual-memoization diagnostics for React Compiler projects.

- [#1723](https://github.com/millionco/react-doctor/pull/1723) [`e1d4c51`](https://github.com/millionco/react-doctor/commit/e1d4c51abfd9d15ec96f5001259c3e8f332f7d50) Thanks [@skoshx](https://github.com/skoshx)! - Prevent `rn-no-raw-text` reports for `<fbt>` content passed through verified React Native text wrappers.

- [#1725](https://github.com/millionco/react-doctor/pull/1725) [`0f59a3b`](https://github.com/millionco/react-doctor/commit/0f59a3b84dd5233f6bcf5e4a621da6699c432405) Thanks [@aidenybai](https://github.com/aidenybai)! - Run `test-noise` rules in ambiguous product-named directories such as `tools`, `demo`, and `migrations` when they are below a recognized application source root. Explicit test surfaces and root-level tooling or example directories remain excluded.

- [#1654](https://github.com/millionco/react-doctor/pull/1654) [`6416370`](https://github.com/millionco/react-doctor/commit/6416370836deaa0a09189343a8579fb3f5d13494) Thanks [@aidenybai](https://github.com/aidenybai)! - Add component-composition and correctness rules for shadcn, Radix UI, Base UI, React Aria, TanStack Table, and TanStack Virtual behind six new project capabilities (`shadcn` from `components.json`; the rest from their package dependencies). Dialog surfaces that render no title part and carry no accessible name are reported across all three libraries (shadcn DialogContent/SheetContent/AlertDialogContent/DrawerContent, Radix Dialog.Content and AlertDialog.Content, Base UI Dialog.Popup and AlertDialog.Popup). Icon-sized shadcn Buttons with no accessible name, shadcn FormItem fields wrapping a FormControl without a FormLabel, and Base UI Field.Root controls without a Field.Label are reported as unlabeled. Raw Input, Textarea, and Button controls placed directly inside shadcn InputGroup are reported in favor of its InputGroupInput, InputGroupTextarea, and InputGroupAddon parts, and presence-only `data-[selected]:` / `data-[disabled]:` Tailwind variants on command items are reported because cmdk renders both attributes as `"true"` or `"false"`. TanStack Form submit handlers that call the form's `handleSubmit` without `event.preventDefault()` are reported because the browser still performs a native full-page submission. Tabs triggers provably inside the root without the list part are reported for shadcn, Radix, and Base UI; the existing `shadcn-tabs-trigger-requires-list` rule is now enabled by default for shadcn projects through the capability gate and no longer risks false positives on extracted trigger subcomponents. React Aria Dialogs without a Heading or aria-label are reported as unnamed. TanStack Table `data`/`columns` options that provably get a new array identity every render (inline literals, render-scoped const arrays, fresh `?? []` fallbacks, inline `.filter()`/`.map()` transforms) are reported for rebuilding row and column models each render and looping auto-reset features, and elements measured by TanStack Virtual's `measureElement` without a `data-index` attribute are reported because the virtualizer drops the measurement.

- Updated dependencies [[`ffc2d14`](https://github.com/millionco/react-doctor/commit/ffc2d142545167107b11908f004d764ac4e31399), [`f7efb7d`](https://github.com/millionco/react-doctor/commit/f7efb7d1c4fc564fa647a0dc26c48867da9166c9), [`05ef989`](https://github.com/millionco/react-doctor/commit/05ef98926de787b01e817c8853101d6c31e2071a), [`a04b933`](https://github.com/millionco/react-doctor/commit/a04b933c027f6addf4161ba0df1c11eb8922b879), [`adc3a91`](https://github.com/millionco/react-doctor/commit/adc3a9129190315263a5fa92bda7ea3e3e2ba94a), [`2c4560f`](https://github.com/millionco/react-doctor/commit/2c4560fc0abbf70f1574fe847402d320347d061e), [`e1d4c51`](https://github.com/millionco/react-doctor/commit/e1d4c51abfd9d15ec96f5001259c3e8f332f7d50), [`905607f`](https://github.com/millionco/react-doctor/commit/905607f7fc2240304cbad5f41d3ad496eab06b17), [`17eeeb5`](https://github.com/millionco/react-doctor/commit/17eeeb5367177e6a3ba814ca8d107d009addc9dc), [`afa1780`](https://github.com/millionco/react-doctor/commit/afa1780254bfd72175e6d0025841560582d32ad1), [`025d69d`](https://github.com/millionco/react-doctor/commit/025d69d701581092632caa87ea59e5a719094ab9), [`0f59a3b`](https://github.com/millionco/react-doctor/commit/0f59a3b84dd5233f6bcf5e4a621da6699c432405), [`5bc88ae`](https://github.com/millionco/react-doctor/commit/5bc88ae6a0cd7518ffa8c6348f9176868d00ea77), [`4bf7aff`](https://github.com/millionco/react-doctor/commit/4bf7aff4398383adb6b3dace48f72050dfd195a6), [`bd08406`](https://github.com/millionco/react-doctor/commit/bd08406381618785181aedf8bee956047ad107d3), [`2b0f06e`](https://github.com/millionco/react-doctor/commit/2b0f06ec70943f083d8893f8a1b989eba2ae40c6), [`8c2f03a`](https://github.com/millionco/react-doctor/commit/8c2f03aea9885f24da8f2002e85a32ac186bf5bf), [`6416370`](https://github.com/millionco/react-doctor/commit/6416370836deaa0a09189343a8579fb3f5d13494), [`28d4343`](https://github.com/millionco/react-doctor/commit/28d4343e4d90a8d80c0fdb5eac0173bdd8826866)]:
  - oxlint-plugin-react-doctor@0.9.13

## 0.9.12

### Patch Changes

- [#1642](https://github.com/millionco/react-doctor/pull/1642) [`7b7bfe7`](https://github.com/millionco/react-doctor/commit/7b7bfe7c1ecc1d31a5fb591756ef34060fd916f1) Thanks [@aidenybai](https://github.com/aidenybai)! - Make every ported React and accessibility rule match its pinned upstream test contract while preserving React Doctor's lower-noise curated defaults.

- [#1644](https://github.com/millionco/react-doctor/pull/1644) [`d908bb1`](https://github.com/millionco/react-doctor/commit/d908bb115210e3b412a83ae66780d8596125f838) Thanks [@aidenybai](https://github.com/aidenybai)! - Trace hydration decisions through imported browser helpers, report passive media-capability branch flicker, preserve committed-DOM state synchronization through local helpers, and exclude test-only dependency stubs from production diagnostics.

- [#1633](https://github.com/millionco/react-doctor/pull/1633) [`bea01b8`](https://github.com/millionco/react-doctor/commit/bea01b8cf5e6d29db7793f86ce6a13f0b3c7823e) Thanks [@aidenybai](https://github.com/aidenybai)! - Add precise Three.js and React Three Fiber diagnostics for missing custom-geometry UVs, normal-mapped geometry without normals, unlit PBR materials, and strongly metallic materials without environment lighting.

- [#1629](https://github.com/millionco/react-doctor/pull/1629) [`8dfb013`](https://github.com/millionco/react-doctor/commit/8dfb01306772760201e75ea1478368390eddf58f) Thanks [@aidenybai](https://github.com/aidenybai)! - Add comprehensive React Three Fiber, Three.js, WebGPU, GLSL, postprocessing, and GPU-computation diagnostics covering scene and camera setup, renderer lifecycle, resize behavior, loading, animation, controls, materials, uniforms, textures, lighting, shadows, render targets, buffer uploads, instancing, cleanup, and GPU-oriented performance patterns.

- Updated dependencies [[`f1899d2`](https://github.com/millionco/react-doctor/commit/f1899d2e57ad35f016323e77592e000dce293439), [`7b7bfe7`](https://github.com/millionco/react-doctor/commit/7b7bfe7c1ecc1d31a5fb591756ef34060fd916f1), [`d908bb1`](https://github.com/millionco/react-doctor/commit/d908bb115210e3b412a83ae66780d8596125f838), [`51e198d`](https://github.com/millionco/react-doctor/commit/51e198db8bcbd61ad896098bb4985376641a0f69), [`0f3995b`](https://github.com/millionco/react-doctor/commit/0f3995b822ad9fdbd355eda05c8568f67643a31c), [`bea01b8`](https://github.com/millionco/react-doctor/commit/bea01b8cf5e6d29db7793f86ce6a13f0b3c7823e), [`8dfb013`](https://github.com/millionco/react-doctor/commit/8dfb01306772760201e75ea1478368390eddf58f), [`b49f499`](https://github.com/millionco/react-doctor/commit/b49f49984055a505b80de2bb1530efe7e7286619)]:
  - oxlint-plugin-react-doctor@0.9.12

## 0.9.11

### Patch Changes

- Updated dependencies [[`27a39de`](https://github.com/millionco/react-doctor/commit/27a39dede7ae41adb8895aefc589800bc56e6bc9)]:
  - oxlint-plugin-react-doctor@0.9.11

## 0.9.10

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.9.10

## 0.9.9

### Patch Changes

- Updated dependencies [[`7f028ea`](https://github.com/millionco/react-doctor/commit/7f028ea904da08bba8e108b92a0d2bfb84254f2e)]:
  - oxlint-plugin-react-doctor@0.9.9

## 0.9.8

### Patch Changes

- [#1590](https://github.com/millionco/react-doctor/pull/1590) [`13138a4`](https://github.com/millionco/react-doctor/commit/13138a4af515938a49a2e467d3922d2ef4f35fb4) Thanks [@aidenybai](https://github.com/aidenybai)! - Harden scan orchestration and cache persistence, modernize the Effect runtime, simplify package boundaries and analyzers, share cycle and suppression analysis, keep workflow paths inside the repository, and remove unused internals.

- Updated dependencies [[`f27fd5d`](https://github.com/millionco/react-doctor/commit/f27fd5d136371c8164675ddf52da3742e248f7d8), [`13138a4`](https://github.com/millionco/react-doctor/commit/13138a4af515938a49a2e467d3922d2ef4f35fb4)]:
  - oxlint-plugin-react-doctor@0.9.8

## 0.9.7

### Patch Changes

- Updated dependencies [[`3299454`](https://github.com/millionco/react-doctor/commit/3299454344b7ad44909a2d758fe1d4352b5e3e73)]:
  - oxlint-plugin-react-doctor@0.9.7

## 0.9.6

### Patch Changes

- [#1599](https://github.com/millionco/react-doctor/pull/1599) [`a4d2c5c`](https://github.com/millionco/react-doctor/commit/a4d2c5c8bf45c3e38f07e2ffbaae5fe4443f5754) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize browser media capability and playback lifecycles without masking unrelated prop-driven state adjustments, and resolve cross-file helpers with dotted basenames.

- [#1597](https://github.com/millionco/react-doctor/pull/1597) [`4ffeb2c`](https://github.com/millionco/react-doctor/commit/4ffeb2cb71e195d21d3693a7578be7f74ee78d19) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix derived-state detection through render-updated refs and avoid flagging finite timer lifecycle shutdowns as prop-driven state adjustments.

- Updated dependencies [[`a4d2c5c`](https://github.com/millionco/react-doctor/commit/a4d2c5c8bf45c3e38f07e2ffbaae5fe4443f5754), [`4ffeb2c`](https://github.com/millionco/react-doctor/commit/4ffeb2cb71e195d21d3693a7578be7f74ee78d19), [`d62caa5`](https://github.com/millionco/react-doctor/commit/d62caa575f9bcf2abca5933f2899dd907a3d344d)]:
  - oxlint-plugin-react-doctor@0.9.6

## 0.9.5

### Patch Changes

- [#1579](https://github.com/millionco/react-doctor/pull/1579) [`0efadda`](https://github.com/millionco/react-doctor/commit/0efadda676fb773dad60b311d4d5d46c2f99be71) Thanks [@aidenybai](https://github.com/aidenybai)! - Preserve resource-lifecycle resets, controlled state fallbacks, and prop-originated synchronization without hiding genuine child-owned state handoffs.

- Updated dependencies [[`8b97fdc`](https://github.com/millionco/react-doctor/commit/8b97fdcb4014160bb2df916ad6dead9924f10266), [`25dbf6d`](https://github.com/millionco/react-doctor/commit/25dbf6d92524f2495e6f81bdc68b710ce434bc69), [`881ecfe`](https://github.com/millionco/react-doctor/commit/881ecfe674b8ae630953b5f31f418ac1f52730e1), [`0efadda`](https://github.com/millionco/react-doctor/commit/0efadda676fb773dad60b311d4d5d46c2f99be71), [`bafef41`](https://github.com/millionco/react-doctor/commit/bafef41699dec8ec228d89c831ff16c2f09f28a1)]:
  - oxlint-plugin-react-doctor@0.9.5

## 0.9.4

### Patch Changes

- [#1547](https://github.com/millionco/react-doctor/pull/1547) [`f7dbdfa`](https://github.com/millionco/react-doctor/commit/f7dbdfa399bddb16c5d0e4ba180fb3a1d297448d) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating a resource failure latch as an all-state prop reset.

- [#1561](https://github.com/millionco/react-doctor/pull/1561) [`44922d6`](https://github.com/millionco/react-doctor/commit/44922d67821680d6622809be43bc5b951e294a6e) Thanks [@aidenybai](https://github.com/aidenybai)! - Limit missing button type diagnostics to form-owned buttons and report broken literal fragment links.

- [#1562](https://github.com/millionco/react-doctor/pull/1562) [`cc28626`](https://github.com/millionco/react-doctor/commit/cc2862666bf694fe8de84d66f3d276ce023c3c41) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an opt-in diagnostic for effects that let externally controlled selection changes move focus.

- [#1545](https://github.com/millionco/react-doctor/pull/1545) [`b02bc69`](https://github.com/millionco/react-doctor/commit/b02bc694f134fc856ad1e17304a93e0aba3e31a6) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect local state chains isolated from an effect's external resource cleanup path.

- [#1563](https://github.com/millionco/react-doctor/pull/1563) [`85e1052`](https://github.com/millionco/react-doctor/commit/85e1052289a7a9cb7ba09bf5fb6d991415bca979) Thanks [@aidenybai](https://github.com/aidenybai)! - Add an opt-in diagnostic for stale-request guards backed by passively synchronized owner refs.

- [#1556](https://github.com/millionco/react-doctor/pull/1556) [`4c61080`](https://github.com/millionco/react-doctor/commit/4c610803cb5af467776a275a7c27c9e916c08280) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect stale async responses that clear error state owned by a newer request.

- [#987](https://github.com/millionco/react-doctor/pull/987) [`3acb41b`](https://github.com/millionco/react-doctor/commit/3acb41bad67aeac2e3c6da222d67aef7e1aebf4d) Thanks [@cursor](https://github.com/apps/cursor)! - Use canonical rule titles, severity-aware metadata, and working React Doctor documentation URLs.

- [#1568](https://github.com/millionco/react-doctor/pull/1568) [`3466fe1`](https://github.com/millionco/react-doctor/commit/3466fe11d7b2962ec26f9853d573a5d886a6b441) Thanks [@aidenybai](https://github.com/aidenybai)! - Make effect cleanup analysis scale linearly across files with many retained timer and listener callbacks.

- [#1557](https://github.com/millionco/react-doctor/pull/1557) [`4e4740d`](https://github.com/millionco/react-doctor/commit/4e4740dde3bd9c4c62a7efdf5c858293fab7b5eb) Thanks [@aidenybai](https://github.com/aidenybai)! - Ignore TypeScript type-only identifiers when tracing data passed to parent callbacks.

- [#1038](https://github.com/millionco/react-doctor/pull/1038) [`a34d6a1`](https://github.com/millionco/react-doctor/commit/a34d6a159e9eed004ba3d2b1f37b4dc463a08482) Thanks [@cursor](https://github.com/apps/cursor)! - Apply React Native content-container checks to LegendList consistently with FlashList.

- [#1554](https://github.com/millionco/react-doctor/pull/1554) [`91ebe85`](https://github.com/millionco/react-doctor/commit/91ebe85fdc3731219d558f7253cfee7976783c41) Thanks [@aidenybai](https://github.com/aidenybai)! - Report symbol-only controls that lack a meaningful accessible name.

- [#1564](https://github.com/millionco/react-doctor/pull/1564) [`3a93a34`](https://github.com/millionco/react-doctor/commit/3a93a34beb050a4b55a34b5ac3f6f5b23a07be58) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize callable subscription disposers, exhaustive disposer collections, and guarded effect-local timer cleanup paths.

- [#1544](https://github.com/millionco/react-doctor/pull/1544) [`8a22de1`](https://github.com/millionco/react-doctor/commit/8a22de1263826531e7c0c5eeccac860739570b2a) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid reporting `rerender-lazy-ref-init` for empty built-in registry constructors.

- [#1546](https://github.com/millionco/react-doctor/pull/1546) [`7f29eca`](https://github.com/millionco/react-doctor/commit/7f29ecaa32a1b399098d531e4002bb2f666158db) Thanks [@aidenybai](https://github.com/aidenybai)! - Ignore resource-keyed media failure latch resets in no-adjust-state-on-prop-change.

- [#1555](https://github.com/millionco/react-doctor/pull/1555) [`37427c9`](https://github.com/millionco/react-doctor/commit/37427c915ca3d7ae219900f3c17d04e6840a8796) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize observer reconnect helpers that release each replacement and the latest observer on cleanup.

- Updated dependencies [[`f7dbdfa`](https://github.com/millionco/react-doctor/commit/f7dbdfa399bddb16c5d0e4ba180fb3a1d297448d), [`44922d6`](https://github.com/millionco/react-doctor/commit/44922d67821680d6622809be43bc5b951e294a6e), [`cc28626`](https://github.com/millionco/react-doctor/commit/cc2862666bf694fe8de84d66f3d276ce023c3c41), [`b02bc69`](https://github.com/millionco/react-doctor/commit/b02bc694f134fc856ad1e17304a93e0aba3e31a6), [`85e1052`](https://github.com/millionco/react-doctor/commit/85e1052289a7a9cb7ba09bf5fb6d991415bca979), [`4c61080`](https://github.com/millionco/react-doctor/commit/4c610803cb5af467776a275a7c27c9e916c08280), [`02e3188`](https://github.com/millionco/react-doctor/commit/02e3188d4b307c04cc8cbf0395b50fe20755d7c7), [`48ec9a8`](https://github.com/millionco/react-doctor/commit/48ec9a802077749f3ec7534a5cac00397d4dd4df), [`afd60db`](https://github.com/millionco/react-doctor/commit/afd60dbe694a20feeba3b15e594ebf36d15f9af5), [`3466fe1`](https://github.com/millionco/react-doctor/commit/3466fe11d7b2962ec26f9853d573a5d886a6b441), [`4e4740d`](https://github.com/millionco/react-doctor/commit/4e4740dde3bd9c4c62a7efdf5c858293fab7b5eb), [`a34d6a1`](https://github.com/millionco/react-doctor/commit/a34d6a159e9eed004ba3d2b1f37b4dc463a08482), [`91ebe85`](https://github.com/millionco/react-doctor/commit/91ebe85fdc3731219d558f7253cfee7976783c41), [`3a93a34`](https://github.com/millionco/react-doctor/commit/3a93a34beb050a4b55a34b5ac3f6f5b23a07be58), [`8a22de1`](https://github.com/millionco/react-doctor/commit/8a22de1263826531e7c0c5eeccac860739570b2a), [`19f2148`](https://github.com/millionco/react-doctor/commit/19f2148e0004278b31d63863d9116b9a4f1f1c0f), [`7f29eca`](https://github.com/millionco/react-doctor/commit/7f29ecaa32a1b399098d531e4002bb2f666158db), [`37427c9`](https://github.com/millionco/react-doctor/commit/37427c915ca3d7ae219900f3c17d04e6840a8796)]:
  - oxlint-plugin-react-doctor@0.9.4

## 0.9.3

### Patch Changes

- [#1511](https://github.com/millionco/react-doctor/pull/1511) [`fb5f881`](https://github.com/millionco/react-doctor/commit/fb5f881e74b5793cf9469d7a31dcda57aa1a5086) Thanks [@aidenybai](https://github.com/aidenybai)! - Treat custom Hook calls as opaque in `no-effect-with-fresh-deps`.

- Updated dependencies [[`83f3ff8`](https://github.com/millionco/react-doctor/commit/83f3ff8ac7c231603e9488e322039b021099a85b), [`3d67ca1`](https://github.com/millionco/react-doctor/commit/3d67ca13a209401e90b132529437e453e13cf06e), [`1098b9c`](https://github.com/millionco/react-doctor/commit/1098b9c10ee33403665eac10dd834381b038af63), [`c126684`](https://github.com/millionco/react-doctor/commit/c126684f01b3726745c6fce2b58a61e63691e5e6), [`992205a`](https://github.com/millionco/react-doctor/commit/992205a31b77a7fd6d81273908c349a2d8757bca), [`8402820`](https://github.com/millionco/react-doctor/commit/840282041174b4a95e894e812bddaeb9a7df5cc5), [`de6d280`](https://github.com/millionco/react-doctor/commit/de6d2802c47869fbde38340c3c9716b8ddf3a394), [`0cc5efb`](https://github.com/millionco/react-doctor/commit/0cc5efbf210439d76b7c78a90e826a0ccdb49b08), [`d81eeda`](https://github.com/millionco/react-doctor/commit/d81eedac8e006dec65db8c610ae966c2c5136be9), [`16972ae`](https://github.com/millionco/react-doctor/commit/16972aeb834ed29914ea9d948f0caa6efa23a7e4), [`5f23826`](https://github.com/millionco/react-doctor/commit/5f23826cea5f828e821cec5dd60d7fa94d2c3e5a), [`c6bdd2d`](https://github.com/millionco/react-doctor/commit/c6bdd2d42b8543727696ed53e956224a4adb4bc0), [`57743f8`](https://github.com/millionco/react-doctor/commit/57743f827d17ec5e70fb33d386ea3f7f622c5479), [`1938763`](https://github.com/millionco/react-doctor/commit/19387631f2c49342c51597445459ce621ff4df21), [`29e35d5`](https://github.com/millionco/react-doctor/commit/29e35d59bd1ab5ee50caee836b2c29f06ab6ac08), [`01ca0b3`](https://github.com/millionco/react-doctor/commit/01ca0b3f1ea0222615c9713a3cbf426b18edd44b), [`69d19b5`](https://github.com/millionco/react-doctor/commit/69d19b516fc323aad3e2f0cd4f3fd52a7b949031), [`2db2a97`](https://github.com/millionco/react-doctor/commit/2db2a972833dd2bf618af08be8d7bfb7beaa4f73), [`5268cb4`](https://github.com/millionco/react-doctor/commit/5268cb4c5df8ed9fd69b8d679c026bb0fcf561b7), [`3728102`](https://github.com/millionco/react-doctor/commit/3728102af1143bfae5fbfa6fb3356491ee567289), [`b10cd4c`](https://github.com/millionco/react-doctor/commit/b10cd4c6a198e4af9837354071436dbf22f86578), [`9418a1c`](https://github.com/millionco/react-doctor/commit/9418a1c01f462fd4ac9abae92fb9f2a0e5e26fb6), [`444e177`](https://github.com/millionco/react-doctor/commit/444e177e2fa96816ec75e9f67d01ba524a597180), [`8170ba2`](https://github.com/millionco/react-doctor/commit/8170ba24e8e5e5bbf44c32c2d1ecdd19ee9090b4), [`65539af`](https://github.com/millionco/react-doctor/commit/65539afe9b9bd32967057055c0f07f6117aead9a), [`b07af9d`](https://github.com/millionco/react-doctor/commit/b07af9db5f89175c9637040bab67599ca773d5ad), [`d6f02bb`](https://github.com/millionco/react-doctor/commit/d6f02bbcbf00f472b48761ae22b7efe77f694edc), [`9512488`](https://github.com/millionco/react-doctor/commit/9512488a5e99a6b0354dc6def2acd92494ac6084), [`adcee58`](https://github.com/millionco/react-doctor/commit/adcee586ad407574d98600bd0361efb18be69136), [`1f6e181`](https://github.com/millionco/react-doctor/commit/1f6e181d389e0b731d1b5c3681e48f702e8e6c8e), [`6b64dfa`](https://github.com/millionco/react-doctor/commit/6b64dfaf9e973139d1df2d09f405c9d916e158a3), [`c672551`](https://github.com/millionco/react-doctor/commit/c672551e42ab3634de809a080cbf5ba1a1ebe432), [`a81b3d6`](https://github.com/millionco/react-doctor/commit/a81b3d657314d0d9c21c6a71db6ca12fe3eb949f), [`660200e`](https://github.com/millionco/react-doctor/commit/660200e54a330df587e2a9357aac5f7602f18093), [`8715808`](https://github.com/millionco/react-doctor/commit/8715808c20a3761330cafb0a97ee5419bbfdbcee), [`3a0b9a0`](https://github.com/millionco/react-doctor/commit/3a0b9a0c5e88c2b330bc300342cc5fc91df70ca9), [`2992a03`](https://github.com/millionco/react-doctor/commit/2992a03f2ecb029dad5e5c021404adb8b3c548d8), [`443082a`](https://github.com/millionco/react-doctor/commit/443082ae30224a2b004e9aeaa4784582a60d53c0), [`bf470d5`](https://github.com/millionco/react-doctor/commit/bf470d50fedfd03ddf977018a6a1969b565244ce), [`b479d7d`](https://github.com/millionco/react-doctor/commit/b479d7d7771d59c642849e32c5a6c804197a50c6), [`a9a1f40`](https://github.com/millionco/react-doctor/commit/a9a1f40c8b45aae1e1bb29eecfb62588644f0918), [`5dc936e`](https://github.com/millionco/react-doctor/commit/5dc936e111fda0d77bc7a8a36ece3b1ec6b9bf27), [`fb5f881`](https://github.com/millionco/react-doctor/commit/fb5f881e74b5793cf9469d7a31dcda57aa1a5086), [`a8115b8`](https://github.com/millionco/react-doctor/commit/a8115b8257314356820701c4094823bd945d98bf), [`3bc63ea`](https://github.com/millionco/react-doctor/commit/3bc63ea399ee4d8983364fa97416fa27a89a27aa), [`811a2ff`](https://github.com/millionco/react-doctor/commit/811a2ff33a52b7cdce8ab8d6a51cba5ff9d019d8)]:
  - oxlint-plugin-react-doctor@0.9.3

## 0.9.2

### Patch Changes

- Updated dependencies [[`4fbab2d`](https://github.com/millionco/react-doctor/commit/4fbab2ddc8a3e808afe90a291325b4da0f7817ab), [`4ebd0a0`](https://github.com/millionco/react-doctor/commit/4ebd0a0706a4014edb62ec5bcfd369bac3a23901), [`49c5c1e`](https://github.com/millionco/react-doctor/commit/49c5c1e8370ed153bc66bb36142e6e20341ae428), [`846c2df`](https://github.com/millionco/react-doctor/commit/846c2df84465d6ebce31ea894669afc5c28ae01f), [`b1b62db`](https://github.com/millionco/react-doctor/commit/b1b62db71d43b6d34ca5108f5598b9e2f6392f91), [`5d2f66d`](https://github.com/millionco/react-doctor/commit/5d2f66d055447e3d91b725564e735fb87c25f8d9)]:
  - oxlint-plugin-react-doctor@0.9.2

## 0.9.1

### Patch Changes

- Updated dependencies [[`1e67af0`](https://github.com/millionco/react-doctor/commit/1e67af03fec0991aaa9607fdf1b7e8719a63614c), [`707378a`](https://github.com/millionco/react-doctor/commit/707378adbff159480c1182a578f109bc97014624), [`8765ca3`](https://github.com/millionco/react-doctor/commit/8765ca32742e03957957dcc5f12d3c913c46a4bc), [`db9d300`](https://github.com/millionco/react-doctor/commit/db9d30034303d1e1b959441e036df14afc81957d)]:
  - oxlint-plugin-react-doctor@0.9.1

## 0.9.0

### Patch Changes

- Updated dependencies [[`3d7ea66`](https://github.com/millionco/react-doctor/commit/3d7ea66c3f45fa55828559fce5cc38e879b9907a), [`599e30d`](https://github.com/millionco/react-doctor/commit/599e30d9e1ce4a526e5ba28d801452938f5618c0), [`76263ec`](https://github.com/millionco/react-doctor/commit/76263ecc08496003fd7f8e750cc0b044b427a042)]:
  - oxlint-plugin-react-doctor@0.9.0

## 0.8.3

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.8.3

## 0.8.2

### Patch Changes

- [#1402](https://github.com/millionco/react-doctor/pull/1402) [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1) Thanks [@aidenybai](https://github.com/aidenybai)! - Add four async effect safety diagnostics for unguarded async event handlers, loading flags that can remain stuck, unhandled promise side effects in effects, and stale state writes after awaited effect work.

- [#1402](https://github.com/millionco/react-doctor/pull/1402) [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1) Thanks [@aidenybai](https://github.com/aidenybai)! - Add seven resource-lifecycle diagnostics for class teardown, debounced callbacks, listener identity, observers, animation-frame loops, and effect wrappers that discard cleanup returns.

- [#1402](https://github.com/millionco/react-doctor/pull/1402) [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1) Thanks [@aidenybai](https://github.com/aidenybai)! - Add five state-update correctness diagnostics for stale boolean toggles, same-reference mutation, updater side effects, undefined-clobbered defaults, and overbroad props dependencies.

- [#1410](https://github.com/millionco/react-doctor/pull/1410) [`e6a1557`](https://github.com/millionco/react-doctor/commit/e6a155763ee4a1dd23be6dd60e4beecaf7182ae0) Thanks [@aidenybai](https://github.com/aidenybai)! - Detect in-place mutation of proven Zustand state snapshots that can prevent subscriber updates.

- Updated dependencies [[`5b468f8`](https://github.com/millionco/react-doctor/commit/5b468f8a929cd210c93d015f1ba9cb9987e1d7b5), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`b4556e3`](https://github.com/millionco/react-doctor/commit/b4556e31d8804e4c8442ae6a5f198373b94fd378), [`7eca0ee`](https://github.com/millionco/react-doctor/commit/7eca0eebf94abba3e79143cbc08c03bd1da38b1c), [`82c4a12`](https://github.com/millionco/react-doctor/commit/82c4a125c538fd1fd5982c459154fc19388d6ed4), [`f4aa821`](https://github.com/millionco/react-doctor/commit/f4aa8214bfac4b52c5613f25bbad29e68cbeb28d), [`5332cb6`](https://github.com/millionco/react-doctor/commit/5332cb66cf73086cb8c53cbbdbb379d74e5a2e24), [`8c4959b`](https://github.com/millionco/react-doctor/commit/8c4959bb7400a6d5f21cc35a8d54d0ed7faf6971), [`0b0b5ac`](https://github.com/millionco/react-doctor/commit/0b0b5ac52301cbfbb5abdffe4d0d9bf673325a94), [`284b4e4`](https://github.com/millionco/react-doctor/commit/284b4e4e93da7b9ed72f2cbddd72c378737aa0a1), [`6fcd9c9`](https://github.com/millionco/react-doctor/commit/6fcd9c957671b5b7d0b9657260ea1706f73869e2), [`21221c2`](https://github.com/millionco/react-doctor/commit/21221c2d4bc1b9448a32928a582c34ef088236c8), [`fc1b3a3`](https://github.com/millionco/react-doctor/commit/fc1b3a3984e5993c1eb25478cf1c154d3d4ceddc), [`26b4a0c`](https://github.com/millionco/react-doctor/commit/26b4a0ceb1da349ea61073a78f12723e4336c2dc), [`61bf03e`](https://github.com/millionco/react-doctor/commit/61bf03eedcc602b2e21c45e1a5f2e3f012c7201c), [`af33723`](https://github.com/millionco/react-doctor/commit/af337232873fa5c96ec69fac453868f14a9be071), [`8e5ae45`](https://github.com/millionco/react-doctor/commit/8e5ae45dd3e93e6df263b37d0179403da5a9a170), [`3598138`](https://github.com/millionco/react-doctor/commit/3598138c7bdd55dac55bf17bc72ccfef1e4c2efd), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`f5f13b8`](https://github.com/millionco/react-doctor/commit/f5f13b877ab2096312e60d5b3413fc3bcf35f428), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`f5f6a79`](https://github.com/millionco/react-doctor/commit/f5f6a79ba247128ae48493cd58bbca9c1e16c1ff), [`d970055`](https://github.com/millionco/react-doctor/commit/d9700556d14a2c48e644512e70c5affe703cba2a), [`b852961`](https://github.com/millionco/react-doctor/commit/b8529619bdb06251314dd398c650207732ab5024), [`e6a1557`](https://github.com/millionco/react-doctor/commit/e6a155763ee4a1dd23be6dd60e4beecaf7182ae0), [`fe241a9`](https://github.com/millionco/react-doctor/commit/fe241a9723c12673f40d6e3ab42a1fa32e1238b2), [`a4eaedd`](https://github.com/millionco/react-doctor/commit/a4eaeddefecba43688c61edaad3452621ceb73de), [`a667b45`](https://github.com/millionco/react-doctor/commit/a667b4590700c052124994d73ae1aac202655cf0), [`c9f2c4b`](https://github.com/millionco/react-doctor/commit/c9f2c4be53a64dc99bbd2f83ae4e563557add007), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1), [`5774353`](https://github.com/millionco/react-doctor/commit/57743539079f8a8c49fe9d2119822b27603e3a04), [`a2f9bf4`](https://github.com/millionco/react-doctor/commit/a2f9bf42c0dbc012dab41938008d90c0bd2dc77f), [`cd9ca68`](https://github.com/millionco/react-doctor/commit/cd9ca68faa25d287c02f4bbdc5007e1fbe1c6fc1)]:
  - oxlint-plugin-react-doctor@0.8.2

## 0.8.1

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.8.1

## 0.8.0

### Patch Changes

- [#1350](https://github.com/millionco/react-doctor/pull/1350) [`db5fe10`](https://github.com/millionco/react-doctor/commit/db5fe10229150da08d83f808809bbcd1c640351c) Thanks [@aidenybai](https://github.com/aidenybai)! - Avoid treating human-readable storage key names with camelCase segments as hardcoded secrets.

- [#1354](https://github.com/millionco/react-doctor/pull/1354) [`0f11de1`](https://github.com/millionco/react-doctor/commit/0f11de18bd9ab6e02019b2e49ac7e19f1216135b) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize bounded render-derived equivalents in `exhaustive-deps` dependency lists.

- [#1352](https://github.com/millionco/react-doctor/pull/1352) [`c41f271`](https://github.com/millionco/react-doctor/commit/c41f271c3124d5f64cc7149195e93c4ed97fb6a6) Thanks [@aidenybai](https://github.com/aidenybai)! - Recognize stable values initialized once through `ref.current ??=` in `exhaustive-deps`.

- [#1334](https://github.com/millionco/react-doctor/pull/1334) [`b51022f`](https://github.com/millionco/react-doctor/commit/b51022f8e055ee0db07cce63b6d6e8cf795c4ba5) Thanks [@aidenybai](https://github.com/aidenybai)! - Restore `auth-token-in-web-storage` diagnostics for product API-key records, whose opaque IDs can be usable credentials, and follow web-storage aliases, factories, and local helper functions.

- Updated dependencies [[`cf7ada5`](https://github.com/millionco/react-doctor/commit/cf7ada5839156399e054b8e47bba1d54122f75b8), [`ac392cb`](https://github.com/millionco/react-doctor/commit/ac392cbbc02e77d7e62aa30d34ed6985860b394c), [`b30fb80`](https://github.com/millionco/react-doctor/commit/b30fb80a6d96de3a4d4c7f5d12cebb9acc5474a8), [`0ff57fa`](https://github.com/millionco/react-doctor/commit/0ff57fa57c6f81330f804d9ca94cab3139c20545), [`b2f3c9c`](https://github.com/millionco/react-doctor/commit/b2f3c9c463f5f04dd6d7c2d09621ff9edcc7144f), [`9aa98b9`](https://github.com/millionco/react-doctor/commit/9aa98b94e301f4038a1b6cf85301f6fe872d4d8a), [`44d3ad8`](https://github.com/millionco/react-doctor/commit/44d3ad879d28ea47248a8060485ee9d08e8b0c89), [`3c90f14`](https://github.com/millionco/react-doctor/commit/3c90f14c906778515fabab8615117ce5770b6ae2), [`f563205`](https://github.com/millionco/react-doctor/commit/f563205ee092aa93202964c05ff739c00ba74541), [`7eb7428`](https://github.com/millionco/react-doctor/commit/7eb74283d0ede1749c24f7b21818ac3a7ddcbfc7), [`f59ec54`](https://github.com/millionco/react-doctor/commit/f59ec540c751078decf4599ad52046c97c217ca2), [`a86b5b0`](https://github.com/millionco/react-doctor/commit/a86b5b0e9571e120fd38e3ebffcd0c78a3d458d7), [`d7d38d7`](https://github.com/millionco/react-doctor/commit/d7d38d7c881d8b6d31728fbed28a0ee5974bc818), [`52fc179`](https://github.com/millionco/react-doctor/commit/52fc179e82afbb43f5d562e0c81c2a4def638e94), [`1adf327`](https://github.com/millionco/react-doctor/commit/1adf3278df268d752a6eb3f40c62ebd7e8d84004), [`194cc06`](https://github.com/millionco/react-doctor/commit/194cc06e8c83decb1be71fecb9124009f5b8a837), [`c88a39a`](https://github.com/millionco/react-doctor/commit/c88a39a936c2c96dfd282d3ac74f9264dcd68fea), [`3e6dcfc`](https://github.com/millionco/react-doctor/commit/3e6dcfc21712a8cdb7a43ac63c0ed466039852e1), [`be6d64b`](https://github.com/millionco/react-doctor/commit/be6d64b466596e40a4ee1233b9c6f260944c4286), [`0fbf728`](https://github.com/millionco/react-doctor/commit/0fbf728ec1d6cc70f55d70cea431081b641726e7), [`30e0ff0`](https://github.com/millionco/react-doctor/commit/30e0ff015e974bc9cc5ad22988fb4da1d0884e01), [`11388bf`](https://github.com/millionco/react-doctor/commit/11388bfe2dd82851e46970ffea05d2a87a8fdf29), [`71892af`](https://github.com/millionco/react-doctor/commit/71892afc4651f9354baeb645a0fb77693fbf6f92), [`81da42b`](https://github.com/millionco/react-doctor/commit/81da42bc05a6097d6fd5c4d34afe6c87dc935917), [`e5d5753`](https://github.com/millionco/react-doctor/commit/e5d57534a7bd4b3a42f9f9cc5cb7c3e4f82ee7d2), [`66a1db8`](https://github.com/millionco/react-doctor/commit/66a1db84f4925b2bd919960af6e02b9f66dfaf1a), [`b392093`](https://github.com/millionco/react-doctor/commit/b3920938da9f8d3badbffca0f972f0b583c19a86), [`6c5c91b`](https://github.com/millionco/react-doctor/commit/6c5c91b68c7e089b0dcd7a269a44b8052f846888), [`d8a20e0`](https://github.com/millionco/react-doctor/commit/d8a20e0de7f3707ff9fca132a59f429384d5cc7a), [`f441f59`](https://github.com/millionco/react-doctor/commit/f441f598bb172a92a70c4f425934949042427a51), [`174955c`](https://github.com/millionco/react-doctor/commit/174955c25558a45dc3c8667c6efebb1af16ba8b4), [`bd3655c`](https://github.com/millionco/react-doctor/commit/bd3655c13d25fd43a9946a98a3643235d72ac55d), [`db5fe10`](https://github.com/millionco/react-doctor/commit/db5fe10229150da08d83f808809bbcd1c640351c), [`c1e75f0`](https://github.com/millionco/react-doctor/commit/c1e75f06bab2042469f9e61a23de5efef2b6fbb6), [`796a56d`](https://github.com/millionco/react-doctor/commit/796a56d4f9f86d451568218dd28c1f4edd11ef98), [`558118c`](https://github.com/millionco/react-doctor/commit/558118ca1fe556a2d563b8208d33fe9cd1a65e3d), [`d4db626`](https://github.com/millionco/react-doctor/commit/d4db626555cf2b9eb19e2824ca21a08a37fde631), [`a16e452`](https://github.com/millionco/react-doctor/commit/a16e452648eda8a2c05504219d1af66fd428dbf8), [`d3f54c4`](https://github.com/millionco/react-doctor/commit/d3f54c4c1ddbdd4bf0472c8e74e2c0dccc692a5a), [`e5a5f73`](https://github.com/millionco/react-doctor/commit/e5a5f736992f42f67eaf01db056180eb8ed319cb), [`6325f9c`](https://github.com/millionco/react-doctor/commit/6325f9cea5bef7ae66860835e4251250c522055b), [`e86bc57`](https://github.com/millionco/react-doctor/commit/e86bc57911b836e07227aa213b40130136ae423d), [`4f3848b`](https://github.com/millionco/react-doctor/commit/4f3848b0019590ef38d74e09296059ea6fbc5292), [`093619c`](https://github.com/millionco/react-doctor/commit/093619c3d8a9990586af270c00ed267b027506b4), [`21827da`](https://github.com/millionco/react-doctor/commit/21827da9079291ffdec247a907ff16b796912e95), [`12e9592`](https://github.com/millionco/react-doctor/commit/12e9592da8a7b95c3726ca439c334be7ab2f7ab8), [`c7f61cd`](https://github.com/millionco/react-doctor/commit/c7f61cd4f53fd864bc3299b7f2e359f161aae522), [`95f9937`](https://github.com/millionco/react-doctor/commit/95f99372c0498cc48a3c8829b63511518bf26085), [`0f11de1`](https://github.com/millionco/react-doctor/commit/0f11de18bd9ab6e02019b2e49ac7e19f1216135b), [`1b86dae`](https://github.com/millionco/react-doctor/commit/1b86dae52c98d58e79ece863eee616008b0e0612), [`1a30f2c`](https://github.com/millionco/react-doctor/commit/1a30f2caac12f1678243cb8733dd7bc1b598a9da), [`9e55e1f`](https://github.com/millionco/react-doctor/commit/9e55e1f83f3668e4fc39c8e158984f7976e5c12d), [`c41f271`](https://github.com/millionco/react-doctor/commit/c41f271c3124d5f64cc7149195e93c4ed97fb6a6), [`7e6cdf9`](https://github.com/millionco/react-doctor/commit/7e6cdf920b972a035cc7c5fd405049dbc060ed57), [`544356c`](https://github.com/millionco/react-doctor/commit/544356cb0edcc7240f0268dcc6279fa06dab19ee), [`cc96f47`](https://github.com/millionco/react-doctor/commit/cc96f473248c63e6c058827fc688579ee33aeb5e), [`5f3ba37`](https://github.com/millionco/react-doctor/commit/5f3ba376289fa07ab9e44c649eb290a967009536), [`cf9acf2`](https://github.com/millionco/react-doctor/commit/cf9acf26c22fde1a0a7874efdf598a78b94c4808), [`f94d7b1`](https://github.com/millionco/react-doctor/commit/f94d7b189b5b143c556209a67958556fed53875a), [`c245b9d`](https://github.com/millionco/react-doctor/commit/c245b9d05d7d0c48dc33891b037da21386061955), [`ef328c4`](https://github.com/millionco/react-doctor/commit/ef328c457115ff5e352e7016330b0c6a51386589), [`b51022f`](https://github.com/millionco/react-doctor/commit/b51022f8e055ee0db07cce63b6d6e8cf795c4ba5), [`21043e0`](https://github.com/millionco/react-doctor/commit/21043e024e77e65f0df5122d4330b7c759f0187e), [`418e0b2`](https://github.com/millionco/react-doctor/commit/418e0b210de5cb2c628baeda6704294b4c3b5b13), [`b76aef7`](https://github.com/millionco/react-doctor/commit/b76aef71635c85260fa76c4ab4d02830077a06f3), [`61111f1`](https://github.com/millionco/react-doctor/commit/61111f192a52e8c296b3b0ec7201e4ce3f4b84ae), [`c8a2918`](https://github.com/millionco/react-doctor/commit/c8a29185a03737dea64839d1a8063fbb8b892d79), [`8835214`](https://github.com/millionco/react-doctor/commit/88352149101497bbac80dfef98e07e1f2e6b7747), [`2ba83c3`](https://github.com/millionco/react-doctor/commit/2ba83c3201e364939c76187be2725ed0bbf9daa5)]:
  - oxlint-plugin-react-doctor@0.8.0

## 0.7.9

### Patch Changes

- Updated dependencies [[`9256423`](https://github.com/millionco/react-doctor/commit/9256423342c830e41a2ab71d940e1306b91de91e), [`4829841`](https://github.com/millionco/react-doctor/commit/4829841a4d4a77e64b7fd22faee4446ba2ff955d)]:
  - oxlint-plugin-react-doctor@0.7.9

## 0.7.8

### Patch Changes

- Updated dependencies [[`4a73399`](https://github.com/millionco/react-doctor/commit/4a73399f529580b18546df6addee71b53982f30c), [`760a3b0`](https://github.com/millionco/react-doctor/commit/760a3b009eb445dc3234c923f2ae33e0441f0e60), [`af58965`](https://github.com/millionco/react-doctor/commit/af58965a7233b5b66283ad35b3a651435f1e0de9), [`ed241c3`](https://github.com/millionco/react-doctor/commit/ed241c35e66b6b3759f49390ddcdcf92dcee1921), [`4190897`](https://github.com/millionco/react-doctor/commit/41908971fdb67be57afe862b0717f79f810bc5cf), [`4fce1c1`](https://github.com/millionco/react-doctor/commit/4fce1c1bff8af9adb66edad3ee66c25c20c5bd1e), [`c79c897`](https://github.com/millionco/react-doctor/commit/c79c897ec6128a3155ae23d10dda3f77e28683a5), [`517f87a`](https://github.com/millionco/react-doctor/commit/517f87a19f50893c4c19e79e6cdb37be12e71f01), [`ec144d9`](https://github.com/millionco/react-doctor/commit/ec144d99c9fb45698250b5ec47edbe1305cbfdbc), [`afed801`](https://github.com/millionco/react-doctor/commit/afed80154512c3fc4d55f3fe5c01bbc38afae627), [`9c612c5`](https://github.com/millionco/react-doctor/commit/9c612c57e4da1d48a489a6b9dcbbc532126904a0), [`9fab4fc`](https://github.com/millionco/react-doctor/commit/9fab4fc77e24d17079815edd0b2590615822ef6a), [`04c7e36`](https://github.com/millionco/react-doctor/commit/04c7e36b28b57ae4973662637946485504bc30af), [`165a6cb`](https://github.com/millionco/react-doctor/commit/165a6cbd9c454f1eaff4f353f063503c808bd634), [`287dff7`](https://github.com/millionco/react-doctor/commit/287dff742b8d90274ce6ff2298daeee8e7441bcd), [`9fc93f8`](https://github.com/millionco/react-doctor/commit/9fc93f865c7ef2638bfa802f0544256fd5fc85e5), [`43327b5`](https://github.com/millionco/react-doctor/commit/43327b535c90fa29a266dc0627030f1b6e6cb925), [`30b7eeb`](https://github.com/millionco/react-doctor/commit/30b7eebaeb1344b342ee2d59413cd5ef6e213f7a), [`89dbf08`](https://github.com/millionco/react-doctor/commit/89dbf08d76beeb93d3959d7ea2e2d4a77cdd5c3d), [`12e7193`](https://github.com/millionco/react-doctor/commit/12e719358046afde6294b5b620e735f8993ec56a), [`fbc804e`](https://github.com/millionco/react-doctor/commit/fbc804e6768b292b63fe6d8c249469e32d8b8899), [`046329c`](https://github.com/millionco/react-doctor/commit/046329caf3fdf99924e4b97ffe7b71106922787c), [`79abd71`](https://github.com/millionco/react-doctor/commit/79abd7177928fc79a91706cc2866b8097c7cd09c), [`a468589`](https://github.com/millionco/react-doctor/commit/a4685891b8ee768176741a74eb7db2f4d0724bdc)]:
  - oxlint-plugin-react-doctor@0.7.8

## 0.7.7

### Patch Changes

- Updated dependencies [[`c1916d5`](https://github.com/millionco/react-doctor/commit/c1916d577d90df5a6587e8a98f28bb1b12168554), [`8528def`](https://github.com/millionco/react-doctor/commit/8528deff881314adaf72bb17da1f1dabdcf58b5c), [`a01249a`](https://github.com/millionco/react-doctor/commit/a01249aa37f9ac4b693c1d8d162b58463b10d250), [`dfd47a7`](https://github.com/millionco/react-doctor/commit/dfd47a75a29f36df2b6799d57ef9695a7174b3f6), [`0150fc9`](https://github.com/millionco/react-doctor/commit/0150fc901cd5d85c5631e975510d51e48372bdde), [`4fb3694`](https://github.com/millionco/react-doctor/commit/4fb3694e186db0287cc0d49f72a44a38ad63a26e), [`da3a6e0`](https://github.com/millionco/react-doctor/commit/da3a6e019141ee9c598a661c07171591f7db5f55), [`a8cd24e`](https://github.com/millionco/react-doctor/commit/a8cd24e2fedbd6c9697266b09e92e9b685d07abf), [`778f1a2`](https://github.com/millionco/react-doctor/commit/778f1a2cc4a2be3863e79236db143677ae4192e1), [`5699529`](https://github.com/millionco/react-doctor/commit/5699529155f3735a2d75c56715d3edeb88e791f8), [`55cebeb`](https://github.com/millionco/react-doctor/commit/55cebebfd98eeb4cfb9f30f1b2bd137521d620dc), [`37c53d6`](https://github.com/millionco/react-doctor/commit/37c53d6ebf607a9b3942314cdc13700a876cefcc), [`8ee2977`](https://github.com/millionco/react-doctor/commit/8ee2977e174f0b1dd46554eea785cba853ff2207), [`c5a06bd`](https://github.com/millionco/react-doctor/commit/c5a06bd8c0d5ade974549326b9131fa9b6ae8e6e), [`1f14fa1`](https://github.com/millionco/react-doctor/commit/1f14fa1bf33530e46e900780d606d246c71da8b0), [`0d11bd5`](https://github.com/millionco/react-doctor/commit/0d11bd54717cc61fff2341eb0a3b1d25d4f645ad), [`d674163`](https://github.com/millionco/react-doctor/commit/d6741631233fe3622ff165740f1c260635abfa18), [`5fdc445`](https://github.com/millionco/react-doctor/commit/5fdc445783c626605b293283a2dd709c00575d83), [`64950ba`](https://github.com/millionco/react-doctor/commit/64950ba2879e7ccd11ee1a6599d1474992c22558), [`4753290`](https://github.com/millionco/react-doctor/commit/4753290a1ce3d1aadbe8fec11a7296fd575e9350), [`c6f996e`](https://github.com/millionco/react-doctor/commit/c6f996ec0183f34bff7fd99593028c15d91f0634), [`1d7b6e2`](https://github.com/millionco/react-doctor/commit/1d7b6e2887c8478df738d21e1422daac51ffb334), [`8c9a6c4`](https://github.com/millionco/react-doctor/commit/8c9a6c49ab09beabaf8fc47f406ffb9f29a95b34), [`79105a3`](https://github.com/millionco/react-doctor/commit/79105a3b97238d2db1b4011cf7774c8c8b592253), [`81e6647`](https://github.com/millionco/react-doctor/commit/81e6647f3c4c0dbc90881b199753a9d341cf7963), [`fbd85e3`](https://github.com/millionco/react-doctor/commit/fbd85e388c12e6d8ea2c2fcf2e9d8405379dd245), [`b550b32`](https://github.com/millionco/react-doctor/commit/b550b327ece611503d0565c3d1a9cf0f8e3c7246), [`55dcb93`](https://github.com/millionco/react-doctor/commit/55dcb937fbfa6fb58309d5779b4c9b97afd8731c), [`a6c24a8`](https://github.com/millionco/react-doctor/commit/a6c24a867e8b17b65fa8a278945fd351643fe05b), [`47beb25`](https://github.com/millionco/react-doctor/commit/47beb255f228eef2386e0ecd61a0b122d366ac09), [`acf14c4`](https://github.com/millionco/react-doctor/commit/acf14c4fc9774f53a82a7394cd50e09f02a9e7d6), [`b36e439`](https://github.com/millionco/react-doctor/commit/b36e439c26a81b20ede762fdc2f32d50968c7ff3)]:
  - oxlint-plugin-react-doctor@0.7.7

## 0.7.6

### Patch Changes

- Updated dependencies [[`dbd4067`](https://github.com/millionco/react-doctor/commit/dbd4067fce8ce9e734738af27b751992ea6bb483), [`bc49aaa`](https://github.com/millionco/react-doctor/commit/bc49aaa383da79ac3b31c4f99436bdf26f95495b), [`3075e10`](https://github.com/millionco/react-doctor/commit/3075e10babeb7dfd2ee531572454120df40fa904), [`0654849`](https://github.com/millionco/react-doctor/commit/06548498e257accee8a186762ace7557900d31cc), [`18e8717`](https://github.com/millionco/react-doctor/commit/18e8717ec18f2221953e9b8ae810c4a8464e7b6f), [`a240f8b`](https://github.com/millionco/react-doctor/commit/a240f8b7d94baf6d5d3eabdf313a91c296ce197e), [`76cd6be`](https://github.com/millionco/react-doctor/commit/76cd6bea69e1f453805a054e8d648abc97ef3384), [`8fc5848`](https://github.com/millionco/react-doctor/commit/8fc58480f83895fd64d51758cccd393c3d493515), [`22bb155`](https://github.com/millionco/react-doctor/commit/22bb1557282fbcf47c6fa865ca7ddca050f21b8f), [`21da48f`](https://github.com/millionco/react-doctor/commit/21da48ffb694ac857b5cf6336f56923ac411cb59), [`20cd922`](https://github.com/millionco/react-doctor/commit/20cd922e9a2908b20a36b9e728932975018207a1), [`d9676e2`](https://github.com/millionco/react-doctor/commit/d9676e2597fe01a8db537928b7e02cd82b1e3582), [`3afd146`](https://github.com/millionco/react-doctor/commit/3afd14670042fe8ffb85bd8cc04b15a2987eac52), [`70eff9a`](https://github.com/millionco/react-doctor/commit/70eff9a493f35eb6bdfedbe35ccadec3908ba132)]:
  - oxlint-plugin-react-doctor@0.7.6

## 0.7.5

### Patch Changes

- Updated dependencies [[`d4f2209`](https://github.com/millionco/react-doctor/commit/d4f22093a15ab937d40c7f40c1637ea3e53f6e26), [`5113067`](https://github.com/millionco/react-doctor/commit/5113067458f03349922bdd0a22ad564574ca74c2), [`118f806`](https://github.com/millionco/react-doctor/commit/118f80616fb1771f39a5c9a2afa1a5c8eb08120c), [`63fc41f`](https://github.com/millionco/react-doctor/commit/63fc41f4af69dcc1c8b1f39bf944e7201830be8f), [`98005f2`](https://github.com/millionco/react-doctor/commit/98005f2c3dc70debcd5fa5f95ce28aa9f32b5f7e), [`7bbb792`](https://github.com/millionco/react-doctor/commit/7bbb792e983318453118d1662dc4b4ac5c2d9dc0), [`5aa82e8`](https://github.com/millionco/react-doctor/commit/5aa82e86d065221e249b6e7c454c8411887bda23), [`11333b9`](https://github.com/millionco/react-doctor/commit/11333b9e7db0a8735baa4316f0e0c010b701ed8e), [`b47d053`](https://github.com/millionco/react-doctor/commit/b47d05302bfd8d465c468a65809ad5c7a2b0bdd7), [`a31f5e8`](https://github.com/millionco/react-doctor/commit/a31f5e8eb87d4e4b889f5ba293189a9a92829771), [`a989008`](https://github.com/millionco/react-doctor/commit/a989008fec7afce1039978c3355aadc5b8eea147), [`6610ea9`](https://github.com/millionco/react-doctor/commit/6610ea9ea4ce3a75b6502f89ed7ce4cbf0915eff), [`6292f89`](https://github.com/millionco/react-doctor/commit/6292f891f699654147608bc6a09d64ea5959737e), [`593824d`](https://github.com/millionco/react-doctor/commit/593824de1a156677db33de41e2579280d1a5e65b), [`2b5a18e`](https://github.com/millionco/react-doctor/commit/2b5a18ea3aedb476cf66d21347708102460f218e), [`6821fe0`](https://github.com/millionco/react-doctor/commit/6821fe08bb22ba4f58b7971f4d8026525ee4295c), [`3ec8e1e`](https://github.com/millionco/react-doctor/commit/3ec8e1e85957c446c13a459acf167e9407234746), [`b686594`](https://github.com/millionco/react-doctor/commit/b686594dfacbf4362780b25210d450e7eb4a9260), [`4a5d9bb`](https://github.com/millionco/react-doctor/commit/4a5d9bbe75f5400913f3cf943e3a4ed1beb4d32c), [`3867cf1`](https://github.com/millionco/react-doctor/commit/3867cf1ae77750f8c824181aac2187204348ad60), [`70b5d99`](https://github.com/millionco/react-doctor/commit/70b5d99db9f499c65e5dae95663f0497fd5ef420)]:
  - oxlint-plugin-react-doctor@0.7.5

## 0.7.4

### Patch Changes

- Updated dependencies [[`f91ede7`](https://github.com/millionco/react-doctor/commit/f91ede75c5d03970f4d30d66e862ce56e179c290), [`6b70b32`](https://github.com/millionco/react-doctor/commit/6b70b3231c5d9531f72e39b0e99550fbe850d86b), [`82187a3`](https://github.com/millionco/react-doctor/commit/82187a3b31fb38b622c911e92d70db95e9154ea4)]:
  - oxlint-plugin-react-doctor@0.7.4

## 0.7.3

### Patch Changes

- [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4) Thanks [@aidenybai](https://github.com/aidenybai)! - New rule `no-locale-format-in-render` (warn, SSR-capable projects only): flags locale/timezone-dependent formatting evaluated during render — `toLocaleString` / `toLocaleDateString` / `toLocaleTimeString` on date-shaped receivers, `Intl.DateTimeFormat(...).format(...)`, and `Date` default stringification — because the server's locale and timezone differ from the browser's, causing hydration mismatches. Number formatting (`Intl.NumberFormat`, bare `toLocaleString()` on numbers) is deliberately out of scope: its only environment input is the ICU locale, a far weaker mismatch signal that was almost always client-fetched dashboard data in corpus validation. Formatting with an explicit locale and timeZone, inside event handlers or effects, behind client-only guards, or under `suppressHydrationWarning` stays unflagged. `rendering-hydration-no-flicker` gained a matching escape so the recommended post-mount `useEffect` + state fix is never flagged as a flicker.

- [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4) Thanks [@aidenybai](https://github.com/aidenybai)! - prefer-use-sync-external-store now detects hand-rolled module-scope stores: a mutable module binding plus a listener registry and same-file subscribe function, consumed as `useState(sharedState)` with a `useEffect(() => subscribe(setState), [])`. Publishes fired between the render-time snapshot and the effect-time subscription are lost and concurrent renders can tear — `useSyncExternalStore(subscribe, getSnapshot)` is the fix. Genuine `useSyncExternalStore` usage, imported subscribe functions, and effects with non-empty dependencies stay unflagged.

- [#1102](https://github.com/millionco/react-doctor/pull/1102) [`da7bb4b`](https://github.com/millionco/react-doctor/commit/da7bb4bfc685e2436bf5202c17ac7596d86ae270) Thanks [@aidenybai](https://github.com/aidenybai)! - no-react19-deprecated-apis no longer flags `useContext`. React 19's `use()` is an additive alternative — `useContext` remains a fully supported, non-deprecated API, so calling it deprecated was misinformation. The rule still flags `forwardRef` (both named imports and `React.forwardRef` member access) on React 19+ projects.

- [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4) Thanks [@aidenybai](https://github.com/aidenybai)! - Detection robustness against verdict-preserving source rewrites: rules no longer go silent when the same defect is spelled with a slightly different shape. `Date.now()` / `Math.random()` / `performance.now()` / `crypto.randomUUID()` and namespace-import calls like `React.forwardRef` now match through TS cast wrappers (`(Date as any).now()`, `(React!).forwardRef`); `prefer-use-sync-external-store` recognizes resync handlers written as block-bodied returns (`() => { return setX(read()); }`); and effect-body analyses (`no-derived-state-effect`, `rendering-hydration-no-flicker`, and everything on `getCallbackStatements`) skip no-op statements (`void 0;`, stray directives) instead of letting them flip a "body contains only setState" check.

- Updated dependencies [[`cb8f726`](https://github.com/millionco/react-doctor/commit/cb8f7268530911910bc572bf697614d32674e56a), [`b1bf6b9`](https://github.com/millionco/react-doctor/commit/b1bf6b9c31975620e8ff979d98b337328d75fa7f), [`ee9948a`](https://github.com/millionco/react-doctor/commit/ee9948af13715741788f2ed81cb738a35a0dce35), [`82e0475`](https://github.com/millionco/react-doctor/commit/82e0475b0b5af5e17a2714862d2a717a5a914e90), [`f10f9ca`](https://github.com/millionco/react-doctor/commit/f10f9ca8a622befea1e1972cd25ceb5e3ecb3f30), [`b1bf6b9`](https://github.com/millionco/react-doctor/commit/b1bf6b9c31975620e8ff979d98b337328d75fa7f), [`6680538`](https://github.com/millionco/react-doctor/commit/6680538e14dcff2f2cac36422b124e0df3912798), [`b1bf6b9`](https://github.com/millionco/react-doctor/commit/b1bf6b9c31975620e8ff979d98b337328d75fa7f), [`fb8ffb0`](https://github.com/millionco/react-doctor/commit/fb8ffb0f769532c035baac27443738f4ba84870b), [`b97a92f`](https://github.com/millionco/react-doctor/commit/b97a92f6111394d6fc01fae5b43b2bb5bf892b64), [`ea3e94e`](https://github.com/millionco/react-doctor/commit/ea3e94e37c467ab958190094dad2b582580be9c0), [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4), [`11e9c87`](https://github.com/millionco/react-doctor/commit/11e9c87340eb3b83e604107f8c264417be178b0a), [`63e0657`](https://github.com/millionco/react-doctor/commit/63e065739f615310922041866b742f23e57c8a12), [`2953b25`](https://github.com/millionco/react-doctor/commit/2953b2592d464afd3dde8eba85f5400fb7863a90), [`02b1f82`](https://github.com/millionco/react-doctor/commit/02b1f82dd0c6fdf5a8fbbe5bab16c2384ae41bd0), [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4), [`da7bb4b`](https://github.com/millionco/react-doctor/commit/da7bb4bfc685e2436bf5202c17ac7596d86ae270), [`f83092d`](https://github.com/millionco/react-doctor/commit/f83092d9313bc1cae41d8e0a154bd943b7414dd3), [`dfdc763`](https://github.com/millionco/react-doctor/commit/dfdc763bad8a068aaf4b47aaf23b6f83d720cf40), [`9b59d96`](https://github.com/millionco/react-doctor/commit/9b59d96f06dc7210686ef097e6ac92ce5f864eb4)]:
  - oxlint-plugin-react-doctor@0.7.3

## 0.7.2

### Patch Changes

- Updated dependencies [[`9cb4149`](https://github.com/millionco/react-doctor/commit/9cb414905de7b360d728ca08d45167116a94ee90), [`1880b15`](https://github.com/millionco/react-doctor/commit/1880b152e4d6aedd5c06cf2ca51783e53cfb4004), [`5d2f17f`](https://github.com/millionco/react-doctor/commit/5d2f17f71c9fb8e0d8d649da1b26de8f5cfe6c34), [`9cb4149`](https://github.com/millionco/react-doctor/commit/9cb414905de7b360d728ca08d45167116a94ee90)]:
  - oxlint-plugin-react-doctor@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [[`c0c3fc1`](https://github.com/millionco/react-doctor/commit/c0c3fc170972876c8bbc2419b32e66b9c864df85)]:
  - oxlint-plugin-react-doctor@0.7.1

## 0.7.0

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.7.0

## 0.6.3

### Patch Changes

- Updated dependencies [[`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`b4faf74`](https://github.com/millionco/react-doctor/commit/b4faf74744c730d0836235854b0233ce59a42566), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`b4faf74`](https://github.com/millionco/react-doctor/commit/b4faf74744c730d0836235854b0233ce59a42566), [`b4faf74`](https://github.com/millionco/react-doctor/commit/b4faf74744c730d0836235854b0233ce59a42566), [`072d37e`](https://github.com/millionco/react-doctor/commit/072d37e8e4f82454d2e187114d0194f26efc1bf0), [`2980d0f`](https://github.com/millionco/react-doctor/commit/2980d0f4ed6abfee061ac02f3a0820806f942b95), [`5fec491`](https://github.com/millionco/react-doctor/commit/5fec491e6844d73f658f355ae2cbe86285068f0e), [`05f6399`](https://github.com/millionco/react-doctor/commit/05f639910abf2b3bfc0802e9ad568ecd2b7ce13d), [`a1c8ee1`](https://github.com/millionco/react-doctor/commit/a1c8ee110e137bbc8771c8a471c20287cccd2b38), [`fa61c20`](https://github.com/millionco/react-doctor/commit/fa61c2056951df2429e79d888e5f7334aaf61cfd), [`ac71a3b`](https://github.com/millionco/react-doctor/commit/ac71a3b8cfc8bdd157f0f1bcd242b61ec69f9c17), [`d8628d7`](https://github.com/millionco/react-doctor/commit/d8628d7f21e60b0e6dfd98d76c9f24e03f7afe24), [`ebeee56`](https://github.com/millionco/react-doctor/commit/ebeee568abf9a7ed37ed9fe0bba695e4f2a11c9f), [`da3b19c`](https://github.com/millionco/react-doctor/commit/da3b19c79c27945d873eb24e34431cbefa8f9938), [`6a9a73b`](https://github.com/millionco/react-doctor/commit/6a9a73b14908272535aabab6742258b61bc2ee5c), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b), [`173cc0a`](https://github.com/millionco/react-doctor/commit/173cc0a8ba5578229e3832b2167d3f7a5386c91b)]:
  - oxlint-plugin-react-doctor@0.6.3

## 0.6.2

### Patch Changes

- Updated dependencies [[`f07ee37`](https://github.com/millionco/react-doctor/commit/f07ee37598360b7d761505afe6960f9fd2f93595)]:
  - oxlint-plugin-react-doctor@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies [[`5f60bef`](https://github.com/millionco/react-doctor/commit/5f60befa8f954d3daf6e790670be8a170683e708), [`6885698`](https://github.com/millionco/react-doctor/commit/6885698cda0bc35446a13a1af7327f62c9c68025)]:
  - oxlint-plugin-react-doctor@0.6.1

## 0.6.0

### Patch Changes

- [#936](https://github.com/millionco/react-doctor/pull/936) [`ba2af1b`](https://github.com/millionco/react-doctor/commit/ba2af1b7faa5ef4e1ae39e6c3b786259fba23f1f) Thanks [@aidenybai](https://github.com/aidenybai)! - Update the license to MIT with additional restrictions: the software may not be used as training, fine-tuning, or evaluation data for machine-learning models or AI systems, nor sold or resold as a commercial product or service (e.g. a paid API, SaaS, or hosted/managed service) whose value derives substantially from the software, without prior written permission (contact founders@million.dev). Each version's additional restrictions expire on the second anniversary of its release, after which that version is available under the standard MIT License (an FSL-style grant of future license). Each published package now ships its own up-to-date `LICENSE` file so the terms travel with the tarball.

  The `react-doctor` CLI also now prints a one-time notice (once per run) when it detects it is running inside an AI/ML training pipeline or agent sandbox, pointing to the license terms.

- [#1013](https://github.com/millionco/react-doctor/pull/1013) [`7ef9f0e`](https://github.com/millionco/react-doctor/commit/7ef9f0eb7c026b4f9003902d1ab66d232e8ab43f) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - fix(rules): close three follow-up gaps in the 20-day audit fixes

  - **Comment stripper**: `isRegexLiteralStart` now uses a Unicode-aware
    identifier class, so a division after a non-ASCII identifier (`café / total`,
    `合計 / 個数`) is no longer misread as a regex literal — which had blanked
    real code up to the next slash and let `/* … */` comment bodies escape
    stripping across the pattern-based security-scan rules.
  - **`server-auth-actions`**: the cache/navigation exemption now requires the
    callee to resolve to _any_ import rather than specifically `next/cache` /
    `next/navigation`. A module-local `const revalidatePath = …` (a privileged
    shadow) is still flagged, but a revalidation-only action importing through a
    common re-export barrel (`import { revalidatePath } from "@/lib/cache"`) is no
    longer a false positive.
  - **`rn-no-raw-text`**: fragment piercing now sees through named
    `<Fragment>` / `<React.Fragment>` (via the existing `isJsxFragmentElement`
    helper), not only the shorthand `<>`, so children forwarded through a named
    fragment into a host are classified the same as the shorthand form.

- [#1017](https://github.com/millionco/react-doctor/pull/1017) [`c2af308`](https://github.com/millionco/react-doctor/commit/c2af3082bfcb85c97e4bfa0d0d71f20478cebe9b) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix four false positives found by React Doctor reviewing real, idiomatic React code (the Ink TUI in [#979](https://github.com/millionco/react-doctor/issues/979)):

  - `no-derived-state` no longer flags state accumulators — a `setState` inside an effect whose functional updater computes the new value from its own parameter (`setKeys((previous) => new Set(previous).add(key))`, `setTotal((prev) => prev + count)`, `setItems((prev) => [...prev, item])`). Accumulated history is by definition not derivable from the current props/state. The spread-only object merge (`setForm((prev) => ({ ...prev, field: <derived> }))`) still reports.
  - `no-array-index-as-key` no longer flags positional rendering of string fragments (characters, lines, tokens): `[...str]` and `Array.from(str)` where the source is provably a string (literal, template, `String()` call, or a binding/prop typed `string` in the same file), plus any `str.split(...)` receiver (only strings have `.split`, so no proof is needed) — including a local binding initialized from one (`const parts = line.split(" "); parts.map(...)`). Fragment position is the stable identity there — nothing reorders, filters, or carries per-item state. Data lists still report.
  - `prefer-useReducer` now requires an actual co-update signal instead of merely counting `useState` calls: it reports only when the threshold number of distinct setters are called together as sibling statements of one handler/effect block. Independent state updated from separate handlers or separate keyboard-handler branches stays quiet, and the message no longer claims each `useState` "can trigger a separate render" (wrong since React 18 automatic batching) — it now explains the real rationale: state that changes together is easier to keep consistent as a single reducer action.
  - `jsx-no-jsx-as-prop` only claims what it can prove: when the receiving component is not resolvable in the current file (imported), the message uses conditional wording ("If this child is memoized, …") instead of asserting a memo bailout that may not exist. Same-file components provably wrapped in `memo()` (or MobX `observer()`) keep the assertive message; provably plain function components already stayed quiet.
  - `lazy()` / `React.lazy()` components are no longer treated as memoized — `lazy` defers loading but does not skip re-renders. `jsx-no-jsx-as-prop` now uses the conditional wording for them, and the memoised-consumer-gated rules (`jsx-no-new-object-as-prop`, `jsx-no-new-array-as-prop`, `jsx-no-new-function-as-prop`, `prefer-stable-empty-fallback`) no longer report fresh-reference props passed to a `lazy()` component, matching their premise of a provably defeated memo bailout.

- [#958](https://github.com/millionco/react-doctor/pull/958) [`c72b560`](https://github.com/millionco/react-doctor/commit/c72b560682f1254aa4dd793898f2eed48afdbe27) Thanks [@aidenybai](https://github.com/aidenybai)! - Fix `jsx-key`'s spread-overwrites-`key` check to key off the spread's position. A `{...spread}` can only clobber an explicit `key` when it appears _after_ the key — the later attribute wins under the classic runtime (`{ key, ...spread }`) and React falls back to `createElement` under the automatic runtime, so the later spread wins there too. The rule now reports `<App key="x" {...spread} />` (and the sandwiched `<App {...a} key="x" {...b} />`) and stays silent on `<App {...spread} key="x" />`, which previously produced a false positive. Spreads of object literals that provably carry no `key` (e.g. `{...{}}`, `{...{ className }}`) are never treated as overwriting.

- [#984](https://github.com/millionco/react-doctor/pull/984) [`0b64af5`](https://github.com/millionco/react-doctor/commit/0b64af58b16329c5cae7a210463d2842e34b150d) Thanks [@aidenybai](https://github.com/aidenybai)! - Stop `no-eval` and `auth-token-in-web-storage` from firing in non-production files

  `eval` / `new Function` / a stringy `setTimeout`, and a token written to web
  storage, are only vulnerabilities in code that ships to users. Both rules now
  skip test, spec, fixture, story, and script files (`isTestlikeFilename`), so a
  `new Function(...)` inside a `*.test.ts` or a throwaway token in `__tests__/` is
  no longer reported. The rules stay fully enabled in production code.

- [#1018](https://github.com/millionco/react-doctor/pull/1018) [`988ce57`](https://github.com/millionco/react-doctor/commit/988ce5701af82aef406be48190dace1449a5393c) Thanks [@aidenybai](https://github.com/aidenybai)! - Cut false positives across the state-and-effects rule family while locking the true-positive shapes in with regression tests:

  - `no-cascading-set-state` now counts setters per synchronous dispatch: deferred callbacks (timers, listeners, observers, promise continuations, subscriptions) no longer inflate the count on their own, but still compound when the effect also sets state synchronously; IIFE and synchronous-iteration (`forEach`/`map`/…) callbacks stay counted; statements after an unconditional `return`/`throw` are ignored, and early-return guard branches accumulate across re-runs.
  - `no-chain-state-updates`, `no-event-handler`, `no-pass-live-state-to-parent`, and `no-prop-callback-in-effect` stay silent when the triggering state is externally driven — its setter is called exclusively from timers, listeners, observers, promise continuations, or subscriptions — since there is no React event handler to fold the work into.
  - `no-derived-state` no longer flags a controlled-value mirror whose setter is also handed to a child as an `on*` JSX callback (`onChange={setValue}`): the state buffers the child's live edits.
  - `no-direct-state-mutation` exempts state whose `useState` initializer provably constructs a class instance (`useState(new TrackQueue())` or a lazy initializer returning one) — an opaque imperative object, not render data.
  - `no-pass-live-state-to-parent` and `no-prop-callback-in-effect` skip prop calls whose result flows into another call's argument (`setDisplay(format(amount))`) — a pure transform, not a parent hand-back — and `no-pass-live-state-to-parent` also skips functions returned by state-owning custom hooks.
  - `rerender-functional-setstate` recognizes `debounce`/`throttle` wrappers as deferred execution.
  - `rerender-state-only-in-handlers` no longer flags state that drives a side-effect-only `useEffect` dependency, feeds a render-phase hook call, or participates in React's adjust-state-while-rendering pattern. Effect reads are now resolved through binding scopes, so a local that shadows a state name neither hides nor fakes a read of the outer value.
  - `no-initialize-state` only defers to a mount effect for measurement API calls (`window.matchMedia(...)`), not bare method references (`!!window.matchMedia`) or scalar reads (`window.innerWidth`).

- Updated dependencies [[`ba2af1b`](https://github.com/millionco/react-doctor/commit/ba2af1b7faa5ef4e1ae39e6c3b786259fba23f1f), [`7ef9f0e`](https://github.com/millionco/react-doctor/commit/7ef9f0eb7c026b4f9003902d1ab66d232e8ab43f), [`c2af308`](https://github.com/millionco/react-doctor/commit/c2af3082bfcb85c97e4bfa0d0d71f20478cebe9b), [`c72b560`](https://github.com/millionco/react-doctor/commit/c72b560682f1254aa4dd793898f2eed48afdbe27), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`0b64af5`](https://github.com/millionco/react-doctor/commit/0b64af58b16329c5cae7a210463d2842e34b150d), [`5639b1e`](https://github.com/millionco/react-doctor/commit/5639b1e40e66650cb7042206b19807b2f785d8ff), [`988ce57`](https://github.com/millionco/react-doctor/commit/988ce5701af82aef406be48190dace1449a5393c), [`f69f216`](https://github.com/millionco/react-doctor/commit/f69f21681dd7f17d632a09d742d501ef0b9b3047), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`6e67626`](https://github.com/millionco/react-doctor/commit/6e6762667838caa518cea203fe985184ab0bd31f), [`6339f71`](https://github.com/millionco/react-doctor/commit/6339f715cc1a30521a699b818140ec2fae6f569e)]:
  - oxlint-plugin-react-doctor@0.6.0

## 0.5.8

### Patch Changes

- Updated dependencies [[`627f9ca`](https://github.com/millionco/react-doctor/commit/627f9ca4b363f7b7a037f2a77cba1213b7d605ae)]:
  - oxlint-plugin-react-doctor@0.5.8

## 0.5.7

### Patch Changes

- Updated dependencies [[`424d8f9`](https://github.com/millionco/react-doctor/commit/424d8f9f914ff98b791af6b1f88337922c80c8ef), [`81bbfcc`](https://github.com/millionco/react-doctor/commit/81bbfcc39a0ae2f7d92ebb8860d854d09a60344d), [`937a7ca`](https://github.com/millionco/react-doctor/commit/937a7ca8a1b066a62210dc4a11149b9180dc9851), [`b8170f8`](https://github.com/millionco/react-doctor/commit/b8170f814c079d7bbc9e7796dd13646a6e8175fe), [`3f7d0e7`](https://github.com/millionco/react-doctor/commit/3f7d0e7ddb055b4970cba2b393ce14f6615732e4), [`6b8e756`](https://github.com/millionco/react-doctor/commit/6b8e756c40fe300634aec766edb00cbec73d8bc4), [`03301fc`](https://github.com/millionco/react-doctor/commit/03301fcdf4adcf256ef7ef7ed83f5566181ab371), [`44db3e0`](https://github.com/millionco/react-doctor/commit/44db3e0546fe0518b79e0aa2636754dcccda2939), [`5b742fa`](https://github.com/millionco/react-doctor/commit/5b742fa28c96443bd5bbd6348ad5aba55e17405c), [`8908f98`](https://github.com/millionco/react-doctor/commit/8908f98d02ad65e58d740ab948f8111948592cb9), [`451beeb`](https://github.com/millionco/react-doctor/commit/451beeb28405aa6810946e3311dfc7fb8de74632)]:
  - oxlint-plugin-react-doctor@0.5.7

## 0.5.6

### Patch Changes

- Updated dependencies [[`ea3b827`](https://github.com/millionco/react-doctor/commit/ea3b8278996613114c9c671afe292193388741c0), [`5fc0e27`](https://github.com/millionco/react-doctor/commit/5fc0e270c9a15d25be96ef982755cea81065d141), [`ea3b827`](https://github.com/millionco/react-doctor/commit/ea3b8278996613114c9c671afe292193388741c0)]:
  - oxlint-plugin-react-doctor@0.5.6

## 0.5.5

### Patch Changes

- Updated dependencies [[`e90eb7a`](https://github.com/millionco/react-doctor/commit/e90eb7acbfc4e06de68de2cb6a96d3242f72963e)]:
  - oxlint-plugin-react-doctor@0.5.5

## 0.5.4

### Patch Changes

- Updated dependencies [[`eacdcf2`](https://github.com/millionco/react-doctor/commit/eacdcf2e65d6755fc000c6e05d8b76a49440adfb), [`eacdcf2`](https://github.com/millionco/react-doctor/commit/eacdcf2e65d6755fc000c6e05d8b76a49440adfb)]:
  - oxlint-plugin-react-doctor@0.5.4

## 0.5.3

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.5.3

## 0.5.2

### Patch Changes

- [#766](https://github.com/millionco/react-doctor/pull/766) [`94f9f4f`](https://github.com/millionco/react-doctor/commit/94f9f4fe98207181958f82275b41d94963bc73a2) Thanks [@devin-ai-integration](https://github.com/apps/devin-ai-integration)! - Bump `engines.node` to `^20.19.0 || >=22.13.0` so the declared support range matches transitive dependencies (`eslint-scope@9`, `eslint-visitor-keys@5` require `^22.13.0`), preventing EBADENGINE warnings on npm and hard install failures on Yarn 1 under Node 22.12.x.

- Updated dependencies [[`94f9f4f`](https://github.com/millionco/react-doctor/commit/94f9f4fe98207181958f82275b41d94963bc73a2), [`038aaf7`](https://github.com/millionco/react-doctor/commit/038aaf78c12f7f9a2699f46d3a6aa304dc69fc12), [`fee3fc4`](https://github.com/millionco/react-doctor/commit/fee3fc436e502ad4a6609ab8bda9c9a782d8ecd7), [`c4f0e60`](https://github.com/millionco/react-doctor/commit/c4f0e607b6092485d226c0d67c783270f4eec8b2), [`f52bd07`](https://github.com/millionco/react-doctor/commit/f52bd0737527df9ab81f3746e64bdb5ac1defbc7), [`7c88165`](https://github.com/millionco/react-doctor/commit/7c8816575aff26f11b5099c7ef009c4793fe260f)]:
  - oxlint-plugin-react-doctor@0.5.2

## 0.5.1

### Patch Changes

- Updated dependencies [[`77a70ab`](https://github.com/millionco/react-doctor/commit/77a70ab8a78dd21dc305a6c2b924e4bbc44058ce)]:
  - oxlint-plugin-react-doctor@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies [[`b4b79ad`](https://github.com/millionco/react-doctor/commit/b4b79addce225c47048127e04be2670c13bca332), [`af98f83`](https://github.com/millionco/react-doctor/commit/af98f83614526cca30f3a31ec2507a5df5da2bed), [`93d4eec`](https://github.com/millionco/react-doctor/commit/93d4eecdb8e9e339f4258e67fcfc3649e2024ede)]:
  - oxlint-plugin-react-doctor@0.5.0

## 0.4.2

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [[`dc35070`](https://github.com/millionco/react-doctor/commit/dc35070a5066f9864a7565b952dec2f81bff1223), [`b1a22ef`](https://github.com/millionco/react-doctor/commit/b1a22efdf7b18f2cc8b7af6c0b12173ed3c76d34), [`73dcb20`](https://github.com/millionco/react-doctor/commit/73dcb2040dc6aa207beea074f846fd675c30bd2b), [`64667da`](https://github.com/millionco/react-doctor/commit/64667dae16b812ad9b4304bd7906d5ddbb50921a), [`ee9ab33`](https://github.com/millionco/react-doctor/commit/ee9ab336d3b2918d319bc048b5b164f58611df83), [`fe5f3de`](https://github.com/millionco/react-doctor/commit/fe5f3de330c5c55f6bcbed68070296eb67c2ec5b), [`831cf3f`](https://github.com/millionco/react-doctor/commit/831cf3fbfd703f5048de5c2c3258e47988a2cce0)]:
  - oxlint-plugin-react-doctor@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [[`eba20ae`](https://github.com/millionco/react-doctor/commit/eba20ae9a708af81c7d95dbdadf16c8e5c6d21f9), [`5d7b36b`](https://github.com/millionco/react-doctor/commit/5d7b36bc315ba4c0a8ba6b60bd781a11efbed94f)]:
  - oxlint-plugin-react-doctor@0.3.0

## 0.2.18

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.18

## 0.2.17

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.17

## 0.2.16

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.16

## 0.2.15

### Patch Changes

- Updated dependencies [[`6e59f10`](https://github.com/millionco/react-doctor/commit/6e59f10ef8b2173f0c98a653b13702d84f6471e7), [`75c1f99`](https://github.com/millionco/react-doctor/commit/75c1f99e062a8fc3e5e4ba294208dbc56bca5f6f)]:
  - oxlint-plugin-react-doctor@0.2.15

## 0.2.14

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.14

## 0.2.13

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.13

## 0.2.12

### Patch Changes

- [#570](https://github.com/millionco/react-doctor/pull/570) [`d917f62`](https://github.com/millionco/react-doctor/commit/d917f62ed6215e9a984c9bfa83940bba723ff5de) Thanks [@aidenybai](https://github.com/aidenybai)! - Add the `no-prop-types` architecture rule. React 19 removed runtime `propTypes` validation entirely — React no longer reads `Component.propTypes`, so invalid props that used to log a console warning now pass silently. The rule flags `Component.propTypes = { ... }` assignments and `static propTypes` class fields on component-cased identifiers, and is version-gated to React 19+ (`requires: ["react:19"]`) so projects where `propTypes` still runs stay quiet. It steers users toward TypeScript prop types plus explicit runtime validation. See [#460](https://github.com/millionco/react-doctor/issues/460).

- [#582](https://github.com/millionco/react-doctor/pull/582) [`b2934f9`](https://github.com/millionco/react-doctor/commit/b2934f93e439027ed132e40688d45ef682f05efb) Thanks [@rayhanadev](https://github.com/rayhanadev)! - Fix a `rn-no-raw-text` false positive on fbtee translation tags. fbtee's `<fbt>` / `<fbs>` (and namespaced children like `<fbt:param>`) are compile-time translation tags that disappear at build time, so text inside `<Text><fbt>…</fbt></Text>` is really rendered inside `<Text>` and is safe on React Native. The rule now treats `fbt` / `fbs` as transparent wrappers when every ancestor up to a text-handling component is also transparent, while still reporting raw text when an `<fbt>` is used outside a `<Text>` boundary. See [#581](https://github.com/millionco/react-doctor/issues/581).

- Updated dependencies [[`d917f62`](https://github.com/millionco/react-doctor/commit/d917f62ed6215e9a984c9bfa83940bba723ff5de), [`d0f5206`](https://github.com/millionco/react-doctor/commit/d0f52062e09c7bfe11eda2c06ad6e9ab0ab7da58), [`b2934f9`](https://github.com/millionco/react-doctor/commit/b2934f93e439027ed132e40688d45ef682f05efb)]:
  - oxlint-plugin-react-doctor@0.2.12

## 0.2.11

### Patch Changes

- Updated dependencies [[`6f8640f`](https://github.com/millionco/react-doctor/commit/6f8640f6d98a75db90d28b56fdaf5abc81a53163)]:
  - oxlint-plugin-react-doctor@0.2.11

## 0.2.10

### Patch Changes

- Inherit the latest shared rule registry from `oxlint-plugin-react-doctor@0.2.10`: Preact compatibility checks, HTML correctness and dialog accessibility rules, `hooks-no-nan-in-deps`, Jotai atom diagnostics, React Native performance rules, `js-async-reduce-without-awaited-acc`, and React 19.2 `<Activity>` effect-boundary checks.

- Inherit false-positive fixes for `control-has-associated-label` and `no-giant-component`.

- Dependency bump: `oxlint-plugin-react-doctor@0.2.10`.

## 0.2.9

### Patch Changes

- Published with the trusted-publishing workflow update. No ESLint rule behavior changed in this package.

- Dependency bump: `oxlint-plugin-react-doctor@0.2.9`.

## 0.2.8

### Patch Changes

- add react-doctor.config.json schema field

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.8

## 0.2.7

### Patch Changes

- Bundle `eslint-plugin-react-hooks` as a direct dependency so React Compiler rules resolve without requiring users to install the peer separately.

- Inherit the `no-mutating-reducer-state` rule and helper consolidation from `oxlint-plugin-react-doctor@0.2.7`.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.7

## 0.2.6

### Patch Changes

- Inherit the `design-no-bold-heading` rule removal from `oxlint-plugin-react-doctor@0.2.6`.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.6

## 0.2.5

### Patch Changes

- Inherit the `jsx-key` shorthand fragment fix, static template literal normalization, and Node 20 support from `oxlint-plugin-react-doctor@0.2.5`.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.5

## 0.2.4

### Patch Changes

- Inherit the Effect v4 runtime adoption, deprecated type stub removal, and user-plugin extension support from `oxlint-plugin-react-doctor@0.2.4`.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.4

## 0.2.3

### Patch Changes

- Fix build configuration so the ESLint plugin resolves its dependency on `oxlint-plugin-react-doctor` correctly at publish time.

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

- Updated dependencies [[`99f6a6a`](https://github.com/millionco/react-doctor/commit/99f6a6ad1cc41828172b26f17a84bcf2d66ff17c), [`529015d`](https://github.com/millionco/react-doctor/commit/529015d1d89441c4708f49413ecd540db7c04255), [`5be2ead`](https://github.com/millionco/react-doctor/commit/5be2eadd90b2248b28b228fad306808cec1bf758), [`99f6a6a`](https://github.com/millionco/react-doctor/commit/99f6a6ad1cc41828172b26f17a84bcf2d66ff17c), [`809e38c`](https://github.com/millionco/react-doctor/commit/809e38cebabc15c42b3c40ee8c7a753c3d7549d0)]:
  - oxlint-plugin-react-doctor@0.2.0

## 0.2.0-beta.6

### Minor Changes

- Add configuration-level controls for React Doctor's rule output. Users can now set top-level `rules` and `categories` severity overrides, tune individual output surfaces (`cli`, `prComment`, `score`, and `ciFailure`) by tag/category/rule id, and rely on registered rule-family tags such as `design`, `react-native`, `server-action`, `test-noise`, and `migration-hint` for broad filtering.

  The scan pipeline now applies those controls both when generating the oxlint config and when post-processing diagnostics, so `"off"` can skip rules before they run while `"warn"` / `"error"` restamp emitted diagnostics consistently across the CLI, score, PR comments, and CI failure gate. The oxlint plugin also exposes shared rule-set maps that the ESLint plugin reuses for its flat configs.

  Expose the GitHub Action's `annotations` input so workflow users can opt into inline PR annotations without dropping down to the raw CLI.

### Patch Changes

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.6

## 0.2.0-beta.5

### Patch Changes

- Inherits the rule-fix wave from
  `oxlint-plugin-react-doctor@0.2.0-beta.5` via the shared rule
  registry: `no-secrets-in-client-code` scoping
  ([#252](https://github.com/millionco/react-doctor/pull/252)),
  `nextjs-no-side-effect-in-get-handler` safe local bindings
  ([#260](https://github.com/millionco/react-doctor/pull/260)),
  `async-defer-await` destructuring / bare-statement / early-return
  fixes ([#265](https://github.com/millionco/react-doctor/pull/265)),
  `js-length-check-first` `&&`-chain detection
  ([#269](https://github.com/millionco/react-doctor/pull/269)),
  `async-parallel` test / browser-fixture suppression
  ([#270](https://github.com/millionco/react-doctor/pull/270)),
  `js-combine-iterations` lazy `Iterator` skip
  ([#272](https://github.com/millionco/react-doctor/pull/272)), and
  `no-prevent-default` framework awareness
  ([#274](https://github.com/millionco/react-doctor/pull/274)). See
  the oxlint plugin changelog for per-rule detail.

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

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.4

## 0.2.0-beta.3

### Patch Changes

- Inherits the `no-barrel-import` index-resolution fix from
  [#253](https://github.com/millionco/react-doctor/pull/253) via the
  shared rule registry. See the oxlint plugin changelog.

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.3

## 0.2.0-beta.2

### Minor Changes

- Inherits the per-rule module restructuring from
  `oxlint-plugin-react-doctor@0.2.0-beta.2`
  ([#249](https://github.com/millionco/react-doctor/pull/249) and
  follow-ups). The published ESLint plugin shape (flat-config-ready
  `recommended` / framework presets, `react-doctor/*` rule namespace)
  is unchanged - the bump is minor because rule authors writing
  custom shims now consume per-file modules instead of the previous
  kitchen-sink files.

### Patch Changes

- Inherits the beta.2 false-positive sweep from
  `oxlint-plugin-react-doctor@0.2.0-beta.2`:
  user-feedback rule tuning + scoring transparency
  ([#208](https://github.com/millionco/react-doctor/pull/208)),
  React-19 rule version-gating
  ([#254](https://github.com/millionco/react-doctor/pull/254)),
  render-reachable state analysis
  ([#255](https://github.com/millionco/react-doctor/pull/255)),
  narrowed `no-effect-event-handler` detection
  ([#256](https://github.com/millionco/react-doctor/pull/256)), and
  local `useX` helper suppression + new typography rules
  ([#257](https://github.com/millionco/react-doctor/pull/257)).

- Updated dependencies []:
  - oxlint-plugin-react-doctor@0.2.0-beta.2
