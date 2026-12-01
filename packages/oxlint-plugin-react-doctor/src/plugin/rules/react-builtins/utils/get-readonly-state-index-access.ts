import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getSymbolTypeAnnotation } from "../../../utils/get-symbol-type-annotation.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

export const getReadonlyStateIndexAccess = (
  stateCall: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"MemberExpression"> | null => {
  const [argument, ...remainingArguments] = stateCall.arguments;
  if (!argument || remainingArguments.length > 0) return null;
  const initializer = stripParenExpression(argument);
  const selection =
    isNodeOfType(initializer, "ArrowFunctionExpression") &&
    !initializer.async &&
    initializer.params.length === 0
      ? stripParenExpression(initializer.body)
      : initializer;
  if (
    !isNodeOfType(selection, "LogicalExpression") ||
    selection.operator !== "??" ||
    !isNodeOfType(selection.right, "Literal") ||
    typeof selection.right.value !== "string"
  ) {
    return null;
  }

  const access = stripParenExpression(selection.left);
  if (
    !isNodeOfType(access, "MemberExpression") ||
    !access.computed ||
    access.optional ||
    !isNodeOfType(access.object, "Identifier") ||
    !isNodeOfType(access.property, "Identifier")
  ) {
    return null;
  }
  const collection = scopes.symbolFor(access.object);
  const index = scopes.symbolFor(access.property);
  const owner = findEnclosingFunction(stateCall);
  if (
    !owner ||
    collection?.kind !== "parameter" ||
    collection.scope.node !== owner ||
    !isSymbolReadOnly(collection) ||
    index?.kind !== "parameter" ||
    index.scope.node !== owner ||
    !isSymbolReadOnly(index) ||
    !isNodeOfType(getSymbolTypeAnnotation(index), "TSNumberKeyword")
  ) {
    return null;
  }
  const collectionType = getSymbolTypeAnnotation(collection);
  return isNodeOfType(collectionType, "TSTypeOperator") &&
    collectionType.operator === "readonly" &&
    isNodeOfType(collectionType.typeAnnotation, "TSArrayType") &&
    isNodeOfType(collectionType.typeAnnotation.elementType, "TSStringKeyword")
    ? access
    : null;
};
