import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasUnsupportedLexicalRuntime } from "../../../utils/has-unsupported-lexical-runtime.js";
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

  const receiver = scopes.symbolFor(callee.object);
  const reference = receiver?.references[0];
  const declaration = receiver?.declarationNode.parent;
  const program = scopes.rootScope.node;
  if (
    !receiver ||
    receiver.references.length !== 1 ||
    reference?.identifier !== callee.object ||
    reference.flag !== "read" ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.parent !== program ||
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module"
  ) {
    return false;
  }

  const initializer = getDirectConstInitializer(receiver);
  const object = initializer && stripParenExpression(initializer);
  if (!isNodeOfType(object, "ObjectExpression") || object.properties.length !== 1) return false;
  const [property] = object.properties;
  if (
    !isNodeOfType(property, "Property") ||
    property.computed ||
    property.kind !== "init" ||
    getStaticPropertyKeyName(property) !== "subscribe"
  ) {
    return false;
  }

  const method = stripParenExpression(property.value);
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
      typeof literal.value === "bigint") &&
    program.body.some(
      (statement) =>
        (isNodeOfType(statement, "ImportDeclaration") && statement.importKind !== "type") ||
        (isNodeOfType(statement, "ExportNamedDeclaration") && statement.exportKind !== "type") ||
        isNodeOfType(statement, "ExportDefaultDeclaration"),
    ) &&
    hasCompleteSymbolReferences(receiver, program, scopes) &&
    !hasUnsupportedLexicalRuntime(scopes)
  );
};
