import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { isR3fCallbackStateProperty } from "./is-r3f-callback-state-property.js";

const DISCRETE_POINTER_HIT_PROPERTY_NAMES: ReadonlySet<string> = new Set([
  "batchId",
  "faceIndex",
  "instanceId",
]);
const NUMERIC_BINARY_OPERATORS: ReadonlySet<string> = new Set([
  "+",
  "-",
  "*",
  "/",
  "%",
  "**",
  "|",
  "&",
  "^",
  "<<",
  ">>",
  ">>>",
]);
const NUMERIC_UNARY_OPERATORS: ReadonlySet<string> = new Set(["+", "-", "~"]);
const NUMERIC_QUANTIZER_NAMES: ReadonlySet<string> = new Set(["ceil", "floor", "round", "trunc"]);

export const analyzePointerBucketExpression = (
  expression: EsTreeNode,
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number>,
): boolean | null => {
  for (const propertyName of DISCRETE_POINTER_HIT_PROPERTY_NAMES) {
    if (isR3fCallbackStateProperty(expression, callback, propertyName, scopes)) {
      return true;
    }
  }

  const candidate = stripParenExpression(expression);
  if (isNodeOfType(candidate, "Literal")) {
    return typeof candidate.value === "number" ? false : null;
  }
  if (isNodeOfType(candidate, "Identifier")) {
    const symbol = scopes.symbolFor(candidate);
    if (
      symbol?.kind !== "const" ||
      !symbol.initializer ||
      visitedSymbolIds.has(symbol.id) ||
      symbol.references.some((reference) => reference.flag !== "read") ||
      !isNodeOfType(symbol.declarationNode, "VariableDeclarator") ||
      symbol.declarationNode.id !== symbol.bindingIdentifier
    ) {
      return null;
    }
    visitedSymbolIds.add(symbol.id);
    return analyzePointerBucketExpression(symbol.initializer, callback, scopes, visitedSymbolIds);
  }
  if (
    isNodeOfType(candidate, "UnaryExpression") &&
    NUMERIC_UNARY_OPERATORS.has(candidate.operator)
  ) {
    return analyzePointerBucketExpression(candidate.argument, callback, scopes, visitedSymbolIds);
  }
  if (
    (isNodeOfType(candidate, "BinaryExpression") &&
      NUMERIC_BINARY_OPERATORS.has(candidate.operator)) ||
    (isNodeOfType(candidate, "LogicalExpression") &&
      (candidate.operator === "||" || candidate.operator === "??"))
  ) {
    const leftAnalysis = analyzePointerBucketExpression(
      candidate.left,
      callback,
      scopes,
      new Set(visitedSymbolIds),
    );
    const rightAnalysis = analyzePointerBucketExpression(
      candidate.right,
      callback,
      scopes,
      new Set(visitedSymbolIds),
    );
    if (leftAnalysis === null || rightAnalysis === null) return null;
    return leftAnalysis || rightAnalysis;
  }
  if (!isNodeOfType(candidate, "CallExpression") || candidate.arguments.length !== 1) {
    return null;
  }
  const callee = stripParenExpression(candidate.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return null;
  const receiver = stripParenExpression(callee.object);
  const quantizerName = getStaticPropertyName(callee);
  const quantizerArgument = candidate.arguments[0];
  if (
    !isNodeOfType(receiver, "Identifier") ||
    receiver.name !== "Math" ||
    !scopes.isGlobalReference(receiver) ||
    !quantizerName ||
    !NUMERIC_QUANTIZER_NAMES.has(quantizerName) ||
    !quantizerArgument ||
    isNodeOfType(quantizerArgument, "SpreadElement")
  ) {
    return null;
  }
  return analyzePointerBucketExpression(quantizerArgument, callback, scopes, visitedSymbolIds);
};
