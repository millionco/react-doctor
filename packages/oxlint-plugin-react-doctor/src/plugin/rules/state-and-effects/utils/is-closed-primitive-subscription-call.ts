import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { getClosedLocalObjectMethod } from "../../../utils/get-closed-local-object-method.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

export const isClosedPrimitiveSubscriptionCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(call.callee);
  if (
    call.optional ||
    call.arguments.length !== 0 ||
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    callee.computed ||
    !isNodeOfType(callee.object, "Identifier") ||
    !isNodeOfType(callee.property, "Identifier") ||
    callee.property.name !== "subscribe"
  ) {
    return false;
  }

  const method = getClosedLocalObjectMethod(callee.object, "subscribe", scopes);
  if (!isFunctionLike(method) || method.generator || method.params.length !== 0) return false;
  const returned = getSingleReturnExpression(method);
  const literal = returned && stripParenExpression(returned);
  return (
    isNodeOfType(literal, "Literal") &&
    !("regex" in literal) &&
    (literal.value === null ||
      typeof literal.value === "boolean" ||
      typeof literal.value === "number" ||
      typeof literal.value === "string" ||
      typeof literal.value === "bigint")
  );
};
