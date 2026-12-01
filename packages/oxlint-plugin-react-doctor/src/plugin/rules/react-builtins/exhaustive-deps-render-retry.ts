import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getSymbolTypeAnnotation } from "../../utils/get-symbol-type-annotation.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { resolveReactUseStatePair } from "../../utils/resolve-react-use-state-pair.js";
import { unwrapExpression } from "./exhaustive-deps-low-level.js";

const isReadonlyBinding = (symbol: SymbolDescriptor): boolean =>
  symbol.references.every((reference) => reference.flag === "read");

const isNamedReactCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = unwrapExpression(call.callee);
  if (call.optional || !isNodeOfType(callee, "Identifier")) return false;
  const importSpecifier = scopes.symbolFor(callee)?.declarationNode;
  const importDeclaration = importSpecifier?.parent;
  return (
    isNodeOfType(importSpecifier, "ImportSpecifier") &&
    importSpecifier.importKind !== "type" &&
    isNodeOfType(importDeclaration, "ImportDeclaration") &&
    importDeclaration.importKind !== "type" &&
    importDeclaration.source.value === "react" &&
    getImportedName(importSpecifier) === name
  );
};

const getLocalStatePair = (
  symbol: SymbolDescriptor | null,
  body: EsTreeNode,
  scopes: ScopeAnalysis,
) => {
  if (symbol?.kind !== "const" || !isReadonlyBinding(symbol)) return null;
  const declarator = symbol.declarationNode;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.parent?.parent !== body ||
    !isNodeOfType(declarator.id, "ArrayPattern") ||
    declarator.id.elements[0] !== symbol.bindingIdentifier ||
    !isNodeOfType(declarator.init, "CallExpression") ||
    !isNamedReactCall(declarator.init, "useState", scopes)
  ) {
    return null;
  }
  const setter = declarator.id.elements[1];
  if (!isNodeOfType(setter, "Identifier")) return null;
  const pair = resolveReactUseStatePair(setter, scopes);
  return pair?.stateSymbol === symbol
    ? { setter: pair.setterSymbol, call: declarator.init, statement: declarator.parent }
    : null;
};

const getIdentifierSymbol = (expression: EsTreeNode, scopes: ScopeAnalysis) => {
  const identifier = unwrapExpression(expression);
  return isNodeOfType(identifier, "Identifier") ? scopes.symbolFor(identifier) : null;
};

export const isDiscardedRenderArrayDependency = (
  hook: EsTreeNodeOfType<"CallExpression">,
  dependency: SymbolDescriptor,
  scopes: ScopeAnalysis,
  hookName: "useEffect" | "useMemo",
): boolean => {
  const initializer = getDirectConstInitializer(dependency);
  if (!initializer || !isReadonlyBinding(dependency)) return false;
  const selection = unwrapExpression(initializer);
  if (!isNodeOfType(selection, "ConditionalExpression")) return false;
  const freshArray = unwrapExpression(selection.consequent);
  if (!isNodeOfType(freshArray, "ArrayExpression") || freshArray.elements.length !== 0)
    return false;
  const isMemo = hookName === "useMemo";
  const hookParent = hook.parent;
  const hookStatement =
    isMemo && isNodeOfType(hookParent, "VariableDeclarator") && hookParent.init === hook
      ? hookParent.parent
      : hookParent;
  const component = findEnclosingFunction(hook);
  const componentBody = hookStatement?.parent;
  const dependencyStatement = dependency.declarationNode.parent;
  const validHookStatement = isMemo
    ? isNodeOfType(hookStatement, "VariableDeclaration")
    : isNodeOfType(hookStatement, "ExpressionStatement");
  if (
    !hookStatement ||
    !validHookStatement ||
    !isNodeOfType(componentBody, "BlockStatement") ||
    componentBody.parent !== component ||
    !isNodeOfType(dependencyStatement, "VariableDeclaration") ||
    dependencyStatement.parent !== componentBody ||
    !isNamedReactCall(hook, hookName, scopes)
  ) {
    return false;
  }
  const selected = getIdentifierSymbol(selection.alternate, scopes);
  const selectedPair = getLocalStatePair(selected, componentBody, scopes);
  if (!selectedPair) return false;
  const guard = getIdentifierSymbol(selection.test, scopes);
  if (
    !guard ||
    !isReadonlyBinding(guard) ||
    guard.declarationNode.parent?.parent !== componentBody
  ) {
    return false;
  }
  const guardInitializer = getDirectConstInitializer(guard);
  const comparison = guardInitializer && unwrapExpression(guardInitializer);
  if (!isNodeOfType(comparison, "BinaryExpression") || comparison.operator !== "!==") return false;
  const left = getIdentifierSymbol(comparison.left, scopes);
  const right = getIdentifierSymbol(comparison.right, scopes);
  const incoming = left?.kind === "parameter" ? left : right;
  const previous = incoming === left ? right : left;
  if (
    incoming?.kind !== "parameter" ||
    incoming.scope.node !== component ||
    !isReadonlyBinding(incoming) ||
    (isMemo &&
      (!isNodeOfType(getSymbolTypeAnnotation(incoming), "TSStringKeyword") ||
        !hasCompleteSymbolReferences(incoming, scopes.rootScope.node, scopes)))
  ) {
    return false;
  }
  const tracker = getLocalStatePair(previous, componentBody, scopes);
  const initialValue = tracker?.call.arguments[0];
  if (
    !tracker ||
    !initialValue ||
    getIdentifierSymbol(initialValue, scopes) !== incoming ||
    (isMemo && (previous === selected || tracker.call.arguments.length !== 1))
  ) {
    return false;
  }
  const setterReference = tracker.setter.references[0];
  if (
    tracker.setter.references.length !== 1 ||
    setterReference?.flag !== "read" ||
    (isMemo && !hasCompleteSymbolReferences(tracker.setter, scopes.rootScope.node, scopes))
  ) {
    return false;
  }
  const setterCall = setterReference.identifier.parent;
  if (
    !isNodeOfType(setterCall, "CallExpression") ||
    setterCall.callee !== setterReference.identifier ||
    setterCall.optional ||
    setterCall.arguments.length !== 1 ||
    getIdentifierSymbol(setterCall.arguments[0], scopes) !== incoming
  ) {
    return false;
  }
  const setterStatement = setterCall.parent;
  const setterBlock = setterStatement?.parent;
  const setterGuard = setterBlock?.parent;
  if (
    !isNodeOfType(setterStatement, "ExpressionStatement") ||
    !isNodeOfType(setterBlock, "BlockStatement") ||
    setterBlock.body[0] !== setterStatement ||
    !isNodeOfType(setterGuard, "IfStatement") ||
    setterGuard.consequent !== setterBlock ||
    setterGuard.alternate ||
    setterGuard.parent !== componentBody ||
    getIdentifierSymbol(setterGuard.test, scopes) !== guard
  ) {
    return false;
  }
  const statements: ReadonlyArray<EsTreeNode> = componentBody.body;
  const resetIndex = statements.indexOf(setterGuard);
  const dependencyIndex = statements.indexOf(dependencyStatement);
  if (isMemo) {
    const guardIndex = statements.findIndex(
      (statement) => statement === guard.declarationNode.parent,
    );
    const trackerIndex = statements.findIndex((statement) => statement === tracker.statement);
    const selectedIndex = statements.findIndex((statement) => statement === selectedPair.statement);
    if (
      Math.min(trackerIndex, selectedIndex) < 0 ||
      Math.max(trackerIndex, selectedIndex) >= guardIndex ||
      guardIndex >= resetIndex
    ) {
      return false;
    }
  }
  return resetIndex < dependencyIndex && dependencyIndex < statements.indexOf(hookStatement);
};
