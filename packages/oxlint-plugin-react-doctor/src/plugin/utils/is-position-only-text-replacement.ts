import { FUNCTION_RESOLUTION_MAX_DEPTH } from "../constants/thresholds.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { findVisibleSymbol } from "./find-visible-symbol.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getImportDeclarationForSymbol } from "./get-import-declaration-for-symbol.js";
import { getImportedName } from "./get-imported-name.js";
import { getJsxAttributeName } from "./get-jsx-attribute-name.js";
import { getResolvedStaticPropertyName } from "./get-resolved-static-property-name.js";
import { getSingleReturnExpression } from "./get-single-return-expression.js";
import { getStaticKeyName } from "./get-static-key-name.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { getSymbolTypeAnnotation } from "./get-symbol-type-annotation.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isProvenGlobalNamespaceReference } from "./is-proven-global-namespace-reference.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "./is-proven-unmodified-global-namespace-reference.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { hasStatefulHtmlAttribute, STATELESS_HTML_LEAF_TAGS } from "./jsx-stateless-leaf.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const getMethod = (call: EsTreeNode, name: string): EsTreeNodeOfType<"MemberExpression"> | null => {
  if (!isNodeOfType(call, "CallExpression") || call.optional) return null;
  const callee = stripParenExpression(call.callee);
  return isNodeOfType(callee, "MemberExpression") &&
    !callee.optional &&
    getStaticPropertyName(callee) === name
    ? callee
    : null;
};

const hasOnlyClosedArrayReads = (
  catalog: SymbolDescriptor,
  selection: EsTreeNodeOfType<"MemberExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(scopes.rootScope.node, "Program") ||
    isNodeOfType(catalog.declarationNode.parent?.parent, "ExportNamedDeclaration") ||
    !hasCompleteSymbolReferences(catalog, scopes.rootScope.node, scopes)
  ) {
    return false;
  }
  // A top-level script binding can be read from another script in the same realm.
  if (
    catalog.scope === scopes.rootScope &&
    !scopes.rootScope.node.body.some(
      (item) =>
        isNodeOfType(item, "ImportDeclaration") ||
        isNodeOfType(item, "ExportNamedDeclaration") ||
        isNodeOfType(item, "ExportDefaultDeclaration") ||
        isNodeOfType(item, "ExportAllDeclaration"),
    )
  ) {
    return false;
  }
  return catalog.references.every((reference) => {
    const object = findTransparentExpressionRoot(reference.identifier);
    const member = object.parent;
    return (
      reference.flag === "read" &&
      isNodeOfType(member, "MemberExpression") &&
      member.object === object &&
      !member.optional &&
      (member === selection || getStaticPropertyName(member) === "length") &&
      !isWithinAssignmentTarget(findTransparentExpressionRoot(member))
    );
  });
};

const isBoundedRandomIndex = (
  selection: EsTreeNodeOfType<"MemberExpression">,
  catalog: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const index = stripParenExpression(selection.property);
  if (!isNodeOfType(index, "CallExpression") || index.arguments.length !== 1) return false;
  const floor = getMethod(index, "floor");
  if (
    !floor ||
    !isProvenUnmodifiedGlobalNamespaceReference(floor.object, "Math", scopes, "floor", true)
  ) {
    return false;
  }
  const [argument] = index.arguments;
  const product = argument && stripParenExpression(argument);
  if (!isNodeOfType(product, "BinaryExpression") || product.operator !== "*") return false;
  const randomCall = stripParenExpression(product.left);
  const length = stripParenExpression(product.right);
  if (
    !isNodeOfType(randomCall, "CallExpression") ||
    randomCall.arguments.length !== 0 ||
    !isNodeOfType(length, "MemberExpression") ||
    length.optional ||
    getStaticPropertyName(length) !== "length"
  ) {
    return false;
  }
  const random = getMethod(randomCall, "random");
  const reference = stripParenExpression(length.object);
  return Boolean(
    random &&
    isProvenUnmodifiedGlobalNamespaceReference(random.object, "Math", scopes, "random", true) &&
    isNodeOfType(reference, "Identifier") &&
    scopes.symbolFor(reference) === catalog,
  );
};

const hasClosedTemplates = (
  value: EsTreeNode,
  delimiter: string,
  scopes: ScopeAnalysis,
): boolean => {
  const expression = stripParenExpression(value);
  const variable = isNodeOfType(expression, "Identifier") ? scopes.symbolFor(expression) : null;
  const initializer = variable ? getDirectConstInitializer(variable) : expression;
  const selected = initializer && stripParenExpression(initializer);
  if (isNodeOfType(selected, "Literal")) {
    return typeof selected.value === "string" && selected.value.includes(delimiter);
  }
  if (!isNodeOfType(selected, "MemberExpression") || selected.optional || !selected.computed) {
    return false;
  }
  const object = stripParenExpression(selected.object);
  const catalog = isNodeOfType(object, "Identifier") ? scopes.symbolFor(object) : null;
  const catalogValue = catalog && getDirectConstInitializer(catalog);
  const items = catalogValue && stripParenExpression(catalogValue);
  if (
    !catalog ||
    !isNodeOfType(items, "ArrayExpression") ||
    items.elements.length === 0 ||
    !items.elements.every(
      (item) =>
        isNodeOfType(item, "Literal") &&
        typeof item.value === "string" &&
        item.value.includes(delimiter),
    ) ||
    !hasOnlyClosedArrayReads(catalog, selected, scopes)
  ) {
    return false;
  }
  const key = stripParenExpression(selected.property);
  if (isNodeOfType(key, "Literal") && typeof key.value === "number") {
    return Number.isInteger(key.value) && key.value >= 0 && key.value < items.elements.length;
  }
  return isBoundedRandomIndex(selected, catalog, scopes);
};

const isRepeatableValue = (expression: EsTreeNode, scopes: ScopeAnalysis, depth = 0): boolean => {
  if (depth >= FUNCTION_RESOLUTION_MAX_DEPTH) return false;
  const value = stripParenExpression(expression);
  if (isNodeOfType(value, "Literal")) return true;
  if (isNodeOfType(value, "Identifier")) {
    return (
      scopes.symbolFor(value)?.references.every((reference) => reference.flag === "read") === true
    );
  }
  if (isNodeOfType(value, "MemberExpression")) return isRepeatableChild(value, scopes, depth + 1);
  return (
    isNodeOfType(value, "LogicalExpression") &&
    value.operator === "??" &&
    isRepeatableValue(value.left, scopes, depth + 1) &&
    isRepeatableValue(value.right, scopes, depth + 1)
  );
};

const isTextType = (type: EsTreeNode, depth: number): boolean => {
  if (depth >= FUNCTION_RESOLUTION_MAX_DEPTH) return false;
  if (
    isNodeOfType(type, "TSStringKeyword") ||
    isNodeOfType(type, "TSNumberKeyword") ||
    isNodeOfType(type, "TSBooleanKeyword") ||
    isNodeOfType(type, "TSNullKeyword") ||
    isNodeOfType(type, "TSUndefinedKeyword")
  ) {
    return true;
  }
  return (
    isNodeOfType(type, "TSUnionType") && type.types.every((part) => isTextType(part, depth + 1))
  );
};

const typeDeclaresTextProperty = (
  type: EsTreeNode,
  property: string,
  scopes: ScopeAnalysis,
  depth = 0,
): boolean => {
  if (depth >= FUNCTION_RESOLUTION_MAX_DEPTH) return false;
  if (isNodeOfType(type, "TSNullKeyword") || isNodeOfType(type, "TSUndefinedKeyword")) return true;
  if (isNodeOfType(type, "TSUnionType")) {
    return type.types.every((part) => typeDeclaresTextProperty(part, property, scopes, depth + 1));
  }
  if (isNodeOfType(type, "TSTypeLiteral")) {
    const member = type.members.find(
      (part) =>
        isNodeOfType(part, "TSPropertySignature") &&
        !part.computed &&
        getStaticKeyName(part.key) === property,
    );
    return (
      isNodeOfType(member, "TSPropertySignature") &&
      Boolean(member.typeAnnotation && isTextType(member.typeAnnotation.typeAnnotation, 0))
    );
  }
  if (!isNodeOfType(type, "TSTypeReference") || !isNodeOfType(type.typeName, "Identifier")) {
    return false;
  }
  // Scope analysis tracks imported names but does not resolve type parameters.
  for (let ancestor = type.parent; ancestor; ancestor = ancestor.parent) {
    if ("typeParameters" in ancestor && ancestor.typeParameters) return false;
  }
  const symbol = findVisibleSymbol(type.typeName, scopes);
  if (!symbol || getImportDeclarationForSymbol(symbol)?.source.value !== "discord.js") return false;
  // These declared scalar fields cannot contain a React element.
  const imported = getImportedName(symbol.declarationNode);
  return (
    (imported === "GuildMember" && property === "nickname") ||
    (imported === "User" && (property === "displayName" || property === "username"))
  );
};

const isRepeatableChild = (expression: EsTreeNode, scopes: ScopeAnalysis, depth = 0): boolean => {
  if (depth >= FUNCTION_RESOLUTION_MAX_DEPTH) return false;
  const value = stripParenExpression(expression);
  if (isNodeOfType(value, "LogicalExpression") && value.operator === "??") {
    return (
      isRepeatableChild(value.left, scopes, depth + 1) &&
      isRepeatableChild(value.right, scopes, depth + 1)
    );
  }
  if (isNodeOfType(value, "Literal")) {
    return value.value === null || ["string", "number", "boolean"].includes(typeof value.value);
  }
  if (isNodeOfType(value, "Identifier")) {
    const symbol = scopes.symbolFor(value);
    if (!symbol || !isRepeatableValue(value, scopes)) return false;
    const annotation = getSymbolTypeAnnotation(symbol);
    if (annotation && isTextType(annotation, 0)) return true;
    const constant = getDirectConstInitializer(symbol);
    return Boolean(constant && isRepeatableChild(constant, scopes, depth + 1));
  }
  if (!isNodeOfType(value, "MemberExpression")) return false;

  // A getter can produce a different React element each time it is read.
  const receiver = stripParenExpression(value.object);
  const binding = isNodeOfType(receiver, "Identifier") ? scopes.symbolFor(receiver) : null;
  const property = getStaticPropertyName(value);
  const annotation = binding && getSymbolTypeAnnotation(binding);
  return Boolean(
    binding?.kind === "parameter" &&
    property &&
    annotation &&
    isRepeatableValue(receiver, scopes) &&
    typeDeclaresTextProperty(annotation, property, scopes),
  );
};

const hasRepeatableAttributes = (
  opening: EsTreeNodeOfType<"JSXOpeningElement">,
  scopes: ScopeAnalysis,
  key?: EsTreeNodeOfType<"JSXAttribute">,
  renderedProps?: ReadonlySet<string>,
): boolean =>
  !hasStatefulHtmlAttribute(opening) &&
  opening.attributes.every((attribute) => {
    if (!isNodeOfType(attribute, "JSXAttribute")) return false;
    if (attribute === key) return true;
    const name = getJsxAttributeName(attribute.name);
    if (
      !name ||
      name === "key" ||
      name === "is" ||
      name === "ref" ||
      name === "children" ||
      name === "dangerouslySetInnerHTML" ||
      name.startsWith("on")
    ) {
      return false;
    }
    const value = attribute.value;
    if (!value || isNodeOfType(value, "Literal")) return true;
    if (!isNodeOfType(value, "JSXExpressionContainer")) return false;
    const expression = stripParenExpression(value.expression);
    if (renderedProps?.has(name)) return isRepeatableChild(expression, scopes);
    return (
      isRepeatableValue(expression, scopes) ||
      (name === "style" &&
        isNodeOfType(expression, "ObjectExpression") &&
        expression.properties.every(
          (property) =>
            isNodeOfType(property, "Property") &&
            property.kind === "init" &&
            !property.computed &&
            isRepeatableValue(property.value, scopes),
        ))
    );
  });

const isKnownTextLeaf = (name: EsTreeNode): boolean =>
  isNodeOfType(name, "JSXIdentifier") && STATELESS_HTML_LEAF_TAGS.has(name.name);

const getTextWrapperChildProps = (
  name: EsTreeNode,
  scopes: ScopeAnalysis,
): ReadonlySet<string> | null => {
  const symbol = scopes.symbolFor(name);
  if (
    !symbol ||
    !symbol.references.every(({ identifier, flag }) => {
      const parent = identifier.parent;
      return (
        flag === "read" &&
        (isNodeOfType(parent, "JSXOpeningElement") || isNodeOfType(parent, "JSXClosingElement")) &&
        parent.name === identifier
      );
    })
  ) {
    return null;
  }
  const declaration =
    symbol.kind === "function" ? symbol.declarationNode : getDirectConstInitializer(symbol);
  if (!isFunctionLike(declaration) || declaration.async || declaration.generator) return null;
  const output = getSingleReturnExpression(declaration);
  const leaf = output && stripParenExpression(output);
  if (
    !isNodeOfType(leaf, "JSXElement") ||
    !isKnownTextLeaf(leaf.openingElement.name) ||
    !hasRepeatableAttributes(leaf.openingElement, scopes)
  ) {
    return null;
  }
  const [props] = declaration.params;
  if (declaration.params.length !== 1 || !isNodeOfType(props, "ObjectPattern")) return null;
  const parameters = new Map<SymbolDescriptor, string>();
  for (const property of props.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed ||
      !isNodeOfType(property.value, "Identifier")
    ) {
      return null;
    }
    const binding = scopes.symbolFor(property.value);
    const prop = getStaticKeyName(property.key);
    if (!binding || !prop) return null;
    parameters.set(binding, prop);
  }
  const rendered = new Set<string>();
  for (const child of leaf.children) {
    if (isNodeOfType(child, "JSXText")) continue;
    if (!isNodeOfType(child, "JSXExpressionContainer")) return null;
    const value = stripParenExpression(child.expression);
    if (isNodeOfType(value, "JSXEmptyExpression")) continue;
    const binding = isNodeOfType(value, "Identifier") ? scopes.symbolFor(value) : null;
    const prop = binding && parameters.get(binding);
    if (prop) rendered.add(prop);
    else if (!isRepeatableChild(value, scopes)) return null;
  }
  return rendered;
};

const isRepeatableReplacement = (
  replacement: EsTreeNodeOfType<"JSXElement">,
  key: EsTreeNodeOfType<"JSXAttribute">,
  scopes: ScopeAnalysis,
): boolean => {
  const opening = replacement.openingElement;
  if (key.parent !== opening) return false;
  const renderedProps = isKnownTextLeaf(opening.name)
    ? undefined
    : getTextWrapperChildProps(opening.name, scopes);
  return (
    renderedProps !== null &&
    hasRepeatableAttributes(opening, scopes, key, renderedProps) &&
    replacement.children.every(
      (child) =>
        isNodeOfType(child, "JSXText") ||
        (isNodeOfType(child, "JSXExpressionContainer") &&
          (isNodeOfType(child.expression, "JSXEmptyExpression") ||
            isRepeatableChild(child.expression, scopes))),
    )
  );
};

const hasReturnedTailTrim = (projection: EsTreeNodeOfType<"CallExpression">): boolean => {
  const projected = findTransparentExpressionRoot(projection);
  const member = projected.parent;
  const trim = member?.parent;
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.object !== projected ||
    !isNodeOfType(trim, "CallExpression") ||
    trim.arguments.length !== 2 ||
    getMethod(trim, "slice") !== member
  ) {
    return false;
  }
  const [start, end] = trim.arguments;
  if (
    !isNodeOfType(start, "Literal") ||
    start.value !== 0 ||
    !isNodeOfType(end, "UnaryExpression") ||
    end.operator !== "-" ||
    !isNodeOfType(end.argument, "Literal") ||
    end.argument.value !== 1
  ) {
    return false;
  }
  const trimmed = findTransparentExpressionRoot(trim);
  const consumer = trimmed.parent;
  return (
    (isNodeOfType(consumer, "ReturnStatement") &&
      consumer.argument === trimmed &&
      isNodeOfType(consumer.parent, "BlockStatement") &&
      consumer.parent.body
        .slice(0, -1)
        .every(
          (statement) =>
            isNodeOfType(statement, "VariableDeclaration") && statement.kind === "const",
        )) ||
    (isNodeOfType(consumer, "ArrowFunctionExpression") && consumer.body === trimmed)
  );
};

const runtimeHazards = new WeakMap<ScopeAnalysis, boolean>();

const hasCustomTextOperations = (scopes: ScopeAnalysis): boolean => {
  const cached = runtimeHazards.get(scopes);
  if (cached !== undefined) return cached;
  let hazardous = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hazardous) return false;
    if (
      isNodeOfType(node, "Identifier") &&
      (node.name === "String" || node.name === "Array") &&
      scopes.isGlobalReference(node)
    ) {
      const root = findTransparentExpressionRoot(node);
      const member = root.parent;
      if (!isNodeOfType(member, "MemberExpression") || member.object !== root) {
        hazardous = true;
        return false;
      }
    }
    if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
      const name = getResolvedStaticPropertyName(node, scopes);
      if (name === "__proto__" || (node.computed && name === null)) {
        hazardous = true;
        return false;
      }
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const method = getStaticPropertyName(node);
      if (
        isWithinAssignmentTarget(findTransparentExpressionRoot(node)) &&
        (isProvenGlobalNamespaceReference(node.object, "Array", scopes) ||
          isProvenGlobalNamespaceReference(node.object, "Math", scopes))
      ) {
        hazardous = true;
        return false;
      }
      hazardous =
        method === "__proto__" ||
        (method === "prototype" &&
          (isProvenGlobalNamespaceReference(node.object, "String", scopes) ||
            isProvenGlobalNamespaceReference(node.object, "Array", scopes))) ||
        (method === "getPrototypeOf" &&
          (isProvenGlobalNamespaceReference(node.object, "Object", scopes) ||
            isProvenGlobalNamespaceReference(node.object, "Reflect", scopes)));
    }
    if (isNodeOfType(node, "CallExpression")) {
      const callee = stripParenExpression(node.callee);
      hazardous = isNodeOfType(callee, "Identifier") && callee.name === "eval";
    }
    return !hazardous;
  });
  runtimeHazards.set(scopes, hazardous);
  return hazardous;
};

export const isPositionOnlyTextReplacement = (
  projection: EsTreeNodeOfType<"CallExpression">,
  key: EsTreeNodeOfType<"JSXAttribute">,
  scopes: ScopeAnalysis,
): boolean => {
  const method = getMethod(projection, "flatMap");
  const [callback] = projection.arguments;
  if (
    !method ||
    projection.arguments.length !== 1 ||
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length > 3 ||
    !hasReturnedTailTrim(projection)
  ) {
    return false;
  }
  const [item, index, collection] = callback.params;
  if (!isNodeOfType(item, "Identifier") || !isNodeOfType(index, "Identifier")) return false;
  if (
    collection &&
    (!isNodeOfType(collection, "Identifier") ||
      scopes.symbolFor(collection)?.references.length !== 0)
  ) {
    return false;
  }
  const returned = getSingleReturnExpression(callback);
  const result = returned && stripParenExpression(returned);
  if (!isNodeOfType(result, "ArrayExpression") || result.elements.length !== 2) return false;
  const [text, replacement] = result.elements;
  const itemBinding = scopes.symbolFor(item);
  const indexBinding = scopes.symbolFor(index);
  if (
    !isNodeOfType(text, "Identifier") ||
    itemBinding?.references.length !== 1 ||
    itemBinding.references[0]?.identifier !== text ||
    indexBinding?.references.length !== 1 ||
    !isNodeOfType(key.value, "JSXExpressionContainer") ||
    key.value.expression !== indexBinding.references[0]?.identifier ||
    !isNodeOfType(replacement, "JSXElement") ||
    !isRepeatableReplacement(replacement, key, scopes)
  ) {
    return false;
  }

  // The strings retain their order. Each keyed element fills the next
  // occurrence of the same marker, independently of the adjacent text.
  const split = stripParenExpression(method.object);
  const splitMethod = getMethod(split, "split");
  if (!splitMethod || !isNodeOfType(split, "CallExpression") || split.arguments.length !== 1) {
    return false;
  }
  const [separator] = split.arguments;
  return (
    isNodeOfType(separator, "Literal") &&
    typeof separator.value === "string" &&
    separator.value.length > 0 &&
    hasClosedTemplates(splitMethod.object, separator.value, scopes) &&
    !hasCustomTextOperations(scopes)
  );
};
