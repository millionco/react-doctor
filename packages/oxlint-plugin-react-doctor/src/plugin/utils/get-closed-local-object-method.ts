import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { hasUnsupportedLexicalRuntime } from "./has-unsupported-lexical-runtime.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";

export const getClosedLocalObjectMethod = (
  identifier: EsTreeNodeOfType<"Identifier">,
  methodName: string,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const receiver = scopes.symbolFor(identifier);
  const reference = receiver?.references[0];
  const declaration = receiver?.declarationNode.parent;
  const program = scopes.rootScope.node;
  if (
    !receiver ||
    receiver.references.length !== 1 ||
    reference?.identifier !== identifier ||
    reference.flag !== "read" ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.parent !== program ||
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module"
  ) {
    return null;
  }

  const initializer = getDirectConstInitializer(receiver);
  const object = initializer && stripParenExpression(initializer);
  if (!isNodeOfType(object, "ObjectExpression") || object.properties.length !== 1) return null;
  const [property] = object.properties;
  if (
    !isNodeOfType(property, "Property") ||
    property.computed ||
    property.kind !== "init" ||
    getStaticPropertyKeyName(property) !== methodName
  ) {
    return null;
  }

  const isClosed =
    program.body.some(
      (statement) =>
        (isNodeOfType(statement, "ImportDeclaration") && statement.importKind !== "type") ||
        (isNodeOfType(statement, "ExportNamedDeclaration") && statement.exportKind !== "type") ||
        isNodeOfType(statement, "ExportDefaultDeclaration"),
    ) &&
    hasCompleteSymbolReferences(receiver, program, scopes) &&
    !hasUnsupportedLexicalRuntime(scopes);
  return isClosed ? stripParenExpression(property.value) : null;
};
