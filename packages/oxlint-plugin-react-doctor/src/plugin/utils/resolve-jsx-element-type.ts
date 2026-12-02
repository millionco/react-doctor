import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findVariableInitializer } from "./find-variable-initializer.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isUppercaseName } from "./is-uppercase-name.js";
import { stripParenExpression } from "./strip-paren-expression.js";

const resolveConstantStringBinding = (name: EsTreeNodeOfType<"JSXIdentifier">): string | null => {
  const binding = findVariableInitializer(name, name.name);
  if (!binding?.initializer) return null;

  const declarator = binding.bindingIdentifier.parent;
  if (!declarator || !isNodeOfType(declarator, "VariableDeclarator")) return null;
  if (declarator.id !== binding.bindingIdentifier) return null;

  const declaration = declarator.parent;
  if (!declaration || !isNodeOfType(declaration, "VariableDeclaration")) return null;
  if (declaration.kind !== "const") return null;

  const initializer = stripParenExpression(binding.initializer);
  return isNodeOfType(initializer, "Literal") && typeof initializer.value === "string"
    ? initializer.value
    : null;
};

const flattenJsxName = (name: EsTreeNode): string => {
  if (isNodeOfType(name, "JSXIdentifier")) return name.name;
  if (isNodeOfType(name, "JSXMemberExpression")) {
    return `${flattenJsxName(name.object)}.${name.property.name}`;
  }
  if (isNodeOfType(name, "JSXNamespacedName")) {
    return `${name.namespace.name}:${name.name.name}`;
  }
  return "";
};

export const resolveJsxElementType = (
  openingElement: EsTreeNodeOfType<"JSXOpeningElement">,
  scopes?: ScopeAnalysis,
): string => {
  const name = openingElement.name;
  if (isNodeOfType(name, "JSXIdentifier")) {
    if (!isUppercaseName(name.name)) return name.name;
    if (!scopes) return resolveConstantStringBinding(name) ?? name.name;
    const symbol = scopes.symbolFor(name);
    const initializer =
      symbol && symbol.bindingIdentifier.range[0] < name.range[0]
        ? getDirectConstInitializer(symbol)
        : null;
    const value = initializer && stripParenExpression(initializer);
    return isNodeOfType(value, "Literal") && typeof value.value === "string"
      ? value.value
      : name.name;
  }
  return flattenJsxName(name);
};
