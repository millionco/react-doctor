import { isCoveredByReadonlyMemberAlias } from "../../utils/is-covered-by-readonly-member-alias.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { isAbsolute } from "node:path";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { getImportDeclarationForSymbol } from "../../utils/get-import-declaration-for-symbol.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isSymbolReadOnly } from "../../utils/is-symbol-read-only.js";
import { resolveImportedApiReference } from "../../utils/resolve-imported-api-reference.js";
import { collectBrowserEffectForwardingCandidates } from "../../utils/collect-browser-effect-forwarding-candidates.js";
import { collectConfiguredHookForwardingCandidates } from "../../utils/collect-configured-hook-forwarding-candidates.js";
import * as path from "node:path";
import { getReactDoctorStringSetting } from "../../utils/get-react-doctor-setting.js";
import { getFreshCallbackCoveredBindings } from "./exhaustive-deps-fresh-callback-coverage.js";
import { readNamedVite8CallbackCompiler } from "../../utils/read-named-vite8-callback-compiler.js";
import { STOCK_VITE8_CALLBACK_PROFILE } from "../../utils/stock-vite8-callback-profile.js";
import { hasVerifiedStockTsupMemoFactory } from "../../utils/read-verified-stock-tsup-memo-factory.js";
import { readDeferredMemoCaptureShape } from "./exhaustive-deps-deferred-memo-capture.js";
import { qualifyNamedViteRegisteredBoolean } from "../../utils/qualify-named-vite-registered-boolean.js";
import { readCuratedViteSourceProject } from "../../utils/read-curated-vite-source-project.js";
import {
  getEffectBooleanShortCircuitTargets,
  isCaptureSkippedByVerifiedFalseProp,
} from "./exhaustive-deps-verified-boolean-branches.js";
import { readTokenizedStringDependency } from "./utils/read-tokenized-string-dependency.js";
import type { ReportDescriptor } from "../../utils/report-descriptor.js";
import { isStableXstateServiceSend } from "../../utils/is-stable-xstate-service-send.js";
import { isClosedStringMemberCapture } from "./utils/is-closed-string-member-capture.js";
import { isDirectNamedReactHookCall } from "../../utils/is-direct-named-react-hook-call.js";
import { getStableImportedHookMemberKeys } from "../../utils/get-stable-imported-hook-member-keys.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNodeOnUnconditionalPath } from "../../utils/is-node-on-unconditional-path.js";
import { isReactHookName } from "../../utils/is-react-hook-name.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { findLiteralIndexDependencyCoverage } from "../../utils/find-literal-index-dependency-coverage.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { resolveExactLocalFunction } from "../../utils/resolve-exact-local-function.js";
import { resolveLocalObjectSpreadDependencyKeys } from "../../utils/resolve-local-object-spread-dependency-keys.js";
import { closureCaptures } from "../../semantic/closure-captures.js";
import { collectMemoizedCallbackCoveredDependencies } from "../../utils/collect-memoized-callback-covered-dependencies.js";
import type {
  ReferenceDescriptor,
  ScopeAnalysis,
  SymbolDescriptor,
} from "../../semantic/scope-analysis.js";
import { isDescendantScope } from "../../semantic/scope-analysis.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findForwardedFreshHookDependencies } from "../../utils/find-forwarded-fresh-hook-dependencies.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { getValueImportSource } from "../../utils/get-value-import-declaration.js";
import { resolveReactUseStatePair } from "../../utils/resolve-react-use-state-pair.js";
import { getImportSourceForName } from "../../utils/find-import-source-for-name.js";
import { findSameFileTypeDeclarations } from "../../utils/find-same-file-type-declaration.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getAssignedExpressionForWrite } from "../../utils/get-assigned-expression-for-write.js";
import { getStaticKeyName } from "../../utils/get-static-key-name.js";
import { getStaticTemplateLiteralValue } from "../../utils/get-static-template-literal-value.js";

import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../utils/is-proven-unmodified-global-namespace-reference.js";

import { getSymbolTypeAnnotation } from "../../utils/get-symbol-type-annotation.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { isAstNode } from "../../utils/is-ast-node.js";
import { isReactComponentOrHookName } from "../../utils/is-react-component-or-hook-name.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { isReactHocCallbackArgument } from "../../utils/is-react-hoc-callback-argument.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isTypeOnlyImport } from "../../utils/is-type-only-import.js";
import { normalizeFilename } from "../../utils/normalize-filename.js";
import { shouldUseCuratedPortBehavior } from "../../utils/should-use-curated-port-behavior.js";
import { walkAst } from "../../utils/walk-ast.js";
import { EFFECT_HOOK_NAMES, REACT_HOC_NAMES } from "../../constants/react.js";
import {
  getHookName,
  isOutsideAllFunctions,
  TRANSPARENT_WRAPPER_TYPES,
  unwrapExpression,
} from "./exhaustive-deps-low-level.js";
import {
  buildAssignmentMessage,
  buildAsyncEffectMessage,
  buildComplexDepMessage,
  buildDuplicateDepMessage,
  buildEffectEventDepMessage,
  buildForwardedUnstableDepMessage,
  buildLiteralDepMessage,
  buildMissingCallbackMessage,
  buildMissingDepArrayMessage,
  buildMissingDepMessage,
  buildModuleScopeDepMessage,
  buildNonArrayDepsMessage,
  buildRefCleanupMessage,
  buildRefCurrentDepMessage,
  buildSetStateWithoutDepsMessage,
  buildSpreadDepMessage,
  buildUnknownCallbackMessage,
  buildUnnecessaryDepMessage,
  buildUnstableDepMessage,
} from "./exhaustive-deps-messages.js";
import { isLocalCallbackRefCurrentCapture } from "./exhaustive-deps-local-callback-ref.js";
import { isLocalReturnedRefCurrentWrite } from "./exhaustive-deps-local-returned-ref.js";
import { resolveDebouncedDependencyCallback } from "./exhaustive-deps-debounced-callback.js";
import { resolvePrivateLiteralReadSourceKeys } from "./exhaustive-deps-private-literal-read.js";
import { findNativeSearchParamsMemoReadCoverage } from "./exhaustive-deps-native-search-params.js";
import { findDeferredBooleanMemoGuard } from "./exhaustive-deps-deferred-boolean-projection.js";
import { resolveImportedForwarderSourceKeys } from "./exhaustive-deps-imported-forwarder.js";
import { isClosedMemoRefGetterCapture } from "./exhaustive-deps-closed-memo-ref-getter.js";
import { hasStockReactStateProvider } from "../../utils/react-state-provider-snapshot.js";
import { resolveExhaustiveDepsSettings } from "./exhaustive-deps-settings.js";
import { isDiscardedRenderArrayDependency } from "./exhaustive-deps-render-retry.js";
import { isSoleWriterEffectGuardCapture } from "./exhaustive-deps-sole-writer-guard.js";
import { isStableInlineRefCurrentCapture } from "./exhaustive-deps-inline-ref-current.js";
import { hasClosedReactValueImports } from "../../utils/has-closed-react-value-imports.js";
import { hasConfiguredReactHookOverride } from "../../utils/has-configured-react-import-override.js";
import { isGuardedRefCallbackRead } from "./exhaustive-deps-guarded-ref-callback.js";
import {
  endsWithDisabledTerminalStateGuard,
  hasNeverArmedTerminalStateReset,
  hasUnreachableRefGuardedStateWrite,
} from "./exhaustive-deps-disabled-terminal-state.js";
import { isExhaustiveDepsSuppressedAt } from "./exhaustive-deps-suppression.js";
import { getCoveredWindowListenerCaptures } from "./exhaustive-deps-window-listener-captures.js";
import { resolveDeclaredEffectAliasSource } from "./exhaustive-deps-declared-effect-alias.js";
import {
  type CoveredLookupEffect,
  getCoveredLookupEffect,
  isPureDerivedFunction,
  resolveCoveredLookupSourceKeys,
} from "./exhaustive-deps-covered-lookup.js";
import { resolveGuardedRecordCaptureKeys } from "./exhaustive-deps-guarded-record-capture.js";
import {
  getFunctionValueNode,
  isRecursiveInitializerCapture,
  isStableRefContainerCapture,
  symbolHasStableHookOrigin,
  symbolHasStableValue,
} from "./exhaustive-deps-symbol-stability.js";
import { symbolHasReactUseEffectEventOrigin } from "../../utils/symbol-has-react-use-effect-event-origin.js";
import { symbolHasReactComponentTypeAnnotation } from "../../utils/symbol-has-react-component-type-annotation.js";

// Port of `oxc_linter::rules::react::exhaustive_deps`. Diffs the
// closure-captured set of an effect / memo callback against its
// declared dependency array. Built on top of Phase A's scope analyzer
// and Phase C's closure-capture helper.

// Hooks whose callback captures must match a deps array.
const HOOKS_REQUIRING_DEPS_MATCH: ReadonlySet<string> = new Set([
  "useEffect",
  "useLayoutEffect",
  "useCallback",
  "useMemo",
  "useImperativeHandle",
  "useInsertionEffect",
]);

// Hooks where the deps array is REQUIRED (silently doing nothing
// without one is a common bug). useEffect / useLayoutEffect /
// useInsertionEffect tolerate omitting deps (intentional
// run-on-every-render); useMemo / useCallback / useImperativeHandle
// do not.
const HOOKS_REQUIRING_DEPS_ARRAY: ReadonlySet<string> = new Set(["useMemo", "useCallback"]);

const EFFECT_HOOKS_ALLOWING_EXTRA_REACTIVE_DEPS: ReadonlySet<string> = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

const SOLE_WRITER_GUARD_HOOKS: ReadonlySet<string> = new Set(["useEffect", "useLayoutEffect"]);

const NON_NULLISH_GLOBAL_TYPE_REFERENCES: ReadonlySet<string> = new Set(["Array", "ReadonlyArray"]);

const buildAdditionalHooksRegex = (additional: string): RegExp | null => {
  if (!additional) return null;
  try {
    return new RegExp(additional);
  } catch {
    return null;
  }
};

const getCallExpressionCalleeName = (
  callExpression: EsTreeNodeOfType<"CallExpression">,
): string | null => {
  const callee = callExpression.callee;
  if (isNodeOfType(callee, "Identifier")) return callee.name;
  if (
    isNodeOfType(callee, "MemberExpression") &&
    isNodeOfType(callee.object, "Identifier") &&
    isNodeOfType(callee.property, "Identifier") &&
    !callee.computed
  ) {
    return `${callee.object.name}.${callee.property.name}`;
  }
  return null;
};

const inferFunctionName = (functionNode: EsTreeNode): string | null => {
  if (
    (isNodeOfType(functionNode, "FunctionDeclaration") ||
      isNodeOfType(functionNode, "FunctionExpression")) &&
    functionNode.id
  ) {
    return functionNode.id.name;
  }
  let parent = functionNode.parent;
  while (parent && isNodeOfType(parent, "CallExpression")) {
    const calleeName = getCallExpressionCalleeName(parent);
    if (calleeName && REACT_HOC_NAMES.has(calleeName)) parent = parent.parent ?? null;
    else break;
  }
  if (
    parent &&
    isNodeOfType(parent, "VariableDeclarator") &&
    isNodeOfType(parent.id, "Identifier")
  ) {
    return parent.id.name;
  }
  return null;
};

const findEnclosingComponentOrHookFunction = (node: EsTreeNode): EsTreeNode | null => {
  let current = node.parent;
  while (current) {
    if (
      isNodeOfType(current, "FunctionDeclaration") ||
      isNodeOfType(current, "FunctionExpression") ||
      isNodeOfType(current, "ArrowFunctionExpression")
    ) {
      if (isReactHocCallbackArgument(current)) return current;
      const functionName = inferFunctionName(current);
      if (functionName && isReactComponentOrHookName(functionName)) return current;
    }
    current = current.parent ?? null;
  }
  return null;
};

const getCallbackArgumentIndex = (hookName: string): number =>
  hookName === "useImperativeHandle" ? 1 : 0;

const getDepsArgumentIndex = (hookName: string): number =>
  hookName === "useImperativeHandle" ? 2 : 1;

const getDestructuredPropertyPath = (pattern: EsTreeNode): string | null => {
  if (!isNodeOfType(pattern, "ObjectPattern")) return null;
  const firstProperty = pattern.properties[0] as EsTreeNode | undefined;
  if (!firstProperty || !isNodeOfType(firstProperty, "Property")) return null;
  const key = firstProperty.key as EsTreeNode;
  const value = firstProperty.value as EsTreeNode;
  const keyName = isNodeOfType(key, "Identifier")
    ? key.name
    : isNodeOfType(key, "Literal") && typeof key.value === "string"
      ? key.value
      : null;
  if (!keyName) return null;
  const nestedPath = getDestructuredPropertyPath(value);
  return nestedPath ? `${keyName}.${nestedPath}` : keyName;
};

// Returns the bare identifier name of a captured reference, regardless
// of whether the reference came in via a JS `Identifier` or a
// `JSXIdentifier` (e.g. `<Component />`'s tag, which captures the
// component binding the same way `Component()` would).
const flattenReferenceRootName = (reference: ReferenceDescriptor): string => {
  const referencedIdentifier = reference.identifier;
  if (isNodeOfType(referencedIdentifier, "Identifier")) return referencedIdentifier.name;
  if (isNodeOfType(referencedIdentifier, "JSXIdentifier")) return referencedIdentifier.name;
  return "";
};

// Cuts a member-chain dep key at its `.current` segment: `.current` is
// a mutable ref cell, so anything read through it can't be a dependency
// — the ref itself is the dependable value (upstream truncates
// `props.someOtherRefs.current.innerHTML` to `props.someOtherRefs` the
// same way, even when the ref isn't a local `useRef`).
const REF_CURRENT_SEGMENT = ".current";
const truncateAtRefCurrent = (chain: string): string => {
  const refCurrentIndex = chain.indexOf(REF_CURRENT_SEGMENT);
  if (refCurrentIndex === -1) return chain;
  const segmentEndIndex = refCurrentIndex + REF_CURRENT_SEGMENT.length;
  if (segmentEndIndex === chain.length || chain[segmentEndIndex] === ".") {
    return chain.slice(0, refCurrentIndex);
  }
  return chain;
};

// Computes the dep "key" (root identifier name OR the full member-path)
// for a captured reference. e.g.:
//   reference points to `count`            → "count"
//   reference is `props` in `props.foo`    → "props.foo"
//   reference is `ref` in `ref.current`    → "ref" (`.current` access
//                                             doesn't add a dep)
const computeDepKey = (
  reference: ReferenceDescriptor,
  allowStaticComputedMembers = false,
): string => {
  const referencedIdentifier = reference.identifier;
  let parent = referencedIdentifier.parent ?? null;
  // Strip ChainExpression wrappers (a?.b parses to `ChainExpression {
  // expression: MemberExpression }`).
  if (parent && parent.type === "ChainExpression") {
    parent = parent.parent ?? null;
  }
  if (
    !parent ||
    !isNodeOfType(parent, "MemberExpression") ||
    parent.object !== referencedIdentifier
  ) {
    if (
      parent &&
      isNodeOfType(parent, "VariableDeclarator") &&
      parent.init === referencedIdentifier
    ) {
      const destructuredPath = getDestructuredPropertyPath(parent.id);
      const rootName = flattenReferenceRootName(reference);
      if (destructuredPath && rootName) return `${rootName}.${destructuredPath}`;
    }
    return flattenReferenceRootName(reference);
  }
  // Walk up to the outermost MemberExpression (through any
  // ChainExpression wrappers in between).
  let outermost: EsTreeNode = parent;
  while (true) {
    const grandparent: EsTreeNode | null | undefined = outermost.parent;
    if (!grandparent) break;
    const isTransparentWrapper = TRANSPARENT_WRAPPER_TYPES.has(grandparent.type);
    const candidate: EsTreeNode | null | undefined = isTransparentWrapper
      ? (grandparent as { parent?: EsTreeNode | null }).parent
      : grandparent;
    const expectedObject: EsTreeNode = isTransparentWrapper ? grandparent : outermost;
    if (
      candidate &&
      isNodeOfType(candidate, "MemberExpression") &&
      candidate.object === expectedObject
    ) {
      outermost = candidate;
      continue;
    }
    break;
  }
  const fullName =
    (allowStaticComputedMembers ? stringifyStaticMemberChain(outermost) : null) ??
    stringifyMemberChain(outermost);
  if (fullName === null) return flattenReferenceRootName(reference);
  const declarator = outermost.parent;
  if (
    declarator &&
    isNodeOfType(declarator, "VariableDeclarator") &&
    declarator.init === outermost
  ) {
    const destructuredPath = getDestructuredPropertyPath(declarator.id);
    if (destructuredPath) return truncateAtRefCurrent(`${fullName}.${destructuredPath}`);
  }
  const truncatedName = truncateAtRefCurrent(fullName);
  if (truncatedName !== fullName) return truncatedName;
  if (reference.flag !== "read") {
    const lastDotIndex = fullName.lastIndexOf(".");
    if (lastDotIndex !== -1) return fullName.slice(0, lastDotIndex);
  }
  return fullName;
};

const computeDeclaredDepKey = (entry: EsTreeNode): string | null => {
  const stripped = unwrapExpression(entry);
  if (isNodeOfType(stripped, "Identifier")) return stripped.name;
  if (isNodeOfType(stripped, "MemberExpression")) {
    return stringifyMemberChain(stripped);
  }
  // Solid-style accessor call in deps: key a zero-arg `foo()` / `foo.bar()`
  // off its callee, matching how `computeDepKey` keys the captured accessor
  // (by callee, not the CallExpression), so a listed accessor call matches
  // the capture instead of being dropped as a complex dep. A computed
  // member anywhere in the callee (`items[index]()`) is a dynamic
  // per-render lookup — `stringifyMemberChain` would collapse it to the
  // root name and silently satisfy that capture, so it stays a complex dep.
  if (isNodeOfType(stripped, "CallExpression") && (stripped.arguments?.length ?? 0) === 0) {
    const callee = unwrapExpression(stripped.callee);
    if (isNodeOfType(callee, "Identifier")) return callee.name;
    if (isNodeOfType(callee, "MemberExpression") && !hasComputedMemberExpression(callee)) {
      return stringifyMemberChain(callee);
    }
  }
  return null;
};

const isBooleanGuardReference = (identifier: EsTreeNode): boolean => {
  let current = findTransparentExpressionRoot(identifier);
  while (current.parent) {
    const parent = current.parent;
    if (
      (isNodeOfType(parent, "IfStatement") ||
        isNodeOfType(parent, "WhileStatement") ||
        isNodeOfType(parent, "DoWhileStatement") ||
        isNodeOfType(parent, "ConditionalExpression")) &&
      parent.test === current
    ) {
      return true;
    }
    if (
      (isNodeOfType(parent, "UnaryExpression") && parent.operator === "!") ||
      isNodeOfType(parent, "LogicalExpression")
    ) {
      current = parent;
      continue;
    }
    return false;
  }
  return false;
};

const depsArrayContainsIdentifier = (
  depsArgument: EsTreeNode | undefined,
  identifierName: string,
): boolean => {
  if (!depsArgument) return false;
  const strippedDepsArgument = unwrapExpression(depsArgument);
  if (!isNodeOfType(strippedDepsArgument, "ArrayExpression")) return false;
  return strippedDepsArgument.elements.some((element) => {
    if (!element) return false;
    const strippedElement = unwrapExpression(element as EsTreeNode);
    return isNodeOfType(strippedElement, "Identifier") && strippedElement.name === identifierName;
  });
};

const stringifyMemberChain = (node: EsTreeNode): string | null => {
  const stripped = unwrapExpression(node);
  if (isNodeOfType(stripped, "Identifier")) return stripped.name;
  if (isNodeOfType(stripped, "ThisExpression")) return "this";
  if (isNodeOfType(stripped, "MemberExpression")) {
    const objectName = stringifyMemberChain(stripped.object);
    if (objectName && stripped.computed) return objectName;
    if (objectName && !stripped.computed && isNodeOfType(stripped.property, "Identifier")) {
      return `${objectName}.${stripped.property.name}`;
    }
  }
  return null;
};

// Restrict computed segments to single identifier-shaped string keys so the
// dotted key representation cannot conflate a literal containing a dot
// with a nested member. Leave all other computed paths to the existing rules.
const stringifyStaticMemberChain = (node: EsTreeNode): string | null => {
  const stripped = unwrapExpression(node);
  if (!isNodeOfType(stripped, "MemberExpression")) return stringifyMemberChain(stripped);
  const property = stripped.property;
  if (
    stripped.computed &&
    (!isNodeOfType(property, "Literal") ||
      typeof property.value !== "string" ||
      !/^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(property.value))
  ) {
    return null;
  }
  const objectName = stringifyStaticMemberChain(stripped.object);
  const propertyName = getStaticPropertyName(stripped);
  return objectName && propertyName !== null ? `${objectName}.${propertyName}` : null;
};

interface MemoRefGetterCaptureOptions {
  readonly hook: EsTreeNodeOfType<"CallExpression">;
  readonly allowsSource: () => boolean;
  readonly hasStockProvider: () => boolean;
}

interface CaptureCollection {
  keys: Set<string>;
  // Names of bindings that the callback captured but that we filtered
  // out of `keys` because their value is structurally stable (literal
  // const, useState setter, useRef, useEffectEvent, module-scope).
  // These are valid-but-redundant deps — flagging them as unnecessary
  // would diverge from upstream's policy.
  stableCapturedNames: Set<string>;
  // Module-scope bindings the callback actually reads. Listing one in
  // deps is still redundant (upstream policy), but the report must not
  // claim the callback "never uses it".
  moduleScopeCapturedNames: Set<string>;
  // Bindings the callback reads from a function scope OUTSIDE the
  // nearest component/hook function (e.g. a custom hook nested inside
  // another custom hook reading the outer hook's parameter). They are
  // excluded from the required-deps diff, but the callback DOES read
  // them — an "unnecessary, never uses it" report would be factually
  // wrong.
  outerFunctionCapturedNames: Set<string>;
}

// Resolve only a private function property transported by a direct local hook's
// fresh memoized object. This is value provenance, not a callback-timing waiver.
const getUniqueTailReturn = (fn: EsTreeNode): EsTreeNode | null => {
  if (!isFunctionLike(fn) || !isNodeOfType(fn.body, "BlockStatement")) return null;
  const tail = fn.body.body.at(-1);
  if (!isNodeOfType(tail, "ReturnStatement") || !tail.argument) return null;
  let otherReturn = false;
  walkAst(fn.body, (node) => {
    if (node !== fn.body && isFunctionLike(node)) return false;
    if (isNodeOfType(node, "ReturnStatement") && node !== tail) otherReturn = true;
  });
  return otherReturn ? null : unwrapExpression(tail.argument);
};

// Direct eval can observe parameter properties absent from resolved references.
// Keep this fence local to the new returned-helper provenance route.
const hasSelectedHelperDirectEval = (helper: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  let found = false;
  walkAst(helper, (node) => {
    if (found) return false;
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = unwrapExpression(node.callee);
    if (
      isNodeOfType(callee, "Identifier") &&
      callee.name === "eval" &&
      scopes.isGlobalReference(callee)
    )
      found = true;
  });
  return found;
};

const resolveMemoizedLocalHookProperty = (
  callee: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  if (!isNodeOfType(callee, "Identifier")) return null;
  const symbol = scopes.symbolFor(callee);
  const declaration = symbol?.declarationNode;
  const program = findProgramRoot(callee);
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !program ||
    !isSymbolReadOnly(symbol) ||
    !hasCompleteSymbolReferences(symbol, program, scopes) ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.id, "ObjectPattern") ||
    !isNodeOfType(declaration.init, "CallExpression") ||
    declaration.init.optional ||
    declaration.init.arguments.length !== 0
  )
    return null;
  let propertyName: string | null = null;
  for (const property of declaration.id.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.kind !== "init" ||
      property.computed ||
      property.method ||
      !isNodeOfType(property.value, "Identifier")
    )
      return null;
    const name = getStaticPropertyKeyName(property);
    if (!name || name === "__proto__") return null;
    if (scopes.symbolFor(property.value) === symbol) propertyName = name;
  }
  if (!propertyName) return null;
  const hook = resolveExactLocalFunction(declaration.init.callee, scopes);
  if (!hook || !isFunctionLike(hook) || hook.async || hook.generator || hook.params.length !== 0)
    return null;
  const memo = getUniqueTailReturn(hook);
  if (
    !isNodeOfType(memo, "CallExpression") ||
    memo.optional ||
    memo.arguments.length !== 2 ||
    !isNodeOfType(memo.callee, "Identifier") ||
    !isNodeOfType(memo.arguments[1], "ArrayExpression") ||
    memo.arguments[1].elements.some((entry) => !entry || isNodeOfType(entry, "SpreadElement"))
  )
    return null;
  const imported = resolveImportedApiReference(memo.callee, scopes);
  const memoSymbol = scopes.symbolFor(memo.callee);
  const importedDeclaration = memoSymbol && getImportDeclarationForSymbol(memoSymbol);
  if (
    imported?.source !== "react" ||
    imported.importedName !== "useMemo" ||
    imported.isNamespace ||
    !memoSymbol ||
    !isSymbolReadOnly(memoSymbol) ||
    importedDeclaration?.importKind === "type" ||
    importedDeclaration?.attributes?.length
  )
    return null;
  const factory = memo.arguments[0];
  if (
    !isNodeOfType(factory, "ArrowFunctionExpression") ||
    factory.async ||
    factory.params.length !== 0
  )
    return null;
  const returned = getUniqueTailReturn(factory);
  if (!isNodeOfType(returned, "ObjectExpression")) return null;
  const names = new Set<string>();
  let selected: EsTreeNode | null = null;
  for (const property of returned.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.kind !== "init" ||
      property.computed ||
      property.method ||
      !isNodeOfType(property.value, "Identifier")
    )
      return null;
    const name = getStaticPropertyKeyName(property);
    if (!name || name === "__proto__" || names.has(name)) return null;
    names.add(name);
    const binding = scopes.symbolFor(property.value);
    if (
      !binding ||
      binding.kind !== "const" ||
      !isSymbolReadOnly(binding) ||
      !hasCompleteSymbolReferences(binding, program, scopes) ||
      findEnclosingFunction(binding.declarationNode) !== factory ||
      !isNodeOfType(binding.initializer, "ArrowFunctionExpression") ||
      binding.initializer.async
    )
      return null;
    if (name === propertyName) selected = binding.initializer;
  }
  return selected && !hasSelectedHelperDirectEval(selected, scopes) ? selected : null;
};

const resolveCalledArgumentPropertyKeys = (
  reference: ReferenceDescriptor,
  scopes: ScopeAnalysis,
): Set<string> | null => {
  const argument = findTransparentExpressionRoot(reference.identifier);
  const call = argument.parent;
  if (!isNodeOfType(call, "CallExpression") || call.callee === argument) return null;
  const position = call.arguments.findIndex((candidate) => candidate === argument);
  const helper =
    resolveExactLocalFunction(call.callee, scopes) ??
    resolveMemoizedLocalHookProperty(call.callee, scopes);
  if (
    position < 0 ||
    call.arguments
      .slice(0, position)
      .some((candidate) => isNodeOfType(candidate, "SpreadElement")) ||
    !helper ||
    !isFunctionLike(helper) ||
    helper.async ||
    helper.generator
  )
    return null;
  const parameter = helper.params[position];
  if (!isNodeOfType(parameter, "Identifier")) return null;
  const symbol = scopes.symbolFor(parameter);
  if (!symbol || symbol.references.length === 0) return null;
  const keys = new Set<string>();
  for (const usage of symbol.references) {
    const member = usage.identifier.parent;
    if (
      usage.flag !== "read" ||
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== usage.identifier
    )
      return null;
    const property = getStaticPropertyName(member);
    const memberRoot = findTransparentExpressionRoot(member);
    if (
      !property ||
      (isNodeOfType(memberRoot.parent, "CallExpression") &&
        memberRoot.parent.callee === memberRoot) ||
      isWithinAssignmentTarget(member)
    )
      return null;
    keys.add(`${flattenReferenceRootName(reference)}.${property}`);
  }
  return keys;
};

interface ProjectedBooleanMemoTest {
  readonly guard: EsTreeNode;
  readonly verifiedResult: boolean;
}

const readBooleanProjection = (node: EsTreeNode, scopes: ScopeAnalysis): EsTreeNode | null => {
  if (isNodeOfType(node, "UnaryExpression") && node.operator === "!") {
    const inner = unwrapExpression(node.argument);
    return isNodeOfType(inner, "UnaryExpression") && inner.operator === "!" ? inner.argument : null;
  }
  if (isNodeOfType(node, "CallExpression") && !node.optional && node.arguments.length === 1) {
    const callee = unwrapExpression(node.callee);
    const [argument] = node.arguments;
    if (
      isNodeOfType(callee, "Identifier") &&
      callee.name === "Boolean" &&
      !isNodeOfType(argument, "SpreadElement") &&
      isProvenUnmodifiedGlobalNamespaceReference(callee, "Boolean", scopes, undefined, true)
    ) {
      return argument;
    }
  }
  if (!isNodeOfType(node, "ConditionalExpression")) return null;
  const consequent = unwrapExpression(node.consequent);
  const alternate = unwrapExpression(node.alternate);
  return isNodeOfType(consequent, "Literal") &&
    consequent.value === true &&
    isNodeOfType(alternate, "Literal") &&
    alternate.value === false
    ? node.test
    : null;
};

const getStringFormattingDependencyKey = (
  callback: EsTreeNode,
  dependency: EsTreeNode,
  scopes: ScopeAnalysis,
): string | undefined => {
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    !isNodeOfType(dependency, "ConditionalExpression")
  ) {
    return undefined;
  }

  const testedValue = readBooleanProjection(dependency, scopes);
  const result = getSingleReturnExpression(callback);
  if (
    !isNodeOfType(testedValue, "Identifier") ||
    !isNodeOfType(result, "CallExpression") ||
    result.optional ||
    result.arguments.length !== 1 ||
    !isNodeOfType(result.callee, "Identifier") ||
    result.callee.name !== "String"
  ) {
    return undefined;
  }

  const [argument] = result.arguments;
  if (!isNodeOfType(argument, "Identifier")) return undefined;
  const symbol = scopes.symbolFor(testedValue);
  return symbol &&
    scopes.symbolFor(argument) === symbol &&
    isProvenUnmodifiedGlobalNamespaceReference(result.callee, "String", scopes, undefined, true)
    ? symbol.name
    : undefined;
};

const isCallableExpression = (node: EsTreeNode | null): boolean =>
  isNodeOfType(node, "ArrowFunctionExpression") || isNodeOfType(node, "FunctionExpression");

const isInertDefault = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "Identifier") ||
  (isNodeOfType(node, "AssignmentPattern") &&
    isNodeOfType(node.left, "Identifier") &&
    isNodeOfType(unwrapExpression(node.right), "Literal"));

const returnsCallableWithoutEvaluatingArgument = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = unwrapExpression(call.callee);
  const [argument] = call.arguments;
  if (
    call.optional ||
    call.arguments.length !== 1 ||
    !argument ||
    !isCallableExpression(unwrapExpression(argument)) ||
    !isNodeOfType(callee, "Identifier")
  ) {
    return false;
  }

  const symbol = scopes.symbolFor(callee);
  if (!symbol || !isSymbolReadOnly(symbol)) return false;
  const declaration = symbol.declarationNode;
  const container = isNodeOfType(declaration, "VariableDeclarator")
    ? declaration.parent?.parent
    : declaration.parent;
  if (!isNodeOfType(container, "Program")) return false;

  const factory = isNodeOfType(declaration, "FunctionDeclaration")
    ? declaration
    : getDirectConstInitializer(symbol);
  if (!isFunctionLike(factory) || factory.async || factory.generator) return false;
  if (!isNodeOfType(factory.params[0], "Identifier") || !factory.params.every(isInertDefault))
    return false;

  const body = unwrapExpression(factory.body);
  if (!isNodeOfType(body, "BlockStatement")) return isCallableExpression(body);
  const terminal = body.body.at(-1);
  return (
    isNodeOfType(terminal, "ReturnStatement") &&
    terminal.argument !== null &&
    isCallableExpression(unwrapExpression(terminal.argument)) &&
    body.body
      .slice(0, -1)
      .every(
        (statement) =>
          isNodeOfType(statement, "VariableDeclaration") &&
          (statement.kind === "let" || statement.kind === "var") &&
          statement.declarations.every(
            (binding) => isNodeOfType(binding.id, "Identifier") && !binding.init,
          ),
      )
  );
};

const isDeferredMemoResult = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const value = unwrapExpression(node);
  return (
    isCallableExpression(value) ||
    isNodeOfType(value, "Literal") ||
    (isNodeOfType(value, "Identifier") &&
      value.name === "undefined" &&
      scopes.isGlobalReference(value)) ||
    (isNodeOfType(value, "CallExpression") &&
      returnsCallableWithoutEvaluatingArgument(value, scopes))
  );
};

const isEagerMemoMemberRead = (node: EsTreeNode): boolean => {
  const value = unwrapExpression(node);
  return isNodeOfType(
    isNodeOfType(value, "ChainExpression") ? value.expression : value,
    "MemberExpression",
  );
};

const findProjectedBooleanMemoTest = (
  call: EsTreeNodeOfType<"CallExpression">,
  callback: EsTreeNode,
  deps: EsTreeNodeOfType<"ArrayExpression">,
  scopes: ScopeAnalysis,
): ProjectedBooleanMemoTest | undefined => {
  const [dependency] = deps.elements;
  if (
    call.optional ||
    call.arguments.length !== 2 ||
    deps.elements.length !== 1 ||
    !dependency ||
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0
  )
    return undefined;

  const callee = unwrapExpression(call.callee);
  const imported = isNodeOfType(callee, "Identifier") ? scopes.symbolFor(callee) : null;
  const importDeclaration = imported && getImportDeclarationForSymbol(imported);
  if (
    !imported ||
    !importDeclaration ||
    importDeclaration.source.value !== "react" ||
    importDeclaration.importKind === "type" ||
    !isNodeOfType(imported.declarationNode, "ImportSpecifier") ||
    imported.declarationNode.importKind === "type" ||
    getImportedName(imported.declarationNode) !== "useMemo"
  )
    return undefined;

  const projection = unwrapExpression(dependency);
  const body = unwrapExpression(callback.body);
  if (!isNodeOfType(body, "ConditionalExpression")) return undefined;
  const operand = readBooleanProjection(projection, scopes);
  const test = unwrapExpression(body.test);
  if (!operand || !isNodeOfType(test, "Identifier") || !isSameSymbol(test, operand, scopes))
    return undefined;
  const verifiedResult =
    isDeferredMemoResult(body.consequent, scopes) && isDeferredMemoResult(body.alternate, scopes);
  if (
    !verifiedResult &&
    (!isNodeOfType(projection, "ConditionalExpression") ||
      isEagerMemoMemberRead(body.consequent) ||
      isEagerMemoMemberRead(body.alternate))
  )
    return undefined;

  // A default or namespace import can expose the writable React export object
  // in CommonJS interop builds, even when the call uses a named import.
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    program.body.some(
      (statement) =>
        isNodeOfType(statement, "ImportDeclaration") &&
        statement.source.value === "react" &&
        statement.importKind !== "type" &&
        statement.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") ||
            (specifier.importKind !== "type" && getImportedName(specifier) === "default"),
        ),
    )
  )
    return undefined;

  const symbol = scopes.symbolFor(test);
  if (
    !symbol ||
    (symbol.kind !== "const" &&
      !(symbol.kind === "parameter" && isNodeOfType(symbol.declarationNode, "ObjectPattern"))) ||
    symbol.references.some((reference) => reference.flag !== "read") ||
    !hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes) ||
    closureCaptures(callback, scopes).some(
      (reference) => reference.resolvedSymbol === symbol && reference.identifier !== test,
    )
  )
    return undefined;

  // Destructured parameters do not alias arguments. Dynamic lexical access
  // can still read the original value, and CommonJS loaders can expose the
  // React export object behind a compiled named import.
  const lexicalReadBoundary = verifiedResult
    ? (findEnclosingFunction(callback) ?? callback)
    : callback;
  let usesDynamicAccess = false;
  walkAst(program, (node) => {
    if (usesDynamicAccess) return false;
    if (
      ((isNodeOfType(node, "Identifier") && node.name === "arguments") ||
        isNodeOfType(node, "ThisExpression") ||
        isNodeOfType(node, "Super") ||
        (isNodeOfType(node, "MetaProperty") && node.meta.name === "new")) &&
      isAstDescendant(node, lexicalReadBoundary)
    ) {
      usesDynamicAccess = true;
      return false;
    }
    if (
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      (isNodeOfType(node, "ImportDeclaration") &&
        node.importKind !== "type" &&
        (node.source.value === "node:module" || node.source.value === "module")) ||
      (isNodeOfType(node, "Identifier") &&
        (node.name === "require" || node.name === "module") &&
        scopes.referenceFor(node))
    )
      usesDynamicAccess = true;
    if (isNodeOfType(node, "MemberExpression")) {
      const property = getStaticPropertyName(node);
      if (property === "require" || property === "createRequire" || property === "getBuiltinModule")
        usesDynamicAccess = true;
    }
    if (isNodeOfType(node, "CallExpression") && !node.optional) {
      const callee = unwrapExpression(node.callee);
      if (isNodeOfType(callee, "Identifier") && callee.name === "eval") usesDynamicAccess = true;
    }
  });
  return usesDynamicAccess ? undefined : { guard: test, verifiedResult };
};

interface PrivateLiteralReadContext {
  readonly hookCall: EsTreeNode;
  readonly declaredSymbols: ReadonlySet<SymbolDescriptor>;
}

const collectCaptureDepKeys = (
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
  declaredExactBindingKeys?: ReadonlySet<string>,
  declaredKeys?: ReadonlySet<string>,
  allowSoleWriterEffectGuards = false,
  filename?: string,
  hookCall?: EsTreeNode,
  localCallbackRefConsumer?: EsTreeNodeOfType<"CallExpression">,
  projectedBooleanMemoTest?: EsTreeNode,
  coveredWindowListenerCaptures?: ReadonlyMap<SymbolDescriptor, ReadonlySet<string>>,
  coveredLookupEffect?: CoveredLookupEffect,
  privateLiteralReads?: PrivateLiteralReadContext,
  coveredBooleanGuard?: EsTreeNode,
  declaredAliasSymbols?: ReadonlySet<SymbolDescriptor>,
  declaredImportedForwarderDeps?: ReadonlyMap<string, EsTreeNode>,
  omittedMemoGuard?: EsTreeNode,
  allowFunctionalUpdaterForwarders = false,
  allowStaticComputedMembers = false,
  allowGuardedRecordCaptures = false,
  ignoreCaptureReference?: (identifier: EsTreeNode) => boolean,
  memoRefGetter?: MemoRefGetterCaptureOptions,
  dependencyArray?: EsTreeNode,
): CaptureCollection => {
  const keys = new Set<string>();
  const projectedLiterals = privateLiteralReads
    ? new Map<SymbolDescriptor, ReadonlySet<string> | null>()
    : null;
  const projectedAliases = declaredAliasSymbols
    ? new Map<SymbolDescriptor, SymbolDescriptor | null>()
    : null;
  let stockReactProvider: boolean | undefined;
  const guardedRecordProjections =
    allowGuardedRecordCaptures && filename
      ? new Map<SymbolDescriptor, ReadonlySet<string> | null>()
      : null;
  const stableCapturedNames = new Set<string>();
  const moduleScopeCapturedNames = new Set<string>();
  const outerFunctionCapturedNames = new Set<string>();
  const componentOrHookFunction = findEnclosingComponentOrHookFunction(callback);
  const componentOrHookScope = componentOrHookFunction
    ? scopes.ownScopeFor(componentOrHookFunction)
    : null;
  for (const reference of closureCaptures(callback, scopes)) {
    if (reference.identifier === projectedBooleanMemoTest) continue;
    if (reference.identifier === coveredBooleanGuard) continue;
    if (reference.identifier === omittedMemoGuard) continue;
    const symbol = reference.resolvedSymbol;
    if (!symbol) continue;
    if (isRecursiveInitializerCapture(symbol, callback)) continue;
    if (ignoreCaptureReference?.(reference.identifier)) continue;
    const coveredListenerKeys = coveredWindowListenerCaptures?.get(symbol);
    if (coveredListenerKeys) {
      for (const key of coveredListenerKeys) keys.add(key);
      continue;
    }
    if (allowSoleWriterEffectGuards && isSoleWriterEffectGuardCapture(symbol, callback, scopes)) {
      stableCapturedNames.add(symbol.name);
      continue;
    }
    if (
      symbolHasStableValue(symbol, scopes) ||
      isStableXstateServiceSend(symbol, scopes, filename)
    ) {
      stableCapturedNames.add(symbol.name);
      continue;
    }
    // Skip bindings declared outside any function — they don't change
    // between renders, so React doesn't need them in deps. We do NOT
    // mark these as `stableCapturedNames` because module-scope values
    // (especially imports) can technically be mutated externally —
    // upstream still flags them as unnecessary if the user lists them
    // in deps.
    if (isOutsideAllFunctions(symbol)) {
      moduleScopeCapturedNames.add(symbol.name);
      continue;
    }
    if (componentOrHookScope && !isDescendantScope(symbol.scope, componentOrHookScope)) {
      outerFunctionCapturedNames.add(symbol.name);
      continue;
    }
    const depKey = computeDepKey(reference, allowStaticComputedMembers);
    if (!depKey) continue;
    if (isStableInlineRefCurrentCapture(reference, symbol, callback, scopes, filename)) {
      stableCapturedNames.add(depKey);
      continue;
    }
    if (
      localCallbackRefConsumer &&
      depKey === symbol.name &&
      ![...(declaredKeys ?? [])].some((key) => key === depKey || key.startsWith(`${depKey}.`)) &&
      isLocalCallbackRefCurrentCapture(
        reference,
        symbol,
        localCallbackRefConsumer,
        callback,
        scopes,
      )
    ) {
      continue;
    }
    if (getStableImportedHookMemberKeys({ symbol, scopes, filename })?.has(depKey)) {
      stableCapturedNames.add(depKey);
      continue;
    }
    if (
      depKey === symbol.name &&
      isBooleanGuardReference(reference.identifier) &&
      [...(declaredKeys ?? [])].some((declaredKey) => declaredKey.startsWith(`${symbol.name}.`))
    ) {
      continue;
    }
    if (
      isGuardedRefCallbackRead(reference.identifier, symbol, callback, scopes) &&
      ![...(declaredKeys ?? [])].some((key) => isMatchingDepOrPrefix(key, depKey)) &&
      (stockReactProvider ??=
        filename !== undefined &&
        isAbsolute(filename) &&
        hasClosedReactValueImports(scopes) &&
        !hasConfiguredReactHookOverride(filename))
    ) {
      continue;
    }
    if (
      memoRefGetter &&
      ![...(declaredKeys ?? [])].some((key) => isMatchingDepOrPrefix(key, depKey)) &&
      isClosedMemoRefGetterCapture(reference, symbol, callback, memoRefGetter.hook, scopes) &&
      memoRefGetter.allowsSource() &&
      memoRefGetter.hasStockProvider()
    ) {
      stableCapturedNames.add(depKey);
      continue;
    }
    if (
      isStableRefContainerCapture(symbol, depKey, scopes) ||
      isClosedStringMemberCapture({
        reference,
        dependencyKey: depKey,
        callback,
        hookCall,
        scopes,
      }) ||
      (!declaredExactBindingKeys?.has(depKey) &&
        isLocalReturnedRefCurrentWrite(
          reference,
          callback,
          componentOrHookFunction,
          scopes,
          filename,
        ))
    ) {
      stableCapturedNames.add(depKey);
      continue;
    }
    if (
      privateLiteralReads &&
      projectedLiterals &&
      symbol.kind === "const" &&
      !declaredExactBindingKeys?.has(symbol.name)
    ) {
      if (!projectedLiterals.has(symbol)) {
        projectedLiterals.set(
          symbol,
          [...(declaredKeys ?? [])].some((key) => key.startsWith(`${symbol.name}.`))
            ? null
            : resolvePrivateLiteralReadSourceKeys(
                symbol,
                callback,
                privateLiteralReads.hookCall,
                privateLiteralReads.declaredSymbols,
                scopes,
              ),
        );
      }
      const sourceKeys = projectedLiterals.get(symbol);
      if (sourceKeys) {
        for (const sourceKey of sourceKeys) keys.add(sourceKey);
        continue;
      }
    }
    if (
      hookCall &&
      declaredAliasSymbols &&
      projectedAliases &&
      depKey.startsWith(`${symbol.name}.`)
    ) {
      if (!projectedAliases.has(symbol)) {
        const aliasAlreadyDeclared = [...(declaredKeys ?? [])].some(
          (key) => key === symbol.name || key.startsWith(`${symbol.name}.`),
        );
        projectedAliases.set(
          symbol,
          aliasAlreadyDeclared
            ? null
            : resolveDeclaredEffectAliasSource(
                symbol,
                callback,
                hookCall,
                declaredAliasSymbols,
                scopes,
              ),
        );
      }
      const source = projectedAliases.get(symbol);
      if (source) {
        keys.add(source.name);
        continue;
      }
    }
    if (
      guardedRecordProjections &&
      filename &&
      isNodeOfType(symbol.initializer, "ObjectExpression")
    ) {
      if (!guardedRecordProjections.has(symbol)) {
        guardedRecordProjections.set(
          symbol,
          resolveGuardedRecordCaptureKeys(callback, symbol, scopes, filename),
        );
      }
      const projected = guardedRecordProjections.get(symbol);
      if (projected) {
        for (const key of projected) keys.add(key);
        continue;
      }
    }
    if (depKey === symbol.name) {
      if (declaredExactBindingKeys?.has(depKey)) {
        keys.add(depKey);
        continue;
      }
      const tokenInput = readTokenizedStringDependency(
        callback,
        reference.identifier,
        symbol,
        scopes,
        filename,
      );
      if (tokenInput !== null) {
        keys.add(tokenInput);
        continue;
      }
      const spreadDependencyKeys = resolveLocalObjectSpreadDependencyKeys({
        reference,
        scopes,
        dependencyArray,
      });
      if (spreadDependencyKeys) {
        for (const spreadDependencyKey of spreadDependencyKeys) keys.add(spreadDependencyKey);
        continue;
      }
      const identitySourceKeys =
        resolveCalledArgumentPropertyKeys(reference, scopes) ??
        (allowFunctionalUpdaterForwarders
          ? resolveFunctionalUpdaterForwarderSourceKeys(reference, symbol, scopes, declaredKeys)
          : null) ??
        resolvePureCalledFunctionSourceKeys(reference, symbol, scopes) ??
        (declaredImportedForwarderDeps
          ? resolveImportedForwarderSourceKeys(
              reference,
              symbol,
              scopes,
              declaredImportedForwarderDeps,
            )
          : null) ??
        resolveRenderDerivedMutableSourceKeys(reference, symbol, scopes) ??
        resolveReactiveIdentitySourceKeys(symbol, scopes) ??
        (coveredLookupEffect
          ? resolveCoveredLookupSourceKeys(reference, symbol, scopes, coveredLookupEffect)
          : null);
      if (identitySourceKeys) {
        if (identitySourceKeys.size === 0) stableCapturedNames.add(depKey);
        for (const identitySourceKey of identitySourceKeys) keys.add(identitySourceKey);
        continue;
      }
    }
    keys.add(depKey);
  }
  // Parameter default values and computed destructuring keys are now
  // recorded as references by the scope analyzer, so `closureCaptures`
  // already collects them through the SAME filtered path as the body
  // above (module-scope / stable values excluded). A separate manual
  // param walk used to live here and added every default-value name
  // unconditionally — which mis-reported module constants like
  // `(opts = SOME_CONST) => …` as missing deps.
  return { keys, stableCapturedNames, moduleScopeCapturedNames, outerFunctionCapturedNames };
};

const isLiteralOrEmptyTemplate = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "Literal") ||
  (isNodeOfType(node, "TemplateLiteral") && getStaticTemplateLiteralValue(node) !== null);

const isNonStringLiteral = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "Literal") && typeof node.value !== "string";

const isMatchingDepOrPrefix = (declaredKey: string, captureKey: string): boolean =>
  captureKey === declaredKey || captureKey.startsWith(`${declaredKey}.`);

const hasBroaderDeclaredDependency = (
  declaredKey: string,
  declaredKeys: ReadonlySet<string>,
): boolean => {
  for (const otherDeclaredKey of declaredKeys) {
    if (otherDeclaredKey !== declaredKey && declaredKey.startsWith(`${otherDeclaredKey}.`)) {
      return true;
    }
  }
  return false;
};

const getMemberRootIdentifier = (node: EsTreeNode): EsTreeNodeOfType<"Identifier"> | null => {
  const stripped = unwrapExpression(node);
  if (isNodeOfType(stripped, "Identifier")) return stripped;
  if (isNodeOfType(stripped, "MemberExpression")) return getMemberRootIdentifier(stripped.object);
  return null;
};

const hasComputedMemberExpression = (node: EsTreeNode): boolean => {
  const stripped = unwrapExpression(node);
  if (!isNodeOfType(stripped, "MemberExpression")) return false;
  if (stripped.computed) return true;
  return hasComputedMemberExpression(stripped.object);
};

const mergeIdentitySourceKeys = (
  expressions: ReadonlyArray<EsTreeNode>,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number>,
): Set<string> | null => {
  const identitySourceKeys = new Set<string>();
  for (const expression of expressions) {
    const expressionSourceKeys = resolveIdentitySourceKeysFromExpression(
      expression,
      scopes,
      visitedSymbolIds,
    );
    if (!expressionSourceKeys) return null;
    for (const expressionSourceKey of expressionSourceKeys) {
      identitySourceKeys.add(expressionSourceKey);
    }
  }
  return identitySourceKeys;
};

const resolveIdentitySourceKeysFromExpression = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number>,
): Set<string> | null => {
  const stripped = unwrapExpression(expression);
  if (
    (isNodeOfType(stripped, "Literal") &&
      (stripped.value === null ||
        typeof stripped.value === "string" ||
        typeof stripped.value === "number" ||
        typeof stripped.value === "boolean")) ||
    (isNodeOfType(stripped, "TemplateLiteral") && getStaticTemplateLiteralValue(stripped) !== null)
  ) {
    return new Set();
  }
  if (isNodeOfType(stripped, "Identifier")) {
    const sourceSymbol = scopes.symbolFor(stripped);
    if (!sourceSymbol) return null;
    if (isOutsideAllFunctions(sourceSymbol) || symbolHasStableValue(sourceSymbol, scopes)) {
      return new Set();
    }
    if (
      sourceSymbol.kind === "const" &&
      sourceSymbol.initializer &&
      isNodeOfType(sourceSymbol.declarationNode, "VariableDeclarator") &&
      sourceSymbol.declarationNode.id === sourceSymbol.bindingIdentifier &&
      sourceSymbol.references.every((reference) => reference.flag === "read")
    ) {
      if (visitedSymbolIds.has(sourceSymbol.id)) return null;
      visitedSymbolIds.add(sourceSymbol.id);
      const sourceKeys = resolveIdentitySourceKeysFromExpression(
        sourceSymbol.initializer,
        scopes,
        visitedSymbolIds,
      );
      visitedSymbolIds.delete(sourceSymbol.id);
      if (sourceKeys) return sourceKeys;
    }
    return new Set([sourceSymbol.name]);
  }
  if (isNodeOfType(stripped, "MemberExpression")) {
    if (hasComputedMemberExpression(stripped)) return null;
    const sourceKey = stringifyMemberChain(stripped);
    const rootIdentifier = getMemberRootIdentifier(stripped);
    const rootSymbol = rootIdentifier ? scopes.symbolFor(rootIdentifier) : null;
    if (!sourceKey || !rootSymbol) return null;
    if (isOutsideAllFunctions(rootSymbol)) return new Set();
    if (isStableRefContainerCapture(rootSymbol, sourceKey, scopes)) return new Set();
    if (symbolHasStableValue(rootSymbol, scopes)) return new Set();
    return new Set([sourceKey]);
  }
  if (isNodeOfType(stripped, "LogicalExpression")) {
    return mergeIdentitySourceKeys([stripped.left, stripped.right], scopes, visitedSymbolIds);
  }
  if (isNodeOfType(stripped, "ConditionalExpression")) {
    return mergeIdentitySourceKeys(
      [stripped.test, stripped.consequent, stripped.alternate],
      scopes,
      visitedSymbolIds,
    );
  }
  return null;
};

const resolveReactiveIdentitySourceKeys = (
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): Set<string> | null => {
  if (
    symbol.kind !== "const" ||
    !symbol.initializer ||
    !isNodeOfType(symbol.declarationNode, "VariableDeclarator") ||
    symbol.declarationNode.id !== symbol.bindingIdentifier ||
    symbol.references.some((reference) => reference.flag !== "read")
  ) {
    return null;
  }
  return resolveIdentitySourceKeysFromExpression(symbol.initializer, scopes, new Set([symbol.id]));
};

const resolvePureCalledFunctionSourceKeys = (
  reference: ReferenceDescriptor,
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): Set<string> | null => {
  if (symbol.references.some((symbolReference) => symbolReference.flag !== "read")) return null;
  const referenceRoot = findTransparentExpressionRoot(reference.identifier);
  const callExpression = referenceRoot.parent;
  if (!isNodeOfType(callExpression, "CallExpression") || callExpression.callee !== referenceRoot) {
    return null;
  }
  const functionNode = getFunctionValueNode(symbol);
  if (!functionNode || !isPureDerivedFunction(functionNode)) return null;
  const sourceKeys = new Set<string>();
  for (const capturedReference of closureCaptures(functionNode, scopes)) {
    const capturedSymbol = capturedReference.resolvedSymbol;
    if (!capturedSymbol || capturedSymbol.id === symbol.id) continue;
    if (isOutsideAllFunctions(capturedSymbol) || symbolHasStableValue(capturedSymbol, scopes)) {
      continue;
    }
    const capturedKey = computeDepKey(capturedReference);
    if (!capturedKey) return null;
    if (capturedKey === capturedSymbol.name) {
      const nestedSourceKeys = resolveReactiveIdentitySourceKeys(capturedSymbol, scopes);
      if (nestedSourceKeys) {
        for (const nestedSourceKey of nestedSourceKeys) sourceKeys.add(nestedSourceKey);
        continue;
      }
    }
    sourceKeys.add(capturedKey);
  }
  return sourceKeys.size > 0 ? sourceKeys : null;
};

const isFreshStateRecordFactory = (
  fallback: EsTreeNode,
  discriminator: EsTreeNode,
  key: string,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(fallback, "CallExpression") ||
    fallback.optional ||
    !isNodeOfType(fallback.callee, "Identifier") ||
    fallback.arguments.length !== 1 ||
    !isNodeOfType(fallback.arguments[0], "Identifier") ||
    scopes.symbolFor(fallback.arguments[0]) !== scopes.symbolFor(discriminator)
  )
    return false;
  const symbol = scopes.symbolFor(fallback.callee);
  const factory = symbol && getDirectConstInitializer(symbol);
  if (
    !symbol ||
    !isOutsideAllFunctions(symbol) ||
    !isNodeOfType(factory, "ArrowFunctionExpression") ||
    factory.async ||
    factory.params.length !== 1 ||
    !isNodeOfType(factory.params[0], "Identifier")
  )
    return false;
  const parameter = scopes.symbolFor(factory.params[0]);
  const record = unwrapExpression(factory.body);
  if (!parameter || !isNodeOfType(record, "ObjectExpression")) return false;
  const keys = new Set<string>();
  for (const property of record.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed ||
      property.kind !== "init" ||
      property.method
    )
      return false;
    const name = getStaticPropertyKeyName(property);
    if (!name || name === "__proto__" || keys.has(name)) return false;
    keys.add(name);
    const value = unwrapExpression(property.value);
    if (name === key) {
      if (!isNodeOfType(value, "Identifier") || scopes.symbolFor(value) !== parameter) return false;
      continue;
    }
    if (isNodeOfType(value, "Literal")) continue;
    if (
      !isNodeOfType(value, "NewExpression") ||
      value.arguments.length !== 0 ||
      !isNodeOfType(value.callee, "Identifier") ||
      !["Map", "Set"].includes(value.callee.name) ||
      !scopes.isGlobalReference(value.callee)
    )
      return false;
  }
  return keys.has(key);
};

const resolveFunctionalUpdaterForwarderSourceKeys = (
  reference: ReferenceDescriptor,
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
  declaredKeys: ReadonlySet<string> | undefined,
): Set<string> | null => {
  const caller = reference.identifier.parent;
  const forwarder = getDirectConstInitializer(symbol);
  if (
    reference.flag !== "read" ||
    symbol.references.some(({ flag, identifier }) => {
      const parent = identifier.parent;
      return (
        flag !== "read" ||
        !isNodeOfType(parent, "CallExpression") ||
        parent.callee !== identifier ||
        parent.optional
      );
    }) ||
    !isNodeOfType(caller, "CallExpression") ||
    caller.callee !== reference.identifier ||
    caller.optional ||
    caller.arguments.length !== 1 ||
    !isFunctionLike(caller.arguments[0]) ||
    !isNodeOfType(forwarder, "ArrowFunctionExpression") ||
    forwarder.async ||
    forwarder.params.length !== 1 ||
    !isNodeOfType(forwarder.params[0], "Identifier")
  )
    return null;
  const owner = findEnclosingFunction(forwarder);
  const transformParameter = scopes.symbolFor(forwarder.params[0]);
  const write = unwrapExpression(forwarder.body);
  if (
    !owner ||
    !transformParameter ||
    !isNodeOfType(write, "CallExpression") ||
    write.optional ||
    !isNodeOfType(write.callee, "Identifier") ||
    write.arguments.length !== 1
  )
    return null;
  const pair = resolveReactUseStatePair(write.callee, scopes);
  const hook = pair?.declarator.init;
  const updater = write.arguments[0];
  if (
    !pair ||
    !isNodeOfType(hook, "CallExpression") ||
    !isReactApiCall(hook, "useState", scopes) ||
    findEnclosingFunction(pair.declarator) !== owner ||
    pair.setterSymbol !== scopes.symbolFor(write.callee) ||
    pair.setterSymbol.references.some(({ flag }) => flag !== "read") ||
    !isNodeOfType(updater, "ArrowFunctionExpression") ||
    updater.async ||
    updater.params.length !== 1 ||
    !isNodeOfType(updater.params[0], "Identifier")
  )
    return null;
  const previous = scopes.symbolFor(updater.params[0]);
  const transform = unwrapExpression(updater.body);
  if (
    !previous ||
    !isNodeOfType(transform, "CallExpression") ||
    transform.optional ||
    !isNodeOfType(transform.callee, "Identifier") ||
    scopes.symbolFor(transform.callee) !== transformParameter ||
    transform.arguments.length !== 1
  )
    return null;
  const choice = transform.arguments[0];
  if (
    !isNodeOfType(choice, "ConditionalExpression") ||
    !isNodeOfType(choice.test, "BinaryExpression") ||
    choice.test.operator !== "===" ||
    !isNodeOfType(choice.test.left, "MemberExpression") ||
    choice.test.left.optional ||
    choice.test.left.computed ||
    !isNodeOfType(choice.test.left.object, "Identifier") ||
    scopes.symbolFor(choice.test.left.object) !== previous ||
    !isNodeOfType(choice.test.right, "Identifier") ||
    !isNodeOfType(choice.consequent, "Identifier") ||
    scopes.symbolFor(choice.consequent) !== previous
  )
    return null;
  const key = getStaticPropertyName(choice.test.left);
  const source = scopes.symbolFor(choice.test.right);
  const callback = findEnclosingFunction(caller);
  const program = findProgramRoot(forwarder);
  const callbackRoot = callback && findTransparentExpressionRoot(callback);
  const hookCall = callbackRoot?.parent;
  if (
    !key ||
    !source ||
    !declaredKeys?.has(source.name) ||
    (source.kind !== "const" && source.kind !== "parameter") ||
    !program ||
    !hasCompleteSymbolReferences(source, program, scopes) ||
    !hasCompleteSymbolReferences(symbol, program, scopes) ||
    !hasCompleteSymbolReferences(pair.setterSymbol, program, scopes) ||
    source.references.some(
      ({ flag, identifier }) => flag !== "read" || isWithinAssignmentTarget(identifier),
    ) ||
    !callback ||
    findEnclosingFunction(callback) !== owner ||
    !isNodeOfType(hookCall, "CallExpression") ||
    hookCall.arguments[0] !== callbackRoot ||
    !isReactApiCall(hookCall, "useEffect", scopes) ||
    !isNodeOfType(hookCall.arguments[1], "ArrayExpression") ||
    !hookCall.arguments[1].elements.some(
      (element) => isNodeOfType(element, "Identifier") && scopes.symbolFor(element) === source,
    ) ||
    !isFreshStateRecordFactory(choice.alternate, choice.test.right, key, scopes)
  )
    return null;
  for (const capture of closureCaptures(callback, scopes)) {
    const captured = capture.resolvedSymbol;
    if (
      !captured ||
      captured.id === symbol.id ||
      isOutsideAllFunctions(captured) ||
      symbolHasStableValue(captured, scopes)
    )
      continue;
    const capturedKey = computeDepKey(capture);
    if (![...declaredKeys].some((declared) => isMatchingDepOrPrefix(declared, capturedKey)))
      return null;
  }
  let opaque = false;
  walkAst(owner, (node) => {
    if (opaque) return false;
    opaque =
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "Identifier") && node.name === "eval");
    return !opaque;
  });
  return opaque ? null : new Set([source.name]);
};

const mergeDerivedExpressionSourceKeys = (
  expressions: ReadonlyArray<EsTreeNode>,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number>,
): Set<string> | null => {
  const sourceKeys = new Set<string>();
  for (const expression of expressions) {
    const expressionSourceKeys = resolveDerivedExpressionSourceKeys(
      expression,
      scopes,
      visitedSymbolIds,
    );
    if (!expressionSourceKeys) return null;
    for (const expressionSourceKey of expressionSourceKeys) sourceKeys.add(expressionSourceKey);
  }
  return sourceKeys;
};

const resolveDerivedExpressionSourceKeys = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number>,
): Set<string> | null => {
  const candidate = unwrapExpression(expression);
  if (isNodeOfType(candidate, "Literal")) return new Set();
  if (isNodeOfType(candidate, "Identifier")) {
    if (scopes.isGlobalReference(candidate)) return new Set();
    const sourceSymbol = scopes.symbolFor(candidate);
    if (!sourceSymbol) return null;
    if (isOutsideAllFunctions(sourceSymbol) || symbolHasStableValue(sourceSymbol, scopes)) {
      return new Set();
    }
    if (
      sourceSymbol.kind === "const" &&
      sourceSymbol.initializer &&
      isNodeOfType(sourceSymbol.declarationNode, "VariableDeclarator") &&
      sourceSymbol.declarationNode.id === sourceSymbol.bindingIdentifier &&
      sourceSymbol.references.every((sourceReference) => sourceReference.flag === "read") &&
      !visitedSymbolIds.has(sourceSymbol.id)
    ) {
      visitedSymbolIds.add(sourceSymbol.id);
      const sourceKeys = resolveDerivedExpressionSourceKeys(
        sourceSymbol.initializer,
        scopes,
        visitedSymbolIds,
      );
      visitedSymbolIds.delete(sourceSymbol.id);
      if (sourceKeys) return sourceKeys;
    }
    return new Set([sourceSymbol.name]);
  }
  if (isNodeOfType(candidate, "MemberExpression")) {
    if (hasComputedMemberExpression(candidate)) return null;
    const sourceKey = stringifyMemberChain(candidate);
    const rootIdentifier = getMemberRootIdentifier(candidate);
    const rootSymbol = rootIdentifier ? scopes.symbolFor(rootIdentifier) : null;
    if (!sourceKey || !rootSymbol) return null;
    if (isOutsideAllFunctions(rootSymbol) || symbolHasStableValue(rootSymbol, scopes)) {
      return new Set();
    }
    return new Set([sourceKey]);
  }
  if (isNodeOfType(candidate, "BinaryExpression") || isNodeOfType(candidate, "LogicalExpression")) {
    return mergeDerivedExpressionSourceKeys(
      [candidate.left, candidate.right],
      scopes,
      visitedSymbolIds,
    );
  }
  if (isNodeOfType(candidate, "UnaryExpression") && candidate.operator !== "delete") {
    return resolveDerivedExpressionSourceKeys(candidate.argument, scopes, visitedSymbolIds);
  }
  if (isNodeOfType(candidate, "ConditionalExpression")) {
    return mergeDerivedExpressionSourceKeys(
      [candidate.test, candidate.consequent, candidate.alternate],
      scopes,
      visitedSymbolIds,
    );
  }
  if (isNodeOfType(candidate, "TemplateLiteral")) {
    return mergeDerivedExpressionSourceKeys(candidate.expressions, scopes, visitedSymbolIds);
  }
  if (isNodeOfType(candidate, "NewExpression")) {
    const callee = unwrapExpression(candidate.callee);
    if (
      !isNodeOfType(callee, "Identifier") ||
      callee.name !== "Error" ||
      !scopes.isGlobalReference(callee)
    ) {
      return null;
    }
    const argumentsToAnalyze: EsTreeNode[] = [];
    for (const argument of candidate.arguments) {
      if (!isAstNode(argument) || isNodeOfType(argument, "SpreadElement")) return null;
      argumentsToAnalyze.push(argument);
    }
    return mergeDerivedExpressionSourceKeys(argumentsToAnalyze, scopes, visitedSymbolIds);
  }
  return null;
};

const resolveWriteControlSourceKeys = (
  assignment: EsTreeNodeOfType<"AssignmentExpression">,
  boundaryFunction: EsTreeNode,
  scopes: ScopeAnalysis,
): Set<string> | null => {
  const sourceKeys = new Set<string>();
  let currentNode: EsTreeNode = assignment;
  while (currentNode.parent && currentNode.parent !== boundaryFunction) {
    const parentNode: EsTreeNode = currentNode.parent;
    if (isNodeOfType(parentNode, "IfStatement")) {
      if (parentNode.test === currentNode) return null;
      const testSourceKeys = resolveDerivedExpressionSourceKeys(parentNode.test, scopes, new Set());
      if (!testSourceKeys) return null;
      for (const testSourceKey of testSourceKeys) sourceKeys.add(testSourceKey);
    } else if (
      !isNodeOfType(parentNode, "ExpressionStatement") &&
      !isNodeOfType(parentNode, "BlockStatement")
    ) {
      return null;
    }
    currentNode = parentNode;
  }
  return currentNode.parent === boundaryFunction ? sourceKeys : null;
};

const isReadOnlyInitialStateUse = (referenceNode: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const referenceRoot = findTransparentExpressionRoot(referenceNode);
  const callExpression = referenceRoot.parent;
  return (
    isNodeOfType(callExpression, "CallExpression") &&
    callExpression.arguments.some((argument) => argument === referenceRoot) &&
    isReactApiCall(callExpression, "useState", scopes, {
      allowGlobalReactNamespace: true,
      allowUnboundBareCalls: true,
      resolveNamedAliases: true,
    })
  );
};

const resolveRenderDerivedMutableSourceKeys = (
  capturedReference: ReferenceDescriptor,
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): Set<string> | null => {
  if (
    symbol.kind !== "let" ||
    !isNodeOfType(symbol.declarationNode, "VariableDeclarator") ||
    symbol.declarationNode.id !== symbol.bindingIdentifier
  ) {
    return null;
  }
  const boundaryFunction = findEnclosingFunction(symbol.bindingIdentifier);
  if (!boundaryFunction) return null;
  const capturingFunction = findEnclosingFunction(capturedReference.identifier);
  if (!capturingFunction || capturingFunction === boundaryFunction) return null;
  const sourceKeys = new Set<string>();
  if (symbol.initializer) {
    const initializerSourceKeys = resolveDerivedExpressionSourceKeys(
      symbol.initializer,
      scopes,
      new Set([symbol.id]),
    );
    if (!initializerSourceKeys) return null;
    for (const initializerSourceKey of initializerSourceKeys) sourceKeys.add(initializerSourceKey);
  }
  let writeCount = 0;
  for (const symbolReference of symbol.references) {
    if (symbolReference.flag === "read") {
      if (
        findEnclosingFunction(symbolReference.identifier) !== capturingFunction &&
        !isReadOnlyInitialStateUse(symbolReference.identifier, scopes)
      ) {
        return null;
      }
      continue;
    }
    if (symbolReference.flag !== "write") return null;
    const referenceRoot = findTransparentExpressionRoot(symbolReference.identifier);
    const assignment = referenceRoot.parent;
    if (
      !isNodeOfType(assignment, "AssignmentExpression") ||
      assignment.operator !== "=" ||
      assignment.left !== referenceRoot ||
      findEnclosingFunction(referenceRoot) !== boundaryFunction
    ) {
      return null;
    }
    const assignmentSourceKeys = resolveDerivedExpressionSourceKeys(
      assignment.right,
      scopes,
      new Set([symbol.id]),
    );
    const controlSourceKeys = resolveWriteControlSourceKeys(assignment, boundaryFunction, scopes);
    if (!assignmentSourceKeys || !controlSourceKeys) return null;
    for (const assignmentSourceKey of assignmentSourceKeys) sourceKeys.add(assignmentSourceKey);
    for (const controlSourceKey of controlSourceKeys) sourceKeys.add(controlSourceKey);
    writeCount += 1;
  }
  return writeCount > 0 && sourceKeys.size > 0 ? sourceKeys : null;
};

// Extra (unused) deps in effect hooks are allowed as intentional
// re-run triggers (upstream blesses `useEffect(() => scrollTo(0, 0),
// [activeTab])`). A `useCallback(...)` binding is the one shape that
// can't be a meaningful trigger: its identity is a pure artifact of
// its own deps array, so an author wanting a trigger would list those
// deps directly — an unused memoized callback in effect deps is a
// refactoring leftover.
const isUseCallbackResultDep = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const rootSymbol = getRootSymbol(node, scopes);
  const initializer = rootSymbol?.initializer ? unwrapExpression(rootSymbol.initializer) : null;
  return Boolean(
    initializer &&
    isNodeOfType(initializer, "CallExpression") &&
    getHookName(initializer.callee, scopes) === "useCallback",
  );
};

const isExtraReactiveDepAllowed = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const rootIdentifier = getMemberRootIdentifier(node);
  if (!rootIdentifier) return false;
  const symbol = scopes.symbolFor(rootIdentifier);
  if (!symbol || isOutsideAllFunctions(symbol)) return false;
  return !isUseCallbackResultDep(node, scopes);
};

const getRootSymbol = (node: EsTreeNode, scopes: ScopeAnalysis): SymbolDescriptor | null => {
  const rootIdentifier = getMemberRootIdentifier(node);
  return rootIdentifier ? scopes.symbolFor(rootIdentifier) : null;
};

// A declared dep written as a zero-arg accessor call (`getConfig()`) is
// keyed by its callee, so symbol lookups for that dep must also resolve
// through the callee — `getMemberRootIdentifier` returns null on a
// CallExpression node.
const getDeclaredDepSymbolSource = (node: EsTreeNode): EsTreeNode => {
  const stripped = unwrapExpression(node);
  if (isNodeOfType(stripped, "CallExpression") && (stripped.arguments?.length ?? 0) === 0) {
    return stripped.callee;
  }
  return node;
};

const isRegExpLiteral = (node: EsTreeNode): boolean => {
  if (!isNodeOfType(node, "Literal")) return false;
  return Boolean((node as { regex?: unknown }).regex);
};

const isSameSymbol = (left: EsTreeNode, right: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const leftCandidate = unwrapExpression(left);
  const rightCandidate = unwrapExpression(right);
  if (!isNodeOfType(leftCandidate, "Identifier") || !isNodeOfType(rightCandidate, "Identifier")) {
    return false;
  }
  const leftSymbol = scopes.symbolFor(leftCandidate);
  const rightSymbol = scopes.symbolFor(rightCandidate);
  return Boolean(leftSymbol && rightSymbol && leftSymbol.id === rightSymbol.id);
};

const isUndefinedExpression = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const candidate = unwrapExpression(node);
  return (
    (isNodeOfType(candidate, "Identifier") &&
      candidate.name === "undefined" &&
      scopes.isGlobalReference(candidate)) ||
    (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "void")
  );
};

const getComponentPropsType = (
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const bindingProperty = symbol.bindingIdentifier.parent;
  const bindingPattern = bindingProperty?.parent;
  if (isNodeOfType(bindingPattern, "ObjectPattern")) {
    const annotation = bindingPattern.typeAnnotation;
    if (annotation && isNodeOfType(annotation, "TSTypeAnnotation")) {
      return annotation.typeAnnotation;
    }
  }
  const componentFunction = findEnclosingFunction(symbol.bindingIdentifier);
  if (!componentFunction) return null;
  const functionRoot = findTransparentExpressionRoot(componentFunction);
  const declarator = functionRoot.parent;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== functionRoot ||
    !isNodeOfType(declarator.id, "Identifier")
  ) {
    return null;
  }
  const componentSymbol = scopes.symbolFor(declarator.id);
  if (!componentSymbol || !symbolHasReactComponentTypeAnnotation(componentSymbol, scopes)) {
    return null;
  }
  const annotation = declarator.id.typeAnnotation;
  if (!annotation || !isNodeOfType(annotation, "TSTypeAnnotation")) return null;
  const componentType = annotation.typeAnnotation;
  return isNodeOfType(componentType, "TSTypeReference")
    ? (componentType.typeArguments?.params[0] ?? null)
    : null;
};

const getNamedPropsPropertyType = (
  typeNode: EsTreeNode,
  propertyName: string,
  referenceNode: EsTreeNode,
  visitedTypeNames: ReadonlySet<string> = new Set(),
): EsTreeNode | null => {
  if (isNodeOfType(typeNode, "TSTypeAnnotation")) {
    return getNamedPropsPropertyType(
      typeNode.typeAnnotation,
      propertyName,
      referenceNode,
      visitedTypeNames,
    );
  }
  if (isNodeOfType(typeNode, "TSIntersectionType")) {
    for (const memberType of typeNode.types) {
      const propertyType = getNamedPropsPropertyType(
        memberType,
        propertyName,
        referenceNode,
        visitedTypeNames,
      );
      if (propertyType) return propertyType;
    }
    return null;
  }
  if (isNodeOfType(typeNode, "TSTypeAliasDeclaration")) {
    return getNamedPropsPropertyType(
      typeNode.typeAnnotation,
      propertyName,
      referenceNode,
      visitedTypeNames,
    );
  }
  const members = isNodeOfType(typeNode, "TSTypeLiteral")
    ? typeNode.members
    : isNodeOfType(typeNode, "TSInterfaceDeclaration")
      ? typeNode.body.body
      : null;
  if (members) {
    for (const member of members) {
      if (
        !isNodeOfType(member, "TSPropertySignature") ||
        getStaticKeyName(member.key) !== propertyName
      ) {
        continue;
      }
      return member.typeAnnotation?.typeAnnotation ?? null;
    }
    return null;
  }
  if (
    !isNodeOfType(typeNode, "TSTypeReference") ||
    !isNodeOfType(typeNode.typeName, "Identifier") ||
    visitedTypeNames.has(typeNode.typeName.name)
  ) {
    return null;
  }
  const nextVisitedTypeNames = new Set(visitedTypeNames).add(typeNode.typeName.name);
  for (const declaration of findSameFileTypeDeclarations(referenceNode, typeNode.typeName.name)) {
    const propertyType = getNamedPropsPropertyType(
      declaration,
      propertyName,
      referenceNode,
      nextVisitedTypeNames,
    );
    if (propertyType) return propertyType;
  }
  return null;
};

const typeExcludesNull = (
  typeNode: EsTreeNode,
  referenceNode: EsTreeNode,
  visitedTypeNames: ReadonlySet<string> = new Set(),
): boolean => {
  if (isNodeOfType(typeNode, "TSTypeAnnotation")) {
    return typeExcludesNull(typeNode.typeAnnotation, referenceNode, visitedTypeNames);
  }
  if (
    isNodeOfType(typeNode, "TSNullKeyword") ||
    isNodeOfType(typeNode, "TSAnyKeyword") ||
    isNodeOfType(typeNode, "TSUnknownKeyword")
  ) {
    return false;
  }
  if (isNodeOfType(typeNode, "TSUnionType")) {
    return typeNode.types.every((memberType) =>
      typeExcludesNull(memberType, referenceNode, visitedTypeNames),
    );
  }
  if (!isNodeOfType(typeNode, "TSTypeReference")) return true;
  if (!isNodeOfType(typeNode.typeName, "Identifier")) return false;
  if (visitedTypeNames.has(typeNode.typeName.name)) return false;
  const declarations = findSameFileTypeDeclarations(referenceNode, typeNode.typeName.name);
  if (declarations.length === 0) {
    return (
      getImportSourceForName(referenceNode, typeNode.typeName.name) === null &&
      NON_NULLISH_GLOBAL_TYPE_REFERENCES.has(typeNode.typeName.name)
    );
  }
  const nextVisitedTypeNames = new Set(visitedTypeNames).add(typeNode.typeName.name);
  return declarations.every((declaration) =>
    isNodeOfType(declaration, "TSTypeAliasDeclaration")
      ? typeExcludesNull(declaration.typeAnnotation, referenceNode, nextVisitedTypeNames)
      : isNodeOfType(declaration, "TSInterfaceDeclaration"),
  );
};

const controlledValueTypeExcludesNull = (
  controlledValue: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const candidate = unwrapExpression(controlledValue);
  if (!isNodeOfType(candidate, "Identifier")) return false;
  const symbol = scopes.symbolFor(candidate);
  if (!symbol) return false;
  const directType = getSymbolTypeAnnotation(symbol);
  if (directType) return typeExcludesNull(directType, candidate);
  const bindingProperty = symbol.bindingIdentifier.parent;
  if (!isNodeOfType(bindingProperty, "Property")) return false;
  const propertyName = getStaticKeyName(bindingProperty.key);
  const propsType = getComponentPropsType(symbol, scopes);
  if (!propertyName || !propsType) return false;
  const propertyType = getNamedPropsPropertyType(propsType, propertyName, candidate);
  return Boolean(propertyType && typeExcludesNull(propertyType, candidate));
};

const isProvablyNonNullishStateInitializer = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
): boolean => {
  const candidate = unwrapExpression(node);
  if (
    isNodeOfType(candidate, "ArrayExpression") ||
    isNodeOfType(candidate, "ObjectExpression") ||
    isNodeOfType(candidate, "ClassExpression") ||
    isNodeOfType(candidate, "NewExpression") ||
    isNodeOfType(candidate, "TemplateLiteral")
  ) {
    return true;
  }
  if (isNodeOfType(candidate, "Literal")) return candidate.value !== null;
  if (isNodeOfType(candidate, "LogicalExpression") && candidate.operator === "??") {
    return isProvablyNonNullishStateInitializer(candidate.right, scopes, visitedSymbolIds);
  }
  if (isNodeOfType(candidate, "ConditionalExpression")) {
    return (
      isProvablyNonNullishStateInitializer(candidate.consequent, scopes, visitedSymbolIds) &&
      isProvablyNonNullishStateInitializer(candidate.alternate, scopes, visitedSymbolIds)
    );
  }
  if (!isNodeOfType(candidate, "Identifier")) return false;
  const symbol = scopes.symbolFor(candidate);
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !symbol.initializer ||
    visitedSymbolIds.has(symbol.id)
  ) {
    return false;
  }
  const nextVisitedSymbolIds = new Set(visitedSymbolIds).add(symbol.id);
  return isProvablyNonNullishStateInitializer(symbol.initializer, scopes, nextVisitedSymbolIds);
};

const getReactStateInitializer = (node: EsTreeNode, scopes: ScopeAnalysis): EsTreeNode | null => {
  const candidate = unwrapExpression(node);
  if (!isNodeOfType(candidate, "Identifier")) return null;
  const stateSymbol = scopes.symbolFor(candidate);
  const declarator = stateSymbol?.declarationNode;
  if (
    !stateSymbol ||
    !declarator ||
    !isNodeOfType(declarator, "VariableDeclarator") ||
    !isNodeOfType(declarator.id, "ArrayPattern") ||
    declarator.id.elements[0] !== stateSymbol.bindingIdentifier ||
    !isNodeOfType(declarator.init, "CallExpression") ||
    !isReactApiCall(declarator.init, "useState", scopes, {
      allowGlobalReactNamespace: true,
      allowUnboundBareCalls: true,
      resolveNamedAliases: true,
    })
  ) {
    return null;
  }
  const stateInitializer = declarator.init.arguments[0];
  if (!isAstNode(stateInitializer) || isNodeOfType(stateInitializer, "SpreadElement")) {
    return null;
  }
  const candidateInitializer = unwrapExpression(stateInitializer);
  if (
    isNodeOfType(candidateInitializer, "ArrowFunctionExpression") &&
    !candidateInitializer.async &&
    !isNodeOfType(candidateInitializer.body, "BlockStatement")
  ) {
    return candidateInitializer.body;
  }
  return stateInitializer;
};

const isControlledStateSelection = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const candidate = unwrapExpression(node);
  if (!isNodeOfType(candidate, "ConditionalExpression")) return false;
  const test = unwrapExpression(candidate.test);
  if (!isNodeOfType(test, "Identifier")) return false;
  const testSymbol = scopes.symbolFor(test);
  const comparison = testSymbol?.initializer ? unwrapExpression(testSymbol.initializer) : null;
  if (
    testSymbol?.kind !== "const" ||
    !comparison ||
    !isNodeOfType(comparison, "BinaryExpression") ||
    (comparison.operator !== "!==" && comparison.operator !== "!=")
  ) {
    return false;
  }
  let controlledValue: EsTreeNode | null = null;
  if (isUndefinedExpression(comparison.right, scopes)) {
    controlledValue = comparison.left;
  } else if (isUndefinedExpression(comparison.left, scopes)) {
    controlledValue = comparison.right;
  }
  const consequent = unwrapExpression(candidate.consequent);
  const selectedValue =
    isNodeOfType(consequent, "LogicalExpression") && consequent.operator === "??"
      ? consequent.left
      : consequent;
  if (!controlledValue || !isSameSymbol(selectedValue, controlledValue, scopes)) {
    return false;
  }
  const stateInitializer = getReactStateInitializer(candidate.alternate, scopes);
  return Boolean(
    stateInitializer &&
    isProvablyNonNullishStateInitializer(stateInitializer, scopes) &&
    controlledValueTypeExcludesNull(controlledValue, scopes),
  );
};

const isUnstableInitializer = (
  node: EsTreeNode | null,
  scopes: ScopeAnalysis,
  isNestedInitializer = false,
): boolean => {
  if (!node) return false;
  const stripped = unwrapExpression(node);
  if (isRegExpLiteral(stripped)) return true;
  if (isNodeOfType(stripped, "ConditionalExpression")) {
    if (isControlledStateSelection(stripped, scopes)) return false;
    return (
      isUnstableInitializer(stripped.consequent, scopes, true) ||
      isUnstableInitializer(stripped.alternate, scopes, true)
    );
  }
  if (isNodeOfType(stripped, "LogicalExpression")) {
    if (stripped.operator === "??" && isControlledStateSelection(stripped.left, scopes)) {
      return isUnstableInitializer(stripped.left, scopes, true);
    }
    return (
      isUnstableInitializer(stripped.left, scopes, true) ||
      isUnstableInitializer(stripped.right, scopes, true)
    );
  }
  return (
    isNodeOfType(stripped, "ObjectExpression") ||
    isNodeOfType(stripped, "ArrayExpression") ||
    (isNestedInitializer &&
      (isNodeOfType(stripped, "ArrowFunctionExpression") ||
        isNodeOfType(stripped, "FunctionExpression"))) ||
    isNodeOfType(stripped, "ClassExpression") ||
    isNodeOfType(stripped, "ClassDeclaration") ||
    isNodeOfType(stripped, "JSXElement") ||
    isNodeOfType(stripped, "JSXFragment") ||
    isNodeOfType(stripped, "AssignmentExpression") ||
    isNodeOfType(stripped, "NewExpression")
  );
};

const isPotentiallyFreshComparedValue = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number> = new Set(),
): boolean => {
  const candidate = unwrapExpression(node);
  if (isUnstableInitializer(candidate, scopes)) return true;
  if (isNodeOfType(candidate, "ConditionalExpression")) {
    return (
      isPotentiallyFreshComparedValue(candidate.consequent, scopes, visitedSymbolIds) ||
      isPotentiallyFreshComparedValue(candidate.alternate, scopes, visitedSymbolIds)
    );
  }
  if (isNodeOfType(candidate, "LogicalExpression")) {
    return (
      isPotentiallyFreshComparedValue(candidate.left, scopes, visitedSymbolIds) ||
      isPotentiallyFreshComparedValue(candidate.right, scopes, visitedSymbolIds)
    );
  }
  if (!isNodeOfType(candidate, "Identifier")) return false;
  const symbol = scopes.symbolFor(candidate);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return false;
  if (symbol.kind === "let" || symbol.kind === "var") return true;
  if (symbol.kind !== "const" || !symbol.initializer) return false;
  visitedSymbolIds.add(symbol.id);
  return isPotentiallyFreshComparedValue(symbol.initializer, scopes, visitedSymbolIds);
};

const isExtraDepAllowedForHook = (
  hookName: string,
  node: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isExtraReactiveDepAllowed(node, scopes)) return false;
  if (EFFECT_HOOKS_ALLOWING_EXTRA_REACTIVE_DEPS.has(hookName)) return true;
  if (hookName !== "useMemo") return false;
  const rootSymbol = getRootSymbol(node, scopes);
  return Boolean(
    rootSymbol &&
    !symbolHasStableValue(rootSymbol, scopes) &&
    !isUnstableInitializer(rootSymbol.initializer, scopes),
  );
};

const hasDirectIdentifierDeclarator = (symbol: SymbolDescriptor): boolean =>
  (isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    isNodeOfType(symbol.declarationNode.id, "Identifier")) ||
  isNodeOfType(symbol.declarationNode, "ClassDeclaration");

const isFunctionValueSymbol = (symbol: SymbolDescriptor): boolean =>
  getFunctionValueNode(symbol) !== null;

interface StateSetterDescriptor {
  setterSymbol: SymbolDescriptor;
  stateSymbol: SymbolDescriptor | null;
}

const FRESH_STATE_CONSTRUCTOR_NAMES: ReadonlySet<string> = new Set([
  "Array",
  "Date",
  "Error",
  "Map",
  "Object",
  "RegExp",
  "Set",
  "WeakMap",
  "WeakSet",
]);

const getBindingIdentifier = (node: EsTreeNode | null | undefined): EsTreeNode | null => {
  if (!node) return null;
  const candidate = isNodeOfType(node, "AssignmentPattern") ? node.left : node;
  return isNodeOfType(candidate, "Identifier") ? candidate : null;
};

const resolveStateSetterSymbol = (
  identifier: EsTreeNode,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  const visitedSymbolIds = new Set<number>();
  let symbol = scopes.symbolFor(identifier);
  while (
    symbol?.kind === "const" &&
    isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    symbol.declarationNode.id === symbol.bindingIdentifier &&
    symbol.initializer
  ) {
    if (visitedSymbolIds.has(symbol.id)) return null;
    visitedSymbolIds.add(symbol.id);
    const initializer = unwrapExpression(symbol.initializer);
    if (!isNodeOfType(initializer, "Identifier")) return symbol;
    symbol = scopes.symbolFor(initializer);
  }
  return symbol;
};

const getStateSetterDescriptor = (
  identifier: EsTreeNode,
  scopes: ScopeAnalysis,
): StateSetterDescriptor | null => {
  const setterSymbol = resolveStateSetterSymbol(identifier, scopes);
  if (!setterSymbol || !isNodeOfType(setterSymbol.declarationNode, "VariableDeclarator")) {
    return null;
  }
  const declarator = setterSymbol.declarationNode;
  if (!isNodeOfType(declarator.id, "ArrayPattern")) return null;
  const setterElement = declarator.id.elements?.[1];
  const setterBinding = isAstNode(setterElement) ? getBindingIdentifier(setterElement) : null;
  if (!setterBinding || setterBinding !== setterSymbol.bindingIdentifier) return null;
  const initializer = declarator.init ? unwrapExpression(declarator.init) : null;
  if (
    !initializer ||
    !isNodeOfType(initializer, "CallExpression") ||
    !isReactApiCall(initializer, "useState", scopes, {
      allowGlobalReactNamespace: true,
      allowUnboundBareCalls: true,
      resolveNamedAliases: true,
    })
  ) {
    return null;
  }
  const stateElement = declarator.id.elements?.[0];
  const stateBinding = isAstNode(stateElement) ? getBindingIdentifier(stateElement) : null;
  return {
    setterSymbol,
    stateSymbol: stateBinding ? scopes.symbolFor(stateBinding) : null,
  };
};

const expressionReadsSymbol = (
  node: EsTreeNode,
  symbol: SymbolDescriptor | null,
  scopes: ScopeAnalysis,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
): boolean => {
  if (!symbol) return false;
  const candidate = unwrapExpression(node);
  if (isNodeOfType(candidate, "Identifier")) {
    const reference = scopes.referenceFor(candidate);
    if (reference?.flag !== "write" && reference?.resolvedSymbol?.id === symbol.id) return true;
    const candidateSymbol = reference?.resolvedSymbol;
    if (
      candidateSymbol?.kind === "const" &&
      candidateSymbol.initializer &&
      !isOutsideAllFunctions(candidateSymbol) &&
      !visitedSymbolIds.has(candidateSymbol.id)
    ) {
      const nextVisitedSymbolIds = new Set(visitedSymbolIds);
      nextVisitedSymbolIds.add(candidateSymbol.id);
      return expressionReadsSymbol(
        candidateSymbol.initializer,
        symbol,
        scopes,
        nextVisitedSymbolIds,
      );
    }
    return false;
  }
  const record = candidate as unknown as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key === "parent") continue;
    const child = record[key];
    if (Array.isArray(child)) {
      if (child.some((item) => isAstNode(item) && expressionReadsSymbol(item, symbol, scopes))) {
        return true;
      }
    } else if (isAstNode(child) && expressionReadsSymbol(child, symbol, scopes)) {
      return true;
    }
  }
  return false;
};

const isGuaranteedFreshStateValue = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
): boolean => {
  const candidate = unwrapExpression(node);
  if (
    isNodeOfType(candidate, "ObjectExpression") ||
    isNodeOfType(candidate, "ArrayExpression") ||
    isNodeOfType(candidate, "JSXElement") ||
    isNodeOfType(candidate, "JSXFragment") ||
    isRegExpLiteral(candidate)
  ) {
    return true;
  }
  if (isNodeOfType(candidate, "SequenceExpression")) {
    const finalExpression = candidate.expressions.at(-1);
    return Boolean(finalExpression && isGuaranteedFreshStateValue(finalExpression, scopes));
  }
  if (isNodeOfType(candidate, "ConditionalExpression")) {
    return (
      isGuaranteedFreshStateValue(candidate.consequent, scopes, visitedSymbolIds) &&
      isGuaranteedFreshStateValue(candidate.alternate, scopes, visitedSymbolIds)
    );
  }
  if (isNodeOfType(candidate, "LogicalExpression")) {
    return (
      isGuaranteedFreshStateValue(candidate.left, scopes, visitedSymbolIds) &&
      isGuaranteedFreshStateValue(candidate.right, scopes, visitedSymbolIds)
    );
  }
  if (isNodeOfType(candidate, "CallExpression")) {
    const callee = unwrapExpression(candidate.callee);
    return (
      isNodeOfType(callee, "Identifier") &&
      scopes.isGlobalReference(callee) &&
      (callee.name === "Array" || callee.name === "Object") &&
      (callee.name === "Array" || candidate.arguments.length === 0)
    );
  }
  if (isNodeOfType(candidate, "NewExpression")) {
    const callee = unwrapExpression(candidate.callee);
    return (
      isNodeOfType(callee, "Identifier") &&
      scopes.isGlobalReference(callee) &&
      FRESH_STATE_CONSTRUCTOR_NAMES.has(callee.name) &&
      (callee.name !== "Object" || candidate.arguments.length === 0)
    );
  }
  if (!isNodeOfType(candidate, "Identifier")) return false;
  const symbol = scopes.symbolFor(candidate);
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !symbol.initializer ||
    isOutsideAllFunctions(symbol) ||
    visitedSymbolIds.has(symbol.id)
  ) {
    return false;
  }
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  return isGuaranteedFreshStateValue(symbol.initializer, scopes, nextVisitedSymbolIds);
};

const isNonZeroLiteral = (node: EsTreeNode): boolean => {
  const candidate = unwrapExpression(node);
  return (
    isNodeOfType(candidate, "Literal") &&
    ((typeof candidate.value === "number" && candidate.value !== 0) ||
      (typeof candidate.value === "bigint" && candidate.value !== 0n) ||
      (typeof candidate.value === "string" && candidate.value.length > 0))
  );
};

const isProvablyChangingExpression = (
  node: EsTreeNode,
  previousValueSymbol: SymbolDescriptor | null,
  scopes: ScopeAnalysis,
): boolean => {
  const candidate = unwrapExpression(node);
  if (isGuaranteedFreshStateValue(candidate, scopes)) return true;
  if (isNodeOfType(candidate, "ConditionalExpression")) {
    const isConsequentChanging = isProvablyChangingExpression(
      candidate.consequent,
      previousValueSymbol,
      scopes,
    );
    const isAlternateChanging = isProvablyChangingExpression(
      candidate.alternate,
      previousValueSymbol,
      scopes,
    );
    return expressionReadsSymbol(candidate.test, previousValueSymbol, scopes)
      ? isConsequentChanging && isAlternateChanging
      : isConsequentChanging || isAlternateChanging;
  }
  if (!expressionReadsSymbol(candidate, previousValueSymbol, scopes)) return false;
  if (isNodeOfType(candidate, "UnaryExpression")) return candidate.operator === "!";
  if (isNodeOfType(candidate, "UpdateExpression")) return true;
  if (!isNodeOfType(candidate, "BinaryExpression")) return false;
  return (
    (candidate.operator === "+" || candidate.operator === "-") &&
    expressionReadsSymbol(candidate.left, previousValueSymbol, scopes) &&
    isNonZeroLiteral(candidate.right)
  );
};

const isFreshEqualityGuardUpdater = (
  node: EsTreeNode,
  previousValueSymbol: SymbolDescriptor | null,
  scopes: ScopeAnalysis,
): boolean => {
  const candidate = unwrapExpression(node);
  if (!isNodeOfType(candidate, "ConditionalExpression")) return false;
  const test = unwrapExpression(candidate.test);
  if (
    !isNodeOfType(test, "BinaryExpression") ||
    !["===", "!==", "==", "!="].includes(test.operator)
  ) {
    return false;
  }
  const isPreviousValue = (expression: EsTreeNode): boolean => {
    const expressionCandidate = unwrapExpression(expression);
    return (
      isNodeOfType(expressionCandidate, "Identifier") &&
      scopes.symbolFor(expressionCandidate)?.id === previousValueSymbol?.id
    );
  };
  let comparedValue: EsTreeNode | null = null;
  if (isPreviousValue(test.left)) comparedValue = test.right;
  if (isPreviousValue(test.right)) comparedValue = test.left;
  if (!comparedValue || !isPotentiallyFreshComparedValue(comparedValue, scopes)) return false;
  const isComparedValue = (expression: EsTreeNode): boolean => {
    const expressionCandidate = unwrapExpression(expression);
    const comparedCandidate = unwrapExpression(comparedValue);
    if (isNodeOfType(expressionCandidate, "Identifier")) {
      return (
        isNodeOfType(comparedCandidate, "Identifier") &&
        scopes.symbolFor(expressionCandidate)?.id === scopes.symbolFor(comparedCandidate)?.id
      );
    }
    return (
      isNodeOfType(expressionCandidate, "Literal") &&
      isNodeOfType(comparedCandidate, "Literal") &&
      expressionCandidate.value === comparedCandidate.value
    );
  };
  const equalityTest = test.operator === "===" || test.operator === "==";
  return equalityTest
    ? isPreviousValue(candidate.consequent) && isComparedValue(candidate.alternate)
    : isComparedValue(candidate.consequent) && isPreviousValue(candidate.alternate);
};

const isProvablyChangingFunctionalUpdater = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const updater = unwrapExpression(node);
  if (
    !isNodeOfType(updater, "ArrowFunctionExpression") &&
    !isNodeOfType(updater, "FunctionExpression")
  ) {
    return false;
  }
  const previousValueParameter = updater.params?.[0];
  if (!previousValueParameter || !isNodeOfType(previousValueParameter, "Identifier")) return false;
  const previousValueSymbol = scopes.symbolFor(previousValueParameter);
  if (!isNodeOfType(updater.body, "BlockStatement")) {
    return (
      isFreshEqualityGuardUpdater(updater.body, previousValueSymbol, scopes) ||
      isProvablyChangingExpression(updater.body, previousValueSymbol, scopes)
    );
  }
  if (updater.body.body.length !== 1) return false;
  const soleStatement = updater.body.body[0];
  if (!isNodeOfType(soleStatement, "ReturnStatement") || !isAstNode(soleStatement.argument)) {
    return false;
  }
  return (
    isFreshEqualityGuardUpdater(soleStatement.argument, previousValueSymbol, scopes) ||
    isProvablyChangingExpression(soleStatement.argument, previousValueSymbol, scopes)
  );
};

const isProvablyRenderChangingSetterCall = (
  identifier: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const setterCall = identifier.parent;
  if (
    !setterCall ||
    !isNodeOfType(setterCall, "CallExpression") ||
    setterCall.callee !== identifier
  ) {
    return false;
  }
  const descriptor = getStateSetterDescriptor(identifier, scopes);
  const writtenValue = setterCall.arguments?.[0];
  if (!descriptor || !writtenValue || !isAstNode(writtenValue)) return false;
  return isProvablyChangingFunctionalUpdater(writtenValue, scopes)
    ? true
    : isProvablyChangingExpression(writtenValue, descriptor.stateSymbol, scopes);
};

const findRenderChangingStateSetterName = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  filename: string | undefined,
): string | null => {
  let setterName: string | null = null;
  const visit = (current: EsTreeNode): void => {
    if (setterName) return;
    if (
      current !== node &&
      (isNodeOfType(current, "FunctionDeclaration") ||
        isNodeOfType(current, "FunctionExpression") ||
        isNodeOfType(current, "ArrowFunctionExpression"))
    ) {
      return;
    }
    if (isNodeOfType(current, "Identifier")) {
      const descriptor = getStateSetterDescriptor(current, scopes);
      if (
        descriptor &&
        isProvablyRenderChangingSetterCall(current, scopes) &&
        !endsWithDisabledTerminalStateGuard(node, current, scopes, filename) &&
        !hasUnreachableRefGuardedStateWrite(node, current, scopes, filename) &&
        !hasNeverArmedTerminalStateReset(node, current, scopes, filename)
      ) {
        setterName = descriptor.setterSymbol.name;
        return;
      }
    }
    const record = current as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "parent") continue;
      const child = record[key];
      if (Array.isArray(child)) {
        for (const item of child) if (isAstNode(item)) visit(item);
      } else if (isAstNode(child)) {
        visit(child);
      }
    }
  };
  visit(node);
  return setterName;
};

const findStateSetterReferenceName = (node: EsTreeNode, scopes: ScopeAnalysis): string | null => {
  let setterName: string | null = null;
  const visit = (current: EsTreeNode): void => {
    if (setterName) return;
    if (
      current !== node &&
      (isNodeOfType(current, "FunctionDeclaration") ||
        isNodeOfType(current, "FunctionExpression") ||
        isNodeOfType(current, "ArrowFunctionExpression"))
    ) {
      return;
    }
    if (isNodeOfType(current, "Identifier")) {
      const descriptor = getStateSetterDescriptor(current, scopes);
      if (descriptor) {
        setterName = descriptor.setterSymbol.name;
        return;
      }
    }
    const record = current as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "parent") continue;
      const child = record[key];
      if (Array.isArray(child)) {
        for (const item of child) if (isAstNode(item)) visit(item);
      } else if (isAstNode(child)) {
        visit(child);
      }
    }
  };
  visit(node);
  return setterName;
};

const collectOuterAssignments = (
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
): ReadonlyArray<{ name: string; node: EsTreeNode }> => {
  const callbackScope = scopes.ownScopeFor(callback) ?? scopes.scopeFor(callback);
  const assignments: Array<{ name: string; node: EsTreeNode }> = [];
  const seenNames = new Set<string>();
  const visit = (node: EsTreeNode): void => {
    if (isNodeOfType(node, "AssignmentExpression") && isNodeOfType(node.left, "Identifier")) {
      const symbol = scopes.symbolFor(node.left);
      if (
        symbol &&
        !seenNames.has(symbol.name) &&
        !isOutsideAllFunctions(symbol) &&
        !isDescendantScope(symbol.scope, callbackScope)
      ) {
        seenNames.add(symbol.name);
        assignments.push({ name: symbol.name, node: node.left });
      }
    }
    const record = node as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "parent") continue;
      const child = record[key];
      if (Array.isArray(child)) {
        for (const item of child) if (isAstNode(item)) visit(item);
      } else if (isAstNode(child)) {
        visit(child);
      }
    }
  };
  visit(callback);
  return assignments;
};

const getRefCurrentNameFromMemberExpression = (node: EsTreeNode): string | null => {
  const chain = stringifyMemberChain(node);
  if (!chain) return null;
  const currentIndex = chain.indexOf(".current");
  return currentIndex === -1 ? null : chain.slice(0, currentIndex + ".current".length);
};

interface RefCurrentInCleanup {
  refCurrentName: string;
  refSymbol: SymbolDescriptor | null;
}

const findRefCurrentInCleanup = (
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
): RefCurrentInCleanup | null => {
  let cleanupFunction: EsTreeNode | null = null;
  const findReturn = (node: EsTreeNode): void => {
    if (cleanupFunction) return;
    if (
      node !== callback &&
      (isNodeOfType(node, "FunctionExpression") || isNodeOfType(node, "ArrowFunctionExpression"))
    ) {
      return;
    }
    if (isNodeOfType(node, "ReturnStatement")) {
      const argument = node.argument as EsTreeNode | null;
      if (
        argument &&
        (isNodeOfType(argument, "FunctionExpression") ||
          isNodeOfType(argument, "ArrowFunctionExpression"))
      ) {
        cleanupFunction = argument;
        return;
      }
    }
    const record = node as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "parent") continue;
      const child = record[key];
      if (Array.isArray(child)) {
        for (const item of child) if (isAstNode(item)) findReturn(item);
      } else if (isAstNode(child)) {
        findReturn(child);
      }
    }
  };
  findReturn(callback);
  if (!cleanupFunction) return null;

  let found: RefCurrentInCleanup | null = null;
  const visitCleanup = (node: EsTreeNode): void => {
    if (found) return;
    if (isNodeOfType(node, "MemberExpression")) {
      // The receiver can still read a ref when the terminal `.current` is write-only.
      const isPlainCurrentWrite =
        !node.computed &&
        isNodeOfType(node.property, "Identifier") &&
        node.property.name === "current" &&
        getAssignedExpressionForWrite(node) !== null;
      const candidateName = isPlainCurrentWrite
        ? null
        : getRefCurrentNameFromMemberExpression(node);
      if (candidateName) {
        const rootIdentifier = getMemberRootIdentifier(node);
        const symbol = rootIdentifier ? scopes.symbolFor(rootIdentifier) : null;
        const callbackScope = scopes.ownScopeFor(callback) ?? scopes.scopeFor(callback);
        if (!symbol || !isDescendantScope(symbol.scope, callbackScope)) {
          found = { refCurrentName: candidateName, refSymbol: symbol };
          return;
        }
      }
    }
    const record = node as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "parent") continue;
      const child = record[key];
      if (Array.isArray(child)) {
        for (const item of child) if (isAstNode(item)) visitCleanup(item);
      } else if (isAstNode(child)) {
        visitCleanup(child);
      }
    }
  };
  visitCleanup(cleanupFunction);
  return found;
};

const hasRefCurrentAssignmentInComponent = (refSymbol: SymbolDescriptor | null): boolean => {
  if (!refSymbol) return false;
  for (const reference of refSymbol.references) {
    const memberParent = reference.identifier.parent;
    if (!memberParent || !isNodeOfType(memberParent, "MemberExpression")) continue;
    if (memberParent.object !== reference.identifier) continue;
    if (getRefCurrentNameFromMemberExpression(memberParent) === null) continue;
    const assignmentParent = memberParent.parent;
    if (
      assignmentParent &&
      isNodeOfType(assignmentParent, "AssignmentExpression") &&
      assignmentParent.left === memberParent
    ) {
      return true;
    }
    // `ref.current++` / `ref.current--` marks a mutable counter ref the
    // component owns, not a React-managed DOM node.
    if (
      assignmentParent &&
      isNodeOfType(assignmentParent, "UpdateExpression") &&
      assignmentParent.argument === memberParent
    ) {
      return true;
    }
  }
  return false;
};

// A ref seeded with a real value (`useRef(new Set())`, `useRef(0)`,
// `useRef({ timer: null })`) is a mutable data cell, not a handle to a
// React-rendered DOM node — the "cleanup may read the wrong node"
// warning doesn't apply. `useRef()` / `useRef(null)` stay eligible:
// that's the DOM-ref idiom the warning exists for.
const isSeededDataRefSymbol = (
  refSymbol: SymbolDescriptor | null,
  scopes: ScopeAnalysis,
): boolean => {
  if (!refSymbol) return false;
  const initializer = refSymbol.initializer ? unwrapExpression(refSymbol.initializer) : null;
  if (!initializer || !isNodeOfType(initializer, "CallExpression")) return false;
  if (getHookName(initializer.callee, scopes) !== "useRef") return false;
  const firstArgument = initializer.arguments[0];
  if (!firstArgument || !isAstNode(firstArgument)) return false;
  const strippedArgument = unwrapExpression(firstArgument);
  if (isNodeOfType(strippedArgument, "Literal") && strippedArgument.value === null) return false;
  if (isNodeOfType(strippedArgument, "Identifier") && strippedArgument.name === "undefined") {
    return false;
  }
  return true;
};

const hasRefCurrentAssignment = (callback: EsTreeNode, refCurrentName: string): boolean => {
  let didAssignRefCurrent = false;
  const visit = (node: EsTreeNode): void => {
    if (didAssignRefCurrent) return;
    if (
      node !== callback &&
      (isNodeOfType(node, "FunctionExpression") || isNodeOfType(node, "ArrowFunctionExpression"))
    ) {
      return;
    }
    if (isNodeOfType(node, "AssignmentExpression")) {
      const leftName = getRefCurrentNameFromMemberExpression(node.left);
      if (leftName === refCurrentName) {
        didAssignRefCurrent = true;
        return;
      }
    }
    const record = node as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "parent") continue;
      const child = record[key];
      if (Array.isArray(child)) {
        for (const item of child) if (isAstNode(item)) visit(item);
      } else if (isAstNode(child)) {
        visit(child);
      }
    }
  };
  visit(callback);
  return didAssignRefCurrent;
};

const isOuterFunctionScopeDep = (
  node: EsTreeNode,
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const rootIdentifier = getMemberRootIdentifier(node);
  if (!rootIdentifier) return false;
  const symbol = scopes.symbolFor(rootIdentifier);
  if (!symbol || isOutsideAllFunctions(symbol)) return false;
  const componentOrHookFunction = findEnclosingComponentOrHookFunction(callback);
  const componentOrHookScope = componentOrHookFunction
    ? scopes.ownScopeFor(componentOrHookFunction)
    : null;
  return Boolean(componentOrHookScope && !isDescendantScope(symbol.scope, componentOrHookScope));
};

const hasMemberCallForRoot = (
  node: EsTreeNode,
  rootName: string,
  scopes: ScopeAnalysis,
): boolean => {
  const rootSymbol =
    closureCaptures(node, scopes).find((reference) => reference.resolvedSymbol?.name === rootName)
      ?.resolvedSymbol ?? null;
  if (!rootSymbol) return false;
  let didFindMemberCall = false;
  walkAst(node, (current) => {
    if (didFindMemberCall) return false;
    if (isNodeOfType(current, "CallExpression")) {
      const callee = unwrapExpression(current.callee);
      if (isNodeOfType(callee, "MemberExpression")) {
        let chainObject = unwrapExpression(callee.object);
        let doesChainPassThroughCurrent = false;
        while (chainObject && isNodeOfType(chainObject, "MemberExpression")) {
          if (
            isNodeOfType(chainObject.property, "Identifier") &&
            chainObject.property.name === "current"
          ) {
            doesChainPassThroughCurrent = true;
            break;
          }
          chainObject = unwrapExpression(chainObject.object);
        }
        if (
          !doesChainPassThroughCurrent &&
          chainObject &&
          isNodeOfType(chainObject, "Identifier") &&
          chainObject.name === rootName &&
          scopes.symbolFor(chainObject) === rootSymbol
        ) {
          didFindMemberCall = true;
          return false;
        }
      }
    }
  });
  return didFindMemberCall;
};

const addAggregatePropsDependency = (
  captureKeys: Set<string>,
  declaredKeys: ReadonlySet<string>,
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
  shouldUseCuratedBehavior: boolean,
): void => {
  const propsCaptureKeys = [...captureKeys].filter((captureKey) => captureKey.startsWith("props."));
  const propsCaptureCount = propsCaptureKeys.length;
  if (propsCaptureCount < 2 || declaredKeys.has("props")) return;
  const areAllPropsCapturesCovered = propsCaptureKeys.every((captureKey) =>
    [...declaredKeys].some((declaredKey) => isMatchingDepOrPrefix(declaredKey, captureKey)),
  );
  if (shouldUseCuratedBehavior && areAllPropsCapturesCovered) return;
  if (hasMemberCallForRoot(callback, "props", scopes)) captureKeys.add("props");
};

const isReadOnlyMemoBinding = (symbol: SymbolDescriptor): boolean =>
  symbol.scope.symbols.every((other) => other === symbol || other.name !== symbol.name) &&
  isSymbolReadOnly(symbol);

const getOwnMemoBinding = (
  symbol: SymbolDescriptor,
  body: EsTreeNodeOfType<"BlockStatement">,
): EsTreeNodeOfType<"VariableDeclaration"> | null => {
  const declaration = symbol.declarationNode;
  const statement = declaration.parent;
  return symbol.kind === "const" &&
    isNodeOfType(declaration, "VariableDeclarator") &&
    declaration.id === symbol.bindingIdentifier &&
    isNodeOfType(statement, "VariableDeclaration") &&
    statement.declarations.length === 1 &&
    statement.parent === body &&
    isReadOnlyMemoBinding(symbol)
    ? statement
    : null;
};

const getDirectCalleeCall = (node: EsTreeNode): EsTreeNodeOfType<"CallExpression"> | null => {
  const call = node.parent;
  return isNodeOfType(call, "CallExpression") &&
    call.callee === node &&
    !call.optional &&
    call.arguments.every((argument) => !isNodeOfType(argument, "SpreadElement"))
    ? call
    : null;
};

const isReadOnlyReactImport = (symbol: SymbolDescriptor | null | undefined): boolean =>
  !!symbol && getValueImportSource(symbol) === "react" && isReadOnlyMemoBinding(symbol);

const isNamedReactMemoHook = (
  call: EsTreeNodeOfType<"CallExpression">,
  hookName: "useCallback" | "useEffect" | "useRef",
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(call.callee, "Identifier") || getDirectCalleeCall(call.callee) !== call)
    return false;
  const binding = scopes.symbolFor(call.callee);
  const declaration = binding?.declarationNode;
  return (
    isReadOnlyReactImport(binding) &&
    isNodeOfType(declaration, "ImportSpecifier") &&
    getImportedName(declaration) === hookName
  );
};

const isPrivateNullRefInitializer = (
  initializer: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const [initialValue] = initializer.arguments;
  if (
    initializer.arguments.length !== 1 ||
    !isNodeOfType(initialValue, "Literal") ||
    initialValue.value !== null
  )
    return false;
  if (isNamedReactMemoHook(initializer, "useRef", scopes)) return true;
  const callee = initializer.callee;
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    callee.optional ||
    !isNodeOfType(callee.object, "Identifier") ||
    getStaticPropertyName(callee) !== "useRef" ||
    getDirectCalleeCall(callee) !== initializer
  )
    return false;
  const binding = scopes.symbolFor(callee.object);
  if (!binding || !isReadOnlyReactImport(binding)) return false;
  if (
    !isNodeOfType(binding.declarationNode, "ImportDefaultSpecifier") &&
    !isNodeOfType(binding.declarationNode, "ImportNamespaceSpecifier")
  )
    return false;
  return isReadOnlyReactObject(binding);
};

const getOwnRefCurrent = (identifier: EsTreeNode): EsTreeNodeOfType<"MemberExpression"> | null => {
  const member = identifier.parent;
  return isNodeOfType(member, "MemberExpression") &&
    member.object === identifier &&
    !member.optional &&
    !member.computed &&
    getStaticPropertyName(member) === "current"
    ? member
    : null;
};

const isMemoCallbackBookkeepingRef = (
  symbol: SymbolDescriptor,
  references: ReadonlyArray<ReferenceDescriptor>,
  callbackBody: EsTreeNodeOfType<"BlockStatement">,
  ownerBody: EsTreeNodeOfType<"BlockStatement">,
  memoStatement: EsTreeNodeOfType<"VariableDeclaration">,
  scopes: ScopeAnalysis,
): boolean => {
  const refDeclaration = getOwnMemoBinding(symbol, ownerBody);
  const initializer = symbol.initializer;
  if (
    !refDeclaration ||
    refDeclaration.range[0] >= memoStatement.range[0] ||
    !isNodeOfType(initializer, "CallExpression") ||
    !isPrivateNullRefInitializer(initializer, scopes) ||
    !symbol.references.every((reference) => getOwnRefCurrent(reference.identifier))
  )
    return false;

  // The callback can initialize a private ref and use that handle as a method receiver.
  // Arbitrary live ref inputs and reading the previous handle are outside this proof.
  let initialization: EsTreeNodeOfType<"ExpressionStatement"> | undefined;
  const uses: EsTreeNodeOfType<"MemberExpression">[] = [];
  for (const reference of references) {
    const current = getOwnRefCurrent(reference.identifier);
    if (!current) return false;
    const parent = current.parent;
    if (
      isNodeOfType(parent, "AssignmentExpression") &&
      parent.operator === "=" &&
      parent.left === current
    ) {
      const statement = parent.parent;
      if (
        initialization ||
        !isNodeOfType(statement, "ExpressionStatement") ||
        statement.expression !== parent ||
        statement.parent !== callbackBody
      )
        return false;
      initialization = statement;
      continue;
    }
    if (
      !isNodeOfType(parent, "MemberExpression") ||
      parent.object !== current ||
      parent.optional ||
      parent.computed ||
      !getDirectCalleeCall(parent)
    )
      return false;
    uses.push(current);
  }
  const initializationEnd = initialization?.range[1];
  if (initializationEnd === undefined) return false;
  return uses.every((use) => {
    const useOwner = findEnclosingFunction(use);
    if (useOwner === callbackBody.parent) return use.range[0] >= initializationEnd;
    if (
      !isNodeOfType(useOwner, "ArrowFunctionExpression") &&
      !isNodeOfType(useOwner, "FunctionExpression")
    ) {
      return false;
    }
    const registration = useOwner.parent;
    return (
      isNodeOfType(registration, "CallExpression") &&
      registration.arguments.some((argument) => argument === useOwner) &&
      findEnclosingFunction(registration) === callbackBody.parent &&
      registration.range[0] >= initializationEnd
    );
  });
};

const getMemoDependencySymbols = (
  dependencies: EsTreeNodeOfType<"ArrayExpression">,
  owner: EsTreeNode,
  scopes: ScopeAnalysis,
): ReadonlySet<SymbolDescriptor> | null => {
  const symbols = new Set<SymbolDescriptor>();
  for (const item of dependencies.elements) {
    if (!isNodeOfType(item, "Identifier")) return null;
    const symbol = scopes.referenceFor(item)?.resolvedSymbol;
    if (
      !symbol ||
      (symbol.kind !== "const" && symbol.kind !== "parameter") ||
      findEnclosingFunction(symbol.bindingIdentifier) !== owner ||
      symbols.has(symbol) ||
      !isReadOnlyMemoBinding(symbol)
    ) {
      return null;
    }
    symbols.add(symbol);
  }
  return symbols;
};

const REACT_LOADING_GLOBALS = new Set([
  "__non_webpack_require__",
  "__webpack_require__",
  "document",
  "exports",
  "frames",
  "Function",
  "global",
  "globalThis",
  "jest",
  "module",
  "opener",
  "parent",
  "process",
  "require",
  "self",
  "setInterval",
  "setTimeout",
  "top",
  "vi",
]);

const REACT_LOADING_MODULES = new Set([
  "@jest/globals",
  "bun:test",
  "esmock",
  "mock-require",
  "module",
  "node:module",
  "node:test",
  "proxyquire",
  "rewire",
  "testdouble",
  "vitest",
]);

const isReadOnlyReactObject = (symbol: SymbolDescriptor): boolean =>
  isReadOnlyMemoBinding(symbol) &&
  symbol.references.every((reference) => {
    const member = reference.identifier.parent;
    return (
      isNodeOfType(member, "MemberExpression") &&
      member.object === reference.identifier &&
      !member.computed &&
      !member.optional &&
      getStaticPropertyName(member) === "useRef" &&
      !!getDirectCalleeCall(member)
    );
  });

const isDirectWindowListenerUse = (identifier: EsTreeNode): boolean => {
  const member = identifier.parent;
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.object !== identifier ||
    member.computed ||
    member.optional ||
    !getDirectCalleeCall(member)
  )
    return false;
  const property = getStaticPropertyName(member);
  return property === "addEventListener" || property === "removeEventListener";
};

const REACT_PROVIDER_CAPABILITY_PROPERTIES = new Set([
  "__proto__",
  "constructor",
  "createRequire",
  "getBuiltinModule",
  "require",
  "useCallback",
  "useEffect",
]);

const isReactModuleSpecifier = (value: string): boolean => {
  const source = normalizeFilename(value).toLowerCase();
  return (
    source === "react" ||
    source.startsWith("react/") ||
    /(?:^|\/)node_modules\/react(?:\/|$)/u.test(source)
  );
};

const isExecutablePathImport = (source: string): boolean =>
  source.startsWith(".") ||
  source.startsWith("/") ||
  source.startsWith("#") ||
  source.includes("\\") ||
  /^[a-z][a-z\d+.-]*:/iu.test(source);

const isDirectMemoStylesheetImport = (
  statement: EsTreeNodeOfType<"ImportDeclaration">,
  scopes: ScopeAnalysis,
): boolean => {
  // Under ordinary CSS-module loading, only an immutable className lookup is
  // admitted. Executable path imports cannot transport a second React provider.
  if (
    !/^(?:\.\/|(?:\.\.\/)+)[a-z\d_.-]+\.module\.(?:css|less|sass|scss)$/iu.test(
      statement.source.value,
    ) ||
    statement.specifiers.length !== 1
  )
    return false;
  const [specifier] = statement.specifiers;
  if (!isNodeOfType(specifier, "ImportDefaultSpecifier")) return false;
  const symbol = scopes.symbolFor(specifier.local);
  return (
    !!symbol &&
    isReadOnlyMemoBinding(symbol) &&
    symbol.references.every((reference) => {
      const member = reference.identifier.parent;
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== reference.identifier ||
        member.computed ||
        member.optional ||
        getStaticPropertyName(member) === null
      )
        return false;
      const container = member.parent;
      const attribute = container?.parent;
      return (
        isNodeOfType(container, "JSXExpressionContainer") &&
        container.expression === member &&
        isNodeOfType(attribute, "JSXAttribute") &&
        attribute.value === container &&
        isNodeOfType(attribute.name, "JSXIdentifier") &&
        attribute.name.name === "className"
      );
    })
  );
};

const openReactProviderByProgram = new WeakMap<EsTreeNode, boolean>();

const hasOpenReactMemoProvider = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const program = findProgramRoot(node);
  if (!program) return true;
  const cached = openReactProviderByProgram.get(program);
  if (cached !== undefined) return cached;
  let found = false;
  walkAst(program, (candidate) => {
    if (found) return false;
    if (isNodeOfType(candidate, "ImportDeclaration")) {
      if (isTypeOnlyImport(candidate)) return false;
      const source = candidate.source.value;
      if (typeof source !== "string" || REACT_LOADING_MODULES.has(source)) {
        found = true;
        return false;
      }
      if (isExecutablePathImport(source)) {
        found = !isDirectMemoStylesheetImport(candidate, scopes);
        return false;
      }
      if (!isReactModuleSpecifier(source)) return false;
      // Decline alternate paths into the React package. For the default/CJS
      // namespace object, permit only direct useRef calls without object escape.
      found =
        source !== "react" ||
        candidate.specifiers.some((specifier) => {
          if (isNodeOfType(specifier, "ImportSpecifier")) {
            if (specifier.importKind === "type") return false;
            const name = getImportedName(specifier);
            if (name?.startsWith("__")) return true;
            if (name !== "default") return false;
          }
          const symbol = scopes.symbolFor(specifier.local);
          return !symbol || !isReadOnlyReactObject(symbol);
        });
      return false;
    }
    if (
      isNodeOfType(candidate, "ImportExpression") ||
      isNodeOfType(candidate, "TSImportEqualsDeclaration") ||
      isNodeOfType(candidate, "ThisExpression") ||
      isNodeOfType(candidate, "WithStatement") ||
      (isNodeOfType(candidate, "Identifier") &&
        (candidate.name === "eval" ||
          candidate.name === "arguments" ||
          (scopes.isGlobalReference(candidate) &&
            (REACT_LOADING_GLOBALS.has(candidate.name) ||
              (candidate.name === "window" && !isDirectWindowListenerUse(candidate)))))) ||
      (isNodeOfType(candidate, "MemberExpression") &&
        REACT_PROVIDER_CAPABILITY_PROPERTIES.has(getStaticPropertyName(candidate) ?? "")) ||
      (isNodeOfType(candidate, "Literal") &&
        typeof candidate.value === "string" &&
        isReactModuleSpecifier(candidate.value)) ||
      (isNodeOfType(candidate, "TemplateLiteral") &&
        isReactModuleSpecifier(getStaticTemplateLiteralValue(candidate) ?? ""))
    )
      found = true;
  });
  openReactProviderByProgram.set(program, found);
  return found;
};

const canSkipOrReorderMemoHooks = (
  effect: EsTreeNode,
  ownerBody: EsTreeNodeOfType<"BlockStatement">,
  scopes: ScopeAnalysis,
): boolean => {
  let found = false;
  walkAst(ownerBody, (node) => {
    if (found || node.range[0] >= effect.range[0] || isFunctionLike(node)) return false;
    const hook = isNodeOfType(node, "CallExpression") ? getHookName(node.callee, scopes) : null;
    if (
      isNodeOfType(node, "ReturnStatement") ||
      (hook !== null && isReactHookName(hook) && !isNodeOnUnconditionalPath(node, ownerBody))
    ) {
      found = true;
      return false;
    }
  });
  return found;
};

const isCoveredDirectMemoCall = (
  effect: EsTreeNodeOfType<"CallExpression">,
  dependencies: EsTreeNodeOfType<"ArrayExpression">,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  const [effectCallback] = effect.arguments;
  const statement = effect.parent;
  const owner = findEnclosingFunction(effect);
  if (
    !isFunctionLike(owner) ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    statement.parent !== owner.body ||
    !isNodeOfType(effectCallback, "ArrowFunctionExpression") ||
    effectCallback.async ||
    effectCallback.params.length !== 0 ||
    effect.arguments.length !== 2 ||
    effect.arguments[1] !== dependencies ||
    !isNamedReactMemoHook(effect, "useEffect", scopes)
  )
    return false;
  const ownerBody = owner.body;
  if (canSkipOrReorderMemoHooks(effect, ownerBody, scopes)) return false;
  const effectDeps = getMemoDependencySymbols(dependencies, owner, scopes);
  if (!effectDeps) return false;
  const references = closureCaptures(effectCallback, scopes).filter(
    (reference) => reference.resolvedSymbol?.name === name,
  );
  const symbol = references[0]?.resolvedSymbol;
  if (
    !symbol ||
    !references.every((reference) => {
      if (reference.resolvedSymbol !== symbol) return false;
      const call = getDirectCalleeCall(reference.identifier);
      return (
        !!call &&
        findEnclosingFunction(call) === effectCallback &&
        isNodeOfType(call.parent, "ExpressionStatement") &&
        call.parent.expression === call
      );
    })
  )
    return false;
  if (!symbol.references.every((reference) => getDirectCalleeCall(reference.identifier)))
    return false;

  const memoDeclaration = getOwnMemoBinding(symbol, ownerBody);
  const initializer = symbol.initializer;
  if (
    !memoDeclaration ||
    memoDeclaration.range[0] >= statement.range[0] ||
    !isNodeOfType(initializer, "CallExpression") ||
    initializer.arguments.length !== 2 ||
    !isNamedReactMemoHook(initializer, "useCallback", scopes)
  )
    return false;
  const [callback, memoDependencies] = initializer.arguments;
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    !callback.params.every((param) => isNodeOfType(param, "Identifier")) ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !isNodeOfType(memoDependencies, "ArrayExpression")
  )
    return false;
  const memoDeps = getMemoDependencySymbols(memoDependencies, owner, scopes);
  if (
    !memoDeps ||
    memoDeps.size === 0 ||
    ![...memoDeps].every((dep) => effectDeps.has(dep)) ||
    hasOpenReactMemoProvider(effect, scopes)
  )
    return false;

  const callbackBody = callback.body;
  const remainingCaptures = new Map<SymbolDescriptor, ReferenceDescriptor[]>();
  for (const reference of closureCaptures(callback, scopes)) {
    const captured = reference.resolvedSymbol;
    if (!captured || memoDeps.has(captured) || isOutsideAllFunctions(captured)) continue;
    const existing = remainingCaptures.get(captured);
    if (existing) existing.push(reference);
    else remainingCaptures.set(captured, [reference]);
  }
  return [...remainingCaptures].every(([captured, references]) =>
    isMemoCallbackBookkeepingRef(
      captured,
      references,
      callbackBody,
      ownerBody,
      memoDeclaration,
      scopes,
    ),
  );
};
type ForwardedEffectCall = EsTreeNodeOfType<"CallExpression">;

interface EffectForwardingAnalysis {
  readonly uncheckedCallers: Set<ForwardedEffectCall>;
  readonly fallbackReports: Array<() => void>;
}

export const exhaustiveDeps = defineRule({
  id: "exhaustive-deps",
  title: "Missing effect dependencies",
  severity: "warn",
  tags: ["test-noise"],
  recommendation: `Don't blindly add missing dependencies. Read the hook callback first.

Bad:
useEffect(() => {
  setCount(count + 1);
}, [count]);

Better:
useEffect(() => {
  setCount((currentCount) => currentCount + 1);
}, []);

If the missing value is recreated every render, move it inside the hook or stabilize it before adding it to deps.`,
  category: "Correctness",
  create: (hostContext) => {
    const shouldUseCuratedBehavior = shouldUseCuratedPortBehavior(hostContext.settings);
    let viteSourceProject: ReturnType<typeof readCuratedViteSourceProject> | undefined;
    const getViteSourceProject = () => {
      if (viteSourceProject === undefined) {
        viteSourceProject = readCuratedViteSourceProject(hostContext);
      }
      return viteSourceProject;
    };
    const nodeStartOffset = (node: EsTreeNode): number | null => {
      const nodeWithOffsets = node as { start?: number; range?: [number, number] };
      if (typeof nodeWithOffsets.start === "number") return nodeWithOffsets.start;
      if (Array.isArray(nodeWithOffsets.range)) return nodeWithOffsets.range[0];
      return null;
    };
    const context: typeof hostContext = {
      get filename() {
        return hostContext.filename;
      },
      get settings() {
        return hostContext.settings;
      },
      get scopes() {
        return hostContext.scopes;
      },
      get cfg() {
        return hostContext.cfg;
      },
      report: (descriptor) => {
        if (isExhaustiveDepsSuppressedAt(hostContext.filename, nodeStartOffset(descriptor.node))) {
          return;
        }
        hostContext.report(descriptor);
      },
    };
    const settings = resolveExhaustiveDepsSettings(context.settings);
    const additionalHooksRegex = buildAdditionalHooksRegex(settings.additionalHooks);
    let stockMemoRefGetterProvider: boolean | undefined;
    const hasStockMemoRefGetterProvider = (): boolean =>
      (stockMemoRefGetterProvider ??= hasStockReactStateProvider(context));
    let hasOrdinaryGetterSource: boolean | undefined;
    const allowsMemoRefGetterSource = (): boolean => {
      if (hasOrdinaryGetterSource !== undefined) return hasOrdinaryGetterSource;
      const source = hostContext.sourceCode?.getText?.();
      // An explicit JSX pragma may give the host callback a different invocation contract.
      return (hasOrdinaryGetterSource = source !== undefined && !source.includes("@jsx"));
    };
    const isHookOfInterest = (hookName: string, callee: EsTreeNode): boolean => {
      if (HOOKS_REQUIRING_DEPS_MATCH.has(hookName)) return true;
      if (
        additionalHooksRegex &&
        isNodeOfType(callee, "Identifier") &&
        additionalHooksRegex.test(hookName)
      ) {
        return true;
      }
      return false;
    };
    const isAutoDependenciesHook = (hookName: string): boolean =>
      settings.experimental_autoDependenciesHooks.includes(hookName);

    const forwardingAnalyses: EffectForwardingAnalysis[] = [];
    const forwardingByCaller = new Map<ForwardedEffectCall, EffectForwardingAnalysis>();
    const forwardingByInnerCall = new Map<ForwardedEffectCall, EffectForwardingAnalysis>();

    return {
      Program() {
        if (!shouldUseCuratedBehavior) return;
        const browserCandidates = collectBrowserEffectForwardingCandidates(context.scopes).filter(
          ({ name }) => !HOOKS_REQUIRING_DEPS_MATCH.has(name),
        );
        const configuredCandidates = collectConfiguredHookForwardingCandidates(
          context.scopes,
          additionalHooksRegex,
        ).filter(({ name }) => !HOOKS_REQUIRING_DEPS_MATCH.has(name));
        for (const candidate of [...browserCandidates, ...configuredCandidates]) {
          const analysis: EffectForwardingAnalysis = {
            uncheckedCallers: new Set(candidate.callers),
            fallbackReports: [],
          };
          forwardingAnalyses.push(analysis);
          for (const caller of candidate.callers) forwardingByCaller.set(caller, analysis);
          for (const innerCall of candidate.innerCalls)
            forwardingByInnerCall.set(innerCall, analysis);
        }
      },
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        const diagnosticHookName = getHookName(node.callee, context.scopes);
        if (!diagnosticHookName) return;
        const forwarding = forwardingByCaller.get(node);
        const isOrdinaryHook = isHookOfInterest(diagnosticHookName, node.callee);
        if (!forwarding && !isOrdinaryHook) return;
        const hookName = forwarding && !isOrdinaryHook ? "useEffect" : diagnosticHookName;
        let callbackToAnalyze: EsTreeNode | null = null;
        const report = (descriptor: ReportDescriptor): void =>
          context.report({
            ...descriptor,
            contextNodes: callbackToAnalyze ? [node, callbackToAnalyze] : [node],
          });

        if (isOrdinaryHook) {
          for (const finding of findForwardedFreshHookDependencies(
            node,
            context,
            EFFECT_HOOK_NAMES,
          )) {
            report({
              node: finding.reportNode,
              message: buildForwardedUnstableDepMessage(finding.bindingName),
            });
          }
        }

        if (
          !forwarding &&
          HOOKS_REQUIRING_DEPS_MATCH.has(hookName) &&
          !isReactApiCall(node, HOOKS_REQUIRING_DEPS_MATCH, context.scopes, {
            allowGlobalReactNamespace: true,
            allowUnboundBareCalls: true,
            resolveNamedAliases: true,
          })
        ) {
          return;
        }

        const callbackArgumentIndex = getCallbackArgumentIndex(hookName);
        const depsArgumentIndex = getDepsArgumentIndex(hookName);
        const callbackArgument = node.arguments[callbackArgumentIndex];
        if (!callbackArgument) {
          report({ node, message: buildMissingCallbackMessage(diagnosticHookName) });
          return;
        }
        const depsArgumentRaw = node.arguments[depsArgumentIndex];
        const callbackExpression = unwrapExpression(callbackArgument as EsTreeNode);
        const forcedCaptureKeys = new Set<string>();
        const debouncedCallback =
          shouldUseCuratedBehavior && hookName === "useCallback"
            ? resolveDebouncedDependencyCallback(node, callbackExpression, context)
            : null;
        if (debouncedCallback) {
          callbackToAnalyze = debouncedCallback;
        } else if (
          isNodeOfType(callbackExpression, "ArrowFunctionExpression") ||
          isNodeOfType(callbackExpression, "FunctionExpression")
        ) {
          callbackToAnalyze = callbackExpression;
        } else if (isNodeOfType(callbackExpression, "Identifier")) {
          const callbackSymbol = context.scopes.symbolFor(callbackExpression);
          const functionValueNode = callbackSymbol ? getFunctionValueNode(callbackSymbol) : null;
          if (functionValueNode) {
            callbackToAnalyze = functionValueNode;
          } else if (callbackSymbol && isOutsideAllFunctions(callbackSymbol) && depsArgumentRaw) {
            // A module-scope callback (usually an import) cannot close
            // over render-scoped values, so nothing in it can be stale.
            return;
          } else if (
            callbackSymbol?.initializer &&
            isNodeOfType(unwrapExpression(callbackSymbol.initializer), "CallExpression")
          ) {
            forcedCaptureKeys.add(callbackExpression.name);
          } else if (depsArgumentRaw) {
            if (
              depsArrayContainsIdentifier(depsArgumentRaw as EsTreeNode, callbackExpression.name)
            ) {
              return;
            }
            const reportUnknownCallback = () =>
              report({
                node: callbackExpression,
                message: buildUnknownCallbackMessage(diagnosticHookName),
              });
            const innerForwarding = forwardingByInnerCall.get(node);
            if (innerForwarding) innerForwarding.fallbackReports.push(reportUnknownCallback);
            else reportUnknownCallback();
            return;
          }
        } else if (depsArgumentRaw) {
          report({
            node: callbackArgument as EsTreeNode,
            message: buildUnknownCallbackMessage(diagnosticHookName),
          });
          return;
        } else {
          // Callback that isn't a function literal (e.g. a passed
          // variable) — can't statically analyze its closure. We
          // still flag missing deps for hooks that require them.
          if (HOOKS_REQUIRING_DEPS_ARRAY.has(hookName) && !node.arguments[depsArgumentIndex]) {
            report({ node, message: buildMissingDepArrayMessage(diagnosticHookName) });
          }
          return;
        }
        if (
          callbackToAnalyze &&
          (isNodeOfType(callbackToAnalyze, "ArrowFunctionExpression") ||
            isNodeOfType(callbackToAnalyze, "FunctionExpression")) &&
          callbackToAnalyze.async &&
          (EFFECT_HOOKS_ALLOWING_EXTRA_REACTIVE_DEPS.has(hookName) || hookName === "useEffect")
        ) {
          report({ node: callbackArgument, message: buildAsyncEffectMessage(diagnosticHookName) });
        }
        if (callbackToAnalyze) {
          const outerAssignments = collectOuterAssignments(callbackToAnalyze, context.scopes);
          for (const assignment of outerAssignments) {
            report({
              node: assignment.node,
              message: buildAssignmentMessage(assignment.name),
            });
          }
          if (outerAssignments.length > 0) return;
          const refCurrentInCleanup = findRefCurrentInCleanup(callbackToAnalyze, context.scopes);
          const shouldCheckRefCleanup =
            EFFECT_HOOKS_ALLOWING_EXTRA_REACTIVE_DEPS.has(hookName) ||
            Boolean(additionalHooksRegex && additionalHooksRegex.test(hookName));
          if (
            refCurrentInCleanup &&
            shouldCheckRefCleanup &&
            !hasRefCurrentAssignment(callbackToAnalyze, refCurrentInCleanup.refCurrentName) &&
            !hasRefCurrentAssignmentInComponent(refCurrentInCleanup.refSymbol) &&
            !isSeededDataRefSymbol(refCurrentInCleanup.refSymbol, context.scopes)
          ) {
            report({
              node: callbackToAnalyze,
              message: buildRefCleanupMessage(refCurrentInCleanup.refCurrentName),
            });
          }
        }

        if (!depsArgumentRaw) {
          if (callbackToAnalyze && EFFECT_HOOKS_ALLOWING_EXTRA_REACTIVE_DEPS.has(hookName)) {
            const setterName = shouldUseCuratedBehavior
              ? findRenderChangingStateSetterName(
                  callbackToAnalyze,
                  context.scopes,
                  isReactApiCall(node, "useEffect", context.scopes) ? context.filename : undefined,
                )
              : findStateSetterReferenceName(callbackToAnalyze, context.scopes);
            if (setterName) {
              report({
                node: callbackToAnalyze,
                message: buildSetStateWithoutDepsMessage(diagnosticHookName, setterName),
              });
              return;
            }
          }
          if (
            HOOKS_REQUIRING_DEPS_ARRAY.has(hookName) ||
            (settings.requireExplicitEffectDeps && HOOKS_REQUIRING_DEPS_MATCH.has(hookName))
          ) {
            report({ node, message: buildMissingDepArrayMessage(diagnosticHookName) });
          }
          return;
        }

        // An explicit `undefined` deps argument is the same as omitting
        // it (run on every commit), so upstream treats it as "no deps"
        // for useEffect-style hooks and only flags it for hooks that
        // require deps. A `null` deps argument stays a non-array report
        // below, matching upstream.
        const depsArgument = unwrapExpression(depsArgumentRaw as EsTreeNode);
        if (isNodeOfType(depsArgument, "Identifier") && depsArgument.name === "undefined") {
          if (isAutoDependenciesHook(hookName)) return;
          if (HOOKS_REQUIRING_DEPS_ARRAY.has(hookName)) {
            report({
              node: depsArgument,
              message: buildMissingDepArrayMessage(diagnosticHookName),
            });
          }
          return;
        }
        if (isNodeOfType(depsArgument, "Literal") && depsArgument.value === null) {
          if (isAutoDependenciesHook(hookName)) return;
          if (HOOKS_REQUIRING_DEPS_ARRAY.has(hookName)) {
            report({
              node: depsArgument,
              message: buildMissingDepArrayMessage(diagnosticHookName),
            });
            return;
          }
        }

        if (!isNodeOfType(depsArgument, "ArrayExpression")) {
          // A deps list forwarded from a function parameter is the
          // documented API of reusable custom hooks (`useCustomEffect(cb,
          // deps)` mirrors useEffect's own contract) — the caller owns
          // the array, so there is nothing to verify here.
          const depsSymbol = isNodeOfType(depsArgument, "Identifier")
            ? context.scopes.symbolFor(depsArgument)
            : null;
          if (depsSymbol?.kind === "parameter") return;
          report({ node: depsArgument, message: buildNonArrayDepsMessage(diagnosticHookName) });
          const nonArrayCaptureKeys =
            callbackToAnalyze !== null
              ? new Set(
                  collectCaptureDepKeys(
                    callbackToAnalyze,
                    context.scopes,
                    undefined,
                    undefined,
                    false,
                    context.filename,
                    node,
                  ).keys,
                )
              : new Set<string>();
          for (const forcedCaptureKey of forcedCaptureKeys)
            nonArrayCaptureKeys.add(forcedCaptureKey);
          if (nonArrayCaptureKeys.size > 0) {
            report({
              node: depsArgument,
              message: buildMissingDepMessage(
                diagnosticHookName,
                [...nonArrayCaptureKeys].join(", "),
              ),
            });
          }
          return;
        }

        // Pre-scan: emit a single "literal deps" warning when the
        // deps array contains a non-string-literal value (numeric /
        // boolean / null / bigint). String-literal deps are usually
        // typos of an identifier ("foo" → foo) and upstream emits
        // those via the missing-dep message's hint instead of an
        // extra summary warning, so we suppress this summary when
        // every literal in the array is a string.
        const hasLiteralDepElement = depsArgument.elements.some((element) => {
          if (!element) return false;
          return isLiteralOrEmptyTemplate(unwrapExpression(element as EsTreeNode));
        });
        const hasNonStringLiteralDep = depsArgument.elements.some((element) => {
          if (!element) return false;
          return isNonStringLiteral(unwrapExpression(element as EsTreeNode));
        });
        if (hasNonStringLiteralDep) {
          report({ node: depsArgument, message: buildLiteralDepMessage(diagnosticHookName) });
        }

        const projectedMemoTest =
          hookName === "useMemo"
            ? findProjectedBooleanMemoTest(node, callbackExpression, depsArgument, context.scopes)
            : undefined;
        // Call dependencies have their own comparison policy. Preserve that
        // policy for arrays that mix calls with ordinary member entries.
        const allowStaticComputedMembers =
          shouldUseCuratedBehavior &&
          !depsArgument.elements.some(
            (element) =>
              element && isNodeOfType(unwrapExpression(element as EsTreeNode), "CallExpression"),
          );
        const declaredKeys = new Set<string>();
        const declaredExactBindingKeys = new Set<string>();
        const hasExactDependencyBindings =
          (hookName === "useMemo" || hookName === "useEffect") &&
          depsArgument.elements.every(
            (element) => element && !isNodeOfType(element, "SpreadElement"),
          ) &&
          isReactApiCall(node, hookName, context.scopes, { resolveNamedAliases: true });
        const declaredSymbols =
          hasExactDependencyBindings && hookName === "useMemo" ? new Set<SymbolDescriptor>() : null;
        const declaredAliasSymbols =
          hasExactDependencyBindings && hookName === "useEffect"
            ? new Set<SymbolDescriptor>()
            : null;
        const declaredKeyToReportNode = new Map<string, EsTreeNode>();
        const seenDeclaredKeys = new Set<string>();
        let didReportRefCurrentDep = false;
        let didReportDuplicateDep = false;
        let pendingComplexStringDependency: { node: EsTreeNode; key: string } | undefined;
        for (const element of depsArgument.elements) {
          if (!element || projectedMemoTest?.verifiedResult) continue;
          const elementNode = element as EsTreeNode;
          if (isNodeOfType(elementNode, "SpreadElement")) {
            // Spreading a caller-supplied deps parameter (`[...resetDeps]`,
            // `[...options.deps]`) is the deliberate forwarding API of a
            // reusable hook, not a hidden-deps mistake.
            const spreadRootSymbol = getRootSymbol(elementNode.argument, context.scopes);
            if (spreadRootSymbol?.kind !== "parameter") {
              report({ node: elementNode, message: buildSpreadDepMessage(diagnosticHookName) });
            }
            continue;
          }
          const stripped = unwrapExpression(elementNode);

          if (isLiteralOrEmptyTemplate(stripped)) continue;

          if (isNodeOfType(stripped, "Identifier")) {
            const depSymbol = context.scopes.symbolFor(stripped);
            if (depSymbol && symbolHasReactUseEffectEventOrigin(depSymbol, context.scopes)) {
              report({
                node: elementNode,
                message: buildEffectEventDepMessage(),
              });
              continue;
            }
          }

          // Detect `<ref>.current` in deps where `<ref>` is a useRef
          // binding — upstream's "depend on the ref itself, not its
          // mutable .current" warning.
          const hasComputedMember = hasComputedMemberExpression(stripped);
          const staticMemberKey =
            allowStaticComputedMembers && hasComputedMember
              ? stringifyStaticMemberChain(stripped)
              : null;
          const fullChain = staticMemberKey ?? stringifyMemberChain(stripped);
          if (
            fullChain &&
            fullChain.endsWith(".current") &&
            isNodeOfType(stripped, "MemberExpression") &&
            isNodeOfType(stripped.object, "Identifier")
          ) {
            const refSymbol = context.scopes.symbolFor(stripped.object);
            if (refSymbol && symbolHasStableHookOrigin(refSymbol, context.scopes)) {
              if (!didReportRefCurrentDep) {
                report({
                  node: elementNode,
                  message: buildRefCurrentDepMessage(diagnosticHookName, fullChain),
                });
                didReportRefCurrentDep = true;
              }
              continue;
            }
          }

          const key = staticMemberKey ?? computeDeclaredDepKey(elementNode);
          if (key === null || (hasComputedMember && staticMemberKey === null)) {
            const formattingKey =
              shouldUseCuratedBehavior &&
              hookName === "useMemo" &&
              depsArgument.elements.length === 1 &&
              callbackToAnalyze === callbackExpression &&
              isDirectNamedReactHookCall(node, "useMemo", context.scopes)
                ? getStringFormattingDependencyKey(callbackExpression, stripped, context.scopes)
                : undefined;
            if (formattingKey !== undefined) {
              pendingComplexStringDependency = { node: elementNode, key: formattingKey };
              continue;
            }
            report({ node: elementNode, message: buildComplexDepMessage(diagnosticHookName) });
            continue;
          }
          if (seenDeclaredKeys.has(key)) {
            report({
              node: elementNode,
              message: buildDuplicateDepMessage(diagnosticHookName, key),
            });
            didReportDuplicateDep = true;
            continue;
          }
          seenDeclaredKeys.add(key);
          declaredKeys.add(key);
          if (isNodeOfType(stripped, "Identifier")) {
            declaredExactBindingKeys.add(key);
            const symbolsForProjection = declaredSymbols ?? declaredAliasSymbols;
            if (symbolsForProjection) {
              const declaredSymbol = context.scopes.symbolFor(stripped);
              if (declaredSymbol) symbolsForProjection.add(declaredSymbol);
            }
          }
          declaredKeyToReportNode.set(key, elementNode);
        }
        const memoShape =
          shouldUseCuratedBehavior && hookName === "useMemo"
            ? readDeferredMemoCaptureShape(node, callbackArgument, depsArgument, context.scopes)
            : null;
        const omittedMemoGuard =
          memoShape && hasVerifiedStockTsupMemoFactory(memoShape.factory, hostContext)
            ? memoShape.guard
            : undefined;
        const collectCurrentCaptureKeys = (
          ignoreCaptureReference?: (identifier: EsTreeNode) => boolean,
        ) =>
          collectCaptureDepKeys(
            callbackToAnalyze ?? callbackArgument,
            context.scopes,
            declaredExactBindingKeys,
            declaredKeys,
            SOLE_WRITER_GUARD_HOOKS.has(hookName),
            context.filename,
            node,
            shouldUseCuratedBehavior && hookName === "useCallback" ? node : undefined,
            projectedMemoTest?.guard,
            shouldUseCuratedBehavior &&
              hookName === "useEffect" &&
              callbackToAnalyze === callbackExpression &&
              isReactApiCall(node, "useEffect", context.scopes, { resolveNamedAliases: true })
              ? getCoveredWindowListenerCaptures(callbackExpression, depsArgument, context.scopes)
              : undefined,
            shouldUseCuratedBehavior && hookName === "useEffect"
              ? getCoveredLookupEffect(
                  node,
                  callbackToAnalyze ?? callbackArgument,
                  depsArgument,
                  context.scopes,
                )
              : undefined,
            declaredSymbols ? { hookCall: node, declaredSymbols } : undefined,
            hookName === "useMemo"
              ? findDeferredBooleanMemoGuard(node, context.filename, context.scopes)
              : undefined,
            declaredAliasSymbols ?? undefined,
            shouldUseCuratedBehavior &&
              isDirectNamedReactHookCall(node, "useEffect", context.scopes)
              ? declaredKeyToReportNode
              : undefined,
            omittedMemoGuard,
            shouldUseCuratedBehavior && isReactApiCall(node, "useEffect", context.scopes),
            allowStaticComputedMembers,
            shouldUseCuratedBehavior &&
              callbackArgument === callbackToAnalyze &&
              (isReactApiCall(node, "useEffect", context.scopes) ||
                isReactApiCall(node, "useCallback", context.scopes)),
            ignoreCaptureReference,
            shouldUseCuratedBehavior && hookName === "useCallback"
              ? {
                  hook: node,
                  allowsSource: allowsMemoRefGetterSource,
                  hasStockProvider: hasStockMemoRefGetterProvider,
                }
              : undefined,
            shouldUseCuratedBehavior ? depsArgument : undefined,
          );
        const {
          keys: captureKeys,
          stableCapturedNames,
          moduleScopeCapturedNames,
          outerFunctionCapturedNames,
        } = collectCurrentCaptureKeys();
        for (const forcedCaptureKey of forcedCaptureKeys) captureKeys.add(forcedCaptureKey);
        addAggregatePropsDependency(
          captureKeys,
          declaredKeys,
          callbackToAnalyze ?? callbackArgument,
          context.scopes,
          shouldUseCuratedBehavior,
        );

        const freshCallbackCoverage = shouldUseCuratedBehavior
          ? getFreshCallbackCoveredBindings(
              node,
              context.scopes,
              () => getViteSourceProject() !== null,
            )
          : new Set<string>();
        // Use the unfiltered captures for unused and unstable dependency checks.
        // Only the missing-dependency pass can ignore an unreachable read.
        let reachableCaptureKeys: Set<string> | null = null;
        if (shouldUseCuratedBehavior && callbackToAnalyze === callbackArgument) {
          const falseProps = new Set<SymbolDescriptor>();
          for (const [binding, target] of getEffectBooleanShortCircuitTargets(
            node,
            context.scopes,
          )) {
            const project = getViteSourceProject();
            if (!project) break;
            if (qualifyNamedViteRegisteredBoolean(project, target)?.value === false) {
              falseProps.add(binding);
            }
          }
          if (falseProps.size > 0) {
            reachableCaptureKeys = collectCurrentCaptureKeys((identifier) =>
              isCaptureSkippedByVerifiedFalseProp(
                identifier,
                callbackArgument,
                context.scopes,
                falseProps,
              ),
            ).keys;
            for (const key of forcedCaptureKeys) reachableCaptureKeys.add(key);
            addAggregatePropsDependency(
              reachableCaptureKeys,
              declaredKeys,
              callbackArgument,
              context.scopes,
              shouldUseCuratedBehavior,
            );
          }
        }
        const missingCaptureKeys: string[] = [];
        for (const captureKey of captureKeys) {
          let isCoveredByDeclared = false;
          for (const declaredKey of declaredKeys) {
            if (isMatchingDepOrPrefix(declaredKey, captureKey)) {
              isCoveredByDeclared = true;
              break;
            }
          }
          if (isCoveredByDeclared || freshCallbackCoverage.has(captureKey)) continue;
          if (reachableCaptureKeys && !reachableCaptureKeys.has(captureKey)) continue;
          missingCaptureKeys.push(captureKey);
        }
        const callbackCoveredKeys =
          shouldUseCuratedBehavior && hookName === "useEffect" && missingCaptureKeys.length > 0
            ? collectMemoizedCallbackCoveredDependencies(node, depsArgument, context.scopes)
            : null;
        const literalIndexCoverage = findLiteralIndexDependencyCoverage({
          callback: callbackToAnalyze ?? callbackArgument,
          dependencies: depsArgument,
          missingCaptureKeys,
          scopes: context.scopes,
        });
        const nativeQueryCoverage =
          hookName === "useMemo"
            ? findNativeSearchParamsMemoReadCoverage(node, missingCaptureKeys, context)
            : null;
        let coveredReadonlyMemberKey: string | undefined;
        const [missingCaptureKey] = missingCaptureKeys;
        if (
          shouldUseCuratedBehavior &&
          hookName === "useMemo" &&
          missingCaptureKeys.length === 1 &&
          missingCaptureKey !== undefined &&
          depsArgument.elements.length === 1 &&
          callbackArgument === callbackToAnalyze &&
          isFunctionLike(callbackToAnalyze) &&
          !callbackToAnalyze.async &&
          !callbackToAnalyze.generator &&
          callbackToAnalyze.params.length === 0
        ) {
          const helperCall = getSingleReturnExpression(callbackToAnalyze);
          const argument =
            isNodeOfType(helperCall, "CallExpression") &&
            !helperCall.optional &&
            helperCall.arguments.length === 1
              ? helperCall.arguments[0]
              : null;
          const rootReference = isNodeOfType(argument, "Identifier")
            ? context.scopes.referenceFor(argument)
            : null;
          if (
            rootReference &&
            isCoveredByReadonlyMemberAlias({
              hookCall: node,
              callback: callbackToAnalyze,
              dependencies: depsArgument,
              missingKey: missingCaptureKey,
              rootReference,
              admittedKeys: resolveCalledArgumentPropertyKeys(rootReference, context.scopes),
              context,
            })
          ) {
            coveredReadonlyMemberKey = missingCaptureKey;
          }
        }
        const reportableMissingCaptureKeys = missingCaptureKeys.filter(
          (captureKey) =>
            captureKey !== coveredReadonlyMemberKey &&
            captureKey !== nativeQueryCoverage &&
            !literalIndexCoverage.has(captureKey) &&
            !callbackCoveredKeys?.has(captureKey),
        );
        const shouldGroupMissingDeps = !hasLiteralDepElement;
        const [soleMissingCapture] = missingCaptureKeys;
        const hasCoveredMemoCall =
          shouldUseCuratedBehavior &&
          hookName === "useEffect" &&
          missingCaptureKeys.length === 1 &&
          soleMissingCapture !== undefined &&
          isCoveredDirectMemoCall(node, depsArgument, soleMissingCapture, context.scopes);
        if (
          pendingComplexStringDependency &&
          (hasCoveredMemoCall ||
            reportableMissingCaptureKeys.length !== 1 ||
            reportableMissingCaptureKeys[0] !== pendingComplexStringDependency.key)
        ) {
          report({
            node: pendingComplexStringDependency.node,
            message: buildComplexDepMessage(diagnosticHookName),
          });
        }
        // Keep the existing missing-dependency gates for secondary reports.
        if (
          !hasCoveredMemoCall &&
          reportableMissingCaptureKeys.length > 0 &&
          shouldGroupMissingDeps
        ) {
          report({
            node: depsArgument,
            message: buildMissingDepMessage(
              diagnosticHookName,
              reportableMissingCaptureKeys.join(", "),
            ),
          });
        } else if (!hasCoveredMemoCall) {
          for (const missingCaptureKey of reportableMissingCaptureKeys) {
            report({
              node: depsArgument,
              message: buildMissingDepMessage(diagnosticHookName, missingCaptureKey),
            });
          }
        }
        if (missingCaptureKeys.length === 0 && hasLiteralDepElement && !hasNonStringLiteralDep) {
          report({ node: depsArgument, message: buildLiteralDepMessage(diagnosticHookName) });
        }

        for (const declaredKey of declaredKeys) {
          if (declaredKey.includes(".")) continue;
          const reportNode = declaredKeyToReportNode.get(declaredKey) ?? depsArgument;
          const rootSymbol = getRootSymbol(getDeclaredDepSymbolSource(reportNode), context.scopes);
          if (
            !rootSymbol ||
            !isFunctionValueSymbol(rootSymbol) ||
            (isNodeOfType(unwrapExpression(reportNode), "Identifier") &&
              rootSymbol.kind === "const" &&
              rootSymbol.scope.kind === "module") ||
            isRecursiveInitializerCapture(rootSymbol, callbackToAnalyze ?? callbackArgument)
          ) {
            continue;
          }
          report({
            node: reportNode,
            message: buildUnstableDepMessage(diagnosticHookName, declaredKey),
          });
        }

        let hasUnusedDeclaredDep = false;
        const unnecessaryDeclaredKeys: string[] = [];
        let unnecessaryReportNode: EsTreeNode = depsArgument;
        for (const declaredKey of declaredKeys) {
          let isUsed = false;
          for (const captureKey of captureKeys) {
            if (isMatchingDepOrPrefix(declaredKey, captureKey)) {
              isUsed = true;
              break;
            }
          }
          if (!isUsed && !stableCapturedNames.has(declaredKey)) {
            hasUnusedDeclaredDep = true;
            break;
          }
        }

        let didReportUnstableDep = false;
        for (const declaredKey of declaredKeys) {
          if (
            missingCaptureKeys.length > 0 ||
            hasUnusedDeclaredDep ||
            didReportDuplicateDep ||
            didReportUnstableDep ||
            declaredKey.includes(".")
          ) {
            continue;
          }
          let isUsed = false;
          for (const captureKey of captureKeys) {
            if (isMatchingDepOrPrefix(declaredKey, captureKey)) {
              isUsed = true;
              break;
            }
          }
          if (!isUsed && stableCapturedNames.has(declaredKey)) isUsed = true;
          if (!isUsed) continue;
          const reportNode = declaredKeyToReportNode.get(declaredKey) ?? depsArgument;
          const rootSymbol = getRootSymbol(reportNode, context.scopes);
          if (
            !rootSymbol ||
            !hasDirectIdentifierDeclarator(rootSymbol) ||
            symbolHasStableValue(rootSymbol, context.scopes) ||
            !isUnstableInitializer(rootSymbol.initializer, context.scopes) ||
            ((hookName === "useEffect" || (shouldUseCuratedBehavior && hookName === "useMemo")) &&
              isDiscardedRenderArrayDependency(node, rootSymbol, context.scopes, hookName))
          ) {
            continue;
          }
          report({
            node: reportNode,
            message: buildUnstableDepMessage(diagnosticHookName, declaredKey),
          });
          didReportUnstableDep = true;
        }

        // Unnecessary: declared but not captured. We suppress the
        // report ONLY when the binding was filtered out of captureKeys
        // for being structurally stable (literal-typed local const,
        // useState setter, useRef, useEffectEvent). Other "captured by
        // name but at a different chain depth" mismatches (e.g. declared
        // `local.id` while the callback captures `local`) are real
        // redundancies and we flag them.
        for (const declaredKey of declaredKeys) {
          let isUsed = false;
          for (const captureKey of captureKeys) {
            if (isMatchingDepOrPrefix(declaredKey, captureKey)) {
              isUsed = true;
              break;
            }
          }
          if (missingCaptureKeys.length > 0) continue;
          if (
            isUsed &&
            !EFFECT_HOOKS_ALLOWING_EXTRA_REACTIVE_DEPS.has(hookName) &&
            hasBroaderDeclaredDependency(declaredKey, declaredKeys)
          ) {
            const reportNode = declaredKeyToReportNode.get(declaredKey) ?? depsArgument;
            unnecessaryDeclaredKeys.push(declaredKey);
            unnecessaryReportNode = reportNode;
            continue;
          }
          if (isUsed) continue;
          if (didReportRefCurrentDep) continue;
          const rootName = declaredKey.split(".")[0]!;
          if (stableCapturedNames.has(rootName) || stableCapturedNames.has(declaredKey)) continue;
          if (outerFunctionCapturedNames.has(rootName)) continue;
          const reportNode = declaredKeyToReportNode.get(declaredKey) ?? depsArgument;
          if (isExtraDepAllowedForHook(hookName, reportNode, context.scopes)) {
            continue;
          }
          if (
            missingCaptureKeys.length > 0 &&
            isOuterFunctionScopeDep(
              reportNode,
              callbackToAnalyze ?? callbackArgument,
              context.scopes,
            )
          ) {
            continue;
          }
          const rootSymbol = getRootSymbol(reportNode, context.scopes);
          if (
            rootSymbol &&
            missingCaptureKeys.length > 0 &&
            isRecursiveInitializerCapture(rootSymbol, callbackToAnalyze ?? callbackArgument)
          ) {
            continue;
          }
          // An UNUSED zero-arg call dep (`Date.now()`) re-runs the hook
          // because the call RESULT changes, not the callee binding —
          // the callee-keyed unnecessary-dep message would be factually
          // wrong, so report it as a complex expression instead.
          if (isNodeOfType(unwrapExpression(reportNode), "CallExpression")) {
            report({ node: reportNode, message: buildComplexDepMessage(diagnosticHookName) });
            continue;
          }
          unnecessaryDeclaredKeys.push(declaredKey);
          unnecessaryReportNode = reportNode;
        }
        if (unnecessaryDeclaredKeys.length > 0) {
          // When every redundant dep IS read by the callback but lives at
          // module scope, the "never uses it" wording would be factually
          // wrong — say why the dep is redundant instead.
          const areAllModuleScopeCaptured = unnecessaryDeclaredKeys.every((declaredKey) =>
            moduleScopeCapturedNames.has(declaredKey.split(".")[0]!),
          );
          report({
            node: unnecessaryReportNode,
            message: areAllModuleScopeCaptured
              ? buildModuleScopeDepMessage(diagnosticHookName, unnecessaryDeclaredKeys.join(", "))
              : buildUnnecessaryDepMessage(diagnosticHookName, unnecessaryDeclaredKeys.join(", ")),
          });
        }
        forwarding?.uncheckedCallers.delete(node);
      },
      "Program:exit"() {
        // Only replace the opaque-call diagnostics after every local caller
        // has completed the ordinary dependency analysis.
        for (const analysis of forwardingAnalyses) {
          if (analysis.uncheckedCallers.size > 0) {
            for (const report of analysis.fallbackReports) report();
          }
        }
      },
    };
  },
});
