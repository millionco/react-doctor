import { analyzeScopes } from "../../../semantic/scope-analysis.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { resolveImportedExportName } from "../../../utils/find-exported-function-body.js";
import { findJsxAttribute } from "../../../utils/find-jsx-attribute.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getJsxAttributeName } from "../../../utils/get-jsx-attribute-name.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasPossibleStaticPropertyWrite } from "../../../utils/has-static-property-write-before.js";
import { isMeaningfulJsxChild } from "../../../utils/is-meaningful-jsx-child.js";
import { isDefinitelyFalsyExpression } from "../../../utils/is-definitely-falsy-expression.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeReachableWithinFunction } from "../../../utils/is-node-reachable-within-function.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { resolveCrossFileValueExportWithFilePath } from "../../../utils/resolve-cross-file-function-export.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { walkAst } from "../../../utils/walk-ast.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const NON_RENDERED_HTML_CONTAINERS = new Set([
  "details",
  "dialog",
  "noscript",
  "script",
  "style",
  "template",
]);
const HIDDEN_JSX_ATTRIBUTES = ["aria-hidden", "hidden", "inert", "dangerouslySetInnerHTML"];

const resolveLocalConstExpression = (value: EsTreeNode, scopes: ScopeAnalysis): EsTreeNode => {
  let expression = stripParenExpression(value);
  const seen = new Set<SymbolDescriptor>();
  while (isNodeOfType(expression, "Identifier")) {
    const symbol = scopes.symbolFor(expression);
    if (!symbol || seen.has(symbol)) break;
    const initializer = getDirectConstInitializer(symbol);
    if (!initializer) break;
    seen.add(symbol);
    expression = stripParenExpression(initializer);
  }
  return expression;
};

const returnMayBeOverridden = (statement: EsTreeNode, owner: EsTreeNode): boolean => {
  for (let parent = statement.parent; parent && parent !== owner; parent = parent.parent) {
    if (isNodeOfType(parent, "TryStatement") && parent.finalizer) return true;
  }
  return false;
};

const isConcealedElement = (
  opening: EsTreeNodeOfType<"JSXOpeningElement">,
  scopes: ScopeAnalysis,
): boolean => {
  const { attributes, name } = opening;
  if (
    (isNodeOfType(name, "JSXIdentifier") && NON_RENDERED_HTML_CONTAINERS.has(name.name)) ||
    attributes.some((attribute) => isNodeOfType(attribute, "JSXSpreadAttribute")) ||
    HIDDEN_JSX_ATTRIBUTES.some((attribute) => findJsxAttribute(attributes, attribute))
  ) {
    return true;
  }
  for (const attributeName of ["style", "sx"]) {
    const value = findJsxAttribute(attributes, attributeName)?.value;
    if (!isNodeOfType(value, "JSXExpressionContainer")) continue;
    let isHidden = false;
    walkAst(resolveLocalConstExpression(value.expression, scopes), (node) => {
      if (isHidden) return false;
      if (!isNodeOfType(node, "Property") || node.kind !== "init") return;
      const key = getStaticPropertyKeyName(node, { allowComputedString: true });
      const property = stripParenExpression(node.value);
      if (!isNodeOfType(property, "Literal")) return;
      isHidden =
        (key === "display" && property.value === "none") ||
        (key === "visibility" && (property.value === "hidden" || property.value === "collapse")) ||
        (key === "contentVisibility" && property.value === "hidden");
    });
    if (isHidden) return true;
  }
  return false;
};

const getDestructuredProp = (
  parameters: ReadonlyArray<EsTreeNode>,
  name: string,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  const [parameter] = parameters;
  if (!isNodeOfType(parameter, "ObjectPattern")) return null;
  const property = parameter.properties.find(
    (entry) => isNodeOfType(entry, "Property") && getStaticPropertyKeyName(entry) === name,
  );
  return isNodeOfType(property, "Property") && isNodeOfType(property.value, "Identifier")
    ? scopes.symbolFor(property.value)
    : null;
};

const getPropValueReference = (
  prop: SymbolDescriptor | null,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const [reference] = prop?.references ?? [];
  return prop &&
    prop.references.length === 1 &&
    reference?.flag === "read" &&
    hasCompleteSymbolReferences(prop, scopes.rootScope.node, scopes)
    ? reference.identifier
    : null;
};

const isHostElementName = (opening: EsTreeNodeOfType<"JSXOpeningElement">): boolean =>
  isNodeOfType(opening.name, "JSXIdentifier") &&
  /^[a-z]/.test(opening.name.name) &&
  !opening.name.name.includes("-");

interface ComponentDefinition {
  expression: EsTreeNode;
  scopes: ScopeAnalysis;
}

const componentScopes = new WeakMap<EsTreeNode, ScopeAnalysis>();

const resolveWrapperDefinition = (
  name: EsTreeNode,
  context: RuleContext,
): ComponentDefinition | null => {
  const symbol = context.scopes.symbolFor(name);
  if (!symbol) return null;
  const local = getDirectConstInitializer(symbol);
  if (local) return { expression: local, scopes: context.scopes };
  if (symbol.kind !== "import" || !context.filename) return null;
  const importName = resolveImportedExportName(symbol.declarationNode);
  const declaration = symbol.declarationNode.parent;
  if (
    !importName ||
    !isNodeOfType(declaration, "ImportDeclaration") ||
    declaration.importKind === "type" ||
    typeof declaration.source.value !== "string" ||
    !declaration.source.value.startsWith(".")
  ) {
    return null;
  }
  const resolved = resolveCrossFileValueExportWithFilePath(
    context.filename,
    declaration.source.value,
    importName,
  );
  if (!resolved) return null;
  let scopes = componentScopes.get(resolved.programNode);
  if (!scopes) {
    scopes = analyzeScopes(resolved.programNode);
    componentScopes.set(resolved.programNode, scopes);
  }
  const expression = resolved.exportedNode;
  const binding = expression.parent;
  if (
    !isNodeOfType(binding, "VariableDeclarator") ||
    !isNodeOfType(binding.id, "Identifier") ||
    !isNodeOfType(binding.parent, "VariableDeclaration") ||
    binding.parent.kind !== "const"
  ) {
    return null;
  }
  return { expression, scopes };
};

const getWrapperRenderFunction = ({
  expression,
  scopes,
}: ComponentDefinition): EsTreeNode | null => {
  if (isFunctionLike(expression)) return expression;
  if (
    isNodeOfType(expression, "CallExpression") &&
    expression.arguments.length === 1 &&
    isReactApiCall(expression, "forwardRef", scopes, { resolveNamedAliases: true })
  ) {
    const callee = stripParenExpression(expression.callee);
    if (
      isNodeOfType(callee, "MemberExpression") &&
      isNodeOfType(callee.object, "Identifier") &&
      hasPossibleStaticPropertyWrite(callee.object, "forwardRef", scopes)
    ) {
      return null;
    }
    const declarator = expression.parent;
    if (
      !isNodeOfType(declarator, "VariableDeclarator") ||
      !isNodeOfType(declarator.id, "Identifier") ||
      hasPossibleStaticPropertyWrite(declarator.id, "render", scopes)
    ) {
      return null;
    }
    return expression.arguments[0] ?? null;
  }
  return null;
};

const renderPathParent = (node: EsTreeNode): EsTreeNode | null => {
  const parent = node.parent;
  if (isNodeOfType(parent, "JSXExpressionContainer") && parent.expression === node) return parent;
  if (isNodeOfType(parent, "JSXElement") || isNodeOfType(parent, "JSXFragment")) {
    const children: ReadonlyArray<EsTreeNode> = parent.children;
    if (children.includes(node)) return parent;
  }
  return null;
};

const rendersChildrenInHost = (
  opening: EsTreeNodeOfType<"JSXOpeningElement">,
  context: RuleContext,
): boolean => {
  if (findJsxAttribute(opening.attributes, "children")) return false;
  const definition = resolveWrapperDefinition(opening.name, context);
  const render = definition && getWrapperRenderFunction(definition);
  if (!definition || !isFunctionLike(render) || render.async) return false;

  const reference = getPropValueReference(
    getDestructuredProp(render.params, "children", definition.scopes),
    definition.scopes,
  );
  const returned = getSingleReturnExpression(render);
  if (!reference || !returned) return false;
  const root = stripParenExpression(returned);
  let current: EsTreeNode | null = findTransparentExpressionRoot(reference);
  while (current) {
    if (
      isNodeOfType(current, "JSXElement") &&
      (!isHostElementName(current.openingElement) ||
        isConcealedElement(current.openingElement, definition.scopes))
    ) {
      return false;
    }
    if (current === root) return true;
    current = renderPathParent(current);
  }
  return false;
};

const isOnReturnedRenderPath = (
  element: EsTreeNodeOfType<"JSXElement">,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  // The leaf itself was already proven to be a live host or a local wrapper
  // that returns one. Every enclosing JSX element must preserve that child.
  let current: EsTreeNode | null = findTransparentExpressionRoot(element);
  while (current) {
    const parent: EsTreeNode | null | undefined = current.parent;
    if (isNodeOfType(parent, "ReturnStatement") && parent.argument === current) {
      return (
        findEnclosingFunction(parent) === owner &&
        !returnMayBeOverridden(parent, owner) &&
        isNodeReachableWithinFunction(parent, context)
      );
    }
    if (isNodeOfType(parent, "ArrowFunctionExpression") && parent.body === current) {
      return parent === owner;
    }
    if (isNodeOfType(parent, "LogicalExpression") && parent.right === current) {
      if (
        parent.operator !== "&&" ||
        isDefinitelyFalsyExpression(
          resolveLocalConstExpression(parent.left, context.scopes),
          context.scopes,
        )
      )
        return false;
      current = findTransparentExpressionRoot(parent);
      continue;
    }
    if (isNodeOfType(parent, "ConditionalExpression") && parent.test !== current) {
      const testExpression = resolveLocalConstExpression(parent.test, context.scopes);
      const test = isNodeOfType(testExpression, "Literal")
        ? Boolean(testExpression.value)
        : isDefinitelyFalsyExpression(testExpression, context.scopes)
          ? false
          : null;
      if (test !== null && (test ? parent.consequent : parent.alternate) !== current) return false;
      current = findTransparentExpressionRoot(parent);
      continue;
    }
    const ancestor = renderPathParent(current);
    if (isNodeOfType(ancestor, "JSXElement")) {
      const opening = ancestor.openingElement;
      if (
        isConcealedElement(opening, context.scopes) ||
        (!isHostElementName(opening) && !rendersChildrenInHost(opening, context))
      ) {
        return false;
      }
    }
    current = ancestor ? findTransparentExpressionRoot(ancestor) : null;
  }
  return false;
};

const isLiveStatusElement = (
  element: EsTreeNodeOfType<"JSXElement">,
  scopes: ScopeAnalysis,
): boolean => {
  const { name, attributes } = element.openingElement;
  if (
    !isNodeOfType(name, "JSXIdentifier") ||
    (name.name !== "div" && name.name !== "span") ||
    isConcealedElement(element.openingElement, scopes) ||
    findJsxAttribute(attributes, "children")
  ) {
    return false;
  }
  const readLiteralAttribute = (attributeName: string): unknown => {
    const matching = attributes.filter(
      (attribute) =>
        isNodeOfType(attribute, "JSXAttribute") &&
        getJsxAttributeName(attribute.name) === attributeName,
    );
    const [attribute] = matching;
    return matching.length === 1 &&
      isNodeOfType(attribute, "JSXAttribute") &&
      isNodeOfType(attribute.value, "Literal")
      ? attribute.value.value
      : undefined;
  };
  const live = readLiteralAttribute("aria-live");
  return readLiteralAttribute("role") === "status" && (live === "polite" || live === "assertive");
};

const getDirectLiveTextElement = (
  identifier: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"JSXElement"> | null => {
  const expression = findTransparentExpressionRoot(identifier);
  const text = expression.parent;
  const element = text?.parent;
  if (
    !isNodeOfType(text, "JSXExpressionContainer") ||
    expression !== text.expression ||
    !isNodeOfType(element, "JSXElement") ||
    !isLiveStatusElement(element, scopes)
  ) {
    return null;
  }
  const children = element.children.filter(isMeaningfulJsxChild);
  return children.length === 1 && children[0] === text ? element : null;
};

const forwardsPropToLiveText = (
  component: EsTreeNode,
  propName: string,
  scopes: ScopeAnalysis,
): boolean => {
  const symbol = scopes.symbolFor(component);
  const initializer = symbol && getDirectConstInitializer(symbol);
  if (!isNodeOfType(initializer, "ArrowFunctionExpression") || initializer.async) return false;
  if (initializer.params.length !== 1) return false;
  const reference = getPropValueReference(
    getDestructuredProp(initializer.params, propName, scopes),
    scopes,
  );
  const output = getSingleReturnExpression(initializer);
  return Boolean(
    reference &&
    output &&
    getDirectLiveTextElement(reference, scopes) === stripParenExpression(output),
  );
};

const getForwardedLiveTextElement = (
  identifier: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"JSXElement"> | null => {
  const expression = findTransparentExpressionRoot(identifier);
  const value = expression.parent;
  const attribute = value?.parent;
  const opening = attribute?.parent;
  const element = opening?.parent;
  if (
    !isNodeOfType(value, "JSXExpressionContainer") ||
    value.expression !== expression ||
    !isNodeOfType(attribute, "JSXAttribute") ||
    attribute.value !== value ||
    !isNodeOfType(opening, "JSXOpeningElement") ||
    !isNodeOfType(opening.name, "JSXIdentifier") ||
    !isNodeOfType(element, "JSXElement") ||
    opening.attributes.some((candidate) => isNodeOfType(candidate, "JSXSpreadAttribute"))
  ) {
    return null;
  }
  const propName = getJsxAttributeName(attribute.name);
  if (
    !propName ||
    opening.attributes.filter(
      (candidate) =>
        isNodeOfType(candidate, "JSXAttribute") && getJsxAttributeName(candidate.name) === propName,
    ).length !== 1
  ) {
    return null;
  }
  return forwardsPropToLiveText(opening.name, propName, scopes) ? element : null;
};

export const isLiveRegionState = (state: SymbolDescriptor, context: RuleContext): boolean => {
  const { scopes } = context;
  const owner = findEnclosingFunction(state.declarationNode);
  if (!owner || !hasCompleteSymbolReferences(state, scopes.rootScope.node, scopes)) return false;
  const liveElements = new Set<EsTreeNode>();
  const conditionalElements: EsTreeNode[] = [];
  for (const reference of state.references) {
    if (reference.flag !== "read") return false;
    const identifier = reference.identifier;
    const element =
      getDirectLiveTextElement(identifier, scopes) ??
      getForwardedLiveTextElement(identifier, scopes);
    if (element) {
      if (!isOnReturnedRenderPath(element, owner, context)) return false;
      liveElements.add(element);
      continue;
    }
    const guard = identifier.parent;
    if (
      !isNodeOfType(guard, "LogicalExpression") ||
      guard.operator !== "&&" ||
      guard.left !== identifier
    ) {
      return false;
    }
    conditionalElements.push(stripParenExpression(guard.right));
  }
  return liveElements.size > 0 && conditionalElements.every((element) => liveElements.has(element));
};
