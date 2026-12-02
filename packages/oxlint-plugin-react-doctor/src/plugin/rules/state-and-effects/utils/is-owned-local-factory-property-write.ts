import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getRuntimeStaticDependencySource } from "../../../utils/get-runtime-static-dependency-source.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticKeyName } from "../../../utils/get-static-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

export const isPrimitiveLiteral = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "Literal") &&
  !("regex" in node) &&
  (node.value === null ||
    typeof node.value === "number" ||
    typeof node.value === "string" ||
    typeof node.value === "boolean" ||
    typeof node.value === "bigint");

const isPassiveUpdaterParameter = (parameter: EsTreeNode): boolean => {
  if (isNodeOfType(parameter, "Identifier")) return true;
  if (isNodeOfType(parameter, "RestElement")) {
    return isNodeOfType(parameter.argument, "Identifier");
  }
  return (
    isNodeOfType(parameter, "AssignmentPattern") &&
    isNodeOfType(parameter.left, "Identifier") &&
    isPrimitiveLiteral(stripParenExpression(parameter.right))
  );
};

export const getOwnDataFields = (
  node: EsTreeNode | null | undefined,
): Map<string, EsTreeNode> | null => {
  if (!node) return null;
  const record = stripParenExpression(node);
  if (!isNodeOfType(record, "ObjectExpression")) return null;
  const fields = new Map<string, EsTreeNode>();
  for (const field of record.properties) {
    if (
      !isNodeOfType(field, "Property") ||
      field.kind !== "init" ||
      field.method ||
      field.computed
    ) {
      return null;
    }
    const name = getStaticKeyName(field.key);
    if (name === null || name === "__proto__" || fields.has(name)) return null;
    fields.set(name, field.value);
  }
  return fields;
};

export const isOwnedLocalFactoryPropertyWrite = (
  node: EsTreeNode,
  target: EsTreeNodeOfType<"MemberExpression">,
  updater: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(node, "AssignmentExpression") || node.operator !== "=") return false;
  if (!isPrimitiveLiteral(stripParenExpression(node.right))) return false;
  const receiver = stripParenExpression(target.object);
  if (target.optional || !isNodeOfType(receiver, "MemberExpression") || receiver.optional) {
    return false;
  }
  const field = getStaticPropertyName(target);
  const childField = getStaticPropertyName(receiver);
  const receiverBase = stripParenExpression(receiver.object);
  if (field === null || childField === null || !isNodeOfType(receiverBase, "Identifier")) {
    return false;
  }
  if (
    !isNodeOfType(updater, "ArrowFunctionExpression") &&
    !isNodeOfType(updater, "FunctionExpression")
  )
    return false;
  const body = updater.body;
  // Parameter initialization can have effects before the body runs.
  if (
    updater.async ||
    updater.generator ||
    !updater.params.every(isPassiveUpdaterParameter) ||
    !isNodeOfType(body, "BlockStatement") ||
    body.body.length !== 3
  ) {
    return false;
  }
  const [definition, write, transfer] = body.body;
  if (
    !isNodeOfType(definition, "VariableDeclaration") ||
    definition.declarations.length !== 1 ||
    !isNodeOfType(write, "ExpressionStatement") ||
    stripParenExpression(write.expression) !== node ||
    !isNodeOfType(transfer, "ReturnStatement") ||
    !transfer.argument
  ) {
    return false;
  }
  const transferredValue = stripParenExpression(transfer.argument);
  const draft = scopes.symbolFor(receiverBase);
  if (
    !draft ||
    definition.declarations[0] !== draft.declarationNode ||
    !isNodeOfType(transferredValue, "Identifier") ||
    scopes.symbolFor(transferredValue) !== draft ||
    draft.references.length !== 2 ||
    draft.references.some(
      (reference) =>
        reference.flag !== "read" ||
        (reference.identifier !== receiverBase && reference.identifier !== transferredValue),
    )
  ) {
    return false;
  }
  const initializer = getDirectConstInitializer(draft);
  const factoryCall = initializer && stripParenExpression(initializer);
  if (!isNodeOfType(factoryCall, "CallExpression") || factoryCall.optional) return false;
  const callee = stripParenExpression(factoryCall.callee);
  const factorySymbol = isNodeOfType(callee, "Identifier") ? scopes.symbolFor(callee) : null;
  const factoryInitializer = factorySymbol && getDirectConstInitializer(factorySymbol);
  const factory = factoryInitializer && stripParenExpression(factoryInitializer);
  if (
    (!isNodeOfType(factory, "ArrowFunctionExpression") &&
      !isNodeOfType(factory, "FunctionExpression")) ||
    factory.async ||
    factory.generator ||
    factory.params.length !== factoryCall.arguments.length
  ) {
    return false;
  }
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module" ||
    !program.body.some(
      (statement) =>
        isNodeOfType(statement, "ImportDeclaration") &&
        getRuntimeStaticDependencySource(statement) === "react",
    )
  ) {
    return false;
  }
  const parameters = new Set<SymbolDescriptor>();
  for (const parameter of factory.params) {
    if (!isNodeOfType(parameter, "Identifier")) return false;
    const parameterSymbol = scopes.symbolFor(parameter);
    if (!parameterSymbol) return false;
    parameters.add(parameterSymbol);
  }
  for (const argument of factoryCall.arguments) {
    const input = stripParenExpression(argument);
    if (isPrimitiveLiteral(input)) continue;
    const binding = isNodeOfType(input, "Identifier") ? scopes.symbolFor(input) : null;
    if (!binding || (binding.kind !== "parameter" && binding.kind !== "const")) return false;
  }
  const rootFields = getOwnDataFields(getSingleReturnExpression(factory));
  if (!rootFields) return false;
  const childFields = getOwnDataFields(rootFields.get(childField));
  if (!childFields?.has(field)) return false;
  rootFields.delete(childField);
  for (const value of [...rootFields.values(), ...childFields.values()]) {
    const fieldValue = stripParenExpression(value);
    if (isPrimitiveLiteral(fieldValue)) continue;
    const binding = isNodeOfType(fieldValue, "Identifier") ? scopes.symbolFor(fieldValue) : null;
    if (!binding || !parameters.has(binding)) return false;
  }
  return true;
};
