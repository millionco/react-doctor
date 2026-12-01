import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isDirectNamedReactApiCall } from "../../utils/is-direct-named-react-api-call.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { resolveReactRefSymbol } from "../../utils/react-ref-origin.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";

const getSingleRuntimeConst = (symbol: SymbolDescriptor) => {
  const declarator = symbol.declarationNode;
  const declaration = declarator.parent;
  return symbol.kind === "const" &&
    isNodeOfType(declarator, "VariableDeclarator") &&
    declarator.id === symbol.bindingIdentifier &&
    isNodeOfType(declaration, "VariableDeclaration") &&
    !declaration.declare &&
    declaration.declarations.length === 1
    ? declaration
    : null;
};

const isTopLevelCallbackCall = (call: EsTreeNode, block: EsTreeNode): boolean => {
  const root = findTransparentExpressionRoot(call);
  const parent = root.parent;
  if (isNodeOfType(parent, "ReturnStatement")) {
    return parent.argument === root && parent.parent === block;
  }
  return (
    isNodeOfType(parent, "VariableDeclarator") &&
    parent.init === root &&
    isNodeOfType(parent.id, "Identifier") &&
    isNodeOfType(parent.parent, "VariableDeclaration") &&
    !parent.parent.declare &&
    parent.parent.parent === block
  );
};

const getRefCurrentReceiver = (
  node: EsTreeNode,
  holder: SymbolDescriptor,
  scopes: ScopeAnalysis,
) => {
  const expression = stripParenExpression(node);
  if (
    !isNodeOfType(expression, "MemberExpression") ||
    expression.computed ||
    expression.optional ||
    !isNodeOfType(expression.property, "Identifier") ||
    expression.property.name !== "current"
  )
    return null;
  const receiver = stripParenExpression(expression.object);
  return isNodeOfType(receiver, "Identifier") && scopes.symbolFor(receiver) === holder
    ? receiver
    : null;
};

export const isGuardedRefCallbackRead = (
  identifier: EsTreeNode,
  symbol: SymbolDescriptor,
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const reference = findTransparentExpressionRoot(identifier);
  const member = reference.parent;
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.object !== reference ||
    !isNodeOfType(member.property, "Identifier") ||
    member.computed ||
    member.optional ||
    findEnclosingFunction(identifier) !== callback ||
    isWithinAssignmentTarget(member)
  )
    return false;

  const callbackRoot = findTransparentExpressionRoot(callback);
  const call = callbackRoot.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.arguments[0] !== callbackRoot ||
    !isDirectNamedReactApiCall(call, "useCallback", scopes) ||
    !symbol.initializer
  )
    return false;

  const storeDeclaration = getSingleRuntimeConst(symbol);
  const source = stripParenExpression(symbol.initializer);
  const holder = resolveReactRefSymbol(source, scopes);
  if (!storeDeclaration || !holder?.initializer) return false;
  const holderDeclaration = getSingleRuntimeConst(holder);
  const block = storeDeclaration.parent;
  const init = stripParenExpression(holder.initializer);
  const seed =
    isNodeOfType(init, "CallExpression") && init.arguments[0]
      ? stripParenExpression(init.arguments[0])
      : null;
  if (
    !holderDeclaration ||
    !isNodeOfType(block, "BlockStatement") ||
    holderDeclaration.parent !== block ||
    block.parent !== findEnclosingFunction(call) ||
    !isTopLevelCallbackCall(call, block) ||
    storeDeclaration.range[1] >= call.range[0] ||
    !isNodeOfType(init, "CallExpression") ||
    !isDirectNamedReactApiCall(init, "useRef", scopes) ||
    init.arguments.length !== 1 ||
    !isNodeOfType(seed, "Literal") ||
    seed.value !== null
  )
    return false;

  const holderIndex = block.body.findIndex((statement) => statement === holderDeclaration);
  const guard = block.body[holderIndex + 1];
  if (
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate ||
    block.body[holderIndex + 2] !== storeDeclaration
  )
    return false;
  const condition = stripParenExpression(guard.test);
  if (!isNodeOfType(condition, "UnaryExpression") || condition.operator !== "!") return false;
  const branch = guard.consequent;
  const statement =
    isNodeOfType(branch, "BlockStatement") && branch.body.length === 1 ? branch.body[0] : branch;
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const assignment = stripParenExpression(statement.expression);
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    !isNodeOfType(stripParenExpression(assignment.right), "ObjectExpression")
  )
    return false;

  const read = getRefCurrentReceiver(source, holder, scopes);
  const tested = getRefCurrentReceiver(condition.argument, holder, scopes);
  const written = getRefCurrentReceiver(assignment.left, holder, scopes);
  return Boolean(
    read &&
    tested &&
    written &&
    holder.references.length === 3 &&
    hasCompleteSymbolReferences(holder, scopes.rootScope.node, scopes) &&
    hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes) &&
    holder.references.every(
      ({ identifier }) => identifier === read || identifier === tested || identifier === written,
    ),
  );
};
