import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { isBooleanResultExpression } from "../../../utils/is-boolean-result-expression.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

export const hasOnlyBooleanResults = (node: EsTreeNode | null): boolean => {
  if (!node) return false;
  const possibleResults = [node];
  for (let result = possibleResults.pop(); result; result = possibleResults.pop()) {
    const expression = stripParenExpression(result);
    if (isNodeOfType(expression, "ConditionalExpression")) {
      possibleResults.push(expression.consequent, expression.alternate);
    } else if (isNodeOfType(expression, "LogicalExpression")) {
      possibleResults.push(expression.left, expression.right);
    } else if (!isBooleanResultExpression(expression)) {
      return false;
    }
  }
  return true;
};
