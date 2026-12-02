import { INTENTIONAL_SEQUENCING_CALLEE_NAMES, LOOP_TYPES } from "../../constants/js.js";
import type {
  ScopeAnalysis,
  ScopeDescriptor,
  SymbolDescriptor,
} from "../../semantic/scope-analysis.js";
import { collectReferenceIdentifierNames } from "../../utils/collect-reference-identifier-names.js";
import { containsDirectAwait } from "../../utils/contains-direct-await.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import {
  getOrderIndependentLocalFunction,
  resolveStaticLocalCallFunction,
} from "../../utils/get-order-independent-local-function.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { hasPossibleStaticMemberCallWrite } from "../../utils/has-static-property-write-before.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { isAwaitingImportedHostYield } from "../../utils/is-awaiting-imported-host-yield.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isLocalPromiseCollector } from "../../utils/is-local-promise-collector.js";
import { isInlineFunctionExpression } from "../../utils/is-inline-function-expression.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isTestLibraryImportSource } from "../../utils/is-test-library-import-source.js";
import { nodeDominatesNode } from "../../utils/node-dominates-node.js";
import { resolveExpressionKey } from "../../utils/resolve-expression-key.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { someAst } from "../../utils/some-ast.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";

const LOOP_STATEMENT_TYPES: ReadonlySet<string> = new Set(LOOP_TYPES);
const ORDERED_OUTPUT_INSERTION_METHOD_NAMES = new Set(["push", "unshift"]);
const HOST_YIELD_SCHEDULER_NAMES: ReadonlySet<string> = new Set([
  "queueMicrotask",
  "requestAnimationFrame",
  "requestIdleCallback",
  "setImmediate",
  "setTimeout",
]);
const OPAQUE_PACING_CALLEE_NAMES: ReadonlySet<string> = new Set([
  "yieldNow",
  "yieldTo",
  "yieldToBrowser",
  "slice",
  "sliceYield",
  "nextFrame",
  "breathe",
  "onYield",
  "onProgress",
  "progress",
  "onStep",
  "step",
  "runStage",
]);

const getCalleeName = (callee: EsTreeNode | null | undefined): string | null => {
  if (isNodeOfType(callee, "Identifier")) return callee.name;
  if (isNodeOfType(callee, "MemberExpression") && isNodeOfType(callee.property, "Identifier")) {
    return callee.property.name;
  }
  return null;
};

const getLoopBody = (loopNode: EsTreeNode): EsTreeNode | null => {
  if (
    isNodeOfType(loopNode, "ForStatement") ||
    isNodeOfType(loopNode, "ForInStatement") ||
    isNodeOfType(loopNode, "ForOfStatement") ||
    isNodeOfType(loopNode, "WhileStatement") ||
    isNodeOfType(loopNode, "DoWhileStatement")
  ) {
    return loopNode.body;
  }
  return null;
};

const findFirstAwaitOutsideNestedFunctions = (
  block: EsTreeNode,
  skipNestedLoops = false,
  shouldSkipAwait?: (awaitNode: EsTreeNode) => boolean,
): EsTreeNode | null => {
  let firstAwait: EsTreeNode | null = null;
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (firstAwait) return false;
    if (child !== block && isFunctionLike(child)) {
      // Don't descend into nested functions — their `await`s belong to
      // their own async parent, not this loop. (`child !== block` so we
      // still walk the body of the loop callback itself when called with
      // the callback's body.)
      return false;
    }
    // Nested loops are inspected as their own unit, with their own
    // exemptions — attributing their awaits to the outer loop both
    // double-reports and bypasses those exemptions.
    if (skipNestedLoops && child !== block && LOOP_STATEMENT_TYPES.has(child.type)) return false;
    if (isNodeOfType(child, "AwaitExpression") && !shouldSkipAwait?.(child)) {
      firstAwait = child;
    }
  });
  return firstAwait;
};

// HACK: heuristic to reduce false positives in the asyncAwaitInLoop
// rule. Polling loops (`while (true) { await sleep(1000); … }`) and
// paginated fetches (`while (hasMore) { page = await fetch(cursor);
// cursor = page.next; }`) are intentionally sequential and should not
// be flagged. Same applies to database / file-system / process
// operations where serialization is required for transactions, FK
// constraints, mutation ordering, etc. The callee list is shared with
// `INTENTIONAL_SEQUENCING_CALLEE_NAMES` so the two rules can't diverge.
const isIntentionalSequencingCallee = (callee: EsTreeNode | null | undefined): boolean => {
  if (isNodeOfType(callee, "Identifier")) {
    return INTENTIONAL_SEQUENCING_CALLEE_NAMES.has(callee.name);
  }
  if (isNodeOfType(callee, "MemberExpression") && isNodeOfType(callee.property, "Identifier")) {
    const receiver = stripParenExpression(callee.object);
    if (
      callee.property.name === "check" &&
      isNodeOfType(receiver, "Identifier") &&
      /sched(?:uler)?/i.test(receiver.name)
    ) {
      return true;
    }
    return INTENTIONAL_SEQUENCING_CALLEE_NAMES.has(callee.property.name);
  }
  return false;
};

const isGlobalHostSchedulerCall = (
  callExpression: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (
    isNodeOfType(callExpression.callee, "Identifier") &&
    HOST_YIELD_SCHEDULER_NAMES.has(callExpression.callee.name) &&
    context.scopes.isGlobalReference(callExpression.callee)
  ) {
    return true;
  }
  if (
    !isNodeOfType(callExpression.callee, "MemberExpression") ||
    !isNodeOfType(callExpression.callee.property, "Identifier") ||
    !HOST_YIELD_SCHEDULER_NAMES.has(callExpression.callee.property.name)
  ) {
    return false;
  }
  const receiver = stripParenExpression(callExpression.callee.object);
  return (
    isNodeOfType(receiver, "Identifier") &&
    (receiver.name === "globalThis" || receiver.name === "window") &&
    context.scopes.isGlobalReference(receiver)
  );
};

const doesLocalFunctionYieldToHost = (
  localFunction: EsTreeNode,
  context: RuleContext,
  visitedFunctions: Set<EsTreeNode> = new Set(),
): boolean => {
  if (!isFunctionLike(localFunction) || visitedFunctions.has(localFunction)) return false;
  visitedFunctions.add(localFunction);
  let hasDirectHostYieldPromise = false;
  let hasNestedPacingCall = false;
  walkAst(localFunction.body, (child: EsTreeNode): boolean | void => {
    if (child !== localFunction.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "NewExpression") &&
      isNodeOfType(child.callee, "Identifier") &&
      child.callee.name === "Promise" &&
      context.scopes.isGlobalReference(child.callee)
    ) {
      const promiseRoot = findTransparentExpressionRoot(child);
      const promiseParent = promiseRoot.parent;
      const producesFunctionResult =
        (isNodeOfType(promiseParent, "ReturnStatement") &&
          promiseParent.argument === promiseRoot) ||
        (isNodeOfType(promiseParent, "AwaitExpression") &&
          promiseParent.argument === promiseRoot) ||
        (isFunctionLike(promiseParent) && promiseParent.body === promiseRoot);
      const executor = child.arguments[0];
      if (producesFunctionResult && isFunctionLike(executor)) {
        walkAst(executor.body, (executorChild: EsTreeNode): boolean | void => {
          if (executorChild !== executor.body && isFunctionLike(executorChild)) return false;
          if (
            isNodeOfType(executorChild, "CallExpression") &&
            isGlobalHostSchedulerCall(executorChild, context)
          ) {
            hasDirectHostYieldPromise = true;
          }
        });
      }
    }
    if (!isNodeOfType(child, "CallExpression")) return;
    if (isGlobalHostSchedulerCall(child, context)) return;
    const nestedLocalFunction = resolveStaticLocalCallFunction(child, context.scopes);
    if (nestedLocalFunction !== null) {
      if (doesLocalFunctionYieldToHost(nestedLocalFunction, context, visitedFunctions)) {
        hasNestedPacingCall = true;
      }
      return;
    }
    if (isIntentionalSequencingCallee(child.callee)) hasNestedPacingCall = true;
  });
  return hasDirectHostYieldPromise || hasNestedPacingCall;
};

const isAwaitingSleepLikeCall = (awaitNode: EsTreeNode, context: RuleContext): boolean => {
  if (!isNodeOfType(awaitNode, "AwaitExpression")) return false;
  const argument = awaitNode.argument;
  if (!argument) return false;
  if (!isNodeOfType(argument, "CallExpression")) return false;
  if (
    argument.arguments.some((callArgument) => {
      if (isNodeOfType(callArgument, "SpreadElement")) return false;
      const pacingArgument = stripParenExpression(callArgument);
      return (
        isNodeOfType(pacingArgument, "Identifier") && /sched(?:uler)?/i.test(pacingArgument.name)
      );
    })
  ) {
    return true;
  }
  const localFunction = resolveStaticLocalCallFunction(argument, context.scopes);
  if (localFunction !== null && doesLocalFunctionYieldToHost(localFunction, context)) return true;
  if (getOrderIndependentLocalFunction(argument, context.scopes) !== null) return false;
  const calleeName = getCalleeName(argument.callee);
  if (localFunction !== null && calleeName && OPAQUE_PACING_CALLEE_NAMES.has(calleeName)) {
    return false;
  }
  return isIntentionalSequencingCallee(argument.callee);
};

const isAwaitingPossiblyMutatedMemberCall = (
  awaitNode: EsTreeNode,
  context: RuleContext,
): boolean =>
  isNodeOfType(awaitNode, "AwaitExpression") &&
  Boolean(awaitNode.argument) &&
  hasPossibleStaticMemberCallWrite(awaitNode.argument, context.scopes);

const PROMISE_CONCURRENCY_METHODS = new Set(["all", "allSettled", "race", "any"]);

const isPromiseConcurrencyCall = (
  node: EsTreeNode | null | undefined,
): node is EsTreeNodeOfType<"CallExpression"> => {
  if (!isNodeOfType(node, "CallExpression")) return false;
  const callee = node.callee;
  if (!isNodeOfType(callee, "MemberExpression") || callee.computed) return false;
  if (!isNodeOfType(callee.object, "Identifier") || callee.object.name !== "Promise") return false;
  if (!isNodeOfType(callee.property, "Identifier")) return false;
  return PROMISE_CONCURRENCY_METHODS.has(callee.property.name);
};

// `for (const chunk of chunks) { await Promise.all(chunk.map(...)); }` is
// deliberate bounded concurrency (batching / rate limiting): the work
// already runs in parallel within each batch, and the sequential batches
// are the point. Awaiting a combinator is never the naive one-at-a-time
// mistake this rule targets.
const isAwaitingPromiseConcurrencyCall = (awaitNode: EsTreeNode): boolean => {
  if (!isNodeOfType(awaitNode, "AwaitExpression")) return false;
  return isPromiseConcurrencyCall(awaitNode.argument);
};

// `await new Promise((resolve) => setTimeout(resolve, delay))` — and the
// event-wait variant that stashes `resolve` for an external caller — are
// manual sleeps/waits, sequential by design just like a named `sleep()`.
const isAwaitingManualPromiseWait = (awaitNode: EsTreeNode): boolean => {
  if (!isNodeOfType(awaitNode, "AwaitExpression")) return false;
  const argument = awaitNode.argument;
  if (!isNodeOfType(argument, "NewExpression")) return false;
  if (!isNodeOfType(argument.callee, "Identifier") || argument.callee.name !== "Promise") {
    return false;
  }
  const executor = argument.arguments?.[0];
  if (
    isNodeOfType(executor, "Identifier") &&
    INTENTIONAL_SEQUENCING_CALLEE_NAMES.has(executor.name)
  ) {
    return true;
  }
  if (!isInlineFunctionExpression(executor)) return false;
  const resolveParam = executor.params?.[0];
  const resolveParamName = isNodeOfType(resolveParam, "Identifier") ? resolveParam.name : null;
  let isWaitLike = false;
  walkAst(executor.body, (child: EsTreeNode): boolean | void => {
    if (isWaitLike) return false;
    if (isNodeOfType(child, "CallExpression") && isIntentionalSequencingCallee(child.callee)) {
      isWaitLike = true;
      return false;
    }
    if (
      resolveParamName &&
      isNodeOfType(child, "AssignmentExpression") &&
      isNodeOfType(child.right, "Identifier") &&
      child.right.name === resolveParamName
    ) {
      isWaitLike = true;
      return false;
    }
  });
  return isWaitLike;
};

const getRootObjectIdentifierName = (node: EsTreeNode | null | undefined): string | null => {
  let current: EsTreeNode | null | undefined = node;
  while (isNodeOfType(current, "MemberExpression")) {
    current = current.object;
  }
  return isNodeOfType(current, "Identifier") ? current.name : null;
};

const isScopeWithinFunction = (
  candidateScope: ScopeDescriptor,
  functionScope: ScopeDescriptor,
): boolean => {
  let currentScope: typeof candidateScope | null = candidateScope;
  while (currentScope) {
    if (currentScope === functionScope) return true;
    currentScope = currentScope.parent;
  }
  return false;
};

const isSymbolDirectlyReturned = (
  symbol: SymbolDescriptor,
  callerFunction: EsTreeNode | null,
): boolean =>
  Boolean(callerFunction) &&
  symbol.references.some((reference) => {
    const expressionRoot = findTransparentExpressionRoot(reference.identifier);
    const parent = expressionRoot.parent;
    return (
      isNodeOfType(parent, "ReturnStatement") &&
      parent.argument === expressionRoot &&
      findEnclosingFunction(parent) === callerFunction
    );
  });

const collectPatternBindingSymbolIds = (
  pattern: EsTreeNode,
  scopes: ScopeAnalysis,
  target: Set<number>,
): void => {
  if (isNodeOfType(pattern, "Identifier")) {
    const symbol = scopes.symbolFor(pattern);
    if (symbol) target.add(symbol.id);
    return;
  }
  if (isNodeOfType(pattern, "ObjectPattern")) {
    for (const property of pattern.properties ?? []) {
      if (isNodeOfType(property, "Property") && property.value) {
        collectPatternBindingSymbolIds(property.value, scopes, target);
      } else if (isNodeOfType(property, "RestElement") && property.argument) {
        collectPatternBindingSymbolIds(property.argument, scopes, target);
      }
    }
    return;
  }
  if (isNodeOfType(pattern, "ArrayPattern")) {
    for (const element of pattern.elements ?? []) {
      if (element) collectPatternBindingSymbolIds(element, scopes, target);
    }
    return;
  }
  if (isNodeOfType(pattern, "AssignmentPattern") && pattern.left) {
    collectPatternBindingSymbolIds(pattern.left, scopes, target);
  }
};

const collectReferencedSymbolIds = (expression: EsTreeNode, scopes: ScopeAnalysis): Set<number> => {
  const referencedSymbolIds = new Set<number>();
  walkAst(expression, (child: EsTreeNode): boolean | void => {
    if (child !== expression && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "Identifier")) return;
    const symbol = scopes.symbolFor(child);
    if (symbol) referencedSymbolIds.add(symbol.id);
  });
  return referencedSymbolIds;
};

const collectLoopIterationSymbolIds = (
  loopNode: EsTreeNode,
  scopes: ScopeAnalysis,
): Set<number> => {
  const iterationSymbolIds = new Set<number>();
  if (isNodeOfType(loopNode, "ForOfStatement") || isNodeOfType(loopNode, "ForInStatement")) {
    if (isNodeOfType(loopNode.left, "VariableDeclaration")) {
      for (const declaration of loopNode.left.declarations) {
        collectPatternBindingSymbolIds(declaration.id, scopes, iterationSymbolIds);
      }
    } else {
      collectPatternBindingSymbolIds(loopNode.left, scopes, iterationSymbolIds);
    }
  }
  return iterationSymbolIds;
};

const collectAwaitDerivedSymbolIds = (
  block: EsTreeNode,
  scopes: ScopeAnalysis,
  sourceAwait: EsTreeNode | null = null,
): Set<number> => {
  const awaitDerivedSymbolIds = new Set<number>();
  const bindingDependencies: Array<{
    declaredSymbolId: number;
    referencedSymbolIds: Set<number>;
  }> = [];
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (child !== block && isFunctionLike(child)) return false;
    if (isNodeOfType(child, "VariableDeclarator") && child.id && child.init) {
      const declaredSymbolIds = new Set<number>();
      collectPatternBindingSymbolIds(child.id, scopes, declaredSymbolIds);
      if (
        (sourceAwait && isAstDescendant(sourceAwait, child.init)) ||
        (!sourceAwait && containsDirectAwait(child.init))
      ) {
        for (const symbolId of declaredSymbolIds) awaitDerivedSymbolIds.add(symbolId);
      }
      const referencedSymbolIds = collectReferencedSymbolIds(child.init, scopes);
      for (const declaredSymbolId of declaredSymbolIds) {
        bindingDependencies.push({ declaredSymbolId, referencedSymbolIds });
      }
      return;
    }
    if (isNodeOfType(child, "AssignmentExpression") && child.left) {
      const assignedSymbolIds = new Set<number>();
      collectPatternBindingSymbolIds(child.left, scopes, assignedSymbolIds);
      if (
        (sourceAwait && isAstDescendant(sourceAwait, child.right)) ||
        (!sourceAwait && containsDirectAwait(child.right))
      ) {
        for (const symbolId of assignedSymbolIds) awaitDerivedSymbolIds.add(symbolId);
      }
      const referencedSymbolIds = collectReferencedSymbolIds(child.right, scopes);
      for (const assignedSymbolId of assignedSymbolIds) {
        bindingDependencies.push({
          declaredSymbolId: assignedSymbolId,
          referencedSymbolIds,
        });
      }
    }
  });
  let didGrow = true;
  while (didGrow) {
    didGrow = false;
    for (const { declaredSymbolId, referencedSymbolIds } of bindingDependencies) {
      if (awaitDerivedSymbolIds.has(declaredSymbolId)) continue;
      for (const referencedSymbolId of referencedSymbolIds) {
        if (!awaitDerivedSymbolIds.has(referencedSymbolId)) continue;
        awaitDerivedSymbolIds.add(declaredSymbolId);
        didGrow = true;
        break;
      }
    }
  }
  return awaitDerivedSymbolIds;
};

const getSimpleParameterIdentifier = (parameter: EsTreeNode): EsTreeNode | null => {
  if (isNodeOfType(parameter, "Identifier")) return parameter;
  if (isNodeOfType(parameter, "AssignmentPattern") && isNodeOfType(parameter.left, "Identifier")) {
    return parameter.left;
  }
  return null;
};

const doesAwaitedLocalCallInsertAwaitDerivedOutput = (
  awaitNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(awaitNode, "AwaitExpression")) return false;
  const callExpression = awaitNode.argument;
  if (!isNodeOfType(callExpression, "CallExpression")) return false;
  const localFunction = resolveStaticLocalCallFunction(callExpression, context.scopes);
  if (!isFunctionLike(localFunction)) return false;
  const callerFunction = findEnclosingFunction(callExpression);
  const functionScope = context.scopes.ownScopeFor(localFunction);
  if (!functionScope) return false;
  const awaitDerivedSymbolIds = collectAwaitDerivedSymbolIds(localFunction.body, context.scopes);
  const externallyReachableParameterSymbolIds = new Set<number>();
  for (const [parameterIndex, parameter] of localFunction.params.entries()) {
    const parameterIdentifier = getSimpleParameterIdentifier(parameter);
    if (!parameterIdentifier) continue;
    const argument = callExpression.arguments[parameterIndex];
    if (!isNodeOfType(argument, "Identifier")) continue;
    const parameterSymbol = context.scopes.symbolFor(parameterIdentifier);
    const argumentSymbol = context.scopes.symbolFor(argument);
    if (
      parameterSymbol &&
      argumentSymbol &&
      (isSymbolDirectlyReturned(argumentSymbol, callerFunction) ||
        argumentSymbol.id === parameterSymbol.id)
    ) {
      externallyReachableParameterSymbolIds.add(parameterSymbol.id);
    }
  }
  let doesInsertAwaitDerivedOutput = false;
  walkAst(localFunction.body, (child: EsTreeNode): boolean | void => {
    if (doesInsertAwaitDerivedOutput) return false;
    if (child !== localFunction.body && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = child.callee;
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      callee.computed ||
      !isNodeOfType(callee.property, "Identifier") ||
      !ORDERED_OUTPUT_INSERTION_METHOD_NAMES.has(callee.property.name)
    ) {
      return;
    }
    let doesMutationConsumeAwaitedValue = false;
    for (const mutationArgument of child.arguments ?? []) {
      if (containsDirectAwait(mutationArgument)) {
        doesMutationConsumeAwaitedValue = true;
        break;
      }
      const referencedSymbolIds = collectReferencedSymbolIds(mutationArgument, context.scopes);
      for (const referencedSymbolId of referencedSymbolIds) {
        if (awaitDerivedSymbolIds.has(referencedSymbolId)) {
          doesMutationConsumeAwaitedValue = true;
          break;
        }
      }
      if (doesMutationConsumeAwaitedValue) break;
    }
    if (!doesMutationConsumeAwaitedValue) return;
    let receiverIdentifier: EsTreeNode | null = callee.object;
    while (isNodeOfType(receiverIdentifier, "MemberExpression")) {
      receiverIdentifier = receiverIdentifier.object;
    }
    if (!isNodeOfType(receiverIdentifier, "Identifier")) return;
    const receiverSymbol = context.scopes.symbolFor(receiverIdentifier);
    if (
      receiverSymbol &&
      (externallyReachableParameterSymbolIds.has(receiverSymbol.id) ||
        (!isScopeWithinFunction(receiverSymbol.scope, functionScope) &&
          isSymbolDirectlyReturned(receiverSymbol, callerFunction)))
    ) {
      doesInsertAwaitDerivedOutput = true;
      return false;
    }
  });
  return doesInsertAwaitDerivedOutput;
};

const getAwaitedMemberCall = (awaitNode: EsTreeNode): EsTreeNode | null => {
  if (!isNodeOfType(awaitNode, "AwaitExpression")) return null;
  const callExpression = stripParenExpression(awaitNode.argument);
  if (!isNodeOfType(callExpression, "CallExpression")) return null;
  return isNodeOfType(stripParenExpression(callExpression.callee), "MemberExpression")
    ? callExpression
    : null;
};

const doesAwaitedCallReadIterationBinding = (
  callExpression: EsTreeNode,
  loopNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(callExpression, "CallExpression")) return false;
  const iterationSymbolIds = collectLoopIterationSymbolIds(loopNode, context.scopes);
  if (iterationSymbolIds.size === 0) return false;
  for (const argument of callExpression.arguments) {
    const referencedSymbolIds = collectReferencedSymbolIds(argument, context.scopes);
    for (const referencedSymbolId of referencedSymbolIds) {
      if (iterationSymbolIds.has(referencedSymbolId)) return true;
    }
  }
  return false;
};

const getMemberCallReceiver = (callExpression: EsTreeNode): EsTreeNode | null => {
  if (!isNodeOfType(callExpression, "CallExpression")) return null;
  const callee = stripParenExpression(callExpression.callee);
  return isNodeOfType(callee, "MemberExpression") ? callee.object : null;
};

const getReceiverRoot = (receiver: EsTreeNode): EsTreeNode => {
  let root = stripParenExpression(receiver);
  while (isNodeOfType(root, "MemberExpression")) {
    root = stripParenExpression(root.object);
  }
  return root;
};

const isStableOutsideLoopReceiver = (
  receiver: EsTreeNode,
  receiverKey: string,
  loopNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const loopBody = getLoopBody(loopNode);
  if (!loopBody) return false;
  const receiverRoot = getReceiverRoot(receiver);
  if (isNodeOfType(receiverRoot, "Identifier")) {
    const receiverSymbol = context.scopes.symbolFor(receiverRoot);
    if (!receiverSymbol || isAstDescendant(receiverSymbol.bindingIdentifier, loopNode))
      return false;
  } else if (!isNodeOfType(receiverRoot, "ThisExpression")) {
    return false;
  }
  let isReceiverReassigned = false;
  walkAst(loopBody, (child: EsTreeNode): boolean | void => {
    if (isReceiverReassigned) return false;
    if (child !== loopBody && isFunctionLike(child)) return false;
    let writtenExpression: EsTreeNode | null = null;
    if (isNodeOfType(child, "AssignmentExpression")) {
      writtenExpression = child.left;
    } else if (isNodeOfType(child, "UpdateExpression")) {
      writtenExpression = child.argument;
    } else if (isNodeOfType(child, "UnaryExpression") && child.operator === "delete") {
      writtenExpression = child.argument;
    }
    if (writtenExpression && resolveExpressionKey(writtenExpression, context) === receiverKey) {
      isReceiverReassigned = true;
      return false;
    }
  });
  return !isReceiverReassigned;
};

const isObservedMemberCallOnReceiver = (
  candidate: EsTreeNode,
  receiverKey: string,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(candidate, "CallExpression")) return false;
  const candidateReceiver = getMemberCallReceiver(candidate);
  if (!candidateReceiver || resolveExpressionKey(candidateReceiver, context) !== receiverKey) {
    return false;
  }
  return !isNodeOfType(findTransparentExpressionRoot(candidate).parent, "ExpressionStatement");
};

const doesAwaitBridgeReceiverSnapshots = (
  awaitNode: EsTreeNode,
  loopNode: EsTreeNode,
  receiverKey: string,
  context: RuleContext,
): boolean => {
  const loopBody = getLoopBody(loopNode);
  if (!loopBody) return false;
  let hasDominatingObservation = false;
  let hasDominatedObservation = false;
  walkAst(loopBody, (child: EsTreeNode): boolean | void => {
    if (hasDominatingObservation && hasDominatedObservation) return false;
    if (child !== loopBody && isFunctionLike(child)) return false;
    if (isAstDescendant(child, awaitNode)) return;
    if (!isObservedMemberCallOnReceiver(child, receiverKey, context)) return;
    if (nodeDominatesNode(child, awaitNode, context)) {
      hasDominatingObservation = true;
    }
    if (nodeDominatesNode(awaitNode, child, context)) {
      hasDominatedObservation = true;
    }
  });
  return hasDominatingObservation && hasDominatedObservation;
};

const isOutputPassedToOwnerCallAfterLoop = (
  symbol: SymbolDescriptor,
  loopNode: EsTreeNode,
): boolean => {
  const enclosingFunction = findEnclosingFunction(loopNode);
  return symbol.references.some((reference) => {
    if (
      reference.identifier.range[0] <= loopNode.range[1] ||
      findEnclosingFunction(reference.identifier) !== enclosingFunction
    ) {
      return false;
    }
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const parent = referenceRoot.parent;
    if (
      !isNodeOfType(parent, "CallExpression") ||
      !parent.arguments.some((argument) => argument === referenceRoot)
    ) {
      return false;
    }
    const callee = stripParenExpression(parent.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return false;
    return isNodeOfType(getReceiverRoot(callee.object), "ThisExpression");
  });
};

const collectDirectAwaitResultSymbolIds = (
  awaitNode: EsTreeNode,
  loopBody: EsTreeNode,
  context: RuleContext,
): Set<number> => {
  const resultSymbolIds = new Set<number>();
  walkAst(loopBody, (child: EsTreeNode): boolean | void => {
    if (child !== loopBody && isFunctionLike(child)) return false;
    let bindingPattern: EsTreeNode | null = null;
    let assignedExpression: EsTreeNode | null = null;
    if (isNodeOfType(child, "VariableDeclarator") && child.init) {
      bindingPattern = child.id;
      assignedExpression = child.init;
    } else if (isNodeOfType(child, "AssignmentExpression")) {
      bindingPattern = child.left;
      assignedExpression = child.right;
    }
    if (!bindingPattern || !assignedExpression || !isAstDescendant(awaitNode, assignedExpression)) {
      return;
    }
    collectPatternBindingSymbolIds(bindingPattern, context.scopes, resultSymbolIds);
  });
  return resultSymbolIds;
};

const isDirectAwaitResultProperty = (
  expression: EsTreeNode,
  resultSymbolIds: ReadonlySet<number>,
  context: RuleContext,
): boolean => {
  const unwrappedExpression = stripParenExpression(expression);
  if (!isNodeOfType(unwrappedExpression, "MemberExpression")) return false;
  const resultRoot = getReceiverRoot(unwrappedExpression);
  if (!isNodeOfType(resultRoot, "Identifier")) return false;
  const resultSymbol = context.scopes.symbolFor(resultRoot);
  return Boolean(resultSymbol && resultSymbolIds.has(resultSymbol.id));
};

const doesAwaitProduceOwnerObservedResultProperty = (
  awaitNode: EsTreeNode,
  loopNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const loopBody = getLoopBody(loopNode);
  if (!loopBody) return false;
  const resultSymbolIds = collectDirectAwaitResultSymbolIds(awaitNode, loopBody, context);
  if (resultSymbolIds.size === 0) return false;
  let doesProduceObservedOrderedOutput = false;
  walkAst(loopBody, (child: EsTreeNode): boolean | void => {
    if (doesProduceObservedOrderedOutput) return false;
    if (child !== loopBody && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression") || !nodeDominatesNode(awaitNode, child, context)) {
      return;
    }
    const callee = child.callee;
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      callee.computed ||
      !isNodeOfType(callee.property, "Identifier") ||
      !ORDERED_OUTPUT_INSERTION_METHOD_NAMES.has(callee.property.name)
    ) {
      return;
    }
    const outputRoot = getReceiverRoot(callee.object);
    if (!isNodeOfType(outputRoot, "Identifier")) return;
    const outputSymbol = context.scopes.symbolFor(outputRoot);
    if (
      !outputSymbol ||
      isAstDescendant(outputSymbol.bindingIdentifier, loopNode) ||
      !isOutputPassedToOwnerCallAfterLoop(outputSymbol, loopNode)
    ) {
      return;
    }
    for (const insertionArgument of child.arguments) {
      if (!isDirectAwaitResultProperty(insertionArgument, resultSymbolIds, context)) continue;
      doesProduceObservedOrderedOutput = true;
      return false;
    }
  });
  return doesProduceObservedOrderedOutput;
};

const isOrderedSharedReceiverAwait = (
  awaitNode: EsTreeNode,
  loopNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const callExpression = getAwaitedMemberCall(awaitNode);
  if (!callExpression || !doesAwaitedCallReadIterationBinding(callExpression, loopNode, context)) {
    return false;
  }
  const receiver = getMemberCallReceiver(callExpression);
  if (!receiver) return false;
  const receiverKey = resolveExpressionKey(receiver, context);
  if (!receiverKey || !isStableOutsideLoopReceiver(receiver, receiverKey, loopNode, context)) {
    return false;
  }
  return (
    doesAwaitBridgeReceiverSnapshots(awaitNode, loopNode, receiverKey, context) ||
    (isNodeOfType(getReceiverRoot(receiver), "ThisExpression") &&
      isNodeOfType(stripParenExpression(receiver), "MemberExpression") &&
      doesAwaitProduceOwnerObservedResultProperty(awaitNode, loopNode, context))
  );
};

const isIntentionallySequentialAwait = (awaitNode: EsTreeNode, context: RuleContext): boolean =>
  isAwaitingPossiblyMutatedMemberCall(awaitNode, context) ||
  isAwaitingSleepLikeCall(awaitNode, context) ||
  isAwaitingPromiseConcurrencyCall(awaitNode) ||
  isAwaitingManualPromiseWait(awaitNode) ||
  doesAwaitedLocalCallInsertAwaitDerivedOutput(awaitNode, context);

const collectPatternIdentifiers = (pattern: EsTreeNode, target: Set<string>): void => {
  if (isNodeOfType(pattern, "Identifier")) {
    target.add(pattern.name);
  } else if (isNodeOfType(pattern, "ObjectPattern")) {
    for (const property of pattern.properties ?? []) {
      if (isNodeOfType(property, "Property") && property.value) {
        collectPatternIdentifiers(property.value, target);
      } else if (isNodeOfType(property, "RestElement") && property.argument) {
        collectPatternIdentifiers(property.argument, target);
      }
    }
  } else if (isNodeOfType(pattern, "ArrayPattern")) {
    for (const element of pattern.elements ?? []) {
      if (element) collectPatternIdentifiers(element, target);
    }
  } else if (isNodeOfType(pattern, "AssignmentPattern") && pattern.left) {
    collectPatternIdentifiers(pattern.left, target);
  }
};

const ARRAY_MUTATION_METHOD_NAMES = new Set(["push", "unshift", "splice"]);

// Variables initialized by reading any of `names` (e.g.
// `const prev = results[results.length - 1]`) carry the mutated array's
// state forward, so awaiting on them is also order-dependent. Iterated to
// a fixpoint to follow multi-step derivations. The declarators and their
// referenced names never change between passes, so they are collected in
// one walk and only the membership test repeats per round.
const addDerivedBindings = (block: EsTreeNode, names: Set<string>): void => {
  const declaratorBindings: Array<{ declaredName: string; referencedNames: Set<string> }> = [];
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (child !== block && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "VariableDeclarator") || !child.init) return;
    if (!isNodeOfType(child.id, "Identifier")) return;
    const referencedNames = new Set<string>();
    collectReferenceIdentifierNames(child.init, referencedNames);
    declaratorBindings.push({ declaredName: child.id.name, referencedNames });
  });
  let didGrow = true;
  while (didGrow) {
    didGrow = false;
    for (const { declaredName, referencedNames } of declaratorBindings) {
      if (names.has(declaredName)) continue;
      for (const referenced of referencedNames) {
        if (names.has(referenced)) {
          names.add(declaredName);
          didGrow = true;
          break;
        }
      }
    }
  }
};

// HACK: detects patterns like `cursor = (await fetch(cursor)).next` where
// the loop body assigns a variable that is then read by the next
// iteration's await argument — paginated fetch, retry loops, etc. Also
// covers carries that flow through an in-place array mutation
// (`results.push(await fetchNext(id, prev))` with `prev` read from
// `results`): the awaited argument reads a binding the loop mutates.
// Assignments, in-place array mutations, and awaited-argument reads inspect
// disjoint node types, so one walk collects all three signal sets.
const hasLoopCarriedDependency = (block: EsTreeNode): boolean => {
  const carried = new Set<string>();
  const awaitedReferences = new Set<string>();
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (child !== block && isFunctionLike(child)) return false;
    if (isNodeOfType(child, "AssignmentExpression") && child.left) {
      collectPatternIdentifiers(child.left, carried);
      return;
    }
    if (isNodeOfType(child, "AwaitExpression") && child.argument) {
      collectReferenceIdentifierNames(child.argument, awaitedReferences);
      return;
    }
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = child.callee;
    if (
      isNodeOfType(callee, "MemberExpression") &&
      !callee.computed &&
      isNodeOfType(callee.property, "Identifier") &&
      ARRAY_MUTATION_METHOD_NAMES.has(callee.property.name) &&
      isNodeOfType(callee.object, "Identifier")
    ) {
      carried.add(callee.object.name);
    }
  });
  if (carried.size === 0) return false;
  addDerivedBindings(block, carried);
  for (const name of carried) {
    if (awaitedReferences.has(name)) return true;
  }
  return false;
};

const NESTED_LOOP_OR_SWITCH_TYPES: ReadonlySet<string> = new Set([
  ...LOOP_TYPES,
  "SwitchStatement",
]);

const collectAwaitAssignedBindingNames = (block: EsTreeNode): Set<string> => {
  const awaitAssignedNames = new Set<string>();
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (child !== block && isFunctionLike(child)) return false;
    if (isNodeOfType(child, "VariableDeclarator") && child.id && containsDirectAwait(child.init)) {
      collectPatternIdentifiers(child.id, awaitAssignedNames);
    }
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      child.left &&
      containsDirectAwait(child.right)
    ) {
      collectPatternIdentifiers(child.left, awaitAssignedNames);
    }
  });
  return awaitAssignedNames;
};

const isAwaitDependentTest = (
  test: EsTreeNode | null | undefined,
  awaitAssignedNames: ReadonlySet<string>,
): boolean => {
  if (!test) return false;
  if (containsDirectAwait(test)) return true;
  const referencedNames = new Set<string>();
  collectReferenceIdentifierNames(test, referencedNames);
  for (const referencedName of referencedNames) {
    if (awaitAssignedNames.has(referencedName)) return true;
  }
  return false;
};

// `break` is captured by the nearest enclosing loop/switch, so an unlabeled
// `break` only exits the inspected loop when no loop/switch sits between it
// and the loop body. A labeled `break` exits the inspected loop exactly when
// the label names the loop's own `LabeledStatement` (`break outer` from a
// nested loop).
const doesBreakExitInspectedLoop = (
  breakStatement: EsTreeNodeOfType<"BreakStatement">,
  block: EsTreeNode,
  loopLabelName: string | null,
): boolean => {
  if (breakStatement.label) {
    return (
      isNodeOfType(breakStatement.label, "Identifier") &&
      breakStatement.label.name === loopLabelName
    );
  }
  let ancestor: EsTreeNode | null | undefined = breakStatement.parent;
  while (ancestor && ancestor !== block) {
    if (NESTED_LOOP_OR_SWITCH_TYPES.has(ancestor.type)) return false;
    ancestor = ancestor.parent;
  }
  return true;
};

const ITERATION_SHORT_CIRCUIT_STATEMENT_TYPES: ReadonlySet<string> = new Set([
  "ContinueStatement",
  "BreakStatement",
  "ReturnStatement",
  "ThrowStatement",
]);

const doesGuardShortCircuitIteration = (branch: EsTreeNode | null | undefined): boolean => {
  if (!branch) return false;
  if (ITERATION_SHORT_CIRCUIT_STATEMENT_TYPES.has(branch.type)) return true;
  if (isNodeOfType(branch, "BlockStatement")) {
    const statements = branch.body ?? [];
    return doesGuardShortCircuitIteration(statements[statements.length - 1]);
  }
  return false;
};

// `const raw = await get(); if (!raw) continue; … return raw;` — a guard
// clause that short-circuits the iteration on the awaited value makes
// every LATER statement in the same list (including the exit) conditioned
// on that await, even though the guard is a sibling, not an ancestor.
const isPrecededByAwaitDependentGuard = (
  blockStatement: EsTreeNodeOfType<"BlockStatement">,
  childStatement: EsTreeNode,
  awaitAssignedNames: ReadonlySet<string>,
): boolean => {
  for (const siblingStatement of blockStatement.body ?? []) {
    if (siblingStatement === childStatement) return false;
    if (
      isNodeOfType(siblingStatement, "IfStatement") &&
      isAwaitDependentTest(siblingStatement.test, awaitAssignedNames) &&
      (doesGuardShortCircuitIteration(siblingStatement.consequent) ||
        doesGuardShortCircuitIteration(siblingStatement.alternate))
    ) {
      return true;
    }
  }
  return false;
};

const isExitAwaitDependent = (
  exitStatement: EsTreeNode,
  block: EsTreeNode,
  awaitAssignedNames: ReadonlySet<string>,
): boolean => {
  // `return dataUrl` / `return await op()` — an exit that carries an
  // awaited value out of the loop is conditioned on the await by data flow.
  if (
    isNodeOfType(exitStatement, "ReturnStatement") &&
    exitStatement.argument &&
    isAwaitDependentTest(exitStatement.argument, awaitAssignedNames)
  ) {
    return true;
  }
  let isExitGuardedByAwaitIndependentCondition = false;
  let childOfAncestor: EsTreeNode = exitStatement;
  let ancestor: EsTreeNode | null | undefined = exitStatement;
  while (ancestor) {
    if (isNodeOfType(ancestor, "IfStatement")) {
      if (isAwaitDependentTest(ancestor.test, awaitAssignedNames)) return true;
      isExitGuardedByAwaitIndependentCondition = true;
    }
    // `try { return await op(); } catch { … }` — the exit only happens when
    // the awaited call succeeds, so this is a retry-until-success loop: the
    // exit is conditioned on the await through exception control flow. A
    // bare exit guarded by an await-INDEPENDENT condition inside the try
    // (`if (cancelled) return;`) is a cancellation check, not a success
    // exit, so it doesn't make the awaits order-dependent.
    if (
      isNodeOfType(ancestor, "TryStatement") &&
      ancestor.handler &&
      childOfAncestor === ancestor.block &&
      containsDirectAwait(ancestor.block) &&
      !isExitGuardedByAwaitIndependentCondition
    ) {
      return true;
    }
    if (
      isNodeOfType(ancestor, "SwitchStatement") &&
      isAwaitDependentTest(ancestor.discriminant, awaitAssignedNames)
    ) {
      return true;
    }
    if (
      isNodeOfType(ancestor, "BlockStatement") &&
      isPrecededByAwaitDependentGuard(ancestor, childOfAncestor, awaitAssignedNames)
    ) {
      return true;
    }
    if (ancestor === block) return false;
    childOfAncestor = ancestor;
    ancestor = ancestor.parent;
  }
  return false;
};

// A `return` / `break` that exits this loop CONDITIONED ON an awaited
// result means iterations are NOT independent: the loop short-circuits on
// the first hit (ordered fallback / first-success search), so the awaits
// must run in sequence — you can't decide whether to try iteration N+1
// until N resolves. Such a loop is order-dependent, not parallelizable, so
// we don't flag it. The condition can be an enclosing `if`/`switch` OR a
// preceding guard clause (`if (!raw) continue; … return raw;`). An exit
// whose condition never reads an awaited result (`if (signal.aborted)
// break;`) — or an unconditional one — doesn't make the awaits
// order-dependent, so the loop is still flagged.
const loopBodyHasAwaitDependentEarlyExit = (
  block: EsTreeNode,
  loopLabelName: string | null,
): boolean => {
  const awaitAssignedNames = collectAwaitAssignedBindingNames(block);
  addDerivedBindings(block, awaitAssignedNames);
  let hasAwaitDependentExit = false;
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (hasAwaitDependentExit) return false;
    if (child !== block && isFunctionLike(child)) return false;
    const isExitOfInspectedLoop =
      isNodeOfType(child, "ReturnStatement") ||
      (isNodeOfType(child, "BreakStatement") &&
        doesBreakExitInspectedLoop(child, block, loopLabelName));
    if (!isExitOfInspectedLoop) return;
    if (isExitAwaitDependent(child, block, awaitAssignedNames)) {
      hasAwaitDependentExit = true;
      return false;
    }
  });
  return hasAwaitDependentExit;
};

const MUTATING_ARRAY_METHOD_NAMES = new Set([...ARRAY_MUTATION_METHOD_NAMES, "pop", "shift"]);

const collectBodyWrittenBindingNames = (block: EsTreeNode): Set<string> => {
  const writtenNames = new Set<string>();
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (child !== block && isFunctionLike(child)) return false;
    if (isNodeOfType(child, "AssignmentExpression") && child.left) {
      collectPatternIdentifiers(child.left, writtenNames);
      const assignedRootName = getRootObjectIdentifierName(child.left);
      if (assignedRootName) writtenNames.add(assignedRootName);
      return;
    }
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = child.callee;
    if (
      isNodeOfType(callee, "MemberExpression") &&
      !callee.computed &&
      isNodeOfType(callee.property, "Identifier") &&
      MUTATING_ARRAY_METHOD_NAMES.has(callee.property.name)
    ) {
      const receiverRootName = getRootObjectIdentifierName(callee.object);
      if (receiverRootName) writtenNames.add(receiverRootName);
    }
  });
  return writtenNames;
};

// A `while`/`do-while` whose continuation condition reads state the body
// writes (drain queues, pagination cursors, `while (!done)` stream pumps,
// fetch-until-enough accumulators) is sequential BY CONSTRUCTION — the
// next iteration cannot be decided before the current one finishes.
const isLoopTestDependentOnBodyState = (
  test: EsTreeNode | null | undefined,
  body: EsTreeNode,
): boolean => {
  if (!test) return false;
  const testReferencedNames = new Set<string>();
  collectReferenceIdentifierNames(test, testReferencedNames);
  if (testReferencedNames.size === 0) return false;
  const writtenNames = collectBodyWrittenBindingNames(body);
  const awaitAssignedNames = collectAwaitAssignedBindingNames(body);
  addDerivedBindings(body, awaitAssignedNames);
  for (const referencedName of testReferencedNames) {
    if (writtenNames.has(referencedName) || awaitAssignedNames.has(referencedName)) return true;
  }
  return false;
};

const getLoopLabelName = (loopNode: EsTreeNode): string | null => {
  const parent = loopNode.parent;
  if (isNodeOfType(parent, "LabeledStatement") && isNodeOfType(parent.label, "Identifier")) {
    return parent.label.name;
  }
  return null;
};

// One deliberate sequencing await in the body — a backoff sleep, a
// `Promise.all` over a batch, a DB transaction step — marks the WHOLE loop
// as intentionally paced: the author already chose sequential execution,
// so parallelizing the remaining awaits would change semantics.
const loopBodyHasIntentionallySequentialAwait = (
  block: EsTreeNode,
  context: RuleContext,
): boolean => {
  let foundIntentional = false;
  walkAst(block, (child: EsTreeNode): boolean | void => {
    if (foundIntentional) return false;
    if (isInlineFunctionExpression(child) || isNodeOfType(child, "FunctionDeclaration"))
      return false;
    if (isNodeOfType(child, "AwaitExpression") && isIntentionallySequentialAwait(child, context)) {
      foundIntentional = true;
      return false;
    }
  });
  return foundIntentional;
};

const ITERATION_METHOD_NAMES_WITH_CALLBACK = new Set([
  "forEach",
  "map",
  "filter",
  "reduce",
  "reduceRight",
  "find",
  "findIndex",
  "some",
  "every",
  "flatMap",
]);

// HACK: `await Promise.all(items.map(async item => { await fetch(item); }))`
// is the canonical PARALLEL-async pattern — not a bug. The async callbacks
// produce an array of promises that `Promise.all` (and friends) await
// concurrently. The promise array may flow into the combinator through a
// chained `.filter(...)`, an array literal / spread, or a local binding
// that is combined later (`const jobs = items.map(async …); await
// Promise.all(jobs)`), so follow those transparent hops before deciding.
const CHAINED_ARRAY_METHOD_NAMES = new Set([
  "filter",
  "flat",
  "slice",
  "concat",
  "reverse",
  "sort",
  "toReversed",
  "toSorted",
]);

const resolvePromiseFlowNode = (mapCall: EsTreeNode): EsTreeNode => {
  let current: EsTreeNode = mapCall;
  while (true) {
    current = findTransparentExpressionRoot(current);
    const parent = current.parent;
    if (!parent) return current;
    if (isNodeOfType(parent, "SpreadElement") || isNodeOfType(parent, "ArrayExpression")) {
      current = parent;
      continue;
    }
    if (isNodeOfType(parent, "LogicalExpression")) {
      current = parent;
      continue;
    }
    if (isNodeOfType(parent, "ConditionalExpression") && parent.test !== current) {
      current = parent;
      continue;
    }
    if (isNodeOfType(parent, "MemberExpression") && parent.object === current) {
      const grandParent = parent.parent;
      if (
        isNodeOfType(grandParent, "CallExpression") &&
        grandParent.callee === parent &&
        !parent.computed &&
        isNodeOfType(parent.property, "Identifier") &&
        CHAINED_ARRAY_METHOD_NAMES.has(parent.property.name)
      ) {
        current = grandParent;
        continue;
      }
    }
    return current;
  }
};

const findEnclosingFunctionOrProgram = (node: EsTreeNode): EsTreeNode => {
  let current: EsTreeNode = node;
  while (current.parent && !isFunctionLike(current)) {
    current = current.parent;
  }
  return current;
};

const isBindingCombinedWithPromiseConcurrency = (
  bindingName: string,
  scope: EsTreeNode,
): boolean => {
  let isCombined = false;
  walkAst(scope, (child: EsTreeNode): boolean | void => {
    if (isCombined) return false;
    if (!isPromiseConcurrencyCall(child)) return;
    const referencedNames = new Set<string>();
    for (const combinatorArgument of child.arguments ?? []) {
      collectReferenceIdentifierNames(combinatorArgument, referencedNames);
    }
    if (referencedNames.has(bindingName)) {
      isCombined = true;
      return false;
    }
  });
  return isCombined;
};

const isWrappedInPromiseConcurrency = (mapCall: EsTreeNode, context: RuleContext): boolean => {
  const flowNode = resolvePromiseFlowNode(mapCall);
  const parent = flowNode.parent;
  if (
    isNodeOfType(parent, "CallExpression") &&
    isPromiseConcurrencyCall(parent) &&
    (parent.arguments ?? []).some((argument) => argument === flowNode)
  ) {
    return true;
  }
  if (
    isNodeOfType(parent, "CallExpression") &&
    isLocalPromiseCollector(parent, flowNode, context.scopes)
  )
    return true;
  let bindingName: string | null = null;
  if (
    isNodeOfType(parent, "VariableDeclarator") &&
    parent.init === flowNode &&
    isNodeOfType(parent.id, "Identifier")
  ) {
    bindingName = parent.id.name;
  } else if (
    isNodeOfType(parent, "AssignmentExpression") &&
    parent.right === flowNode &&
    isNodeOfType(parent.left, "Identifier")
  ) {
    bindingName = parent.left.name;
  }
  if (!bindingName || !parent) return false;
  return isBindingCombinedWithPromiseConcurrency(
    bindingName,
    findEnclosingFunctionOrProgram(parent),
  );
};

// A sequential loop inside a `worker` function that is instantiated
// several times into `Promise.all(Array.from({ length: N }, worker))` is
// a bounded worker pool: each worker draining items one at a time IS the
// concurrency-limit mechanism, not a missed parallelization.
const isLoopInsideWorkerPoolFunction = (loopNode: EsTreeNode): boolean => {
  const enclosingFunction = findEnclosingFunctionOrProgram(loopNode);
  if (!isFunctionLike(enclosingFunction)) return false;
  let functionBindingName: string | null = null;
  if (
    isNodeOfType(enclosingFunction, "FunctionDeclaration") &&
    isNodeOfType(enclosingFunction.id, "Identifier")
  ) {
    functionBindingName = enclosingFunction.id.name;
  } else if (
    isNodeOfType(enclosingFunction.parent, "VariableDeclarator") &&
    isNodeOfType(enclosingFunction.parent.id, "Identifier")
  ) {
    functionBindingName = enclosingFunction.parent.id.name;
  }
  if (!functionBindingName || !enclosingFunction.parent) return false;
  return isBindingCombinedWithPromiseConcurrency(
    functionBindingName,
    findEnclosingFunctionOrProgram(enclosingFunction.parent),
  );
};

const ARRAY_PROTOTYPE_EXPOSURE_GLOBALS = new Set([
  "Array",
  "Function",
  "Object",
  "Reflect",
  "eval",
  "global",
  "globalThis",
  "self",
  "window",
]);
const ARRAY_PROTOTYPE_EXPOSURE_PROPERTIES = new Set([
  "Array",
  "__proto__",
  "constructor",
  "getPrototypeOf",
  "prototype",
  "setPrototypeOf",
]);
const arrayPrototypeExposureByScope = new WeakMap<ScopeAnalysis, boolean>();

const hasArrayPrototypeExposure = (scopes: ScopeAnalysis): boolean => {
  const cached = arrayPrototypeExposureByScope.get(scopes);
  if (cached !== undefined) return cached;
  const exposed = someAst(scopes.rootScope.node, (node) => {
    if (isNodeOfType(node, "Identifier")) {
      return ARRAY_PROTOTYPE_EXPOSURE_GLOBALS.has(node.name) && scopes.isGlobalReference(node);
    }
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const property = getStaticPropertyKeyName(node, {
        allowComputedString: true,
        stringifyNonStringLiterals: true,
      });
      return property === null || ARRAY_PROTOTYPE_EXPOSURE_PROPERTIES.has(property);
    }
    return isNodeOfType(node, "WithStatement");
  });
  arrayPrototypeExposureByScope.set(scopes, exposed);
  return exposed;
};

const isFiniteNumberLiteral = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "Literal") && typeof node.value === "number" && Number.isFinite(node.value);

const isAwaitedInReturningTryWithFallback = (call: EsTreeNodeOfType<"CallExpression">): boolean => {
  const root = findTransparentExpressionRoot(call);
  const consumer = root.parent;
  if (!isNodeOfType(consumer, "AwaitExpression") || consumer.argument !== root) return false;

  const awaitedRoot = findTransparentExpressionRoot(consumer);
  const returning = awaitedRoot.parent;
  if (!isNodeOfType(returning, "ReturnStatement") || returning.argument !== awaitedRoot)
    return false;
  const tryBlock = returning.parent;
  if (!isNodeOfType(tryBlock, "BlockStatement") || tryBlock.body.length !== 1) return false;
  const enclosingTry = tryBlock.parent;
  if (
    !isNodeOfType(enclosingTry, "TryStatement") ||
    enclosingTry.block !== tryBlock ||
    !enclosingTry.handler ||
    enclosingTry.handler.param ||
    enclosingTry.finalizer
  ) {
    return false;
  }

  const owner = findEnclosingFunction(enclosingTry);
  if (!isFunctionLike(owner) || !owner.async || owner.generator) return false;
  const catchBody = enclosingTry.handler.body.body;
  const fallback = catchBody[0];
  return (
    catchBody.length === 1 &&
    isNodeOfType(fallback, "ReturnStatement") &&
    isFiniteNumberLiteral(fallback.argument)
  );
};

const isObservedPureAsyncNumericFold = (
  call: EsTreeNodeOfType<"CallExpression">,
  callback: EsTreeNodeOfType<"ArrowFunctionExpression" | "FunctionExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    call.optional ||
    !isNodeOfType(call.callee, "MemberExpression") ||
    call.callee.computed ||
    call.callee.optional ||
    call.arguments.length !== 2 ||
    !isFiniteNumberLiteral(call.arguments[1]) ||
    callback.generator ||
    callback.params.length !== 2 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2
  ) {
    return false;
  }

  const receiver = stripParenExpression(call.callee.object);
  const [previous, item] = callback.params;
  const [resolution, returning] = callback.body.body;
  if (
    !isNodeOfType(receiver, "ArrayExpression") ||
    receiver.elements.length === 0 ||
    !receiver.elements.every(isFiniteNumberLiteral) ||
    !isNodeOfType(previous, "Identifier") ||
    !isNodeOfType(item, "Identifier") ||
    !isNodeOfType(resolution, "VariableDeclaration") ||
    resolution.kind !== "const" ||
    resolution.declarations.length !== 1 ||
    !isNodeOfType(returning, "ReturnStatement") ||
    !returning.argument
  ) {
    return false;
  }

  const settledDeclaration = resolution.declarations[0];
  if (!settledDeclaration?.init || !isNodeOfType(settledDeclaration.id, "Identifier")) {
    return false;
  }
  const awaited = stripParenExpression(settledDeclaration.init);
  const sum = stripParenExpression(returning.argument);
  if (
    !isNodeOfType(awaited, "AwaitExpression") ||
    !isNodeOfType(sum, "BinaryExpression") ||
    sum.operator !== "+"
  ) {
    return false;
  }

  const scaled = stripParenExpression(sum.left);
  if (!isNodeOfType(scaled, "BinaryExpression") || scaled.operator !== "*") return false;
  const factor = stripParenExpression(scaled.right);
  if (
    !isNodeOfType(factor, "Literal") ||
    typeof factor.value !== "number" ||
    !Number.isInteger(factor.value) ||
    factor.value < 2
  ) {
    return false;
  }

  const previousSymbol = scopes.symbolFor(previous);
  const settledSymbol = scopes.symbolFor(settledDeclaration.id);
  const itemSymbol = scopes.symbolFor(item);
  return Boolean(
    previousSymbol &&
    settledSymbol &&
    itemSymbol &&
    scopes.symbolFor(stripParenExpression(awaited.argument)) === previousSymbol &&
    scopes.symbolFor(stripParenExpression(scaled.left)) === settledSymbol &&
    scopes.symbolFor(stripParenExpression(sum.right)) === itemSymbol &&
    isAwaitedInReturningTryWithFallback(call) &&
    !hasArrayPrototypeExposure(scopes),
  );
};

export const asyncAwaitInLoop = defineRule({
  id: "async-await-in-loop",
  title: "await inside a loop",
  severity: "warn",
  tags: ["test-noise"],
  recommendation:
    "Consider concurrent calls only for independent asynchronous work. Shared queues or synchronous work may not benefit. Preserve resource limits, transaction ordering, and failure/cancellation semantics; observe all callback promises.",
  create: (context: RuleContext) => {
    let hasTestLibraryImport = false;
    const inspectLoop = (
      loopNode:
        | EsTreeNodeOfType<"ForStatement">
        | EsTreeNodeOfType<"ForInStatement">
        | EsTreeNodeOfType<"ForOfStatement">
        | EsTreeNodeOfType<"WhileStatement">
        | EsTreeNodeOfType<"DoWhileStatement">,
      label: string,
    ): void => {
      if (hasTestLibraryImport) return;
      const loopBody = loopNode.body;
      if (!loopBody) return;
      if (!findFirstAwaitOutsideNestedFunctions(loopBody, true)) return;
      if (loopBodyHasIntentionallySequentialAwait(loopBody, context)) return;
      if (
        (isNodeOfType(loopNode, "WhileStatement") || isNodeOfType(loopNode, "DoWhileStatement")) &&
        isLoopTestDependentOnBodyState(loopNode.test, loopBody)
      ) {
        return;
      }
      if (hasLoopCarriedDependency(loopBody)) return;
      if (loopBodyHasAwaitDependentEarlyExit(loopBody, getLoopLabelName(loopNode))) return;
      if (isLoopInsideWorkerPoolFunction(loopNode)) return;
      const firstAwait = findFirstAwaitOutsideNestedFunctions(
        loopBody,
        true,
        (awaitNode) =>
          isOrderedSharedReceiverAwait(awaitNode, loopNode, context) ||
          isAwaitingImportedHostYield({
            awaitNode,
            filename: context.filename,
            scopes: context.scopes,
          }),
      );
      if (firstAwait) {
        context.report({
          node: firstAwait,
          message: `This ${label} waits before starting the next iteration. If iterations perform independent asynchronous work, consider bounded concurrency; await syntax alone does not establish a speedup.`,
        });
      }
    };

    return {
      ImportDeclaration(node: EsTreeNodeOfType<"ImportDeclaration">) {
        if (isTestLibraryImportSource(node.source?.value)) hasTestLibraryImport = true;
      },
      ForStatement(node: EsTreeNodeOfType<"ForStatement">) {
        inspectLoop(node, "for-loop");
      },
      ForInStatement(node: EsTreeNodeOfType<"ForInStatement">) {
        inspectLoop(node, "for…in loop");
      },
      ForOfStatement(node: EsTreeNodeOfType<"ForOfStatement">) {
        // `for await (const x of …)` is the legitimate async-iterator
        // pattern — skip it.
        if (node.await) return;
        inspectLoop(node, "for…of loop");
      },
      WhileStatement(node: EsTreeNodeOfType<"WhileStatement">) {
        inspectLoop(node, "while-loop");
      },
      DoWhileStatement(node: EsTreeNodeOfType<"DoWhileStatement">) {
        inspectLoop(node, "do-while loop");
      },
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (hasTestLibraryImport) return;
        if (!isNodeOfType(node.callee, "MemberExpression")) return;
        if (!isNodeOfType(node.callee.property, "Identifier")) return;
        const methodName = node.callee.property.name;
        if (!ITERATION_METHOD_NAMES_WITH_CALLBACK.has(methodName)) return;

        const callback = node.arguments?.[0];
        if (!callback || !isInlineFunctionExpression(callback)) return;
        if (!callback.async) return;
        const body = callback.body;
        if (!body) return;

        if (
          (methodName === "map" || methodName === "flatMap") &&
          isWrappedInPromiseConcurrency(node, context)
        ) {
          return;
        }
        const firstAwait = findFirstAwaitOutsideNestedFunctions(body);
        if (
          firstAwait &&
          methodName === "reduce" &&
          isObservedPureAsyncNumericFold(node, callback, context.scopes)
        ) {
          return;
        }
        if (firstAwait) {
          const message =
            methodName === "forEach"
              ? "Async callback in .forEach returns a promise that .forEach ignores. Use a `for…of` loop to await each operation, or collect and observe promises when concurrent work is safe."
              : `Async callback in .${methodName} returns a promise that the array method does not await. Check that its consumer observes completion and handles rejections; callbacks may already overlap.`;
          context.report({ node: firstAwait, message });
        }
      },
    };
  },
});
