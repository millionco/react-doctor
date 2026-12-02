import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticKeyName } from "../../../utils/get-static-key-name.js";
import { getSymbolMutationInspector } from "../../../utils/get-symbol-mutation-inspector.js";
import { hasStockBatchedReactDomClient } from "../../../utils/has-alternate-installed-react-provider.js";
import { hasConfiguredReactImportOverride } from "../../../utils/has-configured-react-import-override.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasPrivateReactDomRenderProps } from "../../../utils/has-private-react-dom-render-props.js";
import { isKeyedDraftTypeReference } from "../../../utils/is-keyed-draft-type-reference.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isWithinAssignmentTarget } from "../../../utils/is-within-assignment-target.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";
import { getOwnDataFields, isPrimitiveLiteral } from "./is-owned-local-factory-property-write.js";

const isBinding = (node: EsTreeNode, symbol: SymbolDescriptor, scopes: ScopeAnalysis): boolean =>
  isNodeOfType(node, "Identifier") && scopes.symbolFor(node) === symbol;

const getDirectNamedField = (node: EsTreeNode): string | null => {
  if (
    !isNodeOfType(node, "MemberExpression") ||
    node.optional ||
    node.computed ||
    !isNodeOfType(node.property, "Identifier")
  ) {
    return null;
  }
  return node.property.name;
};

const getDirectAssignment = (
  statement: EsTreeNode | undefined,
): EsTreeNodeOfType<"AssignmentExpression"> | null => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const expression = stripParenExpression(statement.expression);
  return isNodeOfType(expression, "AssignmentExpression") && expression.operator === "="
    ? expression
    : null;
};

const isNestedSpreadCopy = (
  expression: EsTreeNode,
  field: string,
  previous: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const copied = stripParenExpression(expression);
  if (!isNodeOfType(copied, "ObjectExpression") || copied.properties.length !== 2) return false;
  const [parent, child] = copied.properties;
  if (
    !isNodeOfType(parent, "SpreadElement") ||
    !isBinding(stripParenExpression(parent.argument), previous, scopes) ||
    !isNodeOfType(child, "Property") ||
    child.kind !== "init" ||
    child.method ||
    child.computed ||
    getStaticKeyName(child.key) !== field
  ) {
    return false;
  }
  const childCopy = stripParenExpression(child.value);
  if (!isNodeOfType(childCopy, "ObjectExpression") || childCopy.properties.length !== 1)
    return false;
  const [spread] = childCopy.properties;
  if (!isNodeOfType(spread, "SpreadElement")) return false;
  const value = stripParenExpression(spread.argument);
  return (
    isNodeOfType(value, "MemberExpression") &&
    getDirectNamedField(value) === field &&
    isBinding(stripParenExpression(value.object), previous, scopes)
  );
};

const hasClosedReactDispatcherAccess = (scopes: ScopeAnalysis): boolean => {
  let closed = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!closed || isKeyedDraftTypeReference(node)) return false;
    if (isNodeOfType(node, "ImportDeclaration") && node.importKind !== "type") {
      const allowed =
        node.source.value === "react"
          ? ["createElement", "useState"]
          : node.source.value === "react-dom/client"
            ? ["createRoot"]
            : [];
      closed =
        node.specifiers.length !== 0 &&
        node.specifiers.every((specifier) => {
          if (!isNodeOfType(specifier, "ImportSpecifier")) return false;
          const name = getImportedName(specifier);
          return typeof name === "string" && allowed.includes(name);
        });
    }
    if (isNodeOfType(node, "Identifier") && scopes.isGlobalReference(node)) closed = false;
  });
  return closed;
};

const hasClosedPlainStateProducer = (
  setterCall: EsTreeNodeOfType<"CallExpression">,
  field: string,
  leaf: string,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const setter = setterCall.callee;
  const pair = isNodeOfType(setter, "Identifier") ? resolveReactUseStatePair(setter, scopes) : null;
  const state = pair?.stateSymbol;
  const initial = pair?.declarator.init;
  if (
    !pair ||
    state?.kind !== "const" ||
    pair.setterSymbol.kind !== "const" ||
    pair.setterSymbol.references.length !== 1 ||
    pair.setterSymbol.references[0].identifier !== setter ||
    pair.setterSymbol.references[0].flag !== "read" ||
    !hasCompleteSymbolReferences(pair.setterSymbol, scopes.rootScope.node, scopes) ||
    !hasCompleteSymbolReferences(state, scopes.rootScope.node, scopes) ||
    !isNodeOfType(pair.declarator.id, "ArrayPattern") ||
    pair.declarator.id.elements.length !== 2 ||
    !isNodeOfType(initial, "CallExpression") ||
    initial.optional ||
    initial.arguments.length !== 1 ||
    !isNodeOfType(initial.callee, "Identifier") ||
    !isNodeOfType(scopes.symbolFor(initial.callee)?.declarationNode, "ImportSpecifier")
  ) {
    return false;
  }
  const hook = resolveImportedApiReference(initial.callee, scopes);
  const initialize = stripParenExpression(initial.arguments[0]);
  if (
    hook?.source !== "react" ||
    hook.importedName !== "useState" ||
    !isNodeOfType(initialize, "ArrowFunctionExpression") ||
    initialize.async ||
    initialize.params.length !== 0
  ) {
    return false;
  }
  const root = getOwnDataFields(getSingleReturnExpression(initialize));
  const child = root && getOwnDataFields(root.get(field));
  if (!root || !child?.has(leaf)) return false;
  if (
    [...root].some(
      ([key, value]) => key !== field && !isPrimitiveLiteral(stripParenExpression(value)),
    ) ||
    [...child.values()].some((value) => !isPrimitiveLiteral(stripParenExpression(value)))
  ) {
    return false;
  }
  const mutations = getSymbolMutationInspector(scopes);
  if (
    state.references.some((reference) => {
      const access = mutations.getOutermostTarget(reference.identifier);
      if (reference.flag !== "read" || isWithinAssignmentTarget(access)) return true;
      if (!isNodeOfType(access, "MemberExpression")) return true;
      const key = getDirectNamedField(access);
      if (key === null) return true;
      const receiver = stripParenExpression(access.object);
      if (isNodeOfType(receiver, "Identifier"))
        return !isBinding(receiver, state, scopes) || key === field || !root.has(key);
      return (
        !isNodeOfType(receiver, "MemberExpression") ||
        getDirectNamedField(receiver) !== field ||
        !isBinding(stripParenExpression(receiver.object), state, scopes) ||
        !child.has(key)
      );
    })
  ) {
    return false;
  }

  const component = findEnclosingFunction(pair.declarator);
  return Boolean(
    isFunctionLike(component) &&
    !component.async &&
    !component.generator &&
    component.params.every((parameter) => isNodeOfType(parameter, "Identifier")) &&
    isNodeOfType(component.body, "BlockStatement") &&
    isNodeOfType(pair.declarator.parent, "VariableDeclaration") &&
    pair.declarator.parent.declarations.length === 1 &&
    component.body.body[0] === pair.declarator.parent &&
    hasPrivateReactDomRenderProps(component, scopes) &&
    hasClosedReactDispatcherAccess(scopes) &&
    !hasConfiguredReactImportOverride(context.filename, "react") &&
    hasStockBatchedReactDomClient(context.filename),
  );
};

export const getOwnedGuardedNestedCopyWrite = (
  updater: EsTreeNode,
  setterCall: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): EsTreeNode | null => {
  if (
    setterCall.optional ||
    setterCall.arguments.length !== 1 ||
    stripParenExpression(setterCall.arguments[0]) !== updater ||
    !isNodeOfType(updater, "ArrowFunctionExpression") ||
    updater.async ||
    updater.params.length !== 1 ||
    !isNodeOfType(updater.params[0], "Identifier") ||
    !isNodeOfType(updater.body, "BlockStatement") ||
    updater.body.body.length !== 4
  ) {
    return null;
  }
  const { scopes } = context;
  const [declaration, guard, change, terminal] = updater.body.body;
  const previous = scopes.symbolFor(updater.params[0]);
  if (
    !previous ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "let" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate ||
    !isNodeOfType(terminal, "ReturnStatement") ||
    !terminal.argument
  ) {
    return null;
  }
  const [binding] = declaration.declarations;
  if (!isNodeOfType(binding.id, "Identifier") || !binding.init) return null;
  const draft = scopes.symbolFor(binding.id);
  const test = stripParenExpression(guard.test);
  const branch = guard.consequent;
  const copy = getDirectAssignment(
    isNodeOfType(branch, "BlockStatement")
      ? branch.body.length === 1
        ? branch.body[0]
        : undefined
      : branch,
  );
  const write = getDirectAssignment(change);
  if (
    !draft ||
    !isBinding(stripParenExpression(binding.init), previous, scopes) ||
    !isNodeOfType(test, "BinaryExpression") ||
    test.operator !== "===" ||
    !isBinding(stripParenExpression(test.left), draft, scopes) ||
    !isBinding(stripParenExpression(test.right), previous, scopes) ||
    !copy ||
    !isBinding(stripParenExpression(copy.left), draft, scopes) ||
    !write ||
    !isPrimitiveLiteral(stripParenExpression(write.right)) ||
    !isBinding(stripParenExpression(terminal.argument), draft, scopes)
  ) {
    return null;
  }
  const target = stripParenExpression(write.left);
  if (!isNodeOfType(target, "MemberExpression")) return null;
  const leaf = getDirectNamedField(target);
  const child = stripParenExpression(target.object);
  if (!isNodeOfType(child, "MemberExpression")) return null;
  const field = getDirectNamedField(child);
  if (
    field === null ||
    leaf === null ||
    !isBinding(stripParenExpression(child.object), draft, scopes) ||
    !isNestedSpreadCopy(copy.right, field, previous, scopes) ||
    !hasCompleteSymbolReferences(previous, updater, scopes) ||
    !hasCompleteSymbolReferences(draft, updater, scopes) ||
    !hasClosedPlainStateProducer(setterCall, field, leaf, context)
  ) {
    return null;
  }
  return write;
};
