import { isSplideOwnedListenerDisposed } from "../../utils/is-splide-owned-listener-disposed.js";
import { getEnclosingClassMember } from "../../utils/get-enclosing-class-member.js";
import { getClassMemberName } from "../../utils/get-class-member-name.js";
import { getOwnedNativeEmitterCleanup } from "./utils/get-owned-native-emitter-cleanup.js";
import { collectPlatformCleanedNativeAcquisitions } from "./utils/collect-platform-cleaned-native-acquisitions.js";
import { collectStableMatcherCleanedNativeAcquisitions } from "./utils/collect-stable-matcher-cleaned-native-acquisitions.js";
import { collectNativeClassCallbackRefReceivers } from "../../utils/collect-native-class-callback-ref-receivers.js";
import {
  TIMER_CALLEE_NAMES_REQUIRING_CLEANUP,
  TIMER_CLEANUP_CALLEE_NAMES,
} from "../../constants/dom.js";
import { collectPatternNames } from "../../utils/collect-pattern-names.js";
import { areNodesOnExclusiveConditionalBranches } from "../../utils/are-nodes-on-exclusive-conditional-branches.js";
import { findVariableInitializer } from "../../utils/find-variable-initializer.js";
import { defineRule } from "../../utils/define-rule.js";
import { doNodesCoverEveryPathAfterNode } from "../../utils/do-nodes-cover-every-path-after-node.js";
import { doNodesCoverEveryPathFromFunctionEntry } from "../../utils/do-nodes-cover-every-path-from-function-entry.js";
import {
  getImportedNameFromModule,
  isNamespaceImportFromModule,
} from "../../utils/find-import-source-for-name.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { readPrivateDelegatedIntervalExport } from "../../utils/read-private-delegated-interval-export.js";
import { hasOwnedDelegatedClassIntervalShape } from "./utils/has-owned-delegated-class-interval-shape.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getClosedGlobalTimerCall } from "../../utils/get-closed-global-timer-call.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { getSymbolMutationInspector } from "../../utils/get-symbol-mutation-inspector.js";
import { hasPossibleStaticPropertyWriteBefore } from "../../utils/has-static-property-write-before.js";
import { hasSymbolWriteBefore } from "../../utils/has-symbol-write-before.js";
import { isComponentFunction } from "../../utils/is-component-function.js";
import { isEs6Component } from "../../utils/is-es6-component.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNodeReachableWithinFunction } from "../../utils/is-node-reachable-within-function.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isProvenNonThrowingBuiltInCall } from "../../utils/is-proven-non-throwing-built-in-call.js";
import { isProvenReactClassComponent } from "../../utils/is-proven-react-class-component.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isSymbolReadOnly } from "../../utils/is-symbol-read-only.js";
import { isTypeScriptTypePosition } from "../../utils/is-typescript-type-position.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import {
  getImportedWindowListenerReceiverKey,
  getWindowReceiverListenerCall,
  IMPORTED_WINDOW_GETTER_KEY_PREFIX,
} from "./utils/get-imported-window-listener-receiver-key.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { serializeReferenceKey } from "../../utils/serialize-reference-key.js";
import { walkSynchronousCallbackFlow } from "../../utils/walk-synchronous-callback-flow.js";
import { walkAst } from "../../utils/walk-ast.js";
import { walkOwnFunctionScope } from "../../utils/walk-own-function-scope.js";
import { resolveStableOptionsObject } from "../../utils/resolve-stable-options-object.js";
import { resolveExactLocalFunction } from "../../utils/resolve-exact-local-function.js";
import type { BasicBlock } from "../../semantic/control-flow-graph.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { resolveEventListenerCapture } from "./utils/resolve-event-listener-capture.js";

const MESSAGE =
  "This class registers a listener or timer during mount without a matching teardown on every unmount path, so it can keep firing after the component unmounts; release it in `componentWillUnmount`.";

// Listener-registration methods that hand back a resource which must be
// explicitly removed on unmount. Sound: each has a matching removal API.
const GLOBAL_OBJECT_NAMES = new Set(["window", "globalThis", "global", "self"]);
const TIMER_PROVIDER_UNCERTAINTY_NAMES = new Set([
  "document",
  "Object",
  "Reflect",
  "eval",
  "Function",
  "require",
  "module",
  "process",
]);
const REACT_INSTANCE_MEMBER_NAMES = new Set(["props", "state", "context", "refs", "updater"]);
const INSTANCE_REFLECTION_MEMBER_NAMES = new Set(["constructor", "__proto__", "prototype"]);
const NATIVE_TIMER_PROVIDERS_BY_RECEIVER: ReadonlyMap<string, ReadonlyArray<string>> = new Map([
  ["globalThis", ["web", "node"]],
  ["window", ["web"]],
  ["self", ["web"]],
  ["global", ["node"]],
]);
const STABLE_GLOBAL_MEMBER_NAMES = new Set(["body", "documentElement", "visualViewport"]);
const MOUNT_LOCAL_RESOURCE_FACTORY_NAMES = new Set(["initPlaces", "places"]);
const COMPONENT_MUTATION_METHOD_NAMES = new Set(["forceUpdate", "setState"]);
const MOBX_REACT_MODULE = "mobx-react";
const DISPOSE_ON_UNMOUNT_NAME = "disposeOnUnmount";

interface ListenerMethodSignature {
  releaseMethodName: string;
  identityArgumentKinds: ReadonlyArray<"event" | "handler">;
  captureOptionsIndex?: number;
}

const MEDIA_QUERY_LISTENER_ARGUMENT_KINDS: ReadonlyArray<"event" | "handler"> = ["handler"];

const LISTENER_REGISTRATION_SIGNATURES = new Map<string, ListenerMethodSignature>([
  [
    "addEventListener",
    {
      releaseMethodName: "removeEventListener",
      identityArgumentKinds: ["event", "handler"],
      captureOptionsIndex: 2,
    },
  ],
  [
    "addListener",
    { releaseMethodName: "removeListener", identityArgumentKinds: ["event", "handler"] },
  ],
  [
    "prependListener",
    { releaseMethodName: "removeListener", identityArgumentKinds: ["event", "handler"] },
  ],
  [
    "prependOnceListener",
    { releaseMethodName: "removeListener", identityArgumentKinds: ["event", "handler"] },
  ],
  ["on", { releaseMethodName: "off", identityArgumentKinds: ["event", "handler"] }],
  ["once", { releaseMethodName: "off", identityArgumentKinds: ["event", "handler"] }],
  ["subscribe", { releaseMethodName: "unsubscribe", identityArgumentKinds: ["handler"] }],
]);
const LISTENER_RELEASE_SIGNATURES = new Map<string, ListenerMethodSignature>([
  [
    "removeEventListener",
    {
      releaseMethodName: "removeEventListener",
      identityArgumentKinds: ["event", "handler"],
      captureOptionsIndex: 2,
    },
  ],
  [
    "removeListener",
    { releaseMethodName: "removeListener", identityArgumentKinds: ["event", "handler"] },
  ],
  ["off", { releaseMethodName: "off", identityArgumentKinds: ["event", "handler"] }],
  ["unsubscribe", { releaseMethodName: "unsubscribe", identityArgumentKinds: ["handler"] }],
]);
const EVENT_EMITTER_REGISTRATION_METHOD_NAMES = new Set([
  "addListener",
  "on",
  "once",
  "prependListener",
  "prependOnceListener",
]);
const EVENT_EMITTER_RELEASE_METHOD_NAMES = new Map<string, ReadonlyArray<string>>([
  ["addListener", ["removeListener", "off"]],
  ["on", ["off", "removeListener"]],
  ["once", ["off", "removeListener"]],
  ["prependListener", ["off", "removeListener"]],
  ["prependOnceListener", ["off", "removeListener"]],
]);
const REACT_NATIVE_SUBSCRIPTION_RECEIVER_NAMES = new Set([
  "AccessibilityInfo",
  "AppState",
  "Appearance",
  "BackHandler",
  "Dimensions",
  "Keyboard",
  "Linking",
  "NetInfo",
]);

interface MountHazard {
  isAcquiredAfterSuspension: boolean;
  node: EsTreeNodeOfType<"CallExpression">;
  releaseKeys: ReadonlyArray<string>;
  listenerIdentityKey: string | null;
  registrationCount: number;
}

interface InvocationSuspensionState {
  canInvokeAfterSuspension: boolean;
  canInvokeBeforeSuspension: boolean;
}

interface ClassSuspensionAnalysis {
  callsByFunction: Map<EsTreeNode, EsTreeNode[]> | null;
  resultsByMount: Map<EsTreeNode, Map<EsTreeNode, boolean>>;
}

const isAfterAwaitInEnclosingFunction = (node: EsTreeNode, context: RuleContext): boolean => {
  const functionNode = findEnclosingFunction(node);
  if (!functionNode) return false;
  const earlierAwaitNodes: EsTreeNodeOfType<"AwaitExpression">[] = [];
  walkOwnFunctionScope(functionNode, (candidate) => {
    if (isNodeOfType(candidate, "AwaitExpression") && candidate.range[0] < node.range[0]) {
      earlierAwaitNodes.push(candidate);
    }
  });
  if (earlierAwaitNodes.length === 0) return false;
  const functionCfg = context.cfg?.cfgFor(functionNode);
  const targetBlock = functionCfg?.blockOf(node);
  if (!functionCfg || !targetBlock) return true;
  const reachableBlocksFromEntry = new Set([functionCfg.entry]);
  const pendingEntryBlocks = [functionCfg.entry];
  while (pendingEntryBlocks.length > 0) {
    const currentBlock = pendingEntryBlocks.pop();
    if (!currentBlock) break;
    for (const edge of currentBlock.successors) {
      if (reachableBlocksFromEntry.has(edge.to)) continue;
      reachableBlocksFromEntry.add(edge.to);
      pendingEntryBlocks.push(edge.to);
    }
  }
  let hasReachableEarlierAwait = false;
  for (const candidate of earlierAwaitNodes) {
    if (hasReachableEarlierAwait) break;
    const awaitBlock = functionCfg.blockOf(candidate);
    if (!awaitBlock || !reachableBlocksFromEntry.has(awaitBlock)) continue;
    if (awaitBlock === targetBlock) {
      hasReachableEarlierAwait = true;
      break;
    }
    const visitedBlocks = new Set([awaitBlock]);
    const pendingBlocks: BasicBlock[] = [awaitBlock];
    while (pendingBlocks.length > 0) {
      const currentBlock: BasicBlock | undefined = pendingBlocks.pop();
      if (!currentBlock) break;
      for (const edge of currentBlock.successors) {
        if (edge.to === targetBlock) {
          hasReachableEarlierAwait = true;
          break;
        }
        if (visitedBlocks.has(edge.to)) continue;
        visitedBlocks.add(edge.to);
        pendingBlocks.push(edge.to);
      }
    }
  }
  return hasReachableEarlierAwait;
};

const getBareCalleeName = (node: EsTreeNode): string | null => {
  if (!isNodeOfType(node, "CallExpression")) return null;
  const callee = stripParenExpression(node.callee);
  return isNodeOfType(callee, "Identifier") ? callee.name : null;
};

const isImportedMobxRunInActionCall = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const calleeName = getBareCalleeName(node);
  const callee = isNodeOfType(node, "CallExpression") ? stripParenExpression(node.callee) : null;
  return Boolean(
    calleeName &&
    isNodeOfType(callee, "Identifier") &&
    scopes.symbolFor(callee)?.kind === "import" &&
    getImportedNameFromModule(node, calleeName, "mobx") === "runInAction",
  );
};

// Timers are registered either bare (`setInterval(...)`) or via the global
// object (`window.setInterval(...)`, the TS idiom for a `number` timer id).
const getTimerIdentifierAliasName = (
  identifier: EsTreeNodeOfType<"Identifier">,
  scopes: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): string | null => {
  if (scopes.isGlobalReference(identifier)) return identifier.name;
  const symbol = scopes.symbolFor(identifier);
  if (
    !symbol ||
    symbol.kind !== "const" ||
    visitedSymbolIds.has(symbol.id) ||
    symbol.references.some((reference) => reference.flag !== "read")
  ) {
    return null;
  }
  visitedSymbolIds.add(symbol.id);
  const declaration = symbol.declarationNode;
  if (
    isNodeOfType(declaration, "VariableDeclarator") &&
    declaration.id !== symbol.bindingIdentifier
  ) {
    const property = symbol.bindingIdentifier.parent;
    const objectPattern = property?.parent;
    const source = declaration.init ? stripParenExpression(declaration.init) : null;
    if (
      isNodeOfType(property, "Property") &&
      isNodeOfType(objectPattern, "ObjectPattern") &&
      isNodeOfType(source, "Identifier") &&
      GLOBAL_OBJECT_NAMES.has(source.name) &&
      scopes.isGlobalReference(source)
    ) {
      return getStaticPropertyKeyName(property, { allowComputedString: true });
    }
    return null;
  }
  const initializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
  if (isNodeOfType(initializer, "Identifier")) {
    return getTimerIdentifierAliasName(initializer, scopes, visitedSymbolIds);
  }
  if (!isNodeOfType(initializer, "MemberExpression")) return null;
  const receiver = stripParenExpression(initializer.object);
  return isNodeOfType(receiver, "Identifier") &&
    GLOBAL_OBJECT_NAMES.has(receiver.name) &&
    scopes.isGlobalReference(receiver)
    ? getStaticPropertyName(initializer)
    : null;
};

const getTimerCalleeName = (node: EsTreeNode, scopes: ScopeAnalysis): string | null => {
  if (!isNodeOfType(node, "CallExpression")) return null;
  const callee = stripParenExpression(node.callee);
  const bareName = getBareCalleeName(node);
  if (bareName && isNodeOfType(callee, "Identifier")) {
    return getTimerIdentifierAliasName(callee, scopes);
  }
  if (!isNodeOfType(callee, "MemberExpression")) return null;
  const receiver = stripParenExpression(callee.object);
  if (
    !isNodeOfType(receiver, "Identifier") ||
    !GLOBAL_OBJECT_NAMES.has(receiver.name) ||
    findVariableInitializer(receiver, receiver.name)
  ) {
    return null;
  }
  return getStaticPropertyName(callee);
};

const timerHandleReleaseKeys = (
  call: EsTreeNodeOfType<"CallExpression">,
  timerCalleeName: string,
  handleKey: string | null,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): ReadonlyArray<string> => {
  if (!handleKey) return [];
  const exactReleaseName =
    timerCalleeName === "setInterval"
      ? "clearInterval"
      : timerCalleeName === "setTimeout"
        ? "clearTimeout"
        : timerCalleeName;
  const releaseKeys = [`timer:${exactReleaseName}:${handleKey}`];
  if (
    call.optional ||
    (TIMER_CLEANUP_CALLEE_NAMES.has(timerCalleeName) && call.arguments.length !== 1) ||
    !classBody ||
    getClassBodyIndex(classBody).hasOpaqueTimerInstanceAccess
  ) {
    return releaseKeys;
  }

  if (TIMER_CALLEE_NAMES_REQUIRING_CLEANUP.has(timerCalleeName)) {
    const enclosingMember = getEnclosingClassMember(call, classBody);
    const memberName = enclosingMember ? getClassMemberName(enclosingMember) : null;
    if (
      !enclosingMember ||
      (memberName !== "constructor" && memberName !== "componentDidMount") ||
      findEnclosingFunction(call) !== getMemberFunction(enclosingMember) ||
      findEnclosingRepeatingLoop(call)
    ) {
      return releaseKeys;
    }
  }

  const timer = getClosedGlobalTimerCall(call, scopes);
  if (timer?.name === timerCalleeName) {
    for (const provider of NATIVE_TIMER_PROVIDERS_BY_RECEIVER.get(timer.realm) ?? []) {
      releaseKeys.push(`timer:timeout-or-interval:${provider}:${handleKey}`);
    }
  }
  return releaseKeys;
};

interface ClassInstanceWrite {
  readonly node: EsTreeNode;
  readonly enclosingMemberName: string | null;
  readonly isAssignment: boolean;
}

interface ClassBodyIndex {
  readonly accessorNames: ReadonlySet<string>;
  readonly memberFunctionsByName: ReadonlyMap<string, EsTreeNode>;
  readonly instanceWritesByName: ReadonlyMap<string, ReadonlyArray<ClassInstanceWrite>>;
  readonly hasOpaqueTimerInstanceAccess: boolean;
}

const classBodyIndexCache = new WeakMap<EsTreeNode, ClassBodyIndex>();

const getClassBodyIndex = (classBody: EsTreeNode): ClassBodyIndex => {
  const cachedIndex = classBodyIndexCache.get(classBody);
  if (cachedIndex) return cachedIndex;
  const accessorNames = new Set<string>();
  const memberFunctionsByName = new Map<string, EsTreeNode>();
  const instanceWritesByName = new Map<string, ClassInstanceWrite[]>();
  const calledInstanceMemberNames = new Set<string>();
  let hasOpaqueTimerInstanceAccess = false;
  if (isNodeOfType(classBody, "ClassBody")) {
    for (const member of classBody.body) {
      const memberName = getClassMemberName(member);
      if (!memberName) continue;
      if (
        isNodeOfType(member, "MethodDefinition") &&
        (member.kind === "get" || member.kind === "set")
      ) {
        accessorNames.add(memberName);
      }
      if (
        (isNodeOfType(member, "MethodDefinition") || isNodeOfType(member, "PropertyDefinition")) &&
        member.value &&
        isFunctionLike(member.value)
      ) {
        memberFunctionsByName.set(memberName, member.value);
      }
    }
    walkAst(classBody, (candidate) => {
      if (isNodeOfType(candidate, "ThisExpression")) {
        const receiver = findTransparentExpressionRoot(candidate);
        const member = receiver.parent;
        if (!isNodeOfType(member, "MemberExpression") || member.object !== receiver) {
          hasOpaqueTimerInstanceAccess = true;
        } else {
          const memberName = getStaticPropertyName(member);
          const memberReference = findTransparentExpressionRoot(member);
          const consumer = memberReference.parent;
          if (!memberName || memberName === "componentDidMount" || memberName === "constructor") {
            hasOpaqueTimerInstanceAccess = true;
          } else if (
            isNodeOfType(consumer, "CallExpression") &&
            consumer.callee === memberReference
          ) {
            calledInstanceMemberNames.add(memberName);
          } else if (
            isWithinAssignmentTarget(memberReference) &&
            !(
              isNodeOfType(consumer, "AssignmentExpression") && consumer.left === memberReference
            ) &&
            !isNodeOfType(consumer, "UpdateExpression")
          ) {
            hasOpaqueTimerInstanceAccess = true;
          }
        }
      }
      const target = isNodeOfType(candidate, "AssignmentExpression")
        ? stripParenExpression(candidate.left)
        : isNodeOfType(candidate, "UpdateExpression")
          ? stripParenExpression(candidate.argument)
          : null;
      if (
        !isNodeOfType(target, "MemberExpression") ||
        !isNodeOfType(stripParenExpression(target.object), "ThisExpression")
      ) {
        return;
      }
      const memberName = getStaticPropertyName(target);
      if (!memberName) return;
      const enclosingMember = getEnclosingClassMember(candidate, classBody);
      const writes = instanceWritesByName.get(memberName) ?? [];
      writes.push({
        node: candidate,
        enclosingMemberName: enclosingMember ? getClassMemberName(enclosingMember) : null,
        isAssignment: isNodeOfType(candidate, "AssignmentExpression"),
      });
      instanceWritesByName.set(memberName, writes);
    });
  }
  const index: ClassBodyIndex = {
    accessorNames,
    memberFunctionsByName,
    instanceWritesByName,
    hasOpaqueTimerInstanceAccess:
      hasOpaqueTimerInstanceAccess ||
      [...calledInstanceMemberNames].some(
        (memberName) =>
          accessorNames.has(memberName) ||
          instanceWritesByName.has(memberName) ||
          (!memberFunctionsByName.has(memberName) &&
            !COMPONENT_MUTATION_METHOD_NAMES.has(memberName)),
      ),
  };
  classBodyIndexCache.set(classBody, index);
  return index;
};

// A `setTimeout` is a hazard only when its callback actually mutates the
// component — `this.setState(...)`, `runInAction(...)`, or any direct
// `this.<action>(...)` call. A one-shot field write (`this.x = true`) or a
// ref/focus nudge (`this.inputRef.current?.focus()`) leaks nothing.
const classMemberFunction = (
  classBody: EsTreeNode | null,
  memberName: string,
  reference?: EsTreeNode,
): EsTreeNode | null => {
  if (!classBody || !isNodeOfType(classBody, "ClassBody")) return null;
  const classBodyIndex = getClassBodyIndex(classBody);
  const matchingFunction = classBodyIndex.memberFunctionsByName.get(memberName);
  if (!matchingFunction) return null;
  const isReassigned = (classBodyIndex.instanceWritesByName.get(memberName) ?? []).some(
    (write) => write.isAssignment && (!reference || write.node.range[0] <= reference.range[0]),
  );
  return isReassigned ? null : matchingFunction;
};

const walkClassSynchronousFlow = (
  root: EsTreeNode,
  classBody: EsTreeNode | null,
  visitor: (node: EsTreeNode) => void | false,
  visitedFunctions = new Set<EsTreeNode>(),
): void => {
  if (visitedFunctions.has(root)) return;
  visitedFunctions.add(root);
  walkSynchronousCallbackFlow(root, (node) => {
    const result = visitor(node);
    if (result === false || !isNodeOfType(node, "CallExpression")) return result;
    const callee = stripParenExpression(node.callee);
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      !isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
    ) {
      return;
    }
    const memberName = getStaticPropertyName(callee);
    const memberFunction = memberName ? classMemberFunction(classBody, memberName, node) : null;
    if (memberFunction) {
      walkClassSynchronousFlow(memberFunction, classBody, visitor, visitedFunctions);
    }
  });
};

const collectSuspendedClassHelperNodes = (
  root: EsTreeNode,
  classBody: EsTreeNode | null,
  context: RuleContext,
): Set<EsTreeNode> => {
  const suspendedNodes = new Set<EsTreeNode>();
  const visitedFunctions = new Map<EsTreeNode, boolean>();
  const visitFlow = (flowRoot: EsTreeNode, isCalledAfterSuspension: boolean): void => {
    const previousSuspensionState = visitedFunctions.get(flowRoot);
    if (previousSuspensionState === true || previousSuspensionState === isCalledAfterSuspension) {
      return;
    }
    visitedFunctions.set(flowRoot, isCalledAfterSuspension);
    walkSynchronousCallbackFlow(flowRoot, (node) => {
      if (context.cfg && !isNodeReachableWithinFunction(node, context)) return false;
      if (isCalledAfterSuspension) suspendedNodes.add(node);
      if (!isNodeOfType(node, "CallExpression")) return;
      const callee = stripParenExpression(node.callee);
      if (
        !isNodeOfType(callee, "MemberExpression") ||
        !isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
      ) {
        return;
      }
      const memberName = getStaticPropertyName(callee);
      const memberFunction = memberName ? classMemberFunction(classBody, memberName, node) : null;
      if (memberFunction) {
        visitFlow(
          memberFunction,
          isCalledAfterSuspension || isAfterAwaitInEnclosingFunction(node, context),
        );
      }
    });
  };
  visitFlow(root, false);
  return suspendedNodes;
};

const isEnclosingFunctionInvokedAfterSuspension = (
  node: EsTreeNode,
  mountBody: EsTreeNode,
  classBody: EsTreeNode | null,
  context: RuleContext,
  analysis: ClassSuspensionAnalysis,
): boolean => {
  const targetFunction = findEnclosingFunction(node);
  const mountFunction = findEnclosingFunction(mountBody);
  if (!targetFunction || !mountFunction || targetFunction === mountFunction) return false;
  let results = analysis.resultsByMount.get(mountBody);
  if (!results) {
    results = new Map();
    analysis.resultsByMount.set(mountBody, results);
  }
  const cachedResult = results.get(targetFunction);
  if (cachedResult !== undefined) return cachedResult;
  if (!analysis.callsByFunction) {
    const callsByFunction = new Map<EsTreeNode, EsTreeNode[]>();
    walkAst(classBody ?? mountBody, (candidate) => {
      if (!isNodeOfType(candidate, "CallExpression")) return;
      const callee = stripParenExpression(candidate.callee);
      const invokedFunction = isNodeOfType(callee, "Identifier")
        ? resolveExactLocalFunction(callee, context.scopes)
        : isNodeOfType(callee, "MemberExpression") &&
            isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
          ? classMemberFunction(classBody, getStaticPropertyName(callee) ?? "", candidate)
          : null;
      if (!invokedFunction) return;
      const calls = callsByFunction.get(invokedFunction) ?? [];
      calls.push(candidate);
      callsByFunction.set(invokedFunction, calls);
    });
    analysis.callsByFunction = callsByFunction;
  }
  const callsByFunction = analysis.callsByFunction;
  const invocationStates = new Map<EsTreeNode, InvocationSuspensionState>();
  const activeFunctions = new Set<EsTreeNode>();
  const resolveInvocationState = (functionNode: EsTreeNode): InvocationSuspensionState => {
    if (functionNode === mountFunction) {
      return { canInvokeAfterSuspension: false, canInvokeBeforeSuspension: true };
    }
    const cachedState = invocationStates.get(functionNode);
    if (cachedState) return cachedState;
    if (activeFunctions.has(functionNode)) {
      return { canInvokeAfterSuspension: false, canInvokeBeforeSuspension: false };
    }
    activeFunctions.add(functionNode);
    const state: InvocationSuspensionState = {
      canInvokeAfterSuspension: false,
      canInvokeBeforeSuspension: false,
    };
    for (const candidate of callsByFunction.get(functionNode) ?? []) {
      const callerFunction = findEnclosingFunction(candidate);
      if (!callerFunction) continue;
      const callerState = resolveInvocationState(callerFunction);
      if (callerState.canInvokeAfterSuspension) state.canInvokeAfterSuspension = true;
      if (!callerState.canInvokeBeforeSuspension) continue;
      if (isAfterAwaitInEnclosingFunction(candidate, context)) {
        state.canInvokeAfterSuspension = true;
      } else {
        state.canInvokeBeforeSuspension = true;
      }
    }
    activeFunctions.delete(functionNode);
    invocationStates.set(functionNode, state);
    return state;
  };
  const result = resolveInvocationState(targetFunction).canInvokeAfterSuspension;
  results.set(targetFunction, result);
  return result;
};

const functionSetsComponentState = (
  functionNode: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
  visitedFunctions = new Set<EsTreeNode>(),
): boolean => {
  if (visitedFunctions.has(functionNode)) return false;
  visitedFunctions.add(functionNode);
  let mutates = false;
  walkSynchronousCallbackFlow(functionNode, (node: EsTreeNode) => {
    if (mutates) return false;
    if (isImportedMobxRunInActionCall(node, scopes)) {
      mutates = true;
      return false;
    }
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = stripParenExpression(node.callee);
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      !isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
    ) {
      return;
    }
    const memberName = getStaticPropertyName(callee);
    if (memberName && COMPONENT_MUTATION_METHOD_NAMES.has(memberName)) {
      mutates = true;
      return false;
    }
    const nestedFunction = memberName ? classMemberFunction(classBody, memberName, node) : null;
    if (
      nestedFunction &&
      functionSetsComponentState(nestedFunction, classBody, scopes, visitedFunctions)
    ) {
      mutates = true;
      return false;
    }
  });
  return mutates;
};

const resolveTimeoutCallbackFunction = (
  callback: EsTreeNode,
  classBody: EsTreeNode | null,
  visitedExpressions = new Set<EsTreeNode>(),
): EsTreeNode | null => {
  const expression = stripParenExpression(callback);
  if (visitedExpressions.has(expression)) return null;
  visitedExpressions.add(expression);
  if (isFunctionLike(expression)) return expression;
  if (isNodeOfType(expression, "Identifier")) {
    const initializer = findVariableInitializer(expression, expression.name)?.initializer;
    return initializer
      ? resolveTimeoutCallbackFunction(initializer, classBody, visitedExpressions)
      : null;
  }
  const callee = isNodeOfType(expression, "CallExpression")
    ? stripParenExpression(expression.callee)
    : null;
  const boundTarget =
    isNodeOfType(expression, "CallExpression") &&
    isNodeOfType(callee, "MemberExpression") &&
    getStaticPropertyName(callee) === "bind" &&
    expression.arguments?.[0] &&
    isNodeOfType(stripParenExpression(expression.arguments[0] as EsTreeNode), "ThisExpression")
      ? stripParenExpression(callee.object)
      : null;
  const methodReference = boundTarget ?? expression;
  const memberName =
    isNodeOfType(methodReference, "MemberExpression") &&
    isNodeOfType(stripParenExpression(methodReference.object), "ThisExpression")
      ? getStaticPropertyName(methodReference)
      : null;
  return memberName ? classMemberFunction(classBody, memberName, expression) : null;
};

const timeoutCallbackMutatesComponent = (
  callback: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
): boolean => {
  const resolvedCallback = resolveTimeoutCallbackFunction(callback, classBody);
  if (!isFunctionLike(resolvedCallback)) return false;
  const body = resolvedCallback.body;
  if (!body) return false;
  let mutates = false;
  walkSynchronousCallbackFlow(body, (node) => {
    if (mutates) return;
    if (isImportedMobxRunInActionCall(node, scopes)) {
      mutates = true;
      return;
    }
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = stripParenExpression(node.callee);
    if (
      isNodeOfType(callee, "MemberExpression") &&
      isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
    ) {
      // `this.focusInput()` — resolve the instance method; a ref/DOM nudge
      // that never calls setState/runInAction mutates nothing when it
      // fires after unmount.
      const memberName = getStaticPropertyName(callee);
      if (memberName && COMPONENT_MUTATION_METHOD_NAMES.has(memberName)) {
        mutates = true;
        return;
      }
      const memberFunction = memberName ? classMemberFunction(classBody, memberName, node) : null;
      if (memberFunction && !functionSetsComponentState(memberFunction, classBody, scopes)) return;
      mutates = true;
    }
  });
  return mutates;
};

// Variables declared inside the synchronous mount flow whose values never
// escape it (never assigned onto `this` or another object): a listener
// registered on such a locally constructed emitter dies with the component,
// so it needs no teardown.
const collectMountLocalReceiverSymbolIds = (
  mountBody: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
): Set<number> => {
  const declaredSymbolIds = new Set<number>();
  const escapedSymbolIds = new Set<number>();
  walkClassSynchronousFlow(mountBody, classBody, (node) => {
    if (isNodeOfType(node, "VariableDeclarator")) {
      const initializer = node.init ? stripParenExpression(node.init as EsTreeNode) : null;
      const initializerCallee = isNodeOfType(initializer, "CallExpression")
        ? stripParenExpression(initializer.callee)
        : null;
      if (
        initializer &&
        (isNodeOfType(initializer, "NewExpression") ||
          isNodeOfType(initializer, "ObjectExpression") ||
          isNodeOfType(initializer, "ArrayExpression") ||
          (isNodeOfType(initializer, "CallExpression") &&
            isNodeOfType(initializerCallee, "Identifier") &&
            MOUNT_LOCAL_RESOURCE_FACTORY_NAMES.has(initializerCallee.name)))
      ) {
        const declaredNames = new Set<string>();
        collectPatternNames(node.id, declaredNames);
        const declarationScope = scopes.scopeFor(node);
        for (const declaredName of declaredNames) {
          const symbol = declarationScope.symbolsByName.get(declaredName);
          if (symbol) declaredSymbolIds.add(symbol.id);
        }
      } else if (isNodeOfType(initializer, "Identifier")) {
        const initializerSymbol = scopes.symbolFor(initializer);
        if (initializerSymbol && declaredSymbolIds.has(initializerSymbol.id)) {
          const declaredNames = new Set<string>();
          collectPatternNames(node.id, declaredNames);
          const declarationScope = scopes.scopeFor(node);
          for (const declaredName of declaredNames) {
            const symbol = declarationScope.symbolsByName.get(declaredName);
            if (symbol) declaredSymbolIds.add(symbol.id);
          }
        }
      }
    }
    if (isNodeOfType(node, "AssignmentExpression") && isNodeOfType(node.left, "MemberExpression")) {
      const assignedValue = stripParenExpression(node.right);
      const assignedSymbol = isNodeOfType(assignedValue, "Identifier")
        ? scopes.symbolFor(assignedValue)
        : null;
      if (assignedSymbol) escapedSymbolIds.add(assignedSymbol.id);
    }
    if (isNodeOfType(node, "CallExpression")) {
      for (const argument of node.arguments ?? []) {
        const argumentExpression = stripParenExpression(argument as EsTreeNode);
        const argumentSymbol = isNodeOfType(argumentExpression, "Identifier")
          ? scopes.symbolFor(argumentExpression)
          : null;
        if (argumentSymbol && declaredSymbolIds.has(argumentSymbol.id)) {
          escapedSymbolIds.add(argumentSymbol.id);
        }
      }
    }
  });
  for (const escapedSymbolId of escapedSymbolIds) declaredSymbolIds.delete(escapedSymbolId);
  return declaredSymbolIds;
};

// `addEventListener` immediately paired with `removeEventListener` for the
// same event in the same mount body (passive-support detection) leaves
// nothing registered.
const getRootThisMemberName = (node: EsTreeNode): string | null => {
  let expression = stripParenExpression(node);
  while (isNodeOfType(expression, "MemberExpression")) {
    const receiver = stripParenExpression(expression.object);
    if (isNodeOfType(receiver, "ThisExpression")) return getStaticPropertyName(expression);
    expression = receiver;
  }
  return null;
};

const isStableInstanceMember = (
  memberName: string,
  reference: EsTreeNode,
  classBody: EsTreeNode | null,
): boolean => {
  if (memberName === "props" || memberName === "state") return false;
  if (!isNodeOfType(classBody, "ClassBody")) return true;
  const classBodyIndex = getClassBodyIndex(classBody);
  if (classBodyIndex.accessorNames.has(memberName)) return false;
  const referenceMember = getEnclosingClassMember(reference, classBody);
  const referenceMemberName = referenceMember ? getClassMemberName(referenceMember) : null;
  return !(classBodyIndex.instanceWritesByName.get(memberName) ?? []).some(
    ({ node, enclosingMemberName }) => {
      const isBeforeMountReference =
        referenceMemberName === "componentDidMount" &&
        enclosingMemberName === "componentDidMount" &&
        node.range[0] <= reference.range[0];
      const isBeforeConstructorReference =
        referenceMemberName === "constructor" &&
        enclosingMemberName === "constructor" &&
        node.range[0] <= reference.range[0];
      const isMountInitializationForUnmount =
        referenceMemberName === "componentWillUnmount" &&
        enclosingMemberName === "componentDidMount";
      const isAfterUnmountReference =
        referenceMemberName === "componentWillUnmount" &&
        enclosingMemberName === "componentWillUnmount" &&
        node.range[0] > reference.range[0];
      const isUnmountWriteAfterAcquisition =
        (referenceMemberName === "constructor" || referenceMemberName === "componentDidMount") &&
        enclosingMemberName === "componentWillUnmount";
      return (
        !(enclosingMemberName === "constructor" && referenceMemberName !== "constructor") &&
        !isBeforeMountReference &&
        !isBeforeConstructorReference &&
        !isMountInitializationForUnmount &&
        !isAfterUnmountReference &&
        !isUnmountWriteAfterAcquisition
      );
    },
  );
};

const isUnconditionalInstanceAliasAssignment = (
  assignment: EsTreeNode,
  classBody: EsTreeNode | null,
): boolean => {
  if (!isNodeOfType(classBody, "ClassBody")) return false;
  let current = assignment.parent;
  while (current && current !== classBody) {
    if (isFunctionLike(current)) {
      return current.parent?.parent === classBody;
    }
    if (
      isNodeOfType(current, "IfStatement") ||
      isNodeOfType(current, "ConditionalExpression") ||
      isNodeOfType(current, "LogicalExpression") ||
      isNodeOfType(current, "SwitchStatement") ||
      isNodeOfType(current, "TryStatement") ||
      isNodeOfType(current, "CatchClause") ||
      isNodeOfType(current, "ForStatement") ||
      isNodeOfType(current, "ForInStatement") ||
      isNodeOfType(current, "ForOfStatement") ||
      isNodeOfType(current, "WhileStatement") ||
      isNodeOfType(current, "DoWhileStatement")
    ) {
      return false;
    }
    current = current.parent;
  }
  return false;
};

const getStableInstanceAlias = (
  identifier: EsTreeNodeOfType<"Identifier">,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): EsTreeNode | null => {
  const symbol = scopes.symbolFor(identifier);
  if (!symbol || symbol.kind !== "const") return null;
  const assignments = symbol.references.flatMap((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const parent = referenceRoot.parent;
    if (
      !isNodeOfType(parent, "AssignmentExpression") ||
      parent.right !== referenceRoot ||
      !isNodeOfType(parent.left, "MemberExpression") ||
      !isNodeOfType(stripParenExpression(parent.left.object), "ThisExpression") ||
      !isUnconditionalInstanceAliasAssignment(parent, classBody)
    ) {
      return [];
    }
    const memberName = getStaticPropertyName(parent.left);
    return memberName && isStableInstanceMember(memberName, parent.left, classBody) ? [parent] : [];
  });
  if (assignments.length !== 1) return null;
  const assignment = assignments[0];
  if (!assignment || !isNodeOfType(assignment, "AssignmentExpression")) return null;
  const declarationFunction = findEnclosingFunction(symbol.declarationNode);
  if (!declarationFunction || findEnclosingFunction(assignment) !== declarationFunction)
    return null;
  const intervalStart = Math.min(identifier.range[0], assignment.range[0]);
  const intervalEnd = Math.max(identifier.range[0], assignment.range[0]);
  let hasInterveningAwait = false;
  walkOwnFunctionScope(declarationFunction, (candidate) => {
    if (
      isNodeOfType(candidate, "AwaitExpression") &&
      candidate.range[0] > intervalStart &&
      candidate.range[0] < intervalEnd
    ) {
      hasInterveningAwait = true;
      return false;
    }
  });
  return hasInterveningAwait ? null : assignment.left;
};

const serializeLifecycleReference = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
  visitedSymbolIds = new Set<number>(),
): string | null => {
  const expression = stripParenExpression(node);
  if (isNodeOfType(expression, "Identifier")) {
    const symbol = scopes.symbolFor(expression);
    if (!symbol) return expression.name;
    const instanceAlias = getStableInstanceAlias(expression, scopes, classBody);
    if (instanceAlias) {
      return serializeLifecycleReference(instanceAlias, scopes, classBody, visitedSymbolIds);
    }
    if (
      symbol.kind === "const" &&
      symbol.initializer &&
      isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
      symbol.declarationNode.id === symbol.bindingIdentifier &&
      !visitedSymbolIds.has(symbol.id)
    ) {
      visitedSymbolIds.add(symbol.id);
      const initializer = stripParenExpression(symbol.initializer);
      if (
        isNodeOfType(initializer, "Identifier") ||
        isNodeOfType(initializer, "MemberExpression")
      ) {
        return serializeLifecycleReference(initializer, scopes, classBody, visitedSymbolIds);
      }
      return `${expression.name}#${symbol.id}`;
    }
    if (symbol.kind === "const") return `${expression.name}#${symbol.id}`;
    if (
      symbol.kind === "function" &&
      symbol.references.every((reference) => reference.flag === "read")
    ) {
      return `${expression.name}#${symbol.id}`;
    }
    return symbol.kind === "import" ? `${expression.name}#${symbol.id}` : null;
  }
  if (isNodeOfType(expression, "ThisExpression")) return "this";
  if (!isNodeOfType(expression, "MemberExpression")) return null;
  const rootMemberName = getRootThisMemberName(expression);
  if (!rootMemberName) {
    const receiver = stripParenExpression(expression.object);
    const propertyName = getStaticPropertyName(expression);
    if (
      !isNodeOfType(receiver, "Identifier") ||
      !scopes.isGlobalReference(receiver) ||
      !propertyName ||
      !STABLE_GLOBAL_MEMBER_NAMES.has(propertyName)
    ) {
      return null;
    }
    return `${receiver.name}.${propertyName}`;
  }
  if (
    rootMemberName &&
    (!isNodeOfType(stripParenExpression(expression.object), "ThisExpression") ||
      !isStableInstanceMember(rootMemberName, expression, classBody))
  ) {
    return null;
  }
  const receiverKey = serializeLifecycleReference(
    expression.object,
    scopes,
    classBody,
    visitedSymbolIds,
  );
  const propertyName = getStaticPropertyName(expression);
  return receiverKey && propertyName ? `${receiverKey}.${propertyName}` : null;
};

const serializeListenerIdentityPart = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): string | null => {
  const expression = stripParenExpression(node);
  if (isNodeOfType(expression, "Literal")) return JSON.stringify(expression.value);
  return serializeLifecycleReference(expression, scopes, classBody);
};

const serializeLifecycleEventKey = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): string | null => {
  const expression = stripParenExpression(node);
  if (isNodeOfType(expression, "Literal") && typeof expression.value === "string") {
    return `literal:${expression.value}`;
  }
  if (isNodeOfType(expression, "TemplateLiteral") && expression.expressions.length === 0) {
    return `literal:${expression.quasis[0]?.value.cooked ?? ""}`;
  }
  const referenceKey = serializeLifecycleReference(expression, scopes, classBody);
  return referenceKey ? `reference:${referenceKey}` : null;
};

const opaqueCaptureOptionsKey = (options: EsTreeNode, scopes: ScopeAnalysis): string | null => {
  const expression = stripParenExpression(options);
  if (!isNodeOfType(expression, "Identifier")) return null;
  const symbol = scopes.symbolFor(expression);
  if (
    !symbol ||
    hasSymbolWriteBefore(symbol, expression, scopes) ||
    hasPossibleStaticPropertyWriteBefore(expression, "capture", expression, scopes)
  ) {
    return null;
  }
  const referenceKey = serializeReferenceKey({ node: expression, scopes });
  return referenceKey ? `options:${referenceKey}` : null;
};

const isStaticallyFalseCaptureValue = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const expression = stripParenExpression(node);
  if (isNodeOfType(expression, "Literal")) return !expression.value;
  return (
    isNodeOfType(expression, "Identifier") &&
    expression.name === "undefined" &&
    scopes.isGlobalReference(expression)
  );
};

const importedWindowListenerReleasePrefix =
  "listener:removeEventListener:" + IMPORTED_WINDOW_GETTER_KEY_PREFIX;

const getWindowListenerReceiverKey = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
  filename: string | undefined,
): string | null => {
  if (!filename || !isNodeOfType(classBody, "ClassBody")) return null;
  const handler = call.arguments[1];
  if (!handler) return null;
  const memberName = getRootThisMemberName(handler);
  if (
    !memberName ||
    !getClassBodyIndex(classBody).memberFunctionsByName.has(memberName) ||
    !isStableInstanceMember(memberName, handler, classBody)
  )
    return null;
  const declaredHandler = classBody.body.find(
    (member) => getClassMemberName(member) === memberName,
  );
  if (
    (!isNodeOfType(declaredHandler, "MethodDefinition") &&
      !isNodeOfType(declaredHandler, "PropertyDefinition")) ||
    declaredHandler.static ||
    declaredHandler.computed ||
    !isFunctionLike(declaredHandler.value)
  )
    return null;
  const enclosingMember = getEnclosingClassMember(call, classBody);
  if (
    !isNodeOfType(enclosingMember, "MethodDefinition") &&
    !isNodeOfType(enclosingMember, "PropertyDefinition")
  )
    return null;
  let functionNode = findEnclosingFunction(call);
  while (
    functionNode !== enclosingMember.value &&
    isNodeOfType(functionNode, "ArrowFunctionExpression")
  )
    functionNode = findEnclosingFunction(functionNode);
  if (functionNode !== enclosingMember.value) return null;
  return getImportedWindowListenerReceiverKey(call, filename, scopes);
};

const listenerIdentityKey = (
  call: EsTreeNodeOfType<"CallExpression">,
  signature: ListenerMethodSignature,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
  filename?: string,
  receiverKeys?: ReadonlyMap<EsTreeNode, string>,
): string | null => {
  const callee = stripParenExpression(call.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return null;
  const methodName = getStaticPropertyName(callee);
  const effectiveSignature =
    call.arguments.length === 1 && (methodName === "addListener" || methodName === "removeListener")
      ? { ...signature, identityArgumentKinds: MEDIA_QUERY_LISTENER_ARGUMENT_KINDS }
      : signature;
  const maximumArgumentCount =
    effectiveSignature.captureOptionsIndex === undefined
      ? effectiveSignature.identityArgumentKinds.length
      : effectiveSignature.captureOptionsIndex + 1;
  if (
    call.arguments.length < effectiveSignature.identityArgumentKinds.length ||
    call.arguments.length > maximumArgumentCount
  ) {
    return null;
  }
  const receiverKey =
    receiverKeys?.get(stripParenExpression(callee.object)) ??
    serializeListenerIdentityPart(callee.object, scopes, classBody) ??
    getWindowListenerReceiverKey(call, scopes, classBody, filename);
  if (!receiverKey) return null;
  const identityArgumentKeys: string[] = [];
  for (const [argumentIndex, argumentKind] of effectiveSignature.identityArgumentKinds.entries()) {
    const argument = call.arguments?.[argumentIndex];
    if (!argument || isNodeOfType(argument, "SpreadElement")) return null;
    const argumentKey =
      argumentKind === "event"
        ? serializeLifecycleEventKey(argument, scopes, classBody)
        : serializeListenerIdentityPart(argument, scopes, classBody);
    if (!argumentKey) return null;
    identityArgumentKeys.push(argumentKey);
  }
  const identityKey = `${receiverKey}|${identityArgumentKeys.join("|")}`;
  if (effectiveSignature.captureOptionsIndex === undefined) return identityKey;
  const options = call.arguments?.[effectiveSignature.captureOptionsIndex];
  if (options && isNodeOfType(options, "SpreadElement")) return null;
  let captureKey = "false";
  if (options) {
    const unwrappedOptions = stripParenExpression(options);
    if (isStaticallyFalseCaptureValue(unwrappedOptions, scopes)) {
      captureKey = "false";
    } else if (
      isNodeOfType(unwrappedOptions, "Literal") &&
      typeof unwrappedOptions.value === "boolean"
    ) {
      captureKey = String(unwrappedOptions.value);
    } else {
      const optionsObject = resolveStableOptionsObject(options, ["capture"], scopes);
      const opaqueOptionsKey = opaqueCaptureOptionsKey(options, scopes);
      if (!optionsObject) return opaqueOptionsKey ? `${identityKey}|${opaqueOptionsKey}` : null;
      if (
        optionsObject.properties.some(
          (property) =>
            !isNodeOfType(property, "Property") ||
            getStaticPropertyKeyName(property, { allowComputedString: true }) === null,
        )
      ) {
        return opaqueOptionsKey ? `${identityKey}|${opaqueOptionsKey}` : null;
      }
      const captureProperty = optionsObject.properties.find(
        (property) =>
          isNodeOfType(property, "Property") &&
          getStaticPropertyKeyName(property, { allowComputedString: true }) === "capture",
      );
      if (
        captureProperty &&
        isNodeOfType(captureProperty, "Property") &&
        isStaticallyFalseCaptureValue(captureProperty.value, scopes)
      ) {
        captureKey = "false";
      } else if (
        captureProperty &&
        isNodeOfType(captureProperty, "Property") &&
        isNodeOfType(captureProperty.value, "Literal") &&
        typeof captureProperty.value.value === "boolean"
      ) {
        captureKey = String(captureProperty.value.value);
      } else if (captureProperty) {
        return null;
      }
    }
  }
  return `${identityKey}|${captureKey}`;
};

const listenerReleaseKey = (
  call: EsTreeNodeOfType<"CallExpression">,
  signature: ListenerMethodSignature,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
  filename?: string,
  receiverKeys?: ReadonlyMap<EsTreeNode, string>,
): string | null => {
  const identityKey = listenerIdentityKey(
    call,
    signature,
    scopes,
    classBody,
    filename,
    receiverKeys,
  );
  return identityKey ? `listener:${signature.releaseMethodName}:${identityKey}` : null;
};

const listenerRemoveAllKeys = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): ReadonlyArray<string> => {
  const callee = stripParenExpression(call.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return [];
  const receiverKey = serializeLifecycleReference(callee.object, scopes, classBody);
  if (!receiverKey) return [];
  const keys = [`listener:removeAllListeners:${receiverKey}`];
  const eventArgument = call.arguments[0];
  if (!eventArgument || isNodeOfType(eventArgument, "SpreadElement")) return keys;
  const eventKey = serializeLifecycleEventKey(eventArgument, scopes, classBody);
  return eventKey ? [...keys, `listener:removeAllListeners:${receiverKey}|${eventKey}`] : keys;
};

const listenerAbortSignalReleaseKey = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): string | null => {
  const optionsArgument = call.arguments[2];
  if (!optionsArgument || isNodeOfType(optionsArgument, "SpreadElement")) return null;
  const optionsObject = resolveStableOptionsObject(optionsArgument, ["signal"], scopes);
  if (!optionsObject) return null;
  const signalProperty = optionsObject.properties.find(
    (property) =>
      isNodeOfType(property, "Property") &&
      getStaticPropertyKeyName(property, { allowComputedString: true }) === "signal",
  );
  if (!signalProperty || !isNodeOfType(signalProperty, "Property")) return null;
  const signal = stripParenExpression(signalProperty.value);
  if (!isNodeOfType(signal, "MemberExpression") || getStaticPropertyName(signal) !== "signal") {
    return null;
  }
  const controllerKey = serializeLifecycleReference(signal.object, scopes, classBody);
  return controllerKey ? `abort:${controllerKey}` : null;
};

const listenerRegistrationReleaseKeys = (
  call: EsTreeNodeOfType<"CallExpression">,
  methodName: string,
  signature: ListenerMethodSignature,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
  filename?: string,
): ReadonlyArray<string> => {
  const releaseMethodNames = EVENT_EMITTER_RELEASE_METHOD_NAMES.get(methodName) ?? [
    signature.releaseMethodName,
  ];
  const identityKey = listenerIdentityKey(call, signature, scopes, classBody, filename);
  const releaseKeys = identityKey
    ? releaseMethodNames.map((releaseMethodName) => `listener:${releaseMethodName}:${identityKey}`)
    : [];
  const abortReleaseKey =
    methodName === "addEventListener"
      ? listenerAbortSignalReleaseKey(call, scopes, classBody)
      : null;
  if (abortReleaseKey) releaseKeys.push(abortReleaseKey);
  if (!EVENT_EMITTER_REGISTRATION_METHOD_NAMES.has(methodName)) return releaseKeys;
  return [...releaseKeys, ...listenerRemoveAllKeys(call, scopes, classBody)];
};

const storedCallResultReferenceKey = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
): string | null => {
  const expressionRoot = findTransparentExpressionRoot(call);
  const parent = expressionRoot.parent;
  const storageTarget =
    isNodeOfType(parent, "AssignmentExpression") && parent.right === expressionRoot
      ? parent.left
      : isNodeOfType(parent, "VariableDeclarator") && parent.init === expressionRoot
        ? parent.id
        : null;
  return storageTarget ? serializeLifecycleReference(storageTarget, scopes, classBody) : null;
};

const getOwnSynchronousMethod = (
  classBody: EsTreeNodeOfType<"ClassBody">,
  name: string,
): EsTreeNodeOfType<"FunctionExpression"> | null => {
  const matchingMembers = classBody.body.filter((member) => getClassMemberName(member) === name);
  const member = matchingMembers[0];
  return matchingMembers.length === 1 &&
    isNodeOfType(member, "MethodDefinition") &&
    member.kind === "method" &&
    !member.static &&
    !member.computed &&
    isNodeOfType(member.value, "FunctionExpression") &&
    !member.value.async &&
    !member.value.generator
    ? member.value
    : null;
};

const getDirectThisMemberName = (node: EsTreeNode | null | undefined): string | null =>
  isNodeOfType(node, "MemberExpression") &&
  !node.optional &&
  !node.computed &&
  isNodeOfType(node.object, "ThisExpression") &&
  isNodeOfType(node.property, "Identifier")
    ? node.property.name
    : null;

const isClosedReturnedIntervalHandleReleased = (
  node: EsTreeNode,
  classBody: EsTreeNodeOfType<"ClassBody">,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(node, "CallExpression") ||
    node.optional ||
    !isNodeOfType(node.callee, "Identifier") ||
    node.callee.name !== "setInterval" ||
    !scopes.isGlobalReference(node.callee)
  ) {
    return false;
  }
  const returned = findTransparentExpressionRoot(node).parent;
  if (!isNodeOfType(returned, "ReturnStatement")) return false;
  const helperMember = getEnclosingClassMember(returned, classBody);
  const helperName = helperMember && getClassMemberName(helperMember);
  if (!helperName) return false;
  const helper = getOwnSynchronousMethod(classBody, helperName);
  if (!helper || helper.body.body.length !== 1 || helper.body.body[0] !== returned) return false;

  const owner = classBody.parent;
  if (
    !isNodeOfType(owner, "ClassDeclaration") ||
    !owner.id ||
    !isProvenReactClassComponent(owner, scopes) ||
    owner.decorators?.length ||
    classBody.body.some(
      (member) =>
        isNodeOfType(member, "StaticBlock") ||
        ((isNodeOfType(member, "MethodDefinition") || isNodeOfType(member, "PropertyDefinition")) &&
          (member.computed || member.decorators?.length)),
    )
  ) {
    return false;
  }
  const superClass = owner.superClass;
  const reactBinding = isNodeOfType(superClass, "MemberExpression")
    ? superClass.object
    : superClass;
  if (!isNodeOfType(reactBinding, "Identifier")) return false;
  const reactSymbol = scopes.symbolFor(reactBinding);
  const reactImport = reactSymbol?.declarationNode.parent;
  if (
    reactSymbol?.kind !== "import" ||
    !isNodeOfType(reactImport, "ImportDeclaration") ||
    reactImport.importKind === "type" ||
    reactImport.source.value !== "react" ||
    (isNodeOfType(reactSymbol.declarationNode, "ImportSpecifier") &&
      reactSymbol.declarationNode.importKind === "type") ||
    reactSymbol.references.some(
      ({ identifier, flag }) =>
        !isTypeScriptTypePosition(identifier) && (identifier !== reactBinding || flag !== "read"),
    )
  ) {
    return false;
  }
  const ownerSymbol = scopes.symbolFor(owner.id);
  if (
    !ownerSymbol ||
    ownerSymbol.references.some(({ identifier, flag }) => {
      if (identifier === owner.id) return false;
      const parent = identifier.parent;
      return (
        flag !== "read" ||
        !isNodeOfType(parent, "ExportDefaultDeclaration") ||
        parent.declaration !== identifier
      );
    })
  ) {
    return false;
  }

  const mount = getOwnSynchronousMethod(classBody, "componentDidMount");
  const unmount = getOwnSynchronousMethod(classBody, "componentWillUnmount");
  if (!mount || !unmount || mount.body.body.length !== 1 || unmount.body.body.length !== 1) {
    return false;
  }
  const getHandleAssignment = (statement: EsTreeNode | undefined) => {
    if (!isNodeOfType(statement, "ExpressionStatement")) return null;
    const assignment = statement.expression;
    if (
      !isNodeOfType(assignment, "AssignmentExpression") ||
      assignment.operator !== "=" ||
      !isNodeOfType(assignment.right, "CallExpression") ||
      assignment.right.optional ||
      getDirectThisMemberName(assignment.right.callee) !== helperName ||
      assignment.right.arguments.some((argument) => isNodeOfType(argument, "SpreadElement"))
    ) {
      return null;
    }
    return assignment;
  };
  const mountAssignment = getHandleAssignment(mount.body.body[0]);
  const handleName = getDirectThisMemberName(mountAssignment?.left);
  if (
    !mountAssignment ||
    !handleName ||
    handleName === helperName ||
    REACT_INSTANCE_MEMBER_NAMES.has(handleName)
  ) {
    return false;
  }
  const fieldMembers = classBody.body.filter((member) => getClassMemberName(member) === handleName);
  const field = fieldMembers[0];
  if (
    fieldMembers.length !== 1 ||
    !isNodeOfType(field, "PropertyDefinition") ||
    field.accessibility !== "private" ||
    field.computed ||
    field.static ||
    (field.value && (!isNodeOfType(field.value, "Literal") || field.value.value !== null))
  ) {
    return false;
  }
  const getHandleClear = (statement: EsTreeNode | undefined) => {
    if (!isNodeOfType(statement, "ExpressionStatement")) return null;
    const call = statement.expression;
    if (
      !isNodeOfType(call, "CallExpression") ||
      call.optional ||
      !isNodeOfType(call.callee, "Identifier") ||
      call.callee.name !== "clearInterval" ||
      !scopes.isGlobalReference(call.callee) ||
      call.arguments.length !== 1 ||
      getDirectThisMemberName(call.arguments[0]) !== handleName
    ) {
      return null;
    }
    return call;
  };
  const unmountClear = getHandleClear(unmount.body.body[0]);
  if (!unmountClear) return false;

  const allowedHandleUses = new Set<EsTreeNode>([mountAssignment.left, unmountClear.arguments[0]]);
  const allowedHelperUses = new Set<EsTreeNode>();
  if (isNodeOfType(mountAssignment.right, "CallExpression")) {
    allowedHelperUses.add(mountAssignment.right.callee);
  }
  if (classBody.body.some((member) => getClassMemberName(member) === "componentDidUpdate")) {
    const update = getOwnSynchronousMethod(classBody, "componentDidUpdate");
    const updateGuard = update?.body.body[0];
    if (
      update?.body.body.length !== 1 ||
      !isNodeOfType(updateGuard, "IfStatement") ||
      updateGuard.alternate ||
      !isNodeOfType(updateGuard.consequent, "BlockStatement") ||
      updateGuard.consequent.body.length !== 2
    ) {
      return false;
    }
    const [clearStatement, storeStatement] = updateGuard.consequent.body;
    const updateClear = getHandleClear(clearStatement);
    const updateAssignment = getHandleAssignment(storeStatement);
    if (
      !updateClear ||
      !updateAssignment ||
      getDirectThisMemberName(updateAssignment.left) !== handleName ||
      !isNodeOfType(updateAssignment.right, "CallExpression")
    ) {
      return false;
    }
    allowedHandleUses.add(updateClear.arguments[0]);
    allowedHandleUses.add(updateAssignment.left);
    allowedHelperUses.add(updateAssignment.right.callee);
  }

  const hasSetStateOverride = classBody.body.some(
    (member) => getClassMemberName(member) === "setState",
  );
  let isClosed = true;
  walkAst(classBody, (child) => {
    if (!isClosed) return false;
    if (isNodeOfType(child, "Super") || (child !== classBody && isNodeOfType(child, "ClassBody"))) {
      isClosed = false;
      return false;
    }
    if (!isNodeOfType(child, "ThisExpression")) return;
    const member = child.parent;
    const memberName = getDirectThisMemberName(member);
    if (!member || !memberName || INSTANCE_REFLECTION_MEMBER_NAMES.has(memberName)) {
      isClosed = false;
      return false;
    }
    if (memberName === helperName || memberName === handleName) {
      if (!(memberName === helperName ? allowedHelperUses : allowedHandleUses).has(member)) {
        isClosed = false;
      }
      return;
    }
    const invocation = member.parent;
    const isDirectCall = isNodeOfType(invocation, "CallExpression") && invocation.callee === member;
    if (memberName === "setState" ? !isDirectCall || hasSetStateOverride : isDirectCall) {
      isClosed = false;
    }
  });
  if (!isClosed) return false;

  const program = scopes.rootScope.node;
  const renderBody = getOwnSynchronousMethod(classBody, "render")?.body;
  const hasClosedImportUses = (declaration: EsTreeNodeOfType<"ImportDeclaration">): boolean => {
    if (declaration.importKind === "type") return true;
    const moduleSource = declaration.source.value;
    const isRelative =
      typeof moduleSource === "string" &&
      (moduleSource.startsWith("./") || moduleSource.startsWith("../"));
    return (
      declaration.specifiers.length > 0 &&
      declaration.specifiers.every((specifier) => {
        if (specifier === reactSymbol.declarationNode) return true;
        if (!isNodeOfType(specifier, "ImportSpecifier")) return false;
        if (specifier.importKind === "type") return true;
        const binding = scopes.symbolFor(specifier.local);
        if (!isRelative || binding?.kind !== "import") return false;
        return binding.references.every(({ identifier, flag }) => {
          if (isTypeScriptTypePosition(identifier)) return true;
          const call = identifier.parent;
          if (
            flag !== "read" ||
            !isNodeOfType(call, "CallExpression") ||
            call.callee !== identifier ||
            call.optional
          ) {
            return false;
          }
          const declarator = call.parent;
          const variable = declarator?.parent;
          if (
            !isNodeOfType(declarator, "VariableDeclarator") ||
            !isNodeOfType(declarator.id, "Identifier") ||
            declarator.init !== call ||
            !isNodeOfType(variable, "VariableDeclaration") ||
            variable.kind !== "const" ||
            (variable.parent !== program && variable.parent !== renderBody)
          ) {
            return false;
          }
          const result = scopes.symbolFor(declarator.id);
          return Boolean(
            result?.kind === "const" &&
            result.references.length > 0 &&
            result.references.every(({ identifier: resultUse, flag: resultFlag }) => {
              if (isTypeScriptTypePosition(resultUse)) return true;
              const property = resultUse.parent;
              const object = property?.parent;
              if (
                resultFlag !== "read" ||
                !isNodeOfType(property, "Property") ||
                (property.value !== resultUse &&
                  (!property.shorthand ||
                    property.key !== resultUse ||
                    !isNodeOfType(property.value, "Identifier") ||
                    scopes.symbolFor(property.value) !== result)) ||
                property.kind !== "init" ||
                property.computed ||
                !isNodeOfType(object, "ObjectExpression")
              ) {
                return false;
              }
              const consumer = object.parent;
              if (variable.parent === program) {
                return (
                  isNodeOfType(consumer, "PropertyDefinition") &&
                  consumer.parent === classBody &&
                  consumer.static &&
                  getClassMemberName(consumer) === "defaultProps" &&
                  consumer.value === object
                );
              }
              const returned = consumer?.parent;
              return (
                isNodeOfType(consumer, "CallExpression") &&
                !consumer.optional &&
                isNodeOfType(consumer.callee, "MemberExpression") &&
                !consumer.callee.computed &&
                !consumer.callee.optional &&
                getDirectThisMemberName(consumer.callee.object) === "props" &&
                consumer.arguments.length === 1 &&
                consumer.arguments[0] === object &&
                isNodeOfType(returned, "ReturnStatement") &&
                returned.parent === renderBody &&
                returned.argument === consumer
              );
            }),
          );
        });
      })
    );
  };
  walkAst(program, (child) => {
    if (!isClosed) return false;
    if (
      isNodeOfType(child, "ImportExpression") ||
      isNodeOfType(child, "TSImportEqualsDeclaration") ||
      isNodeOfType(child, "TSExportAssignment") ||
      (isNodeOfType(child, "MemberExpression") &&
        (child.computed ||
          INSTANCE_REFLECTION_MEMBER_NAMES.has(getStaticPropertyName(child) ?? ""))) ||
      (isNodeOfType(child, "Property") &&
        isNodeOfType(child.parent, "ObjectPattern") &&
        (child.computed ||
          INSTANCE_REFLECTION_MEMBER_NAMES.has(getStaticPropertyKeyName(child) ?? ""))) ||
      (isNodeOfType(child, "ImportDeclaration") && !hasClosedImportUses(child))
    ) {
      isClosed = false;
      return false;
    }
    if (!isNodeOfType(child, "Identifier") || !scopes.isGlobalReference(child)) return;
    if (GLOBAL_OBJECT_NAMES.has(child.name) || TIMER_PROVIDER_UNCERTAINTY_NAMES.has(child.name)) {
      isClosed = false;
      return false;
    }
    if (child.name !== "setInterval" && child.name !== "clearInterval") return;
    const invocation = child.parent;
    if (!isNodeOfType(invocation, "CallExpression") || invocation.callee !== child) {
      isClosed = false;
    }
  });
  return isClosed;
};

const mountTimerGlobalNames = new Set([
  "setInterval",
  "clearInterval",
  "setTimeout",
  "clearTimeout",
]);
const timerGlobalUncertainty = new WeakMap<ScopeAnalysis, boolean>();

const hasUncertainTimerGlobals = (scopes: ScopeAnalysis): boolean => {
  const cached = timerGlobalUncertainty.get(scopes);
  if (cached !== undefined) return cached;
  let uncertain = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (uncertain) return false;
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    if (
      node.name === "eval" ||
      node.name === "Function" ||
      (mountTimerGlobalNames.has(node.name) && isWithinAssignmentTarget(node))
    ) {
      uncertain = true;
      return false;
    }
    if (!GLOBAL_OBJECT_NAMES.has(node.name)) return;

    // Global aliases and computed reads can hide a replacement of either timer API.
    const root = findTransparentExpressionRoot(node);
    const access = root.parent;
    if (
      !isNodeOfType(access, "MemberExpression") ||
      access.object !== root ||
      isWithinAssignmentTarget(access)
    ) {
      uncertain = true;
      return false;
    }
    const property = getStaticPropertyName(access);
    uncertain =
      property === null ||
      property === "eval" ||
      property === "Function" ||
      GLOBAL_OBJECT_NAMES.has(property);
  });
  timerGlobalUncertainty.set(scopes, uncertain);
  return uncertain;
};

const isTimerClearedInNextStatement = (
  call: EsTreeNodeOfType<"CallExpression">,
  scheduleName: "setInterval" | "setTimeout",
  scopes: ScopeAnalysis,
): boolean => {
  const [callback, delay] = call.arguments;
  if (
    call.optional ||
    !callback ||
    !isFunctionLike(stripParenExpression(callback)) ||
    call.arguments.length > 2 ||
    (delay && (!isNodeOfType(delay, "Literal") || typeof delay.value !== "number"))
  ) {
    return false;
  }

  const declarator = findTransparentExpressionRoot(call).parent;
  if (!isNodeOfType(declarator, "VariableDeclarator")) return false;
  const declaration = declarator.parent;
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(declarator.id, "Identifier")
  ) {
    return false;
  }
  const block = declaration.parent;
  if (!isNodeOfType(block, "BlockStatement")) return false;

  const declarationIndex = block.body.findIndex(
    (statement: EsTreeNode) => statement === declaration,
  );
  const nextStatement = block.body[declarationIndex + 1];
  if (!isNodeOfType(nextStatement, "ExpressionStatement")) return false;
  const clearCall = stripParenExpression(nextStatement.expression);
  if (!isNodeOfType(clearCall, "CallExpression") || clearCall.optional) return false;
  const clearName = scheduleName === "setInterval" ? "clearInterval" : "clearTimeout";
  const clearCallee = stripParenExpression(clearCall.callee);
  const [handle] = clearCall.arguments;
  if (clearCall.arguments.length !== 1 || !handle) return false;
  const handleIdentifier = stripParenExpression(handle);
  const timer = scopes.symbolFor(declarator.id);
  if (
    !isNodeOfType(handleIdentifier, "Identifier") ||
    timer === null ||
    timer.references.length !== 1 ||
    timer.references[0]?.identifier !== handleIdentifier
  ) {
    return false;
  }

  const callee = stripParenExpression(call.callee);
  if (
    hasUncertainTimerGlobals(scopes) ||
    !isProvenUnmodifiedGlobalNamespaceReference(callee, scheduleName, scopes, undefined, true) ||
    !isProvenUnmodifiedGlobalNamespaceReference(clearCallee, clearName, scopes, undefined, true)
  ) {
    return false;
  }
  if (isNodeOfType(callee, "Identifier") && isNodeOfType(clearCallee, "Identifier")) {
    return (
      callee.name === scheduleName &&
      clearCallee.name === clearName &&
      scopes.isGlobalReference(callee) &&
      scopes.isGlobalReference(clearCallee)
    );
  }

  const scheduler = getClosedGlobalTimerCall(call, scopes);
  const clearer = getClosedGlobalTimerCall(clearCall, scopes);
  return (
    scheduler?.name === scheduleName &&
    clearer?.name === clearName &&
    scheduler.realm === clearer.realm
  );
};

const isProvenDisposeOnUnmountCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(call.callee);
  if (isNodeOfType(callee, "Identifier")) {
    return (
      scopes.symbolFor(callee)?.kind === "import" &&
      getImportedNameFromModule(call, callee.name, MOBX_REACT_MODULE) === DISPOSE_ON_UNMOUNT_NAME
    );
  }
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const receiver = stripParenExpression(callee.object);
  return (
    getStaticPropertyName(callee) === DISPOSE_ON_UNMOUNT_NAME &&
    isNodeOfType(receiver, "Identifier") &&
    scopes.symbolFor(receiver)?.kind === "import" &&
    isNamespaceImportFromModule(call, receiver.name, MOBX_REACT_MODULE)
  );
};

const cleanupReleaseKeys = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  classBody: EsTreeNode | null,
  filename?: string,
  receiverKeys?: ReadonlyMap<EsTreeNode, string>,
): ReadonlyArray<string> => {
  const callee = stripParenExpression(call.callee);
  if (isNodeOfType(callee, "MemberExpression")) {
    const methodName = getStaticPropertyName(callee);
    const signature = methodName ? LISTENER_RELEASE_SIGNATURES.get(methodName) : undefined;
    if (signature) {
      const releaseKey = listenerReleaseKey(
        call,
        signature,
        scopes,
        classBody,
        filename,
        receiverKeys,
      );
      if (releaseKey) return [releaseKey];
    }
    if (methodName === "removeAllListeners" && call.arguments.length <= 1) {
      const allKeys = listenerRemoveAllKeys(call, scopes, classBody);
      return call.arguments.length === 0 ? allKeys.slice(0, 1) : allKeys.slice(1);
    }
    if (
      (methodName === "unsubscribe" || methodName === "remove") &&
      call.arguments.length === 0 &&
      !isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
    ) {
      const receiverKey = serializeLifecycleReference(callee.object, scopes, classBody);
      return receiverKey ? [`returned:${methodName}:${receiverKey}`] : [];
    }
    if (methodName === "abort" && call.arguments.length === 0) {
      const receiverKey = serializeLifecycleReference(callee.object, scopes, classBody);
      return receiverKey ? [`abort:${receiverKey}`] : [];
    }
    if (call.arguments.length === 0) {
      const callableKey = serializeLifecycleReference(callee, scopes, classBody);
      return callableKey ? [`returned:call:${callableKey}`] : [];
    }
  }
  const timerCalleeName = getTimerCalleeName(call, scopes);
  const handleArgument = call.arguments?.[0];
  if (
    (timerCalleeName === "clearInterval" || timerCalleeName === "clearTimeout") &&
    handleArgument &&
    !isNodeOfType(handleArgument, "SpreadElement")
  ) {
    const handleKey = serializeLifecycleReference(handleArgument, scopes, classBody);
    return timerHandleReleaseKeys(call, timerCalleeName, handleKey, scopes, classBody);
  }
  return [];
};

const functionHasPotentialSynchronousThrow = (
  functionNode: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
  beforeRangeStart: number,
  filename?: string,
  visitedFunctions = new Set<EsTreeNode>(),
): boolean => {
  if (visitedFunctions.has(functionNode)) return true;
  visitedFunctions.add(functionNode);
  let canThrow = false;
  walkSynchronousCallbackFlow(functionNode, (candidate) => {
    if (canThrow || candidate.range[0] >= beforeRangeStart) return;
    if (isNodeOfType(candidate, "ThrowStatement") || isNodeOfType(candidate, "NewExpression")) {
      canThrow = true;
      return false;
    }
    if (!isNodeOfType(candidate, "CallExpression")) return;
    if (cleanupReleaseKeys(candidate, scopes, classBody, filename).length > 0) return;
    if (filename) {
      const listener = getWindowReceiverListenerCall(candidate);
      if (
        listener &&
        isNodeOfType(listener.callee, "MemberExpression") &&
        getStaticPropertyName(listener.callee) === "removeEventListener" &&
        getWindowListenerReceiverKey(listener, scopes, classBody, filename)
      )
        return;
    }
    if (isProvenNonThrowingBuiltInCall(candidate, scopes)) return;
    const callee = stripParenExpression(candidate.callee);
    if (isNodeOfType(callee, "MemberExpression")) {
      const receiver = stripParenExpression(callee.object);
      if (isNodeOfType(receiver, "ThisExpression")) {
        const memberName = getStaticPropertyName(callee);
        const memberFunction = memberName
          ? classMemberFunction(classBody, memberName, candidate)
          : null;
        if (
          memberFunction &&
          !functionHasPotentialSynchronousThrow(
            memberFunction,
            classBody,
            scopes,
            Number.POSITIVE_INFINITY,
            filename,
            new Set(visitedFunctions),
          )
        ) {
          return;
        }
      }
      canThrow = true;
      return false;
    }
    const localFunction = resolveExactLocalFunction(callee, scopes);
    if (
      localFunction &&
      !functionHasPotentialSynchronousThrow(
        localFunction,
        classBody,
        scopes,
        Number.POSITIVE_INFINITY,
        filename,
        new Set(visitedFunctions),
      )
    ) {
      return;
    }
    canThrow = true;
    return false;
  });
  return canThrow;
};

const collectMobxDisposalReleaseCalls = (
  mountBody: EsTreeNode,
  classBody: EsTreeNode | null,
  context: RuleContext,
): Map<string, EsTreeNode[]> => {
  const releaseCallsByKey = new Map<string, EsTreeNode[]>();
  walkClassSynchronousFlow(mountBody, classBody, (candidate) => {
    if (!isNodeOfType(candidate, "CallExpression")) return;
    const ownerArgument = candidate.arguments?.[0];
    const owner =
      ownerArgument && !isNodeOfType(ownerArgument, "SpreadElement")
        ? stripParenExpression(ownerArgument)
        : null;
    if (
      !isProvenDisposeOnUnmountCall(candidate, context.scopes) ||
      !isNodeOfType(owner, "ThisExpression")
    ) {
      return;
    }
    const cleanupArgument = candidate.arguments?.[1];
    if (!cleanupArgument || isNodeOfType(cleanupArgument, "SpreadElement")) return;
    const cleanupFunction = resolveTimeoutCallbackFunction(cleanupArgument, classBody);
    if (!isFunctionLike(cleanupFunction)) return;
    const cleanupCallsByKey = new Map<string, EsTreeNode[]>();
    walkClassSynchronousFlow(cleanupFunction, classBody, (cleanupCandidate) => {
      if (!isNodeOfType(cleanupCandidate, "CallExpression")) return;
      for (const releaseKey of cleanupReleaseKeys(
        cleanupCandidate,
        context.scopes,
        classBody,
        context.filename,
      )) {
        const cleanupCalls = cleanupCallsByKey.get(releaseKey) ?? [];
        cleanupCalls.push(cleanupCandidate);
        cleanupCallsByKey.set(releaseKey, cleanupCalls);
      }
    });
    for (const [releaseKey, cleanupCalls] of cleanupCallsByKey) {
      if (!doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, cleanupCalls, context)) continue;
      const disposalCalls = releaseCallsByKey.get(releaseKey) ?? [];
      disposalCalls.push(candidate);
      releaseCallsByKey.set(releaseKey, disposalCalls);
    }
  });
  return releaseCallsByKey;
};

const isStableUnmountMethod = (body: EsTreeNode, classBody: EsTreeNode): boolean => {
  const method = getEnclosingClassMember(body, classBody);
  if (
    !isNodeOfType(classBody, "ClassBody") ||
    !isNodeOfType(method, "MethodDefinition") ||
    method.static ||
    method.computed ||
    method.kind !== "method" ||
    !isFunctionLike(method.value) ||
    method.value.body !== body ||
    method.value.generator ||
    method.value.params.length !== 0 ||
    getClassMemberName(method) !== "componentWillUnmount"
  )
    return false;
  const otherMembers = classBody.body.filter((member) => member !== method);
  return (
    !getClassBodyIndex(classBody).instanceWritesByName.has("componentWillUnmount") &&
    otherMembers.every((member) => {
      const name = getClassMemberName(member);
      return name !== "componentWillUnmount" && name !== null;
    })
  );
};

const hasBareTimerAcquisition = (
  field: EsTreeNodeOfType<"MemberExpression">,
  classBody: EsTreeNode,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  const fieldName = getStaticPropertyName(field);
  if (!fieldName) return false;
  const writes = getClassBodyIndex(classBody).instanceWritesByName.get(fieldName);
  if (writes?.length !== 1) return false;
  const [write] = writes;
  const assignment = write.node;
  const statement = assignment.parent;
  const method = getEnclosingClassMember(assignment, classBody);
  const mountFunction = method && getMemberFunction(method);
  if (
    (write.enclosingMemberName !== "componentDidMount" &&
      write.enclosingMemberName !== "constructor") ||
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    !isFunctionLike(mountFunction) ||
    mountFunction.body !== statement.parent
  )
    return false;
  const acquisition = stripParenExpression(assignment.right);
  if (!isNodeOfType(acquisition, "CallExpression") || acquisition.optional) return false;
  const callee = stripParenExpression(acquisition.callee);
  return (
    isNodeOfType(callee, "Identifier") && callee.name === name && scopes.isGlobalReference(callee)
  );
};

const getCleanupPreludeEnd = (
  call: EsTreeNodeOfType<"CallExpression">,
  cleanupBody: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
): number => {
  const statement = call.parent;
  const finalizer = statement?.parent;
  const tryStatement = finalizer?.parent;
  if (
    call.optional ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    statement.expression !== call ||
    !isNodeOfType(finalizer, "BlockStatement") ||
    finalizer.body[0] !== statement ||
    !isNodeOfType(tryStatement, "TryStatement") ||
    tryStatement.finalizer !== finalizer ||
    !isNodeOfType(cleanupBody, "BlockStatement") ||
    tryStatement.parent !== cleanupBody ||
    call.arguments.length !== 1 ||
    !classBody ||
    !isStableUnmountMethod(cleanupBody, classBody)
  )
    return call.range[0];

  const callee = stripParenExpression(call.callee);
  const argument = stripParenExpression(call.arguments[0]);
  if (!isNodeOfType(callee, "Identifier") || !isNodeOfType(argument, "Identifier"))
    return call.range[0];

  const clear = scopes.symbolFor(callee);
  const timer = scopes.symbolFor(argument);
  const clearSource = clear && getDirectConstInitializer(clear);
  const timerSource = timer && getDirectConstInitializer(timer);
  if (
    !clear ||
    !isNodeOfType(clearSource, "Identifier") ||
    (clearSource.name !== "clearInterval" && clearSource.name !== "clearTimeout") ||
    !scopes.isGlobalReference(clearSource) ||
    !timer ||
    !isNodeOfType(timerSource, "MemberExpression") ||
    !isNodeOfType(timerSource.object, "ThisExpression") ||
    !hasBareTimerAcquisition(
      timerSource,
      classBody,
      clearSource.name === "clearInterval" ? "setInterval" : "setTimeout",
      scopes,
    ) ||
    clear.declarationNode.range[0] >= tryStatement.range[0] ||
    timer.declarationNode.range[0] >= tryStatement.range[0] ||
    clear.declarationNode.parent?.parent !== cleanupBody ||
    timer.declarationNode.parent?.parent !== cleanupBody
  )
    return call.range[0];

  const precedingStatements = cleanupBody.body.slice(
    0,
    (cleanupBody.body as ReadonlyArray<EsTreeNode>).indexOf(tryStatement),
  );
  const capturesOnly = precedingStatements.every(
    (preceding) =>
      isNodeOfType(preceding, "VariableDeclaration") &&
      preceding.declarations.every(
        (binding) => binding === clear.declarationNode || binding === timer.declarationNode,
      ),
  );
  return capturesOnly ? tryStatement.range[0] : call.range[0];
};

const collectCleanupReleaseKeys = (
  cleanupFunction: EsTreeNode | null,
  classBody: EsTreeNode | null,
  context: RuleContext,
  visitedFunctions = new Set<EsTreeNode>(),
  receiverKeys?: ReadonlyMap<EsTreeNode, string>,
): Set<string> => {
  const releaseKeys = new Set<string>();
  if (
    !cleanupFunction ||
    !isFunctionLike(cleanupFunction) ||
    visitedFunctions.has(cleanupFunction)
  ) {
    return releaseKeys;
  }
  visitedFunctions.add(cleanupFunction);
  let firstAwaitStart: number | null = null;
  walkSynchronousCallbackFlow(cleanupFunction, (candidate) => {
    if (
      isNodeOfType(candidate, "AwaitExpression") &&
      findEnclosingFunction(candidate) === cleanupFunction &&
      (firstAwaitStart === null || candidate.range[0] < firstAwaitStart)
    ) {
      firstAwaitStart = candidate.range[0];
    }
  });
  const releaseCallsByKey = new Map<string, EsTreeNode[]>();
  walkClassSynchronousFlow(cleanupFunction, classBody, (candidate) => {
    if (!isNodeOfType(candidate, "CallExpression")) return;
    if (
      firstAwaitStart !== null &&
      findEnclosingFunction(candidate) === cleanupFunction &&
      candidate.range[0] > firstAwaitStart
    ) {
      return;
    }
    const hasThrowingPrelude = functionHasPotentialSynchronousThrow(
      cleanupFunction,
      classBody,
      context.scopes,
      getCleanupPreludeEnd(candidate, cleanupFunction.body, classBody, context.scopes),
      context.filename,
    );
    const callee = stripParenExpression(candidate.callee);
    if (isNodeOfType(callee, "Identifier")) {
      const localFunction = resolveExactLocalFunction(callee, context.scopes);
      const delegatedReleaseKeys = collectCleanupReleaseKeys(
        localFunction,
        classBody,
        context,
        visitedFunctions,
        receiverKeys,
      );
      for (const releaseKey of hasThrowingPrelude ? [] : delegatedReleaseKeys) {
        const releaseCalls = releaseCallsByKey.get(releaseKey) ?? [];
        releaseCalls.push(candidate);
        releaseCallsByKey.set(releaseKey, releaseCalls);
      }
    }
    if (
      isNodeOfType(callee, "MemberExpression") &&
      isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
    ) {
      const memberName = getStaticPropertyName(callee);
      const memberFunction = memberName
        ? classMemberFunction(classBody, memberName, candidate)
        : null;
      const delegatedReleaseKeys = collectCleanupReleaseKeys(
        memberFunction,
        classBody,
        context,
        visitedFunctions,
        receiverKeys,
      );
      for (const releaseKey of delegatedReleaseKeys) {
        if (hasThrowingPrelude && releaseKey.startsWith(importedWindowListenerReleasePrefix))
          continue;
        const releaseCalls = releaseCallsByKey.get(releaseKey) ?? [];
        releaseCalls.push(candidate);
        releaseCallsByKey.set(releaseKey, releaseCalls);
      }
    }
    for (const releaseKey of hasThrowingPrelude
      ? []
      : cleanupReleaseKeys(candidate, context.scopes, classBody, context.filename, receiverKeys)) {
      const releaseCalls = releaseCallsByKey.get(releaseKey) ?? [];
      releaseCalls.push(candidate);
      releaseCallsByKey.set(releaseKey, releaseCalls);
    }
  });
  for (const [releaseKey, releaseCalls] of releaseCallsByKey) {
    if (doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, releaseCalls, context)) {
      releaseKeys.add(releaseKey);
    }
  }
  return releaseKeys;
};

const collectGuaranteedCleanupReleaseCounts = (
  cleanupFunction: EsTreeNode | null,
  classBody: EsTreeNode | null,
  context: RuleContext,
  visitedFunctions = new Set<EsTreeNode>(),
): Map<string, number> => {
  const releaseCounts = new Map<string, number>();
  const directReleaseCallsByKey = new Map<string, EsTreeNode[]>();
  if (
    !cleanupFunction ||
    !isFunctionLike(cleanupFunction) ||
    visitedFunctions.has(cleanupFunction)
  ) {
    return releaseCounts;
  }
  visitedFunctions.add(cleanupFunction);
  let firstAwaitStart: number | null = null;
  walkSynchronousCallbackFlow(cleanupFunction, (candidate) => {
    if (
      isNodeOfType(candidate, "AwaitExpression") &&
      findEnclosingFunction(candidate) === cleanupFunction &&
      (firstAwaitStart === null || candidate.range[0] < firstAwaitStart)
    ) {
      firstAwaitStart = candidate.range[0];
    }
  });
  walkSynchronousCallbackFlow(cleanupFunction, (candidate) => {
    if (!isNodeOfType(candidate, "CallExpression")) return;
    if (
      firstAwaitStart !== null &&
      findEnclosingFunction(candidate) === cleanupFunction &&
      candidate.range[0] > firstAwaitStart
    ) {
      return;
    }
    if (
      functionHasPotentialSynchronousThrow(
        cleanupFunction,
        classBody,
        context.scopes,
        candidate.range[0],
        context.filename,
      )
    ) {
      return;
    }
    for (const releaseKey of cleanupReleaseKeys(
      candidate,
      context.scopes,
      classBody,
      context.filename,
    )) {
      const directReleaseCalls = directReleaseCallsByKey.get(releaseKey) ?? [];
      directReleaseCalls.push(candidate);
      directReleaseCallsByKey.set(releaseKey, directReleaseCalls);
      if (doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, [candidate], context)) {
        releaseCounts.set(releaseKey, (releaseCounts.get(releaseKey) ?? 0) + 1);
      }
    }
    if (!doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, [candidate], context)) return;
    const callee = stripParenExpression(candidate.callee);
    const memberName =
      isNodeOfType(callee, "MemberExpression") &&
      isNodeOfType(stripParenExpression(callee.object), "ThisExpression")
        ? getStaticPropertyName(callee)
        : null;
    const delegatedFunction = memberName
      ? classMemberFunction(classBody, memberName, candidate)
      : isNodeOfType(callee, "Identifier")
        ? resolveExactLocalFunction(callee, context.scopes)
        : null;
    const delegatedReleaseCounts = collectGuaranteedCleanupReleaseCounts(
      delegatedFunction,
      classBody,
      context,
      new Set(visitedFunctions),
    );
    for (const [releaseKey, delegatedCount] of delegatedReleaseCounts) {
      releaseCounts.set(releaseKey, (releaseCounts.get(releaseKey) ?? 0) + delegatedCount);
    }
  });
  for (const [releaseKey, directReleaseCalls] of directReleaseCallsByKey) {
    if (!doNodesCoverEveryPathFromFunctionEntry(cleanupFunction, directReleaseCalls, context)) {
      continue;
    }
    let guaranteedBranchCount = 1;
    if (
      [...directReleaseCalls.keys()].every((omittedIndex) =>
        doNodesCoverEveryPathFromFunctionEntry(
          cleanupFunction,
          directReleaseCalls.filter(
            (directReleaseCall) => directReleaseCall !== directReleaseCalls[omittedIndex],
          ),
          context,
        ),
      )
    ) {
      guaranteedBranchCount += 1;
    }
    releaseCounts.set(
      releaseKey,
      Math.max(releaseCounts.get(releaseKey) ?? 0, guaranteedBranchCount),
    );
  }
  return releaseCounts;
};

const collectSynchronouslyRemovedListeners = (
  mountBody: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
): Map<string, EsTreeNode[]> => {
  const removedListeners = new Map<string, EsTreeNode[]>();
  walkClassSynchronousFlow(mountBody, classBody, (node) => {
    if (!isNodeOfType(node, "CallExpression")) return;
    for (const releaseKey of cleanupReleaseKeys(node, scopes, classBody)) {
      const removalCalls = removedListeners.get(releaseKey) ?? [];
      removalCalls.push(node);
      removedListeners.set(releaseKey, removalCalls);
    }
  });
  return removedListeners;
};

const findEnclosingRepeatingLoop = (node: EsTreeNode, boundary?: EsTreeNode): EsTreeNode | null => {
  let ancestor = node.parent;
  while (ancestor && ancestor !== boundary) {
    if (isFunctionLike(ancestor)) return null;
    if (
      isNodeOfType(ancestor, "ForStatement") ||
      isNodeOfType(ancestor, "ForInStatement") ||
      isNodeOfType(ancestor, "ForOfStatement") ||
      isNodeOfType(ancestor, "WhileStatement") ||
      isNodeOfType(ancestor, "DoWhileStatement")
    ) {
      return ancestor;
    }
    ancestor = ancestor.parent;
  }
  return null;
};

const collectMountedListenerCounts = (
  mountBody: EsTreeNode,
  classBody: EsTreeNode | null,
  context: RuleContext,
): Map<string, number> => {
  const scopes = context.scopes;
  const listenerCalls = new Map<string, EsTreeNodeOfType<"CallExpression">[]>();
  walkClassSynchronousFlow(mountBody, classBody, (node) => {
    if (!isNodeOfType(node, "CallExpression")) return;
    if (context.cfg && !isNodeReachableWithinFunction(node, context)) return false;
    const callee = stripParenExpression(node.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return;
    const methodName = getStaticPropertyName(callee);
    const signature = methodName ? LISTENER_REGISTRATION_SIGNATURES.get(methodName) : undefined;
    if (!signature) return;
    const identityKey = listenerIdentityKey(node, signature, scopes, classBody, context.filename);
    if (!identityKey) return;
    const matchingCalls = listenerCalls.get(identityKey) ?? [];
    matchingCalls.push(node);
    listenerCalls.set(identityKey, matchingCalls);
  });
  const listenerCounts = new Map<string, number>();
  for (const [identityKey, matchingCalls] of listenerCalls) {
    const hasRepeatingRegistration = matchingCalls.some((call) =>
      Boolean(findEnclosingRepeatingLoop(call, mountBody)),
    );
    if (hasRepeatingRegistration) {
      listenerCounts.set(identityKey, Number.POSITIVE_INFINITY);
      continue;
    }
    const exclusiveCallGroups: EsTreeNode[][] = [];
    for (const call of matchingCalls) {
      const matchingGroup = exclusiveCallGroups.find((group) =>
        group.every((groupCall) =>
          areNodesOnExclusiveConditionalBranches(call, groupCall, mountBody),
        ),
      );
      if (matchingGroup) matchingGroup.push(call);
      else exclusiveCallGroups.push([call]);
    }
    listenerCounts.set(identityKey, exclusiveCallGroups.length);
  }
  return listenerCounts;
};

const isRefOwnedReceiver = (
  expression: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const receiver = stripParenExpression(expression);
  if (isNodeOfType(receiver, "Identifier")) {
    const symbol = scopes.symbolFor(receiver);
    if (
      !symbol ||
      visitedSymbolIds.has(symbol.id) ||
      hasSymbolWriteBefore(symbol, receiver, scopes)
    ) {
      return false;
    }
    const initializer = findVariableInitializer(receiver, receiver.name)?.initializer;
    if (!initializer) return false;
    visitedSymbolIds.add(symbol.id);
    return isRefOwnedReceiver(initializer, classBody, scopes, visitedSymbolIds);
  }
  if (isNodeOfType(receiver, "MemberExpression")) {
    const propertyName = getStaticPropertyName(receiver);
    const owner = stripParenExpression(receiver.object);
    if (propertyName !== "current") {
      return isRefOwnedReceiver(owner, classBody, scopes, visitedSymbolIds);
    }
    if (!isNodeOfType(classBody, "ClassBody") || !isNodeOfType(owner, "MemberExpression")) {
      return false;
    }
    const refPropertyName = getStaticPropertyName(owner);
    const refOwner = stripParenExpression(owner.object);
    if (!refPropertyName || !isNodeOfType(refOwner, "ThisExpression")) return false;
    const refMember = classBody.body?.find(
      (member) => getClassMemberName(member) === refPropertyName,
    );
    if (
      !refMember ||
      !isNodeOfType(refMember, "PropertyDefinition") ||
      refMember.static ||
      !isNodeOfType(refMember.value, "CallExpression") ||
      !isReactApiCall(refMember.value, "createRef", scopes, {
        allowGlobalReactNamespace: true,
        allowUnboundBareCalls: false,
        resolveNamedAliases: true,
      })
    ) {
      return false;
    }
    let enclosingMember: EsTreeNode | null | undefined = receiver;
    while (enclosingMember && enclosingMember.parent !== classBody) {
      enclosingMember = enclosingMember.parent;
    }
    const enclosingBody = enclosingMember ? getMemberFunctionBody(enclosingMember) : null;
    let wasReassigned = false;
    if (enclosingBody) {
      walkSynchronousCallbackFlow(enclosingBody, (candidate) => {
        if (
          wasReassigned ||
          candidate.range[0] >= receiver.range[0] ||
          !isNodeOfType(candidate, "AssignmentExpression")
        ) {
          return;
        }
        const target = stripParenExpression(candidate.left);
        if (!isNodeOfType(target, "MemberExpression")) return;
        const targetOwner = stripParenExpression(target.object);
        if (
          isNodeOfType(targetOwner, "ThisExpression") &&
          getStaticPropertyName(target) === refPropertyName
        ) {
          wasReassigned = true;
        }
      });
    }
    return !wasReassigned;
  }
  return false;
};

const isD3SelectionRootedAtRefOwnedNode = (
  expression: EsTreeNode,
  classBody: EsTreeNode | null,
  scopes: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const receiver = stripParenExpression(expression);
  if (isNodeOfType(receiver, "Identifier")) {
    const symbol = scopes.symbolFor(receiver);
    if (
      !symbol ||
      visitedSymbolIds.has(symbol.id) ||
      hasSymbolWriteBefore(symbol, receiver, scopes)
    ) {
      return false;
    }
    const initializer = findVariableInitializer(receiver, receiver.name)?.initializer;
    if (!initializer) return false;
    visitedSymbolIds.add(symbol.id);
    return isD3SelectionRootedAtRefOwnedNode(initializer, classBody, scopes, visitedSymbolIds);
  }
  if (!isNodeOfType(receiver, "CallExpression")) return false;
  const callee = stripParenExpression(receiver.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const methodName = getStaticPropertyName(callee);
  const calleeReceiver = stripParenExpression(callee.object);
  if (
    (methodName === "select" || methodName === "selectAll") &&
    isNodeOfType(calleeReceiver, "Identifier") &&
    (isNamespaceImportFromModule(receiver, calleeReceiver.name, "d3") ||
      (calleeReceiver.name === "d3" && !scopes.symbolFor(calleeReceiver)))
  ) {
    const selectedNode = receiver.arguments?.[0];
    return Boolean(
      selectedNode &&
      !isNodeOfType(selectedNode, "SpreadElement") &&
      isRefOwnedReceiver(selectedNode, classBody, scopes),
    );
  }
  return isD3SelectionRootedAtRefOwnedNode(callee.object, classBody, scopes, visitedSymbolIds);
};

const isMountHazard = (
  node: EsTreeNode,
  localReceiverSymbolIds: Set<number>,
  removedListeners: Map<string, EsTreeNode[]>,
  mountedListenerCounts: Map<string, number>,
  classBody: EsTreeNode | null,
  context: RuleContext,
  isCalledAfterSuspension: boolean,
): MountHazard | null => {
  const scopes = context.scopes;
  if (!isNodeOfType(node, "CallExpression")) return null;
  const callee = stripParenExpression(node.callee);
  const methodName = isNodeOfType(callee, "MemberExpression")
    ? getStaticPropertyName(callee)
    : null;
  if (
    methodName &&
    LISTENER_REGISTRATION_SIGNATURES.has(methodName) &&
    isNodeOfType(callee, "MemberExpression")
  ) {
    const signature = LISTENER_REGISTRATION_SIGNATURES.get(methodName);
    const callArguments = node.arguments ?? [];
    const isFunctionFactoryOnce = methodName === "once" && callArguments.length < 2;
    let receiverBase = stripParenExpression(callee.object);
    const receiverIsRefOwnedNode = isRefOwnedReceiver(receiverBase, classBody, scopes);
    const receiverIsRefOwnedD3Selection = isD3SelectionRootedAtRefOwnedNode(
      receiverBase,
      classBody,
      scopes,
    );
    while (true) {
      receiverBase = stripParenExpression(receiverBase);
      if (isNodeOfType(receiverBase, "CallExpression")) {
        receiverBase = stripParenExpression(receiverBase.callee);
        continue;
      }
      if (isNodeOfType(receiverBase, "MemberExpression")) {
        receiverBase = stripParenExpression(receiverBase.object);
        continue;
      }
      break;
    }
    const receiverSymbol = isNodeOfType(receiverBase, "Identifier")
      ? scopes.symbolFor(receiverBase)
      : null;
    const isLocalReceiver = receiverSymbol ? localReceiverSymbolIds.has(receiverSymbol.id) : false;
    const listenerKey = signature
      ? listenerIdentityKey(node, signature, scopes, classBody, context.filename)
      : null;
    const registrationReleaseKeys = signature
      ? listenerRegistrationReleaseKeys(
          node,
          methodName,
          signature,
          scopes,
          classBody,
          context.filename,
        )
      : [];
    const removalCalls = registrationReleaseKeys.flatMap(
      (releaseKey) => removedListeners.get(releaseKey) ?? [],
    );
    const removeAllCalls = registrationReleaseKeys
      .filter((releaseKey) => releaseKey.startsWith("listener:removeAllListeners:"))
      .flatMap((releaseKey) => removedListeners.get(releaseKey) ?? []);
    const guaranteedIndividualRemovalCount = removalCalls.filter((removalCall) =>
      doNodesCoverEveryPathAfterNode(node, [removalCall], context),
    ).length;
    const registrationLoop = findEnclosingRepeatingLoop(node);
    const hasPerIterationRemoval = Boolean(
      registrationLoop &&
      removalCalls.some(
        (removalCall) =>
          findEnclosingRepeatingLoop(removalCall) === registrationLoop &&
          doNodesCoverEveryPathAfterNode(node, [removalCall], context),
      ),
    );
    const registrationCount = listenerKey ? (mountedListenerCounts.get(listenerKey) ?? 1) : 1;
    const isSynchronouslyRemoved = Boolean(
      listenerKey &&
      (doNodesCoverEveryPathAfterNode(node, removeAllCalls, context) ||
        (doNodesCoverEveryPathAfterNode(node, removalCalls, context) &&
          (methodName === "addEventListener" ||
            hasPerIterationRemoval ||
            guaranteedIndividualRemovalCount >= registrationCount))),
    );
    const isSelfRemovingListener = isSynchronouslyRemoved;
    const isHazard =
      !isFunctionFactoryOnce &&
      !isLocalReceiver &&
      !isSelfRemovingListener &&
      !receiverIsRefOwnedNode &&
      !receiverIsRefOwnedD3Selection;
    if (!isHazard) return null;
    if (
      methodName === "on" &&
      !isCalledAfterSuspension &&
      !isAfterAwaitInEnclosingFunction(node, context) &&
      isSplideOwnedListenerDisposed(node, classBody, context)
    )
      return null;
    const returnedReferenceKey = storedCallResultReferenceKey(node, scopes, classBody);
    const originalReceiver = stripParenExpression(callee.object);
    const importedReactNativeReceiverName = isNodeOfType(originalReceiver, "Identifier")
      ? getImportedNameFromModule(node, originalReceiver.name, "react-native")
      : null;
    const isReactNativeReceiver =
      isNodeOfType(originalReceiver, "Identifier") &&
      ((importedReactNativeReceiverName !== null &&
        REACT_NATIVE_SUBSCRIPTION_RECEIVER_NAMES.has(importedReactNativeReceiverName)) ||
        (scopes.isGlobalReference(originalReceiver) &&
          REACT_NATIVE_SUBSCRIPTION_RECEIVER_NAMES.has(originalReceiver.name)));
    const isReactNativeSubscription =
      (methodName === "addEventListener" || methodName === "addListener") && isReactNativeReceiver;
    const returnedReleaseKeys =
      methodName === "subscribe" && returnedReferenceKey
        ? [`returned:unsubscribe:${returnedReferenceKey}`, `returned:call:${returnedReferenceKey}`]
        : isReactNativeSubscription && returnedReferenceKey
          ? [`returned:remove:${returnedReferenceKey}`]
          : [];
    return {
      isAcquiredAfterSuspension:
        isCalledAfterSuspension || isAfterAwaitInEnclosingFunction(node, context),
      node,
      listenerIdentityKey: EVENT_EMITTER_REGISTRATION_METHOD_NAMES.has(methodName)
        ? listenerKey
        : null,
      registrationCount: EVENT_EMITTER_REGISTRATION_METHOD_NAMES.has(methodName)
        ? registrationCount
        : 1,
      releaseKeys: signature
        ? [
            ...listenerRegistrationReleaseKeys(
              node,
              methodName,
              signature,
              scopes,
              classBody,
              context.filename,
            ),
            ...returnedReleaseKeys,
          ]
        : returnedReleaseKeys,
    };
  }

  const timerCalleeName = getTimerCalleeName(node, scopes);
  if (
    (timerCalleeName === "setInterval" || timerCalleeName === "setTimeout") &&
    isTimerClearedInNextStatement(node, timerCalleeName, scopes)
  ) {
    return null;
  }
  if (timerCalleeName === "setInterval") {
    const handleKey = storedCallResultReferenceKey(node, scopes, classBody);
    return {
      isAcquiredAfterSuspension:
        isCalledAfterSuspension || isAfterAwaitInEnclosingFunction(node, context),
      node,
      listenerIdentityKey: null,
      registrationCount: 1,
      releaseKeys: timerHandleReleaseKeys(node, timerCalleeName, handleKey, scopes, classBody),
    };
  }
  if (timerCalleeName === "setTimeout" && node.arguments?.[0]) {
    if (!timeoutCallbackMutatesComponent(node.arguments[0], classBody, scopes)) return null;
    const handleKey = storedCallResultReferenceKey(node, scopes, classBody);
    return {
      isAcquiredAfterSuspension:
        isCalledAfterSuspension || isAfterAwaitInEnclosingFunction(node, context),
      node,
      listenerIdentityKey: null,
      registrationCount: 1,
      releaseKeys: timerHandleReleaseKeys(node, timerCalleeName, handleKey, scopes, classBody),
    };
  }
  return null;
};

const getMemberFunction = (member: EsTreeNode): EsTreeNode | null => {
  const isRelevantMember =
    isNodeOfType(member, "MethodDefinition") || isNodeOfType(member, "PropertyDefinition");
  return isRelevantMember && isFunctionLike(member.value) ? member.value : null;
};

const getMemberFunctionBody = (member: EsTreeNode): EsTreeNode | null => {
  const memberFunction = getMemberFunction(member);
  return memberFunction && isFunctionLike(memberFunction) ? (memberFunction.body ?? null) : null;
};

const readPlainMethodStatement = (member: EsTreeNode): EsTreeNode | null => {
  if (
    !isNodeOfType(member, "MethodDefinition") ||
    member.kind !== "method" ||
    member.static ||
    member.computed ||
    member.decorators?.length ||
    member.value.async ||
    member.value.generator ||
    member.value.params.length !== 0 ||
    !isNodeOfType(member.value.body, "BlockStatement") ||
    member.value.body.body.length !== 1
  ) {
    return null;
  }
  return member.value.body.body[0];
};

const readPlainMethodExpression = (member: EsTreeNode): EsTreeNode | null => {
  const statement = readPlainMethodStatement(member);
  return isNodeOfType(statement, "ExpressionStatement") ? statement.expression : null;
};

const getPrivateThisProperty = (node: EsTreeNode): EsTreeNodeOfType<"PrivateIdentifier"> | null =>
  isNodeOfType(node, "MemberExpression") &&
  !node.optional &&
  !node.computed &&
  isNodeOfType(node.object, "ThisExpression") &&
  isNodeOfType(node.property, "PrivateIdentifier")
    ? node.property
    : null;

const isReturnedClassComponentUse = (
  identifier: EsTreeNode,
  scopes: ScopeAnalysis,
  seenOwnerIds: ReadonlySet<number> = new Set(),
): boolean => {
  const jsx = identifier.parent;
  if (!isNodeOfType(jsx, "JSXOpeningElement") && !isNodeOfType(jsx, "JSXClosingElement"))
    return false;
  if (jsx.name !== identifier || !isNodeOfType(jsx.parent, "JSXElement")) return false;
  const returned = findTransparentExpressionRoot(jsx.parent);
  const owner = findEnclosingFunction(returned);
  if (!owner || !isFunctionLike(owner) || !isComponentFunction(owner)) return false;
  if (
    owner.body !== returned &&
    (!isNodeOfType(returned.parent, "ReturnStatement") || returned.parent.argument !== returned)
  )
    return false;
  const ownerDeclaration = owner.parent;
  if (
    (!isNodeOfType(owner, "ArrowFunctionExpression") &&
      (!isNodeOfType(owner, "FunctionExpression") || owner.id)) ||
    !isNodeOfType(ownerDeclaration, "VariableDeclarator") ||
    ownerDeclaration.init !== owner ||
    !isNodeOfType(ownerDeclaration.id, "Identifier") ||
    !isNodeOfType(ownerDeclaration.parent, "VariableDeclaration") ||
    ownerDeclaration.parent.kind !== "const"
  )
    return false;
  const binding = scopes.symbolFor(ownerDeclaration.id);
  if (
    !binding ||
    binding.declarationNode !== ownerDeclaration ||
    seenOwnerIds.has(binding.id) ||
    seenOwnerIds.size >= 8 ||
    !isSymbolReadOnly(binding) ||
    !hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes)
  )
    return false;
  const nextOwners = new Set(seenOwnerIds).add(binding.id);
  return binding.references.every(({ identifier: reference }) =>
    isReturnedClassComponentUse(reference, scopes, nextOwners),
  );
};

const hasOwnedLocalReactComponent = (
  classBody: EsTreeNodeOfType<"ClassBody">,
  scopes: ScopeAnalysis,
): boolean => {
  const component = classBody.parent;
  if (
    !isNodeOfType(component, "ClassDeclaration") ||
    !isNodeOfType(component.parent, "Program") ||
    component.decorators?.length ||
    !component.id ||
    !isNodeOfType(component.superClass, "Identifier") ||
    scopes.symbolFor(component.superClass)?.kind !== "import" ||
    getImportedNameFromModule(component, component.superClass.name, "react") !== "Component"
  ) {
    return false;
  }
  const binding = scopes.symbolFor(component.id);
  return Boolean(
    binding &&
    isSymbolReadOnly(binding) &&
    hasCompleteSymbolReferences(binding, component.parent, scopes) &&
    binding.references.every(({ identifier }) => {
      if (!isReturnedClassComponentUse(identifier, scopes)) return false;
      const jsx = identifier.parent;
      return (
        isNodeOfType(jsx, "JSXClosingElement") ||
        (isNodeOfType(jsx, "JSXOpeningElement") &&
          jsx.attributes.every(
            (attribute) =>
              isNodeOfType(attribute, "JSXAttribute") &&
              isNodeOfType(attribute.name, "JSXIdentifier") &&
              attribute.name.name !== "ref",
          ))
      );
    }),
  );
};

const hasPlainClassLifecycle = (
  classBody: EsTreeNodeOfType<"ClassBody">,
  mountMember: EsTreeNode,
  unmountMember: EsTreeNode,
): boolean =>
  !classBody.body.some(
    (member) =>
      isNodeOfType(member, "StaticBlock") ||
      ((isNodeOfType(member, "MethodDefinition") || isNodeOfType(member, "PropertyDefinition")) &&
        (member.static ||
          member.computed ||
          member.decorators?.length ||
          getClassMemberName(member) === "constructor" ||
          (member !== mountMember && getClassMemberName(member) === "componentDidMount") ||
          (member !== unmountMember && getClassMemberName(member) === "componentWillUnmount"))),
  );

const hasPrivateIntervalRelease = (
  acquireCall: EsTreeNodeOfType<"CallExpression">,
  classBody: EsTreeNodeOfType<"ClassBody">,
  mountMember: EsTreeNode,
  unmountMember: EsTreeNode | undefined,
  scopes: ScopeAnalysis,
): boolean => {
  if (!unmountMember || acquireCall.optional || acquireCall.arguments.length !== 2) return false;
  const acquire = readPlainMethodExpression(mountMember);
  if (
    !isNodeOfType(acquire, "AssignmentExpression") ||
    acquire.operator !== "=" ||
    acquire.right !== acquireCall ||
    getBareCalleeName(acquireCall) !== "setInterval" ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      acquireCall.callee,
      "setInterval",
      scopes,
      undefined,
      true,
    ) ||
    !isNodeOfType(acquireCall.arguments[0], "ArrowFunctionExpression") ||
    !isNodeOfType(acquireCall.arguments[1], "Literal") ||
    typeof acquireCall.arguments[1].value !== "number"
  ) {
    return false;
  }
  const slot = getPrivateThisProperty(acquire.left);
  if (!slot || getClassMemberName(mountMember) !== "componentDidMount") return false;

  const unmountExpression = readPlainMethodExpression(unmountMember);
  if (!isNodeOfType(unmountExpression, "CallExpression") || unmountExpression.optional)
    return false;
  const releaseMethodKey = getPrivateThisProperty(unmountExpression.callee);
  const releaseMethod = releaseMethodKey
    ? classBody.body.find(
        (member) =>
          isNodeOfType(member, "MethodDefinition") &&
          isNodeOfType(member.key, "PrivateIdentifier") &&
          member.key.name === releaseMethodKey.name,
      )
    : null;
  if (releaseMethodKey && (!releaseMethod || unmountExpression.arguments.length !== 0))
    return false;
  const release = releaseMethod ? readPlainMethodExpression(releaseMethod) : unmountExpression;
  if (
    !isNodeOfType(release, "CallExpression") ||
    release.optional ||
    getBareCalleeName(release) !== "clearInterval" ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      release.callee,
      "clearInterval",
      scopes,
      undefined,
      true,
    ) ||
    release.arguments.length !== 1
  ) {
    return false;
  }
  if (!hasOwnedLocalReactComponent(classBody, scopes)) return false;
  if (!hasPlainClassLifecycle(classBody, mountMember, unmountMember)) return false;
  const releaseSlot = getPrivateThisProperty(release.arguments[0]);
  if (!releaseSlot || releaseSlot.name !== slot.name) return false;

  const declaredSlot = classBody.body.find(
    (member) =>
      isNodeOfType(member, "PropertyDefinition") &&
      !member.static &&
      !member.value &&
      !member.decorators?.length &&
      isNodeOfType(member.key, "PrivateIdentifier") &&
      member.key.name === slot.name,
  );
  if (!isNodeOfType(declaredSlot, "PropertyDefinition")) return false;
  const allowedPrivateKeys = new Set([declaredSlot.key, slot, releaseSlot, releaseMethodKey]);
  if (isNodeOfType(releaseMethod, "MethodDefinition")) allowedPrivateKeys.add(releaseMethod.key);

  let hasUnexpectedAccess = false;
  walkAst(classBody, (node) => {
    if (
      isNodeOfType(node, "PrivateIdentifier") &&
      (node.name === slot.name || node.name === releaseMethodKey?.name) &&
      !allowedPrivateKeys.has(node)
    )
      hasUnexpectedAccess = true;
    if (isNodeOfType(node, "Super")) hasUnexpectedAccess = true;
    if (isNodeOfType(node, "ThisExpression")) {
      const receiver = node.parent && getPrivateThisProperty(node.parent);
      if (!receiver || !allowedPrivateKeys.has(receiver)) hasUnexpectedAccess = true;
    }
  });
  return !hasUnexpectedAccess;
};

interface PrivateDomListenerCall {
  call: EsTreeNodeOfType<"CallExpression">;
  callee: EsTreeNodeOfType<"MemberExpression">;
  receiver: EsTreeNode;
  handler: EsTreeNode;
  guard: EsTreeNodeOfType<"PrivateIdentifier"> | null;
  event: string;
  capture: boolean;
}

const DOM_LISTENER_HOST_NAMES = new Set([
  ...GLOBAL_OBJECT_NAMES,
  "document",
  "Window",
  "Document",
  "HTMLDocument",
  "Node",
  "Element",
  "HTMLElement",
  "HTMLBodyElement",
  "HTMLHtmlElement",
  "EventTarget",
  "eval",
  "Function",
]);

const DOM_LISTENER_METHODS = new Set(["addEventListener", "removeEventListener"]);

const readDomListenerCapture = (options: EsTreeNode | undefined): boolean | null => {
  const value = options && stripParenExpression(options);
  if (isNodeOfType(value, "ObjectExpression")) {
    if (value.properties.length !== 1) return null;
    const [property] = value.properties;
    if (
      !isNodeOfType(property, "Property") ||
      property.kind !== "init" ||
      property.method ||
      getStaticPropertyKeyName(property) !== "capture"
    )
      return null;
  } else if (value && !isNodeOfType(value, "Literal")) {
    return null;
  }
  return resolveEventListenerCapture(value);
};

const readPrivateDomListenerCall = (
  member: EsTreeNode,
  methodName: "addEventListener" | "removeEventListener",
): PrivateDomListenerCall | null => {
  let statement = readPlainMethodStatement(member);
  let guard: EsTreeNodeOfType<"PrivateIdentifier"> | null = null;
  if (isNodeOfType(statement, "IfStatement")) {
    if (statement.alternate) return null;
    guard = getPrivateThisProperty(stripParenExpression(statement.test));
    if (!guard) return null;
    statement = statement.consequent;
    if (isNodeOfType(statement, "BlockStatement")) {
      if (statement.body.length !== 1) return null;
      statement = statement.body[0];
    }
  }
  const call = isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments.length < 2 ||
    call.arguments.length > 3
  )
    return null;
  const callee = stripParenExpression(call.callee);
  const [eventArgument, handlerArgument, options] = call.arguments;
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    getStaticPropertyName(callee) !== methodName ||
    !eventArgument ||
    !handlerArgument ||
    isNodeOfType(handlerArgument, "SpreadElement")
  )
    return null;
  const event = stripParenExpression(eventArgument);
  const eventName =
    isNodeOfType(event, "Literal") && typeof event.value === "string"
      ? event.value
      : isNodeOfType(event, "TemplateLiteral") && event.expressions.length === 0
        ? event.quasis[0]?.value.cooked
        : null;
  const capture = readDomListenerCapture(options);
  if (typeof eventName !== "string" || capture === null) return null;
  return {
    call,
    callee,
    receiver: stripParenExpression(callee.object),
    handler: stripParenExpression(handlerArgument),
    guard,
    event: eventName,
    capture,
  };
};

const getNativeDomListenerHostBinding = (
  expression: EsTreeNode,
  captured: boolean,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"Identifier"> | null => {
  const value = stripParenExpression(expression);
  if (isNodeOfType(value, "Identifier")) {
    return (value.name === "document" || value.name === "window") && scopes.isGlobalReference(value)
      ? value
      : null;
  }
  if (!captured || !isNodeOfType(value, "MemberExpression") || value.optional) return null;
  const member = getStaticPropertyName(value);
  const receiver = stripParenExpression(value.object);
  return (member === "body" || member === "documentElement") &&
    isNodeOfType(receiver, "Identifier") &&
    receiver.name === "document" &&
    scopes.isGlobalReference(receiver)
    ? receiver
    : null;
};

const getPublicThisListenerName = (expression: EsTreeNode): string | null =>
  isNodeOfType(expression, "MemberExpression") &&
  !expression.optional &&
  isNodeOfType(stripParenExpression(expression.object), "ThisExpression")
    ? getStaticPropertyName(expression)
    : null;

const hasClosedDomListenerHandler = (member: EsTreeNode): boolean => {
  if (isNodeOfType(member, "MethodDefinition") && member.kind !== "method") return false;
  const handler = getMemberFunction(member);
  if (!isFunctionLike(handler) || handler.params.length > 0) return false;
  let canAccessEvent = false;
  walkAst(handler.body, (node) => {
    if (
      (isNodeOfType(node, "Identifier") && node.name === "arguments") ||
      (!isNodeOfType(handler, "ArrowFunctionExpression") && isNodeOfType(node, "ThisExpression"))
    ) {
      canAccessEvent = true;
      return false;
    }
  });
  return !canAccessEvent;
};

const hasClosedPrivateDomListenerBindings = (
  classBody: EsTreeNodeOfType<"ClassBody">,
  privateNames: ReadonlySet<string>,
  allowedPrivateReferences: ReadonlySet<EsTreeNode>,
  publicHandlerName: string | null,
  hostBindings: ReadonlySet<EsTreeNode>,
  acquire: PrivateDomListenerCall,
  release: PrivateDomListenerCall,
  context: RuleContext,
): boolean => {
  const sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  if (sourceText === undefined || /@jsx(?:ImportSource|Runtime)?\s/iu.test(sourceText))
    return false;
  const mutations = getSymbolMutationInspector(context.scopes);
  let hasUnexpectedReference = false;
  walkAst(context.scopes.rootScope.node, (node) => {
    // DOM refs and event props can expose the host through their arguments.
    if (
      isNodeOfType(node, "JSXSpreadAttribute") ||
      (isNodeOfType(node, "JSXAttribute") &&
        isNodeOfType(node.name, "JSXIdentifier") &&
        (node.name.name === "ref" || /^on[A-Z]/u.test(node.name.name)))
    ) {
      hasUnexpectedReference = true;
      return false;
    }
    const writeTarget = isNodeOfType(node, "MemberExpression")
      ? node
      : isNodeOfType(node, "CallExpression") && !isNodeOfType(node.arguments[0], "SpreadElement")
        ? node.arguments[0]
        : null;
    const writtenProperties = writeTarget && mutations.getMutationPropertyNames(writeTarget);
    if (
      writeTarget &&
      (writtenProperties === null ||
        writtenProperties?.has("addEventListener") ||
        writtenProperties?.has("removeEventListener") ||
        writtenProperties?.has("componentDidMount") ||
        writtenProperties?.has("componentWillUnmount"))
    ) {
      hasUnexpectedReference = true;
      return false;
    }
    if (
      (isNodeOfType(node, "Identifier") &&
        DOM_LISTENER_HOST_NAMES.has(node.name) &&
        !hostBindings.has(node) &&
        context.scopes.isGlobalReference(node)) ||
      (isNodeOfType(node, "MemberExpression") &&
        node !== acquire.callee &&
        node !== release.callee &&
        DOM_LISTENER_METHODS.has(getStaticPropertyName(node) ?? "")) ||
      (isNodeOfType(node, "Literal") &&
        typeof node.value === "string" &&
        DOM_LISTENER_METHODS.has(node.value) &&
        node !== stripParenExpression(acquire.call.arguments[0]) &&
        node !== stripParenExpression(release.call.arguments[0]) &&
        node !== acquire.callee.property &&
        node !== release.callee.property)
    ) {
      hasUnexpectedReference = true;
      return false;
    }
  });
  if (hasUnexpectedReference) return false;

  walkAst(classBody, (node) => {
    if (
      (isNodeOfType(node, "PrivateIdentifier") &&
        privateNames.has(node.name) &&
        !allowedPrivateReferences.has(node)) ||
      isNodeOfType(node, "Super")
    ) {
      hasUnexpectedReference = true;
      return false;
    }
    if (!isNodeOfType(node, "ThisExpression")) return;
    const reference = findTransparentExpressionRoot(node);
    const member = reference.parent;
    if (isNodeOfType(member, "MemberExpression") && member.object === reference) {
      if (isNodeOfType(member.property, "PrivateIdentifier")) return;
      const name = getStaticPropertyName(member);
      if (
        name &&
        name !== "__proto__" &&
        name !== "constructor" &&
        name !== "componentDidMount" &&
        name !== "componentWillUnmount" &&
        (name !== publicHandlerName || member === acquire.handler || member === release.handler)
      )
        return;
    }
    hasUnexpectedReference = true;
    return false;
  });
  return !hasUnexpectedReference;
};

const hasPrivateDomListenerRelease = (
  mountCall: EsTreeNodeOfType<"CallExpression">,
  classBody: EsTreeNodeOfType<"ClassBody">,
  mountMember: EsTreeNode,
  unmountMember: EsTreeNode | undefined,
  context: RuleContext,
): boolean => {
  if (!unmountMember || getClassMemberName(mountMember) !== "componentDidMount") return false;
  const acquire = readPrivateDomListenerCall(mountMember, "addEventListener");
  if (acquire?.call !== mountCall) return false;
  const release = readPrivateDomListenerCall(unmountMember, "removeEventListener");
  if (!release || acquire.event !== release.event || acquire.capture !== release.capture)
    return false;

  const acquiredTarget = getPrivateThisProperty(acquire.receiver);
  const releasedTarget = getPrivateThisProperty(release.receiver);
  const acquiredHandler = getPrivateThisProperty(acquire.handler);
  const releasedHandler = getPrivateThisProperty(release.handler);
  if (
    (!acquiredTarget && !acquiredHandler) ||
    acquiredTarget?.name !== releasedTarget?.name ||
    acquiredHandler?.name !== releasedHandler?.name ||
    acquire.guard?.name !== release.guard?.name ||
    (acquire.guard && acquire.guard.name !== acquiredTarget?.name)
  )
    return false;

  const privateNames = new Set<string>();
  const allowedPrivateReferences = new Set<EsTreeNode>();
  let capturedTarget: EsTreeNode | null = null;
  if (acquiredTarget && releasedTarget) {
    const field = classBody.body.find(
      (member) =>
        isNodeOfType(member, "PropertyDefinition") &&
        isNodeOfType(member.key, "PrivateIdentifier") &&
        member.key.name === acquiredTarget.name,
    );
    if (!isNodeOfType(field, "PropertyDefinition") || !field.value) return false;
    capturedTarget = field.value;
    privateNames.add(acquiredTarget.name);
    for (const node of [field.key, acquiredTarget, releasedTarget, acquire.guard, release.guard]) {
      if (node) allowedPrivateReferences.add(node);
    }
  }

  const publicHandlerName = acquiredHandler ? null : getPublicThisListenerName(acquire.handler);
  if (
    !acquiredHandler &&
    (!publicHandlerName || publicHandlerName !== getPublicThisListenerName(release.handler))
  ) {
    return false;
  }
  const handlerFields = classBody.body.filter((member) => {
    if (!isNodeOfType(member, "PropertyDefinition") && !isNodeOfType(member, "MethodDefinition"))
      return false;
    return acquiredHandler
      ? isNodeOfType(member.key, "PrivateIdentifier") && member.key.name === acquiredHandler.name
      : !isNodeOfType(member.key, "PrivateIdentifier") &&
          getClassMemberName(member) === publicHandlerName;
  });
  if (handlerFields.length !== 1 || !hasClosedDomListenerHandler(handlerFields[0])) return false;
  if (acquiredHandler && releasedHandler) {
    const [handler] = handlerFields;
    if (!isNodeOfType(handler, "PropertyDefinition") && !isNodeOfType(handler, "MethodDefinition"))
      return false;
    privateNames.add(acquiredHandler.name);
    for (const node of [handler.key, acquiredHandler, releasedHandler])
      allowedPrivateReferences.add(node);
  }

  const acquireHost = getNativeDomListenerHostBinding(
    capturedTarget ?? acquire.receiver,
    Boolean(capturedTarget),
    context.scopes,
  );
  const releaseHost = capturedTarget
    ? acquireHost
    : getNativeDomListenerHostBinding(release.receiver, false, context.scopes);
  return Boolean(
    acquireHost &&
    releaseHost &&
    acquireHost.name === releaseHost.name &&
    hasOwnedLocalReactComponent(classBody, context.scopes) &&
    hasPlainClassLifecycle(classBody, mountMember, unmountMember) &&
    hasClosedPrivateDomListenerBindings(
      classBody,
      privateNames,
      allowedPrivateReferences,
      publicHandlerName,
      new Set([acquireHost, releaseHost]),
      acquire,
      release,
      context,
    ),
  );
};

// KNOWN ACCEPTED NOISE: an app-root class component that never unmounts
// (cboard's AppContainer, mounted once via a non-exact `<Route path="/">`
// under ReactDOM.render) registers intentionally app-lifetime listeners,
// yet stays flagged. The mount site lives in a DIFFERENT module
// (src/index.js), so no single-file signal proves root-ness — the
// component's own file only exports a connected class, and name/path
// heuristics ("App", `components/App/`) misfire on route-level screens
// and embeddable widgets that do unmount.
export const classComponentMissingComponentWillUnmountTeardown = defineRule({
  id: "class-component-missing-component-will-unmount-teardown",
  title: "Class component acquires a resource with no teardown",
  severity: "warn",
  category: "Bugs",
  requires: ["react"],
  recommendation:
    "Release listeners and timers acquired in `componentDidMount`/`constructor` by adding a `componentWillUnmount` that removes them (or use MobX `disposeOnUnmount`).",
  create: (context: RuleContext) => ({
    ClassBody(node: EsTreeNodeOfType<"ClassBody">) {
      const classNode = node.parent;
      if (!classNode || !isEs6Component(classNode)) return;
      const platformCleanedAcquisitions = collectPlatformCleanedNativeAcquisitions(node, context);

      const stableMatcherAcquisitions = collectStableMatcherCleanedNativeAcquisitions({
        classBody: node,
        context,
        resolveMember: (memberName) => classMemberFunction(node, memberName),
      });
      const suspensionAnalysis: ClassSuspensionAnalysis = {
        callsByFunction: null,
        resultsByMount: new Map(),
      };
      const members = node.body ?? [];
      let callbackRefReceiverKeys: ReadonlyMap<EsTreeNode, string> | undefined;
      const componentWillUnmountMember = members.find(
        (member) => getClassMemberName(member) === "componentWillUnmount",
      );
      const componentWillUnmountReleaseKeys = collectCleanupReleaseKeys(
        componentWillUnmountMember ? getMemberFunction(componentWillUnmountMember) : null,
        node,
        context,
      );
      const componentWillUnmountReleaseCounts = collectGuaranteedCleanupReleaseCounts(
        componentWillUnmountMember ? getMemberFunction(componentWillUnmountMember) : null,
        node,
        context,
      );

      for (const member of members) {
        const memberName = getClassMemberName(member);
        if (memberName !== "constructor" && memberName !== "componentDidMount") continue;
        const body = getMemberFunctionBody(member);
        if (!body) continue;

        const localReceiverSymbolIds = collectMountLocalReceiverSymbolIds(
          body,
          node,
          context.scopes,
        );
        const removedListeners = collectSynchronouslyRemovedListeners(body, node, context.scopes);
        const mountedListenerCounts = collectMountedListenerCounts(body, node, context);
        const suspendedClassHelperNodes = collectSuspendedClassHelperNodes(body, node, context);
        const mountHazards: MountHazard[] = [];
        walkClassSynchronousFlow(body, node, (candidate) => {
          if (context.cfg && !isNodeReachableWithinFunction(candidate, context)) return false;
          const candidateHazard = isMountHazard(
            candidate,
            localReceiverSymbolIds,
            removedListeners,
            mountedListenerCounts,
            node,
            context,
            suspendedClassHelperNodes.has(candidate) ||
              isEnclosingFunctionInvokedAfterSuspension(
                candidate,
                body,
                node,
                context,
                suspensionAnalysis,
              ),
          );
          if (candidateHazard) mountHazards.push(candidateHazard);
        });
        if (mountHazards.length === 0) continue;
        const mobxDisposalReleaseCalls = collectMobxDisposalReleaseCalls(body, node, context);
        const undisposedHazard = mountHazards.find((mountHazard) => {
          const isUndisposedByExistingChecks = (() => {
            if (mountHazard.isAcquiredAfterSuspension) return true;
            if (
              hasPrivateDomListenerRelease(
                mountHazard.node,
                node,
                member,
                componentWillUnmountMember,
                context,
              )
            )
              return false;
            const nativeEmitterCleanup = getOwnedNativeEmitterCleanup(
              mountHazard.node,
              node,
              context,
            );
            if (nativeEmitterCleanup) {
              const cleanupFunction = findEnclosingFunction(nativeEmitterCleanup);
              if (
                cleanupFunction &&
                !functionHasPotentialSynchronousThrow(
                  cleanupFunction,
                  node,
                  context.scopes,
                  nativeEmitterCleanup.range[0],
                )
              )
                return false;
            }
            if (platformCleanedAcquisitions.has(mountHazard.node)) return false;
            if (stableMatcherAcquisitions.has(mountHazard.node)) return false;
            if (mountHazard.releaseKeys.length === 0) {
              return !(
                hasPrivateIntervalRelease(
                  mountHazard.node,
                  node,
                  member,
                  componentWillUnmountMember,
                  context.scopes,
                ) || isClosedReturnedIntervalHandleReleased(mountHazard.node, node, context.scopes)
              );
            }
            if (
              mountHazard.releaseKeys.some((releaseKey) =>
                componentWillUnmountReleaseKeys.has(releaseKey),
              )
            ) {
              if (mountHazard.listenerIdentityKey && mountHazard.registrationCount > 1) {
                const hasRemoveAllCleanup = mountHazard.releaseKeys.some(
                  (releaseKey) =>
                    releaseKey.startsWith("listener:removeAllListeners:") &&
                    componentWillUnmountReleaseKeys.has(releaseKey),
                );
                const matchingCleanupCount = mountHazard.releaseKeys.reduce(
                  (cleanupCount, releaseKey) =>
                    releaseKey.startsWith("listener:removeAllListeners:")
                      ? cleanupCount
                      : cleanupCount + (componentWillUnmountReleaseCounts.get(releaseKey) ?? 0),
                  0,
                );
                if (!hasRemoveAllCleanup && matchingCleanupCount < mountHazard.registrationCount) {
                  return true;
                }
              }
              return false;
            }
            return !mountHazard.releaseKeys.some((releaseKey) => {
              const disposalCalls = mobxDisposalReleaseCalls.get(releaseKey) ?? [];
              return doNodesCoverEveryPathAfterNode(mountHazard.node, disposalCalls, context);
            });
          })();
          if (!isUndisposedByExistingChecks) return false;
          if (mountHazard.isAcquiredAfterSuspension) return true;
          const delegatedExport =
            memberName === "componentDidMount" ? readPrivateDelegatedIntervalExport(context) : null;
          if (
            delegatedExport &&
            hasOwnedDelegatedClassIntervalShape({
              hazard: mountHazard.node,
              classBody: node,
              scopes: context.scopes,
              exportName: delegatedExport,
              resolveMethod: (name) => getOwnSynchronousMethod(node, name),
            })
          )
            return false;
          const callee = stripParenExpression(mountHazard.node.callee);
          if (
            !isNodeOfType(callee, "MemberExpression") ||
            getStaticPropertyName(callee) !== "addEventListener"
          )
            return true;
          try {
            callbackRefReceiverKeys ??= collectNativeClassCallbackRefReceivers(node, context);
            if (!callbackRefReceiverKeys.has(stripParenExpression(callee.object))) return true;
            const signature = LISTENER_REGISTRATION_SIGNATURES.get("addEventListener");
            if (!signature) return true;
            const releaseKey = listenerReleaseKey(
              mountHazard.node,
              signature,
              context.scopes,
              node,
              context.filename,
              callbackRefReceiverKeys,
            );
            const cleanupKeys = collectCleanupReleaseKeys(
              componentWillUnmountMember ? getMemberFunction(componentWillUnmountMember) : null,
              node,
              context,
              new Set<EsTreeNode>(),
              callbackRefReceiverKeys,
            );
            return !releaseKey || !cleanupKeys.has(releaseKey);
          } catch {
            return true;
          }
        });
        if (undisposedHazard) {
          context.report({ node: undisposedHazard.node, message: MESSAGE });
          return;
        }
      }
    },
  }),
});
