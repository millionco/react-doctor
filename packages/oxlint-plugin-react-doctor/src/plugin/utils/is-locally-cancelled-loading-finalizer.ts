import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getImportedName } from "./get-imported-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const isDirectReactHook = (
  call: EsTreeNode | null | undefined,
  name: "useEffect" | "useState",
  scopes: ScopeAnalysis,
): call is EsTreeNodeOfType<"CallExpression"> => {
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    !isNodeOfType(call.callee, "Identifier")
  ) {
    return false;
  }
  const binding = scopes.symbolFor(call.callee);
  const specifier = binding?.declarationNode;
  return (
    isNodeOfType(specifier, "ImportSpecifier") &&
    specifier.importKind !== "type" &&
    getImportedName(specifier) === name &&
    isNodeOfType(specifier.parent, "ImportDeclaration") &&
    specifier.parent.importKind !== "type" &&
    specifier.parent.source.value === "react"
  );
};

const isBooleanSetterCall = (call: EsTreeNodeOfType<"CallExpression">, value: boolean): boolean => {
  const argument = call.arguments[0];
  return (
    !call.optional &&
    call.arguments.length === 1 &&
    isNodeOfType(call.callee, "Identifier") &&
    isNodeOfType(argument, "Literal") &&
    argument.value === value
  );
};

const isDirectLoadingTry = (
  request: EsTreeNode,
  loadingStart: EsTreeNode,
  protectedTry: EsTreeNodeOfType<"TryStatement">,
): request is EsTreeNodeOfType<"ArrowFunctionExpression"> => {
  if (
    !isNodeOfType(request, "ArrowFunctionExpression") ||
    !request.async ||
    request.params.length !== 0 ||
    !isNodeOfType(request.body, "BlockStatement") ||
    !isNodeOfType(loadingStart, "CallExpression")
  ) {
    return false;
  }
  const [startStatement, tryStatement] = request.body.body;
  if (
    request.body.body.length !== 2 ||
    !isNodeOfType(startStatement, "ExpressionStatement") ||
    stripParenExpression(startStatement.expression) !== loadingStart ||
    tryStatement !== protectedTry ||
    !isBooleanSetterCall(loadingStart, true)
  ) {
    return false;
  }

  return true;
};

const hasUnconditionalLoadingGeneration = (
  request: EsTreeNodeOfType<"ArrowFunctionExpression">,
  loadingStart: EsTreeNodeOfType<"CallExpression">,
  cancellationTests: ReadonlyArray<EsTreeNode>,
  resets: ReadonlyArray<EsTreeNodeOfType<"CallExpression">>,
  scopes: ScopeAnalysis,
): boolean => {
  const requestRoot = findTransparentExpressionRoot(request);
  const launch = requestRoot.parent;
  if (
    !isNodeOfType(launch, "CallExpression") ||
    launch.optional ||
    launch.callee !== requestRoot ||
    launch.arguments.length !== 0
  ) {
    return false;
  }
  const launchRoot = findTransparentExpressionRoot(launch);
  const discard = launchRoot.parent;
  const launchStatement = findTransparentExpressionRoot(
    isNodeOfType(discard, "UnaryExpression") && discard.operator === "void" ? discard : launchRoot,
  ).parent;
  const effect = findEnclosingFunction(launch);
  if (
    !isNodeOfType(effect, "ArrowFunctionExpression") ||
    effect.async ||
    effect.params.length !== 0 ||
    !isNodeOfType(effect.body, "BlockStatement")
  ) {
    return false;
  }

  const [markerDeclaration, launchEntry, cleanupReturn] = effect.body.body;
  if (
    effect.body.body.length !== 3 ||
    launchEntry !== launchStatement ||
    !isNodeOfType(launchEntry, "ExpressionStatement") ||
    !isNodeOfType(markerDeclaration, "VariableDeclaration") ||
    markerDeclaration.kind !== "let" ||
    markerDeclaration.declarations.length !== 1 ||
    !isNodeOfType(cleanupReturn, "ReturnStatement") ||
    !cleanupReturn.argument
  ) {
    return false;
  }
  const marker = markerDeclaration.declarations[0];
  const cleanup = stripParenExpression(cleanupReturn.argument);
  if (
    !isNodeOfType(marker.id, "Identifier") ||
    !isNodeOfType(marker.init, "Literal") ||
    marker.init.value !== false ||
    !isNodeOfType(cleanup, "ArrowFunctionExpression") ||
    cleanup.async ||
    cleanup.params.length !== 0 ||
    !isNodeOfType(cleanup.body, "BlockStatement") ||
    cleanup.body.body.length !== 1
  ) {
    return false;
  }
  const retirementStatement = cleanup.body.body[0];
  if (!isNodeOfType(retirementStatement, "ExpressionStatement")) return false;
  const retirement = stripParenExpression(retirementStatement.expression);
  if (
    !isNodeOfType(retirement, "AssignmentExpression") ||
    retirement.operator !== "=" ||
    !isNodeOfType(retirement.left, "Identifier") ||
    !isNodeOfType(retirement.right, "Literal") ||
    retirement.right.value !== true
  ) {
    return false;
  }

  const effectRoot = findTransparentExpressionRoot(effect);
  const effectCall = effectRoot.parent;
  if (
    !isDirectReactHook(effectCall, "useEffect", scopes) ||
    effectCall.arguments[0] !== effectRoot ||
    effectCall.arguments.length > 2 ||
    (effectCall.arguments.length === 2 && !isNodeOfType(effectCall.arguments[1], "ArrayExpression"))
  ) {
    return false;
  }

  const program = scopes.rootScope.node;
  const cancelled = scopes.symbolFor(marker.id);
  const setter = scopes.symbolFor(loadingStart.callee);
  const cancellationIdentifiers = new Set(cancellationTests);
  if (
    !cancelled ||
    !setter ||
    setter.kind !== "const" ||
    cancellationTests.some((test) => scopes.symbolFor(test) !== cancelled) ||
    scopes.symbolFor(retirement.left) !== cancelled ||
    resets.some((reset) => scopes.symbolFor(reset.callee) !== setter) ||
    !hasCompleteSymbolReferences(cancelled, program, scopes) ||
    !hasCompleteSymbolReferences(setter, program, scopes) ||
    cancelled.references.length !== cancellationTests.length + 1 ||
    !cancelled.references.every(
      ({ identifier }) => cancellationIdentifiers.has(identifier) || identifier === retirement.left,
    ) ||
    setter.references.length !== resets.length + 1 ||
    !setter.references.every(
      ({ identifier, flag }) =>
        flag === "read" &&
        (identifier === loadingStart.callee || resets.some((reset) => identifier === reset.callee)),
    )
  ) {
    return false;
  }

  const setterDeclaration = setter.declarationNode;
  const owner = findEnclosingFunction(effect);
  const effectStatement = findTransparentExpressionRoot(effectCall).parent;
  if (
    !isFunctionLike(owner) ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    !isNodeOfType(effectStatement, "ExpressionStatement") ||
    effectStatement.parent !== owner.body ||
    !isNodeOfType(setterDeclaration, "VariableDeclarator") ||
    setterDeclaration.parent?.parent !== owner.body ||
    setterDeclaration.range[0] >= effectStatement.range[0] ||
    !isNodeOfType(setterDeclaration.id, "ArrayPattern") ||
    setterDeclaration.id.elements[1] !== setter.bindingIdentifier ||
    !isDirectReactHook(setterDeclaration.init, "useState", scopes)
  ) {
    return false;
  }

  let hasDirectEval = false;
  walkAst(owner, (node) => {
    if (hasDirectEval) return false;
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = stripParenExpression(node.callee);
    if (isNodeOfType(callee, "Identifier") && callee.name === "eval") {
      hasDirectEval = true;
      return false;
    }
  });
  return !hasDirectEval;
};

export const isLocallyCancelledLoadingFinalizer = (
  request: EsTreeNode,
  loadingStart: EsTreeNode,
  reset: EsTreeNode,
  protectedTry: EsTreeNodeOfType<"TryStatement">,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(loadingStart, "CallExpression") ||
    !isNodeOfType(reset, "CallExpression") ||
    !isBooleanSetterCall(reset, false) ||
    !isDirectLoadingTry(request, loadingStart, protectedTry)
  ) {
    return false;
  }
  const guard = protectedTry.finalizer?.body[0];
  if (
    protectedTry.finalizer?.body.length !== 1 ||
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate
  ) {
    return false;
  }
  const resetStatement = isNodeOfType(guard.consequent, "BlockStatement")
    ? guard.consequent.body.length === 1
      ? guard.consequent.body[0]
      : null
    : guard.consequent;
  const test = stripParenExpression(guard.test);
  if (
    !isNodeOfType(test, "UnaryExpression") ||
    test.operator !== "!" ||
    !isNodeOfType(test.argument, "Identifier") ||
    !isNodeOfType(resetStatement, "ExpressionStatement") ||
    stripParenExpression(resetStatement.expression) !== reset
  ) {
    return false;
  }

  return hasUnconditionalLoadingGeneration(request, loadingStart, [test.argument], [reset], scopes);
};

const readCancelledReset = (
  guard: EsTreeNode,
  statement: EsTreeNode,
): { test: EsTreeNode; reset: EsTreeNodeOfType<"CallExpression"> } | null => {
  if (!isNodeOfType(guard, "IfStatement") || guard.alternate) return null;
  const test = stripParenExpression(guard.test);
  const earlyReturn = isNodeOfType(guard.consequent, "BlockStatement")
    ? guard.consequent.body.length === 1
      ? guard.consequent.body[0]
      : null
    : guard.consequent;
  if (
    !isNodeOfType(test, "Identifier") ||
    !isNodeOfType(earlyReturn, "ReturnStatement") ||
    earlyReturn.argument ||
    !isNodeOfType(statement, "ExpressionStatement")
  ) {
    return null;
  }
  const reset = stripParenExpression(statement.expression);
  return isNodeOfType(reset, "CallExpression") && isBooleanSetterCall(reset, false)
    ? { test, reset }
    : null;
};

export const isLocallyCancelledMirroredLoadingReset = (
  request: EsTreeNode,
  loadingStart: EsTreeNode,
  awaitNode: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(request, "ArrowFunctionExpression") ||
    !isNodeOfType(request.body, "BlockStatement") ||
    !isNodeOfType(loadingStart, "CallExpression")
  ) {
    return false;
  }
  const protectedTry = request.body.body[1];
  if (
    !isNodeOfType(protectedTry, "TryStatement") ||
    protectedTry.finalizer ||
    !protectedTry.handler ||
    (protectedTry.handler.param && !isNodeOfType(protectedTry.handler.param, "Identifier")) ||
    !isDirectLoadingTry(request, loadingStart, protectedTry)
  ) {
    return false;
  }
  const success = protectedTry.block.body;
  const failure = protectedTry.handler.body.body;
  if (
    success.length !== 3 ||
    failure.length !== 2 ||
    !isNodeOfType(success[0], "ExpressionStatement") ||
    stripParenExpression(success[0].expression) !== awaitNode
  ) {
    return false;
  }
  const onSuccess = readCancelledReset(success[1], success[2]);
  const onFailure = readCancelledReset(failure[0], failure[1]);
  return Boolean(
    onSuccess &&
    onFailure &&
    hasUnconditionalLoadingGeneration(
      request,
      loadingStart,
      [onSuccess.test, onFailure.test],
      [onSuccess.reset, onFailure.reset],
      scopes,
    ),
  );
};
