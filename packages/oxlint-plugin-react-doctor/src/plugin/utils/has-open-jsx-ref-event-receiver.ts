import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getFunctionExportNames } from "./get-function-export-names.js";
import { getImportedName } from "./get-imported-name.js";
import { getJsxAttributeName } from "./get-jsx-attribute-name.js";
import { getResolvedStaticPropertyName } from "./get-resolved-static-property-name.js";
import { getSingleReturnExpression } from "./get-single-return-expression.js";
import { getValueImportSource } from "./get-value-import-declaration.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isMemberMutationTarget } from "./is-member-mutation-target.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPrimitiveLiteral } from "./is-primitive-literal.js";
import { isSymbolReadOnly } from "./is-symbol-read-only.js";
import { isTypeScriptTypePosition } from "./is-typescript-type-position.js";
import { stripParenExpression } from "./strip-paren-expression.js";

const LISTENER_METHODS_AND_PROTOTYPE_KEYS = new Set([
  "addEventListener",
  "removeEventListener",
  "__proto__",
  "prototype",
]);
const EVENT_SCALAR_PROPERTIES = new Set(["type", "button", "key", "defaultPrevented"]);
const EVENT_TARGET_SCALAR_PROPERTIES = new Set([
  "id",
  "nodeName",
  "nodeType",
  "tagName",
  "textContent",
]);

const isPassiveEventHandler = (expression: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const value = stripParenExpression(expression);
  if (isNodeOfType(value, "Literal") && value.value === null) return true;
  let handler: EsTreeNode = value;
  if (isNodeOfType(value, "Identifier")) {
    const symbol = scopes.symbolFor(value);
    if (!symbol || !isSymbolReadOnly(symbol)) return false;
    const declaration = symbol.declarationNode;
    const initializer = isNodeOfType(declaration, "FunctionDeclaration")
      ? declaration
      : getDirectConstInitializer(symbol);
    if (!initializer) return false;
    handler = stripParenExpression(initializer);
  }
  if (
    !isFunctionLike(handler) ||
    handler.async ||
    handler.generator ||
    !handler.params.every((parameter) => isNodeOfType(parameter, "Identifier"))
  ) {
    return false;
  }
  if (isNodeOfType(handler.body, "BlockStatement") && handler.body.body.length === 0) return true;
  const returned = getSingleReturnExpression(handler);
  if (!returned) return false;
  const result = stripParenExpression(returned);
  if (isPrimitiveLiteral(result)) return true;
  if (!isNodeOfType(result, "MemberExpression")) return false;
  const eventParameter = handler.params[0];
  if (!isNodeOfType(eventParameter, "Identifier")) return false;
  const event = scopes.symbolFor(eventParameter);
  const property = getResolvedStaticPropertyName(result, scopes);
  if (!event || property === null) return false;
  const object = stripParenExpression(result.object);
  if (isNodeOfType(object, "Identifier")) {
    return scopes.symbolFor(object) === event && EVENT_SCALAR_PROPERTIES.has(property);
  }
  if (
    !isNodeOfType(object, "MemberExpression") ||
    getResolvedStaticPropertyName(object, scopes) !== "currentTarget"
  ) {
    return false;
  }
  const receiver = stripParenExpression(object.object);
  return (
    isNodeOfType(receiver, "Identifier") &&
    scopes.symbolFor(receiver) === event &&
    EVENT_TARGET_SCALAR_PROPERTIES.has(property)
  );
};

const isClosedRefProperty = (
  expression: EsTreeNode,
  authorizedRef: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const value = stripParenExpression(expression);
  return (
    (isNodeOfType(value, "Literal") && value.value === null) ||
    (isNodeOfType(value, "Identifier") && scopes.symbolFor(value) === authorizedRef)
  );
};

const isPotentialEventProperty = (name: string, allowsCustomEvents: boolean): boolean =>
  /^on[A-Z]/.test(name) || (allowsCustomEvents && name.startsWith("on"));

const isInsideUnreferencedModuleFunction = (call: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const owner = findEnclosingFunction(call);
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module" ||
    !isNodeOfType(owner, "FunctionDeclaration") ||
    owner.parent !== program ||
    !owner.id
  ) {
    return false;
  }
  const binding = scopes.symbolFor(owner.id);
  return Boolean(
    binding &&
    binding.scope === scopes.rootScope &&
    binding.bindingIdentifier === owner.id &&
    binding.declarationNode === owner &&
    binding.references.length === 0 &&
    hasCompleteSymbolReferences(binding, program, scopes) &&
    getFunctionExportNames(program, owner).length === 0,
  );
};

const hasOpenElementFactoryProps = (
  reference: EsTreeNode,
  authorizedRef: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(reference, "Identifier") || !scopes.referenceFor(reference)) return false;
  const binding = scopes.symbolFor(reference);
  if (!binding || getValueImportSource(binding) !== "react") return false;
  const imported = getImportedName(binding.declarationNode);
  if (isTypeScriptTypePosition(reference)) return false;
  if (imported !== "createElement" && imported !== "cloneElement" && imported !== "createFactory")
    return false;
  const callee = findTransparentExpressionRoot(reference);
  const call = callee.parent;
  if (!isNodeOfType(call, "CallExpression") || call.callee !== callee) return true;
  if (isInsideUnreferencedModuleFunction(call, scopes)) return false;
  if (imported === "createFactory") return true;
  if (call.arguments.some((argument) => isNodeOfType(argument, "SpreadElement"))) return true;
  const props = call.arguments[1];
  if (!props) return false;
  const value = stripParenExpression(props);
  if (isNodeOfType(value, "Literal") && value.value === null) return false;
  if (!isNodeOfType(value, "ObjectExpression")) return true;
  const elementType = call.arguments[0];
  const allowsCustomEvents =
    imported === "cloneElement" ||
    !isNodeOfType(elementType, "Literal") ||
    typeof elementType.value !== "string" ||
    elementType.value.includes("-") ||
    value.properties.some(
      (property) =>
        isNodeOfType(property, "Property") &&
        getResolvedStaticPropertyName(property, scopes) === "is",
    );
  return value.properties.some((property) => {
    if (!isNodeOfType(property, "Property") || property.kind !== "init") return true;
    const name = getResolvedStaticPropertyName(property, scopes);
    return (
      name === null ||
      name === "__proto__" ||
      (name === "ref" && !isClosedRefProperty(property.value, authorizedRef, scopes)) ||
      (isPotentialEventProperty(name, allowsCustomEvents) &&
        !isPassiveEventHandler(property.value, scopes))
    );
  });
};

export const hasOpenJsxRefEventReceiver = (
  node: EsTreeNode,
  authorizedRef: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (hasOpenElementFactoryProps(node, authorizedRef, scopes)) return true;
  if (isNodeOfType(node, "MemberExpression") && isMemberMutationTarget(node)) {
    const property = getResolvedStaticPropertyName(node, scopes);
    return property === null || LISTENER_METHODS_AND_PROTOTYPE_KEYS.has(property);
  }
  // The same DOM receiver is visible to sibling and ancestor handlers through
  // React's event dispatch. Spreads may install an opaque handler.
  if (isNodeOfType(node, "JSXSpreadAttribute")) return true;
  if (!isNodeOfType(node, "JSXAttribute") || !isNodeOfType(node.name, "JSXIdentifier")) {
    return false;
  }
  const name = node.name.name;
  if (name !== "ref") {
    if (!name.startsWith("on")) return false;
    const element = node.parent;
    const allowsCustomEvents =
      !isNodeOfType(element, "JSXOpeningElement") ||
      !isNodeOfType(element.name, "JSXIdentifier") ||
      !/^[a-z]/.test(element.name.name) ||
      element.name.name.includes("-") ||
      element.attributes.some(
        (attribute) =>
          isNodeOfType(attribute, "JSXAttribute") && getJsxAttributeName(attribute.name) === "is",
      );
    if (!isPotentialEventProperty(name, allowsCustomEvents)) return false;
  }
  if (
    !isNodeOfType(node.value, "JSXExpressionContainer") ||
    isNodeOfType(node.value.expression, "JSXEmptyExpression")
  ) {
    return true;
  }
  return name === "ref"
    ? !isClosedRefProperty(node.value.expression, authorizedRef, scopes)
    : !isPassiveEventHandler(node.value.expression, scopes);
};
