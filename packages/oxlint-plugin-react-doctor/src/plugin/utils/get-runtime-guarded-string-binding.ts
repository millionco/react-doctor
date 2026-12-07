import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { getStaticStringExpression } from "./get-static-string-expression.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";

const getTypeofStringGuardIdentifier = (
  node: EsTreeNodeOfType<"BinaryExpression">,
): EsTreeNodeOfType<"Identifier"> | null => {
  if (node.operator !== "===") return null;
  const left = stripParenExpression(node.left);
  const right = stripParenExpression(node.right);
  const checked =
    isNodeOfType(left, "UnaryExpression") && left.operator === "typeof" ? left : right;
  const expected = checked === left ? right : left;
  if (
    !isNodeOfType(checked, "UnaryExpression") ||
    checked.operator !== "typeof" ||
    getStaticStringExpression(expected) !== "string"
  ) {
    return null;
  }
  const identifier = stripParenExpression(checked.argument);
  return isNodeOfType(identifier, "Identifier") ? identifier : null;
};

export const getRuntimeGuardedStringBinding = (
  node: EsTreeNodeOfType<"ConditionalExpression">,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  const test = stripParenExpression(node.test);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return null;
  const identifier = getTypeofStringGuardIdentifier(test);
  const returned = stripParenExpression(node.consequent);
  if (!identifier || !isNodeOfType(returned, "Identifier")) return null;
  const binding = scopes.symbolFor(identifier);
  return binding && scopes.symbolFor(returned) === binding ? binding : null;
};
