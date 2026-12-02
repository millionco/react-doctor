import { isNodeOfType } from "./is-node-of-type.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";

export const getSingleInlineArrowExpression = (
  arrow: EsTreeNodeOfType<"ArrowFunctionExpression">,
): EsTreeNode | null => {
  if (arrow.async) return null;
  if (!isNodeOfType(arrow.body, "BlockStatement")) return arrow.body;
  const [statement] = arrow.body.body;
  return arrow.body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
    ? statement.expression
    : null;
};
