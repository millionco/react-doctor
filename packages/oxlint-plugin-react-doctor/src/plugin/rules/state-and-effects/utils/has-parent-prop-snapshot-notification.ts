import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasConfiguredReactImportOverride } from "../../../utils/has-configured-react-import-override.js";
import { hasPrivateReactDomRenderProps } from "../../../utils/has-private-react-dom-render-props.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { isWithinAssignmentTarget } from "../../../utils/is-within-assignment-target.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const getThunkBinding = (
  argument: EsTreeNode | undefined,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  if (
    !isNodeOfType(argument, "ArrowFunctionExpression") ||
    argument.async ||
    argument.params.length !== 0
  ) {
    return null;
  }
  const body = stripParenExpression(argument.body);
  return isNodeOfType(body, "Identifier") ? scopes.symbolFor(body) : null;
};

const isReactSnapshotHook = (
  call: EsTreeNodeOfType<"CallExpression">,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  if (call.optional || !isNodeOfType(call.callee, "Identifier")) return false;
  if (!isNodeOfType(scopes.symbolFor(call.callee)?.declarationNode, "ImportSpecifier"))
    return false;
  const imported = resolveImportedApiReference(call.callee, scopes);
  return imported?.source === "react" && imported.importedName === name;
};

const isSnapshotIdentityComparison = (
  test: EsTreeNode,
  state: SymbolDescriptor,
  prop: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(test, "UnaryExpression") || test.operator !== "!") return false;
  const match = stripParenExpression(test.argument);
  if (
    !isNodeOfType(match, "CallExpression") ||
    match.optional ||
    match.arguments.length !== 2 ||
    !isNodeOfType(match.callee, "MemberExpression") ||
    match.callee.computed ||
    match.callee.optional ||
    getStaticPropertyName(match.callee) !== "is" ||
    !isProvenUnmodifiedGlobalNamespaceReference(match.callee.object, "Object", scopes, "is", true)
  ) {
    return false;
  }
  const [left, right] = match.arguments;
  if (!isNodeOfType(left, "Identifier") || !isNodeOfType(right, "Identifier")) return false;
  const leftBinding = scopes.symbolFor(left);
  const rightBinding = scopes.symbolFor(right);
  return (
    (leftBinding === state && rightBinding === prop) ||
    (leftBinding === prop && rightBinding === state)
  );
};

export const hasParentPropSnapshotNotification = (
  effect: EsTreeNodeOfType<"CallExpression">,
  notification: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const [callback, dependencies] = effect.arguments;
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 1 ||
    !isNodeOfType(callback.body.body[0], "ExpressionStatement") ||
    stripParenExpression(callback.body.body[0].expression) !== notification ||
    !isNodeOfType(dependencies, "ArrayExpression") ||
    dependencies.elements.length !== 1 ||
    !isNodeOfType(dependencies.elements[0], "Identifier") ||
    notification.arguments.length !== 1 ||
    !isNodeOfType(notification.arguments[0], "Identifier") ||
    !isReactSnapshotHook(effect, "useEffect", scopes)
  ) {
    return false;
  }
  const state = scopes.symbolFor(dependencies.elements[0]);
  if (!state || scopes.symbolFor(notification.arguments[0]) !== state || !isSymbolReadOnly(state)) {
    return false;
  }
  const pair = state.declarationNode;
  if (
    !isNodeOfType(pair, "VariableDeclarator") ||
    !isNodeOfType(pair.id, "ArrayPattern") ||
    pair.id.elements.length !== 2 ||
    pair.id.elements[0] !== state.bindingIdentifier ||
    !isNodeOfType(pair.id.elements[1], "Identifier") ||
    !isNodeOfType(pair.init, "CallExpression") ||
    pair.init.arguments.length !== 1 ||
    !isReactSnapshotHook(pair.init, "useState", scopes)
  ) {
    return false;
  }
  const prop = getThunkBinding(pair.init.arguments[0], scopes);
  const setter = scopes.symbolFor(pair.id.elements[1]);
  if (!prop || !setter || setter.references.length !== 1 || setter.references[0].flag !== "read") {
    return false;
  }
  const component = findEnclosingFunction(effect);
  if (!component || !isFunctionLike(component) || component.async || component.generator)
    return false;
  const parameter = component.params[0];
  const property = prop.bindingIdentifier.parent;
  if (
    !isNodeOfType(parameter, "ObjectPattern") ||
    !isNodeOfType(property, "Property") ||
    property.computed ||
    property.value !== prop.bindingIdentifier ||
    property.parent !== parameter ||
    !isSymbolReadOnly(prop) ||
    findEnclosingFunction(pair) !== component
  ) {
    return false;
  }
  const setterUse = setter.references[0].identifier;
  const update = setterUse.parent;
  if (
    !isNodeOfType(update, "CallExpression") ||
    update.optional ||
    update.callee !== setterUse ||
    update.arguments.length !== 1 ||
    getThunkBinding(update.arguments[0], scopes) !== prop
  ) {
    return false;
  }
  const statement = update.parent;
  const block = statement?.parent;
  const guard = block?.parent;
  if (
    !isNodeOfType(statement, "ExpressionStatement") ||
    !isNodeOfType(block, "BlockStatement") ||
    block.body.length !== 1 ||
    !isNodeOfType(guard, "IfStatement") ||
    guard.consequent !== block ||
    guard.alternate ||
    guard.parent !== component.body ||
    !isSnapshotIdentityComparison(guard.test, state, prop, scopes)
  ) {
    return false;
  }
  const program = scopes.rootScope.node;
  return (
    hasCompleteSymbolReferences(setter, program, scopes) &&
    hasCompleteSymbolReferences(prop, program, scopes) &&
    hasCompleteSymbolReferences(state, program, scopes) &&
    !prop.references.some(({ identifier }) => isWithinAssignmentTarget(identifier)) &&
    !state.references.some(({ identifier }) => isWithinAssignmentTarget(identifier)) &&
    hasPrivateReactDomRenderProps(component, scopes) &&
    !hasConfiguredReactImportOverride(context.filename, "react") &&
    !hasConfiguredReactImportOverride(context.filename, "react-dom/client")
  );
};
