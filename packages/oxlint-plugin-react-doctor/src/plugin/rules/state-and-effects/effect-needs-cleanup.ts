import { isAbsolute } from "node:path";
import { readClosedFluentClassRegistrations } from "../../utils/read-closed-fluent-class-registrations.js";
import { collectPrivateFluentEventRegistrations } from "../../utils/collect-private-fluent-event-registrations.js";
import { isPrivateImportedPrimitiveIterable } from "../../utils/is-private-imported-primitive-iterable.js";
import { getSingleInlineArrowExpression } from "../../utils/get-single-inline-arrow-expression.js";
import { getFunctionExportNames } from "../../utils/get-function-export-names.js";
import { getDirectFunctionBindingIdentifier } from "../../utils/get-direct-function-binding-identifier.js";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { hasStockDotLottiePeerProvider } from "../../utils/has-stock-dotlottie-peer-provider.js";
import { isDotLottieRefCallbackReceiver } from "../../utils/is-dotlottie-ref-callback-receiver.js";
import { hasMatchingCachedBroadcastChannelReceivers } from "./utils/has-matching-cached-broadcast-channel-receivers.js";
import { isEffectOwnedInlineTimerArrayCovered } from "./utils/is-effect-owned-inline-timer-array-covered.js";
import { hasConfiguredReactHookOverride } from "../../utils/has-configured-react-import-override.js";
import {
  isClosedReactMediaEffect,
  isPlainMediaListenerCall,
} from "./utils/is-closed-branch-media-effect.js";
import { hasViteDefaultCallSourceProof } from "../../utils/read-vite-default-call-source-proof.js";
import { hasUnsafeArrayIterationIntrinsics } from "../../utils/has-unsafe-array-iteration-intrinsics.js";
import { flattenLogicalAndChain } from "../../utils/flatten-logical-and-chain.js";
import { areNodesInMutuallyExclusiveBranches } from "../../utils/are-nodes-in-mutually-exclusive-branches.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isProvenGlobalObjectReference } from "../../utils/is-proven-global-namespace-reference.js";
import {
  hasClosedLocalCallableListenerRegistration,
  hasClosedPairOfSetListenerMethods,
} from "../../utils/has-closed-local-callable-listener-registration.js";
import { hasClosedReactSetRuntime } from "../../utils/has-closed-react-set-runtime.js";
import { isInsideTryStatement } from "../../utils/is-inside-try-statement.js";
import { isLiteralVoidExpression } from "../../utils/is-literal-void-expression.js";
import { hasAlternateReactHookProvider } from "../../utils/has-alternate-installed-react-provider.js";
import { hasDeclaredCallableListenerRegistration } from "../../utils/has-declared-callable-listener-registration.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import {
  hasOwnedDocumentListenerPair,
  hasUnmodifiedGlobalDomListeners,
} from "../../utils/has-owned-document-listener-pair.js";
import { hasConfiguredReactJsxOverride } from "../../utils/has-configured-react-import-override.js";
import { getClosedClassicReactJsxReceiver } from "../../utils/get-closed-classic-react-jsx-receiver.js";
import { hasOpenJsxRefEventReceiver } from "../../utils/has-open-jsx-ref-event-receiver.js";
import {
  getStockReactStateJsxDialect,
  hasStockReactStateProvider,
} from "../../utils/react-state-provider-snapshot.js";
import { resolveJsxElementType } from "../../utils/resolve-jsx-element-type.js";
import { isSymbolReadOnly } from "../../utils/is-symbol-read-only.js";
import { isKeyedDraftTypeReference } from "../../utils/is-keyed-draft-type-reference.js";
import { hasPossibleStaticPropertyMutationOrEscape } from "../../utils/has-static-property-write-before.js";
import { isStableLogicalReceiver } from "../../utils/is-stable-logical-receiver.js";
import { hasStableLogicalDataProperty } from "../../utils/has-stable-logical-data-property.js";
import { hasLogicalReceiverOrigin } from "../../utils/has-logical-receiver-origin.js";
import { hasDeclaredCallableListenerResult } from "../../utils/has-declared-callable-listener-result.js";
import { hasGlobalIdentifierWriteBefore } from "../../utils/has-global-identifier-write-before.js";
import { hasRuntimeValueBinding } from "../../utils/has-runtime-value-binding.js";
import { NATIVE_INTERVAL_OBSERVER_CONSTRUCTION_COUNT } from "./utils/native-interval-observer/constants.js";
import { hasClosedExternalStoreDisposer } from "./utils/has-closed-external-store-disposer.js";
import { resolveClosedLocalWatchMethod } from "./utils/resolve-closed-local-watch-method.js";
import { hasReturnedMotionScrollDisposer } from "./utils/has-returned-motion-scroll-disposer.js";
import {
  isClosedDirectMatchMediaCall,
  isClosedLocalMatchMediaCall,
} from "./utils/is-closed-local-match-media-call.js";
import { isLayerLifecycleCallback } from "../../utils/is-layer-lifecycle-callback.js";
import { nodeDominatesNode } from "../../utils/node-dominates-node.js";

import { isApiPlatformDataProvider } from "../../utils/is-api-platform-data-provider.js";
import { getClosedGlobalTimerCall } from "../../utils/get-closed-global-timer-call.js";
import { getNativeTimerCallee } from "../../utils/get-native-timer-callee.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { isTypeScriptTypePosition } from "../../utils/is-typescript-type-position.js";
import {
  EXTERNAL_SYNC_OBSERVER_CONSTRUCTORS,
  SOCKET_CONSTRUCTOR_NAMES_REQUIRING_CLEANUP,
  TIMER_CLEANUP_CALLEE_NAMES,
} from "../../constants/dom.js";
import {
  BOUND_RESOURCE_RELEASE_METHOD_NAMES,
  EVENT_LISTENER_HANDLER_ARGUMENT_INDEX,
  EFFECT_HOOK_NAMES,
  GLOBAL_RELEASE_METHOD_NAMES,
  UNARY_LISTENER_ARGUMENT_COUNT,
  UNARY_LISTENER_HANDLER_ARGUMENT_INDEX,
  WHOLE_RECEIVER_RELEASE_ARGUMENT_COUNT,
} from "../../constants/react.js";
import { INERT_REF_ONE_SHOT_TIMER_MAX_DELAY_MS } from "../../constants/thresholds.js";
import { classifyReactNativeFileTarget } from "../../utils/is-react-native-file.js";
import { declaresDependency } from "../../utils/classify-package-platform.js";
import { defineRule } from "../../utils/define-rule.js";
import { doesEffectInvokeStoredDisposer } from "../../utils/does-effect-invoke-stored-disposer.js";
import { canExecuteBeforeAsyncSuspension } from "../../utils/can-execute-before-async-suspension.js";
import { doesEffectDisposeNativeNodeTimer } from "../../utils/does-effect-dispose-native-node-timer.js";
import { canNodeReachLaterNodeWithinFunction } from "../../utils/can-node-reach-later-node-within-function.js";
import { componentOrHookDisplayNameForFunction } from "../../utils/component-or-hook-display-name.js";
import { resolveImportedExportName } from "../../utils/find-exported-function-body.js";
import {
  collectEffectInvokedFunctions,
  collectSynchronouslyEffectInvokedFunctions,
  collectSynchronouslyInvokedLocalFunctions,
  getPromiseChainCallForCallback,
} from "../../utils/collect-effect-invoked-functions.js";
import { enclosingComponentOrHookName } from "../../utils/enclosing-component-or-hook-name.js";
import { findRenderPhaseComponentOrHook } from "../../utils/find-render-phase-component-or-hook.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import {
  functionReturnsMatchingExpression,
  functionReturnsMatchingExpressionOnEveryPathAfterNode,
} from "../../utils/function-returns-matching-expression.js";

import { isPresenceProvenBeforeNode } from "../../utils/is-presence-proven-before-node.js";

import { getCalleeName } from "../../utils/get-callee-name.js";
import { getDirectUnreassignedInitializer } from "../../utils/get-direct-unreassigned-initializer.js";
import { getDestructuredBindingPropertyName } from "../../utils/get-destructured-binding-property-name.js";
import { getEffectCallback } from "../../utils/get-effect-callback.js";
import { getFinalSequenceExpressionValue } from "../../utils/get-final-sequence-expression-value.js";
import { doNodesCoverEveryPathAfterNode } from "../../utils/do-nodes-cover-every-path-after-node.js";
import { doNodesCoverEveryPathFromFunctionEntry } from "../../utils/do-nodes-cover-every-path-from-function-entry.js";
import { getFunctionBindingSymbols } from "../../utils/get-function-binding-symbols.js";
import { getFunctionBindingIdentifier } from "../../utils/get-function-binding-name.js";
import { getImportDeclarationForSymbol } from "../../utils/get-import-declaration-for-symbol.js";
import { getValueImportSource } from "../../utils/get-value-import-declaration.js";
import { hasClosedReactValueImports } from "../../utils/has-closed-react-value-imports.js";
import { hasPrivateReactDomRenderProps } from "../../utils/has-private-react-dom-render-props.js";
import { hasQualifiedSharedWindowTimeoutReactHost } from "../../utils/has-qualified-shared-window-timeout-react-host.js";
import { isDirectNamedReactApiCall } from "../../utils/is-direct-named-react-api-call.js";
import { getRangeStart } from "../../utils/get-range-start.js";
import { getNodeStartIndex } from "../../utils/get-node-start-index.js";
import { getNodeEndIndex } from "../../utils/get-node-end-index.js";
import { getResolvedStaticPropertyName } from "../../utils/get-resolved-static-property-name.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getSymbolTypeAnnotation } from "../../utils/get-symbol-type-annotation.js";
import { isEventHandlerAttribute } from "../../utils/is-event-handler-attribute.js";
import { isEarlyExitStatement } from "../../utils/is-early-exit-statement.js";
import { isAstNode } from "../../utils/is-ast-node.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { getProvenDomEventTargetPrototypeOwnerNames } from "../../utils/is-proven-browser-api-receiver.js";
import { isPrimitiveLiteral } from "../../utils/is-primitive-literal.js";
import { isReactComponentName } from "../../utils/is-react-component-name.js";
import { isProvenGlobalNamespaceReference } from "../../utils/is-proven-global-namespace-reference.js";
import { isReactHookName } from "../../utils/is-react-hook-name.js";
import { isFocusEffectHookCall } from "./utils/is-focus-effect-hook-call.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { parsePackageVersion } from "../../utils/parse-package-version.js";
import { readNearestPackageManifest } from "../../utils/read-nearest-package-manifest.js";
import { readStaticBoolean } from "../../utils/read-static-boolean.js";
import { resolveExactLocalFunction } from "../../utils/resolve-exact-local-function.js";
import { resolveCrossFileFunctionExportWithFilePath } from "../../utils/resolve-cross-file-function-export.js";
import {
  resolveReactRefCurrentOriginSymbol,
  resolveReactRefSymbol,
} from "../../utils/react-ref-origin.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";
import { walkInsideStatementBlocks } from "../../utils/walk-inside-statement-blocks.js";
import { hasConfiguredReactImportOverride } from "../../utils/has-configured-react-import-override.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { hasReturnedNativeDomListenerCleanup } from "./utils/has-returned-native-dom-listener-cleanup.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { RuleContext } from "../../utils/rule-context.js";
import {
  getSubscribeOrObserveMethodName,
  isCleanupReturningSubscribeLikeCallExpression,
  OBSERVER_REGISTRATION_METHOD_NAME,
} from "./utils/is-subscribe-like-call-expression.js";
import { isOwnedCesiumEventListenerPair } from "./utils/is-owned-cesium-event-listener-pair.js";
import { doesPrivateEntriesSnapshotReleaseListener } from "./utils/does-private-entries-snapshot-release-listener.js";
import { hasCleanedUpTimeoutListener } from "./utils/has-cleaned-up-timeout-listener.js";
import { hasSingleLayoutOwnedMutationObserver } from "./utils/has-single-layout-owned-mutation-observer.js";
import { resolveEventListenerCapture } from "./utils/resolve-event-listener-capture.js";
import { hasDisposedMapboxLoadListener } from "./utils/has-disposed-mapbox-load-listener.js";
import { hasReturnedOwnedHistoryListener } from "./utils/has-returned-owned-history-listener.js";
import { isEventOwnedFileReaderListener } from "./utils/is-event-owned-file-reader-listener.js";
import { isStockFormWatchSelector } from "./utils/is-stock-form-watch-selector.js";
import { isClosedPrimitiveSubscriptionCall } from "./utils/is-closed-primitive-subscription-call.js";
import { isSubscriptionPromise } from "./utils/is-subscription-promise.js";
import { resolveRenderWrittenTimerCleanupCallback } from "./utils/resolve-render-written-timer-cleanup-callback.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { HTML_TAGS } from "../../constants/html-tags.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isPrivateCoordinateSubtractionCall } from "./utils/is-private-coordinate-subtraction-call.js";
import { isNodeReachableWithinFunction } from "../../utils/is-node-reachable-within-function.js";
import { isNodeFollowedBySynchronousRelease } from "../../utils/is-node-followed-by-synchronous-release.js";
import { isNativeTimerCleanupUnmodified } from "../../utils/is-native-timer-cleanup-unmodified.js";
import { isProvenNonThrowingBuiltInCall } from "../../utils/is-proven-non-throwing-built-in-call.js";
import { resolveImportedApiReference } from "../../utils/resolve-imported-api-reference.js";
import { resolveModulePath } from "../../utils/resolve-module-path.js";
import { resolveReactUseStatePair } from "../../utils/resolve-react-use-state-pair.js";
import {
  isSynchronousIteratorCallback,
  isSynchronousIteratorCallbackCall,
} from "../../utils/is-synchronous-iterator-callback.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import type { SymbolDescriptor } from "../../semantic/scope-analysis.js";

const CLEANUP_EFFECT_HOOK_NAMES = new Set([...EFFECT_HOOK_NAMES, "useInsertionEffect"]);
const DOM_LISTENER_RUNTIME_GLOBALS = new Set([
  "document",
  "window",
  "globalThis",
  "self",
  "global",
  "parent",
  "top",
  "frames",
  "EventTarget",
  "Window",
  "Document",
  "HTMLDocument",
  "Node",
  "Function",
  "eval",
  "require",
  "module",
  "exports",
]);
const IMPORTED_CLEANUP_EFFECT_WRAPPER_NAMES = new Set([
  "useIsomorphicEffect",
  "useIsomorphicLayoutEffect",
  "useModernLayoutEffect",
]);
const CALLABLE_ADD_EVENT_LISTENER_MODULE_NAMES: ReadonlySet<string> = new Set([
  "@react-native-community/netinfo",
]);
const NON_CALLABLE_ADD_LISTENER_CONSTRUCTOR_MODULE_NAMES: ReadonlySet<string> = new Set([
  "events",
  "node:events",
  "react-native",
]);
const REPLAYABLE_ITERATOR_COLLECTION_CACHE = new WeakMap<RuleContext, Map<number, string | null>>();
const CLEANUP_REGISTRY_PROTOTYPE_ACCESS_BY_PROGRAM = new WeakMap<EsTreeNode, boolean>();
const PROTOTYPE_ACCESS_NAMES = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "getPrototypeOf",
  "setPrototypeOf",
  "getOwnPropertyDescriptor",
  "getOwnPropertyDescriptors",
  "__lookupGetter__",
  "__lookupSetter__",
  "__defineGetter__",
  "__defineSetter__",
]);
const REPLAY_ENTRY_DROPPING_ARRAY_METHOD_NAMES: ReadonlySet<string> = new Set([
  "pop",
  "shift",
  "splice",
  "fill",
  "copyWithin",
]);
const REPLAY_ENTRY_DROPPING_COLLECTION_METHOD_NAMES: ReadonlySet<string> = new Set([
  "clear",
  "delete",
  "set",
]);

interface SubscribeLikeUsage {
  kind: "subscribe" | "timer" | "socket";
  node: EsTreeNode;
  resourceName: string;
  handleKey: string | null;
  receiverKey: string | null;
  registrationVerbName: string | null;
  eventKey: string | null;
  handlerKey: string | null;
}

interface LocalCleanupCompletion {
  normal: boolean;
  cleanup: boolean;
  other: boolean;
  throwing: boolean;
}

interface ForEachProjection {
  collectionKey: string;
  projectedValues?: ReadonlyArray<EsTreeNode | null>;
  projectionKey: string;
}

interface RefOwnedHandlerStorage {
  handlerKey: string;
  refCurrentKey: string;
  refKey: string;
  assignmentNode: EsTreeNode;
}

interface RetainedDisposerStorage {
  assignmentNode: EsTreeNodeOfType<"AssignmentExpression">;
  refCurrentKey: string;
  retainedFunction:
    | EsTreeNodeOfType<"ArrowFunctionExpression">
    | EsTreeNodeOfType<"FunctionExpression">
    | EsTreeNodeOfType<"FunctionDeclaration">;
}

interface BooleanGuardState {
  bindingIdentifier: EsTreeNode | null;
  guardNode: EsTreeNode;
  key: string;
  value: boolean;
}

interface OwnedFunctionReference {
  generationKey: string | null;
}

interface ProjectionArgumentIdentity {
  collectionKey: string | null;
  identityKey: string;
}

interface GlobalReleaseProof {
  anchor: EsTreeNode;
  call: EsTreeNode;
  handleGuard: EsTreeNodeOfType<"IfStatement"> | null;
}

interface RetainedFunctionLeakOptions {
  allowReturnedResourceEscape?: boolean;
  allowReturnedTimerEscape?: boolean;
  includeOneShotTimers?: boolean;
  isEffectInvoked?: boolean;
  ownsReturnedPairedListenerCleanup?: () => boolean;
  requireCallableReturnedResource?: boolean;
  listenerInvocations?: ReadonlyArray<EffectRetainedInvocation>;
}

interface ReactRefEffectUsage {
  doesEffectOwnEveryResult: boolean;
}

interface ReactRefCallbackDefinition {
  assignmentNode: EsTreeNodeOfType<"AssignmentExpression">;
  functionNode:
    | EsTreeNodeOfType<"ArrowFunctionExpression">
    | EsTreeNodeOfType<"FunctionExpression">
    | EsTreeNodeOfType<"FunctionDeclaration">;
  refSymbol: SymbolDescriptor;
}

interface ReactRefEffectAnalysis {
  callbackDefinitionsByRefSymbolId: Map<number, ReactRefCallbackDefinition[]>;
  usageByRefSymbolId: Map<number, ReactRefEffectUsage>;
}

interface EffectRetainedInvocation {
  call: EsTreeNodeOfType<"CallExpression">;
  isDirect: boolean;
}

interface FileReleaseCallIndex {
  timerCleanupCallsByName: Map<string, EsTreeNode[]>;
  potentialNonTimerCalls: EsTreeNode[];
}

const REACT_REF_EFFECT_ANALYSIS_CACHE = new WeakMap<
  RuleContext,
  WeakMap<EsTreeNode, ReactRefEffectAnalysis>
>();
const EFFECT_RETAINED_INVOCATIONS_CACHE = new WeakMap<
  RuleContext,
  WeakMap<EsTreeNode, Map<EsTreeNode, EffectRetainedInvocation[]>>
>();
const FILE_RELEASE_CALL_INDEX_CACHE = new WeakMap<
  RuleContext,
  WeakMap<EsTreeNode, FileReleaseCallIndex>
>();
const COMPONENT_EFFECT_CALLS_CACHE = new WeakMap<
  RuleContext,
  WeakMap<EsTreeNode, EsTreeNodeOfType<"CallExpression">[]>
>();

const RESOURCE_NOUN_BY_KIND = {
  subscribe: "subscription",
  timer: "timer",
  socket: "connection",
} as const;

const getCleanupEffectCallback = (
  call: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): EsTreeNode | null => {
  if (!isFocusEffectHookCall(call, context.scopes)) return getEffectCallback(call);
  const callback = call.arguments[0];
  return callback && isAstNode(callback) ? resolveMemoizedLocalFunction(callback, context) : null;
};

const isExclusivelyFocusEffectCallback = (callback: EsTreeNode, context: RuleContext): boolean => {
  const isOwnedArgument = (expression: EsTreeNode): boolean => {
    const expressionRoot = findTransparentExpressionRoot(expression);
    const parent = expressionRoot.parent;
    return Boolean(
      isNodeOfType(parent, "CallExpression") &&
      parent.arguments[0] === expressionRoot &&
      isFocusEffectHookCall(parent, context.scopes) &&
      getCleanupEffectCallback(parent, context) === callback,
    );
  };
  const callbackRoot = findTransparentExpressionRoot(callback);
  const callbackParent = callbackRoot.parent;
  const wrapper =
    isNodeOfType(callbackParent, "CallExpression") &&
    isReactApiCall(callbackParent, "useCallback", context.scopes)
      ? callbackParent
      : callbackRoot;
  if (isOwnedArgument(wrapper)) return true;
  const bindingIdentifier = getFunctionBindingIdentifier(callback);
  const symbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  return Boolean(
    symbol &&
    symbol.references.length > 0 &&
    symbol.references.every((reference) => isOwnedArgument(reference.identifier)) &&
    hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes),
  );
};

const isCleanupEffectHookCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (
    isReactHookCall(call, CLEANUP_EFFECT_HOOK_NAMES, context.scopes) ||
    isFocusEffectHookCall(call, context.scopes)
  ) {
    return true;
  }
  const callee = stripParenExpression(call.callee);
  return Boolean(
    isNodeOfType(callee, "Identifier") &&
    IMPORTED_CLEANUP_EFFECT_WRAPPER_NAMES.has(callee.name) &&
    context.scopes.symbolFor(callee)?.kind === "import",
  );
};

const isSocketConstruction = (node: EsTreeNode): node is EsTreeNodeOfType<"NewExpression"> =>
  isNodeOfType(node, "NewExpression") &&
  isNodeOfType(node.callee, "Identifier") &&
  SOCKET_CONSTRUCTOR_NAMES_REQUIRING_CLEANUP.has(node.callee.name);

const resolveExpressionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode> = new Map(),
  requireStableLogicalContributors = false,
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (isNodeOfType(unwrappedExpression, "Identifier")) {
    const symbol = context.scopes.symbolFor(unwrappedExpression);
    if (!symbol) {
      return !requireStableLogicalContributors &&
        context.scopes.isGlobalReference(unwrappedExpression)
        ? `global:${unwrappedExpression.name}`
        : null;
    }
    if (
      requireStableLogicalContributors &&
      !isStableLogicalReceiver(unwrappedExpression, context.scopes)
    )
      return null;
    if (visitedSymbolIds.has(symbol.id)) return `symbol:${symbol.id}`;
    visitedSymbolIds.add(symbol.id);
    const substitutedExpression = parameterSubstitutions.get(symbol.id);
    if (substitutedExpression) {
      return resolveExpressionKey(
        substitutedExpression,
        context,
        visitedSymbolIds,
        parameterSubstitutions,
        requireStableLogicalContributors,
      );
    }
    const bindingProperty = symbol.bindingIdentifier.parent;
    const bindingPattern = bindingProperty?.parent;
    const variableDeclarator = bindingPattern?.parent;
    const bindingPropertyName = isNodeOfType(bindingProperty, "Property")
      ? getStaticPropertyKeyName(bindingProperty)
      : null;
    if (
      bindingPropertyName &&
      isNodeOfType(bindingPattern, "ObjectPattern") &&
      isNodeOfType(variableDeclarator, "VariableDeclarator") &&
      variableDeclarator.id === bindingPattern
    ) {
      const objectKey = resolveExpressionKey(
        variableDeclarator.init,
        context,
        visitedSymbolIds,
        parameterSubstitutions,
        requireStableLogicalContributors,
      );
      return objectKey ? `${objectKey}.${bindingPropertyName}` : `symbol:${symbol.id}`;
    }
    const stableInitializer = requireStableLogicalContributors
      ? getDirectUnreassignedInitializer(symbol)
      : symbol.initializer;
    const initializer = stableInitializer ? stripParenExpression(stableInitializer) : null;
    if (
      symbol.kind === "const" &&
      initializer &&
      (isNodeOfType(initializer, "Identifier") ||
        isNodeOfType(initializer, "MemberExpression") ||
        isNodeOfType(initializer, "LogicalExpression"))
    ) {
      return (
        resolveExpressionKey(
          initializer,
          context,
          visitedSymbolIds,
          parameterSubstitutions,
          requireStableLogicalContributors,
        ) ?? `symbol:${symbol.id}`
      );
    }
    return `symbol:${symbol.id}`;
  }
  if (isNodeOfType(unwrappedExpression, "MemberExpression") && !unwrappedExpression.computed) {
    if (!isNodeOfType(unwrappedExpression.property, "Identifier")) return null;
    if (
      requireStableLogicalContributors &&
      !hasStableLogicalDataProperty(
        unwrappedExpression.object,
        unwrappedExpression.property.name,
        context.scopes,
      )
    )
      return null;
    const objectKey = resolveExpressionKey(
      unwrappedExpression.object,
      context,
      visitedSymbolIds,
      parameterSubstitutions,
      requireStableLogicalContributors,
    );
    return objectKey ? `${objectKey}.${unwrappedExpression.property.name}` : null;
  }
  if (isNodeOfType(unwrappedExpression, "LogicalExpression")) {
    const leftKey = resolveExpressionKey(
      unwrappedExpression.left,
      context,
      visitedSymbolIds,
      parameterSubstitutions,
      true,
    );
    const rightKey = resolveExpressionKey(
      unwrappedExpression.right,
      context,
      visitedSymbolIds,
      parameterSubstitutions,
      true,
    );
    return leftKey && rightKey
      ? `logical:${unwrappedExpression.operator}:${leftKey}:${rightKey}`
      : null;
  }
  if (isNodeOfType(unwrappedExpression, "ThisExpression")) {
    return requireStableLogicalContributors ? null : "this";
  }
  if (
    isNodeOfType(unwrappedExpression, "Literal") &&
    (typeof unwrappedExpression.value === "string" ||
      typeof unwrappedExpression.value === "number" ||
      typeof unwrappedExpression.value === "boolean")
  ) {
    return `literal:${String(unwrappedExpression.value)}`;
  }
  if (isFunctionLike(unwrappedExpression)) {
    const rangeStart = getRangeStart(unwrappedExpression);
    return rangeStart === null ? null : `function:${rangeStart}`;
  }
  return null;
};

const resolveForEachProjection = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): ForEachProjection | null => {
  if (!expression) return null;
  let currentExpression = stripParenExpression(expression);
  const memberNames: string[] = [];
  while (isNodeOfType(currentExpression, "MemberExpression") && !currentExpression.computed) {
    if (!isNodeOfType(currentExpression.property, "Identifier")) return null;
    memberNames.unshift(currentExpression.property.name);
    currentExpression = stripParenExpression(currentExpression.object);
  }
  if (!isNodeOfType(currentExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(currentExpression);
  if (symbol && symbol.references.every((reference) => reference.flag === "read")) {
    let bindingNode: EsTreeNode = symbol.bindingIdentifier;
    const bindingPath: Array<string | number> = [];
    const bindingParent = bindingNode.parent;
    if (isNodeOfType(bindingParent, "ArrayPattern")) {
      const bindingIndex = bindingParent.elements.findIndex((element) => element === bindingNode);
      if (bindingIndex >= 0) {
        bindingPath.push(bindingIndex);
        bindingNode = bindingParent;
      }
    } else if (
      isNodeOfType(bindingParent, "Property") &&
      isNodeOfType(bindingParent.parent, "ObjectPattern")
    ) {
      const propertyName = getStaticPropertyKeyName(bindingParent);
      if (propertyName) {
        bindingPath.push(propertyName);
        bindingNode = bindingParent.parent;
      }
    }
    const bindingDeclarator = bindingNode.parent;
    const bindingDeclaration = bindingDeclarator?.parent;
    const forOfStatement = bindingDeclaration?.parent;
    if (
      bindingPath.length > 0 &&
      isNodeOfType(bindingDeclarator, "VariableDeclarator") &&
      bindingDeclarator.id === bindingNode &&
      isNodeOfType(bindingDeclaration, "VariableDeclaration") &&
      bindingDeclaration.declarations.length === 1 &&
      isNodeOfType(forOfStatement, "ForOfStatement") &&
      forOfStatement.left === bindingDeclaration &&
      forOfStatement.await !== true
    ) {
      const collectionKey = resolveReplayableIteratorCollectionKey(forOfStatement.right, context);
      if (collectionKey) {
        const collectionIdentifier = stripParenExpression(forOfStatement.right);
        const collectionSymbol = isNodeOfType(collectionIdentifier, "Identifier")
          ? context.scopes.symbolFor(collectionIdentifier)
          : null;
        const collectionInitializer = collectionSymbol?.initializer
          ? stripParenExpression(collectionSymbol.initializer)
          : null;
        const projectedValues = isNodeOfType(collectionInitializer, "ArrayExpression")
          ? collectionInitializer.elements.map((element) => {
              let projectedValue: EsTreeNode | null =
                element && isAstNode(element) ? element : null;
              for (const pathPart of bindingPath) {
                const unwrappedValue: EsTreeNode | null = projectedValue
                  ? stripParenExpression(projectedValue)
                  : null;
                if (
                  typeof pathPart === "number" &&
                  isNodeOfType(unwrappedValue, "ArrayExpression")
                ) {
                  const arrayValue: EsTreeNode | null = unwrappedValue.elements[pathPart] ?? null;
                  projectedValue = arrayValue && isAstNode(arrayValue) ? arrayValue : null;
                } else if (
                  typeof pathPart === "string" &&
                  isNodeOfType(unwrappedValue, "ObjectExpression")
                ) {
                  const property: EsTreeNode | undefined = unwrappedValue.properties.find(
                    (candidate) =>
                      isNodeOfType(candidate, "Property") &&
                      getStaticPropertyKeyName(candidate) === pathPart,
                  );
                  projectedValue =
                    isNodeOfType(property, "Property") && isAstNode(property.value)
                      ? property.value
                      : null;
                } else {
                  projectedValue = null;
                }
              }
              return projectedValue;
            })
          : undefined;
        const hasOnlyStableProjectedValues = projectedValues?.every((projectedValue) => {
          if (!projectedValue) return true;
          const unwrappedProjectedValue = stripParenExpression(projectedValue);
          const hasStableIdentifier = (identifier: EsTreeNode): boolean => {
            if (!isNodeOfType(identifier, "Identifier")) return false;
            const projectedSymbol = context.scopes.symbolFor(identifier);
            return Boolean(
              projectedSymbol &&
              (projectedSymbol.kind === "const" ||
                projectedSymbol.kind === "function" ||
                projectedSymbol.kind === "import" ||
                projectedSymbol.kind === "parameter") &&
              projectedSymbol.references.every((reference) => reference.flag === "read"),
            );
          };
          if (
            isNodeOfType(unwrappedProjectedValue, "Literal") ||
            isNodeOfType(unwrappedProjectedValue, "ArrayExpression") ||
            isNodeOfType(unwrappedProjectedValue, "ObjectExpression") ||
            isFunctionLike(unwrappedProjectedValue)
          ) {
            return true;
          }
          return (
            hasStableIdentifier(unwrappedProjectedValue) ||
            (bindingPath[0] === 1 &&
              isNodeOfType(unwrappedProjectedValue, "CallExpression") &&
              hasStableIdentifier(stripParenExpression(unwrappedProjectedValue.callee)))
          );
        });
        if (hasOnlyStableProjectedValues !== true) return null;
        return {
          collectionKey,
          projectedValues,
          projectionKey: [
            ...(bindingPath.length > 0
              ? bindingPath.map((pathPart) => `binding:${String(pathPart)}`)
              : ["binding:value"]),
            ...memberNames,
          ].join("."),
        };
      }
    }
  }
  const initializer = symbol?.initializer ? stripParenExpression(symbol.initializer) : null;
  if (symbol?.kind === "const" && isNodeOfType(initializer, "CallExpression")) {
    const calleeKey = resolveExpressionKey(initializer.callee, context);
    const argumentIdentities: ProjectionArgumentIdentity[] = [];
    for (const argument of initializer.arguments) {
      if (!isAstNode(argument)) continue;
      const projection = resolveForEachProjection(argument, context);
      if (projection) {
        argumentIdentities.push({
          collectionKey: projection.collectionKey,
          identityKey: `projection:${projection.projectionKey}`,
        });
        continue;
      }
      const identityKey = resolveExpressionKey(argument, context);
      if (identityKey) argumentIdentities.push({ collectionKey: null, identityKey });
    }
    const projectedCollectionKeys = new Set(
      argumentIdentities.flatMap(({ collectionKey }) =>
        collectionKey === null ? [] : [collectionKey],
      ),
    );
    if (
      calleeKey &&
      argumentIdentities.length === initializer.arguments.length &&
      projectedCollectionKeys.size === 1
    ) {
      return {
        collectionKey: [...projectedCollectionKeys][0],
        projectionKey: [
          `call:${calleeKey}:${argumentIdentities.map(({ identityKey }) => identityKey).join(":")}`,
          ...memberNames,
        ].join("."),
      };
    }
  }
  if (!symbol || symbol.kind !== "parameter") return null;
  let callbackNode: EsTreeNode | null | undefined = symbol.bindingIdentifier.parent;
  while (callbackNode && !isFunctionLike(callbackNode)) callbackNode = callbackNode.parent;
  if (!callbackNode || !isFunctionLike(callbackNode)) return null;
  const forEachCall = findEnclosingForEachCall(callbackNode);
  if (!forEachCall) return null;
  const forEachCallee = stripParenExpression(forEachCall.callee);
  if (!isNodeOfType(forEachCallee, "MemberExpression")) return null;
  const collectionKey = resolveExpressionKey(forEachCallee.object, context);
  if (!collectionKey) return null;
  const firstParameter = callbackNode.params[0];
  const assignmentPattern =
    isNodeOfType(symbol.bindingIdentifier.parent, "AssignmentPattern") &&
    symbol.bindingIdentifier.parent.left === symbol.bindingIdentifier
      ? symbol.bindingIdentifier.parent
      : null;
  const propertyName = isNodeOfType(firstParameter, "ObjectPattern")
    ? getDestructuredBindingPropertyName(symbol.bindingIdentifier)
    : null;
  const defaultValueKey = assignmentPattern
    ? resolveExpressionKey(assignmentPattern.right, context)
    : null;
  if (assignmentPattern && !defaultValueKey) return null;
  const parameterProjection =
    firstParameter === symbol.bindingIdentifier
      ? "value"
      : propertyName && defaultValueKey
        ? `${propertyName}=default:${defaultValueKey}`
        : propertyName;
  if (!parameterProjection) return null;
  return {
    collectionKey,
    projectionKey: [parameterProjection, ...memberNames].join("."),
  };
};

const resolveForEachProjectionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null => {
  const projection = resolveForEachProjection(expression, context);
  return projection ? `forEach:${projection.collectionKey}:${projection.projectionKey}` : null;
};

const resolveResourceIdentityKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null =>
  resolveForEachProjectionKey(expression, context) ?? resolveExpressionKey(expression, context);

const resolveEventListenerCaptureValueIdentityKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null => {
  if (!expression) return null;
  const directIdentityKey = resolveResourceIdentityKey(expression, context);
  if (directIdentityKey) return directIdentityKey;
  const unwrappedExpression = stripParenExpression(expression);
  if (isNodeOfType(unwrappedExpression, "CallExpression")) {
    const calleeKey = resolveResourceIdentityKey(unwrappedExpression.callee, context);
    const argumentKeys = unwrappedExpression.arguments.flatMap((argument) => {
      if (!isAstNode(argument)) return [];
      const argumentKey = resolveEventListenerCaptureValueIdentityKey(argument, context);
      return argumentKey ? [argumentKey] : [];
    });
    return calleeKey && argumentKeys.length === unwrappedExpression.arguments.length
      ? `call:${calleeKey}:${argumentKeys.join(":")}`
      : null;
  }
  if (
    !isNodeOfType(unwrappedExpression, "BinaryExpression") &&
    !isNodeOfType(unwrappedExpression, "LogicalExpression")
  ) {
    return null;
  }
  const leftIdentityKey = resolveEventListenerCaptureValueIdentityKey(
    unwrappedExpression.left,
    context,
  );
  const rightIdentityKey = resolveEventListenerCaptureValueIdentityKey(
    unwrappedExpression.right,
    context,
  );
  return leftIdentityKey && rightIdentityKey
    ? `${unwrappedExpression.type}:${unwrappedExpression.operator}:${leftIdentityKey}:${rightIdentityKey}`
    : null;
};

const resolveReadOnlyEventListenerOptions = (
  optionsNode: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const unwrappedOptions = stripParenExpression(optionsNode);
  if (
    isNodeOfType(unwrappedOptions, "CallExpression") &&
    resolveEventListenerCaptureValueIdentityKey(unwrappedOptions, context)
  ) {
    return unwrappedOptions;
  }
  if (!isNodeOfType(unwrappedOptions, "Identifier")) {
    return resolveStableValue(unwrappedOptions, context);
  }
  const optionsSymbol = context.scopes.symbolFor(unwrappedOptions);
  const initializer = optionsSymbol?.initializer
    ? stripParenExpression(optionsSymbol.initializer)
    : null;
  if (!optionsSymbol || !initializer) {
    return resolveStableValue(unwrappedOptions, context);
  }
  if (
    !isNodeOfType(initializer, "ObjectExpression") &&
    !isNodeOfType(initializer, "ConditionalExpression")
  ) {
    if (isNodeOfType(initializer, "Identifier") || isNodeOfType(initializer, "MemberExpression")) {
      return null;
    }
    return resolveStableValue(unwrappedOptions, context);
  }
  if (optionsSymbol.kind !== "const") return null;
  const hasOnlyEventListenerOptionUses = optionsSymbol.references.every((reference) => {
    if (reference.flag !== "read" || isWithinAssignmentTarget(reference.identifier)) return false;
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const callNode = referenceRoot.parent;
    if (
      !isNodeOfType(callNode, "CallExpression") ||
      callNode.arguments[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX + 1] !== referenceRoot
    ) {
      return false;
    }
    const callee = stripParenExpression(callNode.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return false;
    const methodName = getStaticPropertyKeyName(callee);
    return methodName === "addEventListener" || methodName === "removeEventListener";
  });
  return hasOnlyEventListenerOptionUses ? initializer : null;
};

const resolveEventListenerCaptureIdentityKey = (
  optionsNode: EsTreeNode | null | undefined,
  context: RuleContext,
  allowOpaqueOptionsIdentity: boolean,
): string | null => {
  const optionsProjection = resolveForEachProjection(optionsNode, context);
  if (optionsProjection?.projectedValues) {
    const captureValues = optionsProjection.projectedValues.map((projectedValue) =>
      resolveEventListenerCapture(projectedValue ? stripParenExpression(projectedValue) : null, {
        allowIndeterminateEntries: true,
      }),
    );
    if (captureValues.every((captureValue) => captureValue === false)) return "capture:false";
    if (captureValues.every((captureValue) => captureValue === true)) return "capture:true";
  }
  const stableOptionsNode = optionsNode
    ? resolveReadOnlyEventListenerOptions(optionsNode, context)
    : null;
  if (optionsNode && !stableOptionsNode) return null;
  const capture = resolveEventListenerCapture(stableOptionsNode, {
    allowIndeterminateEntries: true,
  });
  if (capture !== null) return `capture:${String(capture)}`;
  if (!stableOptionsNode) return null;
  const unwrappedOptions = stripParenExpression(stableOptionsNode);
  if (!isNodeOfType(unwrappedOptions, "ObjectExpression")) {
    const optionsKey = allowOpaqueOptionsIdentity
      ? resolveEventListenerCaptureValueIdentityKey(unwrappedOptions, context)
      : null;
    return optionsKey ? `options:${optionsKey}` : null;
  }
  let captureKey: string | null = "capture:false";
  for (const property of unwrappedOptions.properties ?? []) {
    if (!isNodeOfType(property, "Property")) {
      captureKey = null;
      continue;
    }
    const propertyName = getStaticPropertyKeyName(property);
    if (propertyName === null || (!property.computed && propertyName === "__proto__")) {
      captureKey = null;
      continue;
    }
    if (propertyName === "capture") {
      const propertyValueKey = resolveEventListenerCaptureValueIdentityKey(property.value, context);
      captureKey = propertyValueKey ? `capture-value:${propertyValueKey}` : null;
    }
  }
  return captureKey;
};

const resolveEventListenerCaptureProjection = (
  optionsNode: EsTreeNode | null | undefined,
  context: RuleContext,
): ForEachProjection | null => {
  if (!optionsNode) return null;
  const unwrappedOptions = stripParenExpression(optionsNode);
  if (!isNodeOfType(unwrappedOptions, "ObjectExpression")) {
    return resolveForEachProjection(unwrappedOptions, context);
  }
  let captureProjection: ForEachProjection | null = null;
  for (const property of unwrappedOptions.properties ?? []) {
    if (!isNodeOfType(property, "Property")) {
      captureProjection = null;
      continue;
    }
    const propertyName = getStaticPropertyKeyName(property);
    if (propertyName === null || (!property.computed && propertyName === "__proto__")) {
      captureProjection = null;
      continue;
    }
    if (propertyName === "capture") {
      captureProjection = resolveForEachProjection(property.value, context);
    }
  }
  return captureProjection;
};

const doEventListenerCapturesMatch = (
  registrationOptions: EsTreeNode | null | undefined,
  releaseOptions: EsTreeNode | null | undefined,
  context: RuleContext,
  allowOpaqueOptionsIdentity = false,
): boolean => {
  const registrationCaptureKey = resolveEventListenerCaptureIdentityKey(
    registrationOptions,
    context,
    allowOpaqueOptionsIdentity,
  );
  return (
    registrationCaptureKey !== null &&
    registrationCaptureKey ===
      resolveEventListenerCaptureIdentityKey(releaseOptions, context, allowOpaqueOptionsIdentity)
  );
};

interface RetainedResourceStorage {
  anchor: EsTreeNode;
  key: string;
}

const resolveReactRefCurrentReceiverSymbol = (
  expression: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): SymbolDescriptor | null => {
  const originSymbol = resolveReactRefCurrentOriginSymbol(expression, context.scopes);
  if (originSymbol) return originSymbol;
  let currentExpression = stripParenExpression(expression);
  while (isNodeOfType(currentExpression, "MemberExpression")) {
    const refSymbol =
      resolveReactRefCurrentOriginSymbol(currentExpression, context.scopes) ??
      resolveReactRefSymbol(currentExpression, context.scopes, {
        resolveNamedAliases: true,
      });
    if (refSymbol) return refSymbol;
    currentExpression = stripParenExpression(currentExpression.object);
  }
  if (isNodeOfType(currentExpression, "Identifier")) {
    const currentSymbol = context.scopes.symbolFor(currentExpression);
    if (
      currentSymbol?.kind === "const" &&
      currentSymbol.initializer &&
      !visitedSymbolIds.has(currentSymbol.id)
    ) {
      const nextVisitedSymbolIds = new Set(visitedSymbolIds);
      nextVisitedSymbolIds.add(currentSymbol.id);
      return resolveReactRefCurrentReceiverSymbol(
        currentSymbol.initializer,
        context,
        nextVisitedSymbolIds,
      );
    }
  }
  return null;
};

const hasReactRefCurrentReceiver = (expression: EsTreeNode, context: RuleContext): boolean =>
  resolveReactRefCurrentReceiverSymbol(expression, context) !== null;

const resolveRetainedResourceStorage = (
  expression: EsTreeNode,
  context: RuleContext,
): RetainedResourceStorage | null => {
  const expressionRoot = findTransparentExpressionRoot(expression);
  const expressionParent = expressionRoot.parent;
  if (
    isNodeOfType(expressionParent, "AssignmentExpression") &&
    expressionParent.operator === "=" &&
    expressionParent.right === expressionRoot &&
    hasReactRefCurrentReceiver(expressionParent.left, context)
  ) {
    const key = resolveExpressionKey(expressionParent.left, context);
    return key ? { anchor: expressionParent, key } : null;
  }
  if (
    !isNodeOfType(expressionParent, "Property") ||
    expressionParent.value !== expressionRoot ||
    expressionParent.kind !== "init"
  ) {
    return null;
  }
  const propertyName = getStaticPropertyKeyName(expressionParent);
  const objectExpression = expressionParent.parent;
  if (!propertyName || !isNodeOfType(objectExpression, "ObjectExpression")) return null;
  const objectRoot = findTransparentExpressionRoot(objectExpression);
  const objectAssignment = objectRoot.parent;
  if (
    !isNodeOfType(objectAssignment, "AssignmentExpression") ||
    objectAssignment.operator !== "=" ||
    objectAssignment.right !== objectRoot ||
    !hasReactRefCurrentReceiver(objectAssignment.left, context)
  ) {
    return null;
  }
  const objectKey = resolveExpressionKey(objectAssignment.left, context);
  return objectKey
    ? {
        anchor: objectAssignment,
        key: `${objectKey}.${propertyName}`,
      }
    : null;
};

const findRetainedResourceStorage = (
  resourceNode: EsTreeNode,
  context: RuleContext,
): RetainedResourceStorage | null => {
  const resourceRoot = findTransparentExpressionRoot(resourceNode);
  const directStorage = resolveRetainedResourceStorage(resourceRoot, context);
  if (directStorage) return directStorage;
  const resourceDeclarator = resourceRoot.parent;
  if (
    !isNodeOfType(resourceDeclarator, "VariableDeclarator") ||
    resourceDeclarator.init !== resourceRoot ||
    !isNodeOfType(resourceDeclarator.id, "Identifier") ||
    !isNodeOfType(resourceDeclarator.parent, "VariableDeclaration") ||
    resourceDeclarator.parent.kind !== "const"
  ) {
    return null;
  }
  const resourceSymbol = context.scopes.symbolFor(resourceDeclarator.id);
  if (!resourceSymbol) return null;
  const retainedStorages = resourceSymbol.references.flatMap((reference) => {
    const storage = resolveRetainedResourceStorage(reference.identifier, context);
    return storage ? [storage] : [];
  });
  return (
    retainedStorages.find((storage) =>
      doMatchingNodesCoverEveryPathAfterUsage(resourceNode, [storage.anchor], context),
    ) ?? null
  );
};

const findTransferredObjectMemberStorage = (
  memberExpression: EsTreeNodeOfType<"MemberExpression">,
  resourceNode: EsTreeNode,
  context: RuleContext,
): RetainedResourceStorage | null => {
  const propertyName = getStaticPropertyKeyName(memberExpression);
  const storageObject = stripParenExpression(memberExpression.object);
  const storageObjectSymbol = isNodeOfType(storageObject, "Identifier")
    ? context.scopes.symbolFor(storageObject)
    : null;
  const ownerFunction = findEnclosingFunction(resourceNode);
  if (!propertyName || !storageObjectSymbol || !ownerFunction || !isFunctionLike(ownerFunction)) {
    return null;
  }
  for (const reference of storageObjectSymbol.references) {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const transferAssignment = referenceRoot.parent;
    if (
      !isNodeOfType(transferAssignment, "AssignmentExpression") ||
      transferAssignment.operator !== "=" ||
      transferAssignment.right !== referenceRoot ||
      !hasReactRefCurrentReceiver(transferAssignment.left, context) ||
      findEnclosingFunction(transferAssignment) !== ownerFunction ||
      !doMatchingNodesCoverEveryPathBeforeUsage(
        resourceNode,
        [transferAssignment],
        ownerFunction,
        context,
      )
    ) {
      continue;
    }
    const retainedObjectKey = resolveExpressionKey(transferAssignment.left, context);
    if (retainedObjectKey) {
      return {
        anchor: transferAssignment,
        key: `${retainedObjectKey}.${propertyName}`,
      };
    }
  }
  return null;
};

const findAnyRetainedResourceStorage = (
  resourceNode: EsTreeNode,
  context: RuleContext,
): RetainedResourceStorage | null => {
  const directStorage = findRetainedResourceStorage(resourceNode, context);
  if (directStorage) return directStorage;
  const resourceRoot = findTransparentExpressionRoot(resourceNode);
  const assignment = resourceRoot.parent;
  return isNodeOfType(assignment, "AssignmentExpression") &&
    assignment.right === resourceRoot &&
    isNodeOfType(assignment.left, "MemberExpression")
    ? findTransferredObjectMemberStorage(assignment.left, resourceNode, context)
    : null;
};

const resolveRetainedStorageKeysForExpression = (
  expression: EsTreeNode,
  beforeNode: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
): ReadonlySet<string> | null => {
  const unwrappedExpression = stripParenExpression(expression);
  if (isNodeOfType(unwrappedExpression, "MemberExpression")) {
    if (hasReactRefCurrentReceiver(unwrappedExpression, context)) {
      const retainedKey = resolveExpressionKey(unwrappedExpression, context);
      return retainedKey ? new Set([retainedKey]) : null;
    }
    const propertyName = getStaticPropertyKeyName(unwrappedExpression);
    if (!propertyName) return null;
    const objectKeys = resolveRetainedStorageKeysForExpression(
      unwrappedExpression.object,
      beforeNode,
      context,
      visitedSymbolIds,
    );
    return objectKeys && objectKeys.size > 0
      ? new Set([...objectKeys].map((objectKey) => `${objectKey}.${propertyName}`))
      : null;
  }
  if (isNodeOfType(unwrappedExpression, "ConditionalExpression")) {
    const consequentKeys = resolveRetainedStorageKeysForExpression(
      unwrappedExpression.consequent,
      beforeNode,
      context,
      visitedSymbolIds,
    );
    const alternateKeys = resolveRetainedStorageKeysForExpression(
      unwrappedExpression.alternate,
      beforeNode,
      context,
      visitedSymbolIds,
    );
    return consequentKeys && alternateKeys ? new Set([...consequentKeys, ...alternateKeys]) : null;
  }
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return null;
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  const symbolInitializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
  if (
    isNodeOfType(symbolInitializer, "CallExpression") &&
    isReactApiCall(symbolInitializer, "useRef", context.scopes, {
      allowGlobalReactNamespace: true,
      resolveNamedAliases: true,
    })
  ) {
    const refKey = resolveExpressionKey(unwrappedExpression, context);
    return refKey ? new Set([refKey]) : null;
  }
  if (symbol.kind === "const" && symbol.initializer) {
    const initializerKeys = resolveRetainedStorageKeysForExpression(
      symbol.initializer,
      beforeNode,
      context,
      nextVisitedSymbolIds,
    );
    if (initializerKeys) return initializerKeys;
  }
  const beforeOwner = findEnclosingFunction(beforeNode);
  const transferKeys = symbol.references.flatMap((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const transferAssignment = referenceRoot.parent;
    if (
      !beforeOwner ||
      !isNodeOfType(transferAssignment, "AssignmentExpression") ||
      transferAssignment.operator !== "=" ||
      transferAssignment.right !== referenceRoot ||
      findEnclosingFunction(transferAssignment) !== beforeOwner ||
      !hasReactRefCurrentReceiver(transferAssignment.left, context) ||
      !doMatchingNodesCoverEveryPathBeforeUsage(
        beforeNode,
        [transferAssignment],
        beforeOwner,
        context,
      )
    ) {
      return [];
    }
    const transferKey = resolveExpressionKey(transferAssignment.left, context);
    return transferKey ? [transferKey] : [];
  });
  if (transferKeys.length > 0) return new Set(transferKeys);
  if (symbol.kind !== "parameter") return null;
  const ownerFunction = findEnclosingFunction(symbol.bindingIdentifier);
  if (!ownerFunction || !isFunctionLike(ownerFunction)) return null;
  const parameterIndex = ownerFunction.params.findIndex(
    (parameter) => stripParenExpression(parameter) === symbol.bindingIdentifier,
  );
  const bindingIdentifier = getFunctionBindingIdentifier(ownerFunction);
  const functionSymbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  if (parameterIndex < 0 || !functionSymbol) return null;
  const argumentKeySets: ReadonlySet<string>[] = [];
  for (const reference of functionSymbol.references) {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const callExpression = referenceRoot.parent;
    if (isNodeOfType(callExpression, "CallExpression") && callExpression.callee === referenceRoot) {
      const argument = callExpression.arguments[parameterIndex];
      if (!argument || !isAstNode(argument)) return null;
      const argumentKeys = resolveRetainedStorageKeysForExpression(
        argument,
        callExpression,
        context,
        nextVisitedSymbolIds,
      );
      if (!argumentKeys || argumentKeys.size === 0) return null;
      argumentKeySets.push(argumentKeys);
      continue;
    }
    const dependencyArray = referenceRoot.parent;
    const hookCall = dependencyArray?.parent;
    if (
      isNodeOfType(dependencyArray, "ArrayExpression") &&
      isNodeOfType(hookCall, "CallExpression") &&
      hookCall.arguments?.[1] === dependencyArray
    ) {
      continue;
    }
    return null;
  }
  return argumentKeySets.length > 0
    ? new Set(argumentKeySets.flatMap((argumentKeys) => [...argumentKeys]))
    : null;
};

const findRetainedResourceStorageKeys = (
  resourceNode: EsTreeNode,
  context: RuleContext,
): ReadonlySet<string> => {
  const directStorage = findAnyRetainedResourceStorage(resourceNode, context);
  if (directStorage) return new Set([directStorage.key]);
  const resourceRoot = findTransparentExpressionRoot(resourceNode);
  const assignment = resourceRoot.parent;
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.right !== resourceRoot
  ) {
    return new Set();
  }
  return resolveRetainedStorageKeysForExpression(assignment.left, assignment, context) ?? new Set();
};

const findAssignedResourceKey = (
  resourceNode: EsTreeNode,
  context: RuleContext,
  includeRetainedStorage = false,
): string | null => {
  const currentNode = findTransparentExpressionRoot(resourceNode);
  const parentNode = currentNode.parent;
  if (isNodeOfType(parentNode, "VariableDeclarator") && parentNode.init === currentNode) {
    const localKey = resolveExpressionKey(parentNode.id, context);
    if (!includeRetainedStorage) return localKey;
    const retainedStorage = findRetainedResourceStorage(resourceNode, context);
    return retainedStorage?.key ?? localKey;
  }
  if (isNodeOfType(parentNode, "AssignmentExpression") && parentNode.right === currentNode) {
    if (includeRetainedStorage && isNodeOfType(parentNode.left, "MemberExpression")) {
      const retainedStorage = findTransferredObjectMemberStorage(
        parentNode.left,
        resourceNode,
        context,
      );
      if (retainedStorage) return retainedStorage.key;
    }
    return resolveExpressionKey(parentNode.left, context);
  }
  return includeRetainedStorage
    ? (resolveRetainedResourceStorage(currentNode, context)?.key ?? null)
    : null;
};

const doesResourceKeyMatchUsageHandle = (
  resourceKey: string | null,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  resourceKey !== null &&
  (resourceKey === usage.handleKey || resourceKey === findAssignedResourceKey(usage.node, context));

const getImportedReceiverSource = (expression: EsTreeNode, context: RuleContext): string | null => {
  const unwrappedExpression = stripParenExpression(expression);
  if (isNodeOfType(unwrappedExpression, "MemberExpression")) {
    return getImportedReceiverSource(unwrappedExpression.object, context);
  }
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  const importDeclaration = symbol ? getImportDeclarationForSymbol(symbol) : null;
  return typeof importDeclaration?.source.value === "string"
    ? importDeclaration.source.value
    : null;
};

const canListenerRegistrationReturnCallableDisposer = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (usage.kind !== "subscribe" || !isNodeOfType(usage.node, "CallExpression")) return false;
  if (isCleanupReturningSubscribeLikeCallExpression(usage.node)) return true;
  if (
    usage.registrationVerbName !== "addEventListener" &&
    usage.registrationVerbName !== "addListener"
  ) {
    return false;
  }
  if (isProvenLegacyMediaQueryListMethodCall(usage.node, "addListener", context)) return false;
  const callee = stripParenExpression(usage.node.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const receiverSource = getImportedReceiverSource(callee.object, context);
  if (receiverSource !== null) {
    return usage.registrationVerbName === "addEventListener"
      ? CALLABLE_ADD_EVENT_LISTENER_MODULE_NAMES.has(receiverSource)
      : receiverSource !== "react-native";
  }
  const receiver = stripParenExpression(callee.object);
  const stableReceiver = resolveStableValue(receiver, context);
  const constructedReceiverSource =
    stableReceiver && isNodeOfType(stableReceiver, "NewExpression")
      ? getImportedReceiverSource(stableReceiver.callee, context)
      : null;
  if (
    usage.registrationVerbName === "addListener" &&
    constructedReceiverSource !== null &&
    NON_CALLABLE_ADD_LISTENER_CONSTRUCTOR_MODULE_NAMES.has(constructedReceiverSource)
  ) {
    return false;
  }
  const receiverSymbol = isNodeOfType(receiver, "Identifier")
    ? context.scopes.symbolFor(receiver)
    : null;
  const isKnownGlobalDomReceiver =
    isNodeOfType(receiver, "Identifier") &&
    (receiver.name === "window" || receiver.name === "document") &&
    context.scopes.isGlobalReference(receiver);
  const hasProvableReceiverOrigin =
    !isNodeOfType(receiver, "Identifier") ||
    isKnownGlobalDomReceiver ||
    (receiverSymbol !== null &&
      (getSymbolTypeAnnotation(receiverSymbol) !== null ||
        getDirectUnreassignedInitializer(receiverSymbol) !== null));
  if (!hasProvableReceiverOrigin) return false;
  return getProvenDomEventTargetPrototypeOwnerNames(receiver, context.scopes).length === 0;
};

const isKnownNetInfoReceiver = (expression: EsTreeNode, context: RuleContext): boolean => {
  const receiver = stripParenExpression(expression);
  const importedReceiver = resolveImportedApiReference(receiver, context.scopes);
  return (
    (isNodeOfType(receiver, "Identifier") &&
      receiver.name === "NetInfo" &&
      context.scopes.symbolFor(receiver) !== null) ||
    importedReceiver?.source === "@react-native-community/netinfo"
  );
};

const isKnownReactNavigationReceiver = (
  expression: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
  requireStableLogicalContributors = false,
  provenStableReceiverSymbolIds: Set<number> = new Set(),
): boolean => {
  const receiver = stripParenExpression(expression);
  if (isNodeOfType(receiver, "Identifier")) {
    const receiverSymbol = context.scopes.symbolFor(receiver);
    if (!receiverSymbol || visitedSymbolIds.has(receiverSymbol.id)) return false;
    const needsStableReceiver =
      requireStableLogicalContributors || hasLogicalReceiverOrigin(receiver, context.scopes);
    if (needsStableReceiver && provenStableReceiverSymbolIds.has(receiverSymbol.id)) {
      return true;
    }
    if (needsStableReceiver && !isStableLogicalReceiver(receiver, context.scopes)) return false;
    if (!needsStableReceiver && !receiverSymbol.initializer && receiver.name === "navigation")
      return true;
    visitedSymbolIds.add(receiverSymbol.id);
    const stableInitializer = needsStableReceiver
      ? getDirectUnreassignedInitializer(receiverSymbol)
      : receiverSymbol.initializer;
    const stableReceiverInitializer = stableInitializer
      ? stripParenExpression(stableInitializer)
      : null;
    const navigationHook = isNodeOfType(stableReceiverInitializer, "CallExpression")
      ? resolveImportedApiReference(stableReceiverInitializer.callee, context.scopes)
      : null;
    if (
      navigationHook?.importedName === "useNavigation" &&
      navigationHook.source.startsWith("@react-navigation/")
    ) {
      if (requireStableLogicalContributors) provenStableReceiverSymbolIds.add(receiverSymbol.id);
      return true;
    }
    if (needsStableReceiver && hasDeclaredCallableListenerResult(receiver, context)) {
      provenStableReceiverSymbolIds.add(receiverSymbol.id);
      return true;
    }
    const hasKnownReceiver = Boolean(
      stableReceiverInitializer &&
      isKnownReactNavigationReceiver(
        stableReceiverInitializer,
        context,
        visitedSymbolIds,
        needsStableReceiver,
        provenStableReceiverSymbolIds,
      ),
    );
    if (needsStableReceiver && hasKnownReceiver) {
      provenStableReceiverSymbolIds.add(receiverSymbol.id);
    }
    return hasKnownReceiver;
  }
  if (isNodeOfType(receiver, "LogicalExpression")) {
    return (
      (receiver.operator === "&&" ||
        isKnownReactNavigationReceiver(
          receiver.left,
          context,
          new Set(visitedSymbolIds),
          true,
          provenStableReceiverSymbolIds,
        )) &&
      isKnownReactNavigationReceiver(
        receiver.right,
        context,
        new Set(visitedSymbolIds),
        true,
        provenStableReceiverSymbolIds,
      )
    );
  }
  if (!isNodeOfType(receiver, "CallExpression")) return false;
  const receiverCallee = stripParenExpression(receiver.callee);
  if (
    requireStableLogicalContributors &&
    isNodeOfType(receiverCallee, "MemberExpression") &&
    hasDeclaredCallableListenerResult(receiverCallee.object, context)
  ) {
    return hasDeclaredCallableListenerResult(receiver, context);
  }
  return Boolean(
    isNodeOfType(receiverCallee, "MemberExpression") &&
    !receiverCallee.computed &&
    isNodeOfType(receiverCallee.property, "Identifier") &&
    receiverCallee.property.name === "getParent" &&
    isKnownReactNavigationReceiver(
      receiverCallee.object,
      context,
      visitedSymbolIds,
      requireStableLogicalContributors,
      provenStableReceiverSymbolIds,
    ),
  );
};

const isKnownCallableSubscriptionResult = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
  includeLocalContracts = true,
): boolean => {
  if (canListenerRegistrationReturnCallableDisposer(usage, context)) return true;
  if (!isNodeOfType(usage.node, "CallExpression")) return false;
  const callee = stripParenExpression(usage.node.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier")
  ) {
    return false;
  }
  if (callee.property.name === "addEventListener") {
    return usage.node.arguments.length === 1 && isKnownNetInfoReceiver(callee.object, context);
  }
  if (callee.property.name !== "addListener") return false;
  if (usage.node.arguments.length === 1) {
    return includeLocalContracts && hasClosedLocalCallableListenerRegistration(usage.node, context);
  }
  return (
    usage.node.arguments.length >= 2 &&
    (isKnownReactNavigationReceiver(callee.object, context) ||
      (includeLocalContracts &&
        (hasClosedLocalCallableListenerRegistration(usage.node, context) ||
          hasDeclaredCallableListenerRegistration(usage.node, context))))
  );
};

const hasLocalCallableSubscriptionResult = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  !isKnownCallableSubscriptionResult(usage, context, false) &&
  (hasClosedLocalCallableListenerRegistration(usage.node, context) ||
    hasDeclaredCallableListenerRegistration(usage.node, context));

const doesStableIdentifierMatchUsageHandle = (
  expression: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const identifier = stripParenExpression(expression);
  if (!isNodeOfType(identifier, "Identifier") || usage.handleKey === null) return false;
  const symbol = context.scopes.symbolFor(identifier);
  return Boolean(
    symbol &&
    resolveExpressionKey(identifier, context) === usage.handleKey &&
    !symbol.references.some((reference) => isWithinAssignmentTarget(reference.identifier)) &&
    (!hasLocalCallableSubscriptionResult(usage, context) ||
      hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)),
  );
};

const doesStableIdentifierCallUsageDisposer = (
  expression: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  return (
    doesStableIdentifierMatchUsageHandle(expression, usage, context) &&
    isKnownCallableSubscriptionResult(usage, context)
  );
};

const doesSocketOwnerReleaseListenerUsage = (
  releaseReceiverKey: string | null,
  releaseVerbName: string,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    !SOCKET_RELEASE_VERB_NAMES.has(releaseVerbName) ||
    usage.receiverKey === null ||
    releaseReceiverKey !== usage.receiverKey ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return false;
  }
  const registrationCallee = stripParenExpression(usage.node.callee);
  if (!isNodeOfType(registrationCallee, "MemberExpression")) return false;
  const registrationOwner = resolveStableValue(registrationCallee.object, context);
  return registrationOwner !== null && isSocketConstruction(registrationOwner);
};

const resolveStableListenerIdentityKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (isNodeOfType(unwrappedExpression, "Identifier")) {
    const symbol = context.scopes.symbolFor(unwrappedExpression);
    if (
      !symbol ||
      visitedSymbolIds.has(symbol.id) ||
      !symbol.references.every(
        (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
      )
    ) {
      return null;
    }
    const initializer = getDirectUnreassignedInitializer(symbol);
    if (!initializer) return `symbol:${symbol.id}`;
    const unwrappedInitializer = stripParenExpression(initializer);
    if (!isNodeOfType(unwrappedInitializer, "Identifier")) return `symbol:${symbol.id}`;
    const nextVisitedSymbolIds = new Set(visitedSymbolIds);
    nextVisitedSymbolIds.add(symbol.id);
    return (
      resolveStableListenerIdentityKey(unwrappedInitializer, context, nextVisitedSymbolIds) ??
      `symbol:${symbol.id}`
    );
  }
  if (isFunctionLike(unwrappedExpression)) {
    const rangeStart = getRangeStart(unwrappedExpression);
    return rangeStart === null ? null : `function:${rangeStart}`;
  }
  return null;
};

const resolveSingleAssignedLocalIdentityKey = (
  expression: EsTreeNode | null | undefined,
  usageNode: EsTreeNode,
  context: RuleContext,
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (
    !symbol ||
    symbol.kind !== "let" ||
    symbol.initializer !== null ||
    !isNodeOfType(symbol.declarationNode, "VariableDeclarator")
  ) {
    return null;
  }
  const writeReferences = symbol.references.filter(
    (reference) => reference.flag !== "read" || isWithinAssignmentTarget(reference.identifier),
  );
  if (writeReferences.length !== 1) return null;
  const writeRoot = findTransparentExpressionRoot(writeReferences[0].identifier);
  const assignment = writeRoot.parent;
  const ownerFunction = findEnclosingFunction(usageNode);
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.left !== writeRoot ||
    !ownerFunction ||
    !doMatchingNodesCoverEveryPathBeforeUsage(usageNode, [assignment], ownerFunction, context)
  ) {
    return null;
  }
  return `symbol:${symbol.id}`;
};

const isProvenMediaQueryListExpression = (
  expression: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): boolean => {
  const unwrappedExpression = stripParenExpression(expression);
  if (
    getProvenDomEventTargetPrototypeOwnerNames(unwrappedExpression, context.scopes).includes(
      "MediaQueryList",
    )
  ) {
    return true;
  }
  if (isNodeOfType(unwrappedExpression, "Identifier")) {
    const symbol = context.scopes.symbolFor(unwrappedExpression);
    if (!symbol || visitedSymbolIds.has(symbol.id)) return false;
    const initializer = getDirectUnreassignedInitializer(symbol);
    if (!initializer) return false;
    const nextVisitedSymbolIds = new Set(visitedSymbolIds);
    nextVisitedSymbolIds.add(symbol.id);
    return isProvenMediaQueryListExpression(initializer, context, nextVisitedSymbolIds);
  }
  if (
    !isNodeOfType(unwrappedExpression, "CallExpression") ||
    !isReactApiCall(unwrappedExpression, "useMemo", context.scopes, {
      resolveNamedAliases: true,
    })
  ) {
    return isClosedLocalMatchMediaCall(unwrappedExpression, context.scopes);
  }
  const factory = getEffectCallback(unwrappedExpression, context.scopes);
  return Boolean(
    factory &&
    functionReturnsMatchingExpression(
      factory,
      context.scopes,
      (returnedExpression) => {
        const unwrappedReturnedExpression = stripParenExpression(returnedExpression);
        return (
          (isNodeOfType(unwrappedReturnedExpression, "Literal") &&
            unwrappedReturnedExpression.value === null) ||
          (isNodeOfType(unwrappedReturnedExpression, "Identifier") &&
            unwrappedReturnedExpression.name === "undefined" &&
            context.scopes.isGlobalReference(unwrappedReturnedExpression)) ||
          isProvenMediaQueryListExpression(
            unwrappedReturnedExpression,
            context,
            new Set(visitedSymbolIds),
          )
        );
      },
      context.cfg,
      "every",
    ),
  );
};

const isProvenLegacyMediaQueryListMethodCall = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  methodName: "addListener" | "removeListener",
  context: RuleContext,
): boolean => {
  const callee = stripParenExpression(callNode.callee);
  return (
    callNode.arguments?.length === 1 &&
    isNodeOfType(callee, "MemberExpression") &&
    !callee.computed &&
    isNodeOfType(callee.property, "Identifier") &&
    callee.property.name === methodName &&
    isProvenMediaQueryListExpression(callee.object, context)
  );
};

const getCallRegistrationDetails = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): Pick<SubscribeLikeUsage, "receiverKey" | "registrationVerbName" | "eventKey" | "handlerKey"> => {
  const callee = stripParenExpression(callNode.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier")
  ) {
    return {
      receiverKey: null,
      registrationVerbName: null,
      eventKey: null,
      handlerKey: null,
    };
  }
  if (isProvenLegacyMediaQueryListMethodCall(callNode, "addListener", context)) {
    return {
      receiverKey:
        resolveStableListenerIdentityKey(callee.object, context) ??
        resolveSingleAssignedLocalIdentityKey(callee.object, callNode, context),
      registrationVerbName: callee.property.name,
      eventKey: null,
      handlerKey: resolveStableListenerIdentityKey(callNode.arguments?.[0], context),
    };
  }
  return {
    receiverKey: resolveResourceIdentityKey(callee.object, context),
    registrationVerbName: callee.property.name,
    eventKey: resolveResourceIdentityKey(callNode.arguments?.[0], context),
    handlerKey: resolveResourceIdentityKey(callNode.arguments?.[1], context),
  };
};

const getSubscribeUsageCallbackArgument = (usage: SubscribeLikeUsage): EsTreeNode | null => {
  if (usage.kind !== "subscribe" || !isNodeOfType(usage.node, "CallExpression")) return null;
  const callbackArgument =
    usage.node.arguments?.length === UNARY_LISTENER_ARGUMENT_COUNT
      ? usage.node.arguments[UNARY_LISTENER_HANDLER_ARGUMENT_INDEX]
      : usage.node.arguments?.[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX];
  return callbackArgument && isAstNode(callbackArgument) ? callbackArgument : null;
};

const resolveChannelClientKey = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): string | null => {
  let currentCall: EsTreeNode = callNode;
  while (isNodeOfType(currentCall, "CallExpression")) {
    const callee = isNodeOfType(currentCall.callee, "ChainExpression")
      ? currentCall.callee.expression
      : currentCall.callee;
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      callee.computed ||
      !isNodeOfType(callee.property, "Identifier")
    ) {
      return null;
    }
    if (callee.property.name === "channel") {
      return resolveResourceIdentityKey(callee.object, context);
    }
    currentCall = stripParenExpression(callee.object);
  }
  return null;
};

const findFluentChannelSubscriptionHandleKey = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): string | null => {
  let terminalCall = callNode;
  let terminalRoot = findTransparentExpressionRoot(terminalCall);
  while (
    isNodeOfType(terminalRoot.parent, "MemberExpression") &&
    terminalRoot.parent.object === terminalRoot
  ) {
    const memberRoot = findTransparentExpressionRoot(terminalRoot.parent);
    const outerCall = memberRoot.parent;
    if (!isNodeOfType(outerCall, "CallExpression") || outerCall.callee !== memberRoot) break;
    terminalCall = outerCall;
    terminalRoot = findTransparentExpressionRoot(terminalCall);
  }
  if (
    terminalCall === callNode ||
    getSubscribeOrObserveMethodName(terminalCall) !== "subscribe" ||
    resolveChannelClientKey(terminalCall, context) === null
  ) {
    return null;
  }
  return findAssignedResourceKey(terminalCall, context, true);
};

const collectEffectOwnedResourceCallbackFunctions = (
  callback: EsTreeNode,
  context: RuleContext,
): Set<EsTreeNode> => {
  const ownedFunctions = collectEffectInvokedFunctions(callback, context.scopes);
  const pendingFunctions = [...ownedFunctions];
  while (pendingFunctions.length > 0) {
    const ownerFunction = pendingFunctions.pop();
    if (!ownerFunction || !isFunctionLike(ownerFunction)) continue;
    walkAst(ownerFunction.body, (child: EsTreeNode) => {
      if (child !== ownerFunction.body && isFunctionLike(child)) return false;
      if (!isNodeOfType(child, "CallExpression")) return;
      let callbackArgument: EsTreeNode | null = null;
      if (getNativeTimerCallee(child.callee, context.scopes) !== null) {
        const timerCallback = child.arguments?.[0];
        callbackArgument = timerCallback && isAstNode(timerCallback) ? timerCallback : null;
      } else {
        const promiseCallback = child.arguments?.find(
          (argument) => isAstNode(argument) && getPromiseChainCallForCallback(argument) === child,
        );
        if (promiseCallback && isAstNode(promiseCallback)) {
          callbackArgument = promiseCallback;
        }
        const registrationVerbName = getPotentialSubscriptionMethod(child, context, callback);
        if (registrationVerbName !== null) {
          const registrationDetails = getCallRegistrationDetails(child, context);
          callbackArgument = getSubscribeUsageCallbackArgument({
            kind: "subscribe",
            node: child,
            resourceName: registrationVerbName,
            handleKey: null,
            ...registrationDetails,
          });
        }
      }
      const callbackFunction = callbackArgument
        ? resolveExactLocalFunction(callbackArgument, context.scopes)
        : null;
      if (!callbackFunction || ownedFunctions.has(callbackFunction)) return;
      ownedFunctions.add(callbackFunction);
      pendingFunctions.push(callbackFunction);
    });
  }
  return ownedFunctions;
};

const getPotentialSubscriptionMethod = (
  node: EsTreeNode,
  context: RuleContext,
  callback?: EsTreeNode,
): string | null => {
  const method = getSubscribeOrObserveMethodName(node);
  if (method === "sub" && isPrivateCoordinateSubtractionCall(node, context)) return null;
  return method === "watch" && isStockFormWatchSelector(node, context, callback) ? null : method;
};

const findSubscribeLikeUsages = (
  callback: EsTreeNode,
  context: RuleContext,
): SubscribeLikeUsage[] => {
  const usages: SubscribeLikeUsage[] = [];
  if (!isFunctionLike(callback)) {
    return usages;
  }
  let cleanupArgument: EsTreeNode | null = null;
  if (isNodeOfType(callback.body, "BlockStatement")) {
    const callbackStatements = callback.body.body ?? [];
    const lastCallbackStatement = callbackStatements[callbackStatements.length - 1];
    if (isNodeOfType(lastCallbackStatement, "ReturnStatement") && lastCallbackStatement.argument) {
      cleanupArgument = lastCallbackStatement.argument;
    }
  }
  const effectInvokedFunctions = collectEffectOwnedResourceCallbackFunctions(callback, context);
  const returnedCall = isNodeOfType(cleanupArgument, "CallExpression") ? cleanupArgument : null;

  walkAst(callback, (child: EsTreeNode) => {
    if (child !== callback && isFunctionLike(child)) {
      if (child === cleanupArgument) return false;
      if (!effectInvokedFunctions.has(child) && !isSynchronousIteratorCallback(child)) return false;
      if (
        child.generator &&
        returnedCall &&
        resolveExactLocalFunction(returnedCall.callee, context.scopes) === child &&
        isExclusivelyFocusEffectCallback(callback, context) &&
        getFunctionBindingSymbols(child, context.scopes).every(
          (symbol) =>
            hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes) &&
            symbol.references.every((reference) => reference.identifier === returnedCall.callee),
        )
      )
        return false;
    }

    if (isSocketConstruction(child)) {
      usages.push({
        kind: "socket",
        node: child,
        resourceName: isNodeOfType(child.callee, "Identifier") ? child.callee.name : "WebSocket",
        handleKey: findAssignedResourceKey(child, context, true),
        receiverKey: null,
        registrationVerbName: null,
        eventKey: null,
        handlerKey: null,
      });
      return;
    }

    if (!isNodeOfType(child, "CallExpression")) return;

    const timerCalleeName = getNativeTimerCallee(child.callee, context.scopes)?.name;
    if (timerCalleeName !== undefined) {
      if (
        timerCalleeName === "setTimeout" &&
        (isDeferredTeardownTimer(child) || isShortInertRefTimer(child, context))
      ) {
        return;
      }
      usages.push({
        kind: "timer",
        node: child,
        resourceName: timerCalleeName,
        handleKey: findAssignedResourceKey(child, context, true),
        receiverKey: null,
        registrationVerbName: timerCalleeName,
        eventKey: null,
        handlerKey: null,
      });
      return;
    }

    const subscribeOrObserveMethodName = getPotentialSubscriptionMethod(child, context, callback);
    if (subscribeOrObserveMethodName !== null) {
      const registrationDetails = getCallRegistrationDetails(child, context);
      usages.push({
        kind: "subscribe",
        node: child,
        resourceName: subscribeOrObserveMethodName,
        handleKey:
          (subscribeOrObserveMethodName === "on"
            ? findFluentChannelSubscriptionHandleKey(child, context)
            : null) ?? findAssignedResourceKey(child, context, true),
        ...registrationDetails,
      });
    }
  });
  return usages.filter((usage) => isNodeReachableWithinFunction(usage.node, context));
};

const doMatchingNodesCoverEveryPathAfterUsage = (
  usageNode: EsTreeNode,
  matchingNodes: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  let pathAnchor = usageNode;
  let pathOwner = findEnclosingFunction(pathAnchor);
  while (pathOwner && isSynchronousIteratorCallback(pathOwner)) {
    if (
      matchingNodes.length > 0 &&
      matchingNodes.every(
        (matchingNode) => context.cfg.enclosingFunction(matchingNode) === pathOwner,
      )
    ) {
      break;
    }
    const iteratorCall = pathOwner.parent;
    if (!isNodeOfType(iteratorCall, "CallExpression")) break;
    pathAnchor = iteratorCall;
    pathOwner = findEnclosingFunction(pathAnchor);
  }
  return doNodesCoverEveryPathAfterNode(pathAnchor, matchingNodes, context, usageNode);
};

// A resource registered and then released SYNCHRONOUSLY later in the same
// effect body (`const socket = new WebSocket(url); …; socket.close();`,
// `observer.observe(el); measure(); observer.disconnect();`) never outlives
// the effect run, so it needs no cleanup return. Only statement-level
// releases count (a `.close()` inside a nested callback runs later, if
// ever), and only releases positioned AFTER the registration — a
// release-then-register pair (`emitter.off(...); emitter.on(...)`,
// debounce-style `clearTimeout(...); setTimeout(...)`) still leaks the
// trailing registration.
const removeSynchronouslyReleasedUsages = (
  callback: EsTreeNode,
  usages: SubscribeLikeUsage[],
  context: RuleContext,
): SubscribeLikeUsage[] => {
  if (!isFunctionLike(callback)) {
    return usages;
  }
  if (!isNodeOfType(callback.body, "BlockStatement")) return usages;
  const releaseCalls: EsTreeNode[] = [];
  walkInsideStatementBlocks(callback.body, (child: EsTreeNode) => {
    const callNode = isNodeOfType(child, "ChainExpression") ? child.expression : child;
    if (!isNodeOfType(callNode, "CallExpression")) return;
    releaseCalls.push(child);
  });
  if (releaseCalls.length === 0) return usages;
  return usages.filter((usage) => {
    const usageStart = getRangeStart(usage.node);
    if (usageStart === null) return true;
    const matchingReleaseCalls = releaseCalls.filter((releaseCall) => {
      const releaseStart = getRangeStart(releaseCall);
      return (
        releaseStart !== null &&
        releaseStart > usageStart &&
        doesReleaseCallMatchUsage(releaseCall, usage, context)
      );
    });
    return (
      !doMatchingNodesCoverEveryPathAfterUsage(usage.node, matchingReleaseCalls, context) ||
      (hasLocalCallableSubscriptionResult(usage, context) &&
        !doUnknownCallsPreserveRelease(callback, usage, matchingReleaseCalls, context, true))
    );
  });
};

const doUnknownCallsPreserveRelease = (
  owner: EsTreeNode,
  usage: SubscribeLikeUsage,
  releaseNodes: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
  startsAfterAllocation = false,
  visitedFunctions: ReadonlySet<EsTreeNode> = new Set(),
): boolean => {
  if (!isFunctionLike(owner)) return false;
  const allocationOwner = findEnclosingFunction(usage.node);
  const relatedUsages = [
    ...findSubscribeLikeUsages(owner, context),
    ...(allocationOwner && allocationOwner !== owner
      ? findSubscribeLikeUsages(allocationOwner, context)
      : []),
  ].filter((relatedUsage) => isKnownCallableSubscriptionResult(relatedUsage, context));
  let preservesRelease = true;
  walkAst(owner.body, (child) => {
    if (!preservesRelease || (child !== owner.body && isFunctionLike(child))) return false;
    if (!isNodeOfType(child, "CallExpression") && !isNodeOfType(child, "NewExpression")) return;
    if (startsAfterAllocation && getNodeStartIndex(child) < getNodeEndIndex(usage.node)) return;
    if (
      relatedUsages.some(
        (relatedUsage) =>
          relatedUsage.node === child ||
          doesNodeOrCalledHelperReleaseUsage(
            child,
            relatedUsage,
            context,
            new Set(visitedFunctions),
          ),
      ) ||
      doMatchingNodesCoverEveryPathBeforeUsage(child, releaseNodes, owner, context)
    )
      return;
    let ancestor = child.parent;
    while (ancestor && ancestor !== owner) {
      if (
        isNodeOfType(ancestor, "TryStatement") &&
        ancestor.finalizer &&
        !isAstDescendant(child, ancestor.finalizer)
      ) {
        const finalizer = ancestor.finalizer;
        const finalizerEntry = isNodeOfType(finalizer, "BlockStatement") ? finalizer.body[0] : null;
        const finalizerReleases = releaseNodes.filter((releaseNode) =>
          isAstDescendant(releaseNode, finalizer),
        );
        if (
          finalizerEntry &&
          doNodesCoverEveryPathAfterNode(finalizerEntry, finalizerReleases, context)
        )
          return;
      }
      if (
        isNodeOfType(ancestor, "TryStatement") &&
        ancestor.handler &&
        isAstDescendant(child, ancestor.block) &&
        doNodesCoverEveryPathAfterNode(ancestor.handler.body, releaseNodes, context)
      )
        return;
      ancestor = ancestor.parent;
    }
    preservesRelease = false;
  });
  return preservesRelease;
};

const catchLocalCleanupCompletion = (
  pending: LocalCleanupCompletion,
  caught: LocalCleanupCompletion,
): LocalCleanupCompletion => ({
  normal: pending.normal || caught.normal,
  cleanup: pending.cleanup || caught.cleanup,
  other: pending.other || caught.other,
  throwing: caught.throwing,
});

const finalizeLocalCleanupCompletion = (
  pending: LocalCleanupCompletion,
  finalizer: LocalCleanupCompletion,
): LocalCleanupCompletion => ({
  normal: pending.normal && finalizer.normal,
  cleanup: finalizer.cleanup || (finalizer.normal && pending.cleanup),
  other: finalizer.other || (finalizer.normal && pending.other),
  throwing: finalizer.throwing || (finalizer.normal && pending.throwing),
});

const analyzeLocalCleanupCompletion = (
  statement: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  visitedFunctions: ReadonlySet<EsTreeNode>,
): LocalCleanupCompletion => {
  const normal: LocalCleanupCompletion = {
    normal: true,
    cleanup: false,
    other: false,
    throwing: false,
  };
  if (isNodeOfType(statement, "BlockStatement")) {
    let completion = normal;
    for (const child of statement.body) {
      if (!completion.normal) break;
      const next = analyzeLocalCleanupCompletion(child, usage, context, visitedFunctions);
      completion = {
        normal: next.normal,
        cleanup: completion.cleanup || next.cleanup,
        other: completion.other || next.other,
        throwing: completion.throwing || next.throwing,
      };
    }
    return completion;
  }
  if (isNodeOfType(statement, "TryStatement")) {
    let completion = analyzeLocalCleanupCompletion(
      statement.block,
      usage,
      context,
      visitedFunctions,
    );
    if (completion.throwing && statement.handler) {
      const caught = analyzeLocalCleanupCompletion(
        statement.handler.body,
        usage,
        context,
        visitedFunctions,
      );
      completion = catchLocalCleanupCompletion(completion, caught);
    }
    if (statement.finalizer) {
      const finalizerCompletion = analyzeLocalCleanupCompletion(
        statement.finalizer,
        usage,
        context,
        visitedFunctions,
      );
      completion = finalizeLocalCleanupCompletion(completion, finalizerCompletion);
    }
    return completion;
  }
  if (isNodeOfType(statement, "IfStatement")) {
    const staticTest = readStaticBoolean(stripParenExpression(statement.test));
    if (staticTest !== null) {
      const selected = staticTest ? statement.consequent : statement.alternate;
      return selected
        ? analyzeLocalCleanupCompletion(selected, usage, context, visitedFunctions)
        : normal;
    }
    const consequent = analyzeLocalCleanupCompletion(
      statement.consequent,
      usage,
      context,
      visitedFunctions,
    );
    const alternate = statement.alternate
      ? analyzeLocalCleanupCompletion(statement.alternate, usage, context, visitedFunctions)
      : normal;
    const test = analyzeLocalCleanupCompletion(statement.test, usage, context, visitedFunctions);
    return {
      normal: consequent.normal || alternate.normal,
      cleanup: consequent.cleanup || alternate.cleanup,
      other: consequent.other || alternate.other,
      throwing: test.throwing || consequent.throwing || alternate.throwing,
    };
  }
  let throwing = isNodeOfType(statement, "ThrowStatement");
  let unsupportedAbrupt = false;
  walkAst(statement, (child) => {
    if (isFunctionLike(child)) return false;
    if (
      (isNodeOfType(child, "CallExpression") || isNodeOfType(child, "NewExpression")) &&
      child !== usage.node &&
      !doesNodeOrCalledHelperReleaseUsage(child, usage, context, new Set(visitedFunctions))
    )
      throwing = true;
    if (
      child !== statement &&
      (isNodeOfType(child, "ReturnStatement") ||
        isNodeOfType(child, "BreakStatement") ||
        isNodeOfType(child, "ContinueStatement") ||
        isNodeOfType(child, "ThrowStatement"))
    )
      unsupportedAbrupt = true;
  });
  if (isNodeOfType(statement, "ReturnStatement")) {
    const value = statement.argument ? stripParenExpression(statement.argument) : null;
    const resolved = value ? resolveStableValue(value, context) : null;
    const cleanup = Boolean(
      value &&
      (doesStableIdentifierCallUsageDisposer(value, usage, context) ||
        (value === usage.node && isKnownCallableSubscriptionResult(usage, context)) ||
        doesBoundCleanupReleaseUsage(value, usage, context) ||
        (resolved &&
          isFunctionLike(resolved) &&
          doesCleanupFunctionReleaseUsage(
            resolved,
            usage,
            context,
            new Set(visitedFunctions),
            new Map(),
            true,
          ))),
    );
    return { normal: false, cleanup, other: !cleanup, throwing };
  }
  return {
    normal: !isNodeOfType(statement, "ThrowStatement"),
    cleanup: false,
    other: unsupportedAbrupt,
    throwing,
  };
};

const doesReturnProvideLocalCleanup = (
  statement: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  let completion = analyzeLocalCleanupCompletion(statement, usage, context, new Set());
  const owner = findEnclosingFunction(statement);
  let ancestor = statement.parent;
  while (ancestor && ancestor !== owner) {
    if (
      isNodeOfType(ancestor, "TryStatement") &&
      (!ancestor.finalizer || !isAstDescendant(statement, ancestor.finalizer))
    ) {
      if (completion.throwing && ancestor.handler && isAstDescendant(statement, ancestor.block)) {
        const caught = analyzeLocalCleanupCompletion(
          ancestor.handler.body,
          usage,
          context,
          new Set(),
        );
        completion = catchLocalCleanupCompletion(completion, caught);
      }
      if (ancestor.finalizer) {
        const finalizerCompletion = analyzeLocalCleanupCompletion(
          ancestor.finalizer,
          usage,
          context,
          new Set(),
        );
        completion = finalizeLocalCleanupCompletion(completion, finalizerCompletion);
      }
    }
    ancestor = ancestor.parent;
  }
  return completion.cleanup && !completion.normal && !completion.other && !completion.throwing;
};

const hasGuaranteedLocalReceiverAllocations = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(usage.node, "CallExpression")) return false;
  const callee = stripParenExpression(usage.node.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const receiver = stripParenExpression(callee.object);
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(receiver);
  const effectCallback = findEnclosingFunction(usage.node);
  if (!symbol || !effectCallback) return false;
  return symbol.references.every((reference) => {
    const member = findTransparentExpressionRoot(reference.identifier).parent;
    const memberRoot = member ? findTransparentExpressionRoot(member) : null;
    const invocation = memberRoot?.parent;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      !isNodeOfType(invocation, "CallExpression") ||
      invocation.callee !== memberRoot
    )
      return true;
    const owner = findEnclosingFunction(invocation);
    if (owner === effectCallback) return true;
    if (!owner || !isFunctionLike(owner) || owner.async || owner.generator) return false;
    const allocations = findSubscribeLikeUsages(owner, context).filter(
      (allocation) => allocation.node === invocation,
    );
    if (
      allocations.length !== 1 ||
      removeSynchronouslyReleasedUsages(owner, allocations, context).length !== 0
    )
      return false;
    const releases: EsTreeNode[] = [];
    walkAst(owner.body, (child) => {
      if (child !== owner.body && isFunctionLike(child)) return false;
      if (doesReleaseCallMatchUsage(child, allocations[0], context)) releases.push(child);
    });
    return doUnknownCallsPreserveRelease(owner, allocations[0], releases, context, true);
  });
};

const findForOfStatementForIteratorExpression = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): EsTreeNodeOfType<"ForOfStatement"> | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  const bindingDeclarator = symbol?.bindingIdentifier.parent;
  const bindingDeclaration = bindingDeclarator?.parent;
  const forOfStatement = bindingDeclaration?.parent;
  const isStableIteratorBinding =
    isNodeOfType(bindingDeclaration, "VariableDeclaration") &&
    symbol?.references.every(
      (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
    );
  return symbol &&
    isNodeOfType(bindingDeclarator, "VariableDeclarator") &&
    bindingDeclarator.id === symbol.bindingIdentifier &&
    isStableIteratorBinding &&
    bindingDeclaration.declarations.length === 1 &&
    isNodeOfType(forOfStatement, "ForOfStatement") &&
    forOfStatement.left === bindingDeclaration &&
    forOfStatement.await !== true
    ? forOfStatement
    : null;
};

const isAssignmentFormForOfIteratorReference = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): boolean => {
  if (!expression) return false;
  const unwrappedExpression = stripParenExpression(expression);
  const referencedSymbolIds = new Set<number>();
  walkAst(unwrappedExpression, (expressionChild: EsTreeNode) => {
    if (!isNodeOfType(expressionChild, "Identifier")) return;
    const symbol = context.scopes.symbolFor(expressionChild);
    if (symbol) referencedSymbolIds.add(symbol.id);
  });
  if (referencedSymbolIds.size === 0) return false;
  const assignsReferencedSymbol = (root: EsTreeNode, requireAssignmentTarget: boolean): boolean => {
    let didAssignReferencedSymbol = false;
    walkAst(root, (child: EsTreeNode) => {
      if (!isNodeOfType(child, "Identifier")) return;
      if (requireAssignmentTarget && !isWithinAssignmentTarget(child)) return;
      const childSymbol = context.scopes.symbolFor(child);
      if (childSymbol && referencedSymbolIds.has(childSymbol.id)) {
        didAssignReferencedSymbol = true;
        return false;
      }
    });
    return didAssignReferencedSymbol;
  };
  let currentNode = unwrappedExpression.parent;
  while (currentNode && !isFunctionLike(currentNode)) {
    if (isNodeOfType(currentNode, "ForOfStatement")) {
      const loopTarget = stripParenExpression(currentNode.left);
      if (
        !isNodeOfType(loopTarget, "VariableDeclaration") &&
        (assignsReferencedSymbol(loopTarget, false) ||
          assignsReferencedSymbol(currentNode.body, true))
      ) {
        return true;
      }
    }
    currentNode = currentNode.parent;
  }
  return false;
};

const isPrivatePlainConstIdentifier = (identifier: EsTreeNode, context: RuleContext): boolean => {
  if (!isNodeOfType(identifier, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(identifier);
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !isNodeOfType(symbol.declarationNode, "VariableDeclarator") ||
    symbol.declarationNode.id !== symbol.bindingIdentifier
  ) {
    return false;
  }
  return (
    !isNodeOfType(symbol.declarationNode.parent?.parent, "ExportNamedDeclaration") &&
    !isNodeOfType(symbol.declarationNode.parent?.parent, "ExportDefaultDeclaration")
  );
};

const hasOnlyReplayableCollectionReferences = (
  identifier: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds: Set<number>,
): boolean => {
  if (
    !isNodeOfType(identifier, "Identifier") ||
    !isPrivatePlainConstIdentifier(identifier, context)
  ) {
    return false;
  }
  const symbol = context.scopes.symbolFor(identifier);
  if (!symbol) return false;
  if (visitedSymbolIds.has(symbol.id)) return true;
  visitedSymbolIds.add(symbol.id);
  return symbol.references.every((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const parent = referenceRoot.parent;
    if (isNodeOfType(parent, "ForOfStatement") && parent.right === referenceRoot) return true;
    if (
      isNodeOfType(parent, "MemberExpression") &&
      parent.object === referenceRoot &&
      !parent.computed &&
      isNodeOfType(parent.property, "Identifier") &&
      parent.property.name === "push" &&
      isNodeOfType(parent.parent, "CallExpression") &&
      parent.parent.callee === parent
    ) {
      return true;
    }
    if (isNodeOfType(parent, "VariableDeclarator") && parent.init === referenceRoot) {
      const declaration = parent.parent;
      return isNodeOfType(parent.id, "Identifier") &&
        isNodeOfType(declaration, "VariableDeclaration") &&
        declaration.kind === "const"
        ? hasOnlyReplayableCollectionReferences(parent.id, context, visitedSymbolIds)
        : false;
    }
    return false;
  });
};

const resolveReplayableIteratorCollectionKeyUncached = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (
    !isNodeOfType(unwrappedExpression, "Identifier") ||
    !isPrivatePlainConstIdentifier(unwrappedExpression, context)
  ) {
    return null;
  }
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return null;
  visitedSymbolIds.add(symbol.id);
  const initializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
  const isReplayableArrayCollection = (collection: EsTreeNode | null): boolean => {
    if (!collection) return false;
    const unwrappedCollection = stripParenExpression(collection);
    if (isNodeOfType(unwrappedCollection, "ConditionalExpression")) {
      return (
        isReplayableArrayCollection(unwrappedCollection.consequent) &&
        isReplayableArrayCollection(unwrappedCollection.alternate)
      );
    }
    if (isNodeOfType(unwrappedCollection, "ArrayExpression")) return true;
    if (!isNodeOfType(unwrappedCollection, "CallExpression")) return false;
    const callee = stripParenExpression(unwrappedCollection.callee);
    return Boolean(
      isNodeOfType(callee, "MemberExpression") &&
      !callee.computed &&
      isNodeOfType(callee.property, "Identifier") &&
      callee.property.name === "filter" &&
      isReplayableArrayCollection(callee.object),
    );
  };
  if (isReplayableArrayCollection(initializer)) {
    return hasOnlyReplayableCollectionReferences(symbol.bindingIdentifier, context, new Set())
      ? `symbol:${symbol.id}`
      : null;
  }
  if (!isNodeOfType(initializer, "Identifier")) return null;
  return resolveReplayableIteratorCollectionKeyUncached(initializer, context, visitedSymbolIds);
};

const resolveReplayableIteratorCollectionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol) return null;
  let contextCache = REPLAYABLE_ITERATOR_COLLECTION_CACHE.get(context);
  if (!contextCache) {
    contextCache = new Map();
    REPLAYABLE_ITERATOR_COLLECTION_CACHE.set(context, contextCache);
  }
  if (contextCache.has(symbol.id)) return contextCache.get(symbol.id) ?? null;
  const collectionKey = resolveReplayableIteratorCollectionKeyUncached(expression, context);
  contextCache.set(symbol.id, collectionKey);
  return collectionKey;
};

const resolveClosedDefaultEventList = (
  symbol: SymbolDescriptor,
  context: RuleContext,
): EsTreeNodeOfType<"Identifier"> | null => {
  const parameter = symbol.bindingIdentifier.parent;
  if (
    symbol.kind !== "parameter" ||
    !isNodeOfType(parameter, "AssignmentPattern") ||
    parameter.left !== symbol.bindingIdentifier ||
    !isNodeOfType(parameter.right, "Identifier")
  ) {
    return null;
  }
  const owner = parameter.parent;
  const program = context.scopes.rootScope.node;
  if (
    !isFunctionLike(owner) ||
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module"
  ) {
    return null;
  }
  const parameterIndex = owner.params.findIndex(
    (candidate) => isNodeOfType(candidate, "AssignmentPattern") && candidate === parameter,
  );
  const exported = getFunctionExportNames(program, owner).length > 0;
  const selectedSourceRoute =
    exported &&
    isNodeOfType(owner, "FunctionDeclaration") &&
    parameterIndex >= 0 &&
    hasViteDefaultCallSourceProof(context, owner, parameterIndex);
  if (exported && !selectedSourceRoute) return null;
  const [binding, ...otherBindings] = getFunctionBindingSymbols(owner, context.scopes);
  const selfBinding =
    binding &&
    context.scopes
      .ownScopeFor(owner)
      ?.symbols.find((candidate) => candidate.bindingIdentifier === binding.bindingIdentifier);
  if (
    parameterIndex < 0 ||
    !binding ||
    otherBindings.length > 0 ||
    (selfBinding !== undefined && selfBinding.references.length > 0) ||
    !["function", "const"].includes(binding.kind) ||
    (!selectedSourceRoute && binding.references.length === 0) ||
    !hasCompleteSymbolReferences(binding, program, context.scopes) ||
    !hasCompleteSymbolReferences(symbol, program, context.scopes) ||
    !binding.references.every((reference) => {
      const identifier = findTransparentExpressionRoot(reference.identifier);
      const call = identifier.parent;
      if (
        reference.flag !== "read" ||
        !isNodeOfType(call, "CallExpression") ||
        call.callee !== identifier ||
        call.arguments.some((argument) => isNodeOfType(argument, "SpreadElement"))
      ) {
        return false;
      }
      if (call.arguments.length <= parameterIndex) return true;
      if (exported || call.arguments.length !== parameterIndex + 1) return false;
      const argument = call.arguments[parameterIndex];
      if (!argument) return false;
      const value = stripParenExpression(argument);
      return (
        isLiteralVoidExpression(value) ||
        (isNodeOfType(value, "Identifier") &&
          value.name === "undefined" &&
          context.scopes.isGlobalReference(value))
      );
    })
  ) {
    return null;
  }
  const initial = parameter.right;
  const source = context.scopes.symbolFor(initial);
  if (
    !source ||
    !isPrivatePlainConstIdentifier(initial, context) ||
    !hasCompleteSymbolReferences(source, program, context.scopes) ||
    source.references.length !== 1 ||
    source.references[0]?.identifier !== initial ||
    !symbol.references.every((reference) => {
      if (reference.flag !== "read") return false;
      const read = findTransparentExpressionRoot(reference.identifier);
      const parent = read.parent;
      if (isNodeOfType(parent, "ForOfStatement") && parent.right === read) return true;
      const hook = parent?.parent;
      return (
        isNodeOfType(parent, "ArrayExpression") &&
        isNodeOfType(hook, "CallExpression") &&
        hook.arguments[1] === parent &&
        isReactApiCall(hook, "useEffect", context.scopes, {
          resolveNamedAliases: true,
          allowUnboundBareCalls: selectedSourceRoute,
        })
      );
    })
  ) {
    return null;
  }
  let hasUnmodeledEvaluation = false;
  walkAst(program, (node) => {
    if (hasUnmodeledEvaluation) return false;
    if (
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "Identifier") && node.name === "eval")
    ) {
      hasUnmodeledEvaluation = true;
      return false;
    }
  });
  return hasUnmodeledEvaluation ||
    hasUnsafeArrayIterationIntrinsics(program, context.scopes) ||
    !hasUnmodifiedGlobalDomListeners(context.scopes, true)
    ? null
    : initial;
};

const resolvePrimitiveReplayableIteratorCollectionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return null;
  if (symbol.kind === "import") {
    return isPrivateImportedPrimitiveIterable(unwrappedExpression, context)
      ? `symbol:${symbol.id}`
      : null;
  }
  if (symbol.kind === "parameter") {
    const selectedDefault = resolveClosedDefaultEventList(symbol, context);
    if (!selectedDefault) return null;
    const selectedSymbol = context.scopes.symbolFor(selectedDefault);
    const originalInitializer = selectedSymbol?.initializer;
    if (
      !selectedSymbol ||
      !isNodeOfType(originalInitializer, "ArrayExpression") ||
      !originalInitializer.elements.every(
        (element) => isNodeOfType(element, "Literal") && typeof element.value === "string",
      )
    ) {
      return null;
    }
    return `symbol:${selectedSymbol.id}`;
  }
  if (!isPrivatePlainConstIdentifier(unwrappedExpression, context)) return null;
  visitedSymbolIds.add(symbol.id);
  const initializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
  const isPrimitiveArrayCollection = (collection: EsTreeNode | null): boolean => {
    if (!collection) return false;
    const unwrappedCollection = stripParenExpression(collection);
    if (isNodeOfType(unwrappedCollection, "ConditionalExpression")) {
      return (
        isPrimitiveArrayCollection(unwrappedCollection.consequent) &&
        isPrimitiveArrayCollection(unwrappedCollection.alternate)
      );
    }
    return (
      isNodeOfType(unwrappedCollection, "ArrayExpression") &&
      unwrappedCollection.elements.every(
        (element) =>
          element === null ||
          (isNodeOfType(element, "Literal") &&
            (element.value === null ||
              typeof element.value === "boolean" ||
              typeof element.value === "number" ||
              typeof element.value === "string")),
      )
    );
  };
  if (isPrimitiveArrayCollection(initializer)) {
    return hasOnlyReplayableCollectionReferences(symbol.bindingIdentifier, context, new Set())
      ? `symbol:${symbol.id}`
      : null;
  }
  return isNodeOfType(initializer, "Identifier")
    ? resolvePrimitiveReplayableIteratorCollectionKey(initializer, context, visitedSymbolIds)
    : null;
};

const resolveIteratorCollectionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const forOfStatement = findForOfStatementForIteratorExpression(unwrappedExpression, context);
  if (forOfStatement) {
    return resolvePrimitiveReplayableIteratorCollectionKey(forOfStatement.right, context);
  }
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol || symbol.kind !== "parameter") return null;
  let callbackNode: EsTreeNode | null | undefined = symbol.bindingIdentifier.parent;
  while (callbackNode && !isFunctionLike(callbackNode)) callbackNode = callbackNode.parent;
  if (!callbackNode || !isFunctionLike(callbackNode)) return null;
  const callNode = callbackNode.parent;
  if (!isNodeOfType(callNode, "CallExpression")) return null;
  const callee = stripParenExpression(callNode.callee);
  if (
    isNodeOfType(callee, "MemberExpression") &&
    !callee.computed &&
    isNodeOfType(callee.property, "Identifier")
  ) {
    if (
      isNodeOfType(callee.object, "Identifier") &&
      callee.object.name === "Array" &&
      callee.property.name === "from" &&
      callNode.arguments?.[1] === callbackNode
    ) {
      return resolveExpressionKey(callNode.arguments[0], context);
    }
    if (callNode.arguments?.[0] === callbackNode) {
      return resolveExpressionKey(callee.object, context);
    }
  }
  return null;
};

const resolveCleanupIteratorCollectionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null => {
  const forOfStatement = findForOfStatementForIteratorExpression(expression, context);
  return forOfStatement
    ? resolveExpressionKey(forOfStatement.right, context)
    : resolveIteratorCollectionKey(expression, context);
};

const setCollectionMutationLimit = (
  mutationLimits: Map<string, number>,
  collectionKey: string | null,
  maximumRelevantStart: number,
): void => {
  if (collectionKey === null) return;
  const existingMutationLimit = mutationLimits.get(collectionKey);
  if (existingMutationLimit === undefined || existingMutationLimit < maximumRelevantStart) {
    mutationLimits.set(collectionKey, maximumRelevantStart);
  }
};

const resolveExhaustiveCollectionReplayMutationLimits = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
  maximumRelevantStart: number = Number.POSITIVE_INFINITY,
  visitedSymbolIds: Set<number> = new Set(),
): ReadonlyMap<string, number> => {
  const mutationLimits = new Map<string, number>();
  if (!expression) return mutationLimits;
  const unwrappedExpression = stripParenExpression(expression);
  const expressionKey = resolveExpressionKey(unwrappedExpression, context);
  setCollectionMutationLimit(mutationLimits, expressionKey, maximumRelevantStart);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) {
    return mutationLimits;
  }
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (
    !symbol ||
    visitedSymbolIds.has(symbol.id) ||
    !isPrivatePlainConstIdentifier(unwrappedExpression, context)
  ) {
    return mutationLimits;
  }
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  const initializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
  let copiedCollection: EsTreeNode | null = null;
  let copiedCollectionMaximumRelevantStart = maximumRelevantStart;
  if (isNodeOfType(initializer, "Identifier")) {
    copiedCollection = initializer;
  } else if (isNodeOfType(initializer, "ArrayExpression")) {
    const elements = initializer.elements ?? [];
    const onlyElement = elements[0];
    if (elements.length === 1 && onlyElement && isNodeOfType(onlyElement, "SpreadElement")) {
      copiedCollection = onlyElement.argument;
      copiedCollectionMaximumRelevantStart = Math.min(
        maximumRelevantStart,
        getRangeStart(initializer) ?? Number.POSITIVE_INFINITY,
      );
    }
  } else if (isNodeOfType(initializer, "CallExpression")) {
    const copyCallee = stripParenExpression(initializer.callee);
    if (
      isNodeOfType(copyCallee, "MemberExpression") &&
      !copyCallee.computed &&
      isNodeOfType(copyCallee.property, "Identifier")
    ) {
      const copyMethodName = copyCallee.property.name;
      const isArrayFrom =
        isNodeOfType(copyCallee.object, "Identifier") &&
        copyCallee.object.name === "Array" &&
        context.scopes.isGlobalReference(copyCallee.object) &&
        copyMethodName === "from" &&
        initializer.arguments.length === 1;
      const isReceiverCopy =
        ((copyMethodName === "slice" || copyMethodName === "concat") &&
          initializer.arguments.length === 0) ||
        copyMethodName === "toReversed" ||
        copyMethodName === "toSorted";
      if (isArrayFrom) {
        const sourceArgument = initializer.arguments[0];
        copiedCollection = isAstNode(sourceArgument) ? sourceArgument : null;
      } else if (isReceiverCopy) {
        copiedCollection = copyCallee.object;
      }
      if (copiedCollection) {
        copiedCollectionMaximumRelevantStart = Math.min(
          maximumRelevantStart,
          getRangeStart(initializer) ?? Number.POSITIVE_INFINITY,
        );
      }
    }
  }
  if (!copiedCollection) return mutationLimits;
  for (const [replayKey, mutationLimit] of resolveExhaustiveCollectionReplayMutationLimits(
    copiedCollection,
    context,
    copiedCollectionMaximumRelevantStart,
    nextVisitedSymbolIds,
  )) {
    setCollectionMutationLimit(mutationLimits, replayKey, mutationLimit);
  }
  return mutationLimits;
};

const resolveCleanupIteratorCollectionMutationLimits = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): ReadonlyMap<string, number> => {
  const forOfStatement = findForOfStatementForIteratorExpression(expression, context);
  if (forOfStatement) {
    return resolveExhaustiveCollectionReplayMutationLimits(forOfStatement.right, context);
  }
  const unwrappedExpression = expression ? stripParenExpression(expression) : null;
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return new Map();
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol || symbol.kind !== "parameter") return new Map();
  let callbackNode: EsTreeNode | null | undefined = symbol.bindingIdentifier.parent;
  while (callbackNode && !isFunctionLike(callbackNode)) callbackNode = callbackNode.parent;
  const callNode = callbackNode?.parent;
  const callee = isNodeOfType(callNode, "CallExpression")
    ? stripParenExpression(callNode.callee)
    : null;
  return isNodeOfType(callee, "MemberExpression")
    ? resolveExhaustiveCollectionReplayMutationLimits(callee.object, context)
    : new Map();
};

const doesCleanupIteratorMatchUsageCollection = (
  expression: EsTreeNode | null | undefined,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const usageCollectionKey = findContainingCollectionKey(usage.node, context);
  return (
    usageCollectionKey !== null &&
    resolveCleanupIteratorCollectionMutationLimits(expression, context).has(usageCollectionKey)
  );
};

const resolveReceiverIteratorCollectionKey = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): string | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const forOfStatement = findForOfStatementForIteratorExpression(unwrappedExpression, context);
  const collectionExpression = forOfStatement?.right;
  if (!collectionExpression) return null;
  return resolveReplayableIteratorCollectionKey(collectionExpression, context);
};

const isStableLoopReceiver = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): boolean => {
  if (!expression) return false;
  const unwrappedExpression = stripParenExpression(expression);
  return (
    isNodeOfType(unwrappedExpression, "Identifier") &&
    (unwrappedExpression.name === "document" || unwrappedExpression.name === "window") &&
    context.scopes.isGlobalReference(unwrappedExpression)
  );
};

const resolveStableLoopHandlerSymbolId = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): number | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (
    !symbol ||
    (symbol.kind !== "const" && symbol.kind !== "function" && symbol.kind !== "parameter") ||
    !symbol.references.every(
      (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
    )
  ) {
    return null;
  }
  return symbol.id;
};

const doesLoopJumpExitForOfIteration = (
  jumpStatement: EsTreeNode,
  forOfStatement: EsTreeNodeOfType<"ForOfStatement">,
): boolean => {
  if (
    !isNodeOfType(jumpStatement, "BreakStatement") &&
    !isNodeOfType(jumpStatement, "ContinueStatement")
  ) {
    return false;
  }
  if (jumpStatement.label) {
    let ancestor = jumpStatement.parent;
    while (ancestor) {
      if (
        isNodeOfType(ancestor, "LabeledStatement") &&
        ancestor.label.name === jumpStatement.label.name
      ) {
        return isAstDescendant(forOfStatement, ancestor.body);
      }
      ancestor = ancestor.parent;
    }
    return false;
  }
  let ancestor = jumpStatement.parent;
  while (ancestor) {
    const isLoop =
      isNodeOfType(ancestor, "ForStatement") ||
      isNodeOfType(ancestor, "ForInStatement") ||
      isNodeOfType(ancestor, "ForOfStatement") ||
      isNodeOfType(ancestor, "WhileStatement") ||
      isNodeOfType(ancestor, "DoWhileStatement");
    if (isLoop) return ancestor === forOfStatement;
    if (
      isNodeOfType(jumpStatement, "BreakStatement") &&
      isNodeOfType(ancestor, "SwitchStatement")
    ) {
      return false;
    }
    ancestor = ancestor.parent;
  }
  return false;
};

const isDirectExhaustiveForOfAnchor = (
  anchorStatement: EsTreeNode,
  forOfStatement: EsTreeNodeOfType<"ForOfStatement">,
  context: RuleContext,
): boolean => {
  const isDirectLoopBodyStatement = isNodeOfType(forOfStatement.body, "BlockStatement")
    ? anchorStatement.parent === forOfStatement.body
    : anchorStatement === forOfStatement.body;
  if (!isDirectLoopBodyStatement) return false;
  const cleanupOwnerFunction = findEnclosingFunction(anchorStatement);
  let hasTerminatingLoopExit = false;
  let hasContinueBeforeRelease = false;
  walkAst(forOfStatement.body, (child: EsTreeNode) => {
    if (hasTerminatingLoopExit || hasContinueBeforeRelease) return false;
    if (child !== forOfStatement.body && isFunctionLike(child)) return false;
    if (isNodeOfType(child, "ReturnStatement")) {
      hasTerminatingLoopExit = true;
      return false;
    }
    if (
      isNodeOfType(child, "ThrowStatement") &&
      (!cleanupOwnerFunction ||
        !canNodeReachLaterNodeWithinFunction(child, anchorStatement, cleanupOwnerFunction, context))
    ) {
      hasTerminatingLoopExit = true;
      return false;
    }
    if (
      isNodeOfType(child, "BreakStatement") &&
      doesLoopJumpExitForOfIteration(child, forOfStatement)
    ) {
      hasTerminatingLoopExit = true;
      return false;
    }
    if (
      isNodeOfType(child, "ContinueStatement") &&
      doesLoopJumpExitForOfIteration(child, forOfStatement) &&
      (getRangeStart(child) ?? -1) < (getRangeStart(anchorStatement) ?? 0)
    ) {
      hasContinueBeforeRelease = true;
      return false;
    }
  });
  return !hasTerminatingLoopExit && !hasContinueBeforeRelease;
};

const isDirectExhaustiveForOfRelease = (
  releaseNode: EsTreeNode,
  forOfStatement: EsTreeNodeOfType<"ForOfStatement">,
  context: RuleContext,
): boolean => {
  const releaseRoot = findTransparentExpressionRoot(releaseNode);
  const releaseStatement = releaseRoot.parent;
  return Boolean(
    isNodeOfType(releaseStatement, "ExpressionStatement") &&
    isDirectExhaustiveForOfAnchor(releaseStatement, forOfStatement, context),
  );
};

const findExhaustiveForOfReplayAnchor = (
  releaseNode: EsTreeNode,
  requiredCollectionKeys: ReadonlySet<string>,
  context: RuleContext,
): EsTreeNode | null => {
  const releaseRoot = findTransparentExpressionRoot(releaseNode);
  let anchorStatement: EsTreeNode | null = isNodeOfType(releaseRoot.parent, "ExpressionStatement")
    ? releaseRoot.parent
    : null;
  if (!anchorStatement) return null;
  const replayedCollectionKeys = new Set<string>();
  let ancestor = anchorStatement.parent;
  while (ancestor && !isFunctionLike(ancestor)) {
    if (isNodeOfType(ancestor, "ForOfStatement")) {
      if (!isDirectExhaustiveForOfAnchor(anchorStatement, ancestor, context)) return null;
      const collectionKey = resolveExpressionKey(ancestor.right, context);
      if (collectionKey) replayedCollectionKeys.add(collectionKey);
      anchorStatement = ancestor;
    }
    ancestor = ancestor.parent;
  }
  return [...requiredCollectionKeys].every((collectionKey) =>
    replayedCollectionKeys.has(collectionKey),
  )
    ? anchorStatement
    : null;
};

const doesExhaustiveForOfNestReplayCollections = (
  releaseNode: EsTreeNode,
  requiredCollectionKeys: ReadonlySet<string>,
  context: RuleContext,
): boolean =>
  findExhaustiveForOfReplayAnchor(releaseNode, requiredCollectionKeys, context) !== null;

const findCollectionMappingCall = (callbackNode: EsTreeNode): EsTreeNode | null => {
  if (
    (!isNodeOfType(callbackNode, "ArrowFunctionExpression") &&
      !isNodeOfType(callbackNode, "FunctionExpression")) ||
    callbackNode.async ||
    callbackNode.generator
  ) {
    return null;
  }
  const callNode = callbackNode.parent;
  if (!isNodeOfType(callNode, "CallExpression")) return null;
  const callee = stripParenExpression(callNode.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier")
  ) {
    return null;
  }
  if (
    isNodeOfType(callee.object, "Identifier") &&
    callee.object.name === "Array" &&
    callee.property.name === "from" &&
    callNode.arguments?.[1] === callbackNode
  ) {
    return callNode;
  }
  return callee.property.name === "map" && callNode.arguments?.[0] === callbackNode
    ? callNode
    : null;
};

const findMappedResourceCollectionKey = (
  resourceNode: EsTreeNode,
  context: RuleContext,
): string | null => {
  const callbackNode = findEnclosingFunction(resourceNode);
  if (
    !callbackNode ||
    (!isNodeOfType(callbackNode, "ArrowFunctionExpression") &&
      !isNodeOfType(callbackNode, "FunctionExpression"))
  ) {
    return null;
  }
  const mappingCall = findCollectionMappingCall(callbackNode);
  if (!mappingCall) return null;

  if (isNodeOfType(callbackNode.body, "BlockStatement")) {
    const resourceRoot = findTransparentExpressionRoot(resourceNode);
    const resourceDeclarator = resourceRoot.parent;
    const resourceDeclaration = resourceDeclarator?.parent;
    if (
      !isNodeOfType(resourceDeclarator, "VariableDeclarator") ||
      resourceDeclarator.init !== resourceRoot ||
      !isNodeOfType(resourceDeclarator.id, "Identifier") ||
      !isNodeOfType(resourceDeclaration, "VariableDeclaration") ||
      resourceDeclaration.kind !== "const" ||
      resourceDeclaration.parent !== callbackNode.body
    ) {
      return null;
    }

    const returnStatements: EsTreeNode[] = [];
    walkAst(callbackNode.body, (child: EsTreeNode) => {
      if (child !== callbackNode.body && isFunctionLike(child)) return false;
      if (isNodeOfType(child, "ReturnStatement")) returnStatements.push(child);
    });
    const returnStatement = returnStatements[0];
    const callbackStatements = callbackNode.body.body ?? [];
    const returnedIdentifier =
      isNodeOfType(returnStatement, "ReturnStatement") && returnStatement.argument
        ? stripParenExpression(returnStatement.argument)
        : null;
    const resourceSymbol = context.scopes.symbolFor(resourceDeclarator.id);
    if (
      returnStatements.length !== 1 ||
      callbackStatements[callbackStatements.length - 1] !== returnStatement ||
      !isNodeOfType(returnedIdentifier, "Identifier") ||
      !resourceSymbol ||
      context.scopes.symbolFor(returnedIdentifier)?.id !== resourceSymbol.id ||
      !doMatchingNodesCoverEveryPathAfterUsage(resourceNode, [returnStatement], context)
    ) {
      return null;
    }
  } else if (findTransparentExpressionRoot(resourceNode) !== callbackNode.body) {
    return null;
  }

  const mappingRoot = findTransparentExpressionRoot(mappingCall);
  const collectionDeclarator = mappingRoot.parent;
  return isNodeOfType(collectionDeclarator, "VariableDeclarator") &&
    collectionDeclarator.init === mappingRoot
    ? resolveExpressionKey(collectionDeclarator.id, context)
    : null;
};

const resolveDirectResourcePushCollectionSymbol = (
  resourceNode: EsTreeNode,
  context: RuleContext,
): SymbolDescriptor | null => {
  const resourceRoot = findTransparentExpressionRoot(resourceNode);
  const pushCall = resourceRoot.parent;
  const pushCallee = isNodeOfType(pushCall, "CallExpression")
    ? stripParenExpression(pushCall.callee)
    : null;
  if (
    !isNodeOfType(pushCall, "CallExpression") ||
    !pushCall.arguments.some((argument) => argument === resourceRoot) ||
    !isNodeOfType(pushCallee, "MemberExpression") ||
    pushCallee.computed ||
    !isNodeOfType(pushCallee.object, "Identifier") ||
    !isNodeOfType(pushCallee.property, "Identifier") ||
    pushCallee.property.name !== "push" ||
    !isPrivatePlainConstIdentifier(pushCallee.object, context)
  ) {
    return null;
  }
  const collectionSymbol = context.scopes.symbolFor(pushCallee.object);
  const initializer = collectionSymbol?.initializer
    ? stripParenExpression(collectionSymbol.initializer)
    : null;
  return collectionSymbol && isNodeOfType(initializer, "ArrayExpression") ? collectionSymbol : null;
};

const findContainingCollectionKey = (
  resourceNode: EsTreeNode,
  context: RuleContext,
): string | null => {
  const pushedCollectionSymbol = resolveDirectResourcePushCollectionSymbol(resourceNode, context);
  if (pushedCollectionSymbol) return `symbol:${pushedCollectionSymbol.id}`;
  const mappedCollectionKey = findMappedResourceCollectionKey(resourceNode, context);
  if (mappedCollectionKey !== null) return mappedCollectionKey;
  let currentNode = resourceNode;
  let parentNode = currentNode.parent;
  while (parentNode) {
    if (isFunctionLike(parentNode)) return null;
    if (isNodeOfType(parentNode, "VariableDeclarator") && parentNode.init === currentNode) {
      return resolveExpressionKey(parentNode.id, context);
    }
    currentNode = parentNode;
    parentNode = currentNode.parent;
  }
  return null;
};

const findPushedResourceCollectionKey = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): string | null => {
  if (!isNodeOfType(usage.node, "CallExpression")) return null;
  const registrationCallee = stripParenExpression(usage.node.callee);
  if (!isNodeOfType(registrationCallee, "MemberExpression") || registrationCallee.computed) {
    return null;
  }
  const resourceIdentifier = stripParenExpression(registrationCallee.object);
  if (!isPrivatePlainConstIdentifier(resourceIdentifier, context)) return null;
  const resourceSymbol = context.scopes.symbolFor(resourceIdentifier);
  if (!resourceSymbol) return null;

  const pushCalls = resourceSymbol.references.flatMap((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const callNode = referenceRoot.parent;
    if (
      !isNodeOfType(callNode, "CallExpression") ||
      !callNode.arguments?.some((argument) => argument === referenceRoot)
    ) {
      return [];
    }
    const pushCallee = stripParenExpression(callNode.callee);
    return isNodeOfType(pushCallee, "MemberExpression") &&
      !pushCallee.computed &&
      isNodeOfType(pushCallee.object, "Identifier") &&
      isNodeOfType(pushCallee.property, "Identifier") &&
      pushCallee.property.name === "push"
      ? [callNode]
      : [];
  });
  if (pushCalls.length !== 1) return null;
  const pushCall = pushCalls[0];
  if (
    findEnclosingFunction(pushCall) !== findEnclosingFunction(usage.node) ||
    !doMatchingNodesCoverEveryPathAfterUsage(usage.node, [pushCall], context)
  ) {
    return null;
  }

  const pushCallee = stripParenExpression(pushCall.callee);
  if (
    !isNodeOfType(pushCallee, "MemberExpression") ||
    !isNodeOfType(pushCallee.object, "Identifier") ||
    !isPrivatePlainConstIdentifier(pushCallee.object, context)
  ) {
    return null;
  }
  const collectionSymbol = context.scopes.symbolFor(pushCallee.object);
  const collectionInitializer = collectionSymbol?.initializer
    ? stripParenExpression(collectionSymbol.initializer)
    : null;
  if (
    !collectionSymbol ||
    !isNodeOfType(collectionInitializer, "ArrayExpression") ||
    (collectionInitializer.elements?.length ?? 0) !== 0 ||
    findEnclosingFunction(collectionSymbol.declarationNode) !== findEnclosingFunction(usage.node)
  ) {
    return null;
  }
  const hasOnlyCollectionRetentionAndIteration = collectionSymbol.references.every((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const forOfStatement = referenceRoot.parent;
    if (
      isNodeOfType(forOfStatement, "ForOfStatement") &&
      forOfStatement.right === referenceRoot &&
      forOfStatement.await !== true
    ) {
      return true;
    }
    const memberNode = referenceRoot.parent;
    const callNode = memberNode?.parent;
    if (
      !isNodeOfType(memberNode, "MemberExpression") ||
      memberNode.object !== referenceRoot ||
      memberNode.computed ||
      !isNodeOfType(memberNode.property, "Identifier") ||
      !isNodeOfType(callNode, "CallExpression") ||
      callNode.callee !== memberNode
    ) {
      return false;
    }
    return memberNode.property.name === "forEach" || memberNode.property.name === "push";
  });
  return hasOnlyCollectionRetentionAndIteration
    ? resolveExpressionKey(pushCallee.object, context)
    : null;
};

const resolveStableValue = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): EsTreeNode | null => {
  if (!expression) return null;
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return unwrappedExpression;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  const isUnreassignedMutableBinding =
    (symbol?.kind === "let" || symbol?.kind === "var") &&
    isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    symbol.declarationNode.id === symbol.bindingIdentifier &&
    symbol.references.every(
      (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
    ) &&
    symbol.scope.symbols.filter((candidate) => candidate.name === symbol.name).length === 1;
  const recursiveFunctionSymbol =
    symbol?.kind === "function" && isFunctionLike(symbol.declarationNode)
      ? context.scopes
          .ownScopeFor(symbol.declarationNode)
          ?.symbols.find(
            (candidate) =>
              candidate.name === symbol.name &&
              candidate.declarationNode === symbol.declarationNode,
          )
      : null;
  const isUnreassignedFunctionBinding =
    symbol?.kind === "function" &&
    symbol.references.every(
      (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
    ) &&
    (!recursiveFunctionSymbol ||
      recursiveFunctionSymbol.references.every(
        (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
      )) &&
    symbol.scope.symbols.filter((candidate) => candidate.name === symbol.name).length === 1;
  if (
    !symbol ||
    (symbol.kind !== "const" && !isUnreassignedMutableBinding && !isUnreassignedFunctionBinding) ||
    !symbol.initializer ||
    visitedSymbolIds.has(symbol.id)
  ) {
    return unwrappedExpression;
  }
  visitedSymbolIds.add(symbol.id);
  return resolveStableValue(symbol.initializer, context, visitedSymbolIds);
};

const resolveObjectExpression = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): EsTreeNodeOfType<"ObjectExpression"> | null => {
  const resolvedExpression = resolveStableValue(expression, context);
  return isNodeOfType(resolvedExpression, "ObjectExpression") ? resolvedExpression : null;
};

const getListenerAbortControllerKey = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): string | null => {
  if (
    usage.registrationVerbName !== "addEventListener" ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return null;
  }
  const optionsArgument = usage.node.arguments?.[2];
  const optionsObject = resolveObjectExpression(optionsArgument, context);
  if (!optionsObject) return null;
  for (const property of optionsObject.properties ?? []) {
    if (!isNodeOfType(property, "Property") || getStaticPropertyKeyName(property) !== "signal") {
      continue;
    }
    const signalKey = resolveExpressionKey(property.value, context);
    return signalKey?.endsWith(".signal") ? signalKey.slice(0, -".signal".length) : null;
  }
  return null;
};

const resolveAbortSignalControllerKey = (
  signalExpression: EsTreeNode,
  context: RuleContext,
): string | null => {
  const unwrappedSignal = stripParenExpression(signalExpression);
  if (
    isNodeOfType(unwrappedSignal, "MemberExpression") &&
    !unwrappedSignal.computed &&
    isNodeOfType(unwrappedSignal.property, "Identifier") &&
    unwrappedSignal.property.name === "signal"
  ) {
    return resolveExpressionKey(unwrappedSignal.object, context);
  }
  if (!isNodeOfType(unwrappedSignal, "Identifier")) return null;
  const signalSymbol = context.scopes.symbolFor(unwrappedSignal);
  if (!signalSymbol) return null;
  const signalInitializer = signalSymbol.initializer
    ? stripParenExpression(signalSymbol.initializer)
    : null;
  if (
    isNodeOfType(signalInitializer, "MemberExpression") &&
    !signalInitializer.computed &&
    isNodeOfType(signalInitializer.property, "Identifier") &&
    signalInitializer.property.name === "signal"
  ) {
    return resolveExpressionKey(signalInitializer.object, context);
  }
  const bindingProperty = signalSymbol.bindingIdentifier.parent;
  if (
    !isNodeOfType(bindingProperty, "Property") ||
    getStaticPropertyKeyName(bindingProperty) !== "signal" ||
    !isNodeOfType(bindingProperty.parent, "ObjectPattern") ||
    !isNodeOfType(bindingProperty.parent.parent, "VariableDeclarator") ||
    !bindingProperty.parent.parent.init
  ) {
    return null;
  }
  return resolveExpressionKey(bindingProperty.parent.parent.init, context);
};

const getDelegatedListenerAbortControllerKey = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): string | null => {
  if (
    usage.registrationVerbName !== "addEventListener" ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return null;
  }
  const registrationCall = usage.node;
  const registrationOwner = findEnclosingFunction(usage.node);
  if (!registrationOwner || !isFunctionLike(registrationOwner)) return null;
  let matchingControllerKey: string | null = null;
  walkAst(registrationOwner.body, (child: EsTreeNode) => {
    if (matchingControllerKey) return false;
    if (child !== registrationOwner.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression") || getCalleeName(child) !== "addEventListener") {
      return;
    }
    const callee = stripParenExpression(child.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return;
    const eventName = child.arguments[0] ? stripParenExpression(child.arguments[0]) : null;
    if (!isNodeOfType(eventName, "Literal") || eventName.value !== "abort") return;
    const controllerKey = resolveAbortSignalControllerKey(callee.object, context);
    if (!controllerKey) return;
    const handler = resolveStableValue(child.arguments[1], context);
    if (!handler || !isFunctionLike(handler) || handler.async || handler.generator) return;
    const matchingRemovalCalls: EsTreeNode[] = [];
    walkAst(handler.body, (handlerChild: EsTreeNode) => {
      if (handlerChild !== handler.body && isFunctionLike(handlerChild)) return false;
      if (!isNodeOfType(handlerChild, "CallExpression")) return;
      const removalCallee = stripParenExpression(handlerChild.callee);
      if (
        !isNodeOfType(removalCallee, "MemberExpression") ||
        getCalleeName(handlerChild) !== "removeEventListener" ||
        resolveResourceIdentityKey(removalCallee.object, context) !== usage.receiverKey ||
        resolveResourceIdentityKey(handlerChild.arguments[0], context) !== usage.eventKey ||
        resolveResourceIdentityKey(handlerChild.arguments[1], context) !== usage.handlerKey ||
        !doEventListenerCapturesMatch(
          registrationCall.arguments[2],
          handlerChild.arguments[2],
          context,
          true,
        )
      ) {
        return;
      }
      matchingRemovalCalls.push(handlerChild);
    });
    if (doNodesCoverEveryPathFromFunctionEntry(handler, matchingRemovalCalls, context)) {
      matchingControllerKey = controllerKey;
      return false;
    }
  });
  return matchingControllerKey;
};

const getAbortSignalListenerControllerKey = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): string | null => {
  if (
    usage.registrationVerbName !== "addEventListener" ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return null;
  }
  const eventName = usage.node.arguments[0] ? stripParenExpression(usage.node.arguments[0]) : null;
  const callee = stripParenExpression(usage.node.callee);
  return isNodeOfType(eventName, "Literal") &&
    eventName.value === "abort" &&
    isNodeOfType(callee, "MemberExpression")
    ? resolveAbortSignalControllerKey(callee.object, context)
    : null;
};

const findEnclosingForEachCall = (node: EsTreeNode): EsTreeNodeOfType<"CallExpression"> | null => {
  const callbackNode = isFunctionLike(node) ? node : findEnclosingFunction(node);
  if (
    !callbackNode ||
    !isFunctionLike(callbackNode) ||
    callbackNode.async ||
    callbackNode.generator
  )
    return null;
  const callNode = callbackNode.parent;
  if (!isNodeOfType(callNode, "CallExpression") || callNode.arguments?.[0] !== callbackNode) {
    return null;
  }
  const callee = stripParenExpression(callNode.callee);
  return isNodeOfType(callee, "MemberExpression") &&
    !callee.computed &&
    isNodeOfType(callee.property, "Identifier") &&
    callee.property.name === "forEach"
    ? callNode
    : null;
};

const findDirectCallForReference = (identifier: EsTreeNode): EsTreeNode | null => {
  const expressionRoot = findTransparentExpressionRoot(identifier);
  const callNode = expressionRoot.parent;
  return isNodeOfType(callNode, "CallExpression") && callNode.callee === expressionRoot
    ? callNode
    : null;
};

const findSingleDirectInvocation = (
  functionNode: EsTreeNode,
  caller: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  if (!bindingIdentifier || resolveStableValue(bindingIdentifier, context) !== functionNode) {
    return null;
  }
  const symbol = context.scopes.symbolFor(bindingIdentifier);
  if (!symbol) return null;
  const invocationCalls = symbol.references.flatMap((reference) => {
    const callNode = findDirectCallForReference(reference.identifier);
    return callNode ? [callNode] : [];
  });
  if (invocationCalls.length !== 1 || symbol.references.length !== 1) return null;
  const invocationCall = invocationCalls[0];
  return findEnclosingFunction(invocationCall) === caller &&
    isNodeReachableWithinFunction(invocationCall, context)
    ? invocationCall
    : null;
};

const isGlobalObserverConstruction = (
  node: EsTreeNode,
  context: RuleContext,
): node is EsTreeNodeOfType<"NewExpression"> => {
  if (!isNodeOfType(node, "NewExpression")) return false;
  const constructor = stripParenExpression(node.callee);
  return (
    isNodeOfType(constructor, "Identifier") &&
    EXTERNAL_SYNC_OBSERVER_CONSTRUCTORS.has(constructor.name) &&
    context.scopes.isGlobalReference(constructor)
  );
};

const isNullishObserverInitializer = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): boolean => {
  if (!expression) return true;
  const initializer = stripParenExpression(expression);
  return (
    (isNodeOfType(initializer, "Literal") && initializer.value === null) ||
    (isNodeOfType(initializer, "Identifier") &&
      initializer.name === "undefined" &&
      context.scopes.isGlobalReference(initializer))
  );
};

const findReconnectHelperInvocation = (
  usageFunction: EsTreeNode,
  effectCallback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): EsTreeNode | null => {
  if (
    !isFunctionLike(usageFunction) ||
    usageFunction.async ||
    usageFunction.generator ||
    usage.receiverKey === null ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return null;
  }
  const usageCallee = stripParenExpression(usage.node.callee);
  const usageReceiver = isNodeOfType(usageCallee, "MemberExpression")
    ? stripParenExpression(usageCallee.object)
    : null;
  if (!usageReceiver || !isNodeOfType(usageReceiver, "Identifier")) return null;
  const observerSymbol = context.scopes.symbolFor(usageReceiver);
  const observerDeclaration = observerSymbol?.declarationNode;
  if (
    !observerSymbol ||
    (observerSymbol.kind !== "let" && observerSymbol.kind !== "var") ||
    !isNodeOfType(observerDeclaration, "VariableDeclarator") ||
    observerDeclaration.id !== observerSymbol.bindingIdentifier ||
    findEnclosingFunction(observerDeclaration) !== effectCallback ||
    !isNullishObserverInitializer(observerDeclaration.init, context)
  ) {
    return null;
  }

  const observerAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  for (const reference of observerSymbol.references) {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const referenceParent = referenceRoot.parent;
    if (
      isNodeOfType(referenceParent, "AssignmentExpression") &&
      referenceParent.operator === "=" &&
      referenceParent.left === referenceRoot
    ) {
      observerAssignments.push(referenceParent);
      continue;
    }
    const member = referenceParent;
    const methodCall = member?.parent;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== referenceRoot ||
      !isNodeOfType(methodCall, "CallExpression") ||
      methodCall.callee !== member ||
      !["disconnect", "observe", "unobserve"].includes(getStaticPropertyKeyName(member) ?? "")
    ) {
      return null;
    }
  }
  if (observerAssignments.length !== 1) return null;
  const observerAssignment = observerAssignments[0];
  if (!observerAssignment) return null;
  const observerConstruction = stripParenExpression(observerAssignment.right);
  if (
    !isGlobalObserverConstruction(observerConstruction, context) ||
    findEnclosingFunction(observerAssignment) !== usageFunction ||
    !canNodeReachLaterNodeWithinFunction(observerAssignment, usage.node, usageFunction, context)
  ) {
    return null;
  }

  const matchingReleaseAnchors: EsTreeNode[] = [];
  const assignmentStart = getRangeStart(observerAssignment);
  if (assignmentStart === null) return null;
  walkAst(usageFunction.body, (child: EsTreeNode) => {
    if (child !== usageFunction.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const childStart = getRangeStart(child);
    if (
      childStart === null ||
      childStart >= assignmentStart ||
      !doesReleaseCallMatchUsage(child, usage, context)
    ) {
      return;
    }
    matchingReleaseAnchors.push(
      findLiveExpressionGuardForRelease(child, usageFunction, usage.receiverKey ?? "", context) ??
        child,
    );
  });
  if (!doNodesCoverEveryPathFromFunctionEntry(usageFunction, matchingReleaseAnchors, context)) {
    return null;
  }

  const functionBindingIdentifier = getFunctionBindingIdentifier(usageFunction);
  const functionSymbol = functionBindingIdentifier
    ? context.scopes.symbolFor(functionBindingIdentifier)
    : null;
  if (!functionSymbol) return null;
  const directInvocations: EsTreeNode[] = [];
  for (const reference of functionSymbol.references) {
    const directCall = findDirectCallForReference(reference.identifier);
    if (directCall && findEnclosingFunction(directCall) === effectCallback) {
      directInvocations.push(directCall);
      continue;
    }
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const construction = referenceRoot.parent;
    if (
      !construction ||
      !isGlobalObserverConstruction(construction, context) ||
      findEnclosingFunction(construction) !== usageFunction ||
      !construction.arguments.some((argument) => argument === referenceRoot)
    ) {
      return null;
    }
  }
  const directInvocation = directInvocations.length === 1 ? directInvocations[0] : null;
  return directInvocation && isNodeReachableWithinFunction(directInvocation, context)
    ? directInvocation
    : null;
};

const resolveCleanupPathAnchor = (
  usageNode: EsTreeNode,
  effectCallback: EsTreeNode,
  context: RuleContext,
  usage?: SubscribeLikeUsage,
): EsTreeNode => {
  const usageFunction = findEnclosingFunction(usageNode);
  if (!usageFunction || usageFunction === effectCallback) return usageNode;
  if (
    isFunctionLike(usageFunction) &&
    usageFunction.async &&
    !canExecuteBeforeAsyncSuspension(usageNode, usageFunction, context)
  ) {
    return usageNode;
  }
  return (
    findSingleDirectInvocation(usageFunction, effectCallback, context) ??
    (usage ? findReconnectHelperInvocation(usageFunction, effectCallback, usage, context) : null) ??
    usageNode
  );
};

const findEffectOwnedListenerTriggerRegistrations = (
  usageFunction: EsTreeNode,
  effectCallback: EsTreeNode,
  context: RuleContext,
): ReadonlyArray<EsTreeNodeOfType<"CallExpression">> => {
  if (!isFunctionLike(usageFunction)) return [];
  const bindingIdentifier = getFunctionBindingIdentifier(usageFunction);
  const handlerKey = resolveExpressionKey(bindingIdentifier, context);
  if (!handlerKey) return [];
  const registrations: EsTreeNodeOfType<"CallExpression">[] = [];
  walkAst(effectCallback, (child) => {
    if (child !== effectCallback && isFunctionLike(child)) return false;
    const handlerArgument = isNodeOfType(child, "CallExpression")
      ? child.arguments[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX]
      : null;
    if (
      isNodeOfType(child, "CallExpression") &&
      getCalleeName(child) === "addEventListener" &&
      (resolveExpressionKey(handlerArgument, context) === handlerKey ||
        (isNodeOfType(handlerArgument, "Identifier") &&
          handlerArgument.name === bindingIdentifier?.name))
    ) {
      registrations.push(child);
    }
  });
  return registrations;
};

const resolveSingleAssignedCleanupFunction = (
  expression: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): EsTreeNode | null => {
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  const initializer = symbol?.initializer ? stripParenExpression(symbol.initializer) : null;
  if (
    !symbol ||
    (symbol.kind !== "let" && symbol.kind !== "var") ||
    !isNodeOfType(symbol.declarationNode, "VariableDeclarator") ||
    symbol.declarationNode.id !== symbol.bindingIdentifier ||
    !isNodeOfType(initializer, "Literal") ||
    initializer.value !== null ||
    symbol.scope.symbols.filter((candidate) => candidate.name === symbol.name).length !== 1
  ) {
    return null;
  }
  const assignmentReferences = symbol.references.filter((reference) =>
    isWithinAssignmentTarget(reference.identifier),
  );
  if (assignmentReferences.length !== 1) return null;
  const assignmentReference = assignmentReferences[0];
  const assignmentTarget = findTransparentExpressionRoot(assignmentReference.identifier);
  const assignmentNode = assignmentTarget.parent;
  if (
    !isNodeOfType(assignmentNode, "AssignmentExpression") ||
    assignmentNode.operator !== "=" ||
    assignmentNode.left !== assignmentTarget ||
    findEnclosingFunction(assignmentNode) !== findEnclosingFunction(usage.node) ||
    !doMatchingNodesCoverEveryPathAfterUsage(usage.node, [assignmentNode], context)
  ) {
    return null;
  }
  const assignedValue = stripParenExpression(assignmentNode.right);
  return isFunctionLike(assignedValue) ? assignedValue : null;
};

const resolveCleanupHelperParameterSubstitutions = (
  helperFunction: EsTreeNode,
  helperCall: EsTreeNode,
  context: RuleContext,
  inheritedSubstitutions: ReadonlyMap<number, EsTreeNode>,
): ReadonlyMap<number, EsTreeNode> | null => {
  if (!isFunctionLike(helperFunction) || !isNodeOfType(helperCall, "CallExpression")) return null;
  const substitutions = new Map(inheritedSubstitutions);
  for (let parameterIndex = 0; parameterIndex < helperFunction.params.length; parameterIndex += 1) {
    const parameter = helperFunction.params[parameterIndex];
    const argument = helperCall.arguments?.[parameterIndex];
    const parameterIdentifier = isNodeOfType(parameter, "AssignmentPattern")
      ? stripParenExpression(parameter.left)
      : parameter;
    if (!isNodeOfType(parameterIdentifier, "Identifier")) continue;
    const parameterSymbol = context.scopes.symbolFor(parameterIdentifier);
    const hasDirectParameterWrite = parameterSymbol?.references.some((reference) => {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const referenceParent = referenceRoot.parent;
      return (
        (isNodeOfType(referenceParent, "AssignmentExpression") &&
          referenceParent.left === referenceRoot) ||
        (isNodeOfType(referenceParent, "UpdateExpression") &&
          referenceParent.argument === referenceRoot) ||
        (isNodeOfType(referenceParent, "UnaryExpression") &&
          referenceParent.operator === "delete" &&
          referenceParent.argument === referenceRoot)
      );
    });
    if (!parameterSymbol || hasDirectParameterWrite) {
      return null;
    }
    if (!argument) {
      if (isNodeOfType(parameter, "AssignmentPattern")) {
        substitutions.set(parameterSymbol.id, parameter.right);
      } else if (parameterIdentifier.optional) {
        substitutions.set(parameterSymbol.id, parameterIdentifier);
      }
      continue;
    }
    if (isNodeOfType(argument, "SpreadElement")) continue;
    substitutions.set(parameterSymbol.id, argument);
  }
  return substitutions;
};

const doesTimerCleanupMatchProvider = (
  cleanupCallee: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  cleanupCall?: EsTreeNodeOfType<"CallExpression">,
): boolean => {
  const cleaner = getNativeTimerCallee(cleanupCallee, context.scopes, TIMER_CLEANUP_CALLEE_NAMES);
  if (!cleaner) return false;
  const registrationCallee = isNodeOfType(usage.node, "CallExpression")
    ? stripParenExpression(usage.node.callee)
    : null;
  const registration = registrationCallee
    ? getNativeTimerCallee(registrationCallee, context.scopes)
    : null;
  const hasOneHandle =
    cleanupCall !== undefined &&
    !cleanupCall.optional &&
    cleanupCall.arguments.length === 1 &&
    !isNodeOfType(cleanupCall.arguments[0], "SpreadElement");
  if (cleaner.provider === "node") {
    return registration?.provider === "node" && (!cleanupCall || hasOneHandle);
  }
  if (registration?.provider !== "node") return true;
  if (
    !isNodeOfType(registrationCallee, "Identifier") ||
    registrationCallee.name !== registration.name
  ) {
    return Boolean(
      registration.source === "node:timers" &&
      cleanupCall &&
      hasOneHandle &&
      getClosedGlobalTimerCall(cleanupCall, context.scopes)?.realm === "globalThis",
    );
  }
  const callee = stripParenExpression(cleanupCallee);
  if (isNodeOfType(callee, "Identifier")) return true;
  const receiver = isNodeOfType(callee, "MemberExpression")
    ? stripParenExpression(callee.object)
    : null;
  return (
    isNodeOfType(receiver, "Identifier") &&
    receiver.name === "globalThis" &&
    context.scopes.isGlobalReference(receiver)
  );
};

const isDirectExhaustiveTimerCollectionCleanup = (
  cleanupNode: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (usage.kind !== "timer") return false;
  const cleanupCall = isNodeOfType(cleanupNode, "ChainExpression")
    ? cleanupNode.expression
    : cleanupNode;
  const cleanupCallee = isNodeOfType(cleanupCall, "CallExpression")
    ? stripParenExpression(cleanupCall.callee)
    : null;
  const cleanupCallback = isNodeOfType(cleanupCall, "CallExpression")
    ? cleanupCall.arguments[0]
    : null;
  const retainedCollectionKey = findContainingCollectionKey(usage.node, context);
  if (
    !isNodeOfType(cleanupCall, "CallExpression") ||
    !isNodeOfType(cleanupCallee, "MemberExpression") ||
    cleanupCallee.computed ||
    !isNodeOfType(cleanupCallee.property, "Identifier") ||
    cleanupCallee.property.name !== "forEach" ||
    !cleanupCallback ||
    !isAstNode(cleanupCallback) ||
    !doesTimerCleanupMatchProvider(cleanupCallback, usage, context) ||
    retainedCollectionKey === null ||
    retainedCollectionKey !== resolveExpressionKey(cleanupCallee.object, context)
  ) {
    return false;
  }
  const collectionMutationLimits = resolveExhaustiveCollectionReplayMutationLimits(
    cleanupCallee.object,
    context,
  );
  return (
    collectionMutationLimits.has(retainedCollectionKey) &&
    !hasCollectionMutationBeforeRelease(usage.node, cleanupCall, collectionMutationLimits, context)
  );
};

const doesCleanupFunctionReleaseUsage = (
  cleanupFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  visitedFunctions: Set<EsTreeNode> = new Set(),
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode> = new Map(),
  requireExhaustivePaths = false,
): boolean => {
  if (!isFunctionLike(cleanupFunction) || visitedFunctions.has(cleanupFunction)) return false;
  visitedFunctions.add(cleanupFunction);
  if (hasLocalCallableSubscriptionResult(usage, context)) {
    if (cleanupFunction.async || cleanupFunction.generator || cleanupFunction.params.length !== 0)
      return false;
    const releases: EsTreeNode[] = [];
    walkAst(cleanupFunction.body, (child) => {
      if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
      if (doesReleaseCallMatchUsage(child, usage, context, parameterSubstitutions))
        releases.push(child);
    });
    if (
      !doUnknownCallsPreserveRelease(
        cleanupFunction,
        usage,
        releases,
        context,
        false,
        visitedFunctions,
      )
    )
      return false;
    requireExhaustivePaths = true;
  }
  let didCleanupFunctionMatch = false;
  const matchingLoopOrHelperAnchors: EsTreeNode[] = [];
  walkAst(cleanupFunction.body, (cleanupChild: EsTreeNode) => {
    if (didCleanupFunctionMatch) return false;
    if (
      cleanupChild !== cleanupFunction.body &&
      isFunctionLike(cleanupChild) &&
      !isSynchronousIteratorCallback(cleanupChild)
    ) {
      return false;
    }
    const cleanupCall = isNodeOfType(cleanupChild, "ChainExpression")
      ? cleanupChild.expression
      : cleanupChild;
    if (isDirectExhaustiveTimerCollectionCleanup(cleanupChild, usage, context)) {
      if (requireExhaustivePaths) {
        matchingLoopOrHelperAnchors.push(cleanupChild);
        return;
      }
      didCleanupFunctionMatch = true;
      return false;
    }
    if (doesReleaseCallMatchUsage(cleanupChild, usage, context, parameterSubstitutions)) {
      const cleanupForEachCall = findEnclosingForEachCall(cleanupChild);
      const cleanupCallee = isNodeOfType(cleanupCall, "CallExpression")
        ? stripParenExpression(cleanupCall.callee)
        : null;
      const cleanupIteratorExpression = isNodeOfType(cleanupCallee, "MemberExpression")
        ? cleanupCallee.object
        : cleanupCallee;
      const cleanupReceiverForOfStatement = findForOfStatementForIteratorExpression(
        cleanupIteratorExpression,
        context,
      );
      const cleanupReceiverCollectionKey = resolveCleanupIteratorCollectionKey(
        cleanupIteratorExpression,
        context,
      );
      const cleanupCollectionMutationLimits = resolveCleanupIteratorCollectionMutationLimits(
        cleanupIteratorExpression,
        context,
      );
      const retainedResourceCollectionKey =
        findPushedResourceCollectionKey(usage, context) ??
        findContainingCollectionKey(usage.node, context);
      if (
        cleanupReceiverCollectionKey !== null &&
        findEnclosingFunction(cleanupChild) !== cleanupFunction
      ) {
        const cleanupIteratorFunction = findEnclosingFunction(cleanupChild);
        if (
          cleanupForEachCall &&
          cleanupIteratorFunction &&
          isFunctionLike(cleanupIteratorFunction) &&
          retainedResourceCollectionKey !== null &&
          cleanupCollectionMutationLimits.has(retainedResourceCollectionKey) &&
          doNodesCoverEveryPathFromFunctionEntry(
            cleanupIteratorFunction,
            [cleanupChild],
            context,
          ) &&
          !hasCollectionMutationBeforeRelease(
            usage.node,
            cleanupChild,
            cleanupCollectionMutationLimits,
            context,
          )
        ) {
          matchingLoopOrHelperAnchors.push(cleanupForEachCall);
        }
        return;
      }
      const cleanupEventArgument = isNodeOfType(cleanupCall, "CallExpression")
        ? cleanupCall.arguments?.[0]
        : null;
      const cleanupForOfStatement =
        findForOfStatementForIteratorExpression(cleanupEventArgument, context) ??
        cleanupReceiverForOfStatement;
      if (!cleanupForOfStatement) {
        if (requireExhaustivePaths) {
          const handleGuard = findDirectHandleGuardForRelease(
            cleanupChild,
            cleanupFunction,
            usage,
            context,
            parameterSubstitutions,
          );
          matchingLoopOrHelperAnchors.push(handleGuard ?? cleanupChild);
          return;
        }
        didCleanupFunctionMatch = true;
        return false;
      }
      const listenerProjectionCollectionKeys =
        usage.kind === "subscribe" &&
        usage.registrationVerbName === "addEventListener" &&
        isNodeOfType(usage.node, "CallExpression")
          ? new Set(
              [
                stripParenExpression(usage.node.callee),
                usage.node.arguments?.[0],
                usage.node.arguments?.[1],
                usage.node.arguments?.[2],
              ].flatMap((expression) => {
                const projection = isNodeOfType(expression, "MemberExpression")
                  ? resolveForEachProjection(expression.object, context)
                  : isAstNode(expression)
                    ? resolveForEachProjection(expression, context)
                    : null;
                return projection ? [projection.collectionKey] : [];
              }),
            )
          : new Set<string>();
      const exhaustiveForOfReplayAnchor = findExhaustiveForOfReplayAnchor(
        cleanupChild,
        listenerProjectionCollectionKeys,
        context,
      );
      if (
        !cleanupFunction.async &&
        !cleanupFunction.generator &&
        (isDirectExhaustiveForOfRelease(cleanupChild, cleanupForOfStatement, context) ||
          exhaustiveForOfReplayAnchor !== null) &&
        (retainedResourceCollectionKey === null ||
          cleanupCollectionMutationLimits.size === 0 ||
          (cleanupCollectionMutationLimits.has(retainedResourceCollectionKey) &&
            !hasCollectionMutationBeforeRelease(
              usage.node,
              cleanupChild,
              cleanupCollectionMutationLimits,
              context,
            )))
      ) {
        matchingLoopOrHelperAnchors.push(exhaustiveForOfReplayAnchor ?? cleanupForOfStatement);
      }
      return;
    }
    if (!isNodeOfType(cleanupCall, "CallExpression")) return;
    const stableHelperValue = resolveStableValue(cleanupCall.callee, context);
    const stableHelperFunction = isNodeOfType(stableHelperValue, "Identifier")
      ? resolveSingleAssignedCleanupFunction(stableHelperValue, usage, context)
      : stableHelperValue
        ? resolveMemoizedLocalFunction(stableHelperValue, context)
        : null;
    const timerCallbackFromRef =
      !stableHelperFunction &&
      usage.kind === "timer" &&
      !cleanupFunction.async &&
      !cleanupFunction.generator &&
      isNodeOfType(cleanupFunction.parent, "ReturnStatement") &&
      findEnclosingFunction(cleanupFunction) === findEnclosingFunction(usage.node) &&
      (cleanupFunction.body === cleanupCall ||
        (isNodeOfType(cleanupCall.parent, "ExpressionStatement") &&
          isNodeOfType(cleanupFunction.body, "BlockStatement") &&
          cleanupFunction.body.body.length === 1 &&
          cleanupFunction.body.body[0] === cleanupCall.parent))
        ? resolveRenderWrittenTimerCleanupCallback(
            cleanupCall,
            cleanupFunction.parent,
            usage.node,
            context,
            (release) => doesReleaseCallMatchUsage(release, usage, context),
          )
        : null;
    const helperFunction = stableHelperFunction ?? timerCallbackFromRef;
    const helperParameterSubstitutions =
      helperFunction && isFunctionLike(helperFunction)
        ? resolveCleanupHelperParameterSubstitutions(
            helperFunction,
            cleanupCall,
            context,
            parameterSubstitutions,
          )
        : null;
    if (
      helperFunction &&
      isFunctionLike(helperFunction) &&
      helperParameterSubstitutions &&
      !helperFunction.async &&
      !helperFunction.generator &&
      doesCleanupFunctionReleaseUsage(
        helperFunction,
        usage,
        context,
        new Set(visitedFunctions),
        helperParameterSubstitutions,
        requireExhaustivePaths || timerCallbackFromRef !== null,
      )
    ) {
      const handleGuard =
        findDirectHandleGuardForRelease(
          cleanupChild,
          cleanupFunction,
          usage,
          context,
          parameterSubstitutions,
        ) ?? findCorrelatedCompanionGuardForRelease(cleanupChild, cleanupFunction, usage, context);
      matchingLoopOrHelperAnchors.push(handleGuard ?? cleanupCall);
    }
  });
  if (hasLocalCallableSubscriptionResult(usage, context)) {
    walkAst(cleanupFunction.body, (child) => {
      if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
      if (!isNodeOfType(child, "TryStatement") || !child.finalizer) return;
      const finalizer = child.finalizer;
      const entry = isNodeOfType(finalizer, "BlockStatement") ? finalizer.body[0] : null;
      const releases = matchingLoopOrHelperAnchors.filter((anchor) =>
        isAstDescendant(anchor, finalizer),
      );
      if (entry && doNodesCoverEveryPathAfterNode(entry, releases, context))
        matchingLoopOrHelperAnchors.push(child);
    });
  }
  const cleanupBodyRoot = findTransparentExpressionRoot(cleanupFunction.body);
  if (
    requireExhaustivePaths &&
    matchingLoopOrHelperAnchors.some(
      (releaseAnchor) => findTransparentExpressionRoot(releaseAnchor) === cleanupBodyRoot,
    )
  ) {
    return true;
  }
  return (
    didCleanupFunctionMatch ||
    doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, matchingLoopOrHelperAnchors, context)
  );
};

const cleanupReturnsExhaustivelyReleaseUsage = (
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  cleanupReturns.length > 0 &&
  cleanupReturns.every((cleanupReturn) => {
    if (!isNodeOfType(cleanupReturn, "ReturnStatement") || !cleanupReturn.argument) return false;
    const cleanupFunction = resolveStableValue(cleanupReturn.argument, context);
    return Boolean(
      cleanupFunction &&
      isFunctionLike(cleanupFunction) &&
      doesCleanupFunctionReleaseUsage(cleanupFunction, usage, context, new Set(), new Map(), true),
    );
  });

const doesBoundCleanupReleaseUsage = (
  expression: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const callExpression = stripParenExpression(expression);
  if (!isNodeOfType(callExpression, "CallExpression")) return false;
  const bindCallee = stripParenExpression(callExpression.callee);
  if (
    !isNodeOfType(bindCallee, "MemberExpression") ||
    bindCallee.computed ||
    !isNodeOfType(bindCallee.property, "Identifier") ||
    bindCallee.property.name !== "bind"
  ) {
    return false;
  }
  const releaseMember = stripParenExpression(bindCallee.object);
  if (
    !isNodeOfType(releaseMember, "MemberExpression") ||
    releaseMember.computed ||
    !isNodeOfType(releaseMember.property, "Identifier")
  ) {
    return false;
  }
  const releaseReceiverKey = resolveExpressionKey(releaseMember.object, context);
  if (
    releaseReceiverKey === null ||
    releaseReceiverKey !== resolveExpressionKey(callExpression.arguments?.[0], context)
  ) {
    return false;
  }
  const releaseVerbName = releaseMember.property.name;
  if (doesSocketOwnerReleaseListenerUsage(releaseReceiverKey, releaseVerbName, usage, context)) {
    return true;
  }
  if (usage.kind === "socket") {
    return (
      doesResourceKeyMatchUsageHandle(releaseReceiverKey, usage, context) &&
      (SOCKET_RELEASE_VERB_NAMES.has(releaseVerbName) ||
        UNIVERSAL_RELEASE_VERB_NAMES.has(releaseVerbName))
    );
  }
  return (
    usage.kind === "subscribe" &&
    doesResourceKeyMatchUsageHandle(releaseReceiverKey, usage, context) &&
    (releaseVerbName === "unsubscribe" ||
      releaseVerbName === "unsub" ||
      releaseVerbName === "close" ||
      releaseVerbName === "unwatch" ||
      releaseVerbName === "unlisten" ||
      BOUND_RESOURCE_RELEASE_METHOD_NAMES.has(releaseVerbName))
  );
};

const callbackReturnsCleanupForUsage = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  isReactRefCallback = false,
): boolean => {
  if (!isFunctionLike(callback)) {
    return false;
  }
  if (callback.async) return false;
  const doesReturnedValueReleaseUsage = (returnedValue: EsTreeNode): boolean => {
    if (doesBoundCleanupReleaseUsage(returnedValue, usage, context)) return true;
    const stableCleanupValue = resolveStableValue(returnedValue, context);
    const cleanupFunction = resolveMemoizedLocalFunction(returnedValue, context);
    if (stableCleanupValue && doesBoundCleanupReleaseUsage(stableCleanupValue, usage, context)) {
      return true;
    }
    return Boolean(
      cleanupFunction &&
      isFunctionLike(cleanupFunction) &&
      doesCleanupFunctionReleaseUsage(cleanupFunction, usage, context),
    );
  };
  if (!isNodeOfType(callback.body, "BlockStatement")) {
    return doesReturnedValueReleaseUsage(stripParenExpression(callback.body));
  }
  const matchingCleanupReturns: EsTreeNode[] = [];
  walkInsideStatementBlocks(callback.body, (child: EsTreeNode) => {
    if (
      isNodeOfType(child, "ReturnStatement") &&
      child.argument &&
      doesReturnedValueReleaseUsage(stripParenExpression(child.argument))
    ) {
      matchingCleanupReturns.push(child);
    }
  });
  if (isReactRefCallback) {
    return doMatchingNodesCoverEveryPathAfterUsage(
      resolveCleanupPathAnchor(usage.node, callback, context, usage),
      matchingCleanupReturns,
      context,
    );
  }
  return doNodesCoverEveryPathFromFunctionEntry(callback, matchingCleanupReturns, context);
};

const doesTestRequireLiveExpressionKey = (
  test: EsTreeNode,
  expressionKey: string,
  context: RuleContext,
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode> = new Map(),
): boolean => {
  const directTestKey = resolveExpressionKey(test, context, new Set(), parameterSubstitutions);
  if (
    directTestKey !== null &&
    (directTestKey === expressionKey || expressionKey.startsWith(`${directTestKey}.`))
  ) {
    return true;
  }
  const unwrappedTest = stripParenExpression(test);
  if (
    !isNodeOfType(unwrappedTest, "BinaryExpression") ||
    (unwrappedTest.operator !== "!=" && unwrappedTest.operator !== "!==")
  ) {
    return false;
  }
  const isNullishOperand = (operand: EsTreeNode): boolean => {
    const unwrappedOperand = stripParenExpression(operand);
    return (
      (isNodeOfType(unwrappedOperand, "Literal") && unwrappedOperand.value === null) ||
      (isNodeOfType(unwrappedOperand, "Identifier") &&
        unwrappedOperand.name === "undefined" &&
        context.scopes.isGlobalReference(unwrappedOperand))
    );
  };
  return (
    (resolveExpressionKey(unwrappedTest.left, context, new Set(), parameterSubstitutions) ===
      expressionKey &&
      isNullishOperand(unwrappedTest.right)) ||
    (resolveExpressionKey(unwrappedTest.right, context, new Set(), parameterSubstitutions) ===
      expressionKey &&
      isNullishOperand(unwrappedTest.left))
  );
};

const doesTestRejectLiveExpressionKey = (
  test: EsTreeNode,
  expressionKey: string,
  context: RuleContext,
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode>,
): boolean => {
  const unwrappedTest = stripParenExpression(test);
  const isStaticallyFalseFromOmittedParameter = (expression: EsTreeNode): boolean => {
    const unwrappedExpression = stripParenExpression(expression);
    if (isNodeOfType(unwrappedExpression, "Identifier")) {
      const expressionSymbol = context.scopes.symbolFor(unwrappedExpression);
      const substitutedExpression = expressionSymbol
        ? parameterSubstitutions.get(expressionSymbol.id)
        : null;
      return Boolean(
        expressionSymbol &&
        isNodeOfType(substitutedExpression, "Identifier") &&
        substitutedExpression.optional &&
        context.scopes.symbolFor(substitutedExpression)?.id === expressionSymbol.id,
      );
    }
    if (isNodeOfType(unwrappedExpression, "LogicalExpression")) {
      const leftIsFalse = isStaticallyFalseFromOmittedParameter(unwrappedExpression.left);
      const rightIsFalse = isStaticallyFalseFromOmittedParameter(unwrappedExpression.right);
      return unwrappedExpression.operator === "&&"
        ? leftIsFalse || rightIsFalse
        : leftIsFalse && rightIsFalse;
    }
    return false;
  };
  if (isStaticallyFalseFromOmittedParameter(unwrappedTest)) return true;
  if (isNodeOfType(unwrappedTest, "Identifier")) {
    const testSymbol = context.scopes.symbolFor(unwrappedTest);
    const substitutedTest = testSymbol ? parameterSubstitutions.get(testSymbol.id) : null;
    if (substitutedTest && readStaticBoolean(stripParenExpression(substitutedTest)) === false) {
      return true;
    }
  }
  if (isNodeOfType(unwrappedTest, "UnaryExpression") && unwrappedTest.operator === "!") {
    const unwrappedArgument = stripParenExpression(unwrappedTest.argument);
    if (isNodeOfType(unwrappedArgument, "Identifier")) {
      const argumentSymbol = context.scopes.symbolFor(unwrappedArgument);
      const substitutedArgument = argumentSymbol
        ? parameterSubstitutions.get(argumentSymbol.id)
        : null;
      if (
        substitutedArgument &&
        readStaticBoolean(stripParenExpression(substitutedArgument)) === true
      ) {
        return true;
      }
    }
    const argumentKey = resolveExpressionKey(
      unwrappedTest.argument,
      context,
      new Set(),
      parameterSubstitutions,
    );
    if (
      argumentKey !== null &&
      (argumentKey === expressionKey || expressionKey.startsWith(`${argumentKey}.`))
    ) {
      return true;
    }
    return doesTestRequireLiveExpressionKey(
      unwrappedTest.argument,
      expressionKey,
      context,
      parameterSubstitutions,
    );
  }
  if (isNodeOfType(unwrappedTest, "LogicalExpression")) {
    const leftRejects = doesTestRejectLiveExpressionKey(
      unwrappedTest.left,
      expressionKey,
      context,
      parameterSubstitutions,
    );
    const rightRejects = doesTestRejectLiveExpressionKey(
      unwrappedTest.right,
      expressionKey,
      context,
      parameterSubstitutions,
    );
    return unwrappedTest.operator === "||"
      ? leftRejects || rightRejects
      : unwrappedTest.operator === "&&" && leftRejects && rightRejects;
  }
  if (
    isNodeOfType(unwrappedTest, "BinaryExpression") &&
    ["==", "===", "!=", "!=="].includes(unwrappedTest.operator)
  ) {
    const isNullish = (expression: EsTreeNode): boolean => {
      const unwrappedExpression = stripParenExpression(expression);
      return (
        (isNodeOfType(unwrappedExpression, "Literal") && unwrappedExpression.value === null) ||
        (isNodeOfType(unwrappedExpression, "Identifier") &&
          unwrappedExpression.name === "undefined" &&
          context.scopes.isGlobalReference(unwrappedExpression))
      );
    };
    const comparedExpression = isNullish(unwrappedTest.left)
      ? unwrappedTest.right
      : isNullish(unwrappedTest.right)
        ? unwrappedTest.left
        : null;
    const comparedKey = comparedExpression
      ? resolveExpressionKey(comparedExpression, context, new Set(), parameterSubstitutions)
      : null;
    const rejectsWhenNullish = unwrappedTest.operator === "==" || unwrappedTest.operator === "===";
    return Boolean(
      rejectsWhenNullish &&
      comparedKey !== null &&
      (comparedKey === expressionKey || expressionKey.startsWith(`${comparedKey}.`)),
    );
  }
  return false;
};

const findLiveExpressionGuardForRelease = (
  releaseCall: EsTreeNode,
  owner: EsTreeNode,
  expressionKey: string,
  context: RuleContext,
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode> = new Map(),
): EsTreeNodeOfType<"IfStatement"> | null => {
  let ancestor = releaseCall.parent;
  let liveGuard: EsTreeNodeOfType<"IfStatement"> | null = null;
  while (ancestor && ancestor !== owner) {
    if (isNodeOfType(ancestor, "IfStatement")) {
      if (
        !doesTestRequireLiveExpressionKey(
          ancestor.test,
          expressionKey,
          context,
          parameterSubstitutions,
        ) ||
        !doMatchingNodesCoverEveryPathAfterUsage(ancestor.consequent, [releaseCall], context)
      ) {
        return null;
      }
      liveGuard = ancestor;
      break;
    }
    ancestor = ancestor.parent;
  }
  if (isFunctionLike(owner) && isNodeOfType(owner.body, "BlockStatement")) {
    let releaseStatement: EsTreeNode = liveGuard ?? releaseCall;
    while (releaseStatement.parent && releaseStatement.parent !== owner.body) {
      releaseStatement = releaseStatement.parent;
    }
    const releaseIndex = owner.body.body.findIndex((statement) => statement === releaseStatement);
    for (let statementIndex = releaseIndex - 1; statementIndex >= 0; statementIndex -= 1) {
      const precedingStatement = owner.body.body[statementIndex];
      if (
        isNodeOfType(precedingStatement, "IfStatement") &&
        precedingStatement.alternate === null &&
        isEarlyExitStatement(precedingStatement.consequent) &&
        doesTestRejectLiveExpressionKey(
          precedingStatement.test,
          expressionKey,
          context,
          parameterSubstitutions,
        )
      ) {
        return precedingStatement;
      }
    }
  }
  return liveGuard;
};

const findDirectHandleGuardForRelease = (
  releaseCall: EsTreeNode,
  owner: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode> = new Map(),
): EsTreeNodeOfType<"IfStatement"> | null =>
  usage.handleKey === null
    ? null
    : findLiveExpressionGuardForRelease(
        releaseCall,
        owner,
        usage.handleKey,
        context,
        parameterSubstitutions,
      );

const findCorrelatedCompanionGuardForReleaseUncached = (
  releaseNode: EsTreeNode,
  owner: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): EsTreeNodeOfType<"IfStatement"> | null => {
  if (!isFunctionLike(owner) || usage.handleKey === null) return null;
  const flattenConjunction = (expression: EsTreeNode): EsTreeNode[] => {
    const test = stripParenExpression(expression);
    return isNodeOfType(test, "LogicalExpression") && test.operator === "&&"
      ? [...flattenConjunction(test.left), ...flattenConjunction(test.right)]
      : [test];
  };
  let guard: EsTreeNode | null = releaseNode.parent ?? null;
  let companionKey: string | null = null;
  while (guard && guard !== owner) {
    if (isNodeOfType(guard, "IfStatement") && isAstDescendant(releaseNode, guard.consequent)) {
      companionKey =
        flattenConjunction(guard.test)
          .map((conjunct) => resolveExpressionKey(conjunct, context))
          .find((key) => key !== null && key !== usage.handleKey) ?? null;
      if (companionKey) break;
    }
    guard = guard.parent ?? null;
  }
  if (!guard || !isNodeOfType(guard, "IfStatement") || !companionKey) return null;
  let componentFunction = findRenderPhaseComponentOrHook(usage.node, context.scopes);
  if (!componentFunction) {
    let lexicalOwner = findEnclosingFunction(usage.node);
    while (lexicalOwner && !componentOrHookDisplayNameForFunction(lexicalOwner)) {
      lexicalOwner = findEnclosingFunction(lexicalOwner);
    }
    componentFunction = lexicalOwner;
  }
  if (!componentFunction || !isFunctionLike(componentFunction)) return null;
  const isNullishValue = (expression: EsTreeNode): boolean => {
    const value = stripParenExpression(expression);
    return (
      (isNodeOfType(value, "Literal") && value.value === null) ||
      (isNodeOfType(value, "Identifier") &&
        value.name === "undefined" &&
        context.scopes.isGlobalReference(value))
    );
  };
  const companionAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  const handleTimerAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (!isNodeOfType(child, "AssignmentExpression") || child.operator !== "=") return;
    const assignmentKey = resolveExpressionKey(child.left, context);
    if (assignmentKey === companionKey) companionAssignments.push(child);
    if (
      assignmentKey === usage.handleKey &&
      isNodeOfType(stripParenExpression(child.right), "CallExpression") &&
      getCalleeName(stripParenExpression(child.right)) === "setTimeout"
    ) {
      handleTimerAssignments.push(child);
    }
  });
  if (companionAssignments.length === 0 || handleTimerAssignments.length === 0) return null;
  const companionSymbol = resolveReactRefCurrentReceiverSymbol(
    companionAssignments[0].left,
    context,
  );
  const companionInitializer = companionSymbol?.initializer
    ? stripParenExpression(companionSymbol.initializer)
    : null;
  const companionInitialValue =
    isNodeOfType(companionInitializer, "CallExpression") &&
    companionInitializer.arguments[0] &&
    isAstNode(companionInitializer.arguments[0])
      ? companionInitializer.arguments[0]
      : null;
  if (!companionInitialValue || !isNullishValue(companionInitialValue)) return null;
  const doesGuardRequireCompanion = (testExpression: EsTreeNode): boolean => {
    if (doesTestRequireLiveExpressionKey(testExpression, companionKey, context)) return true;
    let requiresCompanion = false;
    walkAst(testExpression, (child: EsTreeNode) => {
      if (requiresCompanion) return false;
      if (!isNodeOfType(child, "MemberExpression")) return;
      const childKey = resolveExpressionKey(child, context);
      if (childKey?.startsWith(`${companionKey}.`)) {
        requiresCompanion = true;
        return false;
      }
    });
    return requiresCompanion;
  };
  const areInvocationsCompanionOwned = (): boolean => {
    const bindingIdentifier = getFunctionBindingIdentifier(
      findEnclosingFunction(usage.node) ?? usage.node,
    );
    const usageFunctionSymbol = bindingIdentifier
      ? context.scopes.symbolFor(bindingIdentifier)
      : null;
    if (!usageFunctionSymbol || usageFunctionSymbol.references.length === 0) return false;
    return usageFunctionSymbol.references.every((reference) => {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const call = referenceRoot.parent;
      if (!isNodeOfType(call, "CallExpression") || call.callee !== referenceRoot) return false;
      const callOwner = findEnclosingFunction(call);
      if (!callOwner || !isFunctionLike(callOwner)) return false;
      const matchingAssignments = companionAssignments.filter(
        (assignment) =>
          findEnclosingFunction(assignment) === callOwner && !isNullishValue(assignment.right),
      );
      if (doMatchingNodesCoverEveryPathBeforeUsage(call, matchingAssignments, callOwner, context)) {
        return true;
      }
      let callAncestor: EsTreeNode | null = call.parent ?? null;
      while (callAncestor && callAncestor !== callOwner) {
        if (
          isNodeOfType(callAncestor, "IfStatement") &&
          isAstDescendant(call, callAncestor.consequent) &&
          doesGuardRequireCompanion(callAncestor.test)
        ) {
          return true;
        }
        callAncestor = callAncestor.parent ?? null;
      }
      return false;
    });
  };
  const everyTimerStoresCompanion = handleTimerAssignments.every((handleAssignment) => {
    const assignmentOwner = findEnclosingFunction(handleAssignment);
    if (!assignmentOwner || !isFunctionLike(assignmentOwner)) return false;
    const matchingAssignments = companionAssignments.filter(
      (assignment) =>
        findEnclosingFunction(assignment) === assignmentOwner && !isNullishValue(assignment.right),
    );
    return (
      doMatchingNodesCoverEveryPathBeforeUsage(
        handleAssignment,
        matchingAssignments,
        assignmentOwner,
        context,
      ) || areInvocationsCompanionOwned()
    );
  });
  if (!everyTimerStoresCompanion) return null;
  const isTimerCallbackForHandle = (assignmentOwner: EsTreeNode): boolean => {
    if (!isFunctionLike(assignmentOwner)) return false;
    const timerCall = assignmentOwner.parent;
    const timerAssignment = timerCall?.parent;
    return Boolean(
      isNodeOfType(timerCall, "CallExpression") &&
      timerCall.arguments.some((argument) => argument === assignmentOwner) &&
      isNodeOfType(timerAssignment, "AssignmentExpression") &&
      resolveExpressionKey(timerAssignment.left, context) === usage.handleKey,
    );
  };
  const isCompanionResetSafe = (assignment: EsTreeNode): boolean => {
    const assignmentOwner = findEnclosingFunction(assignment);
    if (!assignmentOwner || !isFunctionLike(assignmentOwner)) return false;
    if (isTimerCallbackForHandle(assignmentOwner)) return true;
    const releases: EsTreeNode[] = [];
    walkAst(assignmentOwner.body, (child: EsTreeNode) => {
      if (child !== assignmentOwner.body && isFunctionLike(child)) return false;
      if (child === releaseNode || doesNodeOrCalledHelperReleaseUsage(child, usage, context)) {
        releases.push(child);
      }
    });
    return (
      doMatchingNodesCoverEveryPathBeforeUsage(assignment, releases, assignmentOwner, context) ||
      doMatchingNodesCoverEveryPathAfterUsage(assignment, releases, context)
    );
  };
  return companionAssignments.every(
    (assignment) => !isNullishValue(assignment.right) || isCompanionResetSafe(assignment),
  )
    ? guard
    : null;
};

const CORRELATED_COMPANION_GUARD_CACHE = new WeakMap<
  EsTreeNode,
  WeakMap<EsTreeNode, EsTreeNodeOfType<"IfStatement"> | null>
>();
const CORRELATED_COMPANION_GUARD_IN_PROGRESS = new WeakMap<EsTreeNode, WeakSet<EsTreeNode>>();

const findCorrelatedCompanionGuardForRelease = (
  releaseNode: EsTreeNode,
  owner: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): EsTreeNodeOfType<"IfStatement"> | null => {
  let resultsByUsage = CORRELATED_COMPANION_GUARD_CACHE.get(releaseNode);
  if (!resultsByUsage) {
    resultsByUsage = new WeakMap();
    CORRELATED_COMPANION_GUARD_CACHE.set(releaseNode, resultsByUsage);
  }
  if (resultsByUsage.has(usage.node)) return resultsByUsage.get(usage.node) ?? null;
  let activeUsages = CORRELATED_COMPANION_GUARD_IN_PROGRESS.get(releaseNode);
  if (!activeUsages) {
    activeUsages = new WeakSet();
    CORRELATED_COMPANION_GUARD_IN_PROGRESS.set(releaseNode, activeUsages);
  }
  if (activeUsages.has(usage.node)) return null;
  activeUsages.add(usage.node);
  const result = findCorrelatedCompanionGuardForReleaseUncached(releaseNode, owner, usage, context);
  activeUsages.delete(usage.node);
  resultsByUsage.set(usage.node, result);
  return result;
};

const hasExecutionBoundaryNotSharedWithUsage = (
  node: EsTreeNode,
  usageNode: EsTreeNode,
  owner: EsTreeNode,
): boolean => {
  const usageAncestors = new Set<EsTreeNode>();
  let usageAncestor: EsTreeNode | null = usageNode;
  while (usageAncestor && usageAncestor !== owner) {
    usageAncestors.add(usageAncestor);
    usageAncestor = usageAncestor.parent ?? null;
  }
  let descendant = node;
  let ancestor = descendant.parent ?? null;
  while (ancestor && ancestor !== owner) {
    const guardedSubtree =
      (isNodeOfType(ancestor, "IfStatement") &&
        (ancestor.consequent === descendant || ancestor.alternate === descendant)) ||
      (isNodeOfType(ancestor, "ConditionalExpression") &&
        (ancestor.consequent === descendant || ancestor.alternate === descendant)) ||
      (isNodeOfType(ancestor, "LogicalExpression") && ancestor.right === descendant) ||
      (isNodeOfType(ancestor, "AssignmentPattern") && ancestor.right === descendant) ||
      ((isNodeOfType(ancestor, "ForStatement") ||
        isNodeOfType(ancestor, "ForInStatement") ||
        isNodeOfType(ancestor, "ForOfStatement") ||
        isNodeOfType(ancestor, "WhileStatement") ||
        isNodeOfType(ancestor, "DoWhileStatement")) &&
        ancestor.body === descendant)
        ? descendant
        : isNodeOfType(ancestor, "SwitchCase")
          ? ancestor
          : null;
    if (guardedSubtree && !usageAncestors.has(guardedSubtree)) return true;
    descendant = ancestor;
    ancestor = descendant.parent ?? null;
  }
  return false;
};

const hasRerunReleaseBeforeUsage = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  allowUnreleasedPathsWithoutUsage = false,
): boolean => {
  if (!isFunctionLike(callback) || !isNodeOfType(callback.body, "BlockStatement")) {
    return false;
  }
  const functionCfg = context.cfg.cfgFor(callback);
  const usageBlock = functionCfg?.blockOf(usage.node);
  const usageStart = getRangeStart(usage.node);
  if (!functionCfg || !usageBlock || usageStart === null) return false;
  const matchingReleaseAnchors: EsTreeNode[] = [];
  walkInsideStatementBlocks(callback.body, (child: EsTreeNode) => {
    if (!isNodeOfType(child, "CallExpression")) return;
    const releaseStart = getRangeStart(child);
    const handleGuard = findDirectHandleGuardForRelease(child, callback, usage, context);
    const releaseBlock = functionCfg.blockOf(child);
    if (
      releaseStart === null ||
      releaseStart >= usageStart ||
      (releaseBlock !== usageBlock && !handleGuard && !allowUnreleasedPathsWithoutUsage) ||
      (!handleGuard && hasExecutionBoundaryNotSharedWithUsage(child, usage.node, callback))
    ) {
      return;
    }
    if (doesReleaseCallMatchUsage(child, usage, context)) {
      matchingReleaseAnchors.push(handleGuard ?? child);
      return;
    }
    const helperFunction = resolveMemoizedLocalFunction(child.callee, context);
    const helperParameterSubstitutions =
      helperFunction && isFunctionLike(helperFunction)
        ? resolveCleanupHelperParameterSubstitutions(helperFunction, child, context, new Map())
        : null;
    if (
      helperFunction &&
      isFunctionLike(helperFunction) &&
      helperParameterSubstitutions &&
      doesCleanupFunctionReleaseUsage(
        helperFunction,
        usage,
        context,
        new Set(),
        helperParameterSubstitutions,
      )
    ) {
      matchingReleaseAnchors.push(handleGuard ?? child);
    }
  });
  return allowUnreleasedPathsWithoutUsage
    ? doMatchingNodesCoverEveryPathBeforeUsage(
        usage.node,
        matchingReleaseAnchors,
        callback,
        context,
      )
    : doNodesCoverEveryPathFromFunctionEntry(callback, matchingReleaseAnchors, context);
};

const hasStableUnmountCleanupForUsage = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const componentFunction = findEnclosingFunction(callback);
  if (
    !componentFunction ||
    (!isNodeOfType(componentFunction, "ArrowFunctionExpression") &&
      !isNodeOfType(componentFunction, "FunctionExpression") &&
      !isNodeOfType(componentFunction, "FunctionDeclaration"))
  ) {
    return false;
  }
  let didFindUnmountCleanup = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (didFindUnmountCleanup) return false;
    if (
      !isNodeOfType(child, "CallExpression") ||
      findEnclosingFunction(child) !== componentFunction
    ) {
      return;
    }
    if (!isCleanupEffectHookCall(child, context)) return;
    const cleanupCallback = getCleanupEffectCallback(child, context);
    if (
      cleanupCallback &&
      cleanupCallback !== callback &&
      callbackReturnsCleanupForUsage(cleanupCallback, usage, context)
    ) {
      didFindUnmountCleanup = true;
      return false;
    }
  });
  return didFindUnmountCleanup;
};

const hasSplitLifecycleCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  usage.handleKey !== null &&
  hasStableUnmountCleanupForUsage(callback, usage, context) &&
  hasRerunReleaseBeforeUsage(callback, usage, context, usage.registrationVerbName === "setTimeout");

const collectBlockingBooleanStates = (
  expression: EsTreeNode,
  blockedExpressionValue: boolean,
  guardNode: EsTreeNode,
  context: RuleContext,
): BooleanGuardState[] => {
  const unwrappedExpression = stripParenExpression(expression);
  if (
    isNodeOfType(unwrappedExpression, "UnaryExpression") &&
    unwrappedExpression.operator === "!"
  ) {
    return collectBlockingBooleanStates(
      unwrappedExpression.argument,
      !blockedExpressionValue,
      guardNode,
      context,
    );
  }
  if (isNodeOfType(unwrappedExpression, "LogicalExpression")) {
    const canEitherOperandBlock =
      (unwrappedExpression.operator === "||" && blockedExpressionValue) ||
      (unwrappedExpression.operator === "&&" && !blockedExpressionValue);
    if (!canEitherOperandBlock) return [];
    return [
      ...collectBlockingBooleanStates(
        unwrappedExpression.left,
        blockedExpressionValue,
        guardNode,
        context,
      ),
      ...collectBlockingBooleanStates(
        unwrappedExpression.right,
        blockedExpressionValue,
        guardNode,
        context,
      ),
    ];
  }
  if (
    isNodeOfType(unwrappedExpression, "BinaryExpression") &&
    ["===", "==", "!==", "!="].includes(unwrappedExpression.operator)
  ) {
    const leftValue = readStaticBoolean(unwrappedExpression.left);
    const rightValue = readStaticBoolean(unwrappedExpression.right);
    const booleanValue = leftValue ?? rightValue;
    const comparedExpression =
      leftValue === null ? unwrappedExpression.left : unwrappedExpression.right;
    const comparedKey = resolveExpressionKey(comparedExpression, context);
    if (booleanValue === null || comparedKey === null) return [];
    const isEquality =
      unwrappedExpression.operator === "===" || unwrappedExpression.operator === "==";
    return [
      {
        bindingIdentifier: isNodeOfType(comparedExpression, "Identifier")
          ? (context.scopes.symbolFor(comparedExpression)?.bindingIdentifier ?? null)
          : null,
        guardNode,
        key: comparedKey,
        value: isEquality === blockedExpressionValue ? booleanValue : !booleanValue,
      },
    ];
  }
  const expressionKey = resolveExpressionKey(unwrappedExpression, context);
  return expressionKey === null
    ? []
    : [
        {
          bindingIdentifier: isNodeOfType(unwrappedExpression, "Identifier")
            ? (context.scopes.symbolFor(unwrappedExpression)?.bindingIdentifier ?? null)
            : null,
          guardNode,
          key: expressionKey,
          value: blockedExpressionValue,
        },
      ];
};

const collectDeferredUsageGuardStates = (
  callback: EsTreeNode,
  usageNode: EsTreeNode,
  context: RuleContext,
  allowAsyncCallback = false,
): BooleanGuardState[] => {
  if (!isFunctionLike(callback) || (callback.async && !allowAsyncCallback)) return [];
  const guardStates: BooleanGuardState[] = [];
  walkAst(callback.body, (child: EsTreeNode) => {
    if (child !== callback.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "IfStatement") &&
      !child.alternate &&
      !canNodeReachLaterNodeWithinFunction(child.consequent, usageNode, callback, context) &&
      doMatchingNodesCoverEveryPathBeforeUsage(usageNode, [child], callback, context)
    ) {
      guardStates.push(...collectBlockingBooleanStates(child.test, true, child, context));
    }
  });
  let descendant = usageNode;
  let ancestor = descendant.parent;
  while (ancestor && ancestor !== callback) {
    if (isNodeOfType(ancestor, "IfStatement") && ancestor.consequent === descendant) {
      guardStates.push(...collectBlockingBooleanStates(ancestor.test, false, ancestor, context));
    }
    descendant = ancestor;
    ancestor = ancestor.parent;
  }
  return guardStates;
};

const cleanupReturnInvalidatesGuard = (
  cleanupReturn: EsTreeNode,
  guardState: BooleanGuardState,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(cleanupReturn, "ReturnStatement") || !cleanupReturn.argument) return false;
  const cleanupFunction = resolveStableValue(cleanupReturn.argument, context);
  if (
    !cleanupFunction ||
    !isFunctionLike(cleanupFunction) ||
    cleanupFunction.async ||
    cleanupFunction.generator
  ) {
    return false;
  }
  let didInvalidateGuard = false;
  walkAst(cleanupFunction.body, (child: EsTreeNode) => {
    if (didInvalidateGuard) return false;
    if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      child.operator === "=" &&
      resolveExpressionKey(child.left, context) === guardState.key &&
      readStaticBoolean(child.right) === guardState.value &&
      context.cfg.isUnconditionalFromEntry(child)
    ) {
      didInvalidateGuard = true;
      return false;
    }
  });
  return didInvalidateGuard;
};

const deferredUsageWritesGuardBeforeUsage = (
  callback: EsTreeNode,
  usageNode: EsTreeNode,
  guardState: BooleanGuardState,
  context: RuleContext,
): boolean => {
  const usageStart = getRangeStart(usageNode);
  if (!isFunctionLike(callback) || usageStart === null) return true;
  let didWriteGuard = false;
  walkAst(callback.body, (child: EsTreeNode) => {
    if (didWriteGuard) return false;
    if (child !== callback.body && isFunctionLike(child)) return false;
    const childStart = getRangeStart(child);
    if (childStart === null || childStart >= usageStart) return;
    const writtenExpression = isNodeOfType(child, "AssignmentExpression")
      ? child.left
      : isNodeOfType(child, "UpdateExpression")
        ? child.argument
        : null;
    if (writtenExpression && resolveExpressionKey(writtenExpression, context) === guardState.key) {
      didWriteGuard = true;
      return false;
    }
  });
  return didWriteGuard;
};

const canInterruptionReachUsageThroughCatch = (
  interruptionNode: EsTreeNode,
  usageNode: EsTreeNode,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  let descendant = interruptionNode;
  let ancestor = descendant.parent;
  while (ancestor && ancestor !== owner) {
    if (
      isNodeOfType(ancestor, "TryStatement") &&
      ancestor.block === descendant &&
      ancestor.handler &&
      canNodeReachLaterNodeWithinFunction(ancestor.handler.body, usageNode, owner, context)
    ) {
      return true;
    }
    descendant = ancestor;
    ancestor = ancestor.parent;
  }
  return false;
};

const isEffectLocalLifecycleGuard = (
  callback: EsTreeNode,
  guardState: BooleanGuardState,
  cleanupFunctions: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  if (!guardState.bindingIdentifier) return false;
  const guardSymbol = context.scopes.symbolFor(guardState.bindingIdentifier);
  if (
    !guardSymbol ||
    (guardSymbol.kind !== "let" && guardSymbol.kind !== "var") ||
    !isNodeOfType(guardSymbol.declarationNode, "VariableDeclarator") ||
    findEnclosingFunction(guardSymbol.declarationNode) !== callback
  ) {
    return false;
  }
  const cleanupFunctionSet = new Set(cleanupFunctions);
  return guardSymbol.references.every((reference) => {
    if (!isWithinAssignmentTarget(reference.identifier)) return true;
    const assignmentTarget = findTransparentExpressionRoot(reference.identifier);
    const assignment = assignmentTarget.parent;
    return (
      isNodeOfType(assignment, "AssignmentExpression") &&
      assignment.operator === "=" &&
      assignment.left === assignmentTarget &&
      readStaticBoolean(assignment.right) === guardState.value &&
      cleanupFunctionSet.has(findEnclosingFunction(assignment) ?? assignment)
    );
  });
};

const isEffectLocalObjectLifecycleGuard = (
  callback: EsTreeNode,
  guardState: BooleanGuardState,
  cleanupFunctions: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const guardMemberExpressions: EsTreeNodeOfType<"MemberExpression">[] = [];
  walkAst(guardState.guardNode, (child: EsTreeNode) => {
    if (
      guardMemberExpressions.length === 0 &&
      isNodeOfType(child, "MemberExpression") &&
      !child.computed &&
      isNodeOfType(child.object, "Identifier") &&
      isNodeOfType(child.property, "Identifier") &&
      resolveExpressionKey(child, context) === guardState.key
    ) {
      guardMemberExpressions.push(child);
      return false;
    }
  });
  const guardMemberExpression = guardMemberExpressions[0];
  if (!guardMemberExpression) return false;
  const objectSymbol = context.scopes.symbolFor(guardMemberExpression.object);
  const initializer = objectSymbol?.initializer
    ? stripParenExpression(objectSymbol.initializer)
    : null;
  if (
    !objectSymbol ||
    objectSymbol.kind !== "const" ||
    !isNodeOfType(objectSymbol.declarationNode, "VariableDeclarator") ||
    findEnclosingFunction(objectSymbol.declarationNode) !== callback ||
    !isNodeOfType(initializer, "ObjectExpression") ||
    initializer.properties.length !== 1
  ) {
    return false;
  }
  const initialProperty = initializer.properties[0];
  if (
    !isNodeOfType(initialProperty, "Property") ||
    getStaticPropertyKeyName(initialProperty) !== getStaticPropertyKeyName(guardMemberExpression) ||
    readStaticBoolean(initialProperty.value) !== !guardState.value
  ) {
    return false;
  }
  const cleanupFunctionSet = new Set(cleanupFunctions);
  return objectSymbol.references.every((reference) => {
    const memberExpression = getOutermostMemberReference(reference.identifier);
    if (
      !isNodeOfType(memberExpression, "MemberExpression") ||
      resolveExpressionKey(memberExpression, context) !== guardState.key
    ) {
      return false;
    }
    if (!isWithinAssignmentTarget(reference.identifier)) return true;
    const assignment = memberExpression.parent;
    return (
      isNodeOfType(assignment, "AssignmentExpression") &&
      assignment.operator === "=" &&
      assignment.left === memberExpression &&
      readStaticBoolean(assignment.right) === guardState.value &&
      cleanupFunctionSet.has(findEnclosingFunction(assignment) ?? assignment)
    );
  });
};

const hasPotentialInterruptionAfterGuard = (
  callback: EsTreeNode,
  guardState: BooleanGuardState,
  usageNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(callback)) return true;
  const guardStart = getRangeStart(guardState.guardNode);
  const usageStart = getRangeStart(usageNode);
  if (guardStart === null || usageStart === null) return true;
  let hasPotentialInterruption = false;
  walkAst(callback.body, (child: EsTreeNode) => {
    if (hasPotentialInterruption) return false;
    if (child !== callback.body && isFunctionLike(child)) return false;
    const childStart = getRangeStart(child);
    if (childStart === null || childStart <= guardStart || childStart >= usageStart) return;
    const isPotentialInterruption =
      isNodeOfType(child, "AwaitExpression") ||
      isNodeOfType(child, "YieldExpression") ||
      (isNodeOfType(child, "CallExpression") &&
        !isProvenNonThrowingBuiltInCall(child, context.scopes));
    if (isPotentialInterruption) {
      if (
        canNodeReachLaterNodeWithinFunction(child, usageNode, callback, context) ||
        canInterruptionReachUsageThroughCatch(child, usageNode, callback, context)
      ) {
        hasPotentialInterruption = true;
        return false;
      }
    }
  });
  return hasPotentialInterruption;
};

const isDeferredHelperInvocationProtectedByEffectLifecycleGuard = (
  callback: EsTreeNode,
  invocationOwner: EsTreeNode,
  invocationCall: EsTreeNode,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const invocationOwnerRoot = findTransparentExpressionRoot(invocationOwner);
  const directInvocation =
    isNodeOfType(invocationOwnerRoot.parent, "CallExpression") &&
    invocationOwnerRoot.parent.callee === invocationOwnerRoot
      ? invocationOwnerRoot.parent
      : findSingleDirectInvocation(invocationOwner, callback, context);
  if (
    !isFunctionLike(invocationOwner) ||
    !invocationOwner.async ||
    invocationOwner.generator ||
    !directInvocation ||
    findEnclosingFunction(directInvocation) !== callback ||
    !collectEffectInvokedFunctions(callback, context.scopes).has(invocationOwner) ||
    !doMatchingNodesCoverEveryPathAfterUsage(directInvocation, cleanupReturns, context)
  ) {
    return false;
  }
  let invocationAncestor = directInvocation.parent;
  while (invocationAncestor && invocationAncestor !== callback) {
    if (
      isNodeOfType(invocationAncestor, "ForStatement") ||
      isNodeOfType(invocationAncestor, "ForInStatement") ||
      isNodeOfType(invocationAncestor, "ForOfStatement") ||
      isNodeOfType(invocationAncestor, "WhileStatement") ||
      isNodeOfType(invocationAncestor, "DoWhileStatement")
    ) {
      return false;
    }
    invocationAncestor = invocationAncestor.parent;
  }
  const cleanupFunctions = cleanupReturns.flatMap((cleanupReturn) => {
    if (!isNodeOfType(cleanupReturn, "ReturnStatement") || !cleanupReturn.argument) return [];
    const cleanupFunction = resolveStableValue(cleanupReturn.argument, context);
    return cleanupFunction && isFunctionLike(cleanupFunction) ? [cleanupFunction] : [];
  });
  if (cleanupFunctions.length !== cleanupReturns.length) return false;
  return collectDeferredUsageGuardStates(invocationOwner, invocationCall, context, true).some(
    (guardState) =>
      (isEffectLocalLifecycleGuard(callback, guardState, cleanupFunctions, context) ||
        isEffectLocalObjectLifecycleGuard(callback, guardState, cleanupFunctions, context)) &&
      !hasPotentialInterruptionAfterGuard(invocationOwner, guardState, invocationCall, context) &&
      !deferredUsageWritesGuardBeforeUsage(invocationOwner, invocationCall, guardState, context) &&
      cleanupReturns.every((cleanupReturn) =>
        cleanupReturnInvalidatesGuard(cleanupReturn, guardState, context),
      ),
  );
};

const hasGuardedAsyncCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const usageFunction = findEnclosingFunction(usage.node);
  const usageExpression = findTransparentExpressionRoot(usage.node);
  const usageAssignment = usageExpression.parent;
  if (
    !usageFunction ||
    !isFunctionLike(usageFunction) ||
    usageFunction === callback ||
    !usageFunction.async ||
    !cleanupReturnsExhaustivelyReleaseUsage(cleanupReturns, usage, context)
  ) {
    return false;
  }
  if (usage.kind === "timer") {
    if (
      usage.handleKey === null ||
      !isNodeOfType(usageAssignment, "AssignmentExpression") ||
      usageAssignment.operator !== "=" ||
      usageAssignment.right !== usageExpression ||
      !resolveNestedTimerStorageSymbol(usageAssignment.left, callback, context)
    )
      return false;
  } else if (
    usage.kind !== "subscribe" ||
    usage.handlerKey === null ||
    usage.receiverKey === null ||
    usage.eventKey === null ||
    (usage.registrationVerbName !== "on" &&
      usage.registrationVerbName !== "addEventListener" &&
      usage.registrationVerbName !== "addListener")
  ) {
    return false;
  } else {
    const registration = usage.node;
    const callee = isNodeOfType(registration, "CallExpression")
      ? stripParenExpression(registration.callee)
      : null;
    if (
      !isNodeOfType(registration, "CallExpression") ||
      !isNodeOfType(callee, "MemberExpression") ||
      resolveStableListenerIdentityKey(callee.object, context) === null ||
      [
        registration.arguments[0],
        registration.arguments[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX],
      ].some(
        (argument) =>
          !isAstNode(argument) ||
          (!isNodeOfType(stripParenExpression(argument), "Literal") &&
            resolveStableListenerIdentityKey(argument, context) === null),
      )
    )
      return false;
    let ancestor = usage.node.parent;
    while (ancestor && ancestor !== usageFunction) {
      if (
        isNodeOfType(ancestor, "ForStatement") ||
        isNodeOfType(ancestor, "ForInStatement") ||
        isNodeOfType(ancestor, "ForOfStatement") ||
        isNodeOfType(ancestor, "WhileStatement") ||
        isNodeOfType(ancestor, "DoWhileStatement")
      )
        return false;
      ancestor = ancestor.parent;
    }
  }
  return isDeferredHelperInvocationProtectedByEffectLifecycleGuard(
    callback,
    usageFunction,
    usage.node,
    cleanupReturns,
    context,
  );
};

const getNumericReactRefCurrentKey = (
  expression: EsTreeNode,
  context: RuleContext,
): string | null => {
  const refSymbol = resolveReactRefSymbol(stripParenExpression(expression), context.scopes);
  const initializer = refSymbol?.initializer ? stripParenExpression(refSymbol.initializer) : null;
  if (!isNodeOfType(initializer, "CallExpression")) return null;
  const initialValue = initializer.arguments?.[0]
    ? stripParenExpression(initializer.arguments[0])
    : null;
  if (!isNodeOfType(initialValue, "Literal") || typeof initialValue.value !== "number") {
    return null;
  }
  return resolveExpressionKey(expression, context);
};

const getBlockingGenerationKey = (expression: EsTreeNode, context: RuleContext): string | null => {
  const test = stripParenExpression(expression);
  if (isNodeOfType(test, "LogicalExpression") && test.operator === "||") {
    return (
      getBlockingGenerationKey(test.left, context) ?? getBlockingGenerationKey(test.right, context)
    );
  }
  if (
    !isNodeOfType(test, "BinaryExpression") ||
    (test.operator !== "!==" && test.operator !== "!=")
  ) {
    return null;
  }
  const leftKey = getNumericReactRefCurrentKey(test.left, context);
  const rightKey = getNumericReactRefCurrentKey(test.right, context);
  const snapshotExpression = leftKey
    ? stripParenExpression(test.right)
    : stripParenExpression(test.left);
  const key = leftKey ?? rightKey;
  return key && isNodeOfType(snapshotExpression, "Identifier") ? key : null;
};

const findGenerationGuardKeyForDeferredUsage = (
  usageFunction: EsTreeNode,
  usageNode: EsTreeNode,
  context: RuleContext,
): string | null => {
  if (!isFunctionLike(usageFunction)) return null;
  let generationKey: string | null = null;
  walkAst(usageFunction.body, (child: EsTreeNode) => {
    if (generationKey) return false;
    if (child !== usageFunction.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "IfStatement") || child.alternate) {
      return;
    }
    const key = getBlockingGenerationKey(child.test, context);
    if (
      !key ||
      canNodeReachLaterNodeWithinFunction(child.consequent, usageNode, usageFunction, context) ||
      !doMatchingNodesCoverEveryPathBeforeUsage(usageNode, [child], usageFunction, context)
    ) {
      return;
    }
    generationKey = key;
  });
  return generationKey;
};

const isGenerationAdvance = (
  node: EsTreeNode,
  generationKey: string,
  context: RuleContext,
): boolean => {
  if (
    isNodeOfType(node, "UpdateExpression") &&
    resolveExpressionKey(node.argument, context) === generationKey
  ) {
    return true;
  }
  if (
    !isNodeOfType(node, "AssignmentExpression") ||
    resolveExpressionKey(node.left, context) !== generationKey ||
    (node.operator !== "+=" && node.operator !== "-=")
  ) {
    return false;
  }
  const amount = stripParenExpression(node.right);
  return isNodeOfType(amount, "Literal") && typeof amount.value === "number" && amount.value !== 0;
};

const functionAdvancesGeneration = (
  owner: EsTreeNode,
  generationKey: string,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(owner)) return false;
  let didAdvanceGeneration = false;
  walkAst(owner.body, (child: EsTreeNode) => {
    if (didAdvanceGeneration) return false;
    if (child !== owner.body && isFunctionLike(child)) return false;
    if (isGenerationAdvance(child, generationKey, context)) {
      didAdvanceGeneration = true;
      return false;
    }
  });
  return didAdvanceGeneration;
};

const cleanupReturnsReleaseUsage = (
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  cleanupReturns.length > 0 &&
  cleanupReturns.every((cleanupReturn) => {
    if (!isNodeOfType(cleanupReturn, "ReturnStatement") || !cleanupReturn.argument) return false;
    const cleanupFunction = resolveStableValue(cleanupReturn.argument, context);
    return Boolean(
      cleanupFunction &&
      isFunctionLike(cleanupFunction) &&
      doesCleanupFunctionReleaseUsage(cleanupFunction, usage, context),
    );
  });

interface RejectedStorageDiscriminant {
  propertyName: string;
  value: string;
}

const resolveStorageDiscriminantObjectKey = (
  expression: EsTreeNode,
  context: RuleContext,
): string | null => {
  const directKey = resolveExpressionKey(expression, context);
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return directKey;
  const stableValue = resolveStableValue(unwrappedExpression, context);
  return stableValue && stableValue !== unwrappedExpression
    ? (resolveExpressionKey(stableValue, context) ?? directKey)
    : directKey;
};

const getRejectedStorageDiscriminant = (
  test: EsTreeNode,
  storageKey: string,
  context: RuleContext,
): RejectedStorageDiscriminant | null => {
  const unwrappedTest = stripParenExpression(test);
  if (
    !isNodeOfType(unwrappedTest, "BinaryExpression") ||
    (unwrappedTest.operator !== "===" && unwrappedTest.operator !== "==")
  ) {
    return null;
  }
  const candidates = [
    { expression: unwrappedTest.left, value: unwrappedTest.right },
    { expression: unwrappedTest.right, value: unwrappedTest.left },
  ];
  for (const { expression, value } of candidates) {
    const memberExpression = stripParenExpression(expression);
    const literalValue = stripParenExpression(value);
    if (
      !isNodeOfType(memberExpression, "MemberExpression") ||
      memberExpression.computed ||
      !isNodeOfType(memberExpression.property, "Identifier") ||
      resolveStorageDiscriminantObjectKey(memberExpression.object, context) !== storageKey ||
      !isNodeOfType(literalValue, "Literal") ||
      typeof literalValue.value !== "string"
    ) {
      continue;
    }
    return { propertyName: memberExpression.property.name, value: literalValue.value };
  }
  return null;
};

const hasExhaustiveStorageDiscriminantGuard = (
  usageFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(usageFunction) || usage.handleKey === null) return false;
  const propertySeparatorIndex = usage.handleKey.lastIndexOf(".");
  if (propertySeparatorIndex === -1) return false;
  const storageKey = usage.handleKey.slice(0, propertySeparatorIndex);
  const rejectedDiscriminants: RejectedStorageDiscriminant[] = [];
  walkAst(usageFunction.body, (child) => {
    if (child !== usageFunction.body && isFunctionLike(child)) return false;
    if (
      !isNodeOfType(child, "IfStatement") ||
      child.alternate !== null ||
      !isEarlyExitStatement(child.consequent) ||
      !doMatchingNodesCoverEveryPathBeforeUsage(usage.node, [child], usageFunction, context)
    ) {
      return;
    }
    const discriminant = getRejectedStorageDiscriminant(child.test, storageKey, context);
    if (discriminant) rejectedDiscriminants.push(discriminant);
  });
  const propertyNames = new Set(rejectedDiscriminants.map(({ propertyName }) => propertyName));
  if (propertyNames.size !== 1) return false;
  const propertyName = [...propertyNames][0];
  const rejectedValues = new Set(rejectedDiscriminants.map(({ value }) => value));
  let componentFunction = findRenderPhaseComponentOrHook(usage.node, context.scopes);
  if (!componentFunction) {
    let lexicalOwner = findEnclosingFunction(usage.node);
    while (lexicalOwner && !componentOrHookDisplayNameForFunction(lexicalOwner)) {
      lexicalOwner = findEnclosingFunction(lexicalOwner);
    }
    componentFunction = lexicalOwner;
  }
  if (!propertyName || !componentFunction || !isFunctionLike(componentFunction)) return false;
  const storedValues = new Set<string>();
  let didFindUnknownStorageWrite = false;
  walkAst(componentFunction.body, (child) => {
    if (didFindUnknownStorageWrite) return false;
    if (!isNodeOfType(child, "AssignmentExpression") || child.operator !== "=") return;
    const assignmentKey = resolveExpressionKey(child.left, context);
    if (assignmentKey === `${storageKey}.${propertyName}`) {
      didFindUnknownStorageWrite = true;
      return false;
    }
    if (assignmentKey !== storageKey) return;
    const assignedValue = stripParenExpression(child.right);
    if (isNodeOfType(assignedValue, "Literal") && assignedValue.value === null) return;
    const resolvedValue = resolveStableValue(assignedValue, context);
    if (!resolvedValue || !isNodeOfType(resolvedValue, "ObjectExpression")) {
      didFindUnknownStorageWrite = true;
      return false;
    }
    const property = resolvedValue.properties.find(
      (candidate) =>
        isNodeOfType(candidate, "Property") && getStaticPropertyKeyName(candidate) === propertyName,
    );
    const propertyValue = isNodeOfType(property, "Property")
      ? stripParenExpression(property.value)
      : null;
    if (
      !propertyValue ||
      !isNodeOfType(propertyValue, "Literal") ||
      typeof propertyValue.value !== "string"
    ) {
      didFindUnknownStorageWrite = true;
      return false;
    }
    storedValues.add(propertyValue.value);
  });
  return (
    !didFindUnknownStorageWrite &&
    storedValues.size > 0 &&
    [...storedValues].every((value) => rejectedValues.has(value))
  );
};

const hasCorrelatedLiveHandleGuard = (
  usageFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(usageFunction) || usage.handleKey === null) return false;
  const usageStart = getRangeStart(usage.node);
  if (usageStart === null) return false;
  const flattenConjunction = (expression: EsTreeNode): EsTreeNode[] => {
    const test = stripParenExpression(expression);
    return isNodeOfType(test, "LogicalExpression") && test.operator === "&&"
      ? [...flattenConjunction(test.left), ...flattenConjunction(test.right)]
      : [test];
  };
  const readNonNullishKey = (expression: EsTreeNode): string | null => {
    const test = stripParenExpression(expression);
    const directKey = resolveExpressionKey(test, context);
    if (directKey) return directKey;
    if (
      !isNodeOfType(test, "BinaryExpression") ||
      (test.operator !== "!==" && test.operator !== "!=")
    ) {
      return null;
    }
    const isNullish = (candidate: EsTreeNode): boolean => {
      const value = stripParenExpression(candidate);
      return (
        (isNodeOfType(value, "Literal") && value.value === null) ||
        (isNodeOfType(value, "Identifier") &&
          value.name === "undefined" &&
          context.scopes.isGlobalReference(value))
      );
    };
    const liveExpression = isNullish(test.left)
      ? test.right
      : isNullish(test.right)
        ? test.left
        : null;
    return liveExpression ? resolveExpressionKey(liveExpression, context) : null;
  };
  const isNullishValue = (expression: EsTreeNode): boolean => {
    const value = stripParenExpression(expression);
    return (
      (isNodeOfType(value, "Literal") && value.value === null) ||
      (isNodeOfType(value, "Identifier") &&
        value.name === "undefined" &&
        context.scopes.isGlobalReference(value))
    );
  };
  const isTimerCallbackForHandle = (owner: EsTreeNode): boolean => {
    if (!isFunctionLike(owner)) return false;
    const timerCall = owner.parent;
    const timerAssignment = timerCall?.parent;
    return Boolean(
      isNodeOfType(timerCall, "CallExpression") &&
      timerCall.arguments.some((argument) => argument === owner) &&
      getCalleeName(timerCall) === "setTimeout" &&
      isNodeOfType(timerAssignment, "AssignmentExpression") &&
      resolveExpressionKey(timerAssignment.left, context) === usage.handleKey,
    );
  };
  const hasReleaseBefore = (node: EsTreeNode): boolean => {
    const owner = findEnclosingFunction(node);
    if (!owner || !isFunctionLike(owner)) return false;
    const releases: EsTreeNode[] = [];
    walkAst(owner.body, (child: EsTreeNode) => {
      if (child !== owner.body && isFunctionLike(child)) return false;
      const childStart = getRangeStart(child);
      const nodeStart = getRangeStart(node);
      if (
        childStart !== null &&
        nodeStart !== null &&
        childStart < nodeStart &&
        doesNodeOrCalledHelperReleaseUsage(child, usage, context)
      ) {
        releases.push(findDirectHandleGuardForRelease(child, owner, usage, context) ?? child);
      }
    });
    return doMatchingNodesCoverEveryPathBeforeUsage(node, releases, owner, context);
  };
  let candidateGuard: EsTreeNodeOfType<"IfStatement"> | null = null;
  let markerKey: string | null = null;
  let identityKey: string | null = null;
  let generationKey: string | null = null;
  walkAst(usageFunction.body, (child: EsTreeNode) => {
    if (candidateGuard || !isNodeOfType(child, "IfStatement")) return;
    const childStart = getRangeStart(child);
    if (
      childStart === null ||
      childStart >= usageStart ||
      canNodeReachLaterNodeWithinFunction(child.consequent, usage.node, usageFunction, context)
    ) {
      return;
    }
    const conjuncts = flattenConjunction(child.test);
    const liveKeys = conjuncts.map(readNonNullishKey).filter((key): key is string => key !== null);
    if (!liveKeys.includes(usage.handleKey ?? "")) return;
    markerKey = liveKeys.find((key) => key !== usage.handleKey) ?? null;
    for (const conjunct of conjuncts) {
      const test = stripParenExpression(conjunct);
      if (
        !isNodeOfType(test, "BinaryExpression") ||
        (test.operator !== "===" && test.operator !== "==")
      ) {
        continue;
      }
      const leftKey = resolveExpressionKey(test.left, context);
      const rightKey = resolveExpressionKey(test.right, context);
      if (leftKey && rightKey) {
        identityKey = leftKey;
        generationKey = rightKey;
        break;
      }
    }
    if (markerKey && identityKey && generationKey) candidateGuard = child;
  });
  if (!candidateGuard || !markerKey || !identityKey || !generationKey) return false;
  let componentFunction = findRenderPhaseComponentOrHook(usage.node, context.scopes);
  if (!componentFunction) {
    let lexicalOwner = findEnclosingFunction(usage.node);
    while (lexicalOwner && !componentOrHookDisplayNameForFunction(lexicalOwner)) {
      lexicalOwner = findEnclosingFunction(lexicalOwner);
    }
    componentFunction = lexicalOwner;
  }
  if (!componentFunction || !isFunctionLike(componentFunction)) return false;
  const markerAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  const identityAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  const generationWrites: EsTreeNode[] = [];
  const handleTimerAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (isNodeOfType(child, "AssignmentExpression")) {
      const assignmentKey = resolveExpressionKey(child.left, context);
      if (assignmentKey === markerKey) markerAssignments.push(child);
      if (assignmentKey === identityKey) identityAssignments.push(child);
      if (assignmentKey === generationKey) generationWrites.push(child);
      if (
        assignmentKey === usage.handleKey &&
        isNodeOfType(stripParenExpression(child.right), "CallExpression") &&
        getCalleeName(stripParenExpression(child.right)) === "setTimeout"
      ) {
        handleTimerAssignments.push(child);
      }
    }
    if (
      isNodeOfType(child, "UpdateExpression") &&
      resolveExpressionKey(child.argument, context) === generationKey
    ) {
      generationWrites.push(child);
    }
  });
  if (handleTimerAssignments.length === 0) return false;
  const markerInitialization =
    markerAssignments.length > 0
      ? resolveReactRefCurrentReceiverSymbol(markerAssignments[0].left, context)?.initializer
      : null;
  const markerInitialValue =
    markerInitialization && isNodeOfType(markerInitialization, "CallExpression")
      ? markerInitialization.arguments[0]
      : null;
  if (
    !markerInitialValue ||
    !isAstNode(markerInitialValue) ||
    !isNullishValue(markerInitialValue)
  ) {
    return false;
  }
  const everyTimerStoresMarker = handleTimerAssignments.every((handleAssignment) => {
    const owner = findEnclosingFunction(handleAssignment);
    if (!owner || !isFunctionLike(owner)) return false;
    const matchingMarkerAssignments = markerAssignments.filter(
      (assignment) =>
        findEnclosingFunction(assignment) === owner && !isNullishValue(assignment.right),
    );
    return doMatchingNodesCoverEveryPathBeforeUsage(
      handleAssignment,
      matchingMarkerAssignments,
      owner,
      context,
    );
  });
  if (!everyTimerStoresMarker) return false;
  const unsafeMarkerAssignments = markerAssignments.filter(
    (assignment) =>
      isNullishValue(assignment.right) &&
      !isTimerCallbackForHandle(findEnclosingFunction(assignment) ?? assignment) &&
      !hasReleaseBefore(assignment),
  );
  if (unsafeMarkerAssignments.length > 0) {
    return false;
  }
  if (
    identityAssignments.some(
      (assignment) => resolveExpressionKey(assignment.right, context) !== generationKey,
    ) ||
    generationWrites.some((write) => !hasReleaseBefore(write))
  ) {
    return false;
  }
  return true;
};

const hasLiveHandleOverwriteProtection = (
  usageFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const handleKey = usage.handleKey;
  if (!isFunctionLike(usageFunction) || handleKey === null) return false;
  const usageStart = getRangeStart(usage.node);
  if (usageStart === null) return false;
  let ancestor = usage.node.parent;
  while (ancestor && ancestor !== usageFunction) {
    if (
      isNodeOfType(ancestor, "IfStatement") &&
      isAstDescendant(usage.node, ancestor.consequent) &&
      flattenLogicalAndChain(stripParenExpression(ancestor.test)).some((test) => {
        const predicate = stripParenExpression(test);
        return (
          (isNodeOfType(predicate, "BinaryExpression") ||
            isNodeOfType(predicate, "UnaryExpression")) &&
          doesTestRejectLiveExpressionKey(predicate, handleKey, context, new Map())
        );
      })
    )
      return true;
    ancestor = ancestor.parent;
  }
  let didFindEarlyReturnGuard = false;
  const releaseBeforeReplacementAnchors: EsTreeNode[] = [];
  walkAst(usageFunction.body, (child: EsTreeNode) => {
    if (didFindEarlyReturnGuard) return false;
    if (child !== usageFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "IfStatement") &&
      !child.alternate &&
      doesTestRequireLiveExpressionKey(child.test, handleKey, context) &&
      !canNodeReachLaterNodeWithinFunction(child.consequent, usage.node, usageFunction, context) &&
      doMatchingNodesCoverEveryPathBeforeUsage(usage.node, [child], usageFunction, context)
    ) {
      didFindEarlyReturnGuard = true;
      return false;
    }
    const childStart = getRangeStart(child);
    if (
      childStart === null ||
      childStart >= usageStart ||
      !doesNodeOrCalledHelperReleaseUsage(child, usage, context)
    ) {
      return;
    }
    const handleGuard = findDirectHandleGuardForRelease(child, usageFunction, usage, context);
    releaseBeforeReplacementAnchors.push(handleGuard ?? child);
  });
  return (
    didFindEarlyReturnGuard ||
    hasCorrelatedLiveHandleGuard(usageFunction, usage, context) ||
    hasExhaustiveStorageDiscriminantGuard(usageFunction, usage, context) ||
    doMatchingNodesCoverEveryPathBeforeUsage(
      usage.node,
      releaseBeforeReplacementAnchors,
      usageFunction,
      context,
    )
  );
};

const getUsageCallbackKey = (usage: SubscribeLikeUsage, context: RuleContext): string | null => {
  if (usage.kind === "subscribe") {
    return (
      usage.handlerKey ?? resolveExpressionKey(getSubscribeUsageCallbackArgument(usage), context)
    );
  }
  if (usage.kind !== "timer" || !isNodeOfType(usage.node, "CallExpression")) return null;
  return resolveExpressionKey(usage.node.arguments?.[0], context);
};

const getFunctionIdentityKeys = (
  functionNode: EsTreeNode,
  context: RuleContext,
): ReadonlySet<string> => {
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  return new Set(
    [
      resolveExpressionKey(functionNode, context),
      resolveExpressionKey(bindingIdentifier, context),
    ].filter((identityKey): identityKey is string => identityKey !== null),
  );
};

const doesCleanupOwnUsageAfterRegistration = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean =>
  cleanupReturnsExhaustivelyReleaseUsage(cleanupReturns, usage, context) &&
  doMatchingNodesCoverEveryPathAfterUsage(
    resolveCleanupPathAnchor(usage.node, callback, context),
    cleanupReturns,
    context,
  );

const doesNodeOrCalledHelperReleaseUsage = (
  node: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  visitedFunctions: Set<EsTreeNode> = new Set(),
): boolean => {
  if (doesReleaseCallMatchUsage(node, usage, context)) return true;
  const callNode = isNodeOfType(node, "ChainExpression") ? node.expression : node;
  if (!isNodeOfType(callNode, "CallExpression")) return false;
  if (hasLocalCallableSubscriptionResult(usage, context)) {
    const callee = stripParenExpression(callNode.callee);
    const symbol = isNodeOfType(callee, "Identifier") ? context.scopes.symbolFor(callee) : null;
    if (
      !symbol ||
      !isSymbolReadOnly(symbol) ||
      !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
    )
      return false;
  }
  const stableHelperValue = resolveStableValue(callNode.callee, context);
  const helperFunction = isFunctionLike(stableHelperValue)
    ? stableHelperValue
    : resolveMemoizedLocalFunction(callNode.callee, context);
  const parameterSubstitutions =
    helperFunction && isFunctionLike(helperFunction)
      ? resolveCleanupHelperParameterSubstitutions(helperFunction, callNode, context, new Map())
      : null;
  const doesHelperReleaseUsage = Boolean(
    helperFunction &&
    isFunctionLike(helperFunction) &&
    parameterSubstitutions &&
    !helperFunction.async &&
    !helperFunction.generator &&
    doesCleanupFunctionReleaseUsage(
      helperFunction,
      usage,
      context,
      new Set(visitedFunctions),
      parameterSubstitutions,
      true,
    ),
  );
  return doesHelperReleaseUsage;
};

const resolveNestedTimerStorageSymbol = (
  assignmentTarget: EsTreeNode,
  callback: EsTreeNode,
  context: RuleContext,
): SymbolDescriptor | null => {
  const unwrappedTarget = stripParenExpression(assignmentTarget);
  if (isNodeOfType(unwrappedTarget, "Identifier")) {
    const symbol = context.scopes.symbolFor(unwrappedTarget);
    return symbol &&
      (symbol.kind === "let" || symbol.kind === "var") &&
      isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
      findEnclosingFunction(symbol.declarationNode) === callback
      ? symbol
      : null;
  }
  const refSymbol = resolveReactRefSymbol(unwrappedTarget, context.scopes, {
    resolveNamedAliases: true,
  });
  if (refSymbol) return refSymbol;
  let storageObject: EsTreeNode = unwrappedTarget;
  while (isNodeOfType(storageObject, "MemberExpression")) {
    storageObject = stripParenExpression(storageObject.object);
  }
  if (!isNodeOfType(storageObject, "Identifier")) return null;
  const storageSymbol = context.scopes.symbolFor(storageObject);
  const initializer = storageSymbol?.initializer
    ? stripParenExpression(storageSymbol.initializer)
    : null;
  return storageSymbol &&
    storageSymbol.kind === "const" &&
    isNodeOfType(storageSymbol.declarationNode, "VariableDeclarator") &&
    isNodeOfType(initializer, "ObjectExpression") &&
    findEnclosingFunction(storageSymbol.declarationNode) === callback
    ? storageSymbol
    : null;
};

const getOutermostMemberReference = (identifier: EsTreeNode): EsTreeNode => {
  let expression: EsTreeNode = identifier;
  while (
    isNodeOfType(expression.parent, "MemberExpression") &&
    expression.parent.object === expression
  ) {
    expression = expression.parent;
  }
  return findTransparentExpressionRoot(expression);
};

const getTimerCallbackIdentityKeys = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): ReadonlySet<string> => {
  const callbackIdentityKeys = new Set<string>();
  const invocationCallbackIdentityKeys = new Set<string>();
  const callbackKey = getUsageCallbackKey(usage, context);
  if (callbackKey) callbackIdentityKeys.add(callbackKey);
  if (usage.kind !== "timer" || !isNodeOfType(usage.node, "CallExpression")) {
    return callbackIdentityKeys;
  }
  const callbackArgument = usage.node.arguments[0];
  if (!callbackArgument || !isNodeOfType(callbackArgument, "Identifier")) {
    return callbackIdentityKeys;
  }
  const callbackSymbol = context.scopes.symbolFor(callbackArgument);
  const usageFunction = callbackSymbol
    ? findEnclosingFunction(callbackSymbol.bindingIdentifier)
    : null;
  if (!callbackSymbol || !usageFunction || !isFunctionLike(usageFunction)) {
    return callbackIdentityKeys;
  }
  const callbackParameterIndex = usageFunction.params.findIndex(
    (parameter) => parameter === callbackSymbol.bindingIdentifier,
  );
  const functionBindingIdentifier = getFunctionBindingIdentifier(usageFunction);
  const functionSymbol = functionBindingIdentifier
    ? context.scopes.symbolFor(functionBindingIdentifier)
    : null;
  if (callbackParameterIndex < 0 || !functionSymbol) return callbackIdentityKeys;
  for (const reference of functionSymbol.references) {
    const invocationCall = findDirectCallForReference(reference.identifier);
    if (!isNodeOfType(invocationCall, "CallExpression")) {
      return callbackIdentityKeys;
    }
    const invocationArgument = invocationCall.arguments[callbackParameterIndex];
    if (!invocationArgument || !isAstNode(invocationArgument)) {
      return callbackIdentityKeys;
    }
    const invocationCallbackKey = resolveExpressionKey(invocationArgument, context);
    if (invocationCallbackKey) invocationCallbackIdentityKeys.add(invocationCallbackKey);
  }
  for (const identityKey of invocationCallbackIdentityKeys) {
    callbackIdentityKeys.add(identityKey);
  }
  return callbackIdentityKeys;
};

const isTimerCallbackForSameHandle = (
  functionNode: EsTreeNode,
  usage: SubscribeLikeUsage,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(functionNode) || usage.handleKey === null) return false;
  const functionIdentityKeys = getFunctionIdentityKeys(functionNode, context);
  return allUsages.some((candidateUsage) => {
    if (
      candidateUsage.kind !== "timer" ||
      candidateUsage.handleKey !== usage.handleKey ||
      findEnclosingFunction(candidateUsage.node) === functionNode
    ) {
      return false;
    }
    const candidateCallbackIdentityKeys = getTimerCallbackIdentityKeys(candidateUsage, context);
    return [...functionIdentityKeys].some((identityKey) =>
      candidateCallbackIdentityKeys.has(identityKey),
    );
  });
};

const hasUsingDeclaration = (statements: ReadonlyArray<EsTreeNode>): boolean =>
  statements.some(
    (statement) =>
      isNodeOfType(statement, "VariableDeclaration") &&
      (statement.kind === "using" || statement.kind === "await using"),
  );

const isTerminalSetupInvocation = (invocation: EsTreeNode, setupTail: EsTreeNode): boolean => {
  let current = invocation.parent;
  if (!isNodeOfType(current, "ExpressionStatement") || current.expression !== invocation) {
    return false;
  }
  while (current !== setupTail) {
    const parent: EsTreeNode | null | undefined = current.parent;
    if (
      !(
        (isNodeOfType(parent, "BlockStatement") &&
          parent.body.at(-1) === current &&
          !hasUsingDeclaration(parent.body)) ||
        (isNodeOfType(parent, "IfStatement") &&
          (parent.consequent === current || parent.alternate === current)) ||
        (isNodeOfType(parent, "TryStatement") && !parent.finalizer) ||
        (isNodeOfType(parent, "CatchClause") && parent.body === current)
      )
    ) {
      return false;
    }
    current = parent;
  }
  return true;
};

const isTryInvocationBeforeCatch = (firstCall: EsTreeNode, catchCall: EsTreeNode): boolean => {
  const block = firstCall.parent?.parent;
  const tryStatement = block?.parent;
  return (
    isNodeOfType(tryStatement, "TryStatement") &&
    tryStatement.block === block &&
    tryStatement.handler !== null &&
    tryStatement.handler !== undefined &&
    isAstDescendant(catchCall, tryStatement.handler)
  );
};

const hasOnlyNativeTimeoutValues = (symbol: SymbolDescriptor, context: RuleContext): boolean => {
  const initializer = symbol.initializer;
  if (initializer && (!isNodeOfType(initializer, "Literal") || initializer.value !== null)) {
    return false;
  }
  return symbol.references.every((reference) => {
    const target = findTransparentExpressionRoot(reference.identifier);
    const consumer = target.parent;
    if (!isWithinAssignmentTarget(reference.identifier)) {
      return (
        (isNodeOfType(consumer, "IfStatement") && consumer.test === target) ||
        (isNodeOfType(consumer, "CallExpression") &&
          consumer.arguments.length === 1 &&
          consumer.arguments[0] === target &&
          isNodeOfType(consumer.callee, "Identifier") &&
          isProvenUnmodifiedGlobalNamespaceReference(
            consumer.callee,
            "clearTimeout",
            context.scopes,
            undefined,
            true,
          ))
      );
    }
    const assignment = consumer;
    if (
      !isNodeOfType(assignment, "AssignmentExpression") ||
      assignment.operator !== "=" ||
      assignment.left !== target
    ) {
      return false;
    }
    const value = stripParenExpression(assignment.right);
    if (isNodeOfType(value, "Literal")) return value.value === null;
    return (
      isNodeOfType(value, "CallExpression") &&
      isNodeOfType(value.callee, "Identifier") &&
      isProvenUnmodifiedGlobalNamespaceReference(
        value.callee,
        "setTimeout",
        context.scopes,
        undefined,
        true,
      )
    );
  });
};

const hasDirectNativeTimeoutCleanup = (
  cleanup: EsTreeNode,
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.length !== 0 ||
    !isNodeOfType(cleanup.body, "BlockStatement")
  )
    return false;
  let releasesUsage = false;
  for (const statement of cleanup.body.body) {
    let release = statement;
    let guard: EsTreeNode | undefined;
    if (isNodeOfType(statement, "IfStatement")) {
      if (statement.alternate || !isNodeOfType(statement.test, "Identifier")) return false;
      guard = statement.test;
      release = statement.consequent;
      if (isNodeOfType(release, "BlockStatement")) {
        const onlyStatement = release.body[0];
        if (!onlyStatement || release.body.length !== 1) return false;
        release = onlyStatement;
      }
    }
    if (!isNodeOfType(release, "ExpressionStatement")) return false;
    const call = release.expression;
    if (
      !isNodeOfType(call, "CallExpression") ||
      call.optional ||
      !isNodeOfType(call.callee, "Identifier") ||
      !isProvenUnmodifiedGlobalNamespaceReference(
        call.callee,
        "clearTimeout",
        context.scopes,
        undefined,
        true,
      ) ||
      call.arguments.length !== 1 ||
      !isNodeOfType(call.arguments[0], "Identifier")
    ) {
      return false;
    }
    const storage = resolveNestedTimerStorageSymbol(call.arguments[0], callback, context);
    if (
      !storage ||
      (guard && context.scopes.symbolFor(guard) !== storage) ||
      !hasOnlyNativeTimeoutValues(storage, context)
    ) {
      return false;
    }
    if (doesReleaseCallMatchUsage(call, usage, context)) releasesUsage = true;
  }
  return releasesUsage;
};

const hasDynamicTimerProviderAccess = (context: RuleContext): boolean => {
  let unsafe = false;
  walkAst(context.scopes.rootScope.node, (node: EsTreeNode) => {
    if (unsafe) return false;
    if (isNodeOfType(node, "WithStatement")) unsafe = true;
    if (isNodeOfType(node, "CallExpression")) {
      const callee = stripParenExpression(node.callee);
      if (isNodeOfType(callee, "Identifier") && callee.name === "eval") unsafe = true;
    }
    if (isNodeOfType(node, "Identifier")) {
      if (
        (node.name === "setTimeout" || node.name === "clearTimeout") &&
        context.scopes.isGlobalReference(node) &&
        isWithinAssignmentTarget(node)
      ) {
        unsafe = true;
      }
      return;
    }
    if (
      isNodeOfType(node, "MemberExpression") &&
      isProvenGlobalObjectReference(node.object, context.scopes)
    ) {
      const name = getResolvedStaticPropertyName(node, context.scopes);
      if (
        (name === null || name === "setTimeout" || name === "clearTimeout") &&
        isWithinAssignmentTarget(node)
      ) {
        unsafe = true;
      }
    }
  });
  return unsafe;
};

const hasExclusiveEffectTimerHelperInvocations = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  usageFunction: EsTreeNode,
  invocations: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(callback) ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !isFunctionLike(usageFunction) ||
    !isNodeOfType(usageFunction.body, "BlockStatement") ||
    usageFunction.body.body.length !== 1 ||
    usageFunction.params.length !== 1 ||
    !isNodeOfType(usage.node, "CallExpression") ||
    !isNodeOfType(usage.node.callee, "Identifier") ||
    usage.node.callee.name !== "setTimeout" ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      usage.node.callee,
      "setTimeout",
      context.scopes,
      undefined,
      true,
    ) ||
    usage.node.arguments.length !== 2
  ) {
    return false;
  }
  const setupTail = callback.body.body.at(-2);
  const cleanupReturn = callback.body.body.at(-1);
  if (
    !setupTail ||
    hasUsingDeclaration(callback.body.body) ||
    !isNodeOfType(cleanupReturn, "ReturnStatement") ||
    !cleanupReturn.argument ||
    !isFunctionLike(cleanupReturn.argument)
  ) {
    return false;
  }
  if (!hasDirectNativeTimeoutCleanup(cleanupReturn.argument, callback, usage, context))
    return false;

  const [callbackArgument, delay] = usage.node.arguments;
  const parameter = usageFunction.params[0];
  if (
    !callbackArgument ||
    !isFunctionLike(callbackArgument) ||
    !isNodeOfType(delay, "Identifier") ||
    !isNodeOfType(parameter, "Identifier") ||
    context.scopes.symbolFor(delay)?.bindingIdentifier !== parameter
  ) {
    return false;
  }
  const assignment = usage.node.parent;
  const statement = usageFunction.body.body[0];
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.right !== usage.node ||
    !isNodeOfType(assignment.left, "Identifier") ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    statement.expression !== assignment
  ) {
    return false;
  }

  const storage = resolveNestedTimerStorageSymbol(assignment.left, callback, context);
  if (!storage || !isNodeOfType(storage.declarationNode, "VariableDeclarator")) return false;
  const declaration = storage.declarationNode.parent;
  const initializer = storage.declarationNode.init;
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.parent !== callback.body ||
    (initializer !== null &&
      initializer !== undefined &&
      (!isNodeOfType(initializer, "Literal") || initializer.value !== null))
  ) {
    return false;
  }
  const storageReadyAt = getNodeEndIndex(declaration);
  if (storageReadyAt < 0) return false;

  if (hasDynamicTimerProviderAccess(context)) return false;

  const validInvocations = invocations.every((invocation) => {
    if (
      !isNodeOfType(invocation, "CallExpression") ||
      invocation.optional ||
      invocation.arguments.length !== 1
    ) {
      return false;
    }
    if (
      getNodeStartIndex(invocation) < storageReadyAt ||
      !isTerminalSetupInvocation(invocation, setupTail)
    ) {
      return false;
    }
    const argument = invocation.arguments[0];
    if (!argument || !isAstNode(argument)) return false;
    const delayExpression = stripParenExpression(argument);
    const symbol = isNodeOfType(delayExpression, "Identifier")
      ? context.scopes.symbolFor(delayExpression)
      : null;
    const value = symbol ? getDirectConstInitializer(symbol) : delayExpression;
    if (
      !isNodeOfType(value, "Literal") ||
      typeof value.value !== "number" ||
      !Number.isFinite(value.value)
    ) {
      return false;
    }

    return true;
  });
  if (!validInvocations) return false;

  // Once the native timer has been allocated, only the initialized local
  // binding write and return from the helper remain. A terminal try call can reach its catch
  // only before allocation, so the catch can safely schedule the same handle.
  return invocations.every((invocation, index) =>
    invocations
      .slice(index + 1)
      .every(
        (other) =>
          areNodesInMutuallyExclusiveBranches(invocation, other) ||
          isTryInvocationBeforeCatch(invocation, other) ||
          isTryInvocationBeforeCatch(other, invocation),
      ),
  );
};

const hasOnlyOwnedTimerHelperInvocations = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  usageFunction: EsTreeNode,
  functionSymbol: SymbolDescriptor,
  context: RuleContext,
): boolean => {
  const invocationsByOwner = new Map<EsTreeNode, EsTreeNode[]>();
  let directEffectInvocationCount = 0;
  for (const reference of functionSymbol.references) {
    const invocationCall = findDirectCallForReference(reference.identifier);
    const invocationOwner = invocationCall ? findEnclosingFunction(invocationCall) : null;
    if (!invocationCall || !invocationOwner || !isFunctionLike(invocationOwner)) return false;
    if (invocationOwner === callback) {
      directEffectInvocationCount += 1;
    } else if (!isTimerCallbackForSameHandle(invocationOwner, usage, [usage], context)) {
      return false;
    }
    const ownerInvocations = invocationsByOwner.get(invocationOwner) ?? [];
    ownerInvocations.push(invocationCall);
    invocationsByOwner.set(invocationOwner, ownerInvocations);
  }
  if (directEffectInvocationCount > 1) {
    const directInvocations = invocationsByOwner.get(callback);
    return (
      invocationsByOwner.size === 1 &&
      directInvocations !== undefined &&
      hasExclusiveEffectTimerHelperInvocations(
        callback,
        usage,
        usageFunction,
        directInvocations,
        context,
      )
    );
  }
  return [...invocationsByOwner.entries()].every(([invocationOwner, invocations]) =>
    invocations.every((invocation, invocationIndex) =>
      invocations
        .slice(invocationIndex + 1)
        .every(
          (laterInvocation) =>
            !canNodeReachLaterNodeWithinFunction(
              invocation,
              laterInvocation,
              invocationOwner,
              context,
            ) &&
            !canNodeReachLaterNodeWithinFunction(
              laterInvocation,
              invocation,
              invocationOwner,
              context,
            ),
        ),
    ),
  );
};

const hasOnlySafeHandleStorageAssignments = (
  usage: SubscribeLikeUsage,
  handleStorageSymbol: SymbolDescriptor,
  usageAssignment: EsTreeNodeOfType<"AssignmentExpression">,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  context: RuleContext,
): boolean =>
  handleStorageSymbol.references.every((reference) => {
    const assignmentTarget = getOutermostMemberReference(reference.identifier);
    if (resolveExpressionKey(assignmentTarget, context) !== usage.handleKey) {
      return isNodeOfType(usageAssignment.left, "Identifier");
    }
    if (!isWithinAssignmentTarget(reference.identifier)) return true;
    const assignment = assignmentTarget.parent;
    if (assignment === usageAssignment) return true;
    if (
      !isNodeOfType(assignment, "AssignmentExpression") ||
      assignment.operator !== "=" ||
      assignment.left !== assignmentTarget
    ) {
      return false;
    }
    const assignedValue = stripParenExpression(assignment.right);
    const assignmentOwner = findEnclosingFunction(assignment);
    const assignedTimerUsage = allUsages.find(
      (candidateUsage) =>
        candidateUsage.kind === "timer" &&
        candidateUsage.node === assignedValue &&
        candidateUsage.handleKey === usage.handleKey,
    );
    const currentUsageOwner = findEnclosingFunction(usage.node);
    const currentUsageOwnerKeys = currentUsageOwner
      ? getFunctionIdentityKeys(currentUsageOwner, context)
      : new Set<string>();
    if (
      assignedTimerUsage &&
      ((assignmentOwner &&
        isTimerCallbackForSameHandle(assignmentOwner, usage, allUsages, context)) ||
        currentUsageOwnerKeys.has(getUsageCallbackKey(assignedTimerUsage, context) ?? ""))
    ) {
      return true;
    }
    if (assignedTimerUsage && assignmentOwner === currentUsageOwner) {
      const assignmentStatement = findTransparentExpressionRoot(assignment).parent;
      const assignmentBlock = assignmentStatement?.parent;
      if (
        !isNodeOfType(assignmentStatement, "ExpressionStatement") ||
        !isNodeOfType(assignmentBlock, "BlockStatement")
      ) {
        return false;
      }
      const previousStatement =
        assignmentBlock.body[
          assignmentBlock.body.findIndex((statement) => statement === assignmentStatement) - 1
        ];
      const releaseCall = isNodeOfType(previousStatement, "ExpressionStatement")
        ? stripParenExpression(previousStatement.expression)
        : null;
      return Boolean(
        isNodeOfType(releaseCall, "CallExpression") &&
        isNodeOfType(releaseCall.callee, "Identifier") &&
        context.scopes.isGlobalReference(releaseCall.callee) &&
        doesReleaseCallMatchUsage(releaseCall, usage, context),
      );
    }
    const isEmptyHandleReset =
      (isNodeOfType(assignedValue, "Literal") &&
        (assignedValue.value === null ||
          (usage.registrationVerbName === "requestAnimationFrame" && assignedValue.value === 0))) ||
      (isNodeOfType(assignedValue, "Identifier") &&
        assignedValue.name === "undefined" &&
        context.scopes.isGlobalReference(assignedValue));
    if (!isEmptyHandleReset || !assignmentOwner || !isFunctionLike(assignmentOwner)) return false;
    if (
      isTimerCallbackForSameHandle(assignmentOwner, usage, allUsages, context) ||
      (usage.registrationVerbName === "requestAnimationFrame" &&
        getFunctionIdentityKeys(assignmentOwner, context).has(
          getUsageCallbackKey(usage, context) ?? "",
        ) &&
        canNodeReachLaterNodeWithinFunction(assignment, usage.node, assignmentOwner, context))
    )
      return true;
    const matchingReleaseCalls: EsTreeNode[] = [];
    walkAst(assignmentOwner.body, (child: EsTreeNode) => {
      if (child !== assignmentOwner.body && isFunctionLike(child)) return false;
      if (doesNodeOrCalledHelperReleaseUsage(child, usage, context)) {
        matchingReleaseCalls.push(child);
      }
    });
    return doMatchingNodesCoverEveryPathBeforeUsage(
      assignment,
      matchingReleaseCalls,
      assignmentOwner,
      context,
    );
  });

const isEffectOwnedDirectTimerCollection = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const collectionSymbol = resolveDirectResourcePushCollectionSymbol(usage.node, context);
  return Boolean(
    collectionSymbol && findEnclosingFunction(collectionSymbol.declarationNode) === callback,
  );
};

const isSelfReschedulingOneShotTimer = (
  usage: SubscribeLikeUsage,
  usageFunction: EsTreeNode,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  context: RuleContext,
): boolean => {
  if (
    usage.registrationVerbName !== "setTimeout" &&
    usage.registrationVerbName !== "requestAnimationFrame"
  )
    return false;
  const functionIdentityKeys = getFunctionIdentityKeys(usageFunction, context);
  if (!functionIdentityKeys.has(getUsageCallbackKey(usage, context) ?? "")) return false;
  const selfSchedulingUsages = allUsages.filter(
    (candidateUsage) =>
      candidateUsage.kind === "timer" &&
      findEnclosingFunction(candidateUsage.node) === usageFunction &&
      functionIdentityKeys.has(getUsageCallbackKey(candidateUsage, context) ?? ""),
  );
  return selfSchedulingUsages.length === 1 && selfSchedulingUsages[0] === usage;
};

const readDirectCallStatement = (statement: EsTreeNode | undefined) => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const expression = stripParenExpression(statement.expression);
  return isNodeOfType(expression, "CallExpression") && !expression.optional ? expression : null;
};

const isExactGlobalTimerCall = (
  call: EsTreeNode,
  name: string,
  context: RuleContext,
): call is EsTreeNodeOfType<"CallExpression"> =>
  isNodeOfType(call, "CallExpression") &&
  !call.optional &&
  isNodeOfType(call.callee, "Identifier") &&
  call.callee.name === name &&
  context.scopes.isGlobalReference(call.callee);

const readPrivateTimeoutClear = (
  statement: EsTreeNode | undefined,
  storage: SymbolDescriptor,
  context: RuleContext,
) => {
  const call = readDirectCallStatement(statement);
  if (!call || !isExactGlobalTimerCall(call, "clearTimeout", context)) return null;
  const [handle, ...otherArguments] = call.arguments;
  return !otherArguments.length &&
    isNodeOfType(handle, "Identifier") &&
    context.scopes.symbolFor(handle) === storage
    ? { call, handle }
    : null;
};

const readWindowListenerStatement = (
  statement: EsTreeNode | undefined,
  method: "addEventListener" | "removeEventListener",
  context: RuleContext,
) => {
  const call = readDirectCallStatement(statement);
  if (!call) return null;
  const [name, handler, ...additional] = call.arguments;
  const member = call.callee;
  if (
    additional.length ||
    !isNodeOfType(name, "Literal") ||
    typeof name.value !== "string" ||
    !isNodeOfType(handler, "Identifier") ||
    !isNodeOfType(member, "MemberExpression") ||
    member.computed ||
    member.optional ||
    !isNodeOfType(member.property, "Identifier") ||
    member.property.name !== method ||
    !isNodeOfType(member.object, "Identifier") ||
    member.object.name !== "window" ||
    !context.scopes.isGlobalReference(member.object) ||
    !isProvenUnmodifiedGlobalNamespaceReference(member.object, null, context.scopes, method, true)
  ) {
    return null;
  }
  return { call, name: name.value, handler, window: member.object };
};

const isTerminalBooleanReactStateNotification = (
  statement: EsTreeNode,
  effect: EsTreeNode,
  context: RuleContext,
): boolean => {
  const terminal = readDirectCallStatement(statement);
  if (!terminal || !isNodeOfType(terminal.callee, "Identifier")) return false;
  const [value] = terminal.arguments;
  if (
    terminal.arguments.length !== 1 ||
    !isNodeOfType(value, "Literal") ||
    typeof value.value !== "boolean"
  ) {
    return false;
  }
  const pair = resolveReactUseStatePair(terminal.callee, context.scopes);
  const init = pair?.declarator.init;
  const component = findEnclosingFunction(effect);
  if (
    !pair ||
    !component ||
    !isFunctionLike(component) ||
    findEnclosingFunction(pair.declarator) !== component ||
    !isNodeOfType(pair.declarator.parent, "VariableDeclaration") ||
    pair.declarator.parent.kind !== "const" ||
    pair.declarator.parent.parent !== component.body ||
    pair.declarator.range[1] >= effect.range[0] ||
    context.scopes.symbolFor(terminal.callee) !== pair.setterSymbol ||
    !isSymbolReadOnly(pair.setterSymbol) ||
    pair.setterSymbol.references.length !== 1 ||
    !hasCompleteSymbolReferences(
      pair.setterSymbol,
      context.scopes.rootScope.node,
      context.scopes,
    ) ||
    !isNodeOfType(init, "CallExpression") ||
    init.optional ||
    !isNodeOfType(init.callee, "Identifier") ||
    !isNodeOfType(context.scopes.symbolFor(init.callee)?.declarationNode, "ImportSpecifier")
  ) {
    return false;
  }
  const imported = resolveImportedApiReference(init.callee, context.scopes);
  return imported?.source === "react" && imported.importedName === "useState";
};

const hasQualifiedTerminalReactNotificationHost = (
  effect: EsTreeNode,
  context: RuleContext,
): boolean => {
  const component = findEnclosingFunction(effect);
  return Boolean(
    component &&
    hasPrivateReactDomRenderProps(component, context.scopes) &&
    hasClosedReactValueImports(context.scopes, true) &&
    hasQualifiedSharedWindowTimeoutReactHost(context.filename),
  );
};

const readClosedTimeoutReplacement = (
  declaration: EsTreeNode,
  storage: SymbolDescriptor,
  effect: EsTreeNode,
  context: RuleContext,
) => {
  if (!isNodeOfType(declaration, "VariableDeclaration") || declaration.kind !== "const")
    return null;
  const [binding, ...otherBindings] = declaration.declarations;
  if (otherBindings.length || !binding || !isNodeOfType(binding.id, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(binding.id);
  const handler = binding.init;
  if (
    !symbol ||
    !isSymbolReadOnly(symbol) ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes) ||
    !isNodeOfType(handler, "ArrowFunctionExpression") ||
    handler.async ||
    handler.params.length ||
    !isNodeOfType(handler.body, "BlockStatement")
  ) {
    return null;
  }
  const [clear, replace, terminal, ...otherStatements] = handler.body.body;
  const released = readPrivateTimeoutClear(clear, storage, context);
  if (
    !released ||
    otherStatements.length ||
    !isNodeOfType(replace, "ExpressionStatement") ||
    (terminal && !isTerminalBooleanReactStateNotification(terminal, effect, context))
  ) {
    return null;
  }
  const assignment = stripParenExpression(replace.expression);
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    !isNodeOfType(assignment.left, "Identifier") ||
    context.scopes.symbolFor(assignment.left) !== storage ||
    !isExactGlobalTimerCall(assignment.right, "setTimeout", context)
  ) {
    return null;
  }
  const [timerCallback, delay, ...otherArguments] = assignment.right.arguments;
  if (
    otherArguments.length ||
    !isNodeOfType(timerCallback, "ArrowFunctionExpression") ||
    !isNodeOfType(delay, "Literal") ||
    typeof delay.value !== "number" ||
    !Number.isFinite(delay.value)
  ) {
    return null;
  }
  return { symbol, scheduled: assignment.right, assigned: assignment.left, released, terminal };
};

const hasClosedSharedWindowTimeoutCleanup = (
  effect: EsTreeNode,
  usage: SubscribeLikeUsage,
  storage: SymbolDescriptor,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  context: RuleContext,
): boolean => {
  const hook = effect.parent;
  if (
    storage.kind !== "let" ||
    storage.initializer ||
    !hasCompleteSymbolReferences(storage, context.scopes.rootScope.node, context.scopes) ||
    !isNodeOfType(effect, "ArrowFunctionExpression") ||
    effect.async ||
    effect.params.length ||
    !isNodeOfType(effect.body, "BlockStatement") ||
    !isNodeOfType(hook, "CallExpression") ||
    hook.optional ||
    hook.arguments[0] !== effect ||
    !isNodeOfType(hook.callee, "Identifier") ||
    context.scopes.symbolFor(hook.callee)?.kind !== "import"
  ) {
    return false;
  }
  const imported = resolveImportedApiReference(hook.callee, context.scopes);
  if (
    imported?.source !== "react" ||
    imported.importedName !== "useEffect" ||
    !context.filename ||
    !isAbsolute(context.filename) ||
    hasConfiguredReactHookOverride(context.filename)
  ) {
    return false;
  }

  const [local, first, second, listenFirst, listenSecond, returned, ...extra] = effect.body.body;
  if (
    extra.length ||
    !isNodeOfType(local, "VariableDeclaration") ||
    local.declarations.length !== 1 ||
    local.declarations[0] !== storage.declarationNode ||
    !first ||
    !second ||
    !isNodeOfType(returned, "ReturnStatement") ||
    cleanupReturns.length !== 1 ||
    cleanupReturns[0] !== returned ||
    !isNodeOfType(returned.argument, "ArrowFunctionExpression") ||
    returned.argument.async ||
    returned.argument.params.length ||
    !isNodeOfType(returned.argument.body, "BlockStatement")
  ) {
    return false;
  }
  const [clear, removeFirst, removeSecond, ...cleanupExtra] = returned.argument.body.body;
  const released = readPrivateTimeoutClear(clear, storage, context);
  if (!released || cleanupExtra.length) return false;
  const expectedRefs = new Set<EsTreeNode>([released.handle]);
  const expectedGlobals = new Set<EsTreeNode>([released.call.callee]);
  let containsUsage = false;
  let containsTerminalStateNotification = false;
  for (const [declaration, registration, removal] of [
    [first, listenFirst, removeFirst],
    [second, listenSecond, removeSecond],
  ] as const) {
    const handler = readClosedTimeoutReplacement(declaration, storage, effect, context);
    const register = readWindowListenerStatement(registration, "addEventListener", context);
    const unregister = readWindowListenerStatement(removal, "removeEventListener", context);
    if (
      !handler ||
      !register ||
      !unregister ||
      register.name !== unregister.name ||
      context.scopes.symbolFor(register.handler) !== handler.symbol ||
      context.scopes.symbolFor(unregister.handler) !== handler.symbol ||
      handler.symbol.references.length !== 2 ||
      !handler.symbol.references.every(
        ({ identifier }) => identifier === register.handler || identifier === unregister.handler,
      ) ||
      !["setTimeout", "clearTimeout"].every((name) =>
        isProvenUnmodifiedGlobalNamespaceReference(
          register.window,
          null,
          context.scopes,
          name,
          true,
        ),
      )
    ) {
      return false;
    }
    expectedRefs.add(handler.assigned);
    expectedRefs.add(handler.released.handle);
    expectedGlobals.add(handler.released.call.callee);
    expectedGlobals.add(handler.scheduled.callee);
    expectedGlobals.add(register.window);
    expectedGlobals.add(unregister.window);
    const listenerUsage = allUsages.find((entry) => entry.node === register.call);
    if (
      !listenerUsage ||
      listenerUsage.kind !== "subscribe" ||
      !doesCleanupOwnUsageAfterRegistration(effect, listenerUsage, cleanupReturns, context)
    ) {
      return false;
    }
    containsUsage ||= handler.scheduled === usage.node;
    containsTerminalStateNotification ||= Boolean(handler.terminal);
  }
  if (
    !containsUsage ||
    (containsTerminalStateNotification
      ? !hasQualifiedTerminalReactNotificationHost(effect, context)
      : !hasClosedReactValueImports(context.scopes)) ||
    storage.references.length !== expectedRefs.size ||
    !storage.references.every(({ identifier }) => expectedRefs.has(identifier))
  ) {
    return false;
  }

  let closed = true;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (!closed || isKeyedDraftTypeReference(node)) return false;
    closed = !(
      isNodeOfType(node, "ThisExpression") ||
      (isNodeOfType(node, "Identifier") &&
        context.scopes.isGlobalReference(node) &&
        !expectedGlobals.has(node))
    );
  });
  return closed;
};

const hasEffectOwnedNestedTimerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const usageFunction = findEnclosingFunction(usage.node);
  const usageExpression = findTransparentExpressionRoot(usage.node);
  const usageAssignment = usageExpression.parent;
  const isAssignedHandle =
    usage.handleKey !== null &&
    isNodeOfType(usageAssignment, "AssignmentExpression") &&
    usageAssignment.operator === "=" &&
    usageAssignment.right === usageExpression;
  const handleStorageSymbol = isAssignedHandle
    ? resolveNestedTimerStorageSymbol(usageAssignment.left, callback, context)
    : null;
  const isOwnedCollection = isEffectOwnedDirectTimerCollection(callback, usage, context);
  if (
    usage.kind !== "timer" ||
    !usageFunction ||
    !isFunctionLike(usageFunction) ||
    usageFunction === callback ||
    usageFunction.async ||
    usageFunction.generator ||
    (!handleStorageSymbol && !isOwnedCollection) ||
    !cleanupReturnsExhaustivelyReleaseUsage(cleanupReturns, usage, context)
  ) {
    return false;
  }
  if (
    handleStorageSymbol &&
    isNodeOfType(usageAssignment, "AssignmentExpression") &&
    !hasOnlySafeHandleStorageAssignments(
      usage,
      handleStorageSymbol,
      usageAssignment,
      allUsages,
      context,
    ) &&
    !hasClosedSharedWindowTimeoutCleanup(
      callback,
      usage,
      handleStorageSymbol,
      cleanupReturns,
      allUsages,
      context,
    )
  ) {
    return false;
  }
  if (isTimerCallbackForSameHandle(usageFunction, usage, allUsages, context)) {
    return true;
  }
  const functionBindingIdentifier = getFunctionBindingIdentifier(usageFunction);
  const functionSymbol = functionBindingIdentifier
    ? context.scopes.symbolFor(functionBindingIdentifier)
    : null;
  if (!functionSymbol || functionSymbol.references.length === 0) return false;
  const singleInvocationCall =
    functionSymbol.references.length === 1
      ? findDirectCallForReference(functionSymbol.references[0].identifier)
      : null;
  const isSelfRescheduling = isSelfReschedulingOneShotTimer(
    usage,
    usageFunction,
    allUsages,
    context,
  );
  if (
    handleStorageSymbol &&
    !isSelfRescheduling &&
    !hasLiveHandleOverwriteProtection(usageFunction, usage, context) &&
    !singleInvocationCall &&
    !hasOnlyOwnedTimerHelperInvocations(callback, usage, usageFunction, functionSymbol, context)
  ) {
    return false;
  }
  let usageAncestor: EsTreeNode | null | undefined = usage.node.parent;
  while (usageAncestor && usageAncestor !== usageFunction) {
    if (
      handleStorageSymbol &&
      (isNodeOfType(usageAncestor, "ForStatement") ||
        isNodeOfType(usageAncestor, "ForInStatement") ||
        isNodeOfType(usageAncestor, "ForOfStatement") ||
        isNodeOfType(usageAncestor, "WhileStatement") ||
        isNodeOfType(usageAncestor, "DoWhileStatement"))
    ) {
      return false;
    }
    usageAncestor = usageAncestor.parent;
  }
  const selfSchedulingReferences = functionSymbol.references.filter(
    (reference) =>
      isSelfRescheduling &&
      isAstDescendant(reference.identifier, usage.node) &&
      getUsageCallbackKey(usage, context) === resolveExpressionKey(reference.identifier, context),
  );
  if (
    isSelfRescheduling &&
    (selfSchedulingReferences.length !== 1 || functionSymbol.references.length !== 2)
  ) {
    return false;
  }
  const synchronouslyInvokedFunctions = collectSynchronouslyEffectInvokedFunctions(
    callback,
    context.scopes,
  );
  return functionSymbol.references.every((reference) => {
    const referenceKey = resolveExpressionKey(reference.identifier, context);
    const referenceParent = findTransparentExpressionRoot(reference.identifier).parent;
    if (selfSchedulingReferences.some((candidate) => candidate === reference)) return true;
    const callbackOwnerUsage = allUsages.find(
      (candidateUsage) =>
        candidateUsage !== usage &&
        referenceKey !== null &&
        getUsageCallbackKey(candidateUsage, context) === referenceKey &&
        (isAstDescendant(reference.identifier, candidateUsage.node) ||
          (referenceParent && doesReleaseCallMatchUsage(referenceParent, candidateUsage, context))),
    );
    const callbackOwnerArgument = callbackOwnerUsage
      ? getSubscribeUsageCallbackArgument(callbackOwnerUsage)
      : null;
    if (
      callbackOwnerUsage &&
      !(
        callbackOwnerArgument &&
        isFunctionLike(callbackOwnerArgument) &&
        callbackOwnerArgument.async
      ) &&
      doesCleanupOwnUsageAfterRegistration(callback, callbackOwnerUsage, cleanupReturns, context)
    ) {
      return true;
    }
    const invocationCall = findDirectCallForReference(reference.identifier);
    if (!invocationCall) return false;
    const invocationOwner = findEnclosingFunction(invocationCall);
    if (!invocationOwner || !isFunctionLike(invocationOwner) || invocationOwner === usageFunction) {
      return false;
    }
    if (invocationOwner.generator) return false;
    if (invocationOwner.async) {
      return isDeferredHelperInvocationProtectedByEffectLifecycleGuard(
        callback,
        invocationOwner,
        invocationCall,
        cleanupReturns,
        context,
      );
    }
    if (isTimerCallbackForSameHandle(invocationOwner, usage, allUsages, context)) {
      return true;
    }
    if (invocationOwner === callback) {
      return doMatchingNodesCoverEveryPathAfterUsage(
        resolveCleanupPathAnchor(invocationCall, callback, context),
        cleanupReturns,
        context,
      );
    }
    const invocationOwnerKeys = getFunctionIdentityKeys(invocationOwner, context);
    const ownerUsage = allUsages.find((candidateUsage) => {
      if (candidateUsage === usage) return false;
      const callbackArgument = getSubscribeUsageCallbackArgument(candidateUsage);
      const resolvedCallback = callbackArgument
        ? resolveStableValue(callbackArgument, context)
        : null;
      return (
        invocationOwnerKeys.has(getUsageCallbackKey(candidateUsage, context) ?? "") ||
        resolvedCallback === invocationOwner
      );
    });
    if (ownerUsage) {
      return doesCleanupOwnUsageAfterRegistration(callback, ownerUsage, cleanupReturns, context);
    }
    return (
      synchronouslyInvokedFunctions.has(invocationOwner) &&
      doMatchingNodesCoverEveryPathAfterUsage(
        resolveCleanupPathAnchor(invocationCall, callback, context),
        cleanupReturns,
        context,
      )
    );
  });
};

const getOwnedFunctionReference = (
  reference: EsTreeNode,
  usageFunction: EsTreeNode,
  usageNode: EsTreeNode,
  callback: EsTreeNode,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): OwnedFunctionReference | null => {
  const directCall = findDirectCallForReference(reference);
  if (directCall) {
    const referenceOwner = findEnclosingFunction(directCall);
    if (
      referenceOwner &&
      referenceOwner !== usageFunction &&
      collectSynchronouslyEffectInvokedFunctions(callback).has(referenceOwner)
    ) {
      return { generationKey: null };
    }
    const generationKey = referenceOwner
      ? findGenerationGuardKeyForDeferredUsage(referenceOwner, directCall, context)
      : null;
    return generationKey ? { generationKey } : null;
  }
  const referenceRoot = findTransparentExpressionRoot(reference);
  const schedulerCall = referenceRoot.parent;
  if (
    !isNodeOfType(schedulerCall, "CallExpression") ||
    !schedulerCall.arguments.some((argument) => argument === referenceRoot) ||
    getNativeTimerCallee(schedulerCall.callee, context.scopes)?.name !== "setTimeout"
  ) {
    return null;
  }
  const schedulerUsage: SubscribeLikeUsage = {
    kind: "timer",
    node: schedulerCall,
    resourceName: "setTimeout",
    handleKey: findAssignedResourceKey(schedulerCall, context),
    receiverKey: null,
    registrationVerbName: "setTimeout",
    eventKey: null,
    handlerKey: null,
  };
  const generationKey = findGenerationGuardKeyForDeferredUsage(usageFunction, usageNode, context);
  return schedulerUsage.handleKey !== null &&
    cleanupReturnsReleaseUsage(cleanupReturns, schedulerUsage, context) &&
    generationKey
    ? { generationKey }
    : null;
};

const hasGuardedRefOwnedNestedCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const usageFunction = findEnclosingFunction(usage.node);
  const usageExpression = findTransparentExpressionRoot(usage.node);
  const usageAssignment = usageExpression.parent;
  if (
    (usage.kind !== "subscribe" && usage.kind !== "timer") ||
    usage.handleKey === null ||
    !usageFunction ||
    !isFunctionLike(usageFunction) ||
    usageFunction === callback ||
    usageFunction.async ||
    usageFunction.generator ||
    !isNodeOfType(usageAssignment, "AssignmentExpression") ||
    usageAssignment.operator !== "=" ||
    usageAssignment.right !== usageExpression ||
    !resolveReactRefSymbol(stripParenExpression(usageAssignment.left), context.scopes) ||
    !collectSynchronouslyEffectInvokedFunctions(callback).has(usageFunction) ||
    !cleanupReturnsReleaseUsage(cleanupReturns, usage, context) ||
    !doNodesCoverEveryPathFromFunctionEntry(callback, cleanupReturns, context)
  ) {
    return false;
  }
  const cleanupFunctions = cleanupReturns.flatMap((cleanupReturn) => {
    if (!isNodeOfType(cleanupReturn, "ReturnStatement") || !cleanupReturn.argument) return [];
    const cleanupFunction = resolveStableValue(cleanupReturn.argument, context);
    return cleanupFunction && isFunctionLike(cleanupFunction) ? [cleanupFunction] : [];
  });
  const bindingIdentifier = getFunctionBindingIdentifier(usageFunction);
  const functionSymbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  if (!functionSymbol || functionSymbol.references.length === 0) return false;
  const ownedReferences = functionSymbol.references.map((reference) =>
    getOwnedFunctionReference(
      reference.identifier,
      usageFunction,
      usage.node,
      callback,
      cleanupReturns,
      context,
    ),
  );
  if (ownedReferences.some((reference) => reference === null)) return false;
  const generationKeys = new Set(
    ownedReferences.flatMap((reference) =>
      reference?.generationKey ? [reference.generationKey] : [],
    ),
  );
  if (generationKeys.size !== 1) return false;
  const generationKey = generationKeys.values().next().value;
  if (typeof generationKey !== "string") return false;
  const invokedFunctions = collectSynchronouslyEffectInvokedFunctions(callback);
  return [...invokedFunctions, ...cleanupFunctions].some((owner) =>
    functionAdvancesGeneration(owner, generationKey, context),
  );
};

const hasGuardedDeferredCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  if (hasGuardedRefOwnedNestedCleanup(callback, usage, cleanupReturns, context)) {
    return true;
  }
  const usageFunction = findEnclosingFunction(usage.node);
  const promiseChainCall = usageFunction ? getPromiseChainCallForCallback(usageFunction) : null;
  if (
    (usage.kind !== "subscribe" && usage.kind !== "timer") ||
    usage.handleKey === null ||
    !usageFunction ||
    !isFunctionLike(usageFunction) ||
    usageFunction === callback ||
    usageFunction.async ||
    usageFunction.generator ||
    !isNodeOfType(usage.node, "CallExpression") ||
    (usage.kind === "timer" &&
      (!isNodeOfType(usage.node.callee, "Identifier") ||
        !context.scopes.isGlobalReference(usage.node.callee))) ||
    !promiseChainCall ||
    !collectEffectInvokedFunctions(callback, context.scopes).has(usageFunction) ||
    !doMatchingNodesCoverEveryPathAfterUsage(promiseChainCall, cleanupReturns, context)
  ) {
    return false;
  }
  if (usage.kind === "subscribe") {
    const promiseCallee = isNodeOfType(promiseChainCall, "CallExpression")
      ? stripParenExpression(promiseChainCall.callee)
      : null;
    if (
      findEnclosingFunction(promiseChainCall) !== callback ||
      !isNodeOfType(promiseCallee, "MemberExpression") ||
      !isSubscriptionPromise(promiseCallee.object, context.scopes)
    ) {
      return false;
    }
    const callbackBinding = isNodeOfType(usageFunction, "FunctionExpression")
      ? usageFunction.id
      : null;
    if (callbackBinding) {
      const callbackSymbol = context.scopes.symbolFor(callbackBinding);
      if (!callbackSymbol || callbackSymbol.references.length > 0) return false;
    }
  }
  const usageExpression = findTransparentExpressionRoot(usage.node);
  const usageAssignment = usageExpression.parent;
  if (
    !isNodeOfType(usageAssignment, "AssignmentExpression") ||
    usageAssignment.operator !== "=" ||
    usageAssignment.right !== usageExpression ||
    !isNodeOfType(usageAssignment.left, "Identifier")
  ) {
    return false;
  }
  const handleSymbol = context.scopes.symbolFor(usageAssignment.left);
  if (
    !handleSymbol ||
    (handleSymbol.kind !== "let" && handleSymbol.kind !== "var") ||
    !isNodeOfType(handleSymbol.declarationNode, "VariableDeclarator") ||
    findEnclosingFunction(handleSymbol.declarationNode) !== callback
  ) {
    return false;
  }
  const cleanupFunctions = cleanupReturns.flatMap((cleanupReturn) => {
    if (!isNodeOfType(cleanupReturn, "ReturnStatement") || !cleanupReturn.argument) return [];
    const cleanupFunction = resolveStableValue(cleanupReturn.argument, context);
    return cleanupFunction && isFunctionLike(cleanupFunction) ? [cleanupFunction] : [];
  });
  if (cleanupFunctions.length !== cleanupReturns.length) return false;
  const globalReleaseProofsByCleanup = new Map<EsTreeNode, GlobalReleaseProof[]>();
  for (const cleanupFunction of cleanupFunctions) {
    if (!isFunctionLike(cleanupFunction)) return false;
    const globalReleaseProofs: GlobalReleaseProof[] = [];
    walkAst(cleanupFunction.body, (child: EsTreeNode) => {
      if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
      if (
        isNodeOfType(child, "CallExpression") &&
        (usage.kind === "subscribe" || isNodeOfType(child.callee, "Identifier")) &&
        (usage.kind === "subscribe" || context.scopes.isGlobalReference(child.callee)) &&
        doesReleaseCallMatchUsage(child, usage, context)
      ) {
        const releaseCallee = stripParenExpression(child.callee);
        const releasedHandle = stripParenExpression(
          isNodeOfType(releaseCallee, "MemberExpression") ? releaseCallee.object : releaseCallee,
        );
        if (
          usage.kind === "subscribe" &&
          (!isNodeOfType(releasedHandle, "Identifier") ||
            context.scopes.symbolFor(releasedHandle)?.id !== handleSymbol.id)
        ) {
          return;
        }
        const handleGuard = findDirectHandleGuardForRelease(child, cleanupFunction, usage, context);
        const releaseExpression = findTransparentExpressionRoot(child);
        const logicalGuard = releaseExpression.parent;
        const logicalReleaseGuard =
          isNodeOfType(logicalGuard, "LogicalExpression") &&
          logicalGuard.operator === "&&" &&
          logicalGuard.right === releaseExpression
            ? logicalGuard
            : null;
        const guardTest = handleGuard?.test ?? logicalReleaseGuard?.left;
        if (usage.kind === "subscribe" && guardTest) {
          const availabilityTest = stripParenExpression(guardTest);
          const availabilityOperands = isNodeOfType(availabilityTest, "BinaryExpression")
            ? [availabilityTest.left, availabilityTest.right]
            : isNodeOfType(availabilityTest, "UnaryExpression")
              ? [availabilityTest.argument]
              : [availabilityTest];
          const hasDirectHandleOperand = availabilityOperands.some((operand) => {
            const availabilityOperand = stripParenExpression(operand);
            return (
              isNodeOfType(availabilityOperand, "Identifier") &&
              context.scopes.symbolFor(availabilityOperand)?.id === handleSymbol.id
            );
          });
          if (!hasDirectHandleOperand) return;
        }
        const isEarlyHandleExit =
          usage.kind === "subscribe" &&
          handleGuard !== null &&
          !isAstDescendant(child, handleGuard.consequent);
        if (isEarlyHandleExit && handleGuard) {
          globalReleaseProofs.push({
            anchor: handleGuard.consequent,
            call: child,
            handleGuard: null,
          });
        }
        let releaseAnchor: EsTreeNode = isEarlyHandleExit ? child : (handleGuard ?? child);
        if (
          !handleGuard &&
          usage.kind === "subscribe" &&
          usage.handleKey !== null &&
          logicalReleaseGuard &&
          doesTestRequireLiveExpressionKey(logicalReleaseGuard.left, usage.handleKey, context)
        ) {
          releaseAnchor = logicalReleaseGuard;
        }

        globalReleaseProofs.push({
          anchor: releaseAnchor,
          call: child,
          handleGuard: isEarlyHandleExit ? null : handleGuard,
        });
      }
    });
    if (
      !doNodesCoverEveryPathFromFunctionEntry(
        cleanupFunction,
        globalReleaseProofs.map((releaseProof) => releaseProof.anchor),
        context,
      )
    ) {
      return false;
    }
    globalReleaseProofsByCleanup.set(cleanupFunction, globalReleaseProofs);
  }
  const handleAssignments = handleSymbol.references.filter((reference) =>
    isWithinAssignmentTarget(reference.identifier),
  );
  const hasUsageAssignment = handleAssignments.some(
    (handleAssignment) =>
      findTransparentExpressionRoot(handleAssignment.identifier).parent === usageAssignment,
  );
  const timerArguments = usage.kind === "timer" ? usage.node.arguments : [];
  const hasUnsafeHandleAssignment = handleAssignments.some((handleAssignment) => {
    const assignmentTarget = findTransparentExpressionRoot(handleAssignment.identifier);
    const assignment = assignmentTarget.parent;
    if (assignment === usageAssignment) return false;
    if (
      !isNodeOfType(assignment, "AssignmentExpression") ||
      assignment.operator !== "=" ||
      assignment.left !== assignmentTarget
    ) {
      return true;
    }
    const assignedValue = stripParenExpression(assignment.right);
    const isNullishReset =
      (isNodeOfType(assignedValue, "Literal") && assignedValue.value === null) ||
      (isNodeOfType(assignedValue, "Identifier") &&
        assignedValue.name === "undefined" &&
        context.scopes.isGlobalReference(assignedValue));
    if (!isNullishReset) return true;
    const assignmentFunction = findEnclosingFunction(assignment);
    const isResetInOwnCallback =
      usage.kind === "timer" &&
      assignmentFunction &&
      isFunctionLike(assignmentFunction) &&
      timerArguments.some((argument) => {
        const callback = stripParenExpression(argument);
        return isFunctionLike(callback) && callback === assignmentFunction;
      });
    if (isResetInOwnCallback) return false;
    const cleanupFunction = findEnclosingFunction(assignment);
    const globalReleaseProofs = cleanupFunction
      ? globalReleaseProofsByCleanup.get(cleanupFunction)
      : undefined;
    return !(
      cleanupFunction &&
      globalReleaseProofs &&
      doMatchingNodesCoverEveryPathBeforeUsage(
        assignment,
        globalReleaseProofs.map((releaseProof) =>
          releaseProof.handleGuard &&
          isAstDescendant(assignment, releaseProof.handleGuard.consequent)
            ? releaseProof.call
            : releaseProof.anchor,
        ),
        cleanupFunction,
        context,
      )
    );
  });
  if (!hasUsageAssignment || hasUnsafeHandleAssignment) {
    return false;
  }
  let usageAncestor: EsTreeNode | null | undefined = usage.node.parent;
  while (
    usageAncestor &&
    usageAncestor !== (usage.kind === "subscribe" ? callback : usageFunction)
  ) {
    if (
      isNodeOfType(usageAncestor, "ForStatement") ||
      isNodeOfType(usageAncestor, "ForInStatement") ||
      isNodeOfType(usageAncestor, "ForOfStatement") ||
      isNodeOfType(usageAncestor, "WhileStatement") ||
      isNodeOfType(usageAncestor, "DoWhileStatement")
    ) {
      return false;
    }
    usageAncestor = usageAncestor.parent;
  }
  let hasPotentialInterruption = false;
  for (const argument of usage.node.arguments ?? []) {
    walkAst(argument, (argumentChild: EsTreeNode) => {
      if (hasPotentialInterruption) return false;
      if (isFunctionLike(argumentChild)) return false;
      const isPotentialInterruption =
        isNodeOfType(argumentChild, "AwaitExpression") ||
        isNodeOfType(argumentChild, "YieldExpression") ||
        (isNodeOfType(argumentChild, "CallExpression") &&
          !isProvenNonThrowingBuiltInCall(argumentChild, context.scopes));
      if (isPotentialInterruption) {
        hasPotentialInterruption = true;
        return false;
      }
    });
  }
  if (hasPotentialInterruption) return false;
  return collectDeferredUsageGuardStates(usageFunction, usage.node, context).some(
    (guardState) =>
      isEffectLocalLifecycleGuard(callback, guardState, cleanupFunctions, context) &&
      !hasPotentialInterruptionAfterGuard(usageFunction, guardState, usage.node, context) &&
      !deferredUsageWritesGuardBeforeUsage(usageFunction, usage.node, guardState, context) &&
      cleanupReturns.every((cleanupReturn) =>
        cleanupReturnInvalidatesGuard(cleanupReturn, guardState, context),
      ),
  );
};

const readSynchronousSingleCleanupCall = (
  functionNode: EsTreeNode,
): EsTreeNodeOfType<"CallExpression"> | null => {
  if (!isFunctionLike(functionNode) || functionNode.async || functionNode.generator) return null;
  const [statement] = isNodeOfType(functionNode.body, "BlockStatement")
    ? functionNode.body.body
    : [];
  const expression =
    isNodeOfType(functionNode.body, "BlockStatement") &&
    functionNode.body.body.length === 1 &&
    isNodeOfType(statement, "ExpressionStatement")
      ? statement.expression
      : getSingleReturnExpression(functionNode);
  const call = expression ? stripParenExpression(expression) : null;
  return isNodeOfType(call, "CallExpression") && !call.optional ? call : null;
};

const hasUncertainCleanupRegistryMethods = (context: RuleContext): boolean => {
  const program = context.scopes.rootScope.node;
  const cached = CLEANUP_REGISTRY_PROTOTYPE_ACCESS_BY_PROGRAM.get(program);
  if (cached !== undefined) return cached;
  let hasUncertainMethods = false;
  walkAst(program, (node) => {
    if (hasUncertainMethods) return false;
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const name = getResolvedStaticPropertyName(node, context.scopes, {
        allowConstNumericLiteral: true,
        stringifyNonStringLiterals: true,
      });
      hasUncertainMethods = name === null || PROTOTYPE_ACCESS_NAMES.has(name);
    }
    hasUncertainMethods ||= isProvenGlobalNamespaceReference(node, "Reflect", context.scopes);
    if (isNodeOfType(node, "Identifier") && (node.name === "eval" || node.name === "Function")) {
      hasUncertainMethods ||= context.scopes.isGlobalReference(node);
    }
  });
  CLEANUP_REGISTRY_PROTOTYPE_ACCESS_BY_PROGRAM.set(program, hasUncertainMethods);
  return hasUncertainMethods;
};

const resolveForwardedCleanupRegistry = (
  cleanupFunction: EsTreeNode,
  effectBody: EsTreeNode,
  cleanupReturn: EsTreeNode,
  context: RuleContext,
): SymbolDescriptor | null => {
  let replayFunction = cleanupFunction;
  const visited = new Set<EsTreeNode>();
  for (;;) {
    if (
      !isFunctionLike(replayFunction) ||
      replayFunction.params.length !== 0 ||
      visited.has(replayFunction)
    ) {
      return null;
    }
    visited.add(replayFunction);
    const replayCall = readSynchronousSingleCleanupCall(replayFunction);
    if (!replayCall) return null;
    const replayCallee = stripParenExpression(replayCall.callee);
    if (!isNodeOfType(replayCallee, "Identifier")) {
      if (
        replayFunction === cleanupFunction ||
        !isNodeOfType(replayCallee, "MemberExpression") ||
        replayCallee.optional ||
        getStaticPropertyKeyName(replayCallee) !== "forEach" ||
        replayCall.arguments.length !== 1
      ) {
        return null;
      }
      const [callback] = replayCall.arguments;
      if (!isFunctionLike(callback) || callback.params.length !== 1) return null;
      const [disposer] = callback.params;
      const invoke = readSynchronousSingleCleanupCall(callback);
      const invokedValue = invoke ? stripParenExpression(invoke.callee) : null;
      const parameterSymbol = isNodeOfType(disposer, "Identifier")
        ? context.scopes.symbolFor(disposer)
        : null;
      return invoke &&
        invoke.arguments.length === 0 &&
        isNodeOfType(invokedValue, "Identifier") &&
        parameterSymbol &&
        context.scopes.symbolFor(invokedValue) === parameterSymbol
        ? context.scopes.symbolFor(stripParenExpression(replayCallee.object))
        : null;
    }
    const helper = context.scopes.symbolFor(replayCallee);
    const declaration = helper?.declarationNode;
    if (
      replayCall.arguments.length !== 0 ||
      helper?.kind !== "const" ||
      !helper.initializer ||
      !isNodeOfType(declaration, "VariableDeclarator") ||
      declaration.id !== helper.bindingIdentifier ||
      declaration.parent?.parent !== effectBody ||
      declaration.range[0] >= cleanupReturn.range[0] ||
      helper.references.length !== 1 ||
      helper.references[0].flag !== "read" ||
      !hasCompleteSymbolReferences(helper, context.scopes.rootScope.node, context.scopes)
    ) {
      return null;
    }
    replayFunction = stripParenExpression(helper.initializer);
  }
};

const cleanupRegistryReleasesUsage = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(callback) || !isNodeOfType(callback.body, "BlockStatement")) return false;
  const cleanupRegistrySymbols = new Set<SymbolDescriptor>();
  const directRegistrySymbols = new Set<SymbolDescriptor>();
  const replayedCleanupReturns: EsTreeNode[] = [];
  walkAst(callback.body, (child: EsTreeNode) => {
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = stripParenExpression(child.callee);
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      getCalleeName(child) !== "push" ||
      !isNodeOfType(callee.object, "Identifier")
    ) {
      return;
    }
    const cleanupValue = child.arguments[0];
    if (!cleanupValue || !isAstNode(cleanupValue)) return;
    const unwrappedCleanupValue = stripParenExpression(cleanupValue);
    const cleanupFunction = isFunctionLike(unwrappedCleanupValue)
      ? unwrappedCleanupValue
      : resolveStableValue(cleanupValue, context);
    if (!cleanupFunction || !isFunctionLike(cleanupFunction)) {
      return;
    }
    let doesReleaseUsage = false;
    let isDirectRelease = false;
    const directReleaseCall =
      cleanupFunction.params.length === 0
        ? readSynchronousSingleCleanupCall(cleanupFunction)
        : null;
    walkAst(cleanupFunction.body, (cleanupChild: EsTreeNode) => {
      if (
        doesReleaseUsage ||
        (cleanupChild !== cleanupFunction.body && isFunctionLike(cleanupChild))
      ) {
        return doesReleaseUsage ? false : undefined;
      }
      if (!isNodeOfType(cleanupChild, "CallExpression")) return;
      const releaseCallee = stripParenExpression(cleanupChild.callee);
      if (!isNodeOfType(releaseCallee, "MemberExpression")) return;
      const registrationCall = isNodeOfType(usage.node, "CallExpression") ? usage.node : null;
      if (
        getCalleeName(cleanupChild) === "removeEventListener" &&
        registrationCall &&
        resolveResourceIdentityKey(releaseCallee.object, context) === usage.receiverKey &&
        resolveResourceIdentityKey(cleanupChild.arguments[0], context) === usage.eventKey &&
        resolveResourceIdentityKey(cleanupChild.arguments[1], context) === usage.handlerKey &&
        doEventListenerCapturesMatch(
          registrationCall.arguments[2],
          cleanupChild.arguments[2],
          context,
          true,
        )
      ) {
        doesReleaseUsage = true;
        isDirectRelease =
          cleanupChild === directReleaseCall &&
          !releaseCallee.optional &&
          cleanupChild.arguments.length >= 2 &&
          cleanupChild.arguments.length <= 3 &&
          cleanupChild.arguments.every((argument) => !isNodeOfType(argument, "SpreadElement"));
        return false;
      }
    });
    if (!doesReleaseUsage) return;
    const registrationExpression = findTransparentExpressionRoot(usage.node);
    const registrationStatement = registrationExpression.parent;
    const appendExpression = findTransparentExpressionRoot(child);
    const appendStatement = appendExpression.parent;
    if (
      !registrationStatement ||
      !isNodeOfType(registrationStatement, "ExpressionStatement") ||
      registrationStatement.expression !== registrationExpression ||
      !appendStatement ||
      !isNodeOfType(appendStatement, "ExpressionStatement") ||
      appendStatement.expression !== appendExpression ||
      !registrationStatement.parent ||
      !isNodeOfType(registrationStatement.parent, "BlockStatement") ||
      registrationStatement.parent !== appendStatement.parent
    ) {
      return;
    }
    const registrationStatementIndex = registrationStatement.parent.body.findIndex(
      (statement) => statement.range[0] === registrationStatement.range[0],
    );
    const appendStatementIndex = registrationStatement.parent.body.findIndex(
      (statement) => statement.range[0] === appendStatement.range[0],
    );
    if (appendStatementIndex !== registrationStatementIndex + 1) return;
    const registrySymbol = context.scopes.symbolFor(callee.object);
    const registryInitializer = registrySymbol?.initializer
      ? stripParenExpression(registrySymbol.initializer)
      : null;
    if (
      registrySymbol?.kind !== "const" ||
      !registryInitializer ||
      !isNodeOfType(registryInitializer, "ArrayExpression") ||
      registryInitializer.elements.length !== 0
    ) {
      return;
    }
    let appendSiteCount = 0;
    const hasOnlyAppendAndReplayReferences = registrySymbol.references.every((reference) => {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      if (
        isNodeOfType(referenceRoot.parent, "ForOfStatement") &&
        referenceRoot.parent.right === referenceRoot &&
        referenceRoot.parent.await !== true
      ) {
        return true;
      }
      const member = referenceRoot.parent;
      if (!member || !isNodeOfType(member, "MemberExpression") || member.object !== referenceRoot) {
        return false;
      }
      const call = findTransparentExpressionRoot(member).parent;
      if (getStaticPropertyKeyName(member) === "push") appendSiteCount += 1;
      return Boolean(
        call &&
        isNodeOfType(call, "CallExpression") &&
        call.callee === member &&
        ["forEach", "push"].includes(getStaticPropertyKeyName(member) ?? ""),
      );
    });
    if (!hasOnlyAppendAndReplayReferences) return;
    cleanupRegistrySymbols.add(registrySymbol);
    if (
      isDirectRelease &&
      !child.optional &&
      !callee.optional &&
      child.arguments.length === 1 &&
      appendSiteCount === 1 &&
      getDirectUnreassignedInitializer(registrySymbol) === registrySymbol.initializer &&
      registrySymbol.declarationNode.parent?.parent === callback.body &&
      hasCompleteSymbolReferences(registrySymbol, context.scopes.rootScope.node, context.scopes)
    ) {
      directRegistrySymbols.add(registrySymbol);
    }
  });
  if (cleanupRegistrySymbols.size === 0) return false;
  let hasExhaustiveReplay = false;
  walkInsideStatementBlocks(callback.body, (child: EsTreeNode) => {
    if (hasExhaustiveReplay || !isNodeOfType(child, "ReturnStatement") || !child.argument) return;
    const returnedCleanupValue = stripParenExpression(child.argument);
    const cleanupFunction = isFunctionLike(returnedCleanupValue)
      ? returnedCleanupValue
      : resolveStableValue(child.argument, context);
    if (!cleanupFunction || !isFunctionLike(cleanupFunction)) return;
    if (directRegistrySymbols.size > 0) {
      const registry = resolveForwardedCleanupRegistry(
        cleanupFunction,
        callback.body,
        child,
        context,
      );
      if (registry && directRegistrySymbols.has(registry)) {
        replayedCleanupReturns.push(child);
      }
    }
    walkAst(cleanupFunction.body, (cleanupChild: EsTreeNode) => {
      if (hasExhaustiveReplay) return false;
      if (!isNodeOfType(cleanupChild, "CallExpression")) return;
      const callee = stripParenExpression(cleanupChild.callee);
      if (isNodeOfType(callee, "Identifier")) {
        const replayForOfStatement = findForOfStatementForIteratorExpression(callee, context);
        const replayCollection = replayForOfStatement
          ? stripParenExpression(replayForOfStatement.right)
          : null;
        const replayRegistrySymbol = isNodeOfType(replayCollection, "Identifier")
          ? context.scopes.symbolFor(replayCollection)
          : null;
        if (
          replayForOfStatement &&
          replayRegistrySymbol &&
          cleanupRegistrySymbols.has(replayRegistrySymbol) &&
          isDirectExhaustiveForOfRelease(cleanupChild, replayForOfStatement, context)
        ) {
          hasExhaustiveReplay = true;
          return false;
        }
      }
      if (
        !isNodeOfType(callee, "MemberExpression") ||
        getCalleeName(cleanupChild) !== "forEach" ||
        !isNodeOfType(callee.object, "Identifier")
      ) {
        return;
      }
      const replayRegistrySymbol = context.scopes.symbolFor(callee.object);
      if (!replayRegistrySymbol || !cleanupRegistrySymbols.has(replayRegistrySymbol)) return;
      const replayValue = cleanupChild.arguments[0];
      if (!replayValue || !isAstNode(replayValue)) return;
      const replayFunction = stripParenExpression(replayValue);
      if (!isFunctionLike(replayFunction)) return;
      const replayParameter = replayFunction.params[0];
      if (!replayParameter || !isNodeOfType(replayParameter, "Identifier")) return;
      const replaySymbol = context.scopes.symbolFor(replayParameter);
      walkAst(replayFunction.body, (replayChild: EsTreeNode) => {
        if (
          isNodeOfType(replayChild, "CallExpression") &&
          isNodeOfType(stripParenExpression(replayChild.callee), "Identifier") &&
          context.scopes.symbolFor(stripParenExpression(replayChild.callee))?.id ===
            replaySymbol?.id
        ) {
          hasExhaustiveReplay = true;
          return false;
        }
      });
      return hasExhaustiveReplay ? false : undefined;
    });
  });
  return (
    hasExhaustiveReplay ||
    (replayedCleanupReturns.length > 0 &&
      !hasUncertainCleanupRegistryMethods(context) &&
      doMatchingNodesCoverEveryPathAfterUsage(
        resolveCleanupPathAnchor(usage.node, callback, context, usage),
        replayedCleanupReturns,
        context,
      ))
  );
};

const symmetricForEachListenerCleanupReleasesUsage = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.registrationVerbName !== "addEventListener" ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return false;
  }
  if (doesPrivateEntriesSnapshotReleaseListener(callback, usage.node, context)) return true;
  const registrationCallee = stripParenExpression(usage.node.callee);
  if (!isNodeOfType(registrationCallee, "MemberExpression")) return false;
  const projectionExpressions = [
    registrationCallee.object,
    usage.node.arguments[0],
    usage.node.arguments[1],
    usage.node.arguments[2],
  ];
  const requiredCollectionKeys = new Set(
    projectionExpressions.flatMap((expression) => {
      const projection = resolveForEachProjection(expression, context);
      return projection ? [projection.collectionKey] : [];
    }),
  );
  if (requiredCollectionKeys.size === 0) return false;
  const registrationReceiverKey = resolveResourceIdentityKey(registrationCallee.object, context);
  const registrationEventKey = resolveResourceIdentityKey(usage.node.arguments[0], context);
  const registrationHandlerKey = resolveResourceIdentityKey(usage.node.arguments[1], context);
  const registrationCaptureKey = resolveEventListenerCaptureIdentityKey(
    usage.node.arguments[2],
    context,
    true,
  );
  let hasMatchingCleanup = false;
  walkAst(callback, (child: EsTreeNode) => {
    if (hasMatchingCleanup || !isNodeOfType(child, "CallExpression")) {
      return hasMatchingCleanup ? false : undefined;
    }
    if (getCalleeName(child) !== "removeEventListener") return;
    const releaseCallee = stripParenExpression(child.callee);
    if (!isNodeOfType(releaseCallee, "MemberExpression")) return;
    if (
      resolveResourceIdentityKey(releaseCallee.object, context) !== registrationReceiverKey ||
      resolveResourceIdentityKey(child.arguments[0], context) !== registrationEventKey ||
      resolveResourceIdentityKey(child.arguments[1], context) !== registrationHandlerKey ||
      resolveEventListenerCaptureIdentityKey(child.arguments[2], context, true) !==
        registrationCaptureKey
    ) {
      return;
    }
    const cleanupFunction = findDirectExhaustiveForEachCleanupFunction(
      child,
      requiredCollectionKeys,
      context,
    );
    if (!cleanupFunction) return;
    if (
      hasCollectionMutationBeforeRelease(
        usage.node,
        child,
        new Map(
          [...requiredCollectionKeys].map((collectionKey) => [
            collectionKey,
            Number.POSITIVE_INFINITY,
          ]),
        ),
        context,
      )
    ) {
      return;
    }
    hasMatchingCleanup = true;
    return false;
  });
  return hasMatchingCleanup;
};

interface OneShotInvalidationGuard {
  refSymbol: SymbolDescriptor;
  requiresBooleanFalse: boolean;
}

const resolveLiveOneShotGuardRefSymbol = (
  expression: EsTreeNode,
  context: RuleContext,
): SymbolDescriptor | null => {
  const unwrappedExpression = stripParenExpression(expression);
  return isNodeOfType(unwrappedExpression, "MemberExpression")
    ? resolveReactRefCurrentReceiverSymbol(unwrappedExpression, context)
    : null;
};

const resolveOneShotInvalidationGuard = (
  testExpression: EsTreeNode,
  context: RuleContext,
): OneShotInvalidationGuard | null => {
  const test = stripParenExpression(testExpression);
  if (isNodeOfType(test, "LogicalExpression") && test.operator === "||") {
    const leftGuard = resolveOneShotInvalidationGuard(test.left, context);
    const rightGuard = resolveOneShotInvalidationGuard(test.right, context);
    return (
      [leftGuard, rightGuard].find((guard) => guard?.requiresBooleanFalse) ??
      leftGuard ??
      rightGuard
    );
  }
  if (isNodeOfType(test, "UnaryExpression") && test.operator === "!") {
    const refSymbol = resolveLiveOneShotGuardRefSymbol(test.argument, context);
    return refSymbol ? { refSymbol, requiresBooleanFalse: true } : null;
  }
  if (
    isNodeOfType(test, "BinaryExpression") &&
    (test.operator === "!=" || test.operator === "!==")
  ) {
    const leftRefSymbol = resolveLiveOneShotGuardRefSymbol(test.left, context);
    const rightRefSymbol = resolveLiveOneShotGuardRefSymbol(test.right, context);
    const refSymbol = leftRefSymbol ?? rightRefSymbol;
    if (!refSymbol || (leftRefSymbol && rightRefSymbol)) return null;
    return { refSymbol, requiresBooleanFalse: false };
  }
  return null;
};

const resolveOneShotPositiveInvalidationGuard = (
  testExpression: EsTreeNode,
  context: RuleContext,
): OneShotInvalidationGuard | null => {
  const test = stripParenExpression(testExpression);
  if (
    !isNodeOfType(test, "BinaryExpression") ||
    (test.operator !== "==" && test.operator !== "===")
  ) {
    return null;
  }
  const leftRefSymbol = resolveLiveOneShotGuardRefSymbol(test.left, context);
  const rightRefSymbol = resolveLiveOneShotGuardRefSymbol(test.right, context);
  const refSymbol = leftRefSymbol ?? rightRefSymbol;
  return refSymbol && !(leftRefSymbol && rightRefSymbol)
    ? { refSymbol, requiresBooleanFalse: false }
    : null;
};

const findLeadingOneShotInvalidationGuard = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  visitedFunctions: ReadonlySet<EsTreeNode> = new Set(),
): OneShotInvalidationGuard | null => {
  if (!isFunctionLike(callback) || visitedFunctions.has(callback)) return null;
  const nextVisitedFunctions = new Set(visitedFunctions);
  nextVisitedFunctions.add(callback);
  const body = callback.body;
  if (!isNodeOfType(body, "BlockStatement")) {
    const expression = stripParenExpression(body);
    if (!isNodeOfType(expression, "CallExpression")) return null;
    const helperFunction = resolveStableValue(expression.callee, context);
    return helperFunction
      ? findLeadingOneShotInvalidationGuard(helperFunction, usage, context, nextVisitedFunctions)
      : null;
  }
  for (let statementIndex = 0; statementIndex < body.body.length; statementIndex += 1) {
    const statement = body.body[statementIndex];
    if (isNodeOfType(statement, "VariableDeclaration")) continue;
    if (isNodeOfType(statement, "ExpressionStatement")) {
      const expression = stripParenExpression(statement.expression);
      if (isNodeOfType(expression, "AssignmentExpression")) {
        const assignedKey = resolveExpressionKey(expression.left, context);
        const assignedValue = stripParenExpression(expression.right);
        const isNullishAssignment =
          (isNodeOfType(assignedValue, "Literal") && assignedValue.value === null) ||
          (isNodeOfType(assignedValue, "Identifier") &&
            assignedValue.name === "undefined" &&
            context.scopes.isGlobalReference(assignedValue));
        if (assignedKey === usage.handleKey && isNullishAssignment) {
          continue;
        }
      }
      if (isNodeOfType(expression, "CallExpression") && statementIndex === body.body.length - 1) {
        const helperFunction = resolveStableValue(expression.callee, context);
        return helperFunction
          ? findLeadingOneShotInvalidationGuard(
              helperFunction,
              usage,
              context,
              nextVisitedFunctions,
            )
          : null;
      }
      return null;
    }
    if (!isNodeOfType(statement, "IfStatement")) {
      return null;
    }
    if (isEarlyExitStatement(statement.consequent)) {
      return resolveOneShotInvalidationGuard(statement.test, context);
    }
    return !statement.alternate && statementIndex === body.body.length - 1
      ? resolveOneShotPositiveInvalidationGuard(statement.test, context)
      : null;
  }
  return null;
};

const doesCleanupFunctionInvalidateOneShotGuard = (
  cleanupFunction: EsTreeNode,
  guard: OneShotInvalidationGuard,
  context: RuleContext,
  visitedFunctions: ReadonlySet<EsTreeNode> = new Set(),
): boolean => {
  if (!isFunctionLike(cleanupFunction) || visitedFunctions.has(cleanupFunction)) return false;
  const nextVisitedFunctions = new Set(visitedFunctions);
  nextVisitedFunctions.add(cleanupFunction);
  let didInvalidate = false;
  walkAst(cleanupFunction.body, (child: EsTreeNode) => {
    if (didInvalidate) return false;
    if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
    if (isNodeOfType(child, "UpdateExpression")) {
      if (
        resolveReactRefCurrentReceiverSymbol(child.argument, context)?.id === guard.refSymbol.id &&
        context.cfg.isUnconditionalFromEntry(child)
      ) {
        didInvalidate = true;
        return false;
      }
      return;
    }
    if (isNodeOfType(child, "AssignmentExpression")) {
      if (
        resolveReactRefCurrentReceiverSymbol(child.left, context)?.id === guard.refSymbol.id &&
        context.cfg.isUnconditionalFromEntry(child) &&
        (child.operator !== "=" ||
          (guard.requiresBooleanFalse
            ? readStaticBoolean(stripParenExpression(child.right)) === false
            : readStaticBoolean(stripParenExpression(child.right)) !== true))
      ) {
        didInvalidate = true;
        return false;
      }
      return;
    }
    if (!isNodeOfType(child, "CallExpression")) return;
    const helperFunction = resolveStableValue(child.callee, context);
    if (
      helperFunction &&
      doesCleanupFunctionInvalidateOneShotGuard(
        helperFunction,
        guard,
        context,
        nextVisitedFunctions,
      ) &&
      context.cfg.isUnconditionalFromEntry(child)
    ) {
      didInvalidate = true;
      return false;
    }
  });
  return didInvalidate;
};

const oneShotTimerHasInvalidatedCallback = (
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (usage.registrationVerbName !== "setTimeout" || !isNodeOfType(usage.node, "CallExpression")) {
    return false;
  }
  const timerCallbackArgument = usage.node.arguments[0];
  const unwrappedTimerCallback =
    timerCallbackArgument && isAstNode(timerCallbackArgument)
      ? stripParenExpression(timerCallbackArgument)
      : null;
  const timerCallback = unwrappedTimerCallback
    ? isFunctionLike(unwrappedTimerCallback)
      ? unwrappedTimerCallback
      : resolveStableValue(unwrappedTimerCallback, context)
    : null;
  if (!timerCallback) return false;
  const guard = findLeadingOneShotInvalidationGuard(timerCallback, usage, context);
  if (!guard) return false;
  let componentFunction = findRenderPhaseComponentOrHook(usage.node, context.scopes);
  if (!componentFunction) {
    let lexicalOwner = findEnclosingFunction(usage.node);
    while (lexicalOwner && !componentOrHookDisplayNameForFunction(lexicalOwner)) {
      lexicalOwner = findEnclosingFunction(lexicalOwner);
    }
    componentFunction = lexicalOwner;
  }
  if (!componentFunction || !isFunctionLike(componentFunction)) return false;
  let hasCleanupInvalidation = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (hasCleanupInvalidation) return false;
    if (!isNodeOfType(child, "CallExpression") || !isCleanupEffectHookCall(child, context)) return;
    const effectCallback = getCleanupEffectCallback(child, context);
    if (!effectCallback || !isFunctionLike(effectCallback)) return;
    walkInsideStatementBlocks(effectCallback.body, (effectChild: EsTreeNode) => {
      if (
        hasCleanupInvalidation ||
        !isNodeOfType(effectChild, "ReturnStatement") ||
        !effectChild.argument
      ) {
        return;
      }
      const cleanupFunction = resolveStableValue(effectChild.argument, context);
      if (
        cleanupFunction &&
        doesCleanupFunctionInvalidateOneShotGuard(cleanupFunction, guard, context)
      ) {
        hasCleanupInvalidation = true;
      }
    });
  });
  return hasCleanupInvalidation;
};

const oneShotTimerHasReplacementInvalidation = (
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.registrationVerbName !== "setTimeout" ||
    !isFunctionLike(retainedFunction) ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return false;
  }
  const timerCallbackArgument = usage.node.arguments[0];
  const timerCallbackExpression =
    timerCallbackArgument && isAstNode(timerCallbackArgument)
      ? stripParenExpression(timerCallbackArgument)
      : null;
  const timerCallback = timerCallbackExpression
    ? isFunctionLike(timerCallbackExpression)
      ? timerCallbackExpression
      : resolveStableValue(timerCallbackExpression, context)
    : null;
  if (!timerCallback) return false;
  const guard = findLeadingOneShotInvalidationGuard(timerCallback, usage, context);
  if (!guard || guard.requiresBooleanFalse) return false;
  const invalidationNodes: EsTreeNode[] = [];
  walkAst(retainedFunction.body, (child: EsTreeNode) => {
    if (child !== retainedFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "UpdateExpression") &&
      resolveReactRefCurrentReceiverSymbol(child.argument, context)?.id === guard.refSymbol.id
    ) {
      invalidationNodes.push(child);
      return;
    }
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      child.operator !== "=" &&
      resolveReactRefCurrentReceiverSymbol(child.left, context)?.id === guard.refSymbol.id
    ) {
      invalidationNodes.push(child);
    }
  });
  return doMatchingNodesCoverEveryPathBeforeUsage(
    usage.node,
    invalidationNodes,
    retainedFunction,
    context,
  );
};

const oneShotTimerHasUnmountGuard = (usage: SubscribeLikeUsage, context: RuleContext): boolean => {
  if (oneShotTimerHasInvalidatedCallback(usage, context)) return true;
  if (usage.registrationVerbName !== "setTimeout" || !isNodeOfType(usage.node, "CallExpression")) {
    return false;
  }
  const timerCallbackArgument = usage.node.arguments[0];
  if (!timerCallbackArgument || !isAstNode(timerCallbackArgument)) return false;
  const unwrappedTimerCallback = stripParenExpression(timerCallbackArgument);
  const timerCallback = isFunctionLike(unwrappedTimerCallback)
    ? unwrappedTimerCallback
    : resolveStableValue(timerCallbackArgument, context);
  if (
    !timerCallback ||
    !isFunctionLike(timerCallback) ||
    !isNodeOfType(timerCallback.body, "BlockStatement")
  ) {
    return false;
  }
  const leadingStatement = timerCallback.body.body[0];
  if (!leadingStatement || !isNodeOfType(leadingStatement, "IfStatement")) return false;
  if (!isEarlyExitStatement(leadingStatement.consequent)) return false;
  let test = stripParenExpression(leadingStatement.test);
  while (isNodeOfType(test, "LogicalExpression") && test.operator === "||") {
    test = stripParenExpression(test.left);
  }
  if (!isNodeOfType(test, "UnaryExpression") || test.operator !== "!") return false;
  const guardRefSymbol = resolveReactRefSymbol(
    stripParenExpression(test.argument),
    context.scopes,
    {
      resolveNamedAliases: true,
    },
  );
  if (!guardRefSymbol) return false;
  let effectFunction: EsTreeNode | null = findEnclosingFunction(usage.node);
  let owningEffectCall: EsTreeNodeOfType<"CallExpression"> | null = null;
  while (effectFunction) {
    const effectCall = effectFunction.parent;
    if (
      effectCall &&
      isNodeOfType(effectCall, "CallExpression") &&
      isCleanupEffectHookCall(effectCall, context)
    ) {
      owningEffectCall = effectCall;
      break;
    }
    effectFunction = findEnclosingFunction(effectFunction);
  }
  let componentFunction = owningEffectCall
    ? findRenderPhaseComponentOrHook(owningEffectCall, context.scopes)
    : findRenderPhaseComponentOrHook(usage.node, context.scopes);
  if (!componentFunction) {
    let lexicalOwner = findEnclosingFunction(usage.node);
    while (lexicalOwner && !componentOrHookDisplayNameForFunction(lexicalOwner)) {
      lexicalOwner = findEnclosingFunction(lexicalOwner);
    }
    componentFunction = lexicalOwner;
  }
  if (!componentFunction || !isFunctionLike(componentFunction)) return false;
  let hasUnmountInvalidation = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (hasUnmountInvalidation) return false;
    if (!isNodeOfType(child, "CallExpression") || !isCleanupEffectHookCall(child, context)) {
      return;
    }
    const effectCallback = getCleanupEffectCallback(child, context);
    if (!effectCallback || !isFunctionLike(effectCallback)) return;
    const directCleanupValue = stripParenExpression(effectCallback.body);
    if (isFunctionLike(directCleanupValue)) {
      walkAst(directCleanupValue.body, (cleanupChild: EsTreeNode) => {
        if (
          isNodeOfType(cleanupChild, "AssignmentExpression") &&
          cleanupChild.operator === "=" &&
          resolveReactRefSymbol(stripParenExpression(cleanupChild.left), context.scopes, {
            resolveNamedAliases: true,
          })?.id === guardRefSymbol?.id &&
          readStaticBoolean(stripParenExpression(cleanupChild.right)) === false &&
          context.cfg.isUnconditionalFromEntry(cleanupChild)
        ) {
          hasUnmountInvalidation = true;
          return false;
        }
      });
    }
    walkInsideStatementBlocks(effectCallback.body, (effectChild: EsTreeNode) => {
      if (
        hasUnmountInvalidation ||
        !isNodeOfType(effectChild, "ReturnStatement") ||
        !effectChild.argument
      )
        return;
      const cleanupFunction = resolveStableValue(effectChild.argument, context);
      if (!cleanupFunction || !isFunctionLike(cleanupFunction)) return;
      walkAst(cleanupFunction.body, (cleanupChild: EsTreeNode) => {
        if (
          isNodeOfType(cleanupChild, "AssignmentExpression") &&
          cleanupChild.operator === "=" &&
          resolveReactRefSymbol(stripParenExpression(cleanupChild.left), context.scopes, {
            resolveNamedAliases: true,
          })?.id === guardRefSymbol?.id &&
          readStaticBoolean(stripParenExpression(cleanupChild.right)) === false &&
          context.cfg.isUnconditionalFromEntry(cleanupChild)
        ) {
          hasUnmountInvalidation = true;
          return false;
        }
      });
    });
  });
  return hasUnmountInvalidation;
};

const hasOwnedObserverHelperCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  if (
    usage.registrationVerbName !== "observe" ||
    !isNodeOfType(usage.node, "CallExpression") ||
    !isNodeOfType(usage.node.callee, "MemberExpression")
  )
    return false;
  const receiver = stripParenExpression(usage.node.callee.object);
  const storage = isNodeOfType(receiver, "Identifier") ? context.scopes.symbolFor(receiver) : null;
  const owner = findEnclosingFunction(usage.node);
  if (
    !storage ||
    !owner ||
    !isFunctionLike(owner) ||
    owner === callback ||
    owner.async ||
    owner.generator ||
    findEnclosingFunction(storage.declarationNode) !== callback ||
    !isNullishObserverInitializer(storage.initializer, context) ||
    !cleanupReturnsExhaustivelyReleaseUsage(cleanupReturns, usage, context)
  )
    return false;
  const constructions = storage.references.flatMap((reference) => {
    const assignment = reference.identifier.parent;
    return isNodeOfType(assignment, "AssignmentExpression") &&
      assignment.left === reference.identifier &&
      assignment.operator === "=" &&
      isGlobalObserverConstruction(stripParenExpression(assignment.right), context)
      ? [assignment]
      : [];
  });
  if (constructions.length !== 1) return false;
  const assignment = constructions[0];
  if (
    !assignment ||
    findEnclosingFunction(assignment) !== owner ||
    !nodeDominatesNode(assignment, usage.node, context)
  )
    return false;
  const allocationUsage: SubscribeLikeUsage = {
    ...usage,
    node: assignment.right,
    handleKey: usage.receiverKey,
  };
  if (
    !hasOnlySafeHandleStorageAssignments(allocationUsage, storage, assignment, allUsages, context)
  )
    return false;
  const isLiveGuard = (test: EsTreeNode): boolean =>
    isNodeOfType(test, "LogicalExpression") && test.operator === "||"
      ? isLiveGuard(test.left) || isLiveGuard(test.right)
      : resolveExpressionKey(test, context) === usage.receiverKey;
  let hasReplacementGuard = false;
  walkAst(owner.body, (child) => {
    if (child !== owner.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "IfStatement") &&
      isLiveGuard(stripParenExpression(child.test)) &&
      !canNodeReachLaterNodeWithinFunction(child.consequent, assignment, owner, context) &&
      nodeDominatesNode(child, assignment, context)
    )
      hasReplacementGuard = true;
  });
  if (!hasReplacementGuard) return false;
  const binding = getFunctionBindingIdentifier(owner);
  const helper = binding ? context.scopes.symbolFor(binding) : null;
  if (!helper || helper.references.length === 0) return false;
  return helper.references.every((reference) => {
    const call = findDirectCallForReference(reference.identifier);
    const caller = call ? findEnclosingFunction(call) : null;
    if (!call || !caller || !isFunctionLike(caller) || caller.async || caller.generator)
      return false;
    if (caller === callback)
      return doMatchingNodesCoverEveryPathAfterUsage(call, cleanupReturns, context);
    const callerBinding = getFunctionBindingIdentifier(caller);
    const listener = callerBinding ? context.scopes.symbolFor(callerBinding) : null;
    if (!listener || listener.references.length === 0) return false;
    const listenerKey = resolveExpressionKey(callerBinding, context);
    const registrations = allUsages.filter(
      (candidate) =>
        candidate !== usage &&
        candidate.handlerKey === listenerKey &&
        candidate.registrationVerbName === "addEventListener" &&
        findEnclosingFunction(candidate.node) === callback,
    );
    return (
      registrations.length > 0 &&
      registrations.every((registration) =>
        doesCleanupOwnUsageAfterRegistration(callback, registration, cleanupReturns, context),
      ) &&
      listener.references.every((listenerReference) => {
        const listenerCall = listenerReference.identifier.parent;
        return registrations.some(
          (registration) =>
            registration.node === listenerCall ||
            (listenerCall && doesReleaseCallMatchUsage(listenerCall, registration, context)),
        );
      })
    );
  });
};

interface NativeIntervalObserverProgramFacts {
  program: EsTreeNode;
  hasUnsupportedChannel: boolean;
  constructions: ReadonlySet<EsTreeNode>;
}

const nativeIntervalObserverProgramFactsByScopes = new WeakMap<
  ScopeAnalysis,
  NativeIntervalObserverProgramFacts
>();

const isNativeCleanupGlobalReference = (identifier: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (scopes.isGlobalReference(identifier)) return true;
  const symbol = scopes.symbolFor(identifier);
  return Boolean(
    symbol &&
    (symbol.kind === "ts-interface" || symbol.kind === "ts-type-alias") &&
    !hasRuntimeValueBinding(symbol),
  );
};

const isNativeIntervalObserverConstruction = (node: EsTreeNode, scopes: ScopeAnalysis): boolean =>
  isNodeOfType(node, "NewExpression") &&
  isNodeOfType(node.callee, "Identifier") &&
  node.callee.name === "ResizeObserver" &&
  isNativeCleanupGlobalReference(node.callee, scopes);

const getNativeIntervalObserverProgramFacts = (
  program: EsTreeNode,
  context: RuleContext,
): NativeIntervalObserverProgramFacts | null => {
  if (context.scopes.rootScope.node !== program) return null;
  const cachedFacts = nativeIntervalObserverProgramFactsByScopes.get(context.scopes);
  if (cachedFacts?.program === program) return cachedFacts;
  let hasUnsupportedChannel = false;
  const constructions = new Set<EsTreeNode>();
  walkAst(program, (child) => {
    if (hasUnsupportedChannel || constructions.size > NATIVE_INTERVAL_OBSERVER_CONSTRUCTION_COUNT)
      return false;
    if (
      isNodeOfType(child, "WithStatement") ||
      isNodeOfType(child, "ImportExpression") ||
      isNodeOfType(child, "MetaProperty")
    )
      hasUnsupportedChannel = true;
    if (
      isNodeOfType(child, "MemberExpression") ||
      (isNodeOfType(child, "Property") && isNodeOfType(child.parent, "ObjectPattern"))
    ) {
      const selector = getResolvedStaticPropertyName(child, context.scopes, {
        stringifyNonStringLiterals: true,
      });
      if (selector === "constructor" || (child.computed && selector === null)) {
        hasUnsupportedChannel = true;
      }
    }
    if (
      isNodeOfType(child, "ImportDeclaration") &&
      child.importKind !== "type" &&
      (child.specifiers.length === 0 ||
        child.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") || specifier.importKind !== "type",
        ))
    ) {
      const provider = child.source.value;
      if (
        provider === "module" ||
        provider === "node:module" ||
        provider === "process" ||
        provider === "node:process" ||
        provider === "vm" ||
        provider === "node:vm" ||
        provider === "repl" ||
        provider === "node:repl" ||
        provider === "inspector" ||
        provider === "node:inspector" ||
        provider === "inspector/promises" ||
        provider === "node:inspector/promises"
      )
        hasUnsupportedChannel = true;
    }
    if (!isNodeOfType(child, "Identifier") || !context.scopes.referenceFor(child)) return;
    if (
      child.name === "eval" ||
      child.name === "Function" ||
      child.name === "require" ||
      child.name === "module" ||
      child.name === "process" ||
      child.name === "globalThis" ||
      child.name === "window" ||
      child.name === "self" ||
      child.name === "Reflect" ||
      child.name === "Object"
    )
      hasUnsupportedChannel = true;
    if (!isNativeCleanupGlobalReference(child, context.scopes)) return;
    if (child.name === "ResizeObserver") {
      const parent = child.parent;
      if (
        !(
          (isNodeOfType(parent, "NewExpression") && parent.callee === child) ||
          (isNodeOfType(parent, "UnaryExpression") && parent.operator === "typeof")
        ) ||
        isWithinAssignmentTarget(child)
      ) {
        hasUnsupportedChannel = true;
      } else if (isNodeOfType(parent, "NewExpression")) {
        constructions.add(parent);
      }
    }
    if (child.name === "setInterval" || child.name === "clearInterval") {
      const parent = child.parent;
      if (
        !isNodeOfType(parent, "CallExpression") ||
        parent.callee !== child ||
        parent.optional ||
        isWithinAssignmentTarget(child)
      )
        hasUnsupportedChannel = true;
    }
  });
  const facts = { program, hasUnsupportedChannel, constructions };
  nativeIntervalObserverProgramFactsByScopes.set(context.scopes, facts);
  return facts;
};

const isPlainObserverHostAttachment = (
  opening: EsTreeNodeOfType<"JSXOpeningElement">,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(opening.name, "JSXIdentifier") || !HTML_TAGS.has(opening.name.name))
    return false;
  const isOrdinaryAttribute = (attribute: EsTreeNode): boolean =>
    isNodeOfType(attribute, "JSXAttribute") &&
    isNodeOfType(attribute.name, "JSXIdentifier") &&
    attribute.name.name !== "is";
  if (opening.attributes.every(isOrdinaryAttribute)) return true;
  const component = findEnclosingFunction(opening);
  if (
    !isNodeOfType(component, "FunctionDeclaration") ||
    !component.id ||
    !isNodeOfType(component.parent, "Program") ||
    !isNodeOfType(component.params[0], "ObjectPattern")
  )
    return false;
  const [componentSymbol] = getFunctionBindingSymbols(component, context.scopes);
  if (
    !componentSymbol ||
    !isSymbolReadOnly(componentSymbol) ||
    !componentSymbol.references.length ||
    !hasCompleteSymbolReferences(componentSymbol, context.scopes.rootScope.node, context.scopes)
  )
    return false;
  const propPattern = component.params[0];
  const hasOnlyOrdinaryInputs = componentSymbol.references.every(({ identifier }) => {
    const caller = identifier.parent;
    return (
      isNodeOfType(caller, "JSXOpeningElement") &&
      caller.name === identifier &&
      caller.attributes.every(isOrdinaryAttribute)
    );
  });
  if (!hasOnlyOrdinaryInputs) return false;
  return opening.attributes.every((attribute) => {
    if (isOrdinaryAttribute(attribute)) return true;
    if (
      !isNodeOfType(attribute, "JSXSpreadAttribute") ||
      !isNodeOfType(attribute.argument, "Identifier")
    )
      return false;
    const spread = context.scopes.symbolFor(attribute.argument);
    return Boolean(
      spread &&
      spread.references.length === 1 &&
      isSymbolReadOnly(spread) &&
      hasCompleteSymbolReferences(spread, context.scopes.rootScope.node, context.scopes) &&
      propPattern.properties.some(
        (prop) => isNodeOfType(prop, "RestElement") && prop.argument === spread.bindingIdentifier,
      ),
    );
  });
};

const hasClosedMutationObserverTrigger = (
  callback: EsTreeNode,
  helper: EsTreeNode,
  usage: SubscribeLikeUsage,
  receiverSymbol: SymbolDescriptor,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
): boolean => {
  const receiverInitializer = getDirectConstInitializer(receiverSymbol);
  if (
    !receiverInitializer ||
    !isGlobalObserverConstruction(stripParenExpression(receiverInitializer), context) ||
    !isNodeOfType(helper, "ArrowFunctionExpression") ||
    helper.async ||
    helper.params.length !== 0 ||
    findEnclosingFunction(helper) !== callback ||
    !isNodeOfType(helper.body, "BlockStatement")
  )
    return false;
  const resizeConstruction = stripParenExpression(receiverInitializer);
  if (
    !isNodeOfType(resizeConstruction, "NewExpression") ||
    !isNodeOfType(resizeConstruction.callee, "Identifier") ||
    resizeConstruction.callee.name !== "ResizeObserver" ||
    resizeConstruction.arguments.length !== 1
  )
    return false;
  const callbackValue = stripParenExpression(resizeConstruction.arguments[0]);
  const callbackSymbol = isNodeOfType(callbackValue, "Identifier")
    ? context.scopes.symbolFor(callbackValue)
    : null;
  const resizeCallback = callbackSymbol ? getDirectConstInitializer(callbackSymbol) : callbackValue;
  if (
    !isNodeOfType(resizeCallback, "ArrowFunctionExpression") ||
    resizeCallback.async ||
    resizeCallback.params.length !== 0
  )
    return false;
  const helperBinding = getFunctionBindingIdentifier(helper);
  const helperSymbol = helperBinding ? context.scopes.symbolFor(helperBinding) : null;
  if (
    !helperSymbol ||
    getDirectConstInitializer(helperSymbol) !== helper ||
    helperSymbol.references.length !== 2 ||
    !isSymbolReadOnly(helperSymbol) ||
    !hasCompleteSymbolReferences(helperSymbol, context.scopes.rootScope.node, context.scopes)
  )
    return false;

  const cleanupFunctions = new Set(
    cleanupReturns.flatMap((returnNode) =>
      isNodeOfType(returnNode, "ReturnStatement") && returnNode.argument
        ? [stripParenExpression(returnNode.argument)]
        : [],
    ),
  );
  for (const cleanup of cleanupFunctions) {
    if (
      !isFunctionLike(cleanup) ||
      cleanup.async ||
      cleanup.generator ||
      cleanup.params.length !== 0
    )
      return false;
  }
  const ownedObserverMethodsOnly = (
    symbol: SymbolDescriptor,
    observationOwner: EsTreeNode,
  ): boolean =>
    isSymbolReadOnly(symbol) &&
    hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes) &&
    symbol.references.every(({ identifier }) => {
      const member = identifier.parent;
      const call = member?.parent;
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== identifier ||
        member.computed ||
        !isNodeOfType(call, "CallExpression") ||
        call.callee !== member ||
        call.optional ||
        (getCalleeName(call) === "disconnect" && call.arguments.length !== 0)
      )
        return false;
      const owner = findEnclosingFunction(call);
      return getCalleeName(call) === "observe"
        ? owner === observationOwner
        : getCalleeName(call) === "disconnect" &&
            (owner === observationOwner || (owner !== null && cleanupFunctions.has(owner)));
    });
  if (!ownedObserverMethodsOnly(receiverSymbol, helper)) return false;

  if (!isNodeOfType(usage.node, "CallExpression")) return false;
  const loop = usage.node.parent?.parent;
  if (
    !isNodeOfType(loop, "BlockStatement") ||
    loop.body.length !== 1 ||
    !isNodeOfType(loop.parent, "ForOfStatement") ||
    loop.parent.await ||
    loop.parent.body !== loop ||
    loop.parent.parent !== helper.body ||
    helper.body.body.length !== 2 ||
    helper.body.body[1] !== loop.parent ||
    !isNodeOfType(helper.body.body[0], "ExpressionStatement") ||
    getCalleeName(helper.body.body[0].expression) !== "disconnect" ||
    !doesReleaseCallMatchUsage(helper.body.body[0].expression, usage, context)
  )
    return false;

  const iteration = loop.parent;
  const children = stripParenExpression(iteration.right);
  const observed = usage.node.arguments[0];
  if (
    !isNodeOfType(children, "MemberExpression") ||
    children.computed ||
    getStaticPropertyKeyName(children) !== "children" ||
    !isNodeOfType(iteration.left, "VariableDeclaration") ||
    iteration.left.kind !== "const" ||
    iteration.left.declarations.length !== 1 ||
    !isNodeOfType(iteration.left.declarations[0].id, "Identifier") ||
    usage.node.arguments.length !== 1 ||
    !isNodeOfType(observed, "Identifier") ||
    context.scopes.symbolFor(observed)?.id !==
      context.scopes.symbolFor(iteration.left.declarations[0].id)?.id
  )
    return false;
  const capturedHost = context.scopes.symbolFor(children.object);
  const capture = capturedHost ? getDirectUnreassignedInitializer(capturedHost) : null;
  if (
    !isNodeOfType(capture, "MemberExpression") ||
    capture.computed ||
    getStaticPropertyKeyName(capture) !== "current"
  )
    return false;
  const hostRef = context.scopes.symbolFor(capture.object);
  const hostRefInitializer = hostRef ? getDirectConstInitializer(hostRef) : null;
  if (
    !hostRef ||
    !isNodeOfType(hostRefInitializer, "CallExpression") ||
    !isReactApiCall(hostRefInitializer, "useRef", context.scopes) ||
    !isNodeOfType(hostRefInitializer.arguments[0], "Literal") ||
    hostRefInitializer.arguments[0].value !== null ||
    !hasCompleteSymbolReferences(hostRef, context.scopes.rootScope.node, context.scopes)
  )
    return false;
  let hasHostAttachment = false;
  for (const { identifier } of hostRef.references) {
    const parent = identifier.parent;
    if (
      isNodeOfType(parent, "MemberExpression") &&
      parent.object === identifier &&
      getStaticPropertyKeyName(parent) === "current" &&
      !isWithinAssignmentTarget(parent)
    )
      continue;
    const attribute = parent?.parent;
    if (
      !isNodeOfType(parent, "JSXExpressionContainer") ||
      !isNodeOfType(attribute, "JSXAttribute") ||
      !isNodeOfType(attribute.name, "JSXIdentifier") ||
      attribute.name.name !== "ref" ||
      !isNodeOfType(attribute.parent, "JSXOpeningElement") ||
      !isPlainObserverHostAttachment(attribute.parent, context)
    )
      return false;
    hasHostAttachment = true;
  }
  if (!hasHostAttachment) return false;

  const invocation = helperSymbol.references
    .map(({ identifier }) => findDirectCallForReference(identifier))
    .find((call) => call && findEnclosingFunction(call) === callback);
  if (
    !invocation ||
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.arguments.length !== 0 ||
    !doMatchingNodesCoverEveryPathAfterUsage(invocation, cleanupReturns, context)
  )
    return false;
  const callbackReference = helperSymbol.references.find(
    ({ identifier }) => identifier.parent !== invocation,
  );
  const constructor = callbackReference?.identifier.parent;
  if (
    !isNodeOfType(constructor, "NewExpression") ||
    !isNodeOfType(constructor.callee, "Identifier") ||
    constructor.callee.name !== "MutationObserver" ||
    !context.scopes.isGlobalReference(constructor.callee) ||
    constructor.arguments.length !== 1 ||
    constructor.arguments[0] !== callbackReference?.identifier ||
    !isNodeOfType(constructor.parent, "VariableDeclarator") ||
    !isNodeOfType(constructor.parent.id, "Identifier") ||
    constructor.parent.init !== constructor ||
    findEnclosingFunction(constructor) !== callback
  )
    return false;
  const trigger = context.scopes.symbolFor(constructor.parent.id);
  if (!trigger || trigger.kind !== "const" || !ownedObserverMethodsOnly(trigger, callback))
    return false;
  const triggerRegistrations = allUsages.filter(
    (entry) =>
      entry.registrationVerbName === "observe" &&
      isNodeOfType(entry.node, "CallExpression") &&
      isNodeOfType(entry.node.callee, "MemberExpression") &&
      context.scopes.symbolFor(entry.node.callee.object)?.id === trigger.id,
  );
  const registration = triggerRegistrations[0];
  if (
    triggerRegistrations.length !== 1 ||
    !isNodeOfType(registration.node, "CallExpression") ||
    !nodeDominatesNode(trigger.declarationNode, registration.node, context) ||
    !nodeDominatesNode(invocation, registration.node, context) ||
    context.scopes.symbolFor(registration.node.arguments[0])?.id !== capturedHost?.id ||
    registration.node.arguments.length !== 2 ||
    !doesCleanupOwnUsageAfterRegistration(callback, registration, cleanupReturns, context)
  )
    return false;
  for (const cleanup of cleanupFunctions) {
    if (
      !isFunctionLike(cleanup) ||
      !isNodeOfType(cleanup.body, "BlockStatement") ||
      cleanup.body.body.length < 2
    )
      return false;
    const firstReleases = cleanup.body.body
      .slice(0, 2)
      .flatMap((statement) =>
        isNodeOfType(statement, "ExpressionStatement") &&
        getCalleeName(statement.expression) === "disconnect"
          ? [statement.expression]
          : [],
      );
    if (
      firstReleases.length !== 2 ||
      !firstReleases.some((release) => doesReleaseCallMatchUsage(release, usage, context)) ||
      !firstReleases.some((release) => doesReleaseCallMatchUsage(release, registration, context))
    )
      return false;
  }
  const options = registration.node.arguments[1];
  if (!isNodeOfType(options, "ObjectExpression") || options.properties.length !== 1) return false;
  const childList = options.properties[0];
  if (
    !isNodeOfType(childList, "Property") ||
    childList.computed ||
    getStaticPropertyKeyName(childList) !== "childList" ||
    !isNodeOfType(childList.value, "Literal") ||
    childList.value.value !== true
  )
    return false;

  if (
    !isFunctionLike(callback) ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !isNodeOfType(invocation.parent, "ExpressionStatement") ||
    invocation.parent.parent !== callback.body
  )
    return false;
  const subsequentStatements = callback.body.body.slice(
    callback.body.body.findIndex((statement) => statement === invocation.parent) + 1,
  );
  return subsequentStatements.every((statement) => {
    if (cleanupReturns.includes(statement)) return true;
    if (isNodeOfType(statement, "VariableDeclaration")) {
      return statement.declarations.every(
        ({ id, init }) =>
          isNodeOfType(id, "Identifier") &&
          (init === constructor || (isFunctionLike(init) && !init.async && !init.generator)),
      );
    }
    if (
      !isNodeOfType(statement, "ExpressionStatement") ||
      !isNodeOfType(statement.expression, "CallExpression")
    )
      return false;
    const call = statement.expression;
    if (call === registration.node) return true;
    const callee = stripParenExpression(call.callee);
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      callee.computed ||
      getStaticPropertyKeyName(callee) !== "addEventListener" ||
      context.scopes.symbolFor(callee.object)?.id !== capturedHost?.id ||
      !isNodeOfType(call.arguments[0], "Literal") ||
      typeof call.arguments[0].value !== "string"
    )
      return false;
    const listener = stripParenExpression(call.arguments[1]);
    const listenerSymbol = isNodeOfType(listener, "Identifier")
      ? context.scopes.symbolFor(listener)
      : null;
    if (
      !isFunctionLike(listenerSymbol ? getDirectConstInitializer(listenerSymbol) : listener) ||
      (listenerSymbol && !nodeDominatesNode(listenerSymbol.declarationNode, call, context))
    )
      return false;
    if (call.arguments.length === 2) return true;
    const listenerOptions = call.arguments[2];
    return (
      call.arguments.length === 3 &&
      ((isNodeOfType(listenerOptions, "Literal") && typeof listenerOptions.value === "boolean") ||
        (isNodeOfType(listenerOptions, "ObjectExpression") &&
          listenerOptions.properties.every(
            (entry) =>
              isNodeOfType(entry, "Property") &&
              !entry.computed &&
              entry.kind === "init" &&
              (getStaticPropertyKeyName(entry) === "passive" ||
                getStaticPropertyKeyName(entry) === "capture") &&
              isNodeOfType(entry.value, "Literal") &&
              typeof entry.value.value === "boolean",
          )))
    );
  });
};

const isStaticChildObserverOptions = (options: EsTreeNode): boolean => {
  if (!isNodeOfType(options, "ObjectExpression")) return false;
  let hasChildList = false;
  let hasSubtree = false;
  for (const property of options.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.kind !== "init" ||
      property.computed ||
      property.method ||
      !isNodeOfType(property.key, "Identifier") ||
      !isNodeOfType(property.value, "Literal") ||
      typeof property.value.value !== "boolean"
    ) {
      return false;
    }
    if (property.key.name === "childList" && !hasChildList && property.value.value) {
      hasChildList = true;
    } else if (property.key.name === "subtree" && !hasSubtree) {
      hasSubtree = true;
    } else {
      return false;
    }
  }
  return hasChildList;
};

const getPrivateNativeObserverCalls = (
  construction: EsTreeNode,
  constructorName: string,
  effect: EsTreeNode,
  context: RuleContext,
): ReadonlyArray<EsTreeNodeOfType<"CallExpression">> | null => {
  if (
    !isGlobalObserverConstruction(construction, context) ||
    !isNodeOfType(construction.callee, "Identifier") ||
    construction.callee.name !== constructorName ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      construction.callee,
      constructorName,
      context.scopes,
      undefined,
      true,
    ) ||
    construction.arguments.length !== 1 ||
    !isNodeOfType(construction.parent, "VariableDeclarator") ||
    construction.parent.init !== construction ||
    !isNodeOfType(construction.parent.id, "Identifier") ||
    findEnclosingFunction(construction) !== effect
  )
    return null;
  const callbackValue = resolveStableValue(construction.arguments[0], context);
  const callback =
    isNodeOfType(callbackValue, "CallExpression") &&
    isReactApiCall(callbackValue, "useCallback", context.scopes)
      ? callbackValue.arguments[0]
      : callbackValue;
  // The native callback receives the observer as its second argument.
  if (!isNodeOfType(callback, "ArrowFunctionExpression") || callback.params.length !== 0)
    return null;
  const storage = context.scopes.symbolFor(construction.parent.id);
  if (
    storage?.kind !== "const" ||
    !hasCompleteSymbolReferences(storage, context.scopes.rootScope.node, context.scopes)
  )
    return null;
  const calls: Array<EsTreeNodeOfType<"CallExpression">> = [];
  for (const reference of storage.references) {
    const member = reference.identifier.parent;
    if (
      reference.flag !== "read" ||
      !isNodeOfType(member, "MemberExpression") ||
      member.optional ||
      member.computed ||
      member.object !== reference.identifier ||
      !isNodeOfType(member.property, "Identifier") ||
      (member.property.name !== "observe" && member.property.name !== "disconnect") ||
      !isNodeOfType(member.parent, "CallExpression") ||
      member.parent.optional ||
      member.parent.callee !== member
    )
      return null;
    calls.push(member.parent);
  }
  return calls;
};

const isObserverAttributeLiteral = (expression: EsTreeNode): boolean => {
  const value = stripParenExpression(expression);
  return (
    isNodeOfType(value, "Literal") &&
    (value.value === null ||
      typeof value.value === "string" ||
      typeof value.value === "number" ||
      typeof value.value === "boolean")
  );
};

const hasInlineDataAttributeProperties = (argument: EsTreeNode): boolean => {
  const expression = stripParenExpression(argument);
  return (
    isNodeOfType(expression, "ObjectExpression") &&
    expression.properties.every((property) => {
      if (
        !isNodeOfType(property, "Property") ||
        property.kind !== "init" ||
        property.method ||
        !getStaticPropertyKeyName(property)?.startsWith("data-")
      )
        return false;
      return isObserverAttributeLiteral(property.value);
    })
  );
};

interface PrivateIntrinsicChildrenObservation {
  hasSpread: boolean;
  refInitializer: EsTreeNodeOfType<"CallExpression">;
}

const getPrivateIntrinsicChildrenObservation = (
  helper: EsTreeNode,
  observe: EsTreeNode,
  trigger: EsTreeNode,
  effect: EsTreeNode,
  context: RuleContext,
): PrivateIntrinsicChildrenObservation | null => {
  if (
    !isFunctionLike(helper) ||
    helper.async ||
    helper.generator ||
    helper.params.length !== 0 ||
    !isNodeOfType(helper.body, "BlockStatement")
  )
    return null;
  const [loop] = helper.body.body;
  if (helper.body.body.length !== 1 || !isNodeOfType(loop, "ForOfStatement") || loop.await)
    return null;
  const loopBody =
    isNodeOfType(loop.body, "BlockStatement") && loop.body.body.length === 1
      ? loop.body.body[0]
      : loop.body;
  if (
    !isNodeOfType(loopBody, "ExpressionStatement") ||
    loopBody.expression !== observe ||
    !isNodeOfType(observe, "CallExpression") ||
    observe.arguments.length !== 1 ||
    !isNodeOfType(loop.left, "VariableDeclaration") ||
    loop.left.kind !== "const" ||
    !isNodeOfType(loop.right, "MemberExpression") ||
    loop.right.computed ||
    loop.right.optional ||
    !isNodeOfType(loop.right.property, "Identifier") ||
    loop.right.property.name !== "children" ||
    !isNodeOfType(loop.right.object, "Identifier")
  )
    return null;
  const [iterationBinding] = loop.left.declarations;
  const child = observe.arguments[0];
  if (
    !iterationBinding ||
    !isNodeOfType(iterationBinding.id, "Identifier") ||
    !isNodeOfType(child, "Identifier")
  )
    return null;
  const iterationSymbol = context.scopes.symbolFor(iterationBinding.id);
  if (!iterationSymbol || context.scopes.symbolFor(child)?.id !== iterationSymbol.id) return null;
  const element = context.scopes.symbolFor(loop.right.object);
  if (
    element?.kind !== "const" ||
    !element.initializer ||
    !hasCompleteSymbolReferences(element, context.scopes.rootScope.node, context.scopes) ||
    findEnclosingFunction(element.declarationNode) !== effect ||
    !isNodeOfType(trigger, "CallExpression") ||
    trigger.arguments.length !== 2 ||
    !isStaticChildObserverOptions(stripParenExpression(trigger.arguments[1])) ||
    !isNodeOfType(trigger.arguments[0], "Identifier") ||
    context.scopes.symbolFor(trigger.arguments[0])?.id !== element.id
  )
    return null;
  // Keep the DOM value local so an opaque caller cannot replace its children getter.
  if (
    !element.references.every(({ identifier, flag }) => {
      const parent = identifier.parent;
      return (
        flag === "read" &&
        (parent === loop.right ||
          identifier === trigger.arguments[0] ||
          (isNodeOfType(parent, "UnaryExpression") && parent.operator === "!"))
      );
    })
  )
    return null;
  const origin = stripParenExpression(element.initializer);
  const ref = resolveReactRefSymbol(origin, context.scopes);
  if (
    !ref ||
    ref.references.length !== 2 ||
    !hasCompleteSymbolReferences(ref, context.scopes.rootScope.node, context.scopes) ||
    ref.initializer?.type !== "CallExpression" ||
    ref.initializer.arguments.length !== 1 ||
    !isNodeOfType(ref.initializer.arguments[0], "Literal") ||
    ref.initializer.arguments[0].value !== null
  )
    return null;
  const renderedReference = ref.references.find(({ identifier }) => identifier.parent !== origin);
  if (
    renderedReference?.flag !== "read" ||
    !ref.references.some(({ identifier, flag }) => flag === "read" && identifier.parent === origin)
  )
    return null;
  const expression = renderedReference.identifier.parent;
  const attribute = expression?.parent;
  const opening = attribute?.parent;
  if (
    !isNodeOfType(expression, "JSXExpressionContainer") ||
    expression.expression !== renderedReference.identifier ||
    !isNodeOfType(attribute, "JSXAttribute") ||
    !isNodeOfType(attribute.name, "JSXIdentifier") ||
    attribute.name.name !== "ref" ||
    !isNodeOfType(opening, "JSXOpeningElement") ||
    !isNodeOfType(opening.name, "JSXIdentifier") ||
    opening.name.name !== "div" ||
    opening.attributes.at(-1) !== attribute
  )
    return null;
  const hasSpread = opening.attributes.some((other) => isNodeOfType(other, "JSXSpreadAttribute"));
  if (
    !opening.attributes.every((other) =>
      isNodeOfType(other, "JSXSpreadAttribute")
        ? hasInlineDataAttributeProperties(other.argument)
        : isNodeOfType(other, "JSXAttribute") &&
          isNodeOfType(other.name, "JSXIdentifier") &&
          other.name.name !== "is" &&
          (other === attribute ||
            !hasSpread ||
            other.value === null ||
            isObserverAttributeLiteral(other.value) ||
            (isNodeOfType(other.value, "JSXExpressionContainer") &&
              isObserverAttributeLiteral(other.value.expression))),
    )
  )
    return null;
  return { hasSpread, refInitializer: ref.initializer };
};

const hasOwnedMutationObserverInvocation = (
  effect: EsTreeNode,
  usage: SubscribeLikeUsage,
  resizeObserver: EsTreeNode,
  helper: EsTreeNode,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
  cleanupReturns: ReadonlyArray<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const binding = getFunctionBindingIdentifier(helper);
  const symbol = binding ? context.scopes.symbolFor(binding) : null;
  if (
    symbol?.kind !== "const" ||
    symbol.references.length !== 2 ||
    !isFunctionLike(effect) ||
    !isNodeOfType(effect.body, "BlockStatement")
  )
    return false;
  let setupStatement: EsTreeNodeOfType<"ExpressionStatement"> | undefined;
  let trigger: SubscribeLikeUsage | undefined;
  let hasConciseMutationCallback = false;
  let triggerAllocation: EsTreeNode | undefined;
  let triggerCalls: ReadonlyArray<EsTreeNodeOfType<"CallExpression">> | null = null;
  for (const reference of symbol.references) {
    const call = findDirectCallForReference(reference.identifier);
    const caller = call ? findEnclosingFunction(call) : null;
    if (
      !isNodeOfType(call, "CallExpression") ||
      call.optional ||
      call.arguments.length !== 0 ||
      !isFunctionLike(caller) ||
      caller.async ||
      caller.generator
    )
      return false;
    if (caller === effect) {
      if (!isNodeOfType(call.parent, "ExpressionStatement") || call.parent.parent !== effect.body)
        return false;
      setupStatement = call.parent;
      continue;
    }
    // Code before the helper could synchronously run cleanup and then re-observe.
    if (
      !isNodeOfType(caller, "ArrowFunctionExpression") ||
      caller.params.length !== 0 ||
      !isNodeOfType(caller.parent, "NewExpression") ||
      caller.parent.arguments[0] !== caller
    )
      return false;
    const callbackBody = caller.body;
    const startsWithHelperCall = isNodeOfType(callbackBody, "BlockStatement")
      ? isNodeOfType(call.parent, "ExpressionStatement") && callbackBody.body[0] === call.parent
      : stripParenExpression(callbackBody) === call;
    if (!startsWithHelperCall) return false;
    hasConciseMutationCallback = !isNodeOfType(callbackBody, "BlockStatement");
    triggerAllocation = caller.parent.parent?.parent ?? undefined;
    triggerCalls = getPrivateNativeObserverCalls(
      caller.parent,
      "MutationObserver",
      effect,
      context,
    );
    const registrations = triggerCalls?.filter((method) => getCalleeName(method) === "observe");
    if (registrations?.length !== 1) return false;
    const [registration] = registrations;
    if (findEnclosingFunction(registration) !== effect) return false;
    trigger = allUsages.find((candidate) => candidate.node === registration);
  }
  if (!setupStatement || !trigger || !triggerCalls) return false;
  const observation = getPrivateIntrinsicChildrenObservation(
    helper,
    usage.node,
    trigger.node,
    effect,
    context,
  );
  if (!observation) return false;
  const resizeCalls = getPrivateNativeObserverCalls(
    resizeObserver,
    "ResizeObserver",
    effect,
    context,
  );
  if (
    !resizeCalls ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes) ||
    resizeCalls.some(
      (call) =>
        getCalleeName(call) === "observe" &&
        call !== usage.node &&
        findEnclosingFunction(call) !== effect,
    )
  )
    return false;
  if (hasConciseMutationCallback || observation.hasSpread) {
    const effectArgument = findTransparentExpressionRoot(effect);
    const effectCall = effectArgument.parent;
    if (
      !isNodeOfType(effectCall, "CallExpression") ||
      effectCall.arguments[0] !== effectArgument ||
      !isDirectNamedReactApiCall(effectCall, CLEANUP_EFFECT_HOOK_NAMES, context.scopes) ||
      !isDirectNamedReactApiCall(observation.refInitializer, "useRef", context.scopes) ||
      !hasClosedReactValueImports(context.scopes) ||
      hasConfiguredReactJsxOverride(context.filename)
    )
      return false;
    if (isNodeOfType(resizeObserver, "NewExpression")) {
      const resizeCallback = resolveStableValue(resizeObserver.arguments[0], context);
      if (
        isNodeOfType(resizeCallback, "CallExpression") &&
        !isDirectNamedReactApiCall(resizeCallback, "useCallback", context.scopes)
      )
        return false;
    }
  }
  const effectStatements = effect.body.body;
  const setupIndex = effectStatements.findIndex((statement) => statement === setupStatement);
  const cleanupReturn = effectStatements[setupIndex + 3];
  if (
    setupIndex < 0 ||
    !triggerAllocation ||
    !isNodeOfType(triggerAllocation, "VariableDeclaration") ||
    triggerAllocation.declarations.length !== 1 ||
    effectStatements[setupIndex + 1] !== triggerAllocation ||
    !isNodeOfType(trigger.node.parent, "ExpressionStatement") ||
    effectStatements[setupIndex + 2] !== trigger.node.parent ||
    !cleanupReturn ||
    !cleanupReturns.includes(cleanupReturn)
  )
    return false;
  const hasScopeDisposal = effectStatements.slice(0, setupIndex).some(
    (statement) =>
      isNodeOfType(statement, "VariableDeclaration") &&
      (statement.kind === "using" || statement.kind === "await using") &&
      statement.declarations.some(({ init }) => {
        const value = init ? stripParenExpression(init) : null;
        return !(
          (isNodeOfType(value, "Literal") && value.value === null) ||
          (isNodeOfType(value, "Identifier") &&
            value.name === "undefined" &&
            context.scopes.isGlobalReference(value)) ||
          (isNodeOfType(value, "UnaryExpression") && value.operator === "void")
        );
      }),
  );
  if (hasScopeDisposal) return false;
  const sourceText = context.sourceCode?.getText?.();
  return (
    sourceText !== undefined &&
    !/@jsx(?:Runtime|ImportSource|Frag)?\b/u.test(sourceText) &&
    hasAdjacentObserverDisconnects(cleanupReturn, resizeCalls, triggerCalls, context)
  );
};

const hasAdjacentObserverDisconnects = (
  cleanupReturn: EsTreeNode,
  resizeCalls: ReadonlyArray<EsTreeNodeOfType<"CallExpression">>,
  triggerCalls: ReadonlyArray<EsTreeNodeOfType<"CallExpression">>,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(cleanupReturn, "ReturnStatement")) return false;
  const cleanup = resolveStableValue(cleanupReturn.argument, context);
  if (
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.some((parameter) => !isNodeOfType(parameter, "Identifier")) ||
    !isNodeOfType(cleanup.body, "BlockStatement")
  )
    return false;
  const [first, second] = cleanup.body.body;
  const mutationCalls = triggerCalls;
  const releasedAtEntry = (calls: typeof resizeCalls, statement: EsTreeNode): boolean =>
    isNodeOfType(statement, "ExpressionStatement") &&
    calls.some(
      (call) =>
        call === statement.expression &&
        getCalleeName(call) === "disconnect" &&
        call.arguments.length === 0,
    );
  return Boolean(
    first &&
    second &&
    ((releasedAtEntry(resizeCalls, first) && releasedAtEntry(mutationCalls, second)) ||
      (releasedAtEntry(mutationCalls, first) && releasedAtEntry(resizeCalls, second))),
  );
};

const hasReturnedObserverDisconnect = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  allUsages: ReadonlyArray<SubscribeLikeUsage>,
): boolean => {
  const usageFunction = findEnclosingFunction(usage.node);
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "observe" ||
    usage.receiverKey === null ||
    !usageFunction ||
    !isFunctionLike(callback) ||
    !isNodeOfType(callback.body, "BlockStatement")
  ) {
    return false;
  }
  const matchingCleanupReturns: EsTreeNode[] = [];
  walkInsideStatementBlocks(callback.body, (child: EsTreeNode) => {
    if (!isNodeOfType(child, "ReturnStatement") || !child.argument) return;
    const cleanupFunction = resolveMemoizedLocalFunction(child.argument, context);
    if (!cleanupFunction || !isFunctionLike(cleanupFunction)) return;
    const disconnectCalls: EsTreeNode[] = [];
    walkAst(cleanupFunction.body, (cleanupChild: EsTreeNode) => {
      if (cleanupChild !== cleanupFunction.body && isFunctionLike(cleanupChild)) return false;
      const cleanupCall = isNodeOfType(cleanupChild, "ChainExpression")
        ? cleanupChild.expression
        : cleanupChild;
      const cleanupCallee = isNodeOfType(cleanupCall, "CallExpression")
        ? stripParenExpression(cleanupCall.callee)
        : null;
      if (
        isNodeOfType(cleanupCall, "CallExpression") &&
        isNodeOfType(cleanupCallee, "MemberExpression") &&
        !cleanupCallee.computed &&
        isNodeOfType(cleanupCallee.property, "Identifier") &&
        cleanupCallee.property.name === "disconnect" &&
        resolveExpressionKey(cleanupCallee.object, context) === usage.receiverKey
      ) {
        disconnectCalls.push(cleanupChild);
      }
    });
    if (doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, disconnectCalls, context)) {
      matchingCleanupReturns.push(child);
    }
  });
  if (isSynchronousIteratorCallback(usageFunction)) {
    return doMatchingNodesCoverEveryPathAfterUsage(usage.node, matchingCleanupReturns, context);
  }
  const receiver =
    isNodeOfType(usage.node, "CallExpression") &&
    isNodeOfType(usage.node.callee, "MemberExpression")
      ? stripParenExpression(usage.node.callee.object)
      : null;
  const receiverSymbol = isNodeOfType(receiver, "Identifier")
    ? context.scopes.symbolFor(receiver)
    : null;
  if (!receiverSymbol || findEnclosingFunction(receiverSymbol.declarationNode) !== callback) {
    return false;
  }
  if (usageFunction === callback) {
    return (
      receiverSymbol.kind === "const" &&
      Boolean(
        receiverSymbol.initializer &&
        isGlobalObserverConstruction(stripParenExpression(receiverSymbol.initializer), context),
      ) &&
      doNodesCoverEveryPathFromFunctionEntry(callback, matchingCleanupReturns, context)
    );
  }
  if (
    receiverSymbol.initializer &&
    hasOwnedMutationObserverInvocation(
      callback,
      usage,
      stripParenExpression(receiverSymbol.initializer),
      usageFunction,
      allUsages,
      matchingCleanupReturns,
      context,
    )
  ) {
    return true;
  }
  if (
    hasClosedMutationObserverTrigger(
      callback,
      usageFunction,
      usage,
      receiverSymbol,
      matchingCleanupReturns,
      context,
      allUsages,
    )
  )
    return true;
  if (
    receiverSymbol.kind === "const" &&
    receiverSymbol.initializer &&
    (isGlobalObserverConstruction(stripParenExpression(receiverSymbol.initializer), context) ||
      isNativeIntervalObserverConstruction(
        stripParenExpression(receiverSymbol.initializer),
        context.scopes,
      ))
  ) {
    const construction = stripParenExpression(receiverSymbol.initializer);
    const observerDeclaration = receiverSymbol.declarationNode;
    const observerStatement = observerDeclaration.parent;
    const observerCallback = isNodeOfType(construction, "NewExpression")
      ? construction.arguments[0]
      : null;
    const scheduler = usageFunction.parent;
    const timerDeclaration = scheduler?.parent;
    const timerStatement = timerDeclaration?.parent;
    if (
      callback.async ||
      callback.generator ||
      !isNodeOfType(usage.node, "CallExpression") ||
      !isNodeOfType(usage.node.callee, "MemberExpression") ||
      !isNodeOfType(construction, "NewExpression") ||
      !isNodeOfType(construction.callee, "Identifier") ||
      construction.callee.name !== "ResizeObserver" ||
      !isNodeOfType(observerDeclaration, "VariableDeclarator") ||
      !isNodeOfType(observerStatement, "VariableDeclaration") ||
      observerStatement.kind !== "const" ||
      !isNodeOfType(observerCallback, "ArrowFunctionExpression") ||
      observerCallback.async ||
      !isFunctionLike(usageFunction) ||
      usageFunction.async ||
      usageFunction.generator ||
      usageFunction.params.length !== 0 ||
      !isNodeOfType(usageFunction.body, "BlockStatement") ||
      !isNodeOfType(scheduler, "CallExpression") ||
      scheduler.optional ||
      !isNodeOfType(scheduler.callee, "Identifier") ||
      scheduler.callee.name !== "setInterval" ||
      !isNativeCleanupGlobalReference(scheduler.callee, context.scopes) ||
      scheduler.arguments[0] !== usageFunction ||
      findEnclosingFunction(scheduler) !== callback ||
      !isNodeOfType(timerDeclaration, "VariableDeclarator") ||
      timerDeclaration.init !== scheduler ||
      !isNodeOfType(timerDeclaration.id, "Identifier") ||
      !isNodeOfType(timerStatement, "VariableDeclaration") ||
      timerStatement.kind !== "const" ||
      timerStatement.parent !== observerStatement.parent ||
      !isNodeOfType(observerStatement.parent, "BlockStatement") ||
      !nodeDominatesNode(construction, scheduler, context)
    )
      return false;
    const [observerEntry, ...otherObserverParameters] = observerCallback.params;
    const [onlyObserverDeclaration, ...otherObserverDeclarations] = observerStatement.declarations;
    const [onlyTimerDeclaration, ...otherTimerDeclarations] = timerStatement.declarations;
    if (
      (observerEntry && !isNodeOfType(observerEntry, "Identifier")) ||
      otherObserverParameters.length ||
      onlyObserverDeclaration !== observerDeclaration ||
      otherObserverDeclarations.length ||
      onlyTimerDeclaration !== timerDeclaration ||
      otherTimerDeclarations.length
    )
      return false;
    let allocationAncestor: EsTreeNode | null = observerStatement.parent;
    while (allocationAncestor && allocationAncestor !== callback) {
      if (
        !isNodeOfType(allocationAncestor, "BlockStatement") &&
        !isNodeOfType(allocationAncestor, "IfStatement")
      )
        return false;
      allocationAncestor = allocationAncestor.parent ?? null;
    }
    if (allocationAncestor !== callback) return false;
    const timerSymbol = context.scopes.symbolFor(timerDeclaration.id);
    const [cleanupReturn, ...otherCleanupReturns] = matchingCleanupReturns;
    const cleanup = isNodeOfType(cleanupReturn, "ReturnStatement") ? cleanupReturn.argument : null;
    if (
      !timerSymbol ||
      timerSymbol.kind !== "const" ||
      timerSymbol.declarationNode !== timerDeclaration ||
      otherCleanupReturns.length ||
      !isNodeOfType(cleanupReturn, "ReturnStatement") ||
      !isNodeOfType(cleanup, "ArrowFunctionExpression") ||
      cleanup.async ||
      cleanup.params.length !== 0 ||
      !isNodeOfType(cleanup.body, "BlockStatement")
    )
      return false;
    const [cancelStatement, disconnectStatement, ...otherCleanupStatements] = cleanup.body.body;
    if (
      otherCleanupStatements.length ||
      !isNodeOfType(cancelStatement, "ExpressionStatement") ||
      !isNodeOfType(disconnectStatement, "ExpressionStatement")
    )
      return false;
    const cancel = cancelStatement.expression;
    const disconnect = disconnectStatement.expression;
    const observeMember = usage.node.callee;
    if (
      !isNodeOfType(cancel, "CallExpression") ||
      cancel.optional ||
      !isNodeOfType(cancel.callee, "Identifier") ||
      cancel.callee.name !== "clearInterval" ||
      !isNativeCleanupGlobalReference(cancel.callee, context.scopes) ||
      !isNodeOfType(disconnect, "CallExpression") ||
      disconnect.optional ||
      disconnect.arguments.length !== 0 ||
      !isNodeOfType(disconnect.callee, "MemberExpression") ||
      disconnect.callee.optional ||
      disconnect.callee.computed ||
      !isNodeOfType(disconnect.callee.property, "Identifier") ||
      disconnect.callee.property.name !== "disconnect" ||
      !isNodeOfType(disconnect.callee.object, "Identifier") ||
      context.scopes.symbolFor(disconnect.callee.object) !== receiverSymbol ||
      observeMember.optional ||
      observeMember.computed ||
      !isNodeOfType(observeMember.object, "Identifier") ||
      !isNodeOfType(observeMember.property, "Identifier") ||
      observeMember.property.name !== "observe" ||
      usage.node.optional ||
      !doNodesCoverEveryPathAfterNode(construction, [scheduler], context) ||
      !doNodesCoverEveryPathAfterNode(scheduler, [cleanupReturn], context) ||
      !nodeDominatesNode(cancel, disconnect, context)
    )
      return false;
    const [cancelledTimer, ...otherCancelArguments] = cancel.arguments;
    if (
      otherCancelArguments.length ||
      !isNodeOfType(cancelledTimer, "Identifier") ||
      context.scopes.symbolFor(cancelledTimer) !== timerSymbol
    )
      return false;
    const observerReceivers = new Set<EsTreeNode>([observeMember.object, disconnect.callee.object]);
    if (
      !receiverSymbol.references.every(
        (reference) =>
          reference.flag === "read" &&
          !isWithinAssignmentTarget(reference.identifier) &&
          observerReceivers.has(reference.identifier),
      ) ||
      !timerSymbol.references.every((reference) => {
        const call = reference.identifier.parent;
        const owner = findEnclosingFunction(reference.identifier);
        return (
          reference.flag === "read" &&
          !isWithinAssignmentTarget(reference.identifier) &&
          isNodeOfType(call, "CallExpression") &&
          !call.optional &&
          call.arguments[0] === reference.identifier &&
          call.arguments.every((argument) => argument === reference.identifier) &&
          isNodeOfType(call.callee, "Identifier") &&
          call.callee.name === "clearInterval" &&
          isNativeCleanupGlobalReference(call.callee, context.scopes) &&
          (owner === usageFunction || owner === cleanup)
        );
      })
    )
      return false;
    const allowedFunctions = new Set<EsTreeNode>([
      callback,
      observerCallback,
      usageFunction,
      cleanup,
    ]);
    let hasUnsupportedChannel = false;
    walkAst(callback, (child) => {
      if (hasUnsupportedChannel) return false;
      if (
        (isFunctionLike(child) && !allowedFunctions.has(child)) ||
        isNodeOfType(child, "AwaitExpression") ||
        isNodeOfType(child, "YieldExpression") ||
        isNodeOfType(child, "ThisExpression") ||
        (isNodeOfType(child, "Identifier") && child.name === "arguments") ||
        (isNodeOfType(child, "NewExpression") && child !== construction) ||
        (isNodeOfType(child, "CallExpression") &&
          getNativeTimerCallee(child.callee, context.scopes) !== null &&
          child !== scheduler)
      )
        hasUnsupportedChannel = true;
    });
    if (hasUnsupportedChannel) return false;
    const program = findProgramRoot(callback);
    if (!program) return false;
    const programFacts = getNativeIntervalObserverProgramFacts(program, context);
    return Boolean(
      programFacts &&
      !programFacts.hasUnsupportedChannel &&
      programFacts.constructions.size === NATIVE_INTERVAL_OBSERVER_CONSTRUCTION_COUNT &&
      programFacts.constructions.has(construction),
    );
  }
  if (
    !isFunctionLike(usageFunction) ||
    usageFunction.async ||
    usageFunction.generator ||
    !isNullishObserverInitializer(receiverSymbol.initializer, context)
  )
    return false;
  const assignments = receiverSymbol.references.filter((reference) => reference.flag !== "read");
  if (assignments.length !== 1) return false;
  const assignment = findTransparentExpressionRoot(assignments[0].identifier).parent;
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    findEnclosingFunction(assignment) !== usageFunction ||
    !isGlobalObserverConstruction(stripParenExpression(assignment.right), context) ||
    assignment.parent?.parent !== usageFunction.body
  )
    return false;
  const functionIdentifier = getFunctionBindingIdentifier(usageFunction);
  const functionSymbol = functionIdentifier ? context.scopes.symbolFor(functionIdentifier) : null;
  if (!functionSymbol || functionSymbol.references.length !== 2) return false;
  const invocationCalls = functionSymbol.references.flatMap((reference) => {
    const invocation = findDirectCallForReference(reference.identifier);
    return invocation && findEnclosingFunction(invocation) === callback ? [invocation] : [];
  });
  if (
    invocationCalls.length !== 1 ||
    invocationCalls[0].parent?.parent !== callback.body ||
    !doMatchingNodesCoverEveryPathAfterUsage(invocationCalls[0], matchingCleanupReturns, context)
  ) {
    return false;
  }
  const retryReference = functionSymbol.references.find(
    (reference) => !findDirectCallForReference(reference.identifier),
  );
  const retryCall =
    retryReference && findTransparentExpressionRoot(retryReference.identifier).parent;
  if (
    !isNodeOfType(retryCall, "CallExpression") ||
    !isNodeOfType(retryCall.callee, "Identifier") ||
    retryCall.callee.name !== "requestAnimationFrame" ||
    !context.scopes.isGlobalReference(retryCall.callee) ||
    retryCall.arguments[0] !== retryReference?.identifier ||
    findEnclosingFunction(retryCall) !== usageFunction
  )
    return false;
  const retryUsage: SubscribeLikeUsage = {
    kind: "timer",
    node: retryCall,
    resourceName: "requestAnimationFrame",
    registrationVerbName: "requestAnimationFrame",
    handleKey: findAssignedResourceKey(retryCall, context),
    receiverKey: null,
    eventKey: null,
    handlerKey: null,
  };
  return (
    !canNodeReachLaterNodeWithinFunction(retryCall, assignment, usageFunction, context) &&
    !canNodeReachLaterNodeWithinFunction(assignment, retryCall, usageFunction, context) &&
    hasEffectOwnedNestedTimerCleanup(
      callback,
      retryUsage,
      [...allUsages, retryUsage],
      matchingCleanupReturns,
      context,
    )
  );
};

const hasEffectLocalStoredDisposerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  doesEffectInvokeStoredDisposer({
    context,
    effectCallback: callback,
    resourceNode: usage.node,
    doesFunctionReleaseResource: (functionNode) =>
      isFunctionLike(functionNode) && doesCleanupFunctionReleaseUsage(functionNode, usage, context),
  });

interface ReturnedEffectAllocatorProof {
  registrationCalls: ReadonlySet<EsTreeNode>;
  cleanupFunctions: ReadonlySet<EsTreeNode>;
}

const RETURNED_EFFECT_ALLOCATOR_PROOFS = new WeakMap<
  ScopeAnalysis,
  WeakMap<EsTreeNode, ReturnedEffectAllocatorProof | null>
>();
const RETURNED_EFFECT_ALLOCATOR_RESULTS = new WeakMap<
  ScopeAnalysis,
  WeakMap<EsTreeNode, boolean>
>();
const RETURNED_ALLOCATOR_READONLY_HOOKS = new WeakMap<
  ScopeAnalysis,
  WeakMap<SymbolDescriptor, boolean>
>();
const RETURNED_ALLOCATOR_RUNTIME_TYPESCRIPT_NODES: ReadonlySet<string> = new Set([
  "TSModuleDeclaration",
  "TSModuleBlock",
  "TSEnumDeclaration",
  "TSImportEqualsDeclaration",
  "TSExportAssignment",
  "TSParameterProperty",
]);
const RETURNED_ALLOCATOR_INITIALIZATION = new WeakMap<
  SymbolDescriptor,
  WeakMap<EsTreeNode, boolean>
>();
const RETURNED_ALLOCATOR_STABLE_BINDINGS = new WeakMap<SymbolDescriptor, boolean>();
const RETURNED_EFFECT_ALLOCATOR_PROVIDER_SAFETY = new WeakMap<ScopeAnalysis, boolean>();
const RETURNED_ALLOCATOR_DYNAMIC_NAMES: ReadonlySet<string> = new Set([
  "eval",
  "Function",
  "require",
  "Object",
  "Reflect",
]);
const RETURNED_ALLOCATOR_PROVIDER_KEYS: ReadonlySet<string> = new Set([
  ...RETURNED_ALLOCATOR_DYNAMIC_NAMES,
  "__proto__",
  "__defineGetter__",
  "__defineSetter__",
  "constructor",
  "getBuiltinModule",
  "prototype",
]);
const RETURNED_ALLOCATOR_MUTABLE_PROVIDER_KEYS: ReadonlySet<string> = new Set([
  ...CLEANUP_EFFECT_HOOK_NAMES,
  "addEventListener",
  "removeEventListener",
  "document",
  "window",
  "globalThis",
  "React",
]);

const hasClosedReturnedAllocatorProviders = (context: RuleContext, node: EsTreeNode): boolean => {
  const cached = RETURNED_EFFECT_ALLOCATOR_PROVIDER_SAFETY.get(context.scopes);
  if (cached !== undefined) return cached;
  const program = findProgramRoot(node);
  let isClosed = program !== null;
  try {
    if (program)
      walkAst(program, (child) => {
        if (!isClosed) return false;
        if (RETURNED_ALLOCATOR_RUNTIME_TYPESCRIPT_NODES.has(child.type)) {
          isClosed = false;
          return false;
        }
        if (isTypeScriptTypePosition(child)) return false;
        if (
          isNodeOfType(child, "WithStatement") ||
          isNodeOfType(child, "ImportExpression") ||
          (isNodeOfType(child, "Identifier") && RETURNED_ALLOCATOR_DYNAMIC_NAMES.has(child.name))
        ) {
          isClosed = false;
          return false;
        }
        if (
          isNodeOfType(child, "ImportDeclaration") &&
          child.importKind !== "type" &&
          (child.source.value === "vm" || child.source.value === "node:vm") &&
          (child.specifiers.length === 0 ||
            child.specifiers.some(
              (specifier) =>
                !isNodeOfType(specifier, "ImportSpecifier") || specifier.importKind !== "type",
            ))
        )
          isClosed = false;
        if (
          isNodeOfType(child, "Identifier") &&
          isWithinAssignmentTarget(child) &&
          (RETURNED_ALLOCATOR_MUTABLE_PROVIDER_KEYS.has(child.name) ||
            context.scopes.symbolFor(child)?.kind === "import")
        )
          isClosed = false;
        if (!isNodeOfType(child, "MemberExpression") && !isNodeOfType(child, "Property")) return;
        const directKey = getStaticPropertyKeyName(child, { allowComputedString: true });
        const keyNode = isNodeOfType(child, "MemberExpression") ? child.property : child.key;
        if (
          (child.computed &&
            directKey === null &&
            !(isNodeOfType(keyNode, "Literal") && typeof keyNode.value === "number")) ||
          (directKey !== null &&
            (RETURNED_ALLOCATOR_PROVIDER_KEYS.has(directKey) ||
              (isWithinAssignmentTarget(child) &&
                RETURNED_ALLOCATOR_MUTABLE_PROVIDER_KEYS.has(directKey))))
        )
          isClosed = false;
      });
  } catch {
    isClosed = false;
  }
  RETURNED_EFFECT_ALLOCATOR_PROVIDER_SAFETY.set(context.scopes, isClosed);
  return isClosed;
};

const isReadonlyReturnedAllocatorHook = (
  symbol: SymbolDescriptor | null | undefined,
  context: RuleContext,
): boolean => {
  if (symbol?.kind !== "import") return false;
  let hooks = RETURNED_ALLOCATOR_READONLY_HOOKS.get(context.scopes);
  if (!hooks) {
    hooks = new WeakMap();
    RETURNED_ALLOCATOR_READONLY_HOOKS.set(context.scopes, hooks);
  }
  const cached = hooks.get(symbol);
  if (cached !== undefined) return cached;
  const isReadonly = symbol.references.every(
    (reference) => reference.flag === "read" && !isWithinAssignmentTarget(reference.identifier),
  );
  hooks.set(symbol, isReadonly);
  return isReadonly;
};

const isStableReturnedAllocatorBinding = (
  identifier: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(identifier, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(identifier);
  if (!symbol) return false;
  const cached = RETURNED_ALLOCATOR_STABLE_BINDINGS.get(symbol);
  if (cached !== undefined) return cached;
  const isStable = resolveStableLoopHandlerSymbolId(identifier, context) !== null;
  RETURNED_ALLOCATOR_STABLE_BINDINGS.set(symbol, isStable);
  return isStable;
};

const isNativeReturnedAllocatorReceiver = (
  expression: EsTreeNode | null | undefined,
  context: RuleContext,
): boolean => {
  if (isStableLoopReceiver(expression, context)) return true;
  if (!expression) return false;
  const receiver = stripParenExpression(expression);
  if (
    !isNodeOfType(receiver, "Identifier") ||
    (receiver.name !== "document" && receiver.name !== "window")
  )
    return false;
  const binding = context.scopes.symbolFor(receiver);
  return Boolean(
    binding &&
    (binding.kind === "ts-interface" || binding.kind === "ts-type-alias") &&
    !hasRuntimeValueBinding(binding),
  );
};

const isClosedReturnedAllocatorListenerCall = (
  call: EsTreeNode,
  method: string,
  context: RuleContext,
  initializationAnchor: EsTreeNode,
  executionAnchor: EsTreeNode = call,
): boolean => {
  if (!isNodeOfType(call, "CallExpression") || call.optional) return false;
  const callee = stripParenExpression(call.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    callee.optional ||
    getStaticPropertyKeyName(callee) !== method ||
    call.arguments.length < EVENT_LISTENER_HANDLER_ARGUMENT_INDEX + 1 ||
    call.arguments.length > EVENT_LISTENER_HANDLER_ARGUMENT_INDEX + 2 ||
    call.arguments.some((argument) => isNodeOfType(argument, "SpreadElement"))
  )
    return false;
  const receiver = stripParenExpression(callee.object);
  const receiverSymbol = isNodeOfType(receiver, "Identifier")
    ? context.scopes.symbolFor(receiver)
    : null;
  const receiverValue = receiverSymbol?.initializer
    ? stripParenExpression(receiverSymbol.initializer)
    : null;
  const isCapturedRef = Boolean(
    isPrivatePlainConstIdentifier(receiver, context) &&
    isStableReturnedAllocatorBinding(receiver, context) &&
    isNodeOfType(receiverValue, "MemberExpression") &&
    !receiverValue.computed &&
    getStaticPropertyKeyName(receiverValue) === "current",
  );
  if (
    isCapturedRef &&
    !isPresenceProvenBeforeNode(initializationAnchor, (test) =>
      flattenLogicalAndChain(stripParenExpression(test)).some((operand) => {
        const candidate = stripParenExpression(operand);
        const root = findTransparentExpressionRoot(candidate);
        const parent = root.parent;
        const isTruthiness = Boolean(
          (isNodeOfType(parent, "UnaryExpression") && parent.operator === "!") ||
          (isNodeOfType(parent, "LogicalExpression") && parent.operator === "&&") ||
          ((isNodeOfType(parent, "IfStatement") ||
            isNodeOfType(parent, "ConditionalExpression") ||
            isNodeOfType(parent, "WhileStatement") ||
            isNodeOfType(parent, "ForStatement")) &&
            parent.test === root),
        );
        return (
          isTruthiness &&
          isNodeOfType(candidate, "Identifier") &&
          context.scopes.symbolFor(candidate) === receiverSymbol
        );
      }),
    )
  )
    return false;
  const isCapturedGlobal = Boolean(
    isPrivatePlainConstIdentifier(receiver, context) &&
    isStableReturnedAllocatorBinding(receiver, context) &&
    isNativeReturnedAllocatorReceiver(receiverValue, context),
  );
  const event = call.arguments[0];
  const handler = call.arguments[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX];
  const handlerSymbol = isNodeOfType(handler, "Identifier")
    ? context.scopes.symbolFor(handler)
    : null;
  const options = call.arguments[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX + 1];
  const stableOptions = options ? resolveReadOnlyEventListenerOptions(options, context) : null;
  {
    for (const reference of [receiver, handler, options]) {
      if (
        !isNodeOfType(reference, "Identifier") ||
        context.scopes.isGlobalReference(reference) ||
        isNativeReturnedAllocatorReceiver(reference, context)
      )
        continue;
      const symbol = context.scopes.symbolFor(reference);
      if (!symbol?.initializer || !isNodeOfType(symbol.declarationNode, "VariableDeclarator"))
        return false;
      const declaration = symbol.declarationNode;
      const owner = findEnclosingFunction(executionAnchor);
      if (isFunctionLike(owner) && declaration.parent?.parent === owner.body) {
        if (declaration.range[1] > executionAnchor.range[0]) return false;
        continue;
      }
      let anchors = RETURNED_ALLOCATOR_INITIALIZATION.get(symbol);
      if (!anchors) {
        anchors = new WeakMap();
        RETURNED_ALLOCATOR_INITIALIZATION.set(symbol, anchors);
      }
      let isInitialized = anchors.get(initializationAnchor);
      if (isInitialized === undefined) {
        isInitialized = nodeDominatesNode(declaration, initializationAnchor, context);
        anchors.set(initializationAnchor, isInitialized);
      }
      if (!isInitialized) return false;
    }
  }
  return Boolean(
    (isNativeReturnedAllocatorReceiver(receiver, context) || isCapturedRef || isCapturedGlobal) &&
    isNodeOfType(event, "Literal") &&
    typeof event.value === "string" &&
    isNodeOfType(handler, "Identifier") &&
    isPrivatePlainConstIdentifier(handler, context) &&
    isStableReturnedAllocatorBinding(handler, context) &&
    isFunctionLike(handlerSymbol?.initializer) &&
    (!options ||
      (isNodeOfType(stableOptions, "Literal") &&
        resolveEventListenerCapture(stableOptions) !== null)),
  );
};

const getReturnedEffectAllocatorProof = (
  callback: EsTreeNode,
  allocator: EsTreeNode,
  context: RuleContext,
): ReturnedEffectAllocatorProof | null => {
  let proofs = RETURNED_EFFECT_ALLOCATOR_PROOFS.get(context.scopes);
  if (!proofs) {
    proofs = new WeakMap();
    RETURNED_EFFECT_ALLOCATOR_PROOFS.set(context.scopes, proofs);
  }
  if (proofs.has(allocator)) return proofs.get(allocator) ?? null;
  proofs.set(allocator, null);
  if (
    !isFunctionLike(allocator) ||
    allocator.async ||
    allocator.generator ||
    allocator.params.length !== 0 ||
    !isNodeOfType(allocator.body, "BlockStatement")
  )
    return null;
  const binding = getFunctionBindingIdentifier(allocator);
  const symbol = binding ? context.scopes.symbolFor(binding) : null;
  const invocation = findSingleDirectInvocation(allocator, callback, context);
  const effectCall = callback.parent;
  const hookCallee = isNodeOfType(effectCall, "CallExpression")
    ? stripParenExpression(effectCall.callee)
    : null;
  const hookBinding = isNodeOfType(hookCallee, "MemberExpression")
    ? stripParenExpression(hookCallee.object)
    : hookCallee;
  const hookSymbol = isNodeOfType(hookBinding, "Identifier")
    ? context.scopes.symbolFor(hookBinding)
    : null;
  const hook = hookCallee ? resolveImportedApiReference(hookCallee, context.scopes) : null;
  if (
    !binding ||
    !isPrivatePlainConstIdentifier(binding, context) ||
    !symbol ||
    symbol.initializer !== allocator ||
    findEnclosingFunction(symbol.declarationNode) !== callback ||
    !symbol.references.every((reference) => reference.flag === "read") ||
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.optional ||
    invocation.arguments.length !== 0 ||
    !isNodeOfType(invocation.parent, "ReturnStatement") ||
    invocation.parent.argument !== invocation ||
    !hook ||
    hook.source !== "react" ||
    !hook.importedName ||
    !CLEANUP_EFFECT_HOOK_NAMES.has(hook.importedName) ||
    !isReadonlyReturnedAllocatorHook(hookSymbol, context) ||
    !hasClosedReturnedAllocatorProviders(context, callback)
  )
    return null;
  for (
    let parent = invocation.parent.parent;
    parent && parent !== callback;
    parent = parent.parent
  ) {
    if (isNodeOfType(parent, "TryStatement")) return null;
  }
  const registrationCalls = new Set<EsTreeNode>();
  const cleanupFunctions = new Set<EsTreeNode>();
  const inspectCleanup = (cleanup: EsTreeNode, creation: EsTreeNode): boolean => {
    if (
      !isFunctionLike(cleanup) ||
      cleanup.async ||
      cleanup.generator ||
      cleanup.params.length !== 0
    )
      return false;
    if (!isNodeOfType(cleanup.body, "BlockStatement")) {
      return isClosedReturnedAllocatorListenerCall(
        cleanup.body,
        "removeEventListener",
        context,
        invocation,
        creation,
      );
    }
    return cleanup.body.body.every(
      (statement) =>
        isNodeOfType(statement, "TSInterfaceDeclaration") ||
        isNodeOfType(statement, "TSTypeAliasDeclaration") ||
        (isNodeOfType(statement, "ExpressionStatement") &&
          isClosedReturnedAllocatorListenerCall(
            statement.expression,
            "removeEventListener",
            context,
            invocation,
            creation,
          )),
    );
  };
  for (const statement of allocator.body.body) {
    if (
      isNodeOfType(statement, "TSInterfaceDeclaration") ||
      isNodeOfType(statement, "TSTypeAliasDeclaration")
    )
      continue;
    if (isNodeOfType(statement, "VariableDeclaration")) {
      if (statement.kind !== "const" && statement.kind !== "let") return null;
      for (const declaration of statement.declarations) {
        if (!isNodeOfType(declaration.id, "Identifier") || !declaration.init) return null;
        const initializer = declaration.init;
        const isPrimitive =
          isNodeOfType(initializer, "Literal") &&
          !("regex" in initializer) &&
          !("bigint" in initializer) &&
          (initializer.value === null ||
            typeof initializer.value === "boolean" ||
            typeof initializer.value === "string" ||
            typeof initializer.value === "number");
        if (!isPrimitive && !(statement.kind === "const" && isFunctionLike(initializer)))
          return null;
      }
      continue;
    }
    if (
      isNodeOfType(statement, "ExpressionStatement") &&
      isClosedReturnedAllocatorListenerCall(
        statement.expression,
        "addEventListener",
        context,
        invocation,
      )
    ) {
      registrationCalls.add(statement.expression);
      continue;
    }
    if (!isNodeOfType(statement, "ReturnStatement")) return null;
    if (!statement.argument) continue;
    const returned = stripParenExpression(statement.argument);
    if (
      isNodeOfType(returned, "Identifier") &&
      returned.name === "undefined" &&
      context.scopes.isGlobalReference(returned)
    )
      continue;
    if (!inspectCleanup(returned, statement)) return null;
    cleanupFunctions.add(returned);
  }
  if (registrationCalls.size === 0 || cleanupFunctions.size === 0) return null;
  const proof = { registrationCalls, cleanupFunctions };
  proofs.set(allocator, proof);
  return proof;
};

const hasReturnedEffectLocalAllocatorCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  let results = RETURNED_EFFECT_ALLOCATOR_RESULTS.get(context.scopes);
  if (!results) {
    results = new WeakMap();
    RETURNED_EFFECT_ALLOCATOR_RESULTS.set(context.scopes, results);
  }
  const cached = results.get(usage.node);
  if (cached !== undefined) return cached;
  results.set(usage.node, false);
  if (usage.kind !== "subscribe" || usage.registrationVerbName !== "addEventListener") return false;
  const allocator = findEnclosingFunction(usage.node);
  if (!allocator || allocator === callback) return false;
  const proof = getReturnedEffectAllocatorProof(callback, allocator, context);
  if (!proof || !proof.registrationCalls.has(usage.node)) return false;
  const matches = functionReturnsMatchingExpressionOnEveryPathAfterNode(
    allocator,
    usage.node,
    context.scopes,
    (returned) =>
      proof.cleanupFunctions.has(returned) &&
      doesCleanupFunctionReleaseUsage(returned, usage, context, new Set(), new Map(), true),
    context.cfg,
  );
  results.set(usage.node, matches);
  return matches;
};

const doesFocusEffectForwardNestedTimerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (usage.kind !== "timer") return false;
  const isOwningFocusCall = (call: EsTreeNodeOfType<"CallExpression">): boolean =>
    isFocusEffectHookCall(call, context.scopes) &&
    getCleanupEffectCallback(call, context) === callback;
  let callbackRoot = findTransparentExpressionRoot(callback);
  const memoCall = callbackRoot.parent;
  if (
    isNodeOfType(memoCall, "CallExpression") &&
    memoCall.arguments[0] === callbackRoot &&
    isReactApiCall(memoCall, "useCallback", context.scopes)
  ) {
    callbackRoot = findTransparentExpressionRoot(memoCall);
  }
  const callbackCall = callbackRoot.parent;
  if (
    !(
      isNodeOfType(callbackCall, "CallExpression") &&
      callbackCall.arguments[0] === callbackRoot &&
      isOwningFocusCall(callbackCall)
    ) &&
    !isFunctionExclusivelyPassedToHook(callback, context, isOwningFocusCall)
  ) {
    return false;
  }
  const setupFunction = findEnclosingFunction(usage.node);
  if (
    !isFunctionLike(setupFunction) ||
    setupFunction === callback ||
    setupFunction.async ||
    setupFunction.generator ||
    findEnclosingFunction(setupFunction) !== callback ||
    !callbackReturnsCleanupForUsage(setupFunction, usage, context)
  ) {
    return false;
  }
  if (!isNodeOfType(setupFunction.body, "BlockStatement")) return false;
  const [allocationStatement, cleanupStatement, ...remainingStatements] = setupFunction.body.body;
  if (
    remainingStatements.length > 0 ||
    !isNodeOfType(allocationStatement, "VariableDeclaration") ||
    !isNodeOfType(cleanupStatement, "ReturnStatement")
  ) {
    return false;
  }
  const returnedCleanup =
    cleanupStatement.argument && stripParenExpression(cleanupStatement.argument);
  if (
    !isFunctionLike(returnedCleanup) ||
    returnedCleanup.async ||
    returnedCleanup.generator ||
    returnedCleanup.params.length > 0
  )
    return false;
  const cleanupBody = stripParenExpression(returnedCleanup.body);
  if (!isNodeOfType(cleanupBody, "CallExpression")) {
    if (!isNodeOfType(cleanupBody, "BlockStatement")) return false;
    const [releaseStatement, ...otherCleanupStatements] = cleanupBody.body;
    if (
      otherCleanupStatements.length > 0 ||
      !isNodeOfType(releaseStatement, "ExpressionStatement") ||
      !isNodeOfType(stripParenExpression(releaseStatement.expression), "CallExpression")
    )
      return false;
  }
  const [timerDeclaration, ...remainingDeclarations] = allocationStatement.declarations;
  if (
    remainingDeclarations.length > 0 ||
    !isNodeOfType(timerDeclaration?.id, "Identifier") ||
    timerDeclaration.init !== usage.node
  ) {
    return false;
  }
  if (!isFunctionLike(callback)) return false;
  if (!isNodeOfType(callback.body, "BlockStatement") || setupFunction.params.length > 0)
    return false;
  const setupDeclaration = setupFunction.parent;
  const setupStatement = isNodeOfType(setupFunction, "FunctionDeclaration")
    ? setupFunction
    : setupDeclaration?.parent;
  const [firstStatement, forwardingStatement, ...remainingCallbackStatements] = callback.body.body;
  if (firstStatement !== setupStatement) return false;
  if (isNodeOfType(forwardingStatement, "ReturnStatement")) {
    const invocation =
      forwardingStatement.argument && stripParenExpression(forwardingStatement.argument);
    if (
      remainingCallbackStatements.length > 0 ||
      !isNodeOfType(invocation, "CallExpression") ||
      invocation.arguments.length > 0 ||
      resolveExactLocalFunction(invocation.callee, context.scopes) !== setupFunction
    )
      return false;
  } else {
    if (
      !isNodeOfType(forwardingStatement, "VariableDeclaration") ||
      forwardingStatement.kind !== "const"
    )
      return false;
    const [cleanupDeclaration, ...otherCleanupDeclarations] = forwardingStatement.declarations;
    const [cleanupReturn, ...otherCallbackStatements] = remainingCallbackStatements;
    const invocation = cleanupDeclaration?.init && stripParenExpression(cleanupDeclaration.init);
    const returnedValue =
      isNodeOfType(cleanupReturn, "ReturnStatement") && cleanupReturn.argument
        ? stripParenExpression(cleanupReturn.argument)
        : null;
    if (
      otherCleanupDeclarations.length > 0 ||
      otherCallbackStatements.length > 0 ||
      !isNodeOfType(cleanupDeclaration?.id, "Identifier") ||
      !isNodeOfType(returnedValue, "Identifier") ||
      context.scopes.symbolFor(returnedValue) !== context.scopes.symbolFor(cleanupDeclaration.id) ||
      !isNodeOfType(invocation, "CallExpression") ||
      invocation.arguments.length > 0 ||
      resolveExactLocalFunction(invocation.callee, context.scopes) !== setupFunction
    )
      return false;
  }
  const setupBinding = getFunctionBindingIdentifier(setupFunction);
  const setupSymbol = setupBinding ? context.scopes.symbolFor(setupBinding) : null;
  if (!setupSymbol || setupSymbol.references.length === 0) return false;
  return setupSymbol.references.every((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const invocation = referenceRoot.parent;
    return Boolean(
      isNodeOfType(invocation, "CallExpression") &&
      invocation.callee === referenceRoot &&
      resolveExactLocalFunction(invocation.callee, context.scopes) === setupFunction &&
      findEnclosingFunction(invocation) === callback &&
      isExpressionReturnedFromFunction(invocation, callback, context),
    );
  });
};

const getDirectUnaryListenerInvocation = (
  statement: EsTreeNode | undefined,
  methodName: "addListener" | "removeListener",
) => {
  const guard = isNodeOfType(statement, "IfStatement") ? statement : null;
  if (guard?.alternate) return null;
  const branch = guard ? guard.consequent : statement;
  const invocation = isNodeOfType(branch, "BlockStatement")
    ? branch.body.length === 1
      ? branch.body[0]
      : null
    : branch;
  const expression = isNodeOfType(invocation, "ExpressionStatement")
    ? invocation.expression
    : invocation;
  if (
    !isNodeOfType(expression, "CallExpression") ||
    expression.optional ||
    expression.arguments.length !== UNARY_LISTENER_ARGUMENT_COUNT ||
    getCalleeName(expression) !== methodName ||
    !isNodeOfType(expression.callee, "MemberExpression") ||
    expression.callee.computed ||
    expression.callee.optional ||
    !isNodeOfType(expression.callee.object, "Identifier") ||
    !isNodeOfType(expression.arguments[0], "Identifier")
  ) {
    return null;
  }
  return {
    call: expression,
    receiver: expression.callee.object,
    handler: expression.arguments[0],
    guard,
  };
};

const getUnaryListenerBackingSet = (
  property: EsTreeNode | undefined,
  operation: "add" | "delete",
  context: RuleContext,
): EsTreeNodeOfType<"Identifier"> | null => {
  if (
    !isNodeOfType(property, "Property") ||
    property.computed ||
    property.kind !== "init" ||
    !isNodeOfType(property.value, "FunctionExpression") ||
    property.value.async ||
    property.value.generator ||
    property.value.params.length !== 1 ||
    !isNodeOfType(property.value.params[0], "Identifier")
  ) {
    return null;
  }
  const statements = property.value.body.body;
  const statement = statements.length === 1 ? statements[0] : null;
  const call = isNodeOfType(statement, "ExpressionStatement") ? statement.expression : null;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments.length !== 1 ||
    !isNodeOfType(call.arguments[0], "Identifier") ||
    !isNodeOfType(call.callee, "MemberExpression") ||
    call.callee.computed ||
    call.callee.optional ||
    !isNodeOfType(call.callee.object, "Identifier") ||
    !isNodeOfType(call.callee.property, "Identifier") ||
    call.callee.property.name !== operation
  ) {
    return null;
  }
  const parameter = context.scopes.symbolFor(property.value.params[0]);
  return parameter && context.scopes.symbolFor(call.arguments[0]) === parameter
    ? call.callee.object
    : null;
};

const hasClosedUnaryListenerReceiver = (
  addition: NonNullable<ReturnType<typeof getDirectUnaryListenerInvocation>>,
  removal: NonNullable<ReturnType<typeof getDirectUnaryListenerInvocation>>,
  context: RuleContext,
): boolean => {
  const receiver = context.scopes.symbolFor(addition.receiver);
  if (
    !receiver ||
    receiver.kind !== "const" ||
    receiver !== context.scopes.symbolFor(removal.receiver) ||
    receiver.declarationNode.parent?.parent?.type === "ExportNamedDeclaration" ||
    !hasCompleteSymbolReferences(receiver, context.scopes.rootScope.node, context.scopes) ||
    receiver.references.length !== 2 ||
    !receiver.references.every(
      ({ identifier }) => identifier === addition.receiver || identifier === removal.receiver,
    )
  ) {
    return false;
  }
  const initializer = getDirectUnreassignedInitializer(receiver);
  if (!isNodeOfType(initializer, "ObjectExpression") || initializer.properties.length !== 2)
    return false;
  const additionProperty = initializer.properties.find(
    (property) =>
      isNodeOfType(property, "Property") && getStaticPropertyKeyName(property) === "addListener",
  );
  const removalProperty = initializer.properties.find(
    (property) =>
      isNodeOfType(property, "Property") && getStaticPropertyKeyName(property) === "removeListener",
  );
  const addSet = getUnaryListenerBackingSet(additionProperty, "add", context);
  const removeSet = getUnaryListenerBackingSet(removalProperty, "delete", context);
  if (!addSet || !removeSet) return false;
  const set = context.scopes.symbolFor(addSet);
  if (
    !set ||
    set.kind !== "const" ||
    set !== context.scopes.symbolFor(removeSet) ||
    set.declarationNode.parent?.parent?.type === "ExportNamedDeclaration" ||
    !hasCompleteSymbolReferences(set, context.scopes.rootScope.node, context.scopes) ||
    !set.references.every(
      ({ identifier, flag }) =>
        identifier === addSet ||
        identifier === removeSet ||
        (flag === "read" &&
          isNodeOfType(identifier.parent, "ForOfStatement") &&
          identifier.parent.right === identifier),
    )
  ) {
    return false;
  }
  const allocation = getDirectUnreassignedInitializer(set);
  return (
    isNodeOfType(allocation, "NewExpression") &&
    allocation.arguments.length === 0 &&
    isNodeOfType(allocation.callee, "Identifier") &&
    allocation.callee.name === "Set" &&
    context.scopes.isGlobalReference(allocation.callee) &&
    !hasOpenUnaryListenerRuntime(allocation.callee, context)
  );
};

const isDirectNamedReactHook = (
  callee: EsTreeNode,
  name: "useEffect" | "useCallback" | "useRef",
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(callee, "Identifier") ||
    !isNodeOfType(context.scopes.symbolFor(callee)?.declarationNode, "ImportSpecifier")
  ) {
    return false;
  }
  const symbol = context.scopes.symbolFor(callee);
  const api = resolveImportedApiReference(callee, context.scopes);
  return (
    !!symbol && isSymbolReadOnly(symbol) && api?.source === "react" && api.importedName === name
  );
};

const hasOpenUnaryListenerRuntime = (
  setConstructor: EsTreeNodeOfType<"Identifier">,
  context: RuleContext,
): boolean => {
  let hasOpenProvider = false;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (hasOpenProvider) return false;
    if (
      isNodeOfType(node, "ImportDeclaration") &&
      node.source.value === "react" &&
      node.importKind !== "type"
    ) {
      hasOpenProvider = node.specifiers.some(
        (specifier) =>
          !isNodeOfType(specifier, "ImportSpecifier") &&
          ["useEffect", "useCallback"].some((name) =>
            hasPossibleStaticPropertyMutationOrEscape(specifier.local, name, context.scopes),
          ),
      );
    }
    if (!isNodeOfType(node, "Identifier") || !context.scopes.isGlobalReference(node)) return;
    if (
      [
        "require",
        "eval",
        "Function",
        "globalThis",
        "global",
        "window",
        "self",
        "document",
      ].includes(node.name)
    ) {
      hasOpenProvider = true;
    }
    if (node.name === "Set" && node !== setConstructor && !isKeyedDraftTypeReference(node)) {
      hasOpenProvider = true;
    }
    return !hasOpenProvider;
  });
  return hasOpenProvider;
};

const hasDirectMemoizedUnaryListenerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (usage.kind !== "subscribe" || usage.registrationVerbName !== "addListener") return false;
  if (!isFunctionLike(callback) || callback.async || callback.generator) return false;
  const effectCall = callback.parent;
  const owner = findEnclosingFunction(callback);
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    effectCall.optional ||
    effectCall.arguments[0] !== callback ||
    !isFunctionLike(owner) ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    !isNodeOfType(effectCall.parent, "ExpressionStatement") ||
    effectCall.parent.parent !== owner.body ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2
  ) {
    return false;
  }
  if (!isDirectNamedReactHook(effectCall.callee, "useEffect", context)) return false;
  const [setup, exit] = callback.body.body;
  if (!isNodeOfType(exit, "ReturnStatement") || !exit.argument) return false;
  const cleanup = stripParenExpression(exit.argument);
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator || cleanup.params.length > 0)
    return false;
  const cleanupStatement = isNodeOfType(cleanup.body, "BlockStatement")
    ? cleanup.body.body.length === 1
      ? cleanup.body.body[0]
      : undefined
    : cleanup.body;
  const addition = getDirectUnaryListenerInvocation(setup, "addListener");
  const removal = getDirectUnaryListenerInvocation(cleanupStatement, "removeListener");
  if (!addition || addition.call !== usage.node || !removal) return false;

  const handler = context.scopes.symbolFor(addition.handler);
  if (
    !handler ||
    handler !== context.scopes.symbolFor(removal.handler) ||
    handler.kind !== "const" ||
    handler.declarationNode.parent?.parent !== owner.body ||
    handler.declarationNode.range[0] >= effectCall.range[0] ||
    !isSymbolReadOnly(handler) ||
    !hasCompleteSymbolReferences(handler, context.scopes.rootScope.node, context.scopes)
  ) {
    return false;
  }
  const memoizer = getDirectUnreassignedInitializer(handler);
  if (
    !isNodeOfType(memoizer, "CallExpression") ||
    memoizer.optional ||
    memoizer.arguments.length !== 2 ||
    !isFunctionLike(memoizer.arguments[0]) ||
    !isNodeOfType(memoizer.arguments[1], "ArrayExpression") ||
    !isDirectNamedReactHook(memoizer.callee, "useCallback", context)
  )
    return false;
  if (Boolean(addition.guard) !== Boolean(removal.guard)) return false;
  if (removal.guard) {
    const setupTest = addition.guard?.test;
    const removalTest = removal.guard.test;
    if (!isNodeOfType(setupTest, "Identifier") || !isNodeOfType(removalTest, "Identifier"))
      return false;
    const guard = context.scopes.symbolFor(setupTest);
    if (
      !guard ||
      guard !== context.scopes.symbolFor(removalTest) ||
      (guard.kind !== "parameter" && guard.kind !== "const") ||
      findEnclosingFunction(guard.bindingIdentifier) !== owner ||
      !isSymbolReadOnly(guard) ||
      !hasCompleteSymbolReferences(guard, context.scopes.rootScope.node, context.scopes) ||
      guard.references.some((reference) => isWithinAssignmentTarget(reference.identifier))
    ) {
      return false;
    }
  }
  return hasClosedUnaryListenerReceiver(addition, removal, context);
};

const hasSynchronousDisposerSlotCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "timer" ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    !isNodeOfType(callback.body, "BlockStatement")
  ) {
    return false;
  }
  const effectCall = callback.parent;
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    effectCall.optional ||
    effectCall.arguments[0] !== callback ||
    !isReactApiCall(effectCall, "useEffect", context.scopes, { resolveNamedAliases: true })
  ) {
    return false;
  }
  const [storageDeclaration, invocationStatement, cleanupReturn, ...otherStatements] =
    callback.body.body;
  if (
    otherStatements.length > 0 ||
    !isNodeOfType(storageDeclaration, "VariableDeclaration") ||
    storageDeclaration.kind !== "let" ||
    !isNodeOfType(invocationStatement, "ExpressionStatement") ||
    !isNodeOfType(cleanupReturn, "ReturnStatement") ||
    !cleanupReturn.argument
  ) {
    return false;
  }
  const [storage, ...otherDeclarations] = storageDeclaration.declarations;
  const initializer = storage?.init ? stripParenExpression(storage.init) : null;
  if (
    otherDeclarations.length > 0 ||
    !isNodeOfType(storage?.id, "Identifier") ||
    !isFunctionLike(initializer) ||
    initializer.async ||
    initializer.generator ||
    initializer.params.length > 0 ||
    !isNodeOfType(initializer.body, "BlockStatement") ||
    initializer.body.body.length > 0
  ) {
    return false;
  }
  const invocationExpression = stripParenExpression(invocationStatement.expression);
  const invocation =
    isNodeOfType(invocationExpression, "UnaryExpression") &&
    invocationExpression.operator === "void"
      ? stripParenExpression(invocationExpression.argument)
      : invocationExpression;
  if (
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.optional ||
    invocation.arguments.length > 0
  ) {
    return false;
  }
  const owner = stripParenExpression(invocation.callee);
  if (
    !isNodeOfType(owner, "ArrowFunctionExpression") ||
    !owner.async ||
    owner.params.length > 0 ||
    !isNodeOfType(owner.body, "BlockStatement")
  ) {
    return false;
  }
  const [allocation, publication, suspension, ...laterStatements] = owner.body.body;
  if (
    laterStatements.length > 0 ||
    !isNodeOfType(allocation, "VariableDeclaration") ||
    allocation.kind !== "const" ||
    !isNodeOfType(publication, "ExpressionStatement") ||
    !isNodeOfType(suspension, "ExpressionStatement") ||
    !isNodeOfType(stripParenExpression(suspension.expression), "AwaitExpression")
  ) {
    return false;
  }
  const [handle, ...otherHandles] = allocation.declarations;
  const assignment = stripParenExpression(publication.expression);
  if (
    otherHandles.length > 0 ||
    !isNodeOfType(handle?.id, "Identifier") ||
    !handle.init ||
    stripParenExpression(handle.init) !== usage.node ||
    !isNodeOfType(usage.node, "CallExpression") ||
    usage.node.optional ||
    !isNodeOfType(usage.node.callee, "Identifier") ||
    getNativeTimerCallee(usage.node.callee, context.scopes) === null ||
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    !isNodeOfType(assignment.left, "Identifier")
  ) {
    return false;
  }
  const [timerCallback, delay, ...extraArguments] = usage.node.arguments;
  if (
    !isFunctionLike(timerCallback) ||
    !isNodeOfType(delay, "Literal") ||
    typeof delay.value !== "number" ||
    !Number.isFinite(delay.value) ||
    extraArguments.length > 0
  ) {
    return false;
  }
  const disposer = stripParenExpression(assignment.right);
  const cleanup = stripParenExpression(cleanupReturn.argument);
  if (
    !isNodeOfType(disposer, "ArrowFunctionExpression") ||
    disposer.async ||
    disposer.params.length > 0 ||
    !isNodeOfType(cleanup, "ArrowFunctionExpression") ||
    cleanup.async ||
    cleanup.params.length > 0
  ) {
    return false;
  }
  const releaseCall = stripParenExpression(disposer.body);
  const cleanupCall = stripParenExpression(cleanup.body);
  if (
    !isNodeOfType(releaseCall, "CallExpression") ||
    releaseCall.optional ||
    !isNodeOfType(releaseCall.callee, "Identifier") ||
    !context.scopes.isGlobalReference(releaseCall.callee) ||
    !TIMER_CLEANUP_CALLEE_NAMES.has(releaseCall.callee.name) ||
    releaseCall.arguments.length !== 1 ||
    !isNodeOfType(cleanupCall, "CallExpression") ||
    cleanupCall.optional ||
    cleanupCall.arguments.length > 0 ||
    !isNodeOfType(cleanupCall.callee, "Identifier")
  ) {
    return false;
  }
  const storageSymbol = context.scopes.symbolFor(storage.id);
  const handleSymbol = context.scopes.symbolFor(handle.id);
  if (
    !storageSymbol ||
    !handleSymbol ||
    storageSymbol.kind !== "let" ||
    handleSymbol.kind !== "const" ||
    context.scopes.symbolFor(assignment.left) !== storageSymbol ||
    context.scopes.symbolFor(cleanupCall.callee) !== storageSymbol ||
    !storageSymbol.references.every(
      (reference) =>
        reference.identifier === assignment.left || reference.identifier === cleanupCall.callee,
    ) ||
    !handleSymbol.references.every((reference) =>
      releaseCall.arguments.some((argument) => argument === reference.identifier),
    )
  ) {
    return false;
  }
  let hasDirectEval = false;
  walkAst(callback, (child) => {
    if (hasDirectEval) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = stripParenExpression(child.callee);
    if (isNodeOfType(callee, "Identifier") && callee.name === "eval") hasDirectEval = true;
  });
  return !hasDirectEval && doesReleaseCallMatchUsage(releaseCall, usage, context);
};

const ALTERNATE_REACT_NATIVE_RUNTIME_PACKAGES = [
  "react-native-web",
  "react-native-windows",
  "react-native-macos",
  "@callstack/react-native-visionos",
];

const hasStockNativeBackHandlerPackage = (context: RuleContext): boolean => {
  if (!context.filename || classifyReactNativeFileTarget(context) !== "react-native") return false;
  const manifest = readNearestPackageManifest(context.filename);
  const declaredVersion = manifest?.dependencies?.["react-native"];
  if (typeof declaredVersion !== "string") return false;
  const version = parsePackageVersion(declaredVersion.trim());
  return Boolean(
    manifest &&
    version &&
    version.major === 0 &&
    version.minor >= 65 &&
    !version.isPrerelease &&
    !ALTERNATE_REACT_NATIVE_RUNTIME_PACKAGES.some((name) => declaresDependency(manifest, name)),
  );
};

const hasExclusiveBackHandlerImport = (
  provider: SymbolDescriptor,
  context: RuleContext,
): boolean => {
  const program = context.scopes.rootScope.node;
  let hasAlternativeProviderAccess = false;
  walkAst(program, (node) => {
    if (hasAlternativeProviderAccess) return false;
    if (isNodeOfType(node, "ImportDeclaration") && typeof node.source.value === "string") {
      if (node.source.value.startsWith("react-native/Libraries/Utilities/BackHandler")) {
        hasAlternativeProviderAccess = true;
      } else if (node.source.value === "react-native") {
        hasAlternativeProviderAccess = node.specifiers.some(
          (specifier) =>
            specifier !== provider.declarationNode &&
            (!isNodeOfType(specifier, "ImportSpecifier") ||
              getImportedName(specifier) === "BackHandler"),
        );
      }
    }
    if (isNodeOfType(node, "ImportExpression") || isNodeOfType(node, "TSImportEqualsDeclaration")) {
      hasAlternativeProviderAccess = true;
    }
    if (isNodeOfType(node, "CallExpression")) {
      const callee = getCalleeName(node);
      if (callee === "eval" || callee === "require") hasAlternativeProviderAccess = true;
    }
  });
  return !hasAlternativeProviderAccess;
};

const doesDirectBackHandlerRemoveReleaseUsage = (
  cleanupReturn: EsTreeNodeOfType<"ReturnStatement">,
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    !isNodeOfType(usage.node, "CallExpression") ||
    usage.node.optional ||
    usage.node.arguments.length !== 2 ||
    !isFunctionLike(callback) ||
    cleanupReturn.parent !== callback.body
  ) {
    return false;
  }
  const callbackRoot = findTransparentExpressionRoot(callback);
  const effectCall = callbackRoot.parent;
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    effectCall.arguments[0] !== callbackRoot ||
    !isReactApiCall(effectCall, "useEffect", context.scopes, { resolveNamedAliases: true })
  ) {
    return false;
  }

  const registration = findTransparentExpressionRoot(usage.node);
  const declarator = registration.parent;
  const declaration = declarator?.parent;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.parent !== callback.body ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.at(-2) !== declaration ||
    callback.body.body.at(-1) !== cleanupReturn
  ) {
    return false;
  }

  const returnedMember = cleanupReturn.argument
    ? stripParenExpression(cleanupReturn.argument)
    : null;
  if (
    !isNodeOfType(returnedMember, "MemberExpression") ||
    returnedMember.optional ||
    returnedMember.computed ||
    !isNodeOfType(returnedMember.property, "Identifier") ||
    returnedMember.property.name !== "remove" ||
    !isNodeOfType(returnedMember.object, "Identifier")
  ) {
    return false;
  }
  const handle = context.scopes.symbolFor(returnedMember.object);
  const program = context.scopes.rootScope.node;
  if (
    !handle ||
    handle.declarationNode !== declarator ||
    getDirectConstInitializer(handle) !== registration ||
    handle.references.length !== 1 ||
    handle.references[0]?.identifier !== returnedMember.object ||
    !hasCompleteSymbolReferences(handle, program, context.scopes)
  ) {
    return false;
  }

  const callee = stripParenExpression(usage.node.callee);
  const event = stripParenExpression(usage.node.arguments[0]);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier") ||
    callee.property.name !== "addEventListener" ||
    !isNodeOfType(callee.object, "Identifier") ||
    !isNodeOfType(event, "Literal") ||
    event.value !== "hardwareBackPress"
  ) {
    return false;
  }
  const receiver = context.scopes.symbolFor(callee.object);
  if (
    !receiver ||
    !isNodeOfType(receiver.declarationNode, "ImportSpecifier") ||
    receiver.references.length !== 1 ||
    receiver.references[0]?.identifier !== callee.object ||
    getValueImportSource(receiver) !== "react-native" ||
    getImportedName(receiver.declarationNode) !== "BackHandler" ||
    !hasCompleteSymbolReferences(receiver, program, context.scopes)
  ) {
    return false;
  }

  // Stock BackHandler returns a remover that captures its listener by closure.
  return (
    hasStockNativeBackHandlerPackage(context) && hasExclusiveBackHandlerImport(receiver, context)
  );
};

const doesBranchAssignedMediaCleanupReleaseUsage = (
  callback: EsTreeNode,
  returnStatement: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    !isClosedReactMediaEffect(callback, context.scopes) ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !isNodeOfType(returnStatement, "ReturnStatement") ||
    !returnStatement.argument ||
    usage.kind !== "subscribe" ||
    !["addEventListener", "addListener"].includes(usage.registrationVerbName ?? "") ||
    !isNodeOfType(usage.node, "CallExpression") ||
    findEnclosingFunction(usage.node) !== callback
  )
    return false;
  const statements = callback.body.body;
  const branch = statements.at(-2);
  const returned = stripParenExpression(returnStatement.argument);
  if (
    statements.at(-1) !== returnStatement ||
    !isNodeOfType(returned, "Identifier") ||
    !isNodeOfType(branch, "IfStatement")
  )
    return false;
  const slot = context.scopes.symbolFor(returned);
  if (
    !slot ||
    slot.kind !== "let" ||
    slot.initializer ||
    !isNodeOfType(slot.declarationNode, "VariableDeclarator") ||
    !isNodeOfType(slot.declarationNode.parent, "VariableDeclaration") ||
    slot.declarationNode.parent.parent !== callback.body ||
    !hasCompleteSymbolReferences(slot, context.scopes.rootScope.node, context.scopes)
  )
    return false;
  const registrationCallee = stripParenExpression(usage.node.callee);
  if (
    !isNodeOfType(registrationCallee, "MemberExpression") ||
    !isPlainMediaListenerCall(usage.registrationVerbName ?? "", usage.node, context.scopes) ||
    !isNodeOfType(registrationCallee.object, "Identifier")
  )
    return false;
  const receiver = context.scopes.symbolFor(registrationCallee.object);
  const acquisition =
    receiver?.kind === "const" ? resolveStableValue(registrationCallee.object, context) : null;
  if (
    !acquisition ||
    !isClosedDirectMatchMediaCall(acquisition, context.scopes, isPlainMediaListenerCall)
  )
    return false;
  // A closed branch pair carries its cleanup value to one final return. Never
  // merge unrelated assignments into the general stable-value resolver.
  const assignments: EsTreeNode[] = [];
  let matchingAssignment: EsTreeNode | null = null;
  let currentBranch: EsTreeNode | null | undefined = branch;
  while (currentBranch) {
    if (
      !isNodeOfType(currentBranch, "IfStatement") ||
      !isNodeOfType(currentBranch.consequent, "BlockStatement") ||
      currentBranch.consequent.body.length !== 2
    )
      return false;
    const [registrationStatement, assignmentStatement] = currentBranch.consequent.body;
    if (
      !isNodeOfType(registrationStatement, "ExpressionStatement") ||
      !isNodeOfType(registrationStatement.expression, "CallExpression") ||
      !isNodeOfType(assignmentStatement, "ExpressionStatement") ||
      !isNodeOfType(assignmentStatement.expression, "AssignmentExpression")
    )
      return false;
    const assignment = assignmentStatement.expression;
    const target = stripParenExpression(assignment.left);
    const cleanup = stripParenExpression(assignment.right);
    if (
      assignment.operator !== "=" ||
      !isNodeOfType(target, "Identifier") ||
      context.scopes.symbolFor(target) !== slot ||
      !isNodeOfType(cleanup, "ArrowFunctionExpression") ||
      cleanup.async ||
      cleanup.params.length !== 0 ||
      !isNodeOfType(cleanup.body, "CallExpression")
    )
      return false;
    assignments.push(assignment);
    if (registrationStatement.expression === usage.node) {
      if (
        !isPlainMediaListenerCall(
          usage.registrationVerbName === "addListener" ? "removeListener" : "removeEventListener",
          cleanup.body,
          context.scopes,
        ) ||
        !doesCleanupFunctionReleaseUsage(cleanup, usage, context, new Set(), new Map(), true)
      )
        return false;
      matchingAssignment = assignment;
    }
    currentBranch = currentBranch.alternate;
  }
  if (!matchingAssignment || slot.references.length !== assignments.length + 1) return false;
  const assignedTargets = new Set<EsTreeNode>(
    assignments.flatMap((assignment) =>
      isNodeOfType(assignment, "AssignmentExpression") ? [assignment.left] : [],
    ),
  );
  if (
    !slot.references.every(
      (reference) =>
        reference.identifier === returned ||
        (assignedTargets.has(reference.identifier) &&
          findEnclosingFunction(reference.identifier) === callback),
    )
  )
    return false;
  return (
    doMatchingNodesCoverEveryPathAfterUsage(usage.node, [matchingAssignment], context) &&
    doMatchingNodesCoverEveryPathAfterUsage(matchingAssignment, [returnStatement], context)
  );
};

const readOwnedContextualListenerVisit = (
  traversal: EsTreeNode,
  verb: "on" | "off",
  context: RuleContext,
) => {
  if (
    !isNodeOfType(traversal, "CallExpression") ||
    traversal.optional ||
    traversal.arguments.length !== 1
  )
    return null;
  const traversalMethod = stripParenExpression(traversal.callee);
  const visitor = traversal.arguments[0];
  if (
    !isNodeOfType(traversalMethod, "MemberExpression") ||
    traversalMethod.optional ||
    traversalMethod.computed ||
    getStaticPropertyKeyName(traversalMethod) !== "forEach" ||
    !isNodeOfType(traversalMethod.object, "Identifier") ||
    !isNodeOfType(visitor, "ArrowFunctionExpression") ||
    visitor.params.length !== 1 ||
    !isNodeOfType(visitor.params[0], "Identifier")
  )
    return null;
  const visit = getSingleInlineArrowExpression(visitor);
  if (!isNodeOfType(visit, "CallExpression") || visit.optional || visit.arguments.length !== 3)
    return null;
  const method = stripParenExpression(visit.callee);
  const [event, handler, receiverArgument] = visit.arguments;
  const item = context.scopes.symbolFor(visitor.params[0]);
  if (
    !item ||
    item.references.length !== 2 ||
    !isNodeOfType(method, "MemberExpression") ||
    method.computed ||
    method.optional ||
    getStaticPropertyKeyName(method) !== verb ||
    !isNodeOfType(method.object, "Identifier") ||
    context.scopes.symbolFor(method.object) !== item ||
    !isNodeOfType(receiverArgument, "Identifier") ||
    context.scopes.symbolFor(receiverArgument) !== item ||
    !isNodeOfType(event, "Literal") ||
    typeof event.value !== "string" ||
    !isNodeOfType(handler, "Identifier")
  )
    return null;
  return { collection: traversalMethod.object, event: event.value, handler, visit };
};

const hasPairedPrivateContextualCollection = (
  callback: EsTreeNode,
  registration: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length ||
    !isNodeOfType(callback.body, "BlockStatement")
  )
    return false;
  const effect = callback.parent;
  const statements = callback.body.body;
  if (hasUsingDeclaration(statements)) return false;
  const start = statements.at(-2);
  const returned = statements.at(-1);
  if (
    !isNodeOfType(effect, "CallExpression") ||
    effect.arguments[0] !== callback ||
    !isDirectNamedReactApiCall(effect, EFFECT_HOOK_NAMES, context.scopes) ||
    !isNodeOfType(start, "ExpressionStatement") ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !isNodeOfType(returned.argument, "ArrowFunctionExpression") ||
    returned.argument.params.length
  )
    return false;
  const acquired = readOwnedContextualListenerVisit(start.expression, "on", context);
  if (acquired?.visit !== registration) return false;
  const traversal = getSingleInlineArrowExpression(returned.argument);
  const release = traversal ? readOwnedContextualListenerVisit(traversal, "off", context) : null;
  if (!release || acquired.event !== release.event) return false;
  const root = context.scopes.rootScope.node;
  const collection = context.scopes.symbolFor(acquired.collection);
  const handler = context.scopes.symbolFor(acquired.handler);
  const values = collection ? getDirectConstInitializer(collection) : null;
  if (
    !collection ||
    context.scopes.symbolFor(release.collection) !== collection ||
    !isNodeOfType(values, "ArrayExpression") ||
    !values.elements.length ||
    findEnclosingFunction(collection.declarationNode) !== callback ||
    !hasCompleteSymbolReferences(collection, root, context.scopes) ||
    collection.references.length !== 2 ||
    !handler ||
    context.scopes.symbolFor(release.handler) !== handler ||
    !isFunctionLike(getDirectConstInitializer(handler)) ||
    findEnclosingFunction(handler.declarationNode) !== callback ||
    !hasCompleteSymbolReferences(handler, root, context.scopes) ||
    handler.references.length !== 2
  )
    return false;
  if (
    !values.elements.every((item) => {
      if (!isNodeOfType(item, "Identifier")) return false;
      const receiver = context.scopes.symbolFor(item);
      return (
        receiver &&
        receiver.references.length === 1 &&
        findEnclosingFunction(receiver.declarationNode) === callback &&
        hasCompleteSymbolReferences(receiver, root, context.scopes) &&
        hasClosedPairOfSetListenerMethods(receiver, callback, context, 1)
      );
    })
  )
    return false;
  const collectionKey = resolveExpressionKey(acquired.collection, context);
  return Boolean(
    collectionKey &&
    findDirectExhaustiveForEachCleanupFunction(release.visit, new Set([collectionKey]), context) ===
      returned.argument &&
    hasClosedReactSetRuntime(context) &&
    hasStockReactStateProvider(context),
  );
};

const effectHasCleanupForUsage = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  allUsages: ReadonlyArray<SubscribeLikeUsage> = [usage],
): boolean => {
  if (!isFunctionLike(callback)) {
    return false;
  }
  if (callback.async) return false;
  if (
    usage.registrationVerbName === "listen" &&
    isNodeOfType(usage.node, "CallExpression") &&
    hasReturnedOwnedHistoryListener(callback, usage.node, context)
  ) {
    return true;
  }
  if (usage.kind === "timer" && isNodeOfType(usage.node, "CallExpression")) {
    const callbackRoot = findTransparentExpressionRoot(callback);
    const callbackConsumer = callbackRoot.parent;
    if (
      isNodeOfType(callbackConsumer, "CallExpression") &&
      callbackConsumer.arguments[0] === callbackRoot &&
      isCleanupEffectHookCall(callbackConsumer, context) &&
      doesEffectDisposeNativeNodeTimer(callback, usage.node, context)
    ) {
      return true;
    }
  }
  if (hasSynchronousDisposerSlotCleanup(callback, usage, context)) {
    return true;
  }
  if (
    usage.kind === "subscribe" &&
    usage.registrationVerbName === "on" &&
    (hasDisposedMapboxLoadListener(callback, usage.node, context) ||
      hasPairedPrivateContextualCollection(callback, usage.node, context))
  ) {
    return true;
  }
  if (
    usage.kind === "timer" &&
    usage.registrationVerbName === "setTimeout" &&
    isEffectOwnedInlineTimerArrayCovered(callback, usage.node, context) &&
    !hasTimerCallbackResourceUsage(usage.node, context)
  )
    return true;
  const usageCallee = isNodeOfType(usage.node, "CallExpression")
    ? stripParenExpression(usage.node.callee)
    : null;
  const hasLogicalReceiver =
    isNodeOfType(usageCallee, "MemberExpression") &&
    hasLogicalReceiverOrigin(usageCallee.object, context.scopes);
  if (
    !hasLogicalReceiver &&
    (hasReturnedEffectLocalAllocatorCleanup(callback, usage, context) ||
      doesFocusEffectForwardNestedTimerCleanup(callback, usage, context) ||
      cleanupRegistryReleasesUsage(callback, usage, context) ||
      symmetricForEachListenerCleanupReleasesUsage(callback, usage, context) ||
      hasReturnedObserverDisconnect(callback, usage, context, allUsages) ||
      hasEffectLocalStoredDisposerCleanup(callback, usage, context) ||
      oneShotTimerHasUnmountGuard(usage, context) ||
      hasGuaranteedRefOwnedUnmountCleanup(callback, usage, context))
  ) {
    return true;
  }
  const hasLocalCallableResult = hasLocalCallableSubscriptionResult(usage, context);
  if (
    hasLocalCallableResult &&
    (findEnclosingFunction(usage.node) !== callback ||
      !hasGuaranteedLocalReceiverAllocations(usage, context))
  )
    return false;
  if (
    !hasLogicalReceiver &&
    !hasLocalCallableResult &&
    hasDirectMemoizedUnaryListenerCleanup(callback, usage, context)
  ) {
    return true;
  }
  if (
    !hasLogicalReceiver &&
    usage.kind === "subscribe" &&
    !hasLocalCallableResult &&
    findEnclosingFunction(usage.node) === callback &&
    doesResourceResultEscape(usage.node, true, true, context) &&
    isKnownCallableSubscriptionResult(usage, context)
  ) {
    return true;
  }
  if (!isNodeOfType(callback.body, "BlockStatement")) {
    return callback.body === usage.node && isKnownCallableSubscriptionResult(usage, context);
  }
  if (
    usage.registrationVerbName === "addEventListener" &&
    isNodeOfType(usage.node, "CallExpression") &&
    hasCleanedUpTimeoutListener(callback.body, usage.node, context)
  ) {
    return true;
  }
  const usageExpression = findTransparentExpressionRoot(usage.node);
  const usageAssignment = usageExpression.parent;
  const assignedHandleSymbol =
    isNodeOfType(usageAssignment, "AssignmentExpression") &&
    usageAssignment.operator === "=" &&
    usageAssignment.right === usageExpression &&
    isNodeOfType(usageAssignment.left, "Identifier")
      ? context.scopes.symbolFor(usageAssignment.left)
      : null;
  const requiresDirectReleasePathCoverage =
    hasLocalCallableResult ||
    hasLogicalReceiver ||
    (usage.kind === "subscribe" && usage.registrationVerbName === "observe") ||
    (usage.kind === "timer" &&
      ((findEnclosingFunction(usage.node) === callback &&
        isNodeOfType(usageAssignment, "VariableDeclarator")) ||
        Boolean(
          assignedHandleSymbol &&
          (assignedHandleSymbol.kind === "let" || assignedHandleSymbol.kind === "var") &&
          isNodeOfType(assignedHandleSymbol.declarationNode, "VariableDeclarator") &&
          findEnclosingFunction(assignedHandleSymbol.declarationNode) === callback,
        )));
  const matchingCleanupReturns: EsTreeNode[] = [];
  walkInsideStatementBlocks(callback.body, (child: EsTreeNode) => {
    if (!isNodeOfType(child, "ReturnStatement")) return;
    const returnStart = getRangeStart(child);
    const usageStart = getRangeStart(usage.node);
    if (returnStart !== null && usageStart !== null && returnStart < usageStart) return;
    if (hasLocalCallableResult) {
      if (doesReturnProvideLocalCleanup(child, usage, context)) matchingCleanupReturns.push(child);
      return;
    }
    const returnedValue = child.argument ? stripParenExpression(child.argument) : null;
    if (!returnedValue) return;
    if (
      doesBoundCleanupReleaseUsage(returnedValue, usage, context) ||
      doesDirectBackHandlerRemoveReleaseUsage(child, callback, usage, context)
    ) {
      matchingCleanupReturns.push(child);
      return;
    }
    if (
      usage.kind === "subscribe" &&
      (returnedValue === usage.node ||
        (getRangeStart(returnedValue) !== null &&
          getRangeStart(returnedValue) === getRangeStart(usage.node))) &&
      isKnownCallableSubscriptionResult(usage, context)
    ) {
      matchingCleanupReturns.push(child);
      return;
    }
    if (
      usage.kind === "subscribe" &&
      doesStableIdentifierCallUsageDisposer(returnedValue, usage, context)
    ) {
      matchingCleanupReturns.push(child);
      return;
    }
    if (isNodeOfType(returnedValue, "Identifier")) {
      if (returnedValue.name === "undefined" && context.scopes.isGlobalReference(returnedValue)) {
        return;
      }
      const returnedSymbol = context.scopes.symbolFor(returnedValue);
      if (!returnedSymbol?.initializer) {
        if (doesBranchAssignedMediaCleanupReleaseUsage(callback, child, usage, context))
          matchingCleanupReturns.push(child);
        return;
      }
    }
    const cleanupFunction = resolveStableValue(returnedValue, context);
    if (cleanupFunction && doesBoundCleanupReleaseUsage(cleanupFunction, usage, context)) {
      matchingCleanupReturns.push(child);
      return;
    }
    if (!cleanupFunction || !isFunctionLike(cleanupFunction)) return;
    if (
      hasLogicalReceiver &&
      [
        cleanupFunction,
        ...collectSynchronouslyInvokedLocalFunctions(cleanupFunction, context.scopes),
      ].some((invokedFunction) => findSubscribeLikeUsages(invokedFunction, context).length > 0)
    )
      return;
    if (
      doesCleanupFunctionReleaseUsage(
        cleanupFunction,
        usage,
        context,
        new Set(),
        new Map(),
        requiresDirectReleasePathCoverage,
      )
    ) {
      matchingCleanupReturns.push(child);
    }
  });
  if (
    hasOwnedObserverHelperCleanup(callback, usage, allUsages, matchingCleanupReturns, context) ||
    hasGuardedDeferredCleanup(callback, usage, matchingCleanupReturns, context) ||
    hasGuardedAsyncCleanup(callback, usage, matchingCleanupReturns, context)
  ) {
    return true;
  }
  if (
    hasEffectOwnedNestedTimerCleanup(callback, usage, allUsages, matchingCleanupReturns, context)
  ) {
    return true;
  }
  const usageFunction = findEnclosingFunction(usage.node);
  const triggerRegistrations = usageFunction
    ? findEffectOwnedListenerTriggerRegistrations(usageFunction, callback, context)
    : [];
  if (
    usage.kind === "subscribe" &&
    triggerRegistrations.length > 0 &&
    triggerRegistrations.every((triggerRegistration) =>
      doMatchingNodesCoverEveryPathAfterUsage(triggerRegistration, matchingCleanupReturns, context),
    )
  ) {
    return true;
  }
  if (
    hasLocalCallableResult &&
    !doUnknownCallsPreserveRelease(callback, usage, matchingCleanupReturns, context, true)
  )
    return false;
  return doMatchingNodesCoverEveryPathAfterUsage(
    resolveCleanupPathAnchor(usage.node, callback, context, usage),
    matchingCleanupReturns,
    context,
  );
};

const hasClosedDomListenerRuntime = (
  registrationReceiver: EsTreeNode,
  cleanupReceiver: EsTreeNode,
  context: RuleContext,
  runtime: "legacy" | "dom" | "dom-and-array" = "legacy",
): boolean => {
  const checkReflectiveAccess = runtime !== "legacy";
  let closed = true;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (!closed || node === registrationReceiver || node === cleanupReceiver) return false;
    const dependency =
      (isNodeOfType(node, "ImportDeclaration") && node.importKind !== "type") ||
      ((isNodeOfType(node, "ExportNamedDeclaration") ||
        isNodeOfType(node, "ExportAllDeclaration")) &&
        node.exportKind !== "type")
        ? node.source?.value
        : undefined;
    if (
      (dependency != null && dependency !== "react") ||
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ImportExpression") ||
      (isNodeOfType(node, "TSImportEqualsDeclaration") && node.importKind !== "type")
    ) {
      closed = false;
      return false;
    }
    if (
      isNodeOfType(node, "MemberExpression") ||
      (checkReflectiveAccess &&
        isNodeOfType(node, "Property") &&
        isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const member = getStaticPropertyKeyName(node, { allowComputedString: true });
      if (
        ((member === null || member === "addEventListener" || member === "removeEventListener") &&
          isWithinAssignmentTarget(node)) ||
        (checkReflectiveAccess &&
          (member === null ||
            member === "__proto__" ||
            member === "prototype" ||
            member === "constructor" ||
            member === "__defineGetter__" ||
            member === "__defineSetter__"))
      ) {
        closed = false;
        return false;
      }
    }
    if (isNodeOfType(node, "ImportDeclaration") && dependency === "react") {
      closed = node.specifiers.every(
        (specifier) =>
          isNodeOfType(specifier, "ImportSpecifier") && getImportedName(specifier) !== "default",
      );
    }
    if (
      isNodeOfType(node, "Identifier") &&
      (DOM_LISTENER_RUNTIME_GLOBALS.has(node.name) ||
        (checkReflectiveAccess && (node.name === "Object" || node.name === "Reflect")) ||
        (runtime === "dom-and-array" && node.name === "Array")) &&
      context.scopes.isGlobalReference(node)
    ) {
      closed = false;
      return false;
    }
  });
  return closed;
};

const hasTimerCallbackResourceUsage = (node: EsTreeNode, context: RuleContext): boolean => {
  if (!isNodeOfType(node, "CallExpression")) return true;
  const [callback] = node.arguments;
  if (!isFunctionLike(callback)) return true;
  const checkedFunctions = new Set<EsTreeNode>();
  let hasResourceUsage = false;
  walkAst(callback, (child) => {
    if (hasResourceUsage) return false;
    if (!isFunctionLike(child)) return;
    for (const invoked of collectSynchronouslyInvokedLocalFunctions(child, context.scopes)) {
      if (checkedFunctions.has(invoked)) continue;
      checkedFunctions.add(invoked);
      if (findSubscribeLikeUsages(invoked, context).length === 0) continue;
      hasResourceUsage = true;
      return false;
    }
  });
  return hasResourceUsage;
};

const getOnlyCleanupCall = (cleanup: EsTreeNode, parameterCount = 0) => {
  if (
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.length !== parameterCount
  ) {
    return null;
  }
  if (!isNodeOfType(cleanup.body, "BlockStatement")) return stripParenExpression(cleanup.body);
  const [statement] = cleanup.body.body;
  return cleanup.body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
};

const hasMatchingNativeListenerDisposer = (
  registration: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  mapping?: {
    effectCallback: EsTreeNode;
    eventParameter: EsTreeNodeOfType<"Identifier">;
  },
): boolean => {
  const eventParameter = mapping?.eventParameter;
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    !isFunctionLike(registration) ||
    registration.async ||
    registration.generator ||
    registration.params.length !== (eventParameter ? 1 : 0) ||
    !isNodeOfType(registration.body, "BlockStatement") ||
    registration.body.body.length !== 2
  ) {
    return false;
  }
  const [setup, returned] = registration.body.body;
  const add = usage.node;
  const remove =
    isNodeOfType(returned, "ReturnStatement") && returned.argument
      ? getOnlyCleanupCall(stripParenExpression(returned.argument))
      : null;
  if (
    !isNodeOfType(setup, "ExpressionStatement") ||
    stripParenExpression(setup.expression) !== add ||
    !isNodeOfType(add, "CallExpression") ||
    !isNodeOfType(remove, "CallExpression") ||
    add.optional ||
    remove.optional ||
    !isNodeOfType(add.callee, "MemberExpression") ||
    !isNodeOfType(remove.callee, "MemberExpression") ||
    add.callee.optional ||
    remove.callee.optional ||
    getStaticPropertyKeyName(remove.callee) !== "removeEventListener"
  ) {
    return false;
  }
  const receiver = add.callee.object;
  const cleanupReceiver = remove.callee.object;
  const [event, handler, capture] = add.arguments;
  const [cleanupEvent, cleanupHandler, cleanupCapture] = remove.arguments;
  const captureValue = (value: EsTreeNode | undefined) =>
    value === undefined
      ? false
      : isNodeOfType(value, "Literal") && typeof value.value === "boolean"
        ? value.value
        : null;
  const matchesEvent = eventParameter
    ? isNodeOfType(event, "Identifier") &&
      isNodeOfType(cleanupEvent, "Identifier") &&
      context.scopes.symbolFor(event)?.bindingIdentifier === eventParameter &&
      context.scopes.symbolFor(cleanupEvent)?.bindingIdentifier === eventParameter
    : isNodeOfType(event, "Literal") &&
      typeof event.value === "string" &&
      isNodeOfType(cleanupEvent, "Literal") &&
      event.value === cleanupEvent.value;
  const owner = findEnclosingFunction(mapping?.effectCallback ?? registration);
  const listener = isNodeOfType(handler, "Identifier") ? context.scopes.symbolFor(handler) : null;
  return (
    isNodeOfType(receiver, "Identifier") &&
    (receiver.name === "window" || receiver.name === "document") &&
    context.scopes.isGlobalReference(receiver) &&
    isNodeOfType(cleanupReceiver, "Identifier") &&
    receiver.name === cleanupReceiver.name &&
    context.scopes.isGlobalReference(cleanupReceiver) &&
    add.arguments.length <= 3 &&
    remove.arguments.length <= 3 &&
    matchesEvent &&
    captureValue(capture) !== null &&
    captureValue(capture) === captureValue(cleanupCapture) &&
    isNodeOfType(handler, "Identifier") &&
    listener?.kind === "const" &&
    isNodeOfType(cleanupHandler, "Identifier") &&
    context.scopes.symbolFor(cleanupHandler) === listener &&
    !!owner &&
    isClosedLocalListenerHandler(handler, owner, context) &&
    hasClosedDomListenerRuntime(
      receiver,
      cleanupReceiver,
      context,
      eventParameter ? "dom-and-array" : "dom",
    )
  );
};

const isClosedLocalListenerHandler = (
  argument: EsTreeNode,
  component: EsTreeNode,
  context: RuleContext,
): boolean => {
  const expression = stripParenExpression(argument);
  const binding = isNodeOfType(expression, "Identifier")
    ? context.scopes.symbolFor(expression)
    : null;
  const initializer = binding?.kind === "const" ? getDirectUnreassignedInitializer(binding) : null;
  const handler = initializer ? stripParenExpression(initializer) : expression;
  if (!isNodeOfType(handler, "ArrowFunctionExpression") || handler.async || handler.params.length)
    return false;
  const body = handler.body;
  if (isNodeOfType(body, "BlockStatement") && body.body.length === 0) return true;
  const statement = isNodeOfType(body, "BlockStatement") ? body.body[0] : null;
  const update = isNodeOfType(body, "BlockStatement")
    ? body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
      ? stripParenExpression(statement.expression)
      : null
    : stripParenExpression(body);
  if (
    !isNodeOfType(update, "CallExpression") ||
    update.optional ||
    !isNodeOfType(update.callee, "Identifier") ||
    update.arguments.length !== 1 ||
    !isNodeOfType(update.arguments[0], "Literal") ||
    typeof update.arguments[0].value !== "boolean"
  )
    return false;
  const state = resolveReactUseStatePair(update.callee, context.scopes);
  return Boolean(
    state &&
    state.setterSymbol.kind === "const" &&
    state.setterSymbol.references.every(
      ({ identifier, flag }) => flag === "read" && !isWithinAssignmentTarget(identifier),
    ) &&
    findEnclosingFunction(state.declarator) === component &&
    isNodeOfType(state.declarator.init, "CallExpression") &&
    isReactApiCall(state.declarator.init, "useState", context.scopes, {
      allowGlobalReactNamespace: false,
      allowUnboundBareCalls: false,
    }),
  );
};

const hasReturnedLocalListenerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "on" ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    callback.params.length !== 0 ||
    !isNodeOfType(usage.node, "CallExpression") ||
    !isNodeOfType(usage.node.callee, "MemberExpression") ||
    usage.node.arguments.length !== 1
  )
    return false;
  const returnedCall = findTransparentExpressionRoot(usage.node);
  const returnStatement = returnedCall.parent;
  if (
    returnedCall !== callback.body &&
    (!isNodeOfType(returnStatement, "ReturnStatement") ||
      returnStatement.argument !== returnedCall ||
      returnStatement.parent !== callback.body)
  )
    return false;
  const localReceiver = usage.node.callee.object;
  if (!isNodeOfType(localReceiver, "Identifier")) return false;
  const receiverSymbol = context.scopes.symbolFor(localReceiver);
  const component = findEnclosingFunction(callback);
  const effectCall = findTransparentExpressionRoot(callback).parent;
  if (
    !component ||
    !receiverSymbol ||
    findEnclosingFunction(receiverSymbol.declarationNode) !== component ||
    !usage.node.arguments[0] ||
    !isClosedLocalListenerHandler(usage.node.arguments[0], component, context) ||
    !isNodeOfType(effectCall, "CallExpression") ||
    !isNodeOfType(effectCall.callee, "Identifier") ||
    !isNodeOfType(
      context.scopes.symbolFor(effectCall.callee)?.declarationNode,
      "ImportSpecifier",
    ) ||
    resolveImportedApiReference(effectCall.callee, context.scopes)?.source !== "react"
  )
    return false;

  return hasClosedLocalCallableListenerRegistration(usage.node, context, "on", (registration) => {
    if (
      !isFunctionLike(registration) ||
      registration.params.length !== 1 ||
      !isNodeOfType(registration.params[0], "Identifier") ||
      !isNodeOfType(registration.body, "BlockStatement") ||
      registration.body.body.length !== 2
    )
      return false;
    const [registrationStatement, cleanupReturn] = registration.body.body;
    if (
      !isNodeOfType(registrationStatement, "ExpressionStatement") ||
      !isNodeOfType(cleanupReturn, "ReturnStatement") ||
      !cleanupReturn.argument
    )
      return false;
    const dispose = stripParenExpression(cleanupReturn.argument);
    if (!isFunctionLike(dispose) || dispose.async || dispose.generator || dispose.params.length > 0)
      return false;
    const registrationCall = stripParenExpression(registrationStatement.expression);
    const cleanupBody = dispose.body;
    const releaseStatement = isNodeOfType(cleanupBody, "BlockStatement")
      ? cleanupBody.body[0]
      : null;
    const releaseCall = isNodeOfType(cleanupBody, "BlockStatement")
      ? cleanupBody.body.length === 1 && isNodeOfType(releaseStatement, "ExpressionStatement")
        ? stripParenExpression(releaseStatement.expression)
        : null
      : stripParenExpression(cleanupBody);
    if (
      !isNodeOfType(registrationCall, "CallExpression") ||
      !isNodeOfType(registrationCall.callee, "MemberExpression") ||
      !isNodeOfType(releaseCall, "CallExpression") ||
      !isNodeOfType(releaseCall.callee, "MemberExpression")
    )
      return false;
    const receiver = registrationCall.callee.object;
    const releaseReceiver = releaseCall.callee.object;
    if (
      !isNodeOfType(receiver, "Identifier") ||
      (receiver.name !== "document" && receiver.name !== "window") ||
      !context.scopes.isGlobalReference(receiver) ||
      !isNodeOfType(releaseReceiver, "Identifier") ||
      releaseReceiver.name !== receiver.name ||
      !context.scopes.isGlobalReference(releaseReceiver) ||
      registrationCall.optional ||
      registrationCall.callee.optional ||
      releaseCall.optional ||
      releaseCall.callee.optional ||
      registrationCall.arguments.length !== 2 ||
      !isNodeOfType(registrationCall.arguments[0], "Literal") ||
      typeof registrationCall.arguments[0].value !== "string" ||
      !isNodeOfType(registrationCall.arguments[1], "Identifier") ||
      releaseCall.arguments.length !== 2 ||
      !isNodeOfType(releaseCall.arguments[0], "Literal") ||
      typeof releaseCall.arguments[0].value !== "string" ||
      !isNodeOfType(releaseCall.arguments[1], "Identifier")
    )
      return false;
    const handler = context.scopes.symbolFor(registration.params[0]);
    if (
      !handler ||
      context.scopes.symbolFor(registrationCall.arguments[1]) !== handler ||
      context.scopes.symbolFor(releaseCall.arguments[1]) !== handler
    )
      return false;
    const allocations = findSubscribeLikeUsages(registration, context);
    const [allocation] = allocations;
    return (
      allocations.length === 1 &&
      allocation?.node === registrationCall &&
      allocation.kind === "subscribe" &&
      allocation.registrationVerbName === "addEventListener" &&
      hasClosedDomListenerRuntime(receiver, releaseReceiver, context) &&
      effectHasCleanupForUsage(registration, allocation, context, [allocation])
    );
  });
};

const getInlineNamedReactEffect = (
  callback: EsTreeNode,
  context: RuleContext,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const effect = findTransparentExpressionRoot(callback).parent;
  return isNodeOfType(effect, "CallExpression") &&
    !effect.optional &&
    isNodeOfType(effect.callee, "Identifier") &&
    isNodeOfType(context.scopes.symbolFor(effect.callee)?.declarationNode, "ImportSpecifier") &&
    resolveImportedApiReference(effect.callee, context.scopes)?.source === "react" &&
    !!effect.arguments[0] &&
    stripParenExpression(effect.arguments[0]) === callback
    ? effect
    : null;
};

const getPrivateArrayOfEventNames = (
  receiver: EsTreeNode,
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  context: RuleContext,
): EsTreeNodeOfType<"ArrayExpression"> | null => {
  let input = stripParenExpression(receiver);
  if (isNodeOfType(input, "Identifier")) {
    const binding = context.scopes.symbolFor(input);
    if (
      binding?.kind !== "const" ||
      binding.declarationNode.parent?.parent !== effectBody ||
      !isNodeOfType(binding.declarationNode, "VariableDeclarator") ||
      binding.declarationNode.id !== binding.bindingIdentifier ||
      !binding.initializer ||
      binding.references.length !== 1 ||
      binding.references[0].identifier !== input ||
      !hasCompleteSymbolReferences(binding, context.scopes.rootScope.node, context.scopes)
    ) {
      return null;
    }
    input = stripParenExpression(binding.initializer);
  }
  return isNodeOfType(input, "ArrayExpression") &&
    input.elements.length > 0 &&
    input.elements.every(
      (element) => isNodeOfType(element, "Literal") && typeof element.value === "string",
    )
    ? input
    : null;
};

const getNativeListenerDisposerReplayRead = (
  cleanup: EsTreeNode,
  context: RuleContext,
): EsTreeNodeOfType<"Identifier"> | null => {
  const replay = getOnlyCleanupCall(stripParenExpression(cleanup));
  if (
    !isNodeOfType(replay, "CallExpression") ||
    replay.optional ||
    replay.arguments.length !== 1 ||
    !isNodeOfType(replay.callee, "MemberExpression") ||
    replay.callee.optional ||
    getStaticPropertyKeyName(replay.callee) !== "forEach" ||
    !isNodeOfType(replay.callee.object, "Identifier")
  ) {
    return null;
  }
  const [visit] = replay.arguments;
  if (!isFunctionLike(visit)) return null;
  const [dispose] = visit.params;
  const call = getOnlyCleanupCall(visit, 1);
  return isNodeOfType(dispose, "Identifier") &&
    isNodeOfType(call, "CallExpression") &&
    !call.optional &&
    call.arguments.length === 0 &&
    isNodeOfType(call.callee, "Identifier") &&
    context.scopes.symbolFor(call.callee)?.bindingIdentifier === dispose
    ? replay.callee.object
    : null;
};

const hasMappedNativeListenerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "BlockStatement")
  ) {
    return false;
  }
  const effect = getInlineNamedReactEffect(callback, context);
  if (!effect || !isCleanupEffectHookCall(effect, context)) return false;

  const declarations = callback.body.body.at(-2);
  const returnedCleanup = callback.body.body.at(-1);
  if (
    !isNodeOfType(declarations, "VariableDeclaration") ||
    declarations.kind !== "const" ||
    declarations.declarations.length !== 1 ||
    !isNodeOfType(returnedCleanup, "ReturnStatement") ||
    !returnedCleanup.argument
  ) {
    return false;
  }
  const [declaration] = declarations.declarations;
  const mappingCall = declaration.init && stripParenExpression(declaration.init);
  if (
    !isNodeOfType(declaration.id, "Identifier") ||
    !isNodeOfType(mappingCall, "CallExpression") ||
    mappingCall.optional ||
    mappingCall.arguments.length !== 1 ||
    !isNodeOfType(mappingCall.callee, "MemberExpression") ||
    mappingCall.callee.optional ||
    getStaticPropertyKeyName(mappingCall.callee) !== "map"
  ) {
    return false;
  }

  const map = mappingCall.arguments[0];
  if (!isNodeOfType(map, "ArrowFunctionExpression")) return false;
  const event = map.params[0];
  const resultRead = getNativeListenerDisposerReplayRead(returnedCleanup.argument, context);
  const result = context.scopes.symbolFor(declaration.id);
  if (
    !isNodeOfType(event, "Identifier") ||
    !resultRead ||
    !result ||
    context.scopes.symbolFor(resultRead) !== result ||
    result.references.length !== 1 ||
    result.references[0].identifier !== resultRead ||
    !hasCompleteSymbolReferences(result, context.scopes.rootScope.node, context.scopes) ||
    !getPrivateArrayOfEventNames(mappingCall.callee.object, callback.body, context) ||
    callback.body.body.some(
      (statement) =>
        isNodeOfType(statement, "VariableDeclaration") &&
        (statement.kind === "using" || statement.kind === "await using"),
    ) ||
    (context.filename && resolveModulePath(context.filename, "react"))
  ) {
    return false;
  }
  return hasMatchingNativeListenerDisposer(map, usage, context, {
    effectCallback: callback,
    eventParameter: event,
  });
};

const hasPushedNativeListenerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "BlockStatement")
  ) {
    return false;
  }
  const effect = getInlineNamedReactEffect(callback, context);
  const loop = callback.body.body.at(-2);
  const returned = callback.body.body.at(-1);
  if (
    !effect ||
    !isCleanupEffectHookCall(effect, context) ||
    !isNodeOfType(loop, "ForOfStatement") ||
    loop.await ||
    !isNodeOfType(loop.left, "VariableDeclaration") ||
    loop.left.kind !== "const" ||
    loop.left.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  ) {
    return false;
  }
  const [iteration] = loop.left.declarations;
  const loopBody = isNodeOfType(loop.body, "BlockStatement") ? loop.body.body : [loop.body];
  const [statement] = loopBody;
  const push = isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
  if (
    !isNodeOfType(iteration.id, "Identifier") ||
    loopBody.length !== 1 ||
    !isNodeOfType(push, "CallExpression") ||
    push.optional ||
    !isNodeOfType(push.callee, "MemberExpression") ||
    push.callee.optional ||
    push.callee.computed ||
    getStaticPropertyKeyName(push.callee) !== "push" ||
    !isNodeOfType(push.callee.object, "Identifier") ||
    push.arguments.length !== 1
  ) {
    return false;
  }

  const invocation = stripParenExpression(push.arguments[0]);
  if (
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.optional ||
    !isNodeOfType(invocation.callee, "Identifier") ||
    invocation.arguments.length !== 1 ||
    !isNodeOfType(invocation.arguments[0], "Identifier") ||
    context.scopes.symbolFor(invocation.arguments[0])?.bindingIdentifier !== iteration.id
  ) {
    return false;
  }
  const registration = findEnclosingFunction(usage.node);
  const helper = context.scopes.symbolFor(invocation.callee);
  const pushRead = push.callee.object;
  const result = context.scopes.symbolFor(pushRead);
  const initial = result ? getDirectConstInitializer(result) : null;
  const replayRead = getNativeListenerDisposerReplayRead(returned.argument, context);
  if (
    !isNodeOfType(registration, "ArrowFunctionExpression") ||
    !isNodeOfType(registration.params[0], "Identifier") ||
    !helper ||
    getDirectConstInitializer(helper) !== registration ||
    helper.declarationNode.parent?.parent !== callback.body ||
    helper.references.length !== 1 ||
    helper.references[0].identifier !== invocation.callee ||
    !hasCompleteSymbolReferences(helper, context.scopes.rootScope.node, context.scopes) ||
    !result ||
    !replayRead ||
    context.scopes.symbolFor(replayRead) !== result ||
    result.declarationNode.parent?.parent !== callback.body ||
    !isNodeOfType(initial, "ArrayExpression") ||
    initial.elements.length !== 0 ||
    result.references.length !== 2 ||
    !result.references.some(({ identifier }) => identifier === pushRead) ||
    !result.references.some(({ identifier }) => identifier === replayRead) ||
    !hasCompleteSymbolReferences(result, context.scopes.rootScope.node, context.scopes) ||
    !getPrivateArrayOfEventNames(loop.right, callback.body, context)
  ) {
    return false;
  }

  return (
    callback.body.body.slice(0, -2).every(
      (setup) =>
        isNodeOfType(setup, "VariableDeclaration") &&
        setup.kind === "const" &&
        setup.declarations.every(({ id, init }) => {
          if (!isNodeOfType(id, "Identifier") || !init) return false;
          const value = stripParenExpression(init);
          return (
            isNodeOfType(value, "Literal") ||
            isNodeOfType(value, "ArrowFunctionExpression") ||
            (isNodeOfType(value, "ArrayExpression") &&
              value.elements.every((element) => isNodeOfType(element, "Literal")))
          );
        }),
    ) &&
    hasMatchingNativeListenerDisposer(registration, usage, context, {
      effectCallback: callback,
      eventParameter: registration.params[0],
    }) &&
    hasStockReactStateProvider(context)
  );
};

const hasClosedLocalWatchCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  usage.kind === "subscribe" &&
  usage.resourceName === "watch" &&
  resolveClosedLocalWatchMethod(callback, usage.node, context) !== null;

const hasReturnedClassListenerCleanup = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "watch" ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    !isNodeOfType(usage.node, "CallExpression") ||
    usage.node.optional ||
    usage.node.arguments.length !== 0
  )
    return false;
  const call = usage.node;
  const member = stripParenExpression(call.callee);
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.computed ||
    member.optional ||
    !isNodeOfType(member.property, "Identifier")
  )
    return false;

  const effect = findTransparentExpressionRoot(callback).parent;
  if (
    !isNodeOfType(effect, "CallExpression") ||
    effect.optional ||
    !effect.arguments[0] ||
    stripParenExpression(effect.arguments[0]) !== callback ||
    !isNodeOfType(effect.callee, "Identifier")
  )
    return false;
  const effectBinding = context.scopes.symbolFor(effect.callee);
  if (!effectBinding) return false;
  const effectImport = getImportDeclarationForSymbol(effectBinding);
  const effectSpecifier = effectBinding.declarationNode;
  if (
    effectImport?.source.value !== "react" ||
    effectImport.importKind === "type" ||
    !isNodeOfType(effectSpecifier, "ImportSpecifier") ||
    effectSpecifier.importKind === "type" ||
    !CLEANUP_EFFECT_HOOK_NAMES.has(getImportedName(effectSpecifier) ?? "")
  )
    return false;

  const receiver = stripParenExpression(member.object);
  const statements = isNodeOfType(callback.body, "BlockStatement") ? callback.body.body : [];
  const returned = statements.at(-1);
  if (
    isNodeOfType(callback.body, "BlockStatement")
      ? !isNodeOfType(returned, "ReturnStatement") ||
        !returned.argument ||
        stripParenExpression(returned.argument) !== call
      : stripParenExpression(callback.body) !== call
  )
    return false;

  const program = context.scopes.rootScope.node;
  const ownerBinding = isNodeOfType(receiver, "Identifier")
    ? context.scopes.symbolFor(receiver)
    : null;
  let construction = receiver;
  if (ownerBinding) {
    const declaration = ownerBinding.declarationNode;
    if (
      statements.length !== 2 ||
      ownerBinding.kind !== "const" ||
      !isNodeOfType(declaration, "VariableDeclarator") ||
      declaration.id !== ownerBinding.bindingIdentifier ||
      declaration.parent !== statements[0] ||
      !isNodeOfType(declaration.parent, "VariableDeclaration") ||
      declaration.parent.declarations.length !== 1 ||
      !declaration.init ||
      !hasCompleteSymbolReferences(ownerBinding, program, context.scopes) ||
      ownerBinding.references.length !== 1 ||
      ownerBinding.references[0].identifier !== receiver ||
      ownerBinding.references[0].flag !== "read"
    )
      return false;
    construction = stripParenExpression(declaration.init);
  } else if (statements.length > 1) {
    return false;
  }
  if (
    !isNodeOfType(construction, "NewExpression") ||
    construction.arguments.length !== 0 ||
    !isNodeOfType(construction.callee, "Identifier")
  )
    return false;
  const classBinding = context.scopes.symbolFor(construction.callee);
  const owner = classBinding?.declarationNode;
  if (
    !classBinding ||
    classBinding.kind !== "class" ||
    !isNodeOfType(owner, "ClassDeclaration") ||
    owner.declare ||
    owner.superClass ||
    owner.decorators?.length ||
    (!isNodeOfType(owner.parent, "Program") && !isNodeOfType(owner.parent, "BlockStatement")) ||
    owner.body.body.length !== 1 ||
    !hasCompleteSymbolReferences(classBinding, program, context.scopes) ||
    classBinding.references.length !== 1 ||
    classBinding.references[0].identifier !== construction.callee ||
    classBinding.references[0].flag !== "read"
  )
    return false;
  const [method] = owner.body.body;
  if (
    !isNodeOfType(method, "MethodDefinition") ||
    method.kind !== "method" ||
    method.computed ||
    method.static ||
    method.decorators?.length ||
    !isNodeOfType(method.key, "Identifier") ||
    method.key.name !== member.property.name
  )
    return false;
  return (
    hasReturnedNativeDomListenerCleanup(method.value, context) &&
    !hasConfiguredReactImportOverride(context.filename, "react")
  );
};

const isFiniteTimerNumber = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "Literal") && typeof node.value === "number" && Number.isFinite(node.value);

const isMappedTimerSkip = (statement: EsTreeNode | undefined): boolean =>
  isNodeOfType(statement, "IfStatement") &&
  statement.alternate == null &&
  isNodeOfType(statement.consequent, "ReturnStatement") &&
  statement.consequent.argument == null;

const isMappedTimerValue = (node: EsTreeNode, context: RuleContext): boolean =>
  isNodeOfType(node, "Literal") ||
  (isNodeOfType(node, "Identifier") && context.scopes.symbolFor(node) !== null);

const hasPassiveMappedTimerCallback = (callback: EsTreeNode, context: RuleContext): boolean => {
  if (!isFunctionLike(callback) || callback.async || callback.generator || callback.params.length) {
    return false;
  }
  const isPassiveExpression = (node: EsTreeNode): boolean => {
    const value = stripParenExpression(node);
    if (isMappedTimerValue(value, context)) return true;
    if (
      !isNodeOfType(value, "AssignmentExpression") ||
      value.operator !== "=" ||
      !isNodeOfType(value.left, "Identifier") ||
      !isMappedTimerValue(stripParenExpression(value.right), context)
    ) {
      return false;
    }
    const target = context.scopes.symbolFor(value.left);
    return target?.kind === "let" || target?.kind === "var";
  };
  const body = callback.body;
  if (!isNodeOfType(body, "BlockStatement")) return isPassiveExpression(body);
  return body.body.every((statement) => {
    if (isNodeOfType(statement, "ExpressionStatement"))
      return isPassiveExpression(statement.expression);
    return (
      isNodeOfType(statement, "ReturnStatement") &&
      (statement.argument == null || isPassiveExpression(statement.argument))
    );
  });
};

const returnsEveryMappedTimeoutHandle = (
  mapper: EsTreeNode,
  scheduled: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(mapper) || mapper.async || mapper.generator || mapper.params.length !== 1)
    return false;
  const [delay] = mapper.params;
  if (!isNodeOfType(delay, "Identifier")) return false;
  const delaySymbol = context.scopes.symbolFor(delay);
  if (
    !delaySymbol ||
    !hasCompleteSymbolReferences(delaySymbol, context.scopes.rootScope.node, context.scopes)
  )
    return false;

  let returned: EsTreeNode | null | undefined = mapper.body;
  if (isNodeOfType(mapper.body, "BlockStatement")) {
    const body = mapper.body.body;
    const returnStatement = body.at(-1);
    if (body.length > 2 || !isNodeOfType(returnStatement, "ReturnStatement")) return false;
    if (body.length === 2) {
      const [skip] = body;
      if (
        !isNodeOfType(skip, "IfStatement") ||
        !isMappedTimerSkip(skip) ||
        !isNodeOfType(skip.test, "BinaryExpression") ||
        (skip.test.operator !== "===" && skip.test.operator !== "!==") ||
        !isNodeOfType(skip.test.left, "Identifier") ||
        context.scopes.symbolFor(skip.test.left) !== delaySymbol ||
        !isFiniteTimerNumber(skip.test.right)
      ) {
        return false;
      }
    }
    returned = returnStatement.argument;
  }
  if (
    !returned ||
    stripParenExpression(returned) !== scheduled ||
    !isExactGlobalTimerCall(scheduled, "setTimeout", context)
  ) {
    return false;
  }
  const [callback, wait, ...extra] = scheduled.arguments;
  return (
    !extra.length &&
    Boolean(
      callback &&
      isAstNode(callback) &&
      (isNodeOfType(callback, "ArrowFunctionExpression") ||
        isNodeOfType(callback, "FunctionExpression")) &&
      hasPassiveMappedTimerCallback(callback, context) &&
      (isFiniteTimerNumber(wait) ||
        (isNodeOfType(wait, "Identifier") && context.scopes.symbolFor(wait) === delaySymbol)),
    )
  );
};

const getSingleMappedTimerExpression = (body: EsTreeNode): EsTreeNode | null => {
  if (!isNodeOfType(body, "BlockStatement")) return stripParenExpression(body);
  const [statement] = body.body;
  return body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
};

const readExactMappedTimeoutClear = (
  cleanup: EsTreeNode,
  handles: SymbolDescriptor,
  context: RuleContext,
) => {
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator || cleanup.params.length)
    return null;
  const traversal = getSingleMappedTimerExpression(cleanup.body);
  if (!isNodeOfType(traversal, "CallExpression") || traversal.optional) return null;
  const access = traversal.callee;
  const [visit, ...extra] = traversal.arguments;
  if (
    extra.length ||
    !isNodeOfType(access, "MemberExpression") ||
    access.computed ||
    access.optional ||
    !isNodeOfType(access.property, "Identifier") ||
    access.property.name !== "forEach" ||
    !isNodeOfType(access.object, "Identifier") ||
    handles.references.length !== 1 ||
    handles.references[0].identifier !== access.object ||
    !isNodeOfType(visit, "ArrowFunctionExpression") ||
    visit.async ||
    visit.params.length !== 1
  ) {
    return null;
  }
  const [handle] = visit.params;
  if (!isNodeOfType(handle, "Identifier")) return null;
  const handleSymbol = context.scopes.symbolFor(handle);
  if (!handleSymbol) return null;
  let release = getSingleMappedTimerExpression(visit.body);
  if (isNodeOfType(release, "LogicalExpression")) {
    if (
      release.operator !== "&&" ||
      !isNodeOfType(release.left, "Identifier") ||
      context.scopes.symbolFor(release.left) !== handleSymbol
    )
      return null;
    release = stripParenExpression(release.right);
  }
  if (!release || !isExactGlobalTimerCall(release, "clearTimeout", context)) return null;
  const [argument, ...otherArguments] = release.arguments;
  return !otherArguments.length &&
    isNodeOfType(argument, "Identifier") &&
    context.scopes.symbolFor(argument) === handleSymbol
    ? release
    : null;
};

const hasClosedMappedTimerProviders = (
  effect: EsTreeNode,
  timer: EsTreeNodeOfType<"CallExpression">,
  clear: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const call = effect.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.arguments[0] !== effect ||
    !isDirectNamedReactApiCall(call, "useEffect", context.scopes) ||
    !context.filename ||
    !isAbsolute(context.filename)
  ) {
    return false;
  }
  if (!hasClosedReactValueImports(context.scopes)) return false;
  let closed = true;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (!closed || isKeyedDraftTypeReference(node)) return false;
    if (
      isNodeOfType(node, "ThisExpression") ||
      isNodeOfType(node, "TSDeclareFunction") ||
      ((isNodeOfType(node, "VariableDeclaration") ||
        isNodeOfType(node, "ClassDeclaration") ||
        isNodeOfType(node, "TSEnumDeclaration") ||
        isNodeOfType(node, "TSModuleDeclaration")) &&
        node.declare) ||
      (isNodeOfType(node, "Identifier") &&
        context.scopes.isGlobalReference(node) &&
        node !== timer.callee &&
        node !== clear.callee)
    ) {
      closed = false;
      return false;
    }
    if (isNodeOfType(node, "MemberExpression") || isNodeOfType(node, "Property")) {
      const key = getStaticPropertyKeyName(node, {
        allowComputedString: true,
        stringifyNonStringLiterals: true,
      });
      closed =
        (!node.computed || key !== null) &&
        key !== "constructor" &&
        key !== "prototype" &&
        key !== "__proto__" &&
        key !== "__lookupGetter__" &&
        key !== "__lookupSetter__";
    }
  });
  return closed && !hasConfiguredReactHookOverride(context.filename);
};

const hasClosedMappedNativeTimeoutCleanup = (
  effect: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "timer" ||
    usage.registrationVerbName !== "setTimeout" ||
    !isNodeOfType(usage.node, "CallExpression") ||
    !isFunctionLike(effect) ||
    effect.async ||
    effect.generator ||
    effect.params.length ||
    !isNodeOfType(effect.body, "BlockStatement")
  ) {
    return false;
  }
  const mapper = findEnclosingFunction(usage.node);
  const mapping = mapper ? findCollectionMappingCall(mapper) : null;
  if (
    !mapper ||
    !isNodeOfType(mapping, "CallExpression") ||
    mapping.optional ||
    mapping.arguments.length !== 1
  )
    return false;
  const access = mapping.callee;
  if (
    !isNodeOfType(access, "MemberExpression") ||
    access.computed ||
    access.optional ||
    !isNodeOfType(access.property, "Identifier") ||
    access.property.name !== "map" ||
    !isNodeOfType(access.object, "ArrayExpression") ||
    !access.object.elements.length ||
    !access.object.elements.every(isFiniteTimerNumber) ||
    !returnsEveryMappedTimeoutHandle(mapper, usage.node, context)
  ) {
    return false;
  }
  const statements = effect.body.body;
  const [declaration, returned] = statements.slice(-2);
  if (
    !statements
      .slice(0, -2)
      .every(
        (statement) =>
          isNodeOfType(statement, "IfStatement") &&
          isMappedTimerSkip(statement) &&
          (isNodeOfType(statement.test, "Identifier") || isNodeOfType(statement.test, "Literal")),
      ) ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  ) {
    return false;
  }
  const [binding] = declaration.declarations;
  if (
    binding.init !== mapping ||
    !isNodeOfType(binding.id, "Identifier") ||
    !isPrivatePlainConstIdentifier(binding.id, context)
  ) {
    return false;
  }
  const handles = context.scopes.symbolFor(binding.id);
  if (
    !handles ||
    !hasCompleteSymbolReferences(handles, context.scopes.rootScope.node, context.scopes)
  ) {
    return false;
  }
  const clear = readExactMappedTimeoutClear(
    stripParenExpression(returned.argument),
    handles,
    context,
  );
  return clear !== null && hasClosedMappedTimerProviders(effect, usage.node, clear, context);
};

const findFirstUsageWithoutCleanup = (
  callback: EsTreeNode,
  usages: ReadonlyArray<SubscribeLikeUsage>,
  context: RuleContext,
): SubscribeLikeUsage | null => {
  for (const usage of usages) {
    if (
      !effectHasCleanupForUsage(callback, usage, context, usages) &&
      !hasClosedMappedNativeTimeoutCleanup(callback, usage, context) &&
      !hasSplitLifecycleCleanup(callback, usage, context) &&
      !hasReturnedMotionScrollDisposer(callback, usage.node, context) &&
      !hasReturnedLocalListenerCleanup(callback, usage, context) &&
      !hasMappedNativeListenerCleanup(callback, usage, context) &&
      !hasPushedNativeListenerCleanup(callback, usage, context) &&
      !hasClosedLocalWatchCleanup(callback, usage, context) &&
      !hasReturnedClassListenerCleanup(callback, usage, context)
    ) {
      return usage;
    }
  }
  return null;
};

// ---- Retained-function analysis (useCallback / component-scope handlers) ----
//
// A resource created inside a function that survives past the current
// call — a `useCallback` callback or a handler declared in component
// scope — leaks exactly like one created in an effect, but no effect
// cleanup return can ever release it. The firing policy here is much
// stricter than the effect policy to stay precise:
//   - `setInterval`, sockets, subscriptions, and observers need a release
//     that targets the same retained handle or registration identity.
//   - a resource returned directly escapes to the caller and is not owned
//     by the retained handler.
// Nested functions are separate scopes: a leak inside an inner callback
// or a nested `useEffect` belongs to that function's own analysis, not
// to the retained handler that happens to enclose it.
// `setTimeout` is deliberately exempt on this path: a one-shot timer
// in a handler (debounce, toast dismiss) is idiomatic, self-clearing
// fire-and-forget.

// `addEventListener(name, handler, { once: true })` self-releases.
// An externally owned `{ signal }` delegates release to its owner, while a
// locally constructed AbortController still needs a reachable abort call.
// `once` must be literally `true`: `{ once: false }` — or a value that
// may be false — keeps the listener registered. The key may be spelled
// as an identifier or a string literal (`{ "once": true }`).
const isLocalAbortControllerExpression = (
  expression: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds: Set<number> = new Set(),
): boolean => {
  const unwrappedExpression = stripParenExpression(expression);
  if (
    isNodeOfType(unwrappedExpression, "NewExpression") &&
    isNodeOfType(unwrappedExpression.callee, "Identifier") &&
    unwrappedExpression.callee.name === "AbortController"
  ) {
    return true;
  }
  if (isNodeOfType(unwrappedExpression, "MemberExpression")) {
    return isLocalAbortControllerExpression(unwrappedExpression.object, context, visitedSymbolIds);
  }
  if (!isNodeOfType(unwrappedExpression, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(unwrappedExpression);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return false;
  visitedSymbolIds.add(symbol.id);
  if (symbol.initializer) {
    return isLocalAbortControllerExpression(symbol.initializer, context, visitedSymbolIds);
  }
  const bindingProperty = symbol.bindingIdentifier.parent;
  const bindingPattern = bindingProperty?.parent;
  const variableDeclarator = bindingPattern?.parent;
  return Boolean(
    isNodeOfType(bindingProperty, "Property") &&
    isNodeOfType(bindingPattern, "ObjectPattern") &&
    isNodeOfType(variableDeclarator, "VariableDeclarator") &&
    variableDeclarator.init &&
    isLocalAbortControllerExpression(variableDeclarator.init, context, visitedSymbolIds),
  );
};

const isSelfReleasingListenerOptionProperty = (
  property: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(property, "Property")) return false;
  const keyName = isNodeOfType(property.key, "Identifier")
    ? property.key.name
    : isNodeOfType(property.key, "Literal")
      ? property.key.value
      : null;
  if (keyName === "signal") {
    return !isLocalAbortControllerExpression(property.value, context);
  }
  if (keyName !== "once") return false;
  return isNodeOfType(property.value, "Literal") && property.value.value === true;
};

const hasSelfReleasingListenerOptions = (node: EsTreeNode, context: RuleContext): boolean =>
  isNodeOfType(node, "CallExpression") &&
  (node.arguments ?? []).some(
    (argument) =>
      isNodeOfType(argument, "ObjectExpression") &&
      (argument.properties ?? []).some((property) =>
        isSelfReleasingListenerOptionProperty(property, context),
      ),
  );

// A release call only counts against a leak when its verb can plausibly
// release that resource. `on` pairs with `.on(name, null)` (d3-style
// removal), which `isReleaseLikeCall` already recognizes.
const PAIRED_RELEASE_VERB_NAMES_BY_REGISTRATION_VERB: ReadonlyMap<
  string,
  ReadonlySet<string>
> = new Map([
  ["addEventListener", new Set(["removeEventListener", "abort"])],
  ["addListener", new Set(["removeListener", "off", "abort"])],
  ["on", new Set(["off", "removeListener", "on"])],
  ["subscribe", new Set(["unsubscribe", "unsub"])],
  ["sub", new Set(["unsub", "unsubscribe"])],
  ["watch", new Set(["unwatch", "close"])],
  ["listen", new Set(["unlisten", "close"])],
  [OBSERVER_REGISTRATION_METHOD_NAME, new Set(["disconnect", "unobserve"])],
]);

// Whole-lifecycle verbs that release any resource kind.
const UNIVERSAL_RELEASE_VERB_NAMES: ReadonlySet<string> = new Set([
  "cleanup",
  "dispose",
  "destroy",
  "teardown",
]);

const SOCKET_RELEASE_VERB_NAMES: ReadonlySet<string> = new Set(["close"]);
const SUPABASE_CHANNEL_RELEASE_VERB_NAMES: ReadonlySet<string> = new Set([
  "removeChannel",
  "removeAllChannels",
]);

const getReleaseVerbName = (node: EsTreeNode): string | null => {
  const callNode = isNodeOfType(node, "ChainExpression") ? node.expression : node;
  if (!isNodeOfType(callNode, "CallExpression")) return null;
  const callee = stripParenExpression(callNode.callee);
  if (isNodeOfType(callee, "Identifier")) {
    return TIMER_CLEANUP_CALLEE_NAMES.has(callee.name) ||
      GLOBAL_RELEASE_METHOD_NAMES.has(callee.name) ||
      UNIVERSAL_RELEASE_VERB_NAMES.has(callee.name)
      ? callee.name
      : null;
  }
  if (isNodeOfType(callee, "MemberExpression") && isNodeOfType(callee.property, "Identifier")) {
    const methodName = callee.property.name;
    return GLOBAL_RELEASE_METHOD_NAMES.has(methodName) ||
      BOUND_RESOURCE_RELEASE_METHOD_NAMES.has(methodName) ||
      SUPABASE_CHANNEL_RELEASE_VERB_NAMES.has(methodName) ||
      methodName === "on"
      ? methodName
      : null;
  }
  return null;
};

const isRetainedAbortControllerRefRelease = (
  releaseReceiver: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const releaseFunction = findEnclosingFunction(releaseReceiver);
  const usageFunction = findEnclosingFunction(usage.node);
  if (
    !releaseFunction ||
    !usageFunction ||
    !isFunctionLike(usageFunction) ||
    !isReturnedEffectCleanupFunction(releaseFunction, context) ||
    !resolveReactRefCurrentOriginSymbol(releaseReceiver, context.scopes)
  ) {
    return false;
  }
  const controllerKey = getListenerAbortControllerKey(usage, context);
  const refCurrentKey = resolveExpressionKey(releaseReceiver, context);
  if (controllerKey === null || refCurrentKey === null) return false;

  const usageFunctionBody = usageFunction.body;
  const previousAbortCalls: EsTreeNode[] = [];
  const ownershipAssignments: EsTreeNode[] = [];
  walkAst(usageFunctionBody, (child: EsTreeNode) => {
    if (child !== usageFunctionBody && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      resolveExpressionKey(child.left, context) === refCurrentKey &&
      resolveExpressionKey(child.right, context) === controllerKey
    ) {
      ownershipAssignments.push(child);
      return;
    }
    if (!isNodeOfType(child, "CallExpression")) return;
    const childCallee = isNodeOfType(child.callee, "ChainExpression")
      ? child.callee.expression
      : stripParenExpression(child.callee);
    if (
      isNodeOfType(childCallee, "MemberExpression") &&
      !childCallee.computed &&
      isNodeOfType(childCallee.property, "Identifier") &&
      childCallee.property.name === "abort" &&
      resolveExpressionKey(childCallee.object, context) === refCurrentKey
    ) {
      previousAbortCalls.push(child);
    }
  });
  const safeOwnershipAssignments = ownershipAssignments.filter((assignment) =>
    doMatchingNodesCoverEveryPathBeforeUsage(
      assignment,
      previousAbortCalls,
      usageFunction,
      context,
    ),
  );
  return doMatchingNodesCoverEveryPathBeforeUsage(
    usage.node,
    safeOwnershipAssignments,
    usageFunction,
    context,
  );
};

const isJsxRefAttribute = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "JSXAttribute") &&
  isNodeOfType(node.name, "JSXIdentifier") &&
  (node.name.name === "ref" || node.name.name.endsWith("Ref"));

const isFunctionForwardedToReactRef = (functionNode: EsTreeNode, context: RuleContext): boolean => {
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  if (!bindingIdentifier) return false;
  const symbol = context.scopes.symbolFor(bindingIdentifier);
  if (!symbol) return false;
  return symbol.references.some((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const expressionContainer = referenceRoot.parent;
    return Boolean(
      isNodeOfType(expressionContainer, "JSXExpressionContainer") &&
      expressionContainer.expression === referenceRoot &&
      isJsxRefAttribute(expressionContainer.parent),
    );
  });
};

const isFunctionReturnedFromReactHook = (
  functionNode: EsTreeNode,
  context: RuleContext,
  requireRefPropertyName: boolean,
): boolean => {
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  if (!bindingIdentifier) return false;
  const symbol = context.scopes.symbolFor(bindingIdentifier);
  if (!symbol) return false;
  const isReturnedProperty = (property: EsTreeNode): boolean => {
    const propertyName = isNodeOfType(property, "Property")
      ? getStaticPropertyKeyName(property)
      : null;
    if (
      !isNodeOfType(property, "Property") ||
      !isNodeOfType(property.parent, "ObjectExpression") ||
      (requireRefPropertyName && propertyName !== "ref" && !propertyName?.endsWith("Ref"))
    ) {
      return false;
    }
    const returnedObject = findTransparentExpressionRoot(property.parent);
    const returnStatement = returnedObject.parent;
    if (
      !isNodeOfType(returnStatement, "ReturnStatement") ||
      returnStatement.argument !== returnedObject
    ) {
      return false;
    }
    const ownerFunction = findEnclosingFunction(returnStatement);
    return Boolean(
      ownerFunction && isReactHookName(getFunctionBindingIdentifier(ownerFunction)?.name ?? ""),
    );
  };
  if (
    symbol.references.some((reference) => {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const parent = referenceRoot.parent;
      if (
        !requireRefPropertyName &&
        isNodeOfType(parent, "ReturnStatement") &&
        parent.argument === referenceRoot
      ) {
        const ownerFunction = findEnclosingFunction(parent);
        return Boolean(
          ownerFunction && isReactHookName(getFunctionBindingIdentifier(ownerFunction)?.name ?? ""),
        );
      }
      return isNodeOfType(parent, "Property") && parent.value === referenceRoot
        ? isReturnedProperty(parent)
        : false;
    })
  ) {
    return true;
  }
  const ownerFunction = findEnclosingFunction(functionNode);
  if (
    !ownerFunction ||
    !isFunctionLike(ownerFunction) ||
    !isReactHookName(getFunctionBindingIdentifier(ownerFunction)?.name ?? "")
  ) {
    return false;
  }
  let isReturned = false;
  walkAst(ownerFunction.body, (child) => {
    if (isReturned) return false;
    if (
      isNodeOfType(child, "Property") &&
      isNodeOfType(child.value, "Identifier") &&
      child.value.name === bindingIdentifier.name &&
      isReturnedProperty(child)
    ) {
      isReturned = true;
      return false;
    }
  });
  return isReturned;
};

const hasNullableFirstParameter = (functionNode: EsTreeNode): boolean => {
  if (!isFunctionLike(functionNode)) return false;
  const firstParameter = functionNode.params[0];
  if (!firstParameter) return false;
  const parameterIdentifier = isNodeOfType(firstParameter, "Identifier")
    ? firstParameter
    : isNodeOfType(firstParameter, "AssignmentPattern") &&
        isNodeOfType(firstParameter.left, "Identifier")
      ? firstParameter.left
      : null;
  const typeAnnotation = parameterIdentifier?.typeAnnotation;
  const parameterType = isNodeOfType(typeAnnotation, "TSTypeAnnotation")
    ? typeAnnotation.typeAnnotation
    : null;
  return Boolean(
    isNodeOfType(parameterType, "TSNullKeyword") ||
    (isNodeOfType(parameterType, "TSUnionType") &&
      parameterType.types.some((typeNode) => isNodeOfType(typeNode, "TSNullKeyword"))),
  );
};

const isReturnedHookPropertyExclusivelyForwardedToReactRef = (
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(functionNode)) return false;
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  const ownerFunction = findEnclosingFunction(functionNode);
  const ownerBindingIdentifier = ownerFunction ? getFunctionBindingIdentifier(ownerFunction) : null;
  if (
    !bindingIdentifier ||
    !ownerFunction ||
    !isFunctionLike(ownerFunction) ||
    !ownerBindingIdentifier ||
    !isReactHookName(ownerBindingIdentifier.name)
  ) {
    return false;
  }
  const returnedPropertyNames = new Set<string>();
  walkAst(ownerFunction.body, (child) => {
    if (
      !isNodeOfType(child, "Property") ||
      !isNodeOfType(child.value, "Identifier") ||
      child.value.name !== bindingIdentifier.name ||
      !isNodeOfType(child.parent, "ObjectExpression")
    ) {
      return;
    }
    const returnedObject = findTransparentExpressionRoot(child.parent);
    if (
      isNodeOfType(returnedObject.parent, "ReturnStatement") &&
      returnedObject.parent.argument === returnedObject
    ) {
      const propertyName = getStaticPropertyKeyName(child);
      if (propertyName) returnedPropertyNames.add(propertyName);
    }
  });
  if (returnedPropertyNames.size === 0) return false;
  const ownerSymbol = context.scopes.symbolFor(ownerBindingIdentifier);
  if (!ownerSymbol || ownerSymbol.references.length === 0) return false;
  let didFindForwardedProperty = false;
  for (const reference of ownerSymbol.references) {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const hookCall = referenceRoot.parent;
    const declarator = hookCall?.parent;
    if (
      !isNodeOfType(hookCall, "CallExpression") ||
      hookCall.callee !== referenceRoot ||
      !isNodeOfType(declarator, "VariableDeclarator") ||
      declarator.init !== hookCall ||
      !isNodeOfType(declarator.id, "Identifier")
    ) {
      return false;
    }
    const resultSymbol = context.scopes.symbolFor(declarator.id);
    if (!resultSymbol) return false;
    for (const resultReference of resultSymbol.references) {
      const resultRoot = findTransparentExpressionRoot(resultReference.identifier);
      const propertyMember = resultRoot.parent;
      if (
        !isNodeOfType(propertyMember, "MemberExpression") ||
        propertyMember.object !== resultRoot ||
        !returnedPropertyNames.has(getStaticPropertyKeyName(propertyMember) ?? "")
      ) {
        continue;
      }
      const memberRoot = findTransparentExpressionRoot(propertyMember);
      const expressionContainer = memberRoot.parent;
      if (
        !isNodeOfType(expressionContainer, "JSXExpressionContainer") ||
        expressionContainer.expression !== memberRoot ||
        !isJsxRefAttribute(expressionContainer.parent)
      ) {
        return false;
      }
      didFindForwardedProperty = true;
    }
  }
  return didFindForwardedProperty;
};

const isFunctionUsedAsReactRef = (functionNode: EsTreeNode, context: RuleContext): boolean =>
  isFunctionForwardedToReactRef(functionNode, context) ||
  isFunctionReturnedFromReactHook(functionNode, context, true) ||
  isReturnedHookPropertyExclusivelyForwardedToReactRef(functionNode, context) ||
  (hasNullableFirstParameter(functionNode) &&
    isFunctionReturnedFromReactHook(functionNode, context, false));

const isExplicitCleanupReturningJsxProp = (
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(functionNode) || !functionNode.returnType) return false;
  let hasFunctionReturnType = false;
  walkAst(functionNode.returnType, (child) => {
    if (!isNodeOfType(child, "TSFunctionType")) return;
    hasFunctionReturnType = true;
    return false;
  });
  if (!hasFunctionReturnType) return false;
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  const symbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  if (!symbol) return false;
  return symbol.references.some((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const expressionContainer = referenceRoot.parent;
    return Boolean(
      isNodeOfType(expressionContainer, "JSXExpressionContainer") &&
      expressionContainer.expression === referenceRoot &&
      isNodeOfType(expressionContainer.parent, "JSXAttribute"),
    );
  });
};

const findCallbackRefReplacementReleaseGuard = (
  releaseCall: EsTreeNode,
  ownerFunction: EsTreeNode,
  releaseReceiverKey: string,
  registrationReceiverKey: string,
  context: RuleContext,
): EsTreeNodeOfType<"IfStatement"> | null => {
  let descendant = releaseCall;
  let ancestor = descendant.parent;
  while (ancestor && ancestor !== ownerFunction) {
    if (
      isNodeOfType(ancestor, "IfStatement") &&
      ancestor.consequent === descendant &&
      ancestor.alternate === null
    ) {
      const test = stripParenExpression(ancestor.test);
      if (!isNodeOfType(test, "LogicalExpression") || test.operator !== "&&") return null;
      const operands = [stripParenExpression(test.left), stripParenExpression(test.right)];
      const hasLiveReceiverTest = operands.some((operand) =>
        doesTestRequireLiveExpressionKey(operand, releaseReceiverKey, context),
      );
      const hasDifferentReceiverTest = operands.some((operand) => {
        if (
          !isNodeOfType(operand, "BinaryExpression") ||
          (operand.operator !== "!==" && operand.operator !== "!=")
        ) {
          return false;
        }
        const leftKey = resolveExpressionKey(operand.left, context);
        const rightKey = resolveExpressionKey(operand.right, context);
        return (
          (leftKey === releaseReceiverKey && rightKey === registrationReceiverKey) ||
          (rightKey === releaseReceiverKey && leftKey === registrationReceiverKey)
        );
      });
      return hasLiveReceiverTest && hasDifferentReceiverTest ? ancestor : null;
    }
    descendant = ancestor;
    ancestor = descendant.parent;
  }
  return null;
};

const findCallbackRefSameReceiverEarlyExits = (
  ownerFunction: EsTreeNode,
  releaseReceiverKey: string,
  registrationReceiverKey: string,
  context: RuleContext,
): ReadonlyArray<EsTreeNodeOfType<"IfStatement">> => {
  if (!isFunctionLike(ownerFunction)) return [];
  const earlyExits: EsTreeNodeOfType<"IfStatement">[] = [];
  walkAst(ownerFunction.body, (child) => {
    if (child !== ownerFunction.body && isFunctionLike(child)) return false;
    if (
      !isNodeOfType(child, "IfStatement") ||
      child.alternate !== null ||
      !isEarlyExitStatement(child.consequent)
    ) {
      return;
    }
    const test = stripParenExpression(child.test);
    if (
      !isNodeOfType(test, "BinaryExpression") ||
      (test.operator !== "===" && test.operator !== "==")
    ) {
      return;
    }
    const leftKey = resolveExpressionKey(test.left, context);
    const rightKey = resolveExpressionKey(test.right, context);
    if (
      (leftKey === releaseReceiverKey && rightKey === registrationReceiverKey) ||
      (rightKey === releaseReceiverKey && leftKey === registrationReceiverKey)
    ) {
      earlyExits.push(child);
    }
  });
  return earlyExits;
};

const isSingleIntrinsicRefUse = (
  callback: EsTreeNode,
  refHook: EsTreeNodeOfType<"CallExpression">,
  hasMultipleListenerCalls: boolean,
  context: RuleContext,
): boolean => {
  const callbackRoot = findTransparentExpressionRoot(callback);
  const callbackCall = callbackRoot.parent;
  if (
    !isNodeOfType(callbackCall, "CallExpression") ||
    callbackCall.arguments[0] !== callbackRoot ||
    !isReactApiCall(callbackCall, "useCallback", context.scopes)
  ) {
    return false;
  }
  const binding = getFunctionBindingIdentifier(callback);
  const symbol = binding ? context.scopes.symbolFor(binding) : null;
  const program = findProgramRoot(callback);
  const reference = symbol?.references[0];
  if (
    !symbol ||
    symbol.kind !== "const" ||
    symbol.references.length !== 1 ||
    !reference ||
    reference.flag !== "read" ||
    !program ||
    !hasCompleteSymbolReferences(symbol, program, context.scopes)
  ) {
    return false;
  }
  const referenceRoot = findTransparentExpressionRoot(reference.identifier);
  const container = referenceRoot.parent;
  const attribute = container?.parent;
  const opening = attribute?.parent;
  if (
    !isNodeOfType(container, "JSXExpressionContainer") ||
    container.expression !== referenceRoot ||
    !isNodeOfType(attribute, "JSXAttribute") ||
    !isNodeOfType(attribute.name, "JSXIdentifier") ||
    attribute.name.name !== "ref" ||
    !isNodeOfType(opening, "JSXOpeningElement") ||
    !isNodeOfType(opening.name, "JSXIdentifier") ||
    opening.attributes.some(
      (candidate) =>
        candidate !== attribute &&
        (!isNodeOfType(candidate, "JSXAttribute") ||
          !isNodeOfType(candidate.name, "JSXIdentifier") ||
          candidate.name.name === "ref" ||
          candidate.name.name === "is"),
    ) ||
    !isNodeOfType(opening.parent, "JSXElement")
  ) {
    return false;
  }
  const usesHostAlias = !/^[a-z][a-zA-Z0-9]*$/.test(opening.name.name);
  if (usesHostAlias && !HTML_TAGS.has(resolveJsxElementType(opening, context.scopes))) return false;
  const element = findTransparentExpressionRoot(opening.parent);
  const owner = findEnclosingFunction(callback);
  const ownerBinding = owner ? getDirectFunctionBindingIdentifier(owner) : null;
  const source = context.sourceCode?.getText?.();
  if (
    !owner ||
    (isNodeOfType(owner, "FunctionExpression") && owner.id !== null) ||
    !isNodeOfType(program, "Program") ||
    getFunctionExportNames(program, owner).length > 0 ||
    !source ||
    /@jsx(?:ImportSource)?\s/.test(source) ||
    !ownerBinding ||
    !isReactComponentName(ownerBinding.name) ||
    !isNodeOfType(element.parent, "ReturnStatement") ||
    element.parent.argument !== element ||
    findEnclosingFunction(element) !== owner
  ) {
    return false;
  }
  const symbols = new Set(getFunctionBindingSymbols(owner, context.scopes));
  const bindingSymbol = context.scopes.symbolFor(ownerBinding);
  if (bindingSymbol) symbols.add(bindingSymbol);
  const references = [...symbols].flatMap((symbol) => symbol.references);
  if (
    references.length === 0 ||
    [...symbols].some((symbol) => !hasCompleteSymbolReferences(symbol, program, context.scopes))
  ) {
    return false;
  }
  const hasOnlyReactElementUses = references.every(({ identifier, flag }) => {
    if (flag !== "read") return false;
    const root = findTransparentExpressionRoot(identifier);
    const use = root.parent;
    if (isNodeOfType(use, "JSXOpeningElement") || isNodeOfType(use, "JSXClosingElement")) {
      return use.name === root;
    }
    return (
      isNodeOfType(use, "CallExpression") &&
      use.arguments[0] === root &&
      isReactApiCall(use, "createElement", context.scopes)
    );
  });
  return (
    hasOnlyReactElementUses &&
    ((!hasMultipleListenerCalls && !usesHostAlias) ||
      hasClosedRefListenerRuntime(callback, refHook, context))
  );
};

const isPassiveRefListenerHandler = (
  handler: EsTreeNode | null,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(handler) ||
    handler.async ||
    handler.generator ||
    !handler.params.every((parameter) => isNodeOfType(parameter, "Identifier"))
  ) {
    return false;
  }
  if (isNodeOfType(handler.body, "BlockStatement") && handler.body.body.length === 0) return true;
  const returned = getSingleReturnExpression(handler);
  if (!returned) return false;
  const value = stripParenExpression(returned);
  if (isPrimitiveLiteral(value)) return true;
  if (!isNodeOfType(value, "Identifier") || value.name === "arguments") return false;
  const binding = context.scopes.symbolFor(value);
  return Boolean(binding && findEnclosingFunction(binding.bindingIdentifier) === owner);
};

const getStaticRefListenerReceiver = (
  statement: EsTreeNode,
  method: "addEventListener" | "removeEventListener",
  callback: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const call = stripParenExpression(statement.expression);
  if (!isNodeOfType(call, "CallExpression") || call.optional) return null;
  const callee = stripParenExpression(call.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier") ||
    callee.property.name !== method
  ) {
    return null;
  }
  const [event, handler, rawOptions, ...extraArguments] = call.arguments;
  if (
    extraArguments.length > 0 ||
    !isNodeOfType(event, "Literal") ||
    typeof event.value !== "string" ||
    !isNodeOfType(handler, "Identifier")
  ) {
    return null;
  }
  const listener = context.scopes.symbolFor(handler);
  const owner = findEnclosingFunction(callback);
  if (!listener || !owner || !isSymbolReadOnly(listener)) return null;
  const declaration = listener.declarationNode;
  const initializer = getDirectConstInitializer(listener);
  if (
    !isFunctionLike(owner) ||
    (isNodeOfType(declaration, "FunctionDeclaration")
      ? declaration.parent !== owner.body ||
        !isPassiveRefListenerHandler(declaration, owner, context)
      : declaration.parent?.parent !== owner.body ||
        declaration.range[0] >= callback.range[0] ||
        !isPassiveRefListenerHandler(
          initializer && stripParenExpression(initializer),
          owner,
          context,
        ))
  ) {
    return null;
  }
  if (rawOptions) {
    const options = stripParenExpression(rawOptions);
    if (!(isNodeOfType(options, "Literal") && typeof options.value === "boolean")) {
      if (
        !isNodeOfType(options, "ObjectExpression") ||
        !options.properties.every((property) => {
          if (
            !isNodeOfType(property, "Property") ||
            property.computed ||
            property.kind !== "init"
          ) {
            return false;
          }
          const name = getStaticPropertyKeyName(property);
          const value = stripParenExpression(property.value);
          return (
            (name === "capture" ||
              (method === "addEventListener" && (name === "once" || name === "passive"))) &&
            isNodeOfType(value, "Literal") &&
            typeof value.value === "boolean"
          );
        }) ||
        (method === "removeEventListener" && options.properties.length === 0)
      ) {
        return null;
      }
    }
  }
  return stripParenExpression(callee.object);
};

const hasClosedRefListenerRuntime = (
  callback: EsTreeNode,
  refHook: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const wrapper = findTransparentExpressionRoot(callback).parent;
  const source = context.sourceCode?.getText?.();
  const program = findProgramRoot(callback);
  const binding = getFunctionBindingIdentifier(callback);
  const authorizedRef = binding ? context.scopes.symbolFor(binding) : null;
  if (
    !source ||
    !authorizedRef ||
    /@jsx(?:ImportSource|Runtime|Frag)?\b/i.test(source) ||
    !isNodeOfType(program, "Program") ||
    !isNodeOfType(wrapper, "CallExpression") ||
    !isDirectNamedReactHook(wrapper.callee, "useCallback", context) ||
    !isDirectNamedReactHook(refHook.callee, "useRef", context)
  ) {
    return false;
  }
  const dialect = getStockReactStateJsxDialect(context);
  if (dialect === "unknown") return false;
  const classicReceiver =
    dialect === "classic" ? getClosedClassicReactJsxReceiver(context.scopes) : null;
  if (dialect === "classic" && !classicReceiver) return false;
  if (
    program.body.some(
      (node) =>
        (isNodeOfType(node, "ImportDeclaration") &&
          node.importKind !== "type" &&
          (node.source.value !== "react" ||
            node.specifiers.length === 0 ||
            node.specifiers.some(
              (specifier) =>
                !isNodeOfType(specifier, "ImportSpecifier") && specifier !== classicReceiver,
            ))) ||
        isNodeOfType(node, "TSImportEqualsDeclaration") ||
        (isNodeOfType(node, "ExportAllDeclaration") && node.exportKind !== "type") ||
        (isNodeOfType(node, "ExportNamedDeclaration") && node.source && node.exportKind !== "type"),
    )
  ) {
    return false;
  }
  let hasOpenRuntime = false;
  walkAst(program, (node) => {
    if (hasOpenRuntime) return false;
    if (
      hasOpenJsxRefEventReceiver(node, authorizedRef, context.scopes) ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "Identifier") &&
        ((node.name === "React" && node !== classicReceiver?.local) ||
          ([
            "Element",
            "EventTarget",
            "HTMLElement",
            "Object",
            "Reflect",
            "Function",
            "eval",
            "require",
            "module",
            "global",
            "globalThis",
            "self",
            "window",
            "document",
          ].includes(node.name) &&
            context.scopes.isGlobalReference(node))))
    ) {
      hasOpenRuntime = true;
      return false;
    }
  });
  return !hasOpenRuntime;
};

const isReactRefListenerDetachRelease = (
  registration: EsTreeNodeOfType<"CallExpression">,
  release: EsTreeNodeOfType<"CallExpression">,
  callback: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    callback.params.length !== 1
  )
    return false;
  const callbackBody = callback.body;
  if (!isNodeOfType(callbackBody, "BlockStatement") || callbackBody.body.length !== 1) {
    return false;
  }
  const [attachment] = callbackBody.body;
  if (
    !isNodeOfType(attachment, "IfStatement") ||
    !isNodeOfType(attachment.consequent, "BlockStatement") ||
    !isNodeOfType(attachment.alternate, "IfStatement") ||
    !isNodeOfType(attachment.alternate.consequent, "BlockStatement") ||
    attachment.alternate.alternate
  ) {
    return false;
  }
  const attachmentParameterKey = resolveExpressionKey(callback.params[0], context);
  const releaseCallee = stripParenExpression(release.callee);
  if (
    !attachmentParameterKey ||
    resolveExpressionKey(attachment.test, context) !== attachmentParameterKey ||
    !isNodeOfType(releaseCallee, "MemberExpression") ||
    releaseCallee.optional ||
    registration.optional ||
    release.optional
  ) {
    return false;
  }
  const storageKey = resolveExpressionKey(releaseCallee.object, context);
  const detachTest = attachment.alternate.test;
  const detachBody = attachment.alternate.consequent.body;
  const registrationStatement = findTransparentExpressionRoot(registration).parent;
  const releaseStatement = findTransparentExpressionRoot(release).parent;
  const [storeStatement, ...addStatements] = attachment.consequent.body;
  const lastDetachStatement = detachBody.at(-1);
  const reset = isNodeOfType(lastDetachStatement, "ExpressionStatement")
    ? stripParenExpression(lastDetachStatement.expression)
    : null;
  const resetTarget =
    isNodeOfType(reset, "AssignmentExpression") &&
    reset.operator === "=" &&
    isNodeOfType(reset.right, "Literal") &&
    reset.right.value === null &&
    resolveExpressionKey(reset.left, context) === storageKey
      ? reset.left
      : null;
  const removeStatements = resetTarget ? detachBody.slice(0, -1) : detachBody;
  if (
    !storageKey ||
    resolveExpressionKey(detachTest, context) !== storageKey ||
    !isNodeOfType(registrationStatement, "ExpressionStatement") ||
    !addStatements.some((statement) => Object.is(statement, registrationStatement)) ||
    !isNodeOfType(releaseStatement, "ExpressionStatement") ||
    !removeStatements.some((statement) => Object.is(statement, releaseStatement)) ||
    !isNodeOfType(storeStatement, "ExpressionStatement")
  ) {
    return false;
  }
  const store = stripParenExpression(storeStatement.expression);
  if (
    !isNodeOfType(store, "AssignmentExpression") ||
    store.operator !== "=" ||
    resolveExpressionKey(store.left, context) !== storageKey ||
    resolveExpressionKey(store.right, context) !== attachmentParameterKey
  ) {
    return false;
  }
  const releaseReceivers: EsTreeNode[] = [releaseCallee.object];
  const hasMultipleListenerCalls = addStatements.length > 1 || removeStatements.length > 1;
  if (hasMultipleListenerCalls) {
    for (const statement of addStatements) {
      const receiver = getStaticRefListenerReceiver(
        statement,
        "addEventListener",
        callback,
        context,
      );
      if (
        !isNodeOfType(receiver, "Identifier") ||
        resolveExpressionKey(receiver, context) !== attachmentParameterKey
      ) {
        return false;
      }
    }
    for (const statement of removeStatements) {
      const receiver = getStaticRefListenerReceiver(
        statement,
        "removeEventListener",
        callback,
        context,
      );
      if (
        !isNodeOfType(receiver, "MemberExpression") ||
        receiver.optional ||
        receiver.computed ||
        resolveExpressionKey(receiver, context) !== storageKey
      ) {
        return false;
      }
      releaseReceivers.push(receiver);
    }
  }
  const [event, handler] = registration.arguments;
  const releaseEvent = release.arguments[0];
  const releaseHandler = release.arguments[1];
  const handlerSymbol = isNodeOfType(handler, "Identifier")
    ? context.scopes.symbolFor(handler)
    : null;
  if (
    !isNodeOfType(event, "Literal") ||
    typeof event.value !== "string" ||
    !isNodeOfType(releaseEvent, "Literal") ||
    releaseEvent.value !== event.value ||
    !isNodeOfType(releaseHandler, "Identifier") ||
    !handlerSymbol ||
    context.scopes.symbolFor(releaseHandler) !== handlerSymbol ||
    handlerSymbol.kind === "import" ||
    findEnclosingFunction(handlerSymbol.declarationNode) === callback ||
    !isSymbolReadOnly(handlerSymbol) ||
    ![registration, release].every(({ arguments: args }) => {
      const [, , rawOptions, ...extraArguments] = args;
      if (extraArguments.length > 0) return false;
      if (!rawOptions) return true;
      const options = stripParenExpression(rawOptions);
      return (
        (isNodeOfType(options, "Literal") && typeof options.value === "boolean") ||
        (isNodeOfType(options, "ObjectExpression") &&
          options.properties.every(
            (property) =>
              isNodeOfType(property, "Property") &&
              !property.computed &&
              property.kind === "init" &&
              isNodeOfType(stripParenExpression(property.value), "Literal"),
          ))
      );
    })
  ) {
    return false;
  }
  const storage = resolveReactRefCurrentOriginSymbol(releaseCallee.object, context.scopes);
  const initializer = storage?.initializer && stripParenExpression(storage.initializer);
  const program = findProgramRoot(callback);
  if (
    !storage ||
    !program ||
    !isSymbolReadOnly(storage) ||
    !hasCompleteSymbolReferences(storage, program, context.scopes) ||
    !isNodeOfType(initializer, "CallExpression") ||
    !isReactApiCall(initializer, "useRef", context.scopes) ||
    findEnclosingFunction(initializer) !== findEnclosingFunction(callback) ||
    !isNodeOfType(initializer.arguments[0], "Literal") ||
    initializer.arguments[0].value !== null ||
    !isSingleIntrinsicRefUse(callback, initializer, hasMultipleListenerCalls, context)
  ) {
    return false;
  }
  const allowedMembers = new Set(
    [store.left, detachTest, ...releaseReceivers, resetTarget]
      .filter((member) => member !== null)
      .map((member) => stripParenExpression(member)),
  );
  return storage.references.every(({ identifier }) => {
    const member = findTransparentExpressionRoot(identifier).parent;
    return Boolean(member && allowedMembers.has(member));
  });
};

const isReactRefListenerRelease = (
  releaseCall: EsTreeNodeOfType<"CallExpression">,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(usage.node, "CallExpression")) return false;
  const usageFunction = findEnclosingFunction(usage.node);
  if (
    !usageFunction ||
    !isFunctionLike(usageFunction) ||
    usageFunction !== findEnclosingFunction(releaseCall) ||
    !isFunctionUsedAsReactRef(usageFunction, context)
  ) {
    return false;
  }
  const registrationCallee = stripParenExpression(usage.node.callee);
  const releaseCallee = stripParenExpression(releaseCall.callee);
  const releaseRefSymbol = isNodeOfType(releaseCallee, "MemberExpression")
    ? resolveReactRefCurrentReceiverSymbol(releaseCallee.object, context)
    : null;
  if (
    !isNodeOfType(registrationCallee, "MemberExpression") ||
    registrationCallee.computed ||
    !isNodeOfType(registrationCallee.property, "Identifier") ||
    registrationCallee.property.name !== "addEventListener" ||
    !isNodeOfType(releaseCallee, "MemberExpression") ||
    releaseCallee.computed ||
    !isNodeOfType(releaseCallee.property, "Identifier") ||
    releaseCallee.property.name !== "removeEventListener" ||
    !releaseRefSymbol
  ) {
    return false;
  }
  const registrationReceiver = stripParenExpression(registrationCallee.object);
  const registrationReceiverKey = resolveExpressionKey(registrationReceiver, context);
  const nodeParameterKey = resolveExpressionKey(usageFunction.params?.[0], context);
  const releaseReceiverKey = resolveExpressionKey(releaseCallee.object, context);
  const releaseHandlerKey = resolveExpressionKey(releaseCall.arguments?.[1], context);
  if (
    registrationReceiverKey === null ||
    registrationReceiverKey !== nodeParameterKey ||
    releaseReceiverKey === null ||
    usage.eventKey === null ||
    usage.eventKey !== resolveExpressionKey(releaseCall.arguments?.[0], context) ||
    usage.handlerKey === null
  ) {
    return false;
  }
  if (usage.handlerKey !== releaseHandlerKey) {
    if (
      !doEventListenerCapturesMatch(usage.node.arguments?.[2], releaseCall.arguments?.[2], context)
    ) {
      return false;
    }
    const releaseStart = getRangeStart(releaseCall);
    const matchingSessionAssignments: EsTreeNode[] = [];
    walkAst(usageFunction.body, (child) => {
      if (child !== usageFunction.body && isFunctionLike(child)) return false;
      if (
        !isNodeOfType(child, "AssignmentExpression") ||
        child.operator !== "=" ||
        !isNodeOfType(stripParenExpression(child.right), "ObjectExpression") ||
        resolveReactRefSymbol(stripParenExpression(child.left), context.scopes)?.id !==
          releaseRefSymbol.id
      ) {
        return;
      }
      const storageKey = resolveExpressionKey(child.left, context);
      const sessionObject = stripParenExpression(child.right);
      if (
        !storageKey ||
        releaseReceiverKey !== `${storageKey}.element` ||
        releaseHandlerKey !== `${storageKey}.handler` ||
        releaseStart === null ||
        (getRangeStart(child) ?? -1) <= releaseStart ||
        !isNodeOfType(sessionObject, "ObjectExpression")
      ) {
        return;
      }
      const elementProperty = sessionObject.properties.find(
        (property) =>
          isNodeOfType(property, "Property") && getStaticPropertyKeyName(property) === "element",
      );
      const handlerProperty = sessionObject.properties.find(
        (property) =>
          isNodeOfType(property, "Property") && getStaticPropertyKeyName(property) === "handler",
      );
      if (
        isNodeOfType(elementProperty, "Property") &&
        isNodeOfType(handlerProperty, "Property") &&
        resolveExpressionKey(elementProperty.value, context) === registrationReceiverKey &&
        resolveExpressionKey(handlerProperty.value, context) === usage.handlerKey
      ) {
        matchingSessionAssignments.push(child);
      }
    });
    const releaseAnchor =
      findLiveExpressionGuardForRelease(releaseCall, usageFunction, releaseReceiverKey, context) ??
      releaseCall;
    return (
      doNodesCoverEveryPathFromFunctionEntry(usageFunction, [releaseAnchor], context) &&
      doMatchingNodesCoverEveryPathAfterUsage(usage.node, matchingSessionAssignments, context)
    );
  }
  if (
    !doEventListenerCapturesMatch(usage.node.arguments?.[2], releaseCall.arguments?.[2], context)
  ) {
    return false;
  }
  if (isReactRefListenerDetachRelease(usage.node, releaseCall, usageFunction, context)) {
    return true;
  }
  const releaseStart = getRangeStart(releaseCall);
  const matchingOwnershipAssignments: EsTreeNode[] = [];
  const usageFunctionBody = usageFunction.body;
  walkAst(usageFunctionBody, (child: EsTreeNode) => {
    if (child !== usageFunctionBody && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      child.operator === "=" &&
      resolveReactRefSymbol(stripParenExpression(child.left), context.scopes)?.id ===
        releaseRefSymbol.id &&
      resolveExpressionKey(child.right, context) === registrationReceiverKey &&
      releaseStart !== null &&
      (getRangeStart(child) ?? -1) > releaseStart
    ) {
      matchingOwnershipAssignments.push(child);
    }
  });
  const releaseAnchor =
    findLiveExpressionGuardForRelease(releaseCall, usageFunction, releaseReceiverKey, context) ??
    findCallbackRefReplacementReleaseGuard(
      releaseCall,
      usageFunction,
      releaseReceiverKey,
      registrationReceiverKey,
      context,
    ) ??
    releaseCall;
  const safeOwnershipAssignments = matchingOwnershipAssignments.filter((assignment) =>
    doMatchingNodesCoverEveryPathBeforeUsage(assignment, [releaseAnchor], usageFunction, context),
  );
  const sameReceiverEarlyExits = findCallbackRefSameReceiverEarlyExits(
    usageFunction,
    releaseReceiverKey,
    registrationReceiverKey,
    context,
  );
  return (
    doNodesCoverEveryPathFromFunctionEntry(
      usageFunction,
      [releaseAnchor, ...sameReceiverEarlyExits],
      context,
    ) &&
    doMatchingNodesCoverEveryPathBeforeUsage(
      usage.node,
      safeOwnershipAssignments,
      usageFunction,
      context,
    )
  );
};

const isReactRefObserverReplacementRelease = (
  releaseCall: EsTreeNodeOfType<"CallExpression">,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "observe" ||
    usage.receiverKey === null ||
    !isNodeOfType(usage.node, "CallExpression")
  ) {
    return false;
  }
  const ownerFunction = findEnclosingFunction(usage.node);
  const releaseCallee = stripParenExpression(releaseCall.callee);
  if (
    !ownerFunction ||
    !isFunctionLike(ownerFunction) ||
    ownerFunction !== findEnclosingFunction(releaseCall) ||
    !isFunctionUsedAsReactRef(ownerFunction, context) ||
    !isNodeOfType(releaseCallee, "MemberExpression") ||
    releaseCallee.computed ||
    !isNodeOfType(releaseCallee.property, "Identifier") ||
    releaseCallee.property.name !== "disconnect"
  ) {
    return false;
  }
  const nodeParameterKey = resolveExpressionKey(ownerFunction.params[0], context);
  const releaseRefSymbol = resolveReactRefCurrentReceiverSymbol(releaseCallee.object, context);
  if (!nodeParameterKey || usage.eventKey !== nodeParameterKey || !releaseRefSymbol) return false;
  const ownershipAssignments: EsTreeNode[] = [];
  walkAst(ownerFunction.body, (child: EsTreeNode) => {
    if (child !== ownerFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      child.operator === "=" &&
      resolveReactRefSymbol(stripParenExpression(child.left), context.scopes)?.id ===
        releaseRefSymbol.id &&
      resolveExpressionKey(child.right, context) === usage.receiverKey
    ) {
      ownershipAssignments.push(child);
    }
  });
  return (
    doNodesCoverEveryPathFromFunctionEntry(ownerFunction, [releaseCall], context) &&
    doMatchingNodesCoverEveryPathAfterUsage(usage.node, ownershipAssignments, context)
  );
};

const findDirectExhaustiveForEachCleanupFunction = (
  releaseNode: EsTreeNode,
  requiredCollectionKeys: ReadonlySet<string>,
  context: RuleContext,
): EsTreeNode | null => {
  let currentNode = findTransparentExpressionRoot(releaseNode);
  const visitedFunctions = new Set<EsTreeNode>();
  const replayedCollectionKeys = new Set<string>();
  while (true) {
    const ownerFunction = findEnclosingFunction(currentNode);
    if (!ownerFunction || !isFunctionLike(ownerFunction) || visitedFunctions.has(ownerFunction)) {
      return null;
    }
    visitedFunctions.add(ownerFunction);
    const isDirectConciseBody = ownerFunction.body === currentNode;
    const statementNode = currentNode.parent;
    const isDirectBlockStatement =
      isNodeOfType(ownerFunction.body, "BlockStatement") &&
      isNodeOfType(statementNode, "ExpressionStatement") &&
      statementNode.parent === ownerFunction.body;
    if (
      (!isDirectConciseBody && !isDirectBlockStatement) ||
      !doNodesCoverEveryPathFromFunctionEntry(
        ownerFunction,
        [isDirectBlockStatement ? statementNode : currentNode],
        context,
      )
    ) {
      return null;
    }
    const forEachCall = findEnclosingForEachCall(ownerFunction);
    if (!forEachCall) {
      if (
        replayedCollectionKeys.size !== requiredCollectionKeys.size ||
        ownerFunction.async ||
        ownerFunction.generator
      )
        return null;
      if (isReturnedEffectCleanupFunction(ownerFunction, context)) return ownerFunction;
      const bindingIdentifier = getFunctionBindingIdentifier(ownerFunction);
      const symbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
      const reference = symbol?.references[0];
      const caller = reference ? findEnclosingFunction(reference.identifier) : null;
      const invocation = caller ? findSingleDirectInvocation(ownerFunction, caller, context) : null;
      if (!invocation || !caller || !isFunctionLike(caller)) return null;
      if (isNodeOfType(caller.body, "BlockStatement") && caller.body.body.length !== 1) return null;
      currentNode = findTransparentExpressionRoot(invocation);
      continue;
    }
    const forEachCallee = stripParenExpression(forEachCall.callee);
    if (!isNodeOfType(forEachCallee, "MemberExpression")) return null;
    const collectionKey = resolveExpressionKey(forEachCallee.object, context);
    if (!collectionKey || !requiredCollectionKeys.has(collectionKey)) return null;
    replayedCollectionKeys.add(collectionKey);
    currentNode = findTransparentExpressionRoot(forEachCall);
  }
};

const collectEnclosingOwnerFunctions = (usageNode: EsTreeNode): Set<EsTreeNode> => {
  const ownerFunctions = new Set<EsTreeNode>();
  let currentNode = usageNode;
  while (true) {
    const ownerFunction = findEnclosingFunction(currentNode);
    if (!ownerFunction || !isFunctionLike(ownerFunction) || ownerFunctions.has(ownerFunction))
      break;
    ownerFunctions.add(ownerFunction);
    currentNode = ownerFunction;
  }
  return ownerFunctions;
};

const hasCollectionMutationBeforeRelease = (
  usageNode: EsTreeNode,
  releaseNode: EsTreeNode,
  collectionMutationLimits: ReadonlyMap<string, number>,
  context: RuleContext,
): boolean => {
  const usageStart = getRangeStart(usageNode);
  const releaseStart = getRangeStart(releaseNode);
  if (usageStart === null || releaseStart === null) return true;
  const setupOwnerFunctions = collectEnclosingOwnerFunctions(usageNode);
  const cleanupOwnerFunctions = collectEnclosingOwnerFunctions(releaseNode);
  const isCollectionKeyRelevantAt = (collectionKey: string | null, sourceStart: number): boolean =>
    collectionKey !== null &&
    sourceStart <= (collectionMutationLimits.get(collectionKey) ?? Number.NEGATIVE_INFINITY);
  const doesNodeMutateCollection = (
    node: EsTreeNode,
    executionStart: number,
    visitedFunctions: ReadonlySet<EsTreeNode>,
    doesReturnEscape: boolean,
  ): boolean => {
    if (
      doesReturnEscape &&
      isNodeOfType(node, "ReturnStatement") &&
      isCollectionKeyRelevantAt(resolveExpressionKey(node.argument, context), executionStart)
    ) {
      return true;
    }
    if (isNodeOfType(node, "AssignmentExpression")) {
      const assignmentKey = resolveExpressionKey(node.left, context);
      const assignmentTarget = stripParenExpression(node.left);
      const assignedValueKey = resolveExpressionKey(node.right, context);
      return (
        (isCollectionKeyRelevantAt(assignedValueKey, executionStart) &&
          !isCollectionKeyRelevantAt(assignmentKey, executionStart)) ||
        Boolean(
          assignmentKey &&
          [...collectionMutationLimits].some(
            ([collectionKey, mutationLimit]) =>
              executionStart <= mutationLimit &&
              (assignmentKey === collectionKey || assignmentKey === `${collectionKey}.length`),
          ),
        ) ||
        (isNodeOfType(assignmentTarget, "MemberExpression") &&
          assignmentTarget.computed &&
          isCollectionKeyRelevantAt(
            resolveExpressionKey(assignmentTarget.object, context),
            executionStart,
          ))
      );
    }
    if (isNodeOfType(node, "UnaryExpression") && node.operator === "delete") {
      const deletedMember = stripParenExpression(node.argument);
      return (
        isNodeOfType(deletedMember, "MemberExpression") &&
        isCollectionKeyRelevantAt(
          resolveExpressionKey(deletedMember.object, context),
          executionStart,
        )
      );
    }
    if (isNodeOfType(node, "UpdateExpression")) {
      const updatedKey = resolveExpressionKey(node.argument, context);
      return Boolean(
        updatedKey &&
        [...collectionMutationLimits].some(
          ([collectionKey, mutationLimit]) =>
            executionStart <= mutationLimit && updatedKey === `${collectionKey}.length`,
        ),
      );
    }
    if (!isNodeOfType(node, "CallExpression") && !isNodeOfType(node, "NewExpression")) {
      return false;
    }
    const doesReceiveCollection = node.arguments.some((argument) => {
      if (!isAstNode(argument)) return false;
      const argumentKey = resolveExpressionKey(argument, context);
      return (
        isCollectionKeyRelevantAt(argumentKey, executionStart) &&
        resolveIteratorCollectionKey(argument, context) === null
      );
    });
    const callee = stripParenExpression(node.callee);
    const isArrayFromCopy =
      isNodeOfType(node, "CallExpression") &&
      isNodeOfType(callee, "MemberExpression") &&
      !callee.computed &&
      isNodeOfType(callee.object, "Identifier") &&
      callee.object.name === "Array" &&
      context.scopes.isGlobalReference(callee.object) &&
      isNodeOfType(callee.property, "Identifier") &&
      callee.property.name === "from";
    if (doesReceiveCollection && !isArrayFromCopy) return true;
    if (
      isNodeOfType(callee, "MemberExpression") &&
      !callee.computed &&
      isNodeOfType(callee.property, "Identifier") &&
      (REPLAY_ENTRY_DROPPING_ARRAY_METHOD_NAMES.has(callee.property.name) ||
        REPLAY_ENTRY_DROPPING_COLLECTION_METHOD_NAMES.has(callee.property.name)) &&
      isCollectionKeyRelevantAt(resolveExpressionKey(callee.object, context), executionStart)
    ) {
      return true;
    }
    if (!isNodeOfType(node, "CallExpression")) return false;
    const executedFunctions = [
      resolveExactLocalFunction(node.callee, context.scopes),
      ...node.arguments.flatMap((argument) =>
        isAstNode(argument) && isSynchronousIteratorCallbackCall(node, argument)
          ? [resolveExactLocalFunction(argument, context.scopes)]
          : [],
      ),
    ];
    return executedFunctions.some((executedFunction) => {
      if (
        !executedFunction ||
        !isFunctionLike(executedFunction) ||
        executedFunction.generator ||
        visitedFunctions.has(executedFunction)
      ) {
        return false;
      }
      const nextVisitedFunctions = new Set(visitedFunctions);
      nextVisitedFunctions.add(executedFunction);
      let didExecutedFunctionMutateCollection = false;
      walkAst(executedFunction.body, (executedNode: EsTreeNode) => {
        if (didExecutedFunctionMutateCollection) return false;
        if (executedNode !== executedFunction.body && isFunctionLike(executedNode)) return false;
        if (doesNodeMutateCollection(executedNode, executionStart, nextVisitedFunctions, false)) {
          didExecutedFunctionMutateCollection = true;
          return false;
        }
      });
      return didExecutedFunctionMutateCollection;
    });
  };
  let programNode = usageNode;
  while (programNode.parent) programNode = programNode.parent;
  let didFindMutation = false;
  walkAst(programNode, (child: EsTreeNode) => {
    if (didFindMutation) return false;
    const childStart = getRangeStart(child);
    if (childStart === null) return;
    const ownerFunction = context.cfg.enclosingFunction(child);
    if (!ownerFunction) return;
    const isAfterRegistration = setupOwnerFunctions.has(ownerFunction) && childStart > usageStart;
    const isBeforeRelease = cleanupOwnerFunctions.has(ownerFunction) && childStart < releaseStart;
    if (!isAfterRegistration && !isBeforeRelease) return;
    if (!doesNodeMutateCollection(child, childStart, new Set(), true)) return;
    didFindMutation = true;
    return false;
  });
  return didFindMutation;
};

const usesUnaryListenerSignature = (
  registrationCall: EsTreeNodeOfType<"CallExpression">,
  releaseCall: EsTreeNodeOfType<"CallExpression">,
): boolean =>
  getCalleeName(registrationCall) === "addListener" &&
  registrationCall.arguments?.length === UNARY_LISTENER_ARGUMENT_COUNT &&
  releaseCall.arguments?.length === UNARY_LISTENER_ARGUMENT_COUNT;

const hasSafeForEachProjectionCleanup = (
  registrationCall: EsTreeNodeOfType<"CallExpression">,
  releaseCall: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const registrationCallee = stripParenExpression(registrationCall.callee);
  const releaseCallee = stripParenExpression(releaseCall.callee);
  if (
    !isNodeOfType(registrationCallee, "MemberExpression") ||
    !isNodeOfType(releaseCallee, "MemberExpression")
  ) {
    return true;
  }
  const registrationVerbName = getCalleeName(registrationCall);
  const releaseVerbName = getCalleeName(releaseCall);
  const releaseHandler =
    releaseCall.arguments?.[
      usesUnaryListenerSignature(registrationCall, releaseCall)
        ? UNARY_LISTENER_HANDLER_ARGUMENT_INDEX
        : EVENT_LISTENER_HANDLER_ARGUMENT_INDEX
    ];
  const releaseFunction = findEnclosingFunction(releaseCall);
  const registrationEventKey = resolveResourceIdentityKey(registrationCall.arguments?.[0], context);
  const releaseEventKey = resolveResourceIdentityKey(releaseCall.arguments?.[0], context);
  const doesHandlerlessOffReleaseEveryRegistration =
    releaseVerbName === "off" &&
    !releaseHandler &&
    (releaseCall.arguments?.length === WHOLE_RECEIVER_RELEASE_ARGUMENT_COUNT ||
      (registrationEventKey !== null && registrationEventKey === releaseEventKey));
  const doesReleaseCoverEveryCleanupPath = Boolean(
    releaseFunction &&
    isFunctionLike(releaseFunction) &&
    isReturnedEffectCleanupFunction(releaseFunction, context) &&
    doNodesCoverEveryPathFromFunctionEntry(releaseFunction, [releaseCall], context),
  );
  if (
    doesReleaseCoverEveryCleanupPath &&
    ((releaseVerbName !== null && UNIVERSAL_RELEASE_VERB_NAMES.has(releaseVerbName)) ||
      doesHandlerlessOffReleaseEveryRegistration)
  ) {
    return true;
  }
  const projectionExpressions = [
    registrationCallee.object,
    registrationCall.arguments?.[0],
    registrationCall.arguments?.[1],
    releaseCallee.object,
    releaseCall.arguments?.[0],
    releaseCall.arguments?.[1],
  ];
  const projections = projectionExpressions.flatMap((expression) => {
    const projection = resolveForEachProjection(expression, context);
    return projection ? [projection] : [];
  });
  if (registrationVerbName === "addEventListener" && releaseVerbName === "removeEventListener") {
    for (const optionsNode of [registrationCall.arguments?.[2], releaseCall.arguments?.[2]]) {
      const captureProjection = resolveEventListenerCaptureProjection(optionsNode, context);
      if (captureProjection) projections.push(captureProjection);
    }
  }
  if (projections.length === 0) return true;
  const collectionKeys = new Set(projections.map((projection) => projection.collectionKey));
  const cleanupFunction = findDirectExhaustiveForEachCleanupFunction(
    releaseCall,
    collectionKeys,
    context,
  );
  if (
    !cleanupFunction &&
    !doesExhaustiveForOfNestReplayCollections(releaseCall, collectionKeys, context)
  ) {
    return false;
  }
  return !hasCollectionMutationBeforeRelease(
    registrationCall,
    releaseCall,
    new Map([...collectionKeys].map((collectionKey) => [collectionKey, Number.POSITIVE_INFINITY])),
    context,
  );
};

const hasGuaranteedCachedChannelListenerCleanup = (
  registration: EsTreeNodeOfType<"CallExpression">,
  release: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (!hasMatchingCachedBroadcastChannelReceivers(registration, release, context.scopes)) {
    return false;
  }
  const setup = findEnclosingFunction(registration);
  const cleanup = findEnclosingFunction(release);
  if (
    !isFunctionLike(setup) ||
    !isNodeOfType(setup.body, "BlockStatement") ||
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.length !== 0
  ) {
    return false;
  }
  const registrationExpression = findTransparentExpressionRoot(registration);
  const registrationStatement = registrationExpression.parent;
  const cleanupExpression = findTransparentExpressionRoot(cleanup);
  const cleanupReturn = cleanupExpression.parent;
  if (
    !isNodeOfType(registrationStatement, "ExpressionStatement") ||
    registrationStatement.expression !== registrationExpression ||
    registrationStatement.parent !== setup.body ||
    !isNodeOfType(cleanupReturn, "ReturnStatement") ||
    cleanupReturn.argument !== cleanupExpression
  ) {
    return false;
  }
  // Pair only a direct registration followed by its cleanup return in the same setup.
  const registrationIndex = setup.body.body.findIndex(
    (statement) => statement === registrationStatement,
  );
  if (
    registrationIndex === -1 ||
    setup.body.body[registrationIndex + 1] !== cleanupReturn ||
    !isReturnedEffectCleanupFunction(cleanup, context)
  ) {
    return false;
  }
  const releaseExpression = findTransparentExpressionRoot(release);
  if (cleanup.body === releaseExpression) return true;
  if (!isNodeOfType(cleanup.body, "BlockStatement") || cleanup.body.body.length !== 1) {
    return false;
  }
  const [statement] = cleanup.body.body;
  return (
    isNodeOfType(statement, "ExpressionStatement") && statement.expression === releaseExpression
  );
};

const GLOBAL_TIMEOUT_RECEIVER_NAMES = new Set(["global", "globalThis", "self", "window"]);
const GLOBAL_TIMEOUT_METHOD_NAMES = new Set(["setTimeout", "clearTimeout"]);
const GLOBAL_TIMEOUT_AND_WINDOW_METHOD_NAMES = new Set([
  ...GLOBAL_TIMEOUT_METHOD_NAMES,
  "open",
  "requestAnimationFrame",
]);
const DOCUMENT_LISTENER_METHOD_NAMES = new Set(["addEventListener", "removeEventListener"]);
const UNKNOWN_BROWSER_REALM_NAMES = new Set(["top", "parent", "frames", "opener"]);
const directGlobalTimeoutAccessByScopes = new WeakMap<ScopeAnalysis, boolean>();
const directGlobalTimeoutAndWindowAccessByScopes = new WeakMap<ScopeAnalysis, boolean>();

const hasOnlyDirectGlobalTimeoutAccess = (
  scopes: ScopeAnalysis,
  allowOtherWindowCalls = false,
): boolean => {
  const cache = allowOtherWindowCalls
    ? directGlobalTimeoutAndWindowAccessByScopes
    : directGlobalTimeoutAccessByScopes;
  const cached = cache.get(scopes);
  if (cached !== undefined) return cached;
  let hasUnresolvedAccess = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasUnresolvedAccess) return false;
    if (
      isNodeOfType(node, "WithStatement") ||
      (allowOtherWindowCalls &&
        (isNodeOfType(node, "ThisExpression") ||
          (isNodeOfType(node, "MemberExpression") &&
            getStaticPropertyName(node) === "defaultView")))
    ) {
      hasUnresolvedAccess = true;
      return false;
    }
    if (
      !isNodeOfType(node, "Identifier") ||
      !scopes.isGlobalReference(node) ||
      (allowOtherWindowCalls && isTypeScriptTypePosition(node))
    )
      return;
    if (
      node.name === "eval" ||
      node.name === "Function" ||
      (allowOtherWindowCalls && UNKNOWN_BROWSER_REALM_NAMES.has(node.name))
    ) {
      hasUnresolvedAccess = true;
      return false;
    }
    let callee = findTransparentExpressionRoot(node);
    let otherWindowMethod: string | null = null;
    const isDocument = allowOtherWindowCalls && node.name === "document";
    if (isDocument || GLOBAL_TIMEOUT_RECEIVER_NAMES.has(node.name)) {
      const member = callee.parent;
      const methods = isDocument
        ? DOCUMENT_LISTENER_METHOD_NAMES
        : allowOtherWindowCalls && node.name === "window"
          ? GLOBAL_TIMEOUT_AND_WINDOW_METHOD_NAMES
          : GLOBAL_TIMEOUT_METHOD_NAMES;
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== callee ||
        !methods.has(getStaticPropertyName(member) ?? "")
      ) {
        hasUnresolvedAccess = true;
        return false;
      }
      const method = getStaticPropertyName(member);
      if (method && !GLOBAL_TIMEOUT_METHOD_NAMES.has(method)) otherWindowMethod = method;
      callee = findTransparentExpressionRoot(member);
    } else if (!GLOBAL_TIMEOUT_METHOD_NAMES.has(node.name)) {
      return;
    }
    const call = callee.parent;
    if (
      !isNodeOfType(call, "CallExpression") ||
      call.callee !== callee ||
      (otherWindowMethod !== null &&
        (!isNodeOfType(findTransparentExpressionRoot(call).parent, "ExpressionStatement") ||
          (otherWindowMethod === "requestAnimationFrame" &&
            !isNodeOfType(stripParenExpression(call.arguments[0]), "ArrowFunctionExpression"))))
    ) {
      hasUnresolvedAccess = true;
      return false;
    }
  });
  cache.set(scopes, !hasUnresolvedAccess);
  return !hasUnresolvedAccess;
};

const isBareGlobalTimeoutCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  name: "setTimeout" | "clearTimeout",
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(call.callee);
  return (
    !call.optional &&
    isNodeOfType(callee, "Identifier") &&
    callee.name === name &&
    isProvenUnmodifiedGlobalNamespaceReference(callee, name, scopes, undefined, true)
  );
};

const isClosedReactTimeoutHook = (
  expression: EsTreeNode,
  name: "useEffect" | "useRef",
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(expression);
  const imported = resolveImportedApiReference(callee, scopes);
  if (imported?.source !== "react" || imported.importedName !== name) return false;
  if (isNodeOfType(callee, "Identifier")) return scopes.symbolFor(callee)?.kind === "import";
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    !isNodeOfType(callee.object, "Identifier")
  ) {
    return false;
  }
  const namespace = scopes.symbolFor(callee.object);
  return Boolean(
    namespace?.kind === "import" &&
    hasCompleteSymbolReferences(namespace, scopes.rootScope.node, scopes) &&
    namespace.references.every(({ identifier, flag }) => {
      if (isTypeScriptTypePosition(identifier)) return true;
      const root = findTransparentExpressionRoot(identifier);
      const member = root.parent;
      return (
        flag === "read" &&
        isNodeOfType(member, "MemberExpression") &&
        member.object === root &&
        getStaticPropertyName(member) !== null &&
        !isWithinAssignmentTarget(member)
      );
    }),
  );
};

const getPrivateTimeoutRefMembers = (
  expression: EsTreeNode,
  context: RuleContext,
): ReadonlyArray<EsTreeNodeOfType<"MemberExpression">> | null => {
  if (
    !isNodeOfType(expression, "MemberExpression") ||
    expression.optional ||
    getStaticPropertyKeyName(expression) !== "current" ||
    !isNodeOfType(expression.object, "Identifier")
  ) {
    return null;
  }
  const { scopes } = context;
  const ref = resolveReactRefCurrentReceiverSymbol(expression, context);
  if (
    !ref ||
    scopes.symbolFor(expression.object) !== ref ||
    !hasCompleteSymbolReferences(ref, scopes.rootScope.node, scopes)
  ) {
    return null;
  }
  const initializer = getDirectUnreassignedInitializer(ref);
  if (
    !isNodeOfType(initializer, "CallExpression") ||
    initializer.optional ||
    initializer.arguments.length > 1 ||
    !isClosedReactTimeoutHook(initializer.callee, "useRef", scopes)
  ) {
    return null;
  }
  const initialValue = stripParenExpression(initializer.arguments[0]);
  if (
    initialValue &&
    !(isNodeOfType(initialValue, "Literal") && initialValue.value === null) &&
    !(
      isNodeOfType(initialValue, "Identifier") &&
      initialValue.name === "undefined" &&
      scopes.isGlobalReference(initialValue)
    )
  ) {
    return null;
  }

  const members: EsTreeNodeOfType<"MemberExpression">[] = [];
  for (const { identifier, flag } of ref.references) {
    const root = findTransparentExpressionRoot(identifier);
    const member = root.parent;
    if (
      flag !== "read" ||
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== root ||
      member.optional ||
      getStaticPropertyKeyName(member) !== "current"
    ) {
      return null;
    }
    members.push(member);
  }
  return members;
};

const isPreviousAbortControllerRefUse = (
  member: EsTreeNodeOfType<"MemberExpression">,
  effect: EsTreeNode,
): boolean => {
  if (findEnclosingFunction(member) !== effect) return false;
  const consumer = member.parent;
  if (isNodeOfType(consumer, "IfStatement") && consumer.test === member) return true;
  return (
    isNodeOfType(consumer, "MemberExpression") &&
    !consumer.optional &&
    consumer.object === member &&
    getStaticPropertyKeyName(consumer) === "abort" &&
    isNodeOfType(consumer.parent, "CallExpression") &&
    !consumer.parent.optional &&
    consumer.parent.callee === consumer &&
    consumer.parent.arguments.length === 0
  );
};

const isNativeAbortBeforeTimeoutCleanup = (
  statement: EsTreeNode,
  effect: EsTreeNode,
  allocation: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const call = stripParenExpression(statement.expression);
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 0) {
    return false;
  }
  const callee = stripParenExpression(call.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    getStaticPropertyKeyName(callee) !== "abort" ||
    !isNodeOfType(callee.object, "Identifier")
  ) {
    return false;
  }
  const { scopes } = context;
  const controller = scopes.symbolFor(callee.object);
  const initializer = controller && getDirectUnreassignedInitializer(controller);
  if (
    !controller ||
    !isNodeOfType(initializer, "NewExpression") ||
    initializer.arguments.length !== 0 ||
    findEnclosingFunction(initializer) !== effect ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      initializer.callee,
      "AbortController",
      scopes,
      undefined,
      true,
    ) ||
    !hasCompleteSymbolReferences(controller, scopes.rootScope.node, scopes)
  ) {
    return false;
  }

  const constructor = stripParenExpression(initializer.callee);
  let hasOtherControllerAccess = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasOtherControllerAccess) return false;
    if (node === constructor || isTypeScriptTypePosition(node)) return;
    if (
      (isNodeOfType(node, "Identifier") && node.name === "AbortController") ||
      (isNodeOfType(node, "MemberExpression") &&
        getStaticPropertyKeyName(node) === "AbortController")
    ) {
      hasOtherControllerAccess = isProvenGlobalNamespaceReference(node, "AbortController", scopes);
    }
  });
  if (hasOtherControllerAccess) return false;

  const scheduled = stripParenExpression(allocation.arguments[0]);
  let storedController = false;
  for (const { identifier, flag } of controller.references) {
    if (flag !== "read") return false;
    if (identifier === callee.object) continue;
    const root = findTransparentExpressionRoot(identifier);
    const parent = root.parent;
    if (
      isNodeOfType(parent, "MemberExpression") &&
      !parent.optional &&
      parent.object === root &&
      getStaticPropertyKeyName(parent) === "signal" &&
      !isWithinAssignmentTarget(parent) &&
      isFunctionLike(scheduled) &&
      isAstDescendant(parent, scheduled)
    ) {
      continue;
    }
    if (
      storedController ||
      !isNodeOfType(parent, "AssignmentExpression") ||
      parent.operator !== "=" ||
      parent.right !== root ||
      findEnclosingFunction(parent) !== effect ||
      parent.range[0] >= allocation.range[0]
    ) {
      return false;
    }
    const uses = getPrivateTimeoutRefMembers(parent.left, context);
    if (
      !uses ||
      !uses.every(
        (member) => member === parent.left || isPreviousAbortControllerRefUse(member, effect),
      )
    ) {
      return false;
    }
    storedController = true;
  }
  return true;
};

const resolveRefNullishTimeoutCleanupHandle = (
  handle: EsTreeNode,
  call: EsTreeNodeOfType<"CallExpression">,
  allocation: EsTreeNodeOfType<"CallExpression">,
  cleanup: EsTreeNode,
  effect: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  if (!isFunctionLike(effect) || !isNodeOfType(effect.body, "BlockStatement")) return null;
  const allocationRoot = findTransparentExpressionRoot(allocation);
  const assignment = allocationRoot.parent;
  const statement = assignment?.parent;
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.right !== allocationRoot ||
    !isNodeOfType(statement, "ExpressionStatement")
  ) {
    return null;
  }
  const statements: ReadonlyArray<EsTreeNode> = effect.body.body;
  const index = statements.indexOf(statement);
  const returned = statements[index + 1];
  if (
    index < 0 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument ||
    stripParenExpression(returned.argument) !== cleanup
  ) {
    return null;
  }
  const refs = getPrivateTimeoutRefMembers(handle, context);
  if (!refs?.some((member) => member === assignment.left)) return null;
  const { scopes } = context;
  if (
    !isBareGlobalTimeoutCall(allocation, "setTimeout", scopes) ||
    !isBareGlobalTimeoutCall(call, "clearTimeout", scopes) ||
    !hasOnlyDirectGlobalTimeoutAccess(scopes, true)
  ) {
    return null;
  }
  for (const member of refs) {
    if (member === handle || member === assignment.left) continue;
    const root = findTransparentExpressionRoot(member);
    const consumer = root.parent;
    if (findEnclosingFunction(member) !== effect || member.range[0] >= allocation.range[0]) {
      return null;
    }
    if (isNodeOfType(consumer, "IfStatement") && consumer.test === root) continue;
    if (
      !isNodeOfType(consumer, "CallExpression") ||
      consumer.arguments.length !== 1 ||
      consumer.arguments[0] !== root ||
      !isBareGlobalTimeoutCall(consumer, "clearTimeout", scopes)
    ) {
      return null;
    }
  }

  const callRoot = findTransparentExpressionRoot(call);
  if (!isFunctionLike(cleanup)) return null;
  if (cleanup.body === callRoot) return handle;
  if (
    !isNodeOfType(cleanup.body, "BlockStatement") ||
    !isNodeOfType(callRoot.parent, "ExpressionStatement")
  ) {
    return null;
  }
  const cleanupStatements: ReadonlyArray<EsTreeNode> = cleanup.body.body;
  const cleanupIndex = cleanupStatements.indexOf(callRoot.parent);
  return cleanupIndex === 0 ||
    (cleanupIndex === 1 &&
      isNativeAbortBeforeTimeoutCleanup(cleanupStatements[0], effect, allocation, context))
    ? handle
    : null;
};

const resolveNullishTimeoutCleanupHandle = (
  call: EsTreeNodeOfType<"CallExpression">,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): EsTreeNode | null => {
  if (
    usage.registrationVerbName !== "setTimeout" ||
    !isNodeOfType(usage.node, "CallExpression") ||
    call.optional ||
    call.arguments.length !== 1
  )
    return null;
  const expression = stripParenExpression(call.arguments[0]);
  if (!isNodeOfType(expression, "LogicalExpression") || expression.operator !== "??") return null;
  const handle = stripParenExpression(expression.left);
  const fallback = stripParenExpression(expression.right);
  if (
    !isNodeOfType(fallback, "Identifier") ||
    fallback.name !== "undefined" ||
    !context.scopes.isGlobalReference(fallback)
  )
    return null;

  const cleanup = findEnclosingFunction(call);
  if (
    !cleanup ||
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    !isReturnedEffectCleanupFunction(cleanup, context)
  )
    return null;
  const effect = findEnclosingFunction(cleanup);
  if (!effect || !isFunctionLike(effect) || effect.async || effect.generator) return null;
  if (isNodeOfType(handle, "MemberExpression")) {
    const effectCall = effect.parent;
    if (
      !isNodeOfType(effectCall, "CallExpression") ||
      effectCall.optional ||
      !isClosedReactTimeoutHook(effectCall.callee, "useEffect", context.scopes)
    ) {
      return null;
    }
    return resolveRefNullishTimeoutCleanupHandle(
      handle,
      call,
      usage.node,
      cleanup,
      effect,
      context,
    );
  }
  if (!isNodeOfType(handle, "Identifier")) return null;
  const callRoot = findTransparentExpressionRoot(call);
  if (
    cleanup.body !== callRoot &&
    (!isNodeOfType(cleanup.body, "BlockStatement") ||
      cleanup.body.body[0] !== callRoot.parent ||
      !isNodeOfType(callRoot.parent, "ExpressionStatement"))
  )
    return null;

  const allocation = findTransparentExpressionRoot(usage.node);
  const declarator = allocation.parent;
  const declaration = declarator?.parent;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== allocation ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(effect.body, "BlockStatement")
  )
    return null;
  const effectStatements: ReadonlyArray<EsTreeNode> = effect.body.body;
  const allocationIndex = effectStatements.indexOf(declaration);
  const returned = effectStatements[allocationIndex + 1];
  const symbol = context.scopes.symbolFor(handle);
  if (
    allocationIndex < 0 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument ||
    stripParenExpression(returned.argument) !== cleanup ||
    !symbol ||
    symbol.bindingIdentifier !== declarator.id ||
    getDirectUnreassignedInitializer(symbol) !== allocation ||
    symbol.references.length !== 1 ||
    symbol.references[0].identifier !== handle ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
  )
    return null;
  const { scopes } = context;
  if (
    !isProvenUnmodifiedGlobalNamespaceReference(
      usage.node.callee,
      "setTimeout",
      scopes,
      undefined,
      true,
    ) ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      call.callee,
      "clearTimeout",
      scopes,
      undefined,
      true,
    ) ||
    !hasOnlyDirectGlobalTimeoutAccess(scopes)
  )
    return null;

  // A retained native timer handle always survives the nullish fallback unchanged.
  return handle;
};

const doesReleaseCallMatchUsage = (
  node: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
  parameterSubstitutions: ReadonlyMap<number, EsTreeNode> = new Map(),
): boolean => {
  const callNode = isNodeOfType(node, "ChainExpression") ? node.expression : node;
  if (!isNodeOfType(callNode, "CallExpression")) return false;
  const callee = stripParenExpression(callNode.callee);

  if (usage.kind === "timer") {
    if (
      (usage.registrationVerbName === "requestAnimationFrame"
        ? !isNodeOfType(callee, "Identifier") ||
          callee.name !== "cancelAnimationFrame" ||
          !context.scopes.isGlobalReference(callee)
        : !doesTimerCleanupMatchProvider(callee, usage, context, callNode) &&
          !(
            isNodeOfType(callee, "Identifier") &&
            callee.name === "clearInterval" &&
            !context.scopes.isGlobalReference(callee) &&
            isNativeCleanupGlobalReference(callee, context.scopes) &&
            isNodeOfType(usage.node, "CallExpression") &&
            getNativeTimerCallee(usage.node.callee, context.scopes)?.provider === "global"
          )) ||
      (isNodeOfType(callee, "Identifier") &&
        hasGlobalIdentifierWriteBefore(callee.name, callee, context.scopes))
    ) {
      return false;
    }
    const cleanupArgument =
      resolveNullishTimeoutCleanupHandle(callNode, usage, context) ?? callNode.arguments?.[0];
    const cleanupArgumentKey = resolveExpressionKey(
      cleanupArgument,
      context,
      new Set(),
      parameterSubstitutions,
    );
    if (doesResourceKeyMatchUsageHandle(cleanupArgumentKey, usage, context)) {
      return true;
    }
    if (parameterSubstitutions.size > 0 && cleanupArgumentKey !== null) return false;
    if (cleanupArgument && isAstNode(cleanupArgument)) {
      const cleanupStorageKeys = resolveRetainedStorageKeysForExpression(
        cleanupArgument,
        callNode,
        context,
      );
      if (usage.handleKey && cleanupStorageKeys?.has(usage.handleKey)) return true;
    }
    const collectionKey = findContainingCollectionKey(usage.node, context);
    return (
      collectionKey !== null &&
      collectionKey === resolveIteratorCollectionKey(cleanupArgument, context)
    );
  }

  if (
    isNodeOfType(callee, "Identifier") &&
    usage.kind === "subscribe" &&
    ((doesStableIdentifierMatchUsageHandle(callee, usage, context) &&
      (usage.registrationVerbName !== "addEventListener" &&
      usage.registrationVerbName !== "addListener"
        ? true
        : isKnownCallableSubscriptionResult(usage, context))) ||
      (usage.registrationVerbName === "addListener" &&
        doesCleanupIteratorMatchUsageCollection(callee, usage, context)))
  ) {
    return true;
  }

  const releaseVerbName = getReleaseVerbName(callNode);
  if (!releaseVerbName) return false;

  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier")
  ) {
    return false;
  }
  const releaseReceiverKey = resolveResourceIdentityKey(callee.object, context);
  let releaseEventArgument = callNode.arguments[0];
  if (
    releaseVerbName === "unsubscribe" &&
    usage.registrationVerbName === "subscribe" &&
    callNode.arguments.length === 2 &&
    isApiPlatformDataProvider(callee.object, context)
  ) {
    const usageFunction = findEnclosingFunction(usage.node);
    const releaseFunction = findEnclosingFunction(callNode);
    if (usageFunction && releaseFunction) {
      const registrationGuards = collectDeferredUsageGuardStates(
        usageFunction,
        usage.node,
        context,
      );
      const releaseGuards = collectDeferredUsageGuardStates(
        releaseFunction,
        callNode,
        context,
      ).filter((guard) => !isAstDescendant(callNode, guard.guardNode));
      let descendant: EsTreeNode = callNode;
      let ancestor = callNode.parent;
      while (ancestor && ancestor !== releaseFunction) {
        if (
          isNodeOfType(ancestor, "LogicalExpression") ||
          isNodeOfType(ancestor, "ConditionalExpression") ||
          isNodeOfType(ancestor, "SwitchCase") ||
          isNodeOfType(ancestor, "ForStatement") ||
          isNodeOfType(ancestor, "ForOfStatement") ||
          isNodeOfType(ancestor, "ForInStatement") ||
          isNodeOfType(ancestor, "WhileStatement")
        )
          return false;
        if (isNodeOfType(ancestor, "IfStatement"))
          releaseGuards.push(
            ...collectBlockingBooleanStates(
              ancestor.test,
              ancestor.alternate === descendant,
              ancestor,
              context,
            ),
          );
        descendant = ancestor;
        ancestor = ancestor.parent;
      }
      const guardsMatch = releaseGuards.every(
        (guard) =>
          registrationGuards.some(
            (registration) => registration.key === guard.key && registration.value === guard.value,
          ) &&
          Boolean(
            guard.bindingIdentifier &&
            context.scopes
              .symbolFor(guard.bindingIdentifier)
              ?.references.every((reference) => reference.flag === "read"),
          ),
      );
      if (guardsMatch) releaseEventArgument = callNode.arguments[1];
    }
  }
  const releaseEventKey = resolveResourceIdentityKey(releaseEventArgument, context);
  const pairedReleaseVerbNames = usage.registrationVerbName
    ? PAIRED_RELEASE_VERB_NAMES_BY_REGISTRATION_VERB.get(usage.registrationVerbName)
    : null;
  const pushedResourceCollectionKey = findPushedResourceCollectionKey(usage, context);
  const releaseReceiverForOfStatement = findForOfStatementForIteratorExpression(
    callee.object,
    context,
  );
  const releaseReceiverCollectionKey = releaseReceiverForOfStatement
    ? resolveExpressionKey(releaseReceiverForOfStatement.right, context)
    : resolveIteratorCollectionKey(callee.object, context);
  if (
    pairedReleaseVerbNames &&
    matchesPairedReleaseVerb(releaseVerbName, pairedReleaseVerbNames) &&
    pushedResourceCollectionKey !== null &&
    pushedResourceCollectionKey === releaseReceiverCollectionKey &&
    (releaseVerbName !== "unobserve" ||
      (usage.eventKey !== null && releaseEventKey === usage.eventKey))
  ) {
    return true;
  }

  if (
    isReactRefListenerRelease(callNode, usage, context) ||
    isReactRefObserverReplacementRelease(callNode, usage, context)
  ) {
    return true;
  }

  if (doesSocketOwnerReleaseListenerUsage(releaseReceiverKey, releaseVerbName, usage, context)) {
    return true;
  }

  if (usage.kind === "socket") {
    return (
      doesResourceKeyMatchUsageHandle(releaseReceiverKey, usage, context) &&
      (SOCKET_RELEASE_VERB_NAMES.has(releaseVerbName) ||
        UNIVERSAL_RELEASE_VERB_NAMES.has(releaseVerbName))
    );
  }

  if (
    usage.kind === "subscribe" &&
    isNodeOfType(usage.node, "CallExpression") &&
    (releaseVerbName === "removeChannel" || releaseVerbName === "removeAllChannels") &&
    releaseReceiverKey === resolveChannelClientKey(usage.node, context) &&
    (releaseVerbName === "removeAllChannels" ||
      doesResourceKeyMatchUsageHandle(
        resolveExpressionKey(callNode.arguments?.[0], context, new Set(), parameterSubstitutions),
        usage,
        context,
      ))
  ) {
    return true;
  }

  if (
    (doesResourceKeyMatchUsageHandle(releaseReceiverKey, usage, context) ||
      (usage.kind === "subscribe" &&
        doesCleanupIteratorMatchUsageCollection(callee.object, usage, context))) &&
    (releaseVerbName === "unsubscribe" ||
      releaseVerbName === "unsub" ||
      releaseVerbName === "close" ||
      releaseVerbName === "unwatch" ||
      releaseVerbName === "unlisten" ||
      BOUND_RESOURCE_RELEASE_METHOD_NAMES.has(releaseVerbName))
  ) {
    return true;
  }
  if (
    releaseVerbName === "abort" &&
    releaseReceiverKey ===
      (getListenerAbortControllerKey(usage, context) ??
        getDelegatedListenerAbortControllerKey(usage, context) ??
        getAbortSignalListenerControllerKey(usage, context))
  ) {
    return true;
  }
  if (
    releaseVerbName === "abort" &&
    isRetainedAbortControllerRefRelease(callee.object, usage, context)
  ) {
    return true;
  }
  if (
    usage.registrationVerbName === "addListener" &&
    releaseVerbName === "removeListener" &&
    isNodeOfType(usage.node, "CallExpression") &&
    usage.node.arguments?.length === UNARY_LISTENER_ARGUMENT_COUNT
  ) {
    if (callNode.arguments?.length !== UNARY_LISTENER_ARGUMENT_COUNT) return false;
    const registrationHandler = resolveStableValue(usage.node.arguments[0], context);
    if (
      !isProvenLegacyMediaQueryListMethodCall(usage.node, "addListener", context) &&
      !isFunctionLike(registrationHandler)
    ) {
      return false;
    }
  }
  if (
    usage.registrationVerbName === "addEventListener" &&
    releaseVerbName === "removeEventListener" &&
    isNodeOfType(usage.node, "CallExpression")
  ) {
    const registrationCallee = stripParenExpression(usage.node.callee);
    if (!isNodeOfType(registrationCallee, "MemberExpression")) return false;
    if (
      !doEventListenerCapturesMatch(
        usage.node.arguments?.[2],
        callNode.arguments?.[2],
        context,
        true,
      )
    )
      return false;
  }
  if (
    isNodeOfType(usage.node, "CallExpression") &&
    !hasSafeForEachProjectionCleanup(usage.node, callNode, context)
  )
    return false;
  const registrationCallee = isNodeOfType(usage.node, "CallExpression")
    ? stripParenExpression(usage.node.callee)
    : null;
  const registrationReceiverCollectionKey = isNodeOfType(registrationCallee, "MemberExpression")
    ? resolveReceiverIteratorCollectionKey(registrationCallee.object, context)
    : null;
  const releaseReceiverCollectionKeyForPair = resolveReceiverIteratorCollectionKey(
    callee.object,
    context,
  );
  const hasMatchingIteratorReceivers =
    registrationReceiverCollectionKey !== null &&
    registrationReceiverCollectionKey === releaseReceiverCollectionKeyForPair;
  if (
    !hasMatchingIteratorReceivers &&
    (usage.receiverKey === null || releaseReceiverKey !== usage.receiverKey) &&
    !(
      isNodeOfType(usage.node, "CallExpression") &&
      hasGuaranteedCachedChannelListenerCleanup(usage.node, callNode, context)
    )
  ) {
    return false;
  }
  if (
    usage.registrationVerbName === "subscribe" &&
    (releaseVerbName === "unsubscribe" || releaseVerbName === "unsub") &&
    usage.handleKey !== null &&
    resolveExpressionKey(callNode.arguments?.[0], context) === usage.handleKey
  ) {
    return true;
  }
  const pairedVerbNames = usage.registrationVerbName
    ? PAIRED_RELEASE_VERB_NAMES_BY_REGISTRATION_VERB.get(usage.registrationVerbName)
    : null;
  if (!pairedVerbNames || !matchesPairedReleaseVerb(releaseVerbName, pairedVerbNames)) return false;

  if (
    usage.registrationVerbName === "addEventListener" &&
    releaseVerbName === "removeEventListener" &&
    isNodeOfType(usage.node, "CallExpression") &&
    usage.node.arguments.length === UNARY_LISTENER_ARGUMENT_COUNT &&
    callNode.arguments.length === UNARY_LISTENER_ARGUMENT_COUNT
  ) {
    const registrationStatement = usage.node.parent;
    const setup = findEnclosingFunction(usage.node);
    const cleanup = findEnclosingFunction(callNode);
    if (
      !isFunctionLike(setup) ||
      setup.async ||
      setup.generator ||
      !isNodeOfType(setup.body, "BlockStatement") ||
      !isNodeOfType(registrationStatement, "ExpressionStatement") ||
      registrationStatement.expression !== usage.node ||
      !isFunctionLike(cleanup) ||
      cleanup.async ||
      cleanup.generator ||
      cleanup.params.length !== 0 ||
      !isNodeOfType(cleanup.body, "BlockStatement")
    ) {
      return false;
    }
    const cleanupReturn = cleanup.parent;
    const cleanupStatement = callNode.parent;
    if (
      !isNodeOfType(cleanupReturn, "ReturnStatement") ||
      cleanupReturn.argument !== cleanup ||
      setup.body.body.at(-2) !== registrationStatement ||
      setup.body.body.at(-1) !== cleanupReturn ||
      !isReturnedEffectCleanupFunction(cleanup, context) ||
      cleanup.body.body.length !== 1 ||
      cleanup.body.body[0] !== cleanupStatement ||
      !isNodeOfType(cleanupStatement, "ExpressionStatement") ||
      cleanupStatement.expression !== callNode
    ) {
      return false;
    }
    const registrationHandler = stripParenExpression(usage.node.arguments[0]);
    const releaseHandler = stripParenExpression(callNode.arguments[0]);
    if (
      !isNodeOfType(registrationHandler, "Identifier") ||
      !isNodeOfType(releaseHandler, "Identifier")
    ) {
      return false;
    }
    const callback = context.scopes.symbolFor(registrationHandler);
    return (
      callback?.kind === "const" &&
      isSymbolReadOnly(callback) &&
      callback === context.scopes.symbolFor(releaseHandler) &&
      isOwnedCesiumEventListenerPair(usage.node, callNode, context)
    );
  }

  const usageEventArgument = isNodeOfType(usage.node, "CallExpression")
    ? usage.node.arguments?.[0]
    : null;
  const hasAssignmentFormLoopIterator =
    isAssignmentFormForOfIteratorReference(usageEventArgument, context) ||
    isAssignmentFormForOfIteratorReference(releaseEventArgument, context);
  if (hasAssignmentFormLoopIterator) return false;
  if (usage.eventKey !== null && releaseEventKey !== null && usage.eventKey !== releaseEventKey) {
    if (!isNodeOfType(usage.node, "CallExpression")) return false;
    const registrationEventProjectionKey = resolveForEachProjectionKey(
      usage.node.arguments?.[0],
      context,
    );
    const releaseEventProjectionKey = resolveForEachProjectionKey(callNode.arguments?.[0], context);
    if (
      (registrationEventProjectionKey !== null || releaseEventProjectionKey !== null) &&
      registrationEventProjectionKey !== releaseEventProjectionKey
    ) {
      return false;
    }
    const usageForOfStatement = findForOfStatementForIteratorExpression(
      usageEventArgument,
      context,
    );
    const releaseForOfStatement = findForOfStatementForIteratorExpression(
      releaseEventArgument,
      context,
    );
    if ((usageForOfStatement === null) !== (releaseForOfStatement === null)) return false;
    const usageIteratorCollectionKey = resolveIteratorCollectionKey(
      usage.node.arguments?.[0],
      context,
    );
    const releaseIteratorCollectionKey = resolveIteratorCollectionKey(
      callNode.arguments?.[0],
      context,
    );
    if (
      usageIteratorCollectionKey === null ||
      usageIteratorCollectionKey !== releaseIteratorCollectionKey
    ) {
      return false;
    }
    if (usageForOfStatement && releaseForOfStatement) {
      const registrationHandlerSymbolId = resolveStableLoopHandlerSymbolId(
        usage.node.arguments?.[1],
        context,
      );
      const releaseHandlerSymbolId = resolveStableLoopHandlerSymbolId(
        callNode.arguments?.[1],
        context,
      );
      if (
        usage.registrationVerbName !== "addEventListener" ||
        releaseVerbName !== "removeEventListener"
      ) {
        return false;
      }
      const registrationCallee = stripParenExpression(usage.node.callee);
      if (!isNodeOfType(registrationCallee, "MemberExpression")) return false;
      if (
        !isStableLoopReceiver(registrationCallee.object, context) ||
        !isStableLoopReceiver(callee.object, context) ||
        registrationHandlerSymbolId === null ||
        registrationHandlerSymbolId !== releaseHandlerSymbolId
      ) {
        return false;
      }
      if (
        !doEventListenerCapturesMatch(usage.node.arguments?.[2], callNode.arguments?.[2], context)
      ) {
        return false;
      }
      if (!isDirectExhaustiveForOfRelease(callNode, releaseForOfStatement, context)) return false;
    }
  }
  if (releaseVerbName === "on") {
    const handlerArgument = callNode.arguments?.[1];
    return isNodeOfType(handlerArgument, "Literal") && handlerArgument.value === null;
  }
  if (
    releaseVerbName === "removeEventListener" ||
    releaseVerbName === "removeListener" ||
    releaseVerbName === "off"
  ) {
    const usesUnaryListenerSignatureForCalls =
      isNodeOfType(usage.node, "CallExpression") &&
      usesUnaryListenerSignature(usage.node, callNode);
    const releaseHandler = usesUnaryListenerSignatureForCalls
      ? callNode.arguments?.[UNARY_LISTENER_HANDLER_ARGUMENT_INDEX]
      : callNode.arguments?.[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX];
    if (!releaseHandler) {
      const cleanupFunction = findEnclosingFunction(callNode);
      return (
        releaseVerbName === "off" ||
        (releaseVerbName === "removeEventListener" &&
          usage.registrationVerbName === "addEventListener" &&
          isNodeOfType(usage.node, "CallExpression") &&
          usage.node.arguments?.length === 2 &&
          callNode.arguments?.length === 1 &&
          isNodeOfType(registrationCallee, "MemberExpression") &&
          isNodeOfType(registrationCallee.object, "Identifier") &&
          isNodeOfType(callee.object, "Identifier") &&
          context.scopes.symbolFor(registrationCallee.object) ===
            context.scopes.symbolFor(callee.object) &&
          isNodeOfType(usageEventArgument, "Literal") &&
          isNodeOfType(releaseEventArgument, "Literal") &&
          typeof usageEventArgument.value === "string" &&
          usageEventArgument.value === releaseEventArgument.value &&
          cleanupFunction !== null &&
          isFunctionLike(cleanupFunction) &&
          isReturnedEffectCleanupFunction(cleanupFunction, context) &&
          doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, [callNode], context) &&
          isDotLottieRefCallbackReceiver(callee.object, context.scopes) &&
          hasStockDotLottiePeerProvider(context, context.scopes.rootScope.node))
      );
    }
    const expectedHandlerKey = usesUnaryListenerSignatureForCalls
      ? (usage.handlerKey ?? usage.eventKey)
      : usage.handlerKey;
    const registrationHandler = isNodeOfType(usage.node, "CallExpression")
      ? usage.node.arguments?.[
          usesUnaryListenerSignatureForCalls
            ? UNARY_LISTENER_HANDLER_ARGUMENT_INDEX
            : EVENT_LISTENER_HANDLER_ARGUMENT_INDEX
        ]
      : null;
    const doesHandlerMatch =
      (expectedHandlerKey !== null &&
        resolveResourceIdentityKey(releaseHandler, context) === expectedHandlerKey) ||
      (registrationHandler !== null &&
        resolveStableValue(releaseHandler, context) ===
          resolveStableValue(registrationHandler, context));
    return doesHandlerMatch;
  }
  if (releaseVerbName === "unobserve" && usage.eventKey !== null) {
    return releaseEventKey === usage.eventKey;
  }
  return true;
};

const matchesPairedReleaseVerb = (
  releaseVerbName: string,
  pairedVerbNames: ReadonlySet<string>,
): boolean =>
  pairedVerbNames.has(releaseVerbName) || UNIVERSAL_RELEASE_VERB_NAMES.has(releaseVerbName);

const isReturnedEffectCleanupFunction = (
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const effectCallback = findEnclosingFunction(functionNode);
  if (!effectCallback || !isFunctionLike(effectCallback)) return false;
  const effectCall = effectCallback.parent;
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    !isCleanupEffectHookCall(effectCall, context)
  ) {
    return false;
  }
  if (!isNodeOfType(effectCallback.body, "BlockStatement")) {
    return resolveStableValue(effectCallback.body, context) === functionNode;
  }
  let isReturned = false;
  walkInsideStatementBlocks(effectCallback.body, (child: EsTreeNode) => {
    if (
      isNodeOfType(child, "ReturnStatement") &&
      child.argument &&
      resolveStableValue(child.argument, context) === functionNode
    ) {
      isReturned = true;
    }
  });
  return isReturned;
};

const isPotentiallyReachableFunction = (
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    isInlineRetainedHandlerFunction(functionNode, context) ||
    isReturnedEffectCleanupFunction(functionNode, context)
  ) {
    return true;
  }
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  if (!bindingIdentifier) return false;
  const symbol = context.scopes.symbolFor(bindingIdentifier);
  if (!symbol) return false;
  return symbol.references.some(
    (reference) => findEnclosingFunction(reference.identifier) !== functionNode,
  );
};

const findRetainedDisposerStorages = (
  disposerFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): RetainedDisposerStorage[] => {
  if (!isFunctionLike(disposerFunction) || disposerFunction.async || disposerFunction.generator) {
    return [];
  }
  const usageFunction = findEnclosingFunction(usage.node);
  if (!usageFunction || !isFunctionLike(usageFunction)) return [];
  const assignments = new Map<number, RetainedDisposerStorage>();
  const collectAssignment = (expression: EsTreeNode): void => {
    const expressionRoot = findTransparentExpressionRoot(expression);
    const assignment = expressionRoot.parent;
    if (
      !isNodeOfType(assignment, "AssignmentExpression") ||
      assignment.operator !== "=" ||
      assignment.right !== expressionRoot
    ) {
      return;
    }
    const refSymbol = resolveReactRefCurrentReceiverSymbol(assignment.left, context);
    const refCurrentKey = resolveExpressionKey(assignment.left, context);
    const retainedFunction = findEnclosingFunction(assignment);
    const assignmentStart = getRangeStart(assignment);
    if (!refSymbol && isNodeOfType(assignment.left, "MemberExpression")) {
      const storagePropertyName = getStaticPropertyKeyName(assignment.left);
      const storageObject = stripParenExpression(assignment.left.object);
      const storageObjectSymbol = isNodeOfType(storageObject, "Identifier")
        ? context.scopes.symbolFor(storageObject)
        : null;
      if (
        !storagePropertyName ||
        !storageObjectSymbol ||
        !retainedFunction ||
        !isFunctionLike(retainedFunction)
      ) {
        return;
      }
      for (const reference of storageObjectSymbol.references) {
        const referenceRoot = findTransparentExpressionRoot(reference.identifier);
        const transferAssignment = referenceRoot.parent;
        if (
          !isNodeOfType(transferAssignment, "AssignmentExpression") ||
          transferAssignment.operator !== "=" ||
          transferAssignment.right !== referenceRoot ||
          !resolveReactRefCurrentReceiverSymbol(transferAssignment.left, context) ||
          findEnclosingFunction(transferAssignment) !== retainedFunction
        ) {
          continue;
        }
        const transferredRefKey = resolveExpressionKey(transferAssignment.left, context);
        const transferStart = getRangeStart(transferAssignment);
        if (!transferredRefKey || transferStart === null) continue;
        assignments.set(transferStart, {
          assignmentNode: transferAssignment,
          refCurrentKey: `${transferredRefKey}.${storagePropertyName}`,
          retainedFunction,
        });
      }
      return;
    }
    if (
      !refSymbol ||
      !refCurrentKey ||
      !retainedFunction ||
      retainedFunction !== usageFunction ||
      assignmentStart === null
    ) {
      return;
    }
    assignments.set(assignmentStart, {
      assignmentNode: assignment,
      refCurrentKey,
      retainedFunction,
    });
  };
  collectAssignment(disposerFunction);
  const bindingIdentifier = getFunctionBindingIdentifier(disposerFunction);
  const symbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  for (const reference of symbol?.references ?? []) {
    collectAssignment(reference.identifier);
  }
  walkAst(usageFunction.body, (child: EsTreeNode) => {
    if (child !== usageFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      resolveStableValue(child.right, context) === disposerFunction
    ) {
      collectAssignment(child.right);
    }
  });
  return [...assignments.values()];
};

const isRetainedDisposerStorageEstablished = (
  storage: RetainedDisposerStorage,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean =>
  doMatchingNodesCoverEveryPathBeforeUsage(
    usage.node,
    [storage.assignmentNode],
    storage.retainedFunction,
    context,
  ) || doMatchingNodesCoverEveryPathAfterUsage(usage.node, [storage.assignmentNode], context);

const hasUnsafeRetainedDisposerOverwrite = (
  storage: RetainedDisposerStorage,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  let hasUnsafeOverwrite = false;
  walkAst(storage.retainedFunction.body, (child: EsTreeNode) => {
    if (hasUnsafeOverwrite) return false;
    if (child !== storage.retainedFunction.body && isFunctionLike(child)) return false;
    if (
      !isNodeOfType(child, "AssignmentExpression") ||
      child === storage.assignmentNode ||
      resolveExpressionKey(child.left, context) !== storage.refCurrentKey ||
      !canNodeReachLaterNodeWithinFunction(usage.node, child, storage.retainedFunction, context)
    ) {
      return;
    }
    const storedValue = resolveStableValue(child.right, context);
    if (
      !storedValue ||
      !isFunctionLike(storedValue) ||
      !doesCleanupFunctionReleaseUsage(storedValue, usage, context)
    ) {
      hasUnsafeOverwrite = true;
      return false;
    }
  });
  return hasUnsafeOverwrite;
};

const hasEffectCleanupInvocation = (
  storage: RetainedDisposerStorage,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const componentFunction = findEnclosingFunction(storage.retainedFunction);
  if (!componentFunction || !isFunctionLike(componentFunction)) return false;
  const cleanupFunctionInvokesRef = (
    cleanupFunction: EsTreeNode,
    visitedFunctions = new Set<EsTreeNode>(),
  ): boolean => {
    if (
      !isFunctionLike(cleanupFunction) ||
      cleanupFunction.async ||
      cleanupFunction.generator ||
      visitedFunctions.has(cleanupFunction)
    )
      return false;
    const nextVisitedFunctions = new Set(visitedFunctions);
    nextVisitedFunctions.add(cleanupFunction);
    let didFindCleanupCall = false;
    walkAst(cleanupFunction.body, (child: EsTreeNode) => {
      if (didFindCleanupCall) return false;
      if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
      if (isNodeOfType(child, "CallExpression")) {
        const isDirectRefCall =
          resolveExpressionKey(child.callee, context) === storage.refCurrentKey;
        const helper = isDirectRefCall ? null : resolveMemoizedLocalFunction(child.callee, context);
        if (
          !isDirectRefCall &&
          (!helper || !cleanupFunctionInvokesRef(helper, nextVisitedFunctions))
        )
          return;
        let hasEarlierStorageWrite = false;
        walkAst(cleanupFunction.body, (candidate: EsTreeNode) => {
          if (candidate !== cleanupFunction.body && isFunctionLike(candidate)) return false;
          if (
            isNodeOfType(candidate, "AssignmentExpression") &&
            candidate.range[0] < child.range[0] &&
            resolveExpressionKey(candidate.left, context) === storage.refCurrentKey
          )
            hasEarlierStorageWrite = true;
        });
        if (hasEarlierStorageWrite) return;
        const callRoot = findTransparentExpressionRoot(child);
        const callStatement = callRoot.parent;
        const isDirectBlockStatement =
          isNodeOfType(cleanupFunction.body, "BlockStatement") &&
          isNodeOfType(callStatement, "ExpressionStatement") &&
          callStatement.parent === cleanupFunction.body;
        const isConciseBody = cleanupFunction.body === callRoot;
        const isLiveStorageGuarded = Boolean(
          findLiveExpressionGuardForRelease(child, cleanupFunction, storage.refCurrentKey, context),
        );
        if (
          (isDirectBlockStatement || isConciseBody || isLiveStorageGuarded) &&
          !hasUnprovenReturnBeforeRefOwnedRelease(
            cleanupFunction,
            child,
            storage.refCurrentKey,
            context,
          )
        ) {
          didFindCleanupCall = true;
          return false;
        }
      }
    });
    return didFindCleanupCall;
  };
  const effectReturnsCleanup = (effectCallback: EsTreeNode): boolean => {
    if (!isFunctionLike(effectCallback)) return false;
    if (!isNodeOfType(effectCallback.body, "BlockStatement")) {
      const cleanupFunction = resolveMemoizedLocalFunction(effectCallback.body, context);
      return Boolean(cleanupFunction && cleanupFunctionInvokesRef(cleanupFunction));
    }
    const matchingReturns: EsTreeNode[] = [];
    walkInsideStatementBlocks(effectCallback.body, (child: EsTreeNode) => {
      if (!isNodeOfType(child, "ReturnStatement") || !child.argument) return;
      const cleanupFunction = resolveMemoizedLocalFunction(child.argument, context);
      if (!cleanupFunction || !cleanupFunctionInvokesRef(cleanupFunction)) return;
      matchingReturns.push(child);
    });
    return doNodesCoverEveryPathFromFunctionEntry(effectCallback, matchingReturns, context);
  };
  let didFindInvocation = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (didFindInvocation) return false;
    if (
      !isNodeOfType(child, "CallExpression") ||
      findEnclosingFunction(child) !== componentFunction ||
      !isReactApiCall(child, "useEffect", context.scopes)
    ) {
      return;
    }
    const effectCallback = getCleanupEffectCallback(child, context);
    if (effectCallback && effectReturnsCleanup(effectCallback)) {
      didFindInvocation = true;
      return false;
    }
  });
  return didFindInvocation;
};

const hasCallbackRefReplacementInvocation = (
  storage: RetainedDisposerStorage,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const isReturnedCallbackRefShape = (): boolean => {
    if (!isFunctionLike(storage.retainedFunction)) return false;
    const functionRoot = findTransparentExpressionRoot(storage.retainedFunction);
    const callbackCall = functionRoot.parent;
    if (
      !isNodeOfType(callbackCall, "CallExpression") ||
      !isReactApiCall(callbackCall, "useCallback", context.scopes)
    ) {
      return false;
    }
    const nodeParameter = storage.retainedFunction.params?.[0];
    const nodeParameterKey = resolveExpressionKey(nodeParameter, context);
    if (!nodeParameterKey || usage.receiverKey !== nodeParameterKey) return false;
    return isFunctionUsedAsReactRef(storage.retainedFunction, context);
  };
  if (
    !isFunctionForwardedToReactRef(storage.retainedFunction, context) &&
    !isReturnedCallbackRefShape()
  ) {
    return false;
  }
  const cleanupCalls: EsTreeNode[] = [];
  walkAst(storage.retainedFunction.body, (child: EsTreeNode) => {
    if (child !== storage.retainedFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "CallExpression") &&
      resolveExpressionKey(child.callee, context) === storage.refCurrentKey
    ) {
      cleanupCalls.push(child);
    }
  });
  return doMatchingNodesCoverEveryPathBeforeUsage(
    usage.node,
    cleanupCalls,
    storage.retainedFunction,
    context,
  );
};

const isRetainedDisposerRefRelease = (
  releaseNode: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const disposerFunction = findEnclosingFunction(releaseNode);
  if (!disposerFunction) return false;
  return findRetainedDisposerStorages(disposerFunction, usage, context).some(
    (storage) =>
      isRetainedDisposerStorageEstablished(storage, usage, context) &&
      !hasUnsafeRetainedDisposerOverwrite(storage, usage, context) &&
      (hasEffectCleanupInvocation(storage, usage, context) ||
        hasCallbackRefReplacementInvocation(storage, usage, context)),
  );
};

const isSelfReleasingListenerRelease = (
  releaseNode: EsTreeNode,
  releaseFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    usage.receiverKey === null ||
    usage.eventKey === null ||
    !isNodeOfType(usage.node, "CallExpression") ||
    !isFunctionLike(releaseFunction) ||
    releaseFunction.async ||
    releaseFunction.generator ||
    !isNodeOfType(releaseFunction.body, "BlockStatement") ||
    !doNodesCoverEveryPathFromFunctionEntry(releaseFunction, [releaseNode], context)
  ) {
    return false;
  }
  const releaseCall = isNodeOfType(releaseNode, "ChainExpression")
    ? releaseNode.expression
    : releaseNode;
  if (!isNodeOfType(releaseCall, "CallExpression")) return false;
  if (
    !doEventListenerCapturesMatch(usage.node.arguments?.[2], releaseCall.arguments?.[2], context)
  ) {
    return false;
  }
  const ownerFunction = findEnclosingFunction(releaseFunction);
  if (!ownerFunction || !isFunctionLike(ownerFunction)) return false;
  const triggerRegistrations: EsTreeNode[] = [];
  walkAst(ownerFunction.body, (child: EsTreeNode) => {
    if (child !== ownerFunction.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const registrationDetails = getCallRegistrationDetails(child, context);
    if (
      registrationDetails.registrationVerbName === "addEventListener" &&
      registrationDetails.receiverKey === usage.receiverKey &&
      resolveStableValue(child.arguments?.[1], context) === releaseFunction
    ) {
      triggerRegistrations.push(child);
    }
  });
  if (triggerRegistrations.some((triggerRegistration) => triggerRegistration === usage.node)) {
    return true;
  }
  return (
    doMatchingNodesCoverEveryPathAfterUsage(usage.node, triggerRegistrations, context) ||
    doMatchingNodesCoverEveryPathBeforeUsage(
      usage.node,
      triggerRegistrations,
      ownerFunction,
      context,
    )
  );
};

const isReleaseReachableForUsage = (
  releaseNode: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isNodeReachableWithinFunction(releaseNode, context)) return false;
  const releaseFunction = findEnclosingFunction(releaseNode);
  if (!releaseFunction) return true;
  if (releaseFunction === findEnclosingFunction(usage.node)) return true;
  if (isRetainedDisposerRefRelease(releaseNode, usage, context)) return true;
  const usageFunction = findEnclosingFunction(usage.node);
  if (
    usageFunction &&
    isFunctionLike(usageFunction) &&
    getAssignedReactRefSymbol(usageFunction, context) &&
    isCleanupFunctionReferencedByReturn(usageFunction, releaseFunction, context)
  ) {
    return isReactRefCallbackCleanupOwnedByEffect(usageFunction, releaseFunction, usage, context);
  }
  if (isSelfReleasingListenerRelease(releaseNode, releaseFunction, usage, context)) return true;
  if (
    usage.registrationVerbName === "addEventListener" &&
    isLocallyRegisteredEventHandlerFunction(releaseFunction, context)
  ) {
    return false;
  }
  return isPotentiallyReachableFunction(releaseFunction, context);
};

const fileContainsReleaseForUsage = (usage: SubscribeLikeUsage, context: RuleContext): boolean => {
  const anyNode = usage.node;
  let programNode: EsTreeNode = anyNode;
  while (programNode.parent) programNode = programNode.parent;
  let indexesByProgram = FILE_RELEASE_CALL_INDEX_CACHE.get(context);
  if (!indexesByProgram) {
    indexesByProgram = new WeakMap();
    FILE_RELEASE_CALL_INDEX_CACHE.set(context, indexesByProgram);
  }
  let releaseCallIndex = indexesByProgram.get(programNode);
  if (!releaseCallIndex) {
    const timerCleanupCallsByName = new Map<string, EsTreeNode[]>();
    const potentialNonTimerCalls: EsTreeNode[] = [];
    walkAst(programNode, (child: EsTreeNode) => {
      const callNode = isNodeOfType(child, "ChainExpression") ? child.expression : child;
      if (!isNodeOfType(callNode, "CallExpression")) return;
      const callee = isNodeOfType(callNode.callee, "ChainExpression")
        ? callNode.callee.expression
        : callNode.callee;
      const timerCleanupName = getNativeTimerCallee(
        callee,
        context.scopes,
        TIMER_CLEANUP_CALLEE_NAMES,
      )?.name;
      if (timerCleanupName !== undefined) {
        const namedCalls = timerCleanupCallsByName.get(timerCleanupName) ?? [];
        namedCalls.push(child);
        timerCleanupCallsByName.set(timerCleanupName, namedCalls);
      }
      if (isNodeOfType(callee, "Identifier")) {
        potentialNonTimerCalls.push(child);
      } else if (getReleaseVerbName(child)) {
        potentialNonTimerCalls.push(child);
      }
    });
    releaseCallIndex = { timerCleanupCallsByName, potentialNonTimerCalls };
    indexesByProgram.set(programNode, releaseCallIndex);
  }
  let candidates: ReadonlyArray<EsTreeNode>;
  if (usage.kind === "timer") {
    candidates = [...TIMER_CLEANUP_CALLEE_NAMES].flatMap(
      (cleanupName) => releaseCallIndex.timerCleanupCallsByName.get(cleanupName) ?? [],
    );
  } else {
    candidates = releaseCallIndex.potentialNonTimerCalls;
  }
  let didFindRelease = false;
  const inspectCandidate = (child: EsTreeNode): void | false => {
    if (didFindRelease) return false;
    if (
      doesReleaseCallMatchUsage(child, usage, context) &&
      isReleaseReachableForUsage(child, usage, context)
    ) {
      didFindRelease = true;
      return false;
    }
  };
  for (const candidate of candidates) {
    if (inspectCandidate(candidate) === false) break;
  }
  return didFindRelease;
};

const resolveMemoizedLocalFunction = (
  expression: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const resolvedExpression = resolveStableValue(expression, context);
  if (isFunctionLike(resolvedExpression)) return resolvedExpression;
  if (
    isNodeOfType(resolvedExpression, "Identifier") &&
    context.scopes.symbolFor(resolvedExpression)?.kind === "function"
  ) {
    return resolveExactLocalFunction(resolvedExpression, context.scopes);
  }
  if (
    !isNodeOfType(resolvedExpression, "CallExpression") ||
    !isReactApiCall(resolvedExpression, "useCallback", context.scopes)
  ) {
    return null;
  }
  return getEffectCallback(resolvedExpression, context.scopes);
};

const findRefOwnedHandlerStorage = (
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): RefOwnedHandlerStorage | null => {
  if (
    !isFunctionLike(retainedFunction) ||
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "addEventListener" ||
    usage.handlerKey === null ||
    !usage.receiverKey?.startsWith("global:") ||
    !usage.eventKey?.startsWith("literal:")
  ) {
    return null;
  }
  const usageStart = getRangeStart(usage.node);
  const functionCfg = context.cfg.cfgFor(retainedFunction);
  const usageBlock = functionCfg?.blockOf(usage.node);
  if (usageStart === null || !functionCfg || !usageBlock) return null;
  const matchingStorage: RefOwnedHandlerStorage[] = [];
  walkAst(retainedFunction.body, (child: EsTreeNode) => {
    if (child !== retainedFunction.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "AssignmentExpression") || child.operator !== "=") return;
    const assignmentStart = getRangeStart(child);
    const refCurrentExpression = stripParenExpression(child.left);
    if (
      assignmentStart === null ||
      assignmentStart >= usageStart ||
      functionCfg.blockOf(child) !== usageBlock ||
      !isNodeOfType(refCurrentExpression, "MemberExpression") ||
      !resolveReactRefSymbol(refCurrentExpression, context.scopes)
    ) {
      return;
    }
    const refCurrentKey = resolveExpressionKey(refCurrentExpression, context);
    const refKey = resolveExpressionKey(refCurrentExpression.object, context);
    const storedSession = stripParenExpression(child.right);
    if (!refCurrentKey || !refKey || !isNodeOfType(storedSession, "ObjectExpression")) return;
    const storedSessionProperties = storedSession.properties ?? [];
    if (storedSessionProperties.some((property) => !isNodeOfType(property, "Property"))) return;
    for (const property of storedSessionProperties) {
      if (!isNodeOfType(property, "Property")) continue;
      const propertyName = getStaticPropertyKeyName(property);
      if (propertyName && resolveExpressionKey(property.value, context) === usage.handlerKey) {
        const handlerKey = `${refCurrentKey}.${propertyName}`;
        matchingStorage.push({
          handlerKey,
          refCurrentKey,
          refKey,
          assignmentNode: child,
        });
      }
    }
  });
  return matchingStorage.length === 1 ? matchingStorage[0] : null;
};

const doMatchingNodesCoverEveryPathBeforeUsage = (
  usageNode: EsTreeNode,
  matchingNodes: ReadonlyArray<EsTreeNode>,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  const functionCfg = context.cfg.cfgFor(owner);
  const usageBlock = functionCfg?.blockOf(usageNode);
  const usageStart = getRangeStart(usageNode);
  if (!functionCfg || !usageBlock || usageStart === null) return false;
  const matchingBlocks = new Set(
    matchingNodes.flatMap((matchingNode) => {
      if (context.cfg.enclosingFunction(matchingNode) !== owner) return [];
      const matchingStart = getRangeStart(matchingNode);
      if (matchingStart === null || matchingStart >= usageStart) return [];
      const matchingBlock = functionCfg.blockOf(matchingNode);
      return matchingBlock ? [matchingBlock] : [];
    }),
  );
  if (matchingBlocks.size === 0) return false;
  if (matchingBlocks.has(usageBlock)) return true;
  const visitedBlocks = new Set([functionCfg.entry]);
  const pendingBlocks = [functionCfg.entry];
  while (pendingBlocks.length > 0) {
    const currentBlock = pendingBlocks.pop();
    if (!currentBlock) break;
    if (matchingBlocks.has(currentBlock)) continue;
    if (currentBlock === usageBlock) return false;
    for (const edge of currentBlock.successors) {
      if (visitedBlocks.has(edge.to)) continue;
      visitedBlocks.add(edge.to);
      pendingBlocks.push(edge.to);
    }
  }
  return true;
};

const retainedFunctionReleasesPreviousRefOwnedUsage = (
  retainedFunction: EsTreeNode,
  cleanupFunction: EsTreeNode,
  storageNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(retainedFunction)) return false;
  const retainedFunctionBody = retainedFunction.body;
  const cleanupCalls: EsTreeNode[] = [];
  walkAst(retainedFunctionBody, (child: EsTreeNode) => {
    if (child !== retainedFunctionBody && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "CallExpression") &&
      resolveMemoizedLocalFunction(child.callee, context) === cleanupFunction
    ) {
      cleanupCalls.push(child);
    }
  });
  return doMatchingNodesCoverEveryPathBeforeUsage(
    storageNode,
    cleanupCalls,
    retainedFunction,
    context,
  );
};

const isDirectRefOwnedRelease = (
  releaseNode: EsTreeNode,
  cleanupFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  storedHandlerKey: string,
  refCurrentKey: string,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(cleanupFunction)) return false;
  const releaseCall = isNodeOfType(releaseNode, "ChainExpression")
    ? releaseNode.expression
    : releaseNode;
  if (
    !isNodeOfType(releaseCall, "CallExpression") ||
    !isNodeOfType(releaseCall.callee, "MemberExpression") ||
    releaseCall.callee.computed ||
    !isNodeOfType(releaseCall.callee.property, "Identifier") ||
    releaseCall.callee.property.name !== "removeEventListener" ||
    !isNodeOfType(usage.node, "CallExpression") ||
    usage.node.arguments?.[2] !== undefined ||
    releaseCall.arguments?.[2] !== undefined
  ) {
    return false;
  }
  const releaseRoot = findTransparentExpressionRoot(releaseNode);
  const releaseStatement = releaseRoot.parent;
  const releaseBlock = releaseStatement?.parent;
  const releaseGuard = releaseBlock?.parent;
  const isDirectCleanupStatement = releaseBlock === cleanupFunction.body;
  const isRefPresenceGuardedStatement = Boolean(
    isNodeOfType(releaseBlock, "BlockStatement") &&
    isNodeOfType(releaseGuard, "IfStatement") &&
    releaseGuard.consequent === releaseBlock &&
    releaseGuard.alternate === null &&
    resolveExpressionKey(releaseGuard.test, context) === refCurrentKey,
  );
  if (
    !isNodeOfType(releaseStatement, "ExpressionStatement") ||
    !isNodeOfType(cleanupFunction.body, "BlockStatement") ||
    (!isDirectCleanupStatement && !isRefPresenceGuardedStatement)
  ) {
    return false;
  }
  return (
    usage.receiverKey !== null &&
    usage.receiverKey === resolveExpressionKey(releaseCall.callee.object, context) &&
    usage.eventKey !== null &&
    usage.eventKey === resolveExpressionKey(releaseCall.arguments?.[0], context) &&
    resolveExpressionKey(releaseCall.arguments?.[1], context) === storedHandlerKey
  );
};

const isRefPresenceGuardedEarlyReturn = (
  returnStatement: EsTreeNode,
  refCurrentKey: string,
  context: RuleContext,
): boolean => {
  const returnBranch = returnStatement.parent;
  const guardStatement = isNodeOfType(returnBranch, "BlockStatement")
    ? returnBranch.parent
    : returnBranch;
  const guardedConsequent = isNodeOfType(returnBranch, "BlockStatement")
    ? returnBranch
    : returnStatement;
  if (
    !isNodeOfType(guardStatement, "IfStatement") ||
    guardStatement.consequent !== guardedConsequent ||
    guardStatement.alternate !== null
  ) {
    return false;
  }
  const guardTest = stripParenExpression(guardStatement.test);
  return (
    isNodeOfType(guardTest, "UnaryExpression") &&
    guardTest.operator === "!" &&
    resolveExpressionKey(guardTest.argument, context) === refCurrentKey
  );
};

const hasUnprovenReturnBeforeRefOwnedRelease = (
  cleanupFunction: EsTreeNode,
  releaseNode: EsTreeNode,
  refCurrentKey: string,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(cleanupFunction)) return true;
  const releaseStart = getRangeStart(releaseNode);
  if (releaseStart === null) return true;
  let hasUnprovenEarlyReturn = false;
  walkAst(cleanupFunction.body, (child: EsTreeNode) => {
    if (hasUnprovenEarlyReturn) return false;
    if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "ReturnStatement")) return;
    const returnStart = getRangeStart(child);
    if (
      (returnStart === null || returnStart < releaseStart) &&
      !isRefPresenceGuardedEarlyReturn(child, refCurrentKey, context)
    ) {
      hasUnprovenEarlyReturn = true;
      return false;
    }
  });
  return hasUnprovenEarlyReturn;
};

const cleanupFunctionReleasesRefOwnedUsage = (
  cleanupFunction: EsTreeNode,
  componentFunction: EsTreeNode,
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(cleanupFunction) ||
    !isFunctionLike(componentFunction) ||
    cleanupFunction.async ||
    cleanupFunction.generator
  ) {
    return false;
  }
  const storage = findRefOwnedHandlerStorage(retainedFunction, usage, context);
  if (!storage) return false;
  if (
    !retainedFunctionReleasesPreviousRefOwnedUsage(
      retainedFunction,
      cleanupFunction,
      storage.assignmentNode,
      context,
    )
  ) {
    return false;
  }
  let releaseNode: EsTreeNode | null = null;
  walkAst(cleanupFunction.body, (child: EsTreeNode) => {
    if (releaseNode) return false;
    if (child !== cleanupFunction.body && isFunctionLike(child)) return false;
    if (
      isDirectRefOwnedRelease(
        child,
        cleanupFunction,
        usage,
        storage.handlerKey,
        storage.refCurrentKey,
        context,
      )
    ) {
      releaseNode = child;
      return false;
    }
  });
  if (!releaseNode) return false;
  if (
    hasUnprovenReturnBeforeRefOwnedRelease(
      cleanupFunction,
      releaseNode,
      storage.refCurrentKey,
      context,
    )
  ) {
    return false;
  }
  let hasUnsafeRefWrite = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (hasUnsafeRefWrite) return false;
    if (isNodeOfType(child, "UnaryExpression") && child.operator === "delete") {
      const deleteTarget = stripParenExpression(child.argument);
      if (
        resolveExpressionKey(deleteTarget, context) === storage.handlerKey ||
        (isNodeOfType(deleteTarget, "MemberExpression") &&
          resolveExpressionKey(deleteTarget.object, context) === storage.refCurrentKey)
      ) {
        hasUnsafeRefWrite = true;
        return false;
      }
      return;
    }
    if (isNodeOfType(child, "CallExpression")) {
      const doesCallReceiveOwnedRef = (child.arguments ?? []).some((argumentNode) => {
        const argumentKey = resolveExpressionKey(argumentNode, context);
        return (
          argumentKey !== null &&
          (argumentKey === storage.refKey || argumentKey === storage.refCurrentKey)
        );
      });
      if (doesCallReceiveOwnedRef) {
        hasUnsafeRefWrite = true;
        return false;
      }
      return;
    }
    if (!isNodeOfType(child, "AssignmentExpression")) return;
    const assignmentTarget = stripParenExpression(child.left);
    if (
      isNodeOfType(assignmentTarget, "MemberExpression") &&
      assignmentTarget.computed &&
      resolveExpressionKey(assignmentTarget.object, context) === storage.refCurrentKey
    ) {
      hasUnsafeRefWrite = true;
      return false;
    }
    const assignedKey = resolveExpressionKey(child.left, context);
    if (assignedKey === storage.handlerKey) {
      hasUnsafeRefWrite = true;
      return false;
    }
    if (assignedKey !== storage.refCurrentKey) return;
    const assignedValue = stripParenExpression(child.right);
    if (
      isNodeOfType(assignedValue, "Literal") &&
      assignedValue.value === null &&
      findEnclosingFunction(child) === cleanupFunction
    ) {
      return;
    }
    const assignedSession = isNodeOfType(assignedValue, "ObjectExpression") ? assignedValue : null;
    const assignedSessionProperties = assignedSession?.properties ?? [];
    const storesMatchingHandler =
      assignedSessionProperties.every((property) => isNodeOfType(property, "Property")) &&
      assignedSessionProperties.some(
        (property) =>
          isNodeOfType(property, "Property") &&
          `${storage.refCurrentKey}.${getStaticPropertyKeyName(property) ?? ""}` ===
            storage.handlerKey &&
          resolveExpressionKey(property.value, context) === usage.handlerKey,
      );
    if (findEnclosingFunction(child) !== retainedFunction || !storesMatchingHandler) {
      hasUnsafeRefWrite = true;
      return false;
    }
  });
  return !hasUnsafeRefWrite;
};

const effectReturnsRefOwnedCleanup = (
  effectCallback: EsTreeNode,
  componentFunction: EsTreeNode,
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const matchesReturnedCleanup = (returnedValue: EsTreeNode): boolean => {
    const cleanupFunction = resolveMemoizedLocalFunction(returnedValue, context);
    return Boolean(
      cleanupFunction &&
      cleanupFunctionReleasesRefOwnedUsage(
        cleanupFunction,
        componentFunction,
        retainedFunction,
        usage,
        context,
      ),
    );
  };
  if (!isFunctionLike(effectCallback)) return false;
  if (!isNodeOfType(effectCallback.body, "BlockStatement")) {
    return matchesReturnedCleanup(stripParenExpression(effectCallback.body));
  }
  const matchingReturns: EsTreeNode[] = [];
  walkInsideStatementBlocks(effectCallback.body, (child: EsTreeNode) => {
    if (
      isNodeOfType(child, "ReturnStatement") &&
      child.argument &&
      matchesReturnedCleanup(stripParenExpression(child.argument))
    ) {
      matchingReturns.push(child);
    }
  });
  return doNodesCoverEveryPathFromFunctionEntry(effectCallback, matchingReturns, context);
};

const isRetainedFunctionExclusivelyEffectInvoked = (
  retainedFunction: EsTreeNode,
  effectCalls: ReadonlyArray<EsTreeNodeOfType<"CallExpression">>,
  context: RuleContext,
): boolean => {
  const bindingIdentifier = getFunctionBindingIdentifier(retainedFunction);
  const retainedSymbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  if (!retainedSymbol || retainedSymbol.references.length === 0) return false;
  const effectCallSet = new Set(effectCalls);
  const effectCallbacks = new Set(
    effectCalls.flatMap((effectCall) => {
      const callback = getCleanupEffectCallback(effectCall, context);
      return callback && isFunctionLike(callback) ? [callback] : [];
    }),
  );
  return retainedSymbol.references.every((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const callNode = referenceRoot.parent;
    const callOwnerFunction = isNodeOfType(callNode, "CallExpression")
      ? findEnclosingFunction(callNode)
      : null;
    if (
      isNodeOfType(callNode, "CallExpression") &&
      callNode.callee === referenceRoot &&
      callOwnerFunction &&
      isFunctionLike(callOwnerFunction) &&
      effectCallbacks.has(callOwnerFunction)
    ) {
      return true;
    }
    const dependencyArray = referenceRoot.parent;
    const effectCall = dependencyArray?.parent;
    return Boolean(
      isNodeOfType(dependencyArray, "ArrayExpression") &&
      isNodeOfType(effectCall, "CallExpression") &&
      effectCall.arguments?.[1] === dependencyArray &&
      effectCallSet.has(effectCall),
    );
  });
};

const isInvocationOwnerActivatedAfterOneShotTimer = (
  invocationOwner: EsTreeNode,
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(invocationOwner) || !isNodeOfType(usage.node, "CallExpression")) return false;
  const timerCallbackArgument = usage.node.arguments?.[0];
  const timerCallbackExpression =
    timerCallbackArgument && isAstNode(timerCallbackArgument)
      ? stripParenExpression(timerCallbackArgument)
      : null;
  const timerCallback = timerCallbackExpression
    ? isFunctionLike(timerCallbackExpression)
      ? timerCallbackExpression
      : resolveStableValue(timerCallbackExpression, context)
    : null;
  if (!timerCallback || !isFunctionLike(timerCallback)) return false;
  const isFunctionActivatedAfterTimer = (
    functionNode: EsTreeNode,
    visitedFunctions: ReadonlySet<EsTreeNode> = new Set(),
  ): boolean => {
    if (!isFunctionLike(functionNode) || visitedFunctions.has(functionNode)) return false;
    const nextVisitedFunctions = new Set(visitedFunctions);
    nextVisitedFunctions.add(functionNode);
    const directRegistration = functionNode.parent;
    if (
      isNodeOfType(directRegistration, "CallExpression") &&
      directRegistration.arguments.some((argument) => argument === functionNode) &&
      !isReactApiCall(directRegistration, "useCallback", context.scopes)
    ) {
      if (
        isAstDescendant(directRegistration, timerCallback) ||
        hasExecutionBoundaryNotSharedWithUsage(directRegistration, usage.node, retainedFunction)
      ) {
        return true;
      }
      const registrationOwner = findEnclosingFunction(directRegistration);
      return Boolean(
        registrationOwner &&
        registrationOwner !== retainedFunction &&
        isFunctionActivatedAfterTimer(registrationOwner, nextVisitedFunctions),
      );
    }
    const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
    const functionSymbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
    if (!functionSymbol || functionSymbol.references.length === 0) return false;
    const executableReferences = functionSymbol.references.filter((reference) => {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const dependencyArray = referenceRoot.parent;
      const hookCall = dependencyArray?.parent;
      return !(
        isNodeOfType(dependencyArray, "ArrayExpression") &&
        isNodeOfType(hookCall, "CallExpression") &&
        hookCall.arguments?.[1] === dependencyArray
      );
    });
    return (
      executableReferences.length > 0 &&
      executableReferences.every((reference) => {
        const referenceRoot = findTransparentExpressionRoot(reference.identifier);
        const callExpression = referenceRoot.parent;
        if (
          !isNodeOfType(callExpression, "CallExpression") ||
          callExpression.callee !== referenceRoot
        ) {
          return false;
        }
        if (
          isAstDescendant(callExpression, timerCallback) ||
          hasExecutionBoundaryNotSharedWithUsage(callExpression, usage.node, retainedFunction)
        ) {
          return true;
        }
        const callOwner = findEnclosingFunction(callExpression);
        return Boolean(
          callOwner &&
          callOwner !== retainedFunction &&
          isFunctionActivatedAfterTimer(callOwner, nextVisitedFunctions),
        );
      })
    );
  };
  if (isFunctionActivatedAfterTimer(invocationOwner)) return true;
  const directRegistration = invocationOwner.parent;
  let registrations: EsTreeNodeOfType<"CallExpression">[] = [];
  if (
    isNodeOfType(directRegistration, "CallExpression") &&
    directRegistration.arguments.some((argument) => argument === invocationOwner) &&
    !isReactApiCall(directRegistration, "useCallback", context.scopes)
  ) {
    registrations = [directRegistration];
  } else {
    const bindingIdentifier = getFunctionBindingIdentifier(invocationOwner);
    const invocationOwnerSymbol = bindingIdentifier
      ? context.scopes.symbolFor(bindingIdentifier)
      : null;
    if (!invocationOwnerSymbol || invocationOwnerSymbol.references.length === 0) return false;
    for (const reference of invocationOwnerSymbol.references) {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const registration = referenceRoot.parent;
      if (
        !isNodeOfType(registration, "CallExpression") ||
        !registration.arguments.some((argument) => argument === referenceRoot)
      ) {
        return false;
      }
      registrations.push(registration);
    }
  }
  return (
    registrations.length > 0 &&
    registrations.every((registration) => {
      if (
        isAstDescendant(registration, timerCallback) ||
        hasExecutionBoundaryNotSharedWithUsage(registration, usage.node, retainedFunction)
      ) {
        return true;
      }
      const registrationOwner = findEnclosingFunction(registration);
      return Boolean(
        registrationOwner &&
        registrationOwner !== retainedFunction &&
        isFunctionActivatedAfterTimer(registrationOwner),
      );
    })
  );
};

const isOneTimeEffectInvocation = (
  invocation: EsTreeNode,
  invocationOwner: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(invocationOwner)) return false;
  const invocationOwnerCall = invocationOwner.parent;
  if (
    !isNodeOfType(invocationOwnerCall, "CallExpression") ||
    getEffectCallback(invocationOwnerCall) !== invocationOwner ||
    !isCleanupEffectHookCall(invocationOwnerCall, context)
  ) {
    return false;
  }
  let initialSentinelGuard: EsTreeNode | null = invocation.parent ?? null;
  while (initialSentinelGuard && initialSentinelGuard !== invocationOwner) {
    if (
      isNodeOfType(initialSentinelGuard, "IfStatement") &&
      isAstDescendant(invocation, initialSentinelGuard.consequent)
    ) {
      const stableTest =
        resolveStableValue(stripParenExpression(initialSentinelGuard.test), context) ??
        stripParenExpression(initialSentinelGuard.test);
      if (
        isNodeOfType(stableTest, "BinaryExpression") &&
        (stableTest.operator === "===" || stableTest.operator === "==")
      ) {
        const leftRefSymbol = resolveReactRefCurrentReceiverSymbol(stableTest.left, context);
        const rightRefSymbol = resolveReactRefCurrentReceiverSymbol(stableTest.right, context);
        const sentinelRefSymbol = leftRefSymbol ?? rightRefSymbol;
        const sentinelExpression = leftRefSymbol
          ? stripParenExpression(stableTest.right)
          : stripParenExpression(stableTest.left);
        const isUndefinedSentinel =
          isNodeOfType(sentinelExpression, "Identifier") &&
          sentinelExpression.name === "undefined" &&
          context.scopes.isGlobalReference(sentinelExpression);
        const sentinelInitializer = sentinelRefSymbol?.initializer
          ? stripParenExpression(sentinelRefSymbol.initializer)
          : null;
        const initialValue =
          isNodeOfType(sentinelInitializer, "CallExpression") &&
          sentinelInitializer.arguments[0] &&
          isAstNode(sentinelInitializer.arguments[0])
            ? stripParenExpression(sentinelInitializer.arguments[0])
            : null;
        if (
          sentinelRefSymbol &&
          !(leftRefSymbol && rightRefSymbol) &&
          isUndefinedSentinel &&
          initialValue &&
          isNodeOfType(initialValue, "Identifier") &&
          initialValue.name === "undefined" &&
          context.scopes.isGlobalReference(initialValue)
        ) {
          const sentinelAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
          walkAst(invocationOwner.body, (child: EsTreeNode) => {
            if (
              isNodeOfType(child, "AssignmentExpression") &&
              child.operator === "=" &&
              resolveReactRefCurrentReceiverSymbol(child.left, context)?.id === sentinelRefSymbol.id
            ) {
              sentinelAssignments.push(child);
            }
          });
          const nonSentinelAssignments = sentinelAssignments.filter((assignment) => {
            const assignedValue = stripParenExpression(assignment.right);
            return !(
              isNodeOfType(assignedValue, "Identifier") &&
              assignedValue.name === "undefined" &&
              context.scopes.isGlobalReference(assignedValue)
            );
          });
          let hasMatchingArrayGuard = false;
          let invocationAncestor: EsTreeNode | null = invocation.parent ?? null;
          const assignedIdentifiers = new Set(
            nonSentinelAssignments.flatMap((assignment) => {
              const assignedValue = stripParenExpression(assignment.right);
              return isNodeOfType(assignedValue, "Identifier") ? [assignedValue.name] : [];
            }),
          );
          const isMatchingArrayGuardTest = (testExpression: EsTreeNode): boolean => {
            const test = stripParenExpression(testExpression);
            if (isNodeOfType(test, "LogicalExpression") && test.operator === "&&") {
              return isMatchingArrayGuardTest(test.left) || isMatchingArrayGuardTest(test.right);
            }
            if (!isNodeOfType(test, "CallExpression") || getCalleeName(test) !== "isArray") {
              return false;
            }
            const guardedValue = test.arguments[0];
            if (!guardedValue || !isAstNode(guardedValue)) return false;
            const unwrappedGuardedValue = stripParenExpression(guardedValue);
            return (
              isNodeOfType(unwrappedGuardedValue, "Identifier") &&
              assignedIdentifiers.has(unwrappedGuardedValue.name)
            );
          };
          while (invocationAncestor && invocationAncestor !== initialSentinelGuard) {
            if (
              isNodeOfType(invocationAncestor, "IfStatement") &&
              isAstDescendant(invocation, invocationAncestor.consequent) &&
              isMatchingArrayGuardTest(invocationAncestor.test)
            ) {
              hasMatchingArrayGuard = true;
              break;
            }
            invocationAncestor = invocationAncestor.parent ?? null;
          }
          if (
            hasMatchingArrayGuard &&
            doMatchingNodesCoverEveryPathBeforeUsage(
              invocation,
              nonSentinelAssignments,
              invocationOwner,
              context,
            ) &&
            sentinelAssignments.length === nonSentinelAssignments.length
          ) {
            return true;
          }
        }
      }
    }
    initialSentinelGuard = initialSentinelGuard.parent ?? null;
  }
  let guardCandidate: EsTreeNode | null = invocation.parent ?? null;
  let guardStatement: EsTreeNodeOfType<"IfStatement"> | null = null;
  let guardRefSymbol: SymbolDescriptor | null = null;
  let activeGuardValue: boolean | null = null;
  while (guardCandidate && guardCandidate !== invocationOwner) {
    if (
      isNodeOfType(guardCandidate, "IfStatement") &&
      isAstDescendant(invocation, guardCandidate.consequent)
    ) {
      const candidateTest = stripParenExpression(guardCandidate.test);
      const candidateRequiresFalse =
        isNodeOfType(candidateTest, "UnaryExpression") && candidateTest.operator === "!";
      const candidateRefSymbol = resolveReactRefCurrentReceiverSymbol(
        candidateRequiresFalse ? candidateTest.argument : candidateTest,
        context,
      );
      const candidateInitializer = candidateRefSymbol?.initializer
        ? stripParenExpression(candidateRefSymbol.initializer)
        : null;
      const candidateInitialValue =
        isNodeOfType(candidateInitializer, "CallExpression") && candidateInitializer.arguments[0]
          ? readStaticBoolean(stripParenExpression(candidateInitializer.arguments[0]))
          : null;
      const candidateActiveValue = !candidateRequiresFalse;
      if (candidateRefSymbol && candidateInitialValue === candidateActiveValue) {
        guardStatement = guardCandidate;
        guardRefSymbol = candidateRefSymbol;
        activeGuardValue = candidateActiveValue;
        break;
      }
    }
    guardCandidate = guardCandidate.parent ?? null;
  }
  if (!guardStatement || !guardRefSymbol || activeGuardValue === null) {
    return false;
  }
  const componentFunction = findEnclosingFunction(guardRefSymbol.declarationNode);
  if (!componentFunction || !isFunctionLike(componentFunction)) {
    return false;
  }
  const guardAssignments: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  let hasUnsupportedGuardWrite = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (hasUnsupportedGuardWrite) return false;
    if (
      isNodeOfType(child, "UpdateExpression") &&
      resolveReactRefCurrentReceiverSymbol(child.argument, context)?.id === guardRefSymbol.id
    ) {
      hasUnsupportedGuardWrite = true;
      return false;
    }
    if (
      !isNodeOfType(child, "AssignmentExpression") ||
      resolveReactRefCurrentReceiverSymbol(child.left, context)?.id !== guardRefSymbol.id
    ) {
      return;
    }
    if (child.operator !== "=" || readStaticBoolean(stripParenExpression(child.right)) === null) {
      hasUnsupportedGuardWrite = true;
      return false;
    }
    guardAssignments.push(child);
  });
  if (hasUnsupportedGuardWrite) return false;
  const disablingAssignments = guardAssignments.filter(
    (assignment) => readStaticBoolean(stripParenExpression(assignment.right)) === !activeGuardValue,
  );
  if (
    !doMatchingNodesCoverEveryPathBeforeUsage(
      invocation,
      disablingAssignments,
      invocationOwner,
      context,
    )
  ) {
    return false;
  }
  const hasSafeAssignments = guardAssignments.every((assignment) => {
    if (readStaticBoolean(stripParenExpression(assignment.right)) === !activeGuardValue)
      return true;
    const cleanupFunction = findEnclosingFunction(assignment);
    if (!cleanupFunction || !isFunctionLike(cleanupFunction)) return false;
    const cleanupReturn = cleanupFunction.parent;
    if (
      !isNodeOfType(cleanupReturn, "ReturnStatement") ||
      cleanupReturn.argument !== cleanupFunction
    ) {
      return false;
    }
    const effectCallback = findEnclosingFunction(cleanupReturn);
    return Boolean(
      effectCallback &&
      isFunctionLike(effectCallback) &&
      callbackReturnsCleanupForUsage(effectCallback, usage, context),
    );
  });
  return hasSafeAssignments;
};

const isRetainedTimerInvocationProtected = (
  invocation: EsTreeNodeOfType<"CallExpression">,
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const invocationOwner = findEnclosingFunction(invocation);
  if (!invocationOwner || !isFunctionLike(invocationOwner)) return false;
  const timerCallbackArgument = isNodeOfType(usage.node, "CallExpression")
    ? usage.node.arguments?.[0]
    : null;
  const timerCallbackExpression =
    timerCallbackArgument && isAstNode(timerCallbackArgument)
      ? stripParenExpression(timerCallbackArgument)
      : null;
  const timerCallback = timerCallbackExpression
    ? isFunctionLike(timerCallbackExpression)
      ? timerCallbackExpression
      : resolveExactLocalFunction(timerCallbackExpression, context.scopes)
    : null;
  if (timerCallback && invocationOwner === timerCallback) return true;
  if (timerCallback) {
    const invocationOwnerBinding = getFunctionBindingIdentifier(invocationOwner);
    const invocationOwnerSymbol = invocationOwnerBinding
      ? context.scopes.symbolFor(invocationOwnerBinding)
      : null;
    const executableReferences = invocationOwnerSymbol?.references.filter((reference) => {
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const dependencyArray = referenceRoot.parent;
      const hookCall = dependencyArray?.parent;
      return !(
        isNodeOfType(dependencyArray, "ArrayExpression") &&
        isNodeOfType(hookCall, "CallExpression") &&
        hookCall.arguments?.[1] === dependencyArray
      );
    });
    if (
      executableReferences &&
      executableReferences.length > 0 &&
      executableReferences.every((reference) => {
        const referenceRoot = findTransparentExpressionRoot(reference.identifier);
        const registration = referenceRoot.parent;
        return Boolean(
          isNodeOfType(registration, "CallExpression") &&
          registration.arguments.some((argument) => argument === referenceRoot) &&
          (isAstDescendant(registration, timerCallback) ||
            hasExecutionBoundaryNotSharedWithUsage(registration, usage.node, retainedFunction)),
        );
      })
    ) {
      return true;
    }
    const factoryFunction = findEnclosingFunction(invocationOwner);
    if (
      factoryFunction &&
      factoryFunction !== retainedFunction &&
      isFunctionLike(factoryFunction) &&
      !isNodeOfType(factoryFunction.body, "BlockStatement") &&
      stripParenExpression(factoryFunction.body) === invocationOwner
    ) {
      const factoryBinding = getFunctionBindingIdentifier(factoryFunction);
      const factorySymbol = factoryBinding ? context.scopes.symbolFor(factoryBinding) : null;
      const factoryReferences = factorySymbol?.references ?? [];
      if (
        factoryReferences.length > 0 &&
        factoryReferences.every((reference) => {
          const referenceRoot = findTransparentExpressionRoot(reference.identifier);
          const factoryCall = referenceRoot.parent;
          const registration = factoryCall?.parent;
          const registrationOwner = registration ? findEnclosingFunction(registration) : null;
          return Boolean(
            isNodeOfType(factoryCall, "CallExpression") &&
            factoryCall.callee === referenceRoot &&
            isNodeOfType(registration, "CallExpression") &&
            registration.arguments.some((argument) => argument === factoryCall) &&
            (isAstDescendant(registration, timerCallback) ||
              hasExecutionBoundaryNotSharedWithUsage(registration, usage.node, retainedFunction) ||
              (registrationOwner &&
                isInvocationOwnerActivatedAfterOneShotTimer(
                  registrationOwner,
                  retainedFunction,
                  usage,
                  context,
                ))),
          );
        })
      ) {
        return true;
      }
    }
  }
  if (
    isRetainedFunctionStoredInRefSafely(
      invocationOwner,
      invocationOwner,
      retainedFunction,
      usage,
      context,
    )
  ) {
    return true;
  }
  if (
    isInvocationOwnerActivatedAfterOneShotTimer(
      invocationOwner,
      retainedFunction,
      usage,
      context,
    ) ||
    isOneTimeEffectInvocation(invocation, invocationOwner, usage, context)
  ) {
    return true;
  }
  const invocationUsage = { ...usage, node: invocation };
  if (hasLiveHandleOverwriteProtection(invocationOwner, invocationUsage, context)) return true;
  const invocationOwnerParent = invocationOwner.parent;
  return Boolean(
    isNodeOfType(invocationOwnerParent, "CallExpression") &&
    getEffectCallback(invocationOwnerParent) === invocationOwner &&
    isCleanupEffectHookCall(invocationOwnerParent, context) &&
    callbackReturnsCleanupForUsage(invocationOwner, usage, context),
  );
};

const isRetainedFunctionStoredInRefSafely = (
  referenceRoot: EsTreeNode,
  storedFunction: EsTreeNode,
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const storageAssignment = referenceRoot.parent;
  if (
    !isNodeOfType(storageAssignment, "AssignmentExpression") ||
    storageAssignment.operator !== "=" ||
    storageAssignment.right !== referenceRoot ||
    !hasReactRefCurrentReceiver(storageAssignment.left, context)
  ) {
    return false;
  }
  const storageKey = resolveExpressionKey(storageAssignment.left, context);
  const componentFunction = findEnclosingFunction(storedFunction);
  if (!storageKey || !componentFunction || !isFunctionLike(componentFunction)) return false;
  let hasStoredInvocation = false;
  let hasUnsafeReference = false;
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (hasUnsafeReference) return false;
    if (
      !isNodeOfType(child, "MemberExpression") ||
      resolveExpressionKey(child, context) !== storageKey
    ) {
      return;
    }
    const expressionRoot = findTransparentExpressionRoot(child);
    const expressionParent = expressionRoot.parent;
    if (
      isNodeOfType(expressionParent, "AssignmentExpression") &&
      expressionParent.left === expressionRoot
    ) {
      const assignedFunction = resolveMemoizedLocalFunction(expressionParent.right, context);
      if (assignedFunction !== storedFunction) {
        hasUnsafeReference = true;
        return false;
      }
      return;
    }
    if (isNodeOfType(expressionParent, "IfStatement") && expressionParent.test === expressionRoot) {
      let hasGuardedStoredInvocation = false;
      walkAst(expressionParent.consequent, (guardedChild: EsTreeNode) => {
        if (
          isNodeOfType(guardedChild, "CallExpression") &&
          resolveExpressionKey(stripParenExpression(guardedChild.callee), context) === storageKey
        ) {
          hasGuardedStoredInvocation = true;
          return false;
        }
      });
      if (hasGuardedStoredInvocation) return;
    }
    if (
      isNodeOfType(expressionParent, "CallExpression") &&
      expressionParent.callee === expressionRoot &&
      isRetainedTimerInvocationProtected(expressionParent, retainedFunction, usage, context)
    ) {
      hasStoredInvocation = true;
      return;
    }
    hasUnsafeReference = true;
    return false;
  });
  return hasStoredInvocation && !hasUnsafeReference;
};

const areRetainedTimerInvocationsProtected = (
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const bindingIdentifier = getFunctionBindingIdentifier(retainedFunction);
  const retainedSymbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  if (!retainedSymbol || retainedSymbol.references.length === 0) {
    return isRetainedFunctionStoredInRefSafely(
      retainedFunction,
      retainedFunction,
      retainedFunction,
      usage,
      context,
    );
  }
  return retainedSymbol.references.every((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const callExpression = referenceRoot.parent;
    if (isNodeOfType(callExpression, "CallExpression") && callExpression.callee === referenceRoot) {
      const callOwner = findEnclosingFunction(callExpression);
      const isActivatedAfterTimer = Boolean(
        callOwner &&
        isInvocationOwnerActivatedAfterOneShotTimer(callOwner, retainedFunction, usage, context),
      );
      const hasInvocationProtection = isRetainedTimerInvocationProtected(
        callExpression,
        retainedFunction,
        usage,
        context,
      );
      return isActivatedAfterTimer || hasInvocationProtection;
    }
    const dependencyArray = referenceRoot.parent;
    const effectCall = dependencyArray?.parent;
    if (
      isNodeOfType(dependencyArray, "ArrayExpression") &&
      isNodeOfType(effectCall, "CallExpression") &&
      effectCall.arguments?.[1] === dependencyArray
    ) {
      return true;
    }
    return isRetainedFunctionStoredInRefSafely(
      referenceRoot,
      retainedFunction,
      retainedFunction,
      usage,
      context,
    );
  });
};

const isNativeEventSourceSetupStatement = (
  statement: EsTreeNode,
  source: SymbolDescriptor,
  context: RuleContext,
): boolean => {
  const hasNoEventSourceAlias = (handler: EsTreeNode): boolean =>
    isNodeOfType(handler, "ArrowFunctionExpression") &&
    handler.params.every((parameter) => {
      if (!isNodeOfType(parameter, "Identifier")) return false;
      const binding = context.scopes.symbolFor(parameter);
      return Boolean(
        binding &&
        hasCompleteSymbolReferences(binding, context.scopes.rootScope.node, context.scopes) &&
        binding.references.every(({ identifier }) => {
          const member = identifier.parent;
          return (
            isNodeOfType(member, "MemberExpression") &&
            member.object === identifier &&
            !member.computed &&
            getStaticPropertyKeyName(member) === "data" &&
            !isWithinAssignmentTarget(member)
          );
        }),
      );
    });
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const expression = stripParenExpression(statement.expression);
  if (isNodeOfType(expression, "AssignmentExpression") && expression.operator === "=") {
    const member = expression.left;
    return (
      isNodeOfType(member, "MemberExpression") &&
      !member.computed &&
      context.scopes.symbolFor(member.object) === source &&
      ["onopen", "onmessage", "onerror"].includes(getStaticPropertyKeyName(member) ?? "") &&
      hasNoEventSourceAlias(expression.right)
    );
  }
  if (!isNodeOfType(expression, "CallExpression") || expression.optional) return false;
  const callee = stripParenExpression(expression.callee);
  const event = expression.arguments[0];
  const handler = expression.arguments[1];
  return (
    isNodeOfType(callee, "MemberExpression") &&
    !callee.computed &&
    !callee.optional &&
    context.scopes.symbolFor(callee.object) === source &&
    getStaticPropertyKeyName(callee) === "addEventListener" &&
    expression.arguments.length === 2 &&
    isNodeOfType(event, "Literal") &&
    typeof event.value === "string" &&
    hasNoEventSourceAlias(handler)
  );
};

const isEffectOwnedEventSourceCleanup = (
  effectCallback: EsTreeNode,
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const program = scopes.rootScope.node;
  const construction = usage.node;
  if (
    usage.kind !== "socket" ||
    !isSocketConstruction(construction) ||
    !isNodeOfType(construction.callee, "Identifier") ||
    construction.callee.name !== "EventSource" ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      construction.callee,
      "EventSource",
      scopes,
      undefined,
      true,
    ) ||
    !isFunctionLike(retainedFunction) ||
    retainedFunction.async ||
    retainedFunction.generator ||
    !isNodeOfType(retainedFunction.body, "BlockStatement") ||
    !isFunctionLike(effectCallback) ||
    effectCallback.async ||
    effectCallback.generator ||
    !isNodeOfType(effectCallback.body, "BlockStatement")
  ) {
    return false;
  }

  const effectCall = effectCallback.parent;
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    effectCall.arguments[0] !== effectCallback ||
    effectCall.arguments.length !== 2 ||
    !isReactApiCall(effectCall, "useEffect", scopes) ||
    effectCallback.body.body.length !== 2
  ) {
    return false;
  }
  const [invokeStatement, cleanupReturn] = effectCallback.body.body;
  if (
    !isNodeOfType(invokeStatement, "ExpressionStatement") ||
    !isNodeOfType(cleanupReturn, "ReturnStatement")
  )
    return false;
  const invoke = stripParenExpression(invokeStatement.expression);
  const cleanup = cleanupReturn.argument;
  const binding = getFunctionBindingIdentifier(retainedFunction);
  const connect = binding ? scopes.symbolFor(binding) : null;
  const dependencies = effectCall.arguments[1];
  if (
    !isNodeOfType(invoke, "CallExpression") ||
    invoke.optional ||
    invoke.arguments.length !== 0 ||
    !connect ||
    !getDirectUnreassignedInitializer(connect) ||
    resolveMemoizedLocalFunction(invoke.callee, context) !== retainedFunction ||
    !hasCompleteSymbolReferences(connect, program, scopes) ||
    !isNodeOfType(dependencies, "ArrayExpression") ||
    dependencies.elements.length !== 1 ||
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.length !== 0
  ) {
    return false;
  }
  const directCalls = connect.references.filter(
    ({ identifier }) => findDirectCallForReference(identifier) === invoke,
  );
  if (
    connect.references.length !== 2 ||
    directCalls.length !== 1 ||
    !connect.references.every(
      ({ identifier }) =>
        identifier === directCalls[0].identifier ||
        dependencies.elements.some((element) => element === identifier),
    )
  )
    return false;

  let stockTargetPrototype = true;
  walkAst(program, (node) => {
    if (!stockTargetPrototype) return false;
    if (
      isNodeOfType(node, "CallExpression") &&
      isNodeOfType(node.callee, "Identifier") &&
      node.callee.name === "eval" &&
      scopes.isGlobalReference(node.callee)
    ) {
      stockTargetPrototype = false;
      return false;
    }
    if (!isNodeOfType(node, "Identifier") && !isNodeOfType(node, "MemberExpression")) return;
    const namespace = ["EventSource", "EventTarget"].find((name) =>
      isProvenGlobalNamespaceReference(node, name, scopes),
    );
    if (!namespace) return;
    const reference = findTransparentExpressionRoot(node);
    const parent = reference.parent;
    const accessesPrototype =
      isNodeOfType(parent, "MemberExpression") &&
      parent.object === reference &&
      (getStaticPropertyKeyName(parent) === "prototype" ||
        (parent.computed && getStaticPropertyKeyName(parent) === null));
    const destructuresNamespace =
      isNodeOfType(parent, "VariableDeclarator") &&
      parent.init === reference &&
      !isNodeOfType(parent.id, "Identifier");
    const passesNamespaceToConstructor =
      isNodeOfType(parent, "NewExpression") && parent.callee !== reference;
    if (
      accessesPrototype ||
      destructuresNamespace ||
      passesNamespaceToConstructor ||
      (namespace === "EventTarget" &&
        !isProvenUnmodifiedGlobalNamespaceReference(node, namespace, scopes, undefined, true))
    ) {
      stockTargetPrototype = false;
      return false;
    }
  });
  if (!stockTargetPrototype) return false;
  const resource = construction.parent;
  if (
    !isNodeOfType(resource, "VariableDeclarator") ||
    resource.init !== construction ||
    !isNodeOfType(resource.id, "Identifier") ||
    !isNodeOfType(resource.parent, "VariableDeclaration") ||
    resource.parent.kind !== "const" ||
    resource.parent.declarations.length !== 1 ||
    resource.parent.parent !== retainedFunction.body
  ) {
    return false;
  }
  const source = scopes.symbolFor(resource.id);
  const storage = findRetainedResourceStorage(construction, context);
  const store = storage?.anchor;
  if (
    !source ||
    !storage ||
    !isNodeOfType(store, "AssignmentExpression") ||
    !isNodeOfType(store.left, "MemberExpression") ||
    store.left.computed ||
    !isNodeOfType(store.left.object, "Identifier") ||
    !isNodeOfType(store.right, "Identifier") ||
    scopes.symbolFor(store.right) !== source ||
    !hasCompleteSymbolReferences(source, program, scopes)
  ) {
    return false;
  }
  const statements = retainedFunction.body.body;
  const declarationIndex = statements.findIndex((statement) => statement === resource.parent);
  const setup = statements.slice(declarationIndex + 2);
  if (
    declarationIndex < 0 ||
    statements[declarationIndex + 1] !== store.parent ||
    !setup.every((statement) => isNativeEventSourceSetupStatement(statement, source, context))
  ) {
    return false;
  }

  const storeReceiver = store.left.object;
  const slot = store.left;
  const ref = resolveReactRefSymbol(slot, scopes);
  const init = ref ? getDirectUnreassignedInitializer(ref) : null;
  const cleanupBody = cleanup.body;
  const firstCleanup =
    isNodeOfType(cleanupBody, "BlockStatement") && cleanupBody.body.length === 1
      ? cleanupBody.body[0]
      : cleanupBody;
  const releaseExpression = isNodeOfType(firstCleanup, "ExpressionStatement")
    ? firstCleanup.expression
    : firstCleanup;
  const release = isNodeOfType(releaseExpression, "ChainExpression")
    ? releaseExpression.expression
    : stripParenExpression(releaseExpression);
  const close = isNodeOfType(release, "CallExpression") ? release.callee : null;
  const receiver = isNodeOfType(close, "MemberExpression") ? close.object : null;
  if (
    !ref ||
    findEnclosingFunction(ref.declarationNode) !== findEnclosingFunction(retainedFunction) ||
    findEnclosingFunction(effectCallback) !== findEnclosingFunction(retainedFunction) ||
    !isNodeOfType(init, "CallExpression") ||
    !isReactApiCall(init, "useRef", scopes) ||
    init.arguments.length !== 1 ||
    !isNodeOfType(init.arguments[0], "Literal") ||
    init.arguments[0].value !== null ||
    !isNodeOfType(release, "CallExpression") ||
    release.arguments.length !== 0 ||
    !isNodeOfType(close, "MemberExpression") ||
    close.computed ||
    getStaticPropertyKeyName(close) !== "close" ||
    !(close.optional || release.optional) ||
    !isNodeOfType(receiver, "MemberExpression") ||
    receiver.computed ||
    !isNodeOfType(receiver.object, "Identifier") ||
    resolveReactRefSymbol(receiver, scopes) !== ref ||
    !hasCompleteSymbolReferences(ref, program, scopes) ||
    ref.references.length !== 2 ||
    !ref.references.every(
      ({ identifier }) => identifier === storeReceiver || identifier === receiver.object,
    )
  ) {
    return false;
  }
  if (
    !source.references.every(({ identifier }) => {
      if (identifier === store.right) return true;
      const member = identifier.parent;
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== identifier ||
        member.computed
      )
        return false;
      const operation = member.parent;
      if (
        getStaticPropertyKeyName(member) === "close" &&
        isNodeOfType(operation, "CallExpression") &&
        operation.callee === member &&
        operation.arguments.length === 0
      )
        return true;
      return (
        isNodeOfType(operation?.parent, "ExpressionStatement") &&
        setup.some((statement) => statement === operation.parent)
      );
    })
  )
    return false;
  return doesReleaseCallMatchUsage(release, { ...usage, handleKey: storage.key }, context);
};

const hasGuaranteedRefOwnedUnmountCleanup = (
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const componentFunction = findEnclosingFunction(retainedFunction);
  if (!componentFunction || !isFunctionLike(componentFunction)) return false;
  if (
    usage.kind === "subscribe" &&
    usage.registrationVerbName === "addEventListener" &&
    usage.receiverKey === "global:document" &&
    hasOwnedDocumentListenerPair(retainedFunction, usage.node, context)
  )
    return true;
  let effectCallsByComponent = COMPONENT_EFFECT_CALLS_CACHE.get(context);
  if (!effectCallsByComponent) {
    effectCallsByComponent = new WeakMap();
    COMPONENT_EFFECT_CALLS_CACHE.set(context, effectCallsByComponent);
  }
  let effectCalls = effectCallsByComponent.get(componentFunction);
  if (!effectCalls) {
    const collectedEffectCalls: EsTreeNodeOfType<"CallExpression">[] = [];
    walkAst(componentFunction.body, (child: EsTreeNode) => {
      if (
        isNodeOfType(child, "CallExpression") &&
        findEnclosingFunction(child) === componentFunction &&
        isCleanupEffectHookCall(child, context)
      ) {
        collectedEffectCalls.push(child);
      }
    });
    effectCalls = collectedEffectCalls;
    effectCallsByComponent.set(componentFunction, effectCalls);
  }
  if (usage.kind === "timer") {
    const retainedStorageKeys = findRetainedResourceStorageKeys(usage.node, context);
    const releasesPreviousTimer = hasLiveHandleOverwriteProtection(
      retainedFunction,
      usage,
      context,
    );
    const retainedFunctionCall = retainedFunction.parent;
    const isDirectEffectCallback = Boolean(
      isNodeOfType(retainedFunctionCall, "CallExpression") &&
      getEffectCallback(retainedFunctionCall) === retainedFunction &&
      isCleanupEffectHookCall(retainedFunctionCall, context),
    );
    const hasSafeOverwriteProtection =
      releasesPreviousTimer &&
      (!isDirectEffectCallback || context.cfg.isUnconditionalFromEntry(usage.node));
    const cleanupUsages =
      retainedStorageKeys.size > 0
        ? [...retainedStorageKeys].map((handleKey) => ({ ...usage, handleKey }))
        : [usage];
    const hasCleanupEffect = cleanupUsages.every((cleanupUsage) =>
      effectCalls.some((effectCall) => {
        const effectCallback = getCleanupEffectCallback(effectCall, context);
        return Boolean(
          effectCallback && callbackReturnsCleanupForUsage(effectCallback, cleanupUsage, context),
        );
      }),
    );
    return Boolean(
      retainedStorageKeys.size > 0 &&
      hasCleanupEffect &&
      (hasSafeOverwriteProtection ||
        oneShotTimerHasReplacementInvalidation(retainedFunction, usage, context) ||
        areRetainedTimerInvocationsProtected(retainedFunction, usage, context) ||
        isRetainedFunctionExclusivelyEffectInvoked(retainedFunction, effectCalls, context)),
    );
  }
  for (const effectCall of effectCalls) {
    const effectStatement = findTransparentExpressionRoot(effectCall).parent;
    if (
      !isNodeOfType(effectStatement, "ExpressionStatement") ||
      effectStatement.parent !== componentFunction.body
    ) {
      continue;
    }
    if (
      usage.registrationVerbName === "observe" &&
      hasSingleLayoutOwnedMutationObserver(effectCall, retainedFunction, usage.node, context)
    ) {
      return true;
    }
    const effectCallback = getCleanupEffectCallback(effectCall, context);
    if (
      effectCallback &&
      (isEffectOwnedEventSourceCleanup(effectCallback, retainedFunction, usage, context) ||
        effectReturnsRefOwnedCleanup(
          effectCallback,
          componentFunction,
          retainedFunction,
          usage,
          context,
        ))
    ) {
      return true;
    }
  }
  return false;
};

const isUseSyncExternalStoreShimCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const callee = stripParenExpression(call.callee);
  if (call.optional || !isNodeOfType(callee, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(callee);
  if (
    !symbol ||
    symbol.kind !== "import" ||
    !isNodeOfType(symbol.declarationNode, "ImportSpecifier") ||
    !isSymbolReadOnly(symbol)
  ) {
    return false;
  }
  const imported = resolveImportedApiReference(callee, context.scopes);
  return (
    imported?.source === "use-sync-external-store/shim" &&
    imported.importedName === "useSyncExternalStore"
  );
};

const isFunctionExclusivelyPassedToHook = (
  functionNode: EsTreeNode,
  context: RuleContext,
  isHookCall: (call: EsTreeNodeOfType<"CallExpression">) => boolean,
): boolean => {
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  if (!bindingIdentifier) return false;
  const visitedSymbolIds = new Set<number>();
  const isHookArgument = (expression: EsTreeNode): boolean => {
    let referenceRoot = findTransparentExpressionRoot(expression);
    while (
      isNodeOfType(referenceRoot.parent, "ConditionalExpression") &&
      (referenceRoot.parent.consequent === referenceRoot ||
        referenceRoot.parent.alternate === referenceRoot)
    ) {
      referenceRoot = findTransparentExpressionRoot(referenceRoot.parent);
    }
    const referenceParent = referenceRoot.parent;
    if (
      isNodeOfType(referenceParent, "CallExpression") &&
      referenceParent.arguments[0] === referenceRoot
    ) {
      return (
        isHookCall(referenceParent) ||
        (isReactApiCall(referenceParent, "useCallback", context.scopes) &&
          isHookArgument(referenceParent))
      );
    }
    const aliasDeclaration = referenceParent?.parent;
    return Boolean(
      isNodeOfType(referenceParent, "VariableDeclarator") &&
      referenceParent.init === referenceRoot &&
      isNodeOfType(referenceParent.id, "Identifier") &&
      isNodeOfType(aliasDeclaration, "VariableDeclaration") &&
      aliasDeclaration.kind === "const" &&
      isHookBinding(referenceParent.id),
    );
  };
  const isHookBinding = (candidateBinding: EsTreeNode): boolean => {
    const symbol = context.scopes.symbolFor(candidateBinding);
    if (!symbol || visitedSymbolIds.has(symbol.id) || symbol.references.length === 0) return false;
    visitedSymbolIds.add(symbol.id);
    const hasOnlyHookReferences = symbol.references.every((reference) =>
      isHookArgument(reference.identifier),
    );
    visitedSymbolIds.delete(symbol.id);
    return hasOnlyHookReferences;
  };
  return isHookBinding(bindingIdentifier);
};

const DEFERRED_TEARDOWN_METHOD_NAMES = new Set([
  "abort",
  "cancel",
  "close",
  "destroy",
  "disconnect",
  "dispose",
  "forEach",
  "log",
  "remove",
  "terminate",
  "warn",
]);

const isDeferredTeardownTimer = (timerCall: EsTreeNode): boolean => {
  if (!isNodeOfType(timerCall, "CallExpression")) return false;
  const callback = timerCall.arguments[0];
  const delay = timerCall.arguments[1];
  const delayExpression = delay ? stripParenExpression(delay) : null;
  if (
    !callback ||
    !isFunctionLike(callback) ||
    !delayExpression ||
    !isNodeOfType(delayExpression, "Literal") ||
    delayExpression.value !== 0
  ) {
    return false;
  }
  let didFindTeardown = false;
  let didFindUnsupportedCall = false;
  walkAst(callback.body, (child) => {
    if (didFindUnsupportedCall) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const calleeName = getCalleeName(child);
    if (!calleeName || !DEFERRED_TEARDOWN_METHOD_NAMES.has(calleeName)) {
      didFindUnsupportedCall = true;
      return false;
    }
    if (calleeName !== "forEach" && calleeName !== "log" && calleeName !== "warn") {
      didFindTeardown = true;
    }
  });
  return didFindTeardown && !didFindUnsupportedCall;
};

const isLocallyRegisteredEventHandlerFunction = (
  functionNode: EsTreeNode | null,
  context: RuleContext,
): boolean => {
  if (!functionNode || !isFunctionLike(functionNode)) return false;
  const bindingIdentifier = getFunctionBindingIdentifier(functionNode);
  const symbol = bindingIdentifier ? context.scopes.symbolFor(bindingIdentifier) : null;
  if (!symbol) return false;
  return symbol.references.some((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const registrationCall = referenceRoot.parent;
    return Boolean(
      isNodeOfType(registrationCall, "CallExpression") &&
      registrationCall.arguments[EVENT_LISTENER_HANDLER_ARGUMENT_INDEX] === referenceRoot &&
      getSubscribeOrObserveMethodName(registrationCall) === "addEventListener" &&
      findEnclosingFunction(registrationCall) === findEnclosingFunction(functionNode),
    );
  });
};

const isProvenPureImportedCall = (callExpression: EsTreeNode, context: RuleContext): boolean => {
  if (!isNodeOfType(callExpression, "CallExpression") || !context.filename) return false;
  const callee = stripParenExpression(callExpression.callee);
  if (!isNodeOfType(callee, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(callee);
  const importDeclaration = symbol ? getImportDeclarationForSymbol(symbol) : null;
  const exportedName = symbol ? resolveImportedExportName(symbol.declarationNode) : null;
  if (!importDeclaration || typeof importDeclaration.source.value !== "string" || !exportedName) {
    return false;
  }
  const resolvedImport = resolveCrossFileFunctionExportWithFilePath(
    context.filename,
    importDeclaration.source.value,
    exportedName,
  );
  if (!resolvedImport || !isFunctionLike(resolvedImport.functionNode)) return false;
  const visitedFunctions = new Set<EsTreeNode>();
  const isPureFunction = (functionNode: EsTreeNode): boolean => {
    if (!isFunctionLike(functionNode) || visitedFunctions.has(functionNode)) return false;
    visitedFunctions.add(functionNode);
    let isPure = true;
    walkAst(functionNode.body, (child) => {
      if (!isPure) return false;
      if (child !== functionNode.body && isFunctionLike(child)) return false;
      if (isNodeOfType(child, "CallExpression")) {
        const childCallee = stripParenExpression(child.callee);
        if (!isNodeOfType(childCallee, "Identifier")) {
          isPure = false;
          return false;
        }
        const localFunctions: EsTreeNode[] = [];
        walkAst(resolvedImport.programNode, (candidate) => {
          if (
            isFunctionLike(candidate) &&
            getFunctionBindingIdentifier(candidate)?.name === childCallee.name
          ) {
            localFunctions.push(candidate);
            return false;
          }
        });
        if (localFunctions.length !== 1 || !isPureFunction(localFunctions[0])) {
          isPure = false;
          return false;
        }
        return;
      }
      if (
        isNodeOfType(child, "NewExpression") ||
        isNodeOfType(child, "AssignmentExpression") ||
        isNodeOfType(child, "UpdateExpression") ||
        isNodeOfType(child, "AwaitExpression") ||
        isNodeOfType(child, "YieldExpression") ||
        isNodeOfType(child, "ThrowStatement") ||
        (isNodeOfType(child, "UnaryExpression") && child.operator === "delete")
      ) {
        isPure = false;
        return false;
      }
    });
    return isPure;
  };
  return isPureFunction(resolvedImport.functionNode);
};

const isPureCallWithinRefAssignment = (
  callExpression: EsTreeNode,
  callback: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(callback) || !isProvenPureImportedCall(callExpression, context)) return false;
  let ancestor = callExpression.parent;
  while (ancestor && ancestor !== callback.body) {
    if (
      isNodeOfType(ancestor, "AssignmentExpression") &&
      isAstDescendant(callExpression, ancestor.right) &&
      hasReactRefCurrentReceiver(stripParenExpression(ancestor.left), context)
    ) {
      return true;
    }
    ancestor = ancestor.parent;
  }
  return false;
};

const isShortInertRefTimer = (timerCall: EsTreeNode, context: RuleContext): boolean => {
  if (!isNodeOfType(timerCall, "CallExpression")) return false;
  const callback = timerCall.arguments[0];
  const delay = timerCall.arguments[1];
  const delayExpression = delay ? stripParenExpression(delay) : null;
  if (
    !callback ||
    !isFunctionLike(callback) ||
    !delayExpression ||
    !isNodeOfType(delayExpression, "Literal") ||
    typeof delayExpression.value !== "number" ||
    delayExpression.value < 0 ||
    delayExpression.value > INERT_REF_ONE_SHOT_TIMER_MAX_DELAY_MS
  ) {
    return false;
  }
  let didWriteRef = false;
  let didFindUnsupportedEffect = false;
  walkAst(callback.body, (child) => {
    if (didFindUnsupportedEffect) return false;
    if (child !== callback.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "CallExpression") &&
      isPureCallWithinRefAssignment(child, callback, context)
    ) {
      return;
    }
    if (isNodeOfType(child, "CallExpression") || isNodeOfType(child, "UpdateExpression")) {
      didFindUnsupportedEffect = true;
      return false;
    }
    if (!isNodeOfType(child, "AssignmentExpression")) return;
    const target = stripParenExpression(child.left);
    if (isNodeOfType(target, "MemberExpression") && hasReactRefCurrentReceiver(target, context)) {
      didWriteRef = true;
      return;
    }
    didFindUnsupportedEffect = true;
    return false;
  });
  return (
    !didFindUnsupportedEffect &&
    (didWriteRef ||
      isLocallyRegisteredEventHandlerFunction(findEnclosingFunction(timerCall), context))
  );
};

const findUnconditionalReturnStatement = (
  expression: EsTreeNode,
  ownerFunction: EsTreeNode,
): EsTreeNode | null => {
  let expressionRoot = findTransparentExpressionRoot(expression);
  while (
    isNodeOfType(expressionRoot.parent, "SequenceExpression") &&
    expressionRoot.parent.expressions.at(-1) === expressionRoot
  ) {
    expressionRoot = findTransparentExpressionRoot(expressionRoot.parent);
  }
  const returnStatement = expressionRoot.parent;
  return isNodeOfType(returnStatement, "ReturnStatement") &&
    returnStatement.argument === expressionRoot &&
    findEnclosingFunction(returnStatement) === ownerFunction
    ? returnStatement
    : null;
};

const doesResourceResultEscape = (
  resourceNode: EsTreeNode,
  allowReturnedResourceEscape: boolean,
  allowConciseReturnEscape: boolean,
  context: RuleContext,
): boolean => {
  if (!allowReturnedResourceEscape) return false;
  let currentNode = resourceNode;
  let parentNode = currentNode.parent;
  while (parentNode) {
    if (isNodeOfType(parentNode, "ReturnStatement") && parentNode.argument === currentNode) {
      return true;
    }
    if (
      isNodeOfType(parentNode, "ArrowFunctionExpression") &&
      parentNode.body === currentNode &&
      allowConciseReturnEscape
    ) {
      return true;
    }
    if (
      isNodeOfType(parentNode, "ChainExpression") ||
      isNodeOfType(parentNode, "TSAsExpression") ||
      isNodeOfType(parentNode, "TSNonNullExpression")
    ) {
      currentNode = parentNode;
      parentNode = currentNode.parent;
      continue;
    }
    if (
      (isNodeOfType(parentNode, "ConditionalExpression") &&
        (parentNode.consequent === currentNode || parentNode.alternate === currentNode)) ||
      (isNodeOfType(parentNode, "LogicalExpression") &&
        (parentNode.right === currentNode ||
          (parentNode.left === currentNode && parentNode.operator !== "&&")))
    ) {
      currentNode = parentNode;
      parentNode = currentNode.parent;
      continue;
    }
    if (
      isNodeOfType(parentNode, "VariableDeclarator") &&
      parentNode.init === currentNode &&
      isNodeOfType(parentNode.id, "Identifier") &&
      isNodeOfType(parentNode.parent, "VariableDeclaration") &&
      parentNode.parent.kind === "const"
    ) {
      const ownerFunction = findEnclosingFunction(resourceNode);
      const resourceSymbol = context.scopes.symbolFor(parentNode.id);
      if (!ownerFunction || !resourceSymbol) return false;
      const matchingReturnStatements = resourceSymbol.references.flatMap((reference) => {
        if (reference.flag !== "read") return [];
        const returnStatement = findUnconditionalReturnStatement(
          reference.identifier,
          ownerFunction,
        );
        return returnStatement ? [returnStatement] : [];
      });
      return doMatchingNodesCoverEveryPathAfterUsage(
        resourceNode,
        matchingReturnStatements,
        context,
      );
    }
    return false;
  }
  return false;
};

// Restrict the new shim route to an allocation immediately followed by its
// returned disposer. Both the release call and its owned handle are direct.
const hasDirectExternalStoreShimDisposer = (
  callback: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    usage.kind !== "subscribe" ||
    usage.registrationVerbName !== "subscribe" ||
    !isNodeOfType(usage.node, "CallExpression") ||
    usage.node.optional ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    !isNodeOfType(callback.body, "BlockStatement")
  ) {
    return false;
  }
  const { body: statements } = callback.body;
  const declaration = statements.at(-2);
  const returned = statements.at(-1);
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  ) {
    return false;
  }
  const declarator = declaration.declarations[0];
  if (
    !declarator ||
    !isNodeOfType(declarator.id, "Identifier") ||
    !declarator.init ||
    stripParenExpression(declarator.init) !== usage.node
  ) {
    return false;
  }
  const cleanup = stripParenExpression(returned.argument);
  if (
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.length !== 0
  ) {
    return false;
  }
  let releaseExpression: EsTreeNode = cleanup.body;
  if (isNodeOfType(releaseExpression, "BlockStatement")) {
    const [statement] = releaseExpression.body;
    if (releaseExpression.body.length !== 1 || !isNodeOfType(statement, "ExpressionStatement")) {
      return false;
    }
    releaseExpression = statement.expression;
  }
  const release = stripParenExpression(releaseExpression);
  if (
    !isNodeOfType(release, "CallExpression") ||
    release.optional ||
    release.arguments.length !== 0
  )
    return false;
  const method = stripParenExpression(release.callee);
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.optional ||
    method.computed ||
    !isNodeOfType(method.property, "Identifier") ||
    method.property.name !== "unsubscribe" ||
    !isNodeOfType(method.object, "Identifier")
  ) {
    return false;
  }
  const handle = context.scopes.symbolFor(declarator.id);
  return (
    handle !== null &&
    context.scopes.symbolFor(method.object) === handle &&
    hasCompleteSymbolReferences(handle, context.scopes.rootScope.node, context.scopes) &&
    handle.references.every(({ identifier }) => identifier === method.object)
  );
};

const isLocalTimerSynchronouslyReleased = (
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const allocationRoot = findTransparentExpressionRoot(usage.node);
  const declaration = allocationRoot.parent;
  const statement = declaration?.parent;
  if (
    usage.kind !== "timer" ||
    findEnclosingFunction(usage.node) !== retainedFunction ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    declaration.init !== allocationRoot ||
    !isNodeOfType(declaration.id, "Identifier") ||
    !isNodeOfType(statement, "VariableDeclaration") ||
    statement.declarations.some((sibling) => sibling !== declaration)
  ) {
    return false;
  }
  const handleSymbol = context.scopes.symbolFor(declaration.id);
  const program = findProgramRoot(retainedFunction);
  if (
    !handleSymbol ||
    !program ||
    !hasCompleteSymbolReferences(handleSymbol, program, context.scopes) ||
    getDirectUnreassignedInitializer(handleSymbol) !== allocationRoot ||
    handleSymbol.references.some(
      (reference) => reference.flag !== "read" || isWithinAssignmentTarget(reference.identifier),
    )
  ) {
    return false;
  }
  let hasDirectEval = false;
  walkAst(retainedFunction, (child) => {
    if (
      isNodeOfType(child, "CallExpression") &&
      isNodeOfType(child.callee, "Identifier") &&
      child.callee.name === "eval" &&
      context.scopes.isGlobalReference(child.callee)
    )
      hasDirectEval = true;
  });
  if (hasDirectEval) return false;
  return isNodeFollowedBySynchronousRelease({
    statement,
    owner: retainedFunction,
    context,
    isRelease: (node) => {
      const release = stripParenExpression(node);
      if (!isNodeOfType(release, "CallExpression")) return false;
      const callee = stripParenExpression(release.callee);
      const [handle, ...otherArguments] = release.arguments;
      if (
        (isNodeOfType(callee, "MemberExpression") && callee.optional) ||
        !handle ||
        otherArguments.length > 0 ||
        !doesStableIdentifierMatchUsageHandle(handle, usage, context) ||
        !doesReleaseCallMatchUsage(release, usage, context)
      )
        return false;
      let currentHandle = stripParenExpression(handle);
      const visitedSymbols = new Set<SymbolDescriptor>();
      while (isNodeOfType(currentHandle, "Identifier")) {
        const symbol = context.scopes.symbolFor(currentHandle);
        if (symbol === handleSymbol) break;
        if (
          !symbol ||
          symbol.kind !== "const" ||
          visitedSymbols.has(symbol) ||
          !hasCompleteSymbolReferences(symbol, program, context.scopes)
        )
          return false;
        visitedSymbols.add(symbol);
        const initializer = getDirectUnreassignedInitializer(symbol);
        const aliasStatement = symbol.declarationNode.parent;
        const aliasBlock = aliasStatement?.parent;
        if (
          !initializer ||
          !isNodeOfType(stripParenExpression(initializer), "Identifier") ||
          initializer.range[0] <= allocationRoot.range[0] ||
          symbol.references.some((reference) => reference.flag !== "read") ||
          (!nodeDominatesNode(initializer, release, context) &&
            !(
              isNodeOfType(aliasBlock, "BlockStatement") &&
              isAstDescendant(release, aliasBlock) &&
              symbol.declarationNode.range[1] < release.range[0]
            ))
        )
          return false;
        currentHandle = stripParenExpression(initializer);
      }
      const releaseName =
        getNativeTimerCallee(callee, context.scopes, TIMER_CLEANUP_CALLEE_NAMES)?.name ?? null;
      return (
        releaseName !== null &&
        isNativeTimerCleanupUnmodified({
          cleanupName: releaseName,
          program,
          scopes: context.scopes,
        })
      );
    },
  });
};

const mayInterruptDisposerReturn = (node: EsTreeNode, owner: EsTreeNode): boolean => {
  if (isInsideTryStatement(node, { boundary: owner })) return true;
  let ancestor = node.parent;
  while (ancestor && ancestor !== owner) {
    if (isNodeOfType(ancestor, "ForOfStatement")) return true;
    const statements = isNodeOfType(ancestor, "BlockStatement")
      ? ancestor.body
      : isNodeOfType(ancestor, "SwitchCase")
        ? ancestor.consequent
        : [];
    if (
      statements.some(
        (statement) =>
          isNodeOfType(statement, "VariableDeclaration") &&
          (statement.kind === "using" || statement.kind === "await using"),
      )
    )
      return true;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

const doesEffectOwnMemoizedDisposer = (
  retainedFunction: EsTreeNode,
  invocations: ReadonlyArray<EffectRetainedInvocation>,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(retainedFunction) ||
    retainedFunction.async ||
    retainedFunction.generator ||
    retainedFunction.params.length
  )
    return false;
  const [invocation, ...otherInvocations] = invocations;
  if (!invocation?.isDirect || otherInvocations.length || invocation.call.optional) return false;
  if (invocation.call.arguments.length) return false;

  const isNamedHook = (call: EsTreeNode, api: string): boolean => {
    if (!isNodeOfType(call, "CallExpression") || call.optional) return false;
    const callee = stripParenExpression(call.callee);
    if (
      !isNodeOfType(callee, "Identifier") ||
      context.scopes.symbolFor(callee)?.kind !== "import"
    ) {
      return false;
    }
    const reference = resolveImportedApiReference(callee, context.scopes);
    return reference?.source === "react" && reference.importedName === api;
  };

  const memo = retainedFunction.parent;
  if (
    !isNodeOfType(memo, "CallExpression") ||
    memo.arguments[0] !== retainedFunction ||
    !isNamedHook(memo, "useCallback")
  )
    return false;
  const name = getFunctionBindingIdentifier(retainedFunction);
  const binding = name ? context.scopes.symbolFor(name) : null;
  if (!binding || binding.kind !== "const" || binding.initializer !== memo) return false;

  const effectBody = findEnclosingFunction(invocation.call);
  if (
    !effectBody ||
    !isFunctionLike(effectBody) ||
    effectBody.async ||
    effectBody.generator ||
    effectBody.params.length
  )
    return false;
  const effect = effectBody.parent;
  if (
    !isNodeOfType(effect, "CallExpression") ||
    effect.arguments[0] !== effectBody ||
    !isNamedHook(effect, "useEffect") ||
    findEnclosingFunction(effect) !== findEnclosingFunction(memo)
  )
    return false;

  const dependencies = effect.arguments[1];
  if (
    !hasCompleteSymbolReferences(binding, context.scopes.rootScope.node, context.scopes) ||
    !isSymbolReadOnly(binding) ||
    !binding.references.every(
      ({ identifier }) =>
        findDirectCallForReference(identifier) === invocation.call ||
        (isNodeOfType(dependencies, "ArrayExpression") &&
          identifier.parent === dependencies &&
          dependencies.elements.some((element) => element === identifier)),
    )
  )
    return false;

  if (
    mayInterruptDisposerReturn(invocation.call, effectBody) ||
    !context.filename ||
    hasAlternateReactHookProvider(context.filename) ||
    !hasClosedReactValueImports(context.scopes)
  )
    return false;
  if (effectBody.body === invocation.call) return true;
  if (!isNodeOfType(effectBody.body, "BlockStatement")) return false;
  const callParent = invocation.call.parent;
  if (isNodeOfType(callParent, "ReturnStatement") && callParent.parent === effectBody.body) {
    return callParent.argument === invocation.call;
  }
  if (
    !isNodeOfType(callParent, "VariableDeclarator") ||
    callParent.init !== invocation.call ||
    !isNodeOfType(callParent.id, "Identifier")
  )
    return false;
  const definition = callParent.parent;
  if (
    !isNodeOfType(definition, "VariableDeclaration") ||
    definition.kind !== "const" ||
    definition.declarations.length !== 1 ||
    definition.parent !== effectBody.body
  )
    return false;
  const definitionIndex = effectBody.body.body.findIndex((statement) => statement === definition);
  const [returned, ...following] = effectBody.body.body.slice(definitionIndex + 1);
  if (
    definitionIndex === -1 ||
    following.length ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !isNodeOfType(returned.argument, "Identifier")
  )
    return false;
  const disposer = context.scopes.symbolFor(callParent.id);
  return Boolean(
    disposer &&
    hasCompleteSymbolReferences(disposer, context.scopes.rootScope.node, context.scopes) &&
    disposer.references.length === 1 &&
    disposer.references[0].identifier === returned.argument &&
    context.scopes.symbolFor(returned.argument) === disposer,
  );
};

const memoReturnsAdjacentPairedListenerCleanup = (
  retainedFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  const registration = usage.node;
  if (
    usage.registrationVerbName !== "on" ||
    !isNodeOfType(registration, "CallExpression") ||
    registration.optional ||
    registration.arguments.length !== 1 ||
    !isNodeOfType(registration.callee, "MemberExpression") ||
    registration.callee.optional ||
    registration.callee.computed ||
    mayInterruptDisposerReturn(registration, retainedFunction)
  )
    return false;
  const receiver = registration.callee.object;
  const handler = registration.arguments[0];
  if (!isNodeOfType(receiver, "Identifier") || !isNodeOfType(handler, "Identifier")) {
    return false;
  }
  const receiverSymbol = context.scopes.symbolFor(receiver);
  const handlerSymbol = context.scopes.symbolFor(handler);
  if (
    receiverSymbol?.kind !== "const" ||
    handlerSymbol?.kind !== "const" ||
    findEnclosingFunction(receiverSymbol.declarationNode) !== retainedFunction ||
    findEnclosingFunction(handlerSymbol.declarationNode) !== retainedFunction
  )
    return false;
  if (
    !hasCompleteSymbolReferences(receiverSymbol, context.scopes.rootScope.node, context.scopes) ||
    !hasCompleteSymbolReferences(handlerSymbol, context.scopes.rootScope.node, context.scopes) ||
    !isSymbolReadOnly(receiverSymbol) ||
    !isSymbolReadOnly(handlerSymbol) ||
    !hasClosedPairOfSetListenerMethods(receiverSymbol, retainedFunction, context)
  )
    return false;
  const registrationStatement = registration.parent;
  if (
    !isNodeOfType(registrationStatement, "ExpressionStatement") ||
    registrationStatement.expression !== registration
  )
    return false;
  const block = registrationStatement.parent;
  if (!isNodeOfType(block, "BlockStatement")) return false;
  const index = block.body.findIndex((statement) => statement === registrationStatement);
  const returned = block.body[index + 1];
  if (index < 0 || !isNodeOfType(returned, "ReturnStatement") || !returned.argument) return false;
  const cleanup = stripParenExpression(returned.argument);
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator || cleanup.params.length) {
    return false;
  }
  const body = cleanup.body;
  let release = body;
  if (isNodeOfType(body, "BlockStatement")) {
    const [only, ...extra] = body.body;
    if (extra.length || !isNodeOfType(only, "ExpressionStatement")) return false;
    release = only.expression;
  }
  if (
    !isNodeOfType(release, "CallExpression") ||
    release.optional ||
    !isNodeOfType(release.callee, "MemberExpression") ||
    release.callee.optional ||
    release.callee.computed ||
    !isNodeOfType(release.callee.property, "Identifier") ||
    release.callee.property.name !== "off" ||
    !isNodeOfType(release.callee.object, "Identifier") ||
    release.arguments.length !== 1 ||
    !isNodeOfType(release.arguments[0], "Identifier")
  )
    return false;
  const releaseReceiver = release.callee.object;
  return (
    context.scopes.symbolFor(releaseReceiver) === receiverSymbol &&
    receiverSymbol.references.length === 2 &&
    receiverSymbol.references.every(
      ({ flag, identifier }) =>
        flag === "read" && (identifier === receiver || identifier === releaseReceiver),
    ) &&
    context.scopes.symbolFor(release.arguments[0]) === handlerSymbol &&
    doMatchingNodesCoverEveryPathAfterUsage(registration, [returned], context)
  );
};

const findRetainedFunctionLeak = (
  retainedFunction: EsTreeNode,
  context: RuleContext,
  options?: RetainedFunctionLeakOptions,
): SubscribeLikeUsage | null => {
  if (!isFunctionLike(retainedFunction)) return null;
  const body = retainedFunction.body;
  if (!body) return null;

  // A registration returned directly from the function escapes to the
  // caller, which owns the handle.
  let leak: SubscribeLikeUsage | null = null;
  const allowReturnedResourceEscape =
    options?.allowReturnedResourceEscape !== false &&
    !retainedFunction.async &&
    !isInlineRetainedHandlerFunction(retainedFunction, context);
  const allowReturnedSocketEscape =
    allowReturnedResourceEscape && options?.requireCallableReturnedResource !== true;
  const isExternalStoreSubscribeFunction = isFunctionExclusivelyPassedToHook(
    retainedFunction,
    context,
    (call) => isReactApiCall(call, "useSyncExternalStore", context.scopes),
  );
  const hasShimStoreOwner =
    !isExternalStoreSubscribeFunction &&
    isFunctionExclusivelyPassedToHook(
      retainedFunction,
      context,
      (call) =>
        isReactApiCall(call, "useSyncExternalStore", context.scopes) ||
        isUseSyncExternalStoreShimCall(call, context),
    );
  const hasReleaseForUsage = (usage: SubscribeLikeUsage): boolean => {
    if (isExternalStoreSubscribeFunction) {
      return (
        effectHasCleanupForUsage(retainedFunction, usage, context) ||
        (usage.kind === "subscribe" &&
          hasClosedExternalStoreDisposer(retainedFunction, usage.node, context))
      );
    }
    if (
      hasShimStoreOwner &&
      hasDirectExternalStoreShimDisposer(retainedFunction, usage, context) &&
      effectHasCleanupForUsage(retainedFunction, usage, context)
    ) {
      return true;
    }
    if (usage.kind !== "timer") {
      if (
        options?.listenerInvocations &&
        hasMatchingNativeListenerDisposer(retainedFunction, usage, context) &&
        doesEffectOwnEveryReturnedListenerCleanup(
          retainedFunction,
          options.listenerInvocations,
          context,
        )
      ) {
        return true;
      }
      const isReactRef = isFunctionUsedAsReactRef(retainedFunction, context);
      const doesCallerOwnReturnedCleanup = Boolean(
        options?.allowReturnedResourceEscape === true ||
        isReactRef ||
        isExplicitCleanupReturningJsxProp(retainedFunction, context),
      );
      return (
        (options?.ownsReturnedPairedListenerCleanup &&
          memoReturnsAdjacentPairedListenerCleanup(retainedFunction, usage, context) &&
          options.ownsReturnedPairedListenerCleanup()) ||
        (doesCallerOwnReturnedCleanup &&
          callbackReturnsCleanupForUsage(retainedFunction, usage, context, isReactRef)) ||
        fileContainsReleaseForUsage(usage, context) ||
        hasGuaranteedRefOwnedUnmountCleanup(retainedFunction, usage, context)
      );
    }
    if (isLocalTimerSynchronouslyReleased(retainedFunction, usage, context)) return true;
    const isReactRef = isFunctionUsedAsReactRef(retainedFunction, context);
    const doesCallerOwnReturnedCleanup = Boolean(
      options?.allowReturnedResourceEscape === true ||
      isReactRef ||
      isExplicitCleanupReturningJsxProp(retainedFunction, context),
    );
    if (
      doesCallerOwnReturnedCleanup &&
      callbackReturnsCleanupForUsage(retainedFunction, usage, context, isReactRef)
    ) {
      return true;
    }
    if (
      !options?.isEffectInvoked &&
      (findRetainedResourceStorage(usage.node, context) !== null ||
        hasLiveHandleOverwriteProtection(retainedFunction, usage, context)) &&
      fileContainsReleaseForUsage(usage, context)
    ) {
      return true;
    }
    if (
      oneShotTimerHasUnmountGuard(usage, context) ||
      hasGuaranteedRefOwnedUnmountCleanup(retainedFunction, usage, context)
    ) {
      return true;
    }
    const retainedOwner = findEnclosingFunction(retainedFunction);
    const retainedOwnerCall = retainedOwner?.parent;
    return Boolean(
      retainedOwner &&
      isNodeOfType(retainedOwnerCall, "CallExpression") &&
      isCleanupEffectHookCall(retainedOwnerCall, context) &&
      effectHasCleanupForUsage(retainedOwner, usage, context),
    );
  };
  walkAst(body, (child: EsTreeNode) => {
    if (leak !== null) return false;
    if (isFunctionLike(child)) return false;
    if (!isNodeReachableWithinFunction(child, context)) return false;

    if (
      isSocketConstruction(child) &&
      !doesResourceResultEscape(child, allowReturnedSocketEscape, false, context)
    ) {
      const socketUsage: SubscribeLikeUsage = {
        kind: "socket",
        node: child,
        resourceName: isNodeOfType(child.callee, "Identifier") ? child.callee.name : "WebSocket",
        handleKey: findAssignedResourceKey(child, context),
        receiverKey: null,
        registrationVerbName: null,
        eventKey: null,
        handlerKey: null,
      };
      if (!hasReleaseForUsage(socketUsage)) {
        leak = socketUsage;
        return false;
      }
    }

    if (!isNodeOfType(child, "CallExpression")) return;

    const timerCalleeName = getNativeTimerCallee(child.callee, context.scopes)?.name;
    if (
      timerCalleeName !== undefined &&
      (timerCalleeName === "setInterval" || options?.includeOneShotTimers === true) &&
      (options?.allowReturnedTimerEscape === false ||
        !doesResourceResultEscape(child, true, allowReturnedResourceEscape, context)) &&
      !isDeferredTeardownTimer(child) &&
      !isShortInertRefTimer(child, context)
    ) {
      const timerUsage: SubscribeLikeUsage = {
        kind: "timer",
        node: child,
        resourceName: timerCalleeName,
        handleKey: findAssignedResourceKey(child, context, true),
        receiverKey: null,
        registrationVerbName: timerCalleeName,
        eventKey: null,
        handlerKey: null,
      };
      if (!hasReleaseForUsage(timerUsage)) {
        leak = timerUsage;
        return false;
      }
    }

    if (
      getPotentialSubscriptionMethod(child, context, retainedFunction) !== null &&
      !isClosedPrimitiveSubscriptionCall(child, context.scopes) &&
      (!doesResourceResultEscape(
        child,
        allowReturnedResourceEscape,
        allowReturnedResourceEscape,
        context,
      ) ||
        (options?.requireCallableReturnedResource === true &&
          !isCleanupReturningSubscribeLikeCallExpression(child)))
    ) {
      const registrationDetails = getCallRegistrationDetails(child, context);
      const registrationVerbName = registrationDetails.registrationVerbName ?? "subscribe";
      const subscriptionUsage: SubscribeLikeUsage = {
        kind: "subscribe",
        node: child,
        resourceName: registrationVerbName,
        handleKey: findAssignedResourceKey(child, context),
        ...registrationDetails,
      };
      if (
        !hasSelfReleasingListenerOptions(child, context) &&
        (options?.isEffectInvoked ||
          !isEventOwnedFileReaderListener(child, retainedFunction, context)) &&
        !hasReleaseForUsage(subscriptionUsage)
      ) {
        leak = subscriptionUsage;
      }
      return false;
    }
  });
  return leak;
};

const getAssignedReactRefCallbackDefinition = (
  functionNode: EsTreeNode,
  context: RuleContext,
): ReactRefCallbackDefinition | null => {
  if (!isFunctionLike(functionNode)) return null;
  if (functionNode.generator) return null;
  const functionRoot = findTransparentExpressionRoot(functionNode);
  const assignment = functionRoot.parent;
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.right !== functionRoot
  ) {
    return null;
  }
  const refSymbol = resolveReactRefSymbol(stripParenExpression(assignment.left), context.scopes);
  if (!refSymbol) return null;
  const componentFunction = findRenderPhaseComponentOrHook(assignment, context.scopes);
  if (
    !isFunctionLike(componentFunction) ||
    findEnclosingFunction(assignment) !== componentFunction ||
    findEnclosingFunction(refSymbol.bindingIdentifier) !== componentFunction ||
    !isNodeReachableWithinFunction(assignment, context)
  ) {
    return null;
  }
  return { assignmentNode: assignment, functionNode, refSymbol };
};

const getAssignedReactRefSymbol = (
  functionNode: EsTreeNode,
  context: RuleContext,
): SymbolDescriptor | null =>
  getAssignedReactRefCallbackDefinition(functionNode, context)?.refSymbol ?? null;

const isExpressionReturnedFromFunction = (
  expression: EsTreeNode,
  ownerFunction: EsTreeNode,
  context: RuleContext,
): boolean => {
  let expressionRoot = findTransparentExpressionRoot(expression);
  const bindingDeclarator = expressionRoot.parent;
  if (
    isNodeOfType(bindingDeclarator, "VariableDeclarator") &&
    bindingDeclarator.init === expressionRoot &&
    isNodeOfType(bindingDeclarator.id, "Identifier") &&
    isNodeOfType(bindingDeclarator.parent, "VariableDeclaration") &&
    bindingDeclarator.parent.kind === "const"
  ) {
    const resultSymbol = context.scopes.symbolFor(bindingDeclarator.id);
    if (!resultSymbol) return false;
    const matchingReturnStatements = resultSymbol.references.flatMap((reference) => {
      if (reference.flag !== "read") return [];
      const returnStatement = findUnconditionalReturnStatement(reference.identifier, ownerFunction);
      return returnStatement ? [returnStatement] : [];
    });
    return doMatchingNodesCoverEveryPathAfterUsage(expression, matchingReturnStatements, context);
  }
  while (true) {
    const container = expressionRoot.parent;
    if (
      isNodeOfType(container, "ConditionalExpression") &&
      (container.consequent === expressionRoot || container.alternate === expressionRoot)
    ) {
      expressionRoot = findTransparentExpressionRoot(container);
      continue;
    }
    if (
      isNodeOfType(container, "SequenceExpression") &&
      container.expressions.at(-1) === expressionRoot
    ) {
      expressionRoot = findTransparentExpressionRoot(container);
      continue;
    }
    if (isNodeOfType(container, "LogicalExpression") && container.right === expressionRoot) {
      expressionRoot = findTransparentExpressionRoot(container);
      continue;
    }
    break;
  }
  const returnStatement = expressionRoot.parent;
  return Boolean(
    (isNodeOfType(returnStatement, "ReturnStatement") &&
      returnStatement.argument === expressionRoot &&
      findEnclosingFunction(returnStatement) === ownerFunction) ||
    (isNodeOfType(ownerFunction, "ArrowFunctionExpression") &&
      ownerFunction.body === expressionRoot),
  );
};

const isReactRefCurrentCall = (
  node: EsTreeNode,
  refSymbol: SymbolDescriptor,
  context: RuleContext,
): boolean =>
  isNodeOfType(node, "CallExpression") &&
  resolveReactRefSymbol(stripParenExpression(node.callee), context.scopes)?.id === refSymbol.id;

const collectAssignedReactRefCallbacks = (
  componentFunction: ReactRefCallbackDefinition["functionNode"],
  context: RuleContext,
): Map<number, ReactRefCallbackDefinition[]> => {
  const callbackDefinitionsByRefSymbolId = new Map<number, ReactRefCallbackDefinition[]>();
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (!isFunctionLike(child)) return;
    const callbackDefinition = getAssignedReactRefCallbackDefinition(child, context);
    if (callbackDefinition) {
      const existingDefinitions =
        callbackDefinitionsByRefSymbolId.get(callbackDefinition.refSymbol.id) ?? [];
      existingDefinitions.push(callbackDefinition);
      callbackDefinitionsByRefSymbolId.set(callbackDefinition.refSymbol.id, existingDefinitions);
    }
    return false;
  });
  for (const [refSymbolId, callbackDefinitions] of callbackDefinitionsByRefSymbolId) {
    const activeDefinitions = callbackDefinitions.filter(
      (callbackDefinition) =>
        !doMatchingNodesCoverEveryPathAfterUsage(
          callbackDefinition.assignmentNode,
          callbackDefinitions
            .filter((otherDefinition) => otherDefinition !== callbackDefinition)
            .map((otherDefinition) => otherDefinition.assignmentNode),
          context,
        ),
    );
    if (activeDefinitions.length === 0) {
      callbackDefinitionsByRefSymbolId.delete(refSymbolId);
    } else {
      callbackDefinitionsByRefSymbolId.set(refSymbolId, activeDefinitions);
    }
  }
  return callbackDefinitionsByRefSymbolId;
};

const collectUndominatedReactRefCalls = (
  ownerFunction: EsTreeNode,
  refSymbol: SymbolDescriptor,
  context: RuleContext,
): EsTreeNode[] => {
  if (!isFunctionLike(ownerFunction)) return [];
  const refWrites: EsTreeNode[] = [];
  const refCalls: EsTreeNode[] = [];
  walkAst(ownerFunction.body, (child: EsTreeNode) => {
    if (child !== ownerFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      isNodeReachableWithinFunction(child, context) &&
      resolveReactRefSymbol(stripParenExpression(child.left), context.scopes)?.id === refSymbol.id
    ) {
      refWrites.push(child);
    }
    if (
      isReactRefCurrentCall(child, refSymbol, context) &&
      isNodeReachableWithinFunction(child, context)
    ) {
      refCalls.push(child);
    }
  });
  return refCalls.filter(
    (refCall) =>
      !doMatchingNodesCoverEveryPathBeforeUsage(refCall, refWrites, ownerFunction, context),
  );
};

const mergeReactRefEffectUsage = (
  usageByRefSymbolId: Map<number, ReactRefEffectUsage>,
  refSymbolId: number,
  doesEffectOwnResult: boolean,
): boolean => {
  const existingUsage = usageByRefSymbolId.get(refSymbolId);
  if (!existingUsage) {
    usageByRefSymbolId.set(refSymbolId, {
      doesEffectOwnEveryResult: doesEffectOwnResult,
    });
    return true;
  }
  if (!existingUsage.doesEffectOwnEveryResult || doesEffectOwnResult) return false;
  existingUsage.doesEffectOwnEveryResult = false;
  return true;
};

const collectReactRefEffectAnalysis = (
  componentFunction: ReactRefCallbackDefinition["functionNode"],
  context: RuleContext,
): ReactRefEffectAnalysis => {
  let analysisByComponent = REACT_REF_EFFECT_ANALYSIS_CACHE.get(context);
  if (!analysisByComponent) {
    analysisByComponent = new WeakMap();
    REACT_REF_EFFECT_ANALYSIS_CACHE.set(context, analysisByComponent);
  }
  const cachedAnalysis = analysisByComponent.get(componentFunction);
  if (cachedAnalysis) return cachedAnalysis;
  const callbackDefinitionsByRefSymbolId = collectAssignedReactRefCallbacks(
    componentFunction,
    context,
  );
  const usageByRefSymbolId = new Map<number, ReactRefEffectUsage>();
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (child !== componentFunction.body && isFunctionLike(child)) return false;
    if (
      !isNodeOfType(child, "CallExpression") ||
      findEnclosingFunction(child) !== componentFunction ||
      !isCleanupEffectHookCall(child, context)
    ) {
      return;
    }
    const effectCallback = getCleanupEffectCallback(child, context);
    if (!isFunctionLike(effectCallback)) return;
    for (const callbackDefinitions of callbackDefinitionsByRefSymbolId.values()) {
      const refSymbol = callbackDefinitions[0]?.refSymbol;
      if (!refSymbol) continue;
      for (const refCall of collectUndominatedReactRefCalls(effectCallback, refSymbol, context)) {
        mergeReactRefEffectUsage(
          usageByRefSymbolId,
          refSymbol.id,
          !effectCallback.async &&
            isExpressionReturnedFromFunction(refCall, effectCallback, context),
        );
      }
    }
  });

  let didUsageChange = true;
  while (didUsageChange) {
    didUsageChange = false;
    for (const callbackDefinitions of callbackDefinitionsByRefSymbolId.values()) {
      const ownerRefSymbol = callbackDefinitions[0]?.refSymbol;
      if (!ownerRefSymbol) continue;
      const ownerUsage = usageByRefSymbolId.get(ownerRefSymbol.id);
      if (!ownerUsage) continue;
      for (const callbackDefinition of callbackDefinitions) {
        for (const targetDefinitions of callbackDefinitionsByRefSymbolId.values()) {
          const targetRefSymbol = targetDefinitions[0]?.refSymbol;
          if (!targetRefSymbol) continue;
          for (const refCall of collectUndominatedReactRefCalls(
            callbackDefinition.functionNode,
            targetRefSymbol,
            context,
          )) {
            const doesEffectOwnResult =
              ownerUsage.doesEffectOwnEveryResult &&
              !callbackDefinition.functionNode.async &&
              isExpressionReturnedFromFunction(refCall, callbackDefinition.functionNode, context);
            if (
              mergeReactRefEffectUsage(usageByRefSymbolId, targetRefSymbol.id, doesEffectOwnResult)
            ) {
              didUsageChange = true;
            }
          }
        }
      }
    }
  }
  const analysis = { callbackDefinitionsByRefSymbolId, usageByRefSymbolId };
  analysisByComponent.set(componentFunction, analysis);
  return analysis;
};

const getReactRefEffectUsage = (
  retainedFunction: EsTreeNode,
  context: RuleContext,
): ReactRefEffectUsage | null => {
  if (!isFunctionLike(retainedFunction)) return null;
  const callbackDefinition = getAssignedReactRefCallbackDefinition(retainedFunction, context);
  const componentFunction = findRenderPhaseComponentOrHook(retainedFunction, context.scopes);
  if (!callbackDefinition || !isFunctionLike(componentFunction)) return null;
  const analysis = collectReactRefEffectAnalysis(componentFunction, context);
  const activeDefinitions = analysis.callbackDefinitionsByRefSymbolId.get(
    callbackDefinition.refSymbol.id,
  );
  if (
    !activeDefinitions?.some(
      (activeDefinition) => activeDefinition.functionNode === retainedFunction,
    )
  ) {
    return null;
  }
  return analysis.usageByRefSymbolId.get(callbackDefinition.refSymbol.id) ?? null;
};

const isReactRefCallbackCleanupOwnedByEffect = (
  retainedFunction: EsTreeNode,
  cleanupFunction: EsTreeNode,
  usage: SubscribeLikeUsage,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(retainedFunction) ||
    retainedFunction.async ||
    getReactRefEffectUsage(retainedFunction, context)?.doesEffectOwnEveryResult !== true
  ) {
    return false;
  }
  if (!isNodeOfType(retainedFunction.body, "BlockStatement")) return false;
  const doesReturnedCleanupCallFunction = (returnedValue: EsTreeNode): boolean => {
    const returnedCleanupFunction = resolveMemoizedLocalFunction(
      getFinalSequenceExpressionValue(returnedValue),
      context,
    );
    if (!returnedCleanupFunction) return false;
    if (returnedCleanupFunction === cleanupFunction) return true;
    if (!isFunctionLike(returnedCleanupFunction)) return false;
    const matchingCalls: EsTreeNode[] = [];
    walkAst(returnedCleanupFunction.body, (child: EsTreeNode) => {
      if (child !== returnedCleanupFunction.body && isFunctionLike(child)) return false;
      if (
        isNodeOfType(child, "CallExpression") &&
        resolveMemoizedLocalFunction(child.callee, context) === cleanupFunction
      ) {
        matchingCalls.push(child);
      }
    });
    return doNodesCoverEveryPathFromFunctionEntry(returnedCleanupFunction, matchingCalls, context);
  };
  const matchingReturns: EsTreeNode[] = [];
  walkInsideStatementBlocks(retainedFunction.body, (child: EsTreeNode) => {
    if (
      isNodeOfType(child, "ReturnStatement") &&
      child.argument &&
      doesReturnedCleanupCallFunction(child.argument)
    ) {
      matchingReturns.push(child);
    }
  });
  return doMatchingNodesCoverEveryPathAfterUsage(usage.node, matchingReturns, context);
};

const isCleanupFunctionReferencedByReturn = (
  ownerFunction: EsTreeNode,
  cleanupFunction: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(ownerFunction) || !isNodeOfType(ownerFunction.body, "BlockStatement")) {
    return false;
  }
  let isReferencedByReturn = false;
  walkInsideStatementBlocks(ownerFunction.body, (child: EsTreeNode) => {
    if (isReferencedByReturn || !isNodeOfType(child, "ReturnStatement") || !child.argument) {
      return;
    }
    walkAst(child.argument, (returnedChild: EsTreeNode) => {
      if (resolveMemoizedLocalFunction(returnedChild, context) !== cleanupFunction) return;
      isReferencedByReturn = true;
      return false;
    });
  });
  return isReferencedByReturn;
};

const isRetainedComponentScopeFunction = (functionNode: EsTreeNode): boolean => {
  if (isNodeOfType(functionNode, "FunctionDeclaration")) {
    return enclosingComponentOrHookName(functionNode) !== null;
  }
  if (
    !isNodeOfType(functionNode, "ArrowFunctionExpression") &&
    !isNodeOfType(functionNode, "FunctionExpression")
  ) {
    return false;
  }
  // Only named component-scope bindings (`const onScroll = () => {...}`);
  // inline callback arguments are attributed to whatever consumes them.
  if (!isNodeOfType(functionNode.parent, "VariableDeclarator")) return false;
  return enclosingComponentOrHookName(functionNode) !== null;
};

const isDirectJsxEventHandlerValue = (expression: EsTreeNode): boolean => {
  const expressionRoot = findTransparentExpressionRoot(expression);
  const expressionContainer = expressionRoot.parent;
  return (
    isNodeOfType(expressionContainer, "JSXExpressionContainer") &&
    expressionContainer.expression === expressionRoot &&
    isEventHandlerAttribute(expressionContainer.parent)
  );
};

const isInlineRetainedHandlerFunction = (
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(functionNode) || isLayerLifecycleCallback(functionNode)) return false;
  const functionRoot = findTransparentExpressionRoot(functionNode);
  const callbackCall = functionRoot.parent;
  if (
    isNodeOfType(callbackCall, "CallExpression") &&
    callbackCall.arguments?.[0] === functionRoot &&
    isReactHookCall(callbackCall, "useCallback", context.scopes) &&
    isDirectJsxEventHandlerValue(callbackCall)
  ) {
    return true;
  }
  const parentNode = functionNode.parent;
  if (isDirectJsxEventHandlerValue(functionNode)) return true;
  if (
    !isNodeOfType(parentNode, "Property") ||
    parentNode.value !== functionNode ||
    parentNode.computed
  ) {
    return false;
  }
  const propertyName = getStaticPropertyKeyName(parentNode);
  if (!propertyName || !/^on[A-Z]/.test(propertyName)) return false;
  const objectExpression = parentNode.parent;
  if (!isNodeOfType(objectExpression, "ObjectExpression")) return false;
  const objectParent = objectExpression.parent;
  const isPassedInline =
    (isNodeOfType(objectParent, "CallExpression") &&
      objectParent.arguments.some((argument) => argument === objectExpression)) ||
    isNodeOfType(objectParent, "JSXExpressionContainer");
  return isPassedInline && findRenderPhaseComponentOrHook(parentNode, context.scopes) !== null;
};

interface InvocationArgumentValue {
  isDefinitelyUndefined: boolean;
  truthiness: "falsy" | "truthy" | "unknown";
}

const readInvocationArgumentValue = (
  expression: EsTreeNode | null,
  context: RuleContext,
): InvocationArgumentValue => {
  if (!expression) return { isDefinitelyUndefined: true, truthiness: "falsy" };
  const target = stripParenExpression(expression);
  if (isNodeOfType(target, "Literal")) {
    return {
      isDefinitelyUndefined: false,
      truthiness: target.value ? "truthy" : "falsy",
    };
  }
  if (
    isNodeOfType(target, "Identifier") &&
    target.name === "undefined" &&
    context.scopes.isGlobalReference(target)
  ) {
    return { isDefinitelyUndefined: true, truthiness: "falsy" };
  }
  if (isNodeOfType(target, "UnaryExpression") && target.operator === "void") {
    return { isDefinitelyUndefined: true, truthiness: "falsy" };
  }
  if (
    isNodeOfType(target, "ArrayExpression") ||
    isNodeOfType(target, "ArrowFunctionExpression") ||
    isNodeOfType(target, "ClassExpression") ||
    isNodeOfType(target, "FunctionExpression") ||
    isNodeOfType(target, "NewExpression") ||
    isNodeOfType(target, "ObjectExpression")
  ) {
    return { isDefinitelyUndefined: false, truthiness: "truthy" };
  }
  return { isDefinitelyUndefined: false, truthiness: "unknown" };
};

const readInvocationConditionTruthiness = (
  expression: EsTreeNode,
  parameterValues: ReadonlyMap<number, InvocationArgumentValue>,
  context: RuleContext,
): InvocationArgumentValue["truthiness"] => {
  const target = stripParenExpression(expression);
  const atomicValue = readInvocationArgumentValue(target, context);
  if (atomicValue.truthiness !== "unknown") return atomicValue.truthiness;
  if (isNodeOfType(target, "Identifier")) {
    const symbol = context.scopes.symbolFor(target);
    return symbol ? (parameterValues.get(symbol.id)?.truthiness ?? "unknown") : "unknown";
  }
  if (isNodeOfType(target, "UnaryExpression") && target.operator === "!") {
    const argumentTruthiness = readInvocationConditionTruthiness(
      target.argument as EsTreeNode,
      parameterValues,
      context,
    );
    return argumentTruthiness === "truthy"
      ? "falsy"
      : argumentTruthiness === "falsy"
        ? "truthy"
        : "unknown";
  }
  if (isNodeOfType(target, "LogicalExpression")) {
    const leftTruthiness = readInvocationConditionTruthiness(
      target.left as EsTreeNode,
      parameterValues,
      context,
    );
    const rightTruthiness = readInvocationConditionTruthiness(
      target.right as EsTreeNode,
      parameterValues,
      context,
    );
    if (target.operator === "&&") {
      if (leftTruthiness === "falsy" || rightTruthiness === "falsy") return "falsy";
      return leftTruthiness === "truthy" && rightTruthiness === "truthy" ? "truthy" : "unknown";
    }
    if (target.operator === "||") {
      if (leftTruthiness === "truthy" || rightTruthiness === "truthy") return "truthy";
      return leftTruthiness === "falsy" && rightTruthiness === "falsy" ? "falsy" : "unknown";
    }
    return "unknown";
  }
  if (isNodeOfType(target, "ConditionalExpression")) {
    const testTruthiness = readInvocationConditionTruthiness(
      target.test as EsTreeNode,
      parameterValues,
      context,
    );
    if (testTruthiness === "truthy") {
      return readInvocationConditionTruthiness(
        target.consequent as EsTreeNode,
        parameterValues,
        context,
      );
    }
    if (testTruthiness === "falsy") {
      return readInvocationConditionTruthiness(
        target.alternate as EsTreeNode,
        parameterValues,
        context,
      );
    }
    const consequentTruthiness = readInvocationConditionTruthiness(
      target.consequent as EsTreeNode,
      parameterValues,
      context,
    );
    const alternateTruthiness = readInvocationConditionTruthiness(
      target.alternate as EsTreeNode,
      parameterValues,
      context,
    );
    return consequentTruthiness === alternateTruthiness ? consequentTruthiness : "unknown";
  }
  if (
    isNodeOfType(target, "CallExpression") &&
    isNodeOfType(target.callee, "Identifier") &&
    target.callee.name === "Boolean" &&
    context.scopes.isGlobalReference(target.callee) &&
    target.arguments[0] &&
    isAstNode(target.arguments[0])
  ) {
    return readInvocationConditionTruthiness(
      target.arguments[0] as EsTreeNode,
      parameterValues,
      context,
    );
  }
  return "unknown";
};

const getInvocationParameterValues = (
  retainedFunction: EsTreeNode,
  invocation: EffectRetainedInvocation,
  leakNode: EsTreeNode,
  context: RuleContext,
): ReadonlyMap<number, InvocationArgumentValue> => {
  const parameterValues = new Map<number, InvocationArgumentValue>();
  if (!isFunctionLike(retainedFunction) || !invocation.isDirect) return parameterValues;
  for (const [parameterIndex, parameter] of retainedFunction.params.entries()) {
    const argument = invocation.call.arguments[parameterIndex];
    const argumentExpression = argument && isAstNode(argument) ? (argument as EsTreeNode) : null;
    let parameterIdentifier: EsTreeNode | null = null;
    let parameterValue = readInvocationArgumentValue(argumentExpression, context);
    if (isNodeOfType(parameter, "Identifier")) {
      parameterIdentifier = parameter;
    } else if (
      isNodeOfType(parameter, "AssignmentPattern") &&
      isNodeOfType(parameter.left, "Identifier")
    ) {
      parameterIdentifier = parameter.left;
      if (parameterValue.isDefinitelyUndefined) {
        parameterValue = readInvocationArgumentValue(parameter.right as EsTreeNode, context);
      }
    } else if (
      isNodeOfType(parameter, "RestElement") &&
      isNodeOfType(parameter.argument, "Identifier")
    ) {
      parameterIdentifier = parameter.argument;
      parameterValue = { isDefinitelyUndefined: false, truthiness: "truthy" };
    }
    if (!parameterIdentifier) continue;
    const parameterSymbol = context.scopes.symbolFor(parameterIdentifier);
    if (!parameterSymbol) continue;
    const isWrittenBeforeLeak = parameterSymbol.references.some(
      (reference) => reference.flag !== "read" && reference.identifier.range[0] < leakNode.range[0],
    );
    parameterValues.set(
      parameterSymbol.id,
      isWrittenBeforeLeak
        ? { isDefinitelyUndefined: false, truthiness: "unknown" }
        : parameterValue,
    );
  }
  return parameterValues;
};

const isLeakPathDisabledForInvocation = (
  retainedFunction: EsTreeNode,
  leakNode: EsTreeNode,
  invocation: EffectRetainedInvocation,
  context: RuleContext,
): boolean => {
  if (!invocation.isDirect) return false;
  const parameterValues = getInvocationParameterValues(
    retainedFunction,
    invocation,
    leakNode,
    context,
  );
  let child = leakNode;
  let ancestor = leakNode.parent ?? null;
  while (ancestor && ancestor !== retainedFunction) {
    if (isNodeOfType(ancestor, "BlockStatement")) {
      const childIndex = ancestor.body.findIndex((statement) => statement === child);
      for (const precedingStatement of ancestor.body.slice(0, childIndex)) {
        if (
          !isNodeOfType(precedingStatement, "IfStatement") ||
          precedingStatement.alternate ||
          !isEarlyExitStatement(precedingStatement.consequent)
        ) {
          continue;
        }
        const guardTruthiness = readInvocationConditionTruthiness(
          precedingStatement.test as EsTreeNode,
          parameterValues,
          context,
        );
        if (guardTruthiness === "truthy") return true;
      }
    }
    let requiredTruthiness: InvocationArgumentValue["truthiness"] | null = null;
    let condition: EsTreeNode | null = null;
    if (isNodeOfType(ancestor, "IfStatement")) {
      condition = ancestor.test as EsTreeNode;
      requiredTruthiness = ancestor.consequent === child ? "truthy" : "falsy";
    } else if (isNodeOfType(ancestor, "ConditionalExpression")) {
      condition = ancestor.test as EsTreeNode;
      requiredTruthiness = ancestor.consequent === child ? "truthy" : "falsy";
    } else if (
      isNodeOfType(ancestor, "LogicalExpression") &&
      ancestor.right === child &&
      ancestor.operator !== "??"
    ) {
      condition = ancestor.left as EsTreeNode;
      requiredTruthiness = ancestor.operator === "&&" ? "truthy" : "falsy";
    } else if (
      (isNodeOfType(ancestor, "WhileStatement") || isNodeOfType(ancestor, "DoWhileStatement")) &&
      ancestor.body === child
    ) {
      condition = ancestor.test as EsTreeNode;
      requiredTruthiness = "truthy";
    } else if (isNodeOfType(ancestor, "ForStatement") && ancestor.body === child && ancestor.test) {
      condition = ancestor.test as EsTreeNode;
      requiredTruthiness = "truthy";
    }
    if (condition && requiredTruthiness) {
      const conditionTruthiness = readInvocationConditionTruthiness(
        condition,
        parameterValues,
        context,
      );
      if (conditionTruthiness !== "unknown" && conditionTruthiness !== requiredTruthiness) {
        return true;
      }
    }
    child = ancestor;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

const getEffectRetainedInvocations = (
  retainedFunction: EsTreeNode,
  context: RuleContext,
): EffectRetainedInvocation[] => {
  if (!isFunctionLike(retainedFunction)) return [];
  const componentFunction = findEnclosingFunction(retainedFunction);
  if (!componentFunction || !isFunctionLike(componentFunction)) return [];
  let invocationsByComponent = EFFECT_RETAINED_INVOCATIONS_CACHE.get(context);
  if (!invocationsByComponent) {
    invocationsByComponent = new WeakMap();
    EFFECT_RETAINED_INVOCATIONS_CACHE.set(context, invocationsByComponent);
  }
  const cachedInvocations = invocationsByComponent.get(componentFunction);
  if (cachedInvocations) return cachedInvocations.get(retainedFunction) ?? [];

  const invocationsByRetainedFunction = new Map<EsTreeNode, EffectRetainedInvocation[]>();
  const recordInvocation = (
    targetFunction: EsTreeNode | null,
    call: EsTreeNodeOfType<"CallExpression">,
    isDirect: boolean,
  ): void => {
    if (!targetFunction) return;
    const invocations = invocationsByRetainedFunction.get(targetFunction) ?? [];
    invocations.push({ call, isDirect });
    invocationsByRetainedFunction.set(targetFunction, invocations);
  };
  walkAst(componentFunction.body, (child: EsTreeNode) => {
    if (
      !isNodeOfType(child, "CallExpression") ||
      findEnclosingFunction(child) !== componentFunction ||
      !isCleanupEffectHookCall(child, context)
    ) {
      return;
    }
    const effectCallback = getCleanupEffectCallback(child, context);
    if (!effectCallback || !isFunctionLike(effectCallback)) return;
    walkAst(effectCallback.body, (effectChild: EsTreeNode) => {
      if (effectChild !== effectCallback.body && isFunctionLike(effectChild)) return false;
      if (
        !isNodeOfType(effectChild, "CallExpression") ||
        !isNodeReachableWithinFunction(effectChild, context)
      ) {
        return;
      }
      recordInvocation(
        resolveMemoizedLocalFunction(effectChild.callee, context),
        effectChild,
        true,
      );
      for (const argument of effectChild.arguments) {
        if (!isAstNode(argument) || !isSynchronousIteratorCallbackCall(effectChild, argument)) {
          continue;
        }
        recordInvocation(resolveMemoizedLocalFunction(argument, context), effectChild, false);
      }
    });
  });
  invocationsByComponent.set(componentFunction, invocationsByRetainedFunction);
  return invocationsByRetainedFunction.get(retainedFunction) ?? [];
};

const doesEffectDirectlyReturnListenerDisposer = (
  invocation: EffectRetainedInvocation,
  dependencyArrays: Set<EsTreeNode>,
  context: RuleContext,
): boolean => {
  const { call } = invocation;
  if (!invocation.isDirect || call.optional || call.arguments.length !== 0) return false;
  const callback = findEnclosingFunction(call);
  if (!isFunctionLike(callback) || callback.async || callback.generator || callback.params.length) {
    return false;
  }
  const effect = getInlineNamedReactEffect(callback, context);
  if (!effect) return false;
  const dependencies = effect.arguments[1] && stripParenExpression(effect.arguments[1]);
  if (isNodeOfType(dependencies, "ArrayExpression")) dependencyArrays.add(dependencies);

  const expression = findTransparentExpressionRoot(call);
  if (callback.body === expression) return true;
  if (!isNodeOfType(callback.body, "BlockStatement")) return false;
  const result = callback.body.body.at(-1);
  if (!isNodeOfType(result, "ReturnStatement") || !result.argument) return false;
  const returned = stripParenExpression(result.argument);
  if (returned === expression) return true;

  const declaration = callback.body.body.at(-2);
  if (
    !isNodeOfType(returned, "Identifier") ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1
  ) {
    return false;
  }
  const [binding] = declaration.declarations;
  if (binding.init !== expression || !isNodeOfType(binding.id, "Identifier")) return false;
  const disposer = context.scopes.symbolFor(binding.id);
  return Boolean(
    disposer &&
    context.scopes.symbolFor(returned) === disposer &&
    disposer.references.length === 1 &&
    disposer.references[0].identifier === returned &&
    hasCompleteSymbolReferences(disposer, context.scopes.rootScope.node, context.scopes),
  );
};

const doesEffectOwnEveryReturnedListenerCleanup = (
  retainedFunction: EsTreeNode,
  invocations: ReadonlyArray<EffectRetainedInvocation>,
  context: RuleContext,
): boolean => {
  // The cache dependency collector already resolves the named React import.
  if (context.filename && resolveModulePath(context.filename, "react")) return false;
  const binding = getFunctionBindingIdentifier(retainedFunction);
  const symbol = binding ? context.scopes.symbolFor(binding) : null;
  if (
    !symbol ||
    (symbol.kind !== "const" && symbol.kind !== "function") ||
    !isSymbolReadOnly(symbol) ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
  ) {
    return false;
  }
  const dependencyArrays = new Set<EsTreeNode>();
  const ownedCalls = new Set<EsTreeNode>(invocations.map(({ call }) => call));
  return (
    invocations.every((invocation) =>
      doesEffectDirectlyReturnListenerDisposer(invocation, dependencyArrays, context),
    ) &&
    symbol.references.every(({ identifier }) => {
      const parent = identifier.parent;
      if (parent && dependencyArrays.has(parent)) return true;
      const directCall = findDirectCallForReference(identifier);
      return directCall !== null && ownedCalls.has(directCall);
    })
  );
};

export const effectNeedsCleanup = defineRule({
  id: "effect-needs-cleanup",
  title: "Effect subscription or timer never cleaned up",
  severity: "error",
  tags: ["test-noise"],
  recommendation:
    "Release each resource when its setup is replaced or its owner unmounts. For setup in an effect, return a cleanup function that removes the listener, clears the timer, disconnects the observer, closes the connection, or calls the supplied unsubscribe function.",
  create: (context: RuleContext) => {
    const reportRetainedLeak = (retainedFunction: EsTreeNode): void => {
      if (isExclusivelyFocusEffectCallback(retainedFunction, context)) return;
      let hasFocusEffectUse = false;
      if (
        isFunctionExclusivelyPassedToHook(retainedFunction, context, (call) => {
          if (!isCleanupEffectHookCall(call, context)) return false;
          const callbackArgument = call.arguments[0];
          if (
            !callbackArgument ||
            !isAstNode(callbackArgument) ||
            resolveMemoizedLocalFunction(callbackArgument, context) !== retainedFunction
          ) {
            return false;
          }
          hasFocusEffectUse ||= isFocusEffectHookCall(call, context.scopes);
          return true;
        }) &&
        hasFocusEffectUse
      ) {
        return;
      }
      const refEffectUsage = getReactRefEffectUsage(retainedFunction, context);
      if (!refEffectUsage && !isPotentiallyReachableFunction(retainedFunction, context)) {
        return;
      }
      const effectInvocations = getEffectRetainedInvocations(retainedFunction, context);
      const isEffectInvoked = effectInvocations.length > 0;
      const leak = findRetainedFunctionLeak(
        retainedFunction,
        context,
        refEffectUsage
          ? {
              allowReturnedResourceEscape: refEffectUsage.doesEffectOwnEveryResult,
              allowReturnedTimerEscape: false,
              includeOneShotTimers: true,
              isEffectInvoked: true,
              requireCallableReturnedResource: true,
            }
          : isEffectInvoked
            ? {
                allowReturnedTimerEscape: false,
                includeOneShotTimers: true,
                isEffectInvoked: true,
                listenerInvocations: effectInvocations,
                ownsReturnedPairedListenerCleanup: () =>
                  doesEffectOwnMemoizedDisposer(retainedFunction, effectInvocations, context),
              }
            : undefined,
      );
      if (!leak) return;
      if (
        isEffectInvoked &&
        leak.resourceName === "setTimeout" &&
        (!isNodeReachableWithinFunction(leak.node, context) ||
          (isFunctionLike(retainedFunction) &&
            retainedFunction.params.length > 0 &&
            !context.cfg.isUnconditionalFromEntry(leak.node) &&
            effectInvocations.every((invocation) =>
              isLeakPathDisabledForInvocation(retainedFunction, leak.node, invocation, context),
            )))
      ) {
        return;
      }
      const resourceNoun = RESOURCE_NOUN_BY_KIND[leak.kind];
      context.report({
        node: leak.node,
        message: `\`${leak.resourceName}\` creates a ${resourceNoun} in a retained callback. Check that every ${resourceNoun} is released, including on unmount.`,
      });
    };

    return {
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (isReactHookCall(node, "useCallback", context.scopes)) {
          const retainedCallback = getEffectCallback(node);
          if (retainedCallback && !isInlineRetainedHandlerFunction(retainedCallback, context)) {
            reportRetainedLeak(retainedCallback);
          }
          return;
        }
        if (!isCleanupEffectHookCall(node, context) && !isFocusEffectHookCall(node, context.scopes))
          return;
        const callback = getCleanupEffectCallback(node, context);
        if (!callback) return;

        const usages = removeSynchronouslyReleasedUsages(
          callback,
          findSubscribeLikeUsages(callback, context),
          context,
        );
        if (usages.length === 0) return;

        const localRegistrations = readClosedFluentClassRegistrations(node, callback, context);
        const coveredRegistrations = new Set(
          localRegistrations.length > 0
            ? localRegistrations
            : collectPrivateFluentEventRegistrations(callback, context),
        );
        const unprovenUsages =
          coveredRegistrations.size === 0
            ? usages
            : usages.filter((usage) => !coveredRegistrations.has(usage.node));
        const firstUsage = findFirstUsageWithoutCleanup(callback, unprovenUsages, context);
        if (!firstUsage) return;
        const resourceNoun = RESOURCE_NOUN_BY_KIND[firstUsage.kind];
        const hookName = getCalleeName(node) ?? "effect";
        context.report({
          node,
          message: `\`${firstUsage.resourceName}\` creates a ${resourceNoun} in ${hookName} without guaranteed cleanup. Return a cleanup function that owns every allocation so it does not leak after unmount.`,
        });
      },
      FunctionDeclaration(node: EsTreeNodeOfType<"FunctionDeclaration">) {
        if (isRetainedComponentScopeFunction(node)) reportRetainedLeak(node);
      },
      ArrowFunctionExpression(node: EsTreeNodeOfType<"ArrowFunctionExpression">) {
        if (
          isRetainedComponentScopeFunction(node) ||
          isInlineRetainedHandlerFunction(node, context) ||
          getAssignedReactRefSymbol(node, context)
        ) {
          reportRetainedLeak(node);
        }
      },
      FunctionExpression(node: EsTreeNodeOfType<"FunctionExpression">) {
        if (
          isRetainedComponentScopeFunction(node) ||
          isInlineRetainedHandlerFunction(node, context) ||
          getAssignedReactRefSymbol(node, context)
        ) {
          reportRetainedLeak(node);
        }
      },
    };
  },
});
