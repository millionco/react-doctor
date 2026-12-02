import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { getStaticStringExpression } from "./get-static-string-expression.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";

export const getRuntimeGuardedStringBinding = (
  node: EsTreeNodeOfType<"ConditionalExpression">,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  const test = stripParenExpression(node.test);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return null;
  const checked = stripParenExpression(test.left);
  if (
    !isNodeOfType(checked, "UnaryExpression") ||
    checked.operator !== "typeof" ||
    getStaticStringExpression(test.right) !== "string"
  ) {
    return null;
  }
  const identifier = stripParenExpression(checked.argument);
  const returned = stripParenExpression(node.consequent);
  if (!isNodeOfType(identifier, "Identifier") || !isNodeOfType(returned, "Identifier")) {
    return null;
  }
  const binding = scopes.symbolFor(identifier);
  return binding && scopes.symbolFor(returned) === binding ? binding : null;
};
