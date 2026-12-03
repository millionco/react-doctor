import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import { collectFunctionReturnStatements } from "../../../utils/collect-function-return-statements.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDestructuredBindingPropertyName } from "../../../utils/get-destructured-binding-property-name.js";
import { getFunctionBindingSymbols } from "../../../utils/get-function-binding-symbols.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasClosedReactValueImports } from "../../../utils/has-closed-react-value-imports.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { mayUseClosedLoadingDismissal } from "../../../utils/has-configured-react-import-override.js";
import { hasPrivateReactDomRenderProps } from "../../../utils/has-private-react-dom-render-props.js";
import { hasQualifiedSharedWindowTimeoutReactHost as hasQualifiedReactDomHost } from "../../../utils/has-qualified-shared-window-timeout-react-host.js";
import { isClosedReactHookCall } from "../../../utils/is-closed-react-hook-call.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isPrimitiveLiteral } from "../../../utils/is-primitive-literal.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";

const isNamedReactElement = (
  node: EsTreeNode | null | undefined,
  scopes: ScopeAnalysis,
): node is EsTreeNodeOfType<"CallExpression"> => {
  if (
    !isNodeOfType(node, "CallExpression") ||
    node.optional ||
    !isNodeOfType(node.callee, "Identifier") ||
    !isNodeOfType(scopes.symbolFor(node.callee)?.declarationNode, "ImportSpecifier")
  )
    return false;
  const imported = resolveImportedApiReference(node.callee, scopes);
  return imported?.source === "react" && imported.importedName === "createElement";
};

const soleReference = (
  binding: SymbolDescriptor | undefined | null,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  if (
    !binding ||
    binding.references.length !== 1 ||
    binding.references[0].flag !== "read" ||
    !hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes)
  )
    return null;
  return binding.references[0].identifier;
};

const getPlainProps = (node: EsTreeNode | undefined): Map<string, EsTreeNode> | null => {
  if (!isNodeOfType(node, "ObjectExpression")) return null;
  const values = new Map<string, EsTreeNode>();
  for (const property of node.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed ||
      property.method ||
      property.kind !== "init"
    )
      return null;
    const key = getStaticPropertyKeyName(property);
    if (key === null || key === "__proto__" || values.has(key)) return null;
    values.set(key, property.value);
  }
  return values;
};

const isNativeElementType = (node: EsTreeNode | undefined, name: string): boolean =>
  isNodeOfType(node, "Literal") && node.value === name;

const getNativeButtonProps = (
  node: EsTreeNode | null | undefined,
  scopes: ScopeAnalysis,
): Map<string, EsTreeNode> | null => {
  if (!isNamedReactElement(node, scopes) || !isNativeElementType(node.arguments[0], "button")) {
    return null;
  }
  const props = getPlainProps(node.arguments[1]);
  if (!props || !node.arguments.slice(2).every(isPrimitiveLiteral)) return null;
  for (const [key, value] of props) {
    if (key === "type" && isNodeOfType(value, "Literal") && typeof value.value === "string")
      continue;
    if (
      (key === "onClick" || key === "disabled") &&
      (isNodeOfType(value, "Identifier") || isPrimitiveLiteral(value))
    )
      continue;
    return null;
  }
  return props;
};

const readCloseProp = (
  assignment: EsTreeNodeOfType<"AssignmentExpression">,
  child: EsTreeNodeOfType<"FunctionDeclaration">,
  scopes: ScopeAnalysis,
): string | null => {
  const close = findEnclosingFunction(assignment);
  const target = assignment.left;
  if (
    assignment.operator !== "=" ||
    !isNodeOfType(assignment.right, "Literal") ||
    assignment.right.value !== false ||
    !isNodeOfType(target, "MemberExpression") ||
    target.computed ||
    target.optional ||
    getStaticPropertyKeyName(target) !== "current" ||
    !isNodeOfType(target.object, "Identifier") ||
    !isNodeOfType(close, "ArrowFunctionExpression") ||
    close.async ||
    close.params.length ||
    findEnclosingFunction(close) !== child ||
    !isNodeOfType(close.body, "BlockStatement") ||
    close.body.body.length !== 2 ||
    !Object.is(assignment.parent, close.body.body[0]) ||
    !isNodeOfType(close.body.body[1], "ExpressionStatement") ||
    child.params.length !== 1 ||
    !isNodeOfType(child.params[0], "ObjectPattern")
  )
    return null;
  const ref = scopes.symbolFor(target.object);
  if (
    !ref?.initializer ||
    !isClosedReactHookCall(ref.initializer, "useRef", scopes) ||
    !hasCompleteSymbolReferences(ref, scopes.rootScope.node, scopes) ||
    ref.references.some(
      ({ identifier, flag }) =>
        flag !== "read" ||
        !isNodeOfType(identifier.parent, "MemberExpression") ||
        identifier.parent.object !== identifier ||
        identifier.parent.computed ||
        identifier.parent.optional ||
        getStaticPropertyKeyName(identifier.parent) !== "current",
    )
  )
    return null;

  const invoke = close.body.body[1].expression;
  if (
    !isNodeOfType(invoke, "CallExpression") ||
    invoke.optional ||
    invoke.arguments.length ||
    !isNodeOfType(invoke.callee, "Identifier")
  )
    return null;
  const prop = scopes.symbolFor(invoke.callee);
  const property = prop?.bindingIdentifier.parent;
  if (
    prop?.kind !== "parameter" ||
    !isNodeOfType(property, "Property") ||
    property.parent !== child.params[0] ||
    property.computed ||
    property.value !== prop.bindingIdentifier ||
    soleReference(prop, scopes) !== invoke.callee
  )
    return null;

  const [closeBinding, ...otherBindings] = getFunctionBindingSymbols(close, scopes);
  const handler = soleReference(closeBinding, scopes);
  const nativeProps = handler?.parent?.parent;
  const nativeButton = nativeProps?.parent;
  if (
    otherBindings.length ||
    !handler ||
    !isNamedReactElement(nativeButton, scopes) ||
    nativeButton.arguments[1] !== nativeProps ||
    getNativeButtonProps(nativeButton, scopes)?.get("onClick") !== handler
  )
    return null;
  const [result, ...otherReturns] = collectFunctionReturnStatements(child);
  if (otherReturns.length || !result || result.parent !== child.body) return null;
  const rendered = result.argument;
  if (
    rendered !== nativeButton &&
    (!isNamedReactElement(rendered, scopes) ||
      !isNativeElementType(rendered.arguments[0], "div") ||
      !isNodeOfType(rendered.arguments[1], "Literal") ||
      rendered.arguments[1].value !== null ||
      !rendered.arguments.slice(2).some((argument) => Object.is(argument, nativeButton)) ||
      !rendered.arguments
        .slice(2)
        .every((argument) => getNativeButtonProps(argument, scopes) !== null))
  )
    return null;
  return getDestructuredBindingPropertyName(prop.bindingIdentifier);
};

export const isClosedPrivateDismissal = (
  assignment: EsTreeNodeOfType<"AssignmentExpression">,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  if (
    !isNodeOfType(owner, "FunctionDeclaration") ||
    owner.async ||
    owner.generator ||
    owner.parent !== scopes.rootScope.node
  )
    return false;
  const [binding, ...otherBindings] = getFunctionBindingSymbols(owner, scopes);
  const used = soleReference(binding, scopes);
  const child = used?.parent;
  const condition = child?.parent;
  const returned = condition?.parent;
  const parent = findEnclosingFunction(condition ?? owner);
  if (
    otherBindings.length ||
    !used ||
    !isNamedReactElement(child, scopes) ||
    child.arguments.length !== 2 ||
    child.arguments[0] !== used ||
    !isNodeOfType(condition, "ConditionalExpression") ||
    condition.consequent !== child ||
    !isNodeOfType(condition.alternate, "Literal") ||
    condition.alternate.value !== null ||
    !isNodeOfType(condition.test, "Identifier") ||
    !isNodeOfType(returned, "ReturnStatement") ||
    returned.argument !== condition ||
    !isNodeOfType(parent, "FunctionDeclaration") ||
    parent.async ||
    parent.generator ||
    parent.parent !== scopes.rootScope.node ||
    parent.body.body.length !== 2 ||
    !Object.is(returned, parent.body.body[1])
  )
    return false;

  const closeName = readCloseProp(assignment, owner, scopes);
  const close = closeName ? getPlainProps(child.arguments[1])?.get(closeName) : null;
  if (!isNodeOfType(close, "ArrowFunctionExpression") || close.async || close.params.length) {
    return false;
  }
  const write = getSingleReturnExpression(close);
  if (
    !isNodeOfType(write, "CallExpression") ||
    write.optional ||
    !isNodeOfType(write.callee, "Identifier") ||
    write.arguments.length !== 1 ||
    !isNodeOfType(write.arguments[0], "Literal") ||
    write.arguments[0].value !== false
  )
    return false;
  const pair = resolveReactUseStatePair(write.callee, scopes);
  const initializer = pair?.declarator.init;
  return Boolean(
    pair?.stateSymbol === scopes.symbolFor(condition.test) &&
    pair &&
    soleReference(pair.setterSymbol, scopes) === write.callee &&
    Object.is(pair.declarator.parent, parent.body.body[0]) &&
    isNodeOfType(initializer, "CallExpression") &&
    initializer.arguments.length === 1 &&
    isNodeOfType(initializer.arguments[0], "Literal") &&
    initializer.arguments[0].value === true &&
    isClosedReactHookCall(initializer, "useState", scopes) &&
    hasPrivateReactDomRenderProps(parent, scopes, { requireConfinedRoots: true }) &&
    hasClosedReactValueImports(scopes, true) &&
    mayUseClosedLoadingDismissal(context.getSourceText?.() ?? "") &&
    hasQualifiedReactDomHost(context.filename),
  );
};
