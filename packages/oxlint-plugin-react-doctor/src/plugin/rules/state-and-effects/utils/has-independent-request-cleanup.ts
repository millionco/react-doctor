import type { Reference } from "eslint-scope";
import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getJsxAttributeName } from "../../../utils/get-jsx-attribute-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { isAstDescendant } from "../../../utils/is-ast-descendant.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import {
  isInsideStaticallyUnreachableBranch,
  isNodeReachableWithinFunction,
} from "../../../utils/is-node-reachable-within-function.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { resolveExactLocalFunction } from "../../../utils/resolve-exact-local-function.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";
import { getRef } from "./effect/ast.js";
import type { ProgramAnalysis } from "./effect/get-program-analysis.js";
import { isProp, resolveStateSetterReference } from "./effect/react.js";
import { getOwnedAbortSignalCommandProof } from "./is-owned-abort-signal-command.js";

const getLiteralDependencySymbols = (
  effect: EsTreeNode,
  scopes: ScopeAnalysis,
): ReadonlySet<SymbolDescriptor> | null => {
  if (!isNodeOfType(effect, "CallExpression") || effect.arguments.length !== 2) return null;
  const dependencies = stripParenExpression(effect.arguments[1]);
  if (!isNodeOfType(dependencies, "ArrayExpression")) return null;
  const symbols = new Set<SymbolDescriptor>();
  for (const item of dependencies.elements) {
    if (!item) return null;
    const value = stripParenExpression(item);
    const symbol = isNodeOfType(value, "Identifier") && scopes.symbolFor(value);
    if (!symbol) return null;
    symbols.add(symbol);
  }
  return symbols;
};

const getSoleFunctionExpression = (
  callback: EsTreeNode,
  statementType: "ExpressionStatement" | "ReturnStatement",
): EsTreeNode | null => {
  const body = stripParenExpression(callback);
  if (!isFunctionLike(body) || body.async || body.generator || body.params.length !== 0)
    return null;
  if (!isNodeOfType(body.body, "BlockStatement")) return stripParenExpression(body.body);
  if (body.body.body.length !== 1) return null;
  const [statement] = body.body.body;
  if (statementType === "ReturnStatement" && isNodeOfType(statement, "ReturnStatement"))
    return statement.argument ? stripParenExpression(statement.argument) : null;
  return statementType === "ExpressionStatement" && isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
};

const getOwnedCleanupReference = (
  effect: EsTreeNode,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  if (!isNodeOfType(effect, "CallExpression")) return null;
  const cleanup = getSoleFunctionExpression(effect.arguments[0], "ReturnStatement");
  const call = cleanup && getSoleFunctionExpression(cleanup, "ExpressionStatement");
  if (!isNodeOfType(call, "CallExpression") || call.arguments.length !== 0) return null;
  const method = stripParenExpression(call.callee);
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.computed ||
    !method.optional ||
    getStaticPropertyName(method) !== "abort"
  ) {
    return null;
  }
  const current = stripParenExpression(method.object);
  if (
    !isNodeOfType(current, "MemberExpression") ||
    current.computed ||
    getStaticPropertyName(current) !== "current"
  ) {
    return null;
  }
  const owner = scopes.symbolFor(stripParenExpression(current.object));
  if (!owner) return null;
  return owner.references.every(({ identifier }) => {
    const currentAccess = findTransparentExpressionRoot(identifier).parent;
    if (!isNodeOfType(currentAccess, "MemberExpression")) return true;
    const member = findTransparentExpressionRoot(currentAccess).parent;
    return (
      !isNodeOfType(member, "MemberExpression") ||
      getStaticPropertyName(member) !== "abort" ||
      member === method
    );
  })
    ? owner
    : null;
};

const isLiteralPayload = (node: EsTreeNode): boolean => {
  const value = stripParenExpression(node);
  return (
    isNodeOfType(value, "Literal") ||
    (isNodeOfType(value, "ObjectExpression") &&
      value.properties.every(
        (property) =>
          isNodeOfType(property, "Property") &&
          property.kind === "init" &&
          !property.computed &&
          !property.method &&
          isNodeOfType(stripParenExpression(property.value), "Literal"),
      ))
  );
};

const getCallStatement = (call: EsTreeNode): EsTreeNode | null => {
  const expression = findTransparentExpressionRoot(call);
  const parent = expression.parent;
  if (isNodeOfType(parent, "ExpressionStatement")) return parent;
  if (
    isNodeOfType(parent, "VariableDeclarator") &&
    parent.init === expression &&
    isNodeOfType(parent.parent, "VariableDeclaration") &&
    parent.parent.declarations.length === 1
  ) {
    return parent.parent;
  }
  return null;
};

const isMemberOf = (
  value: EsTreeNode,
  property: string,
  owner: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const member = stripParenExpression(value);
  return (
    isNodeOfType(member, "MemberExpression") &&
    !member.computed &&
    !member.optional &&
    getStaticPropertyName(member) === property &&
    scopes.symbolFor(stripParenExpression(member.object)) === owner
  );
};

const isControllerClear = (value: EsTreeNode): boolean =>
  isNodeOfType(value, "AssignmentExpression") &&
  value.operator === "=" &&
  isNodeOfType(value.right, "Literal") &&
  value.right.value === null;

const getEnclosingClearGuard = (
  clear: EsTreeNode,
  owner: SymbolDescriptor,
  controller: SymbolDescriptor,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const statement = findTransparentExpressionRoot(clear).parent;
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const branch = isNodeOfType(statement.parent, "BlockStatement") ? statement.parent : statement;
  if (isNodeOfType(branch, "BlockStatement") && branch.body.length !== 1) return null;
  const guard = branch.parent;
  if (!isNodeOfType(guard, "IfStatement") || guard.consequent !== branch) return null;
  const test = stripParenExpression(guard.test);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return null;
  const isController = (expression: EsTreeNode): boolean =>
    scopes.symbolFor(stripParenExpression(expression)) === controller;
  return (isMemberOf(test.left, "current", owner, scopes) && isController(test.right)) ||
    (isMemberOf(test.right, "current", owner, scopes) && isController(test.left))
    ? guard
    : null;
};

const isNonThenableResultTest = (
  expression: EsTreeNode,
  result: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const test = stripParenExpression(expression);
  if (isNodeOfType(test, "LogicalExpression") && test.operator === "||") {
    const missing = stripParenExpression(test.left);
    return (
      isNodeOfType(missing, "UnaryExpression") &&
      missing.operator === "!" &&
      scopes.symbolFor(stripParenExpression(missing.argument)) === result &&
      isNonThenableResultTest(test.right, result, scopes)
    );
  }
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "!==") return false;
  const type = stripParenExpression(test.left);
  const expectedType = stripParenExpression(test.right);
  return (
    isNodeOfType(type, "UnaryExpression") &&
    type.operator === "typeof" &&
    isMemberOf(type.argument, "then", result, scopes) &&
    isNodeOfType(expectedType, "Literal") &&
    expectedType.value === "function"
  );
};

const isSettlementClear = (
  clear: EsTreeNode,
  command: EsTreeNode,
  handler: EsTreeNode,
  owner: SymbolDescriptor,
  controller: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const guard = getEnclosingClearGuard(clear, owner, controller, scopes);
  if (!guard) return false;
  const commandExpression = findTransparentExpressionRoot(command);
  const declaration = commandExpression.parent;
  const result =
    isNodeOfType(declaration, "VariableDeclarator") && declaration.init === commandExpression
      ? scopes.symbolFor(declaration.id)
      : null;
  const commandStatement = getCallStatement(command);
  const tryBlock = commandStatement?.parent;
  const enclosingTry = tryBlock?.parent;
  const sameTry =
    isNodeOfType(enclosingTry, "TryStatement") && enclosingTry.block === tryBlock
      ? enclosingTry
      : null;
  const clearFunction = findEnclosingFunction(clear);
  if (clearFunction === handler) {
    if (sameTry?.handler && isAstDescendant(clear, sameTry.handler)) return true;
    const branch = guard.parent;
    const nonThenable = branch?.parent;
    return Boolean(
      result &&
      sameTry &&
      isNodeOfType(branch, "BlockStatement") &&
      branch.body.length === 2 &&
      branch.body[0] === guard &&
      isNodeOfType(branch.body[1], "ReturnStatement") &&
      isNodeOfType(nonThenable, "IfStatement") &&
      nonThenable.consequent === branch &&
      nonThenable.parent === tryBlock &&
      isNonThenableResultTest(nonThenable.test, result, scopes),
    );
  }
  if (!result || !clearFunction || findEnclosingFunction(clearFunction) !== handler) return false;
  const callback = findTransparentExpressionRoot(clearFunction);
  const settle = callback.parent;
  return (
    isNodeOfType(settle, "CallExpression") &&
    !settle.optional &&
    (settle.arguments[0] === callback || settle.arguments[1] === callback) &&
    isMemberOf(settle.callee, "then", result, scopes)
  );
};

const retainsLiveController = (
  command: EsTreeNode,
  handler: EsTreeNode,
  controller: SymbolDescriptor,
  owner: SymbolDescriptor,
  install: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean =>
  controller.references.every(({ identifier }) => {
    const member = findTransparentExpressionRoot(identifier).parent;
    return !isNodeOfType(member, "MemberExpression") || getStaticPropertyName(member) !== "abort";
  }) &&
  owner.references.every(({ identifier }) => {
    const current = findTransparentExpressionRoot(identifier).parent;
    if (!isNodeOfType(current, "MemberExpression")) return true;
    const assignment = findTransparentExpressionRoot(current).parent;
    if (!isNodeOfType(assignment, "AssignmentExpression")) return true;
    return (
      assignment === install ||
      (isControllerClear(assignment) &&
        isSettlementClear(assignment, command, handler, owner, controller, scopes))
    );
  });

const getEarlierHandlerStatements = (
  handler: EsTreeNode,
  command: EsTreeNode,
): ReadonlyArray<EsTreeNode> => {
  if (!isFunctionLike(handler) || !isNodeOfType(handler.body, "BlockStatement")) return [];
  let statement = getCallStatement(command);
  if (
    statement &&
    isNodeOfType(statement.parent, "BlockStatement") &&
    statement.parent.body[0] === statement &&
    isNodeOfType(statement.parent.parent, "TryStatement") &&
    statement.parent.parent.block === statement.parent
  ) {
    statement = statement.parent.parent;
  }
  const index =
    statement === null ? -1 : handler.body.body.findIndex((candidate) => candidate === statement);
  return index === -1 ? [] : handler.body.body.slice(0, index);
};

const hasStartedMatchingRequest = (
  command: EsTreeNode,
  handler: EsTreeNode,
  owner: SymbolDescriptor,
  isOwnedSetter: (call: EsTreeNode) => Reference["resolved"],
  setterCount: number,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(command, "CallExpression")) return false;
  const signal = stripParenExpression(command.arguments[0]);
  if (!isNodeOfType(signal, "MemberExpression")) return false;
  const controller = context.scopes.symbolFor(stripParenExpression(signal.object));
  if (!controller) return false;
  const earlier = getEarlierHandlerStatements(handler, command);
  const written = new Set<NonNullable<Reference["resolved"]>>();
  let install: EsTreeNode | null = null;
  for (const statement of earlier) {
    if (!isNodeOfType(statement, "ExpressionStatement")) continue;
    const expression = stripParenExpression(statement.expression);
    if (isNodeOfType(expression, "AssignmentExpression") && expression.operator === "=") {
      const target = stripParenExpression(expression.left);
      if (
        isNodeOfType(target, "MemberExpression") &&
        !target.computed &&
        getStaticPropertyName(target) === "current" &&
        context.scopes.symbolFor(stripParenExpression(target.object)) === owner
      ) {
        install =
          context.scopes.symbolFor(stripParenExpression(expression.right)) === controller
            ? expression
            : null;
      }
    }
    if (isNodeOfType(expression, "CallExpression")) {
      const setter = isOwnedSetter(expression);
      if (setter) written.add(setter);
    }
  }
  return Boolean(
    install &&
    written.size === setterCount &&
    retainsLiveController(command, handler, controller, owner, install, context.scopes),
  );
};

const isRenderedButton = (
  opening: EsTreeNode,
  component: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(opening.parent, "JSXElement") ||
    isInsideStaticallyUnreachableBranch(opening, { boundary: component })
  ) {
    return false;
  }
  let child = findTransparentExpressionRoot(opening.parent);
  for (let parent = child.parent; parent; parent = child.parent) {
    if (isNodeOfType(parent, "ReturnStatement")) {
      return (
        parent.argument === child &&
        findEnclosingFunction(parent) === component &&
        isNodeReachableWithinFunction(parent, context)
      );
    }
    const rendered =
      ((isNodeOfType(parent, "JSXElement") || isNodeOfType(parent, "JSXFragment")) &&
        parent.children.some((element) => element === child)) ||
      (isNodeOfType(parent, "JSXExpressionContainer") && parent.expression === child) ||
      (isNodeOfType(parent, "LogicalExpression") &&
        parent.operator === "&&" &&
        parent.right === child) ||
      (isNodeOfType(parent, "ConditionalExpression") &&
        (parent.consequent === child || parent.alternate === child));
    if (!rendered) return false;
    child = findTransparentExpressionRoot(parent);
  }
  return false;
};

interface IndependentRequestCleanupOptions {
  readonly analysis: ProgramAnalysis;
  readonly context: RuleContext;
  readonly effect: EsTreeNode;
  readonly resetSetterReferences: ReadonlyArray<Reference>;
  readonly isInitialStateWrite: (reference: Reference) => boolean;
}

export const hasIndependentRequestCleanup = ({
  analysis,
  context,
  effect,
  resetSetterReferences,
  isInitialStateWrite,
}: IndependentRequestCleanupOptions): boolean => {
  const component = findEnclosingFunction(effect);
  if (!isFunctionLike(component) || !isNodeOfType(component.body, "BlockStatement")) return false;
  if (
    !isNodeOfType(effect.parent, "ExpressionStatement") ||
    effect.parent.parent !== component.body ||
    !isReactApiCall(effect, "useEffect", context.scopes, { resolveNamedAliases: true })
  ) {
    return false;
  }
  const dependencies = getLiteralDependencySymbols(effect, context.scopes);
  if (!dependencies || dependencies.size < 2) return false;
  const isPropCallback = (value: EsTreeNode): boolean => {
    const expression = stripParenExpression(value);
    const reference = isNodeOfType(expression, "Identifier") && getRef(analysis, expression);
    return Boolean(reference && isProp(analysis, reference));
  };
  const ownedCleanupRefs = new Set<SymbolDescriptor>();

  for (const statement of component.body.body) {
    if (!isNodeOfType(statement, "ExpressionStatement")) continue;
    const sibling = stripParenExpression(statement.expression);
    if (
      sibling === effect ||
      !isReactApiCall(sibling, "useEffect", context.scopes, { resolveNamedAliases: true })
    )
      continue;
    const cleanupDependencies = getLiteralDependencySymbols(sibling, context.scopes);
    if (
      !cleanupDependencies ||
      cleanupDependencies.size === 0 ||
      cleanupDependencies.size >= dependencies.size ||
      [...cleanupDependencies].some((symbol) => !dependencies.has(symbol)) ||
      ![...dependencies].some(
        (symbol) =>
          !cleanupDependencies.has(symbol) &&
          symbol.references.some(({ identifier }) => isPropCallback(identifier)),
      )
    ) {
      continue;
    }
    const ref = getOwnedCleanupReference(sibling, context.scopes);
    if (ref) ownedCleanupRefs.add(ref);
  }
  if (ownedCleanupRefs.size === 0) return false;

  const resetSetters = new Set<NonNullable<Reference["resolved"]>>();
  for (const reference of resetSetterReferences) {
    const setter = resolveStateSetterReference(analysis, reference)?.resolved;
    if (!setter) return false;
    resetSetters.add(setter);
  }
  const isOwnedSetter = (call: EsTreeNode): Reference["resolved"] => {
    if (
      !isNodeOfType(call, "CallExpression") ||
      call.optional ||
      call.arguments.length !== 1 ||
      !isLiteralPayload(call.arguments[0])
    ) {
      return null;
    }
    const reference = getRef(analysis, stripParenExpression(call.callee));
    const setter = reference && resolveStateSetterReference(analysis, reference)?.resolved;
    return reference && setter && resetSetters.has(setter) && !isInitialStateWrite(reference)
      ? setter
      : null;
  };
  const handlers = new Set<EsTreeNode>();
  walkAst(component, (node) => {
    if (node !== component && isFunctionLike(node)) return false;
    if (
      !isNodeOfType(node, "JSXAttribute") ||
      getJsxAttributeName(node.name) !== "onClick" ||
      !isNodeOfType(node.value, "JSXExpressionContainer") ||
      !isNodeOfType(node.parent, "JSXOpeningElement") ||
      !isNodeOfType(node.parent.name, "JSXIdentifier") ||
      node.parent.name.name !== "button" ||
      node.parent.attributes
        .slice(node.parent.attributes.findIndex((attribute) => attribute === node) + 1)
        .some(
          (attribute) =>
            isNodeOfType(attribute, "JSXSpreadAttribute") ||
            getJsxAttributeName(attribute.name) === "onClick",
        ) ||
      !isRenderedButton(node.parent, component, context)
    ) {
      return;
    }
    const handler = resolveExactLocalFunction(node.value.expression, context.scopes);
    if (handler && findEnclosingFunction(handler) === component) handlers.add(handler);
  });
  for (const handler of handlers) {
    let matched = false;
    walkAst(handler, (node) => {
      if (matched || (node !== handler && isFunctionLike(node))) return false;
      if (
        !isNodeOfType(node, "CallExpression") ||
        !isPropCallback(node.callee) ||
        !isNodeReachableWithinFunction(node, context)
      ) {
        return;
      }
      const proof = getOwnedAbortSignalCommandProof({
        call: node,
        context,
        isParentCallbackExpression: isPropCallback,
        isAllowedInterveningCall: (call) => isOwnedSetter(call) !== null,
      });
      if (
        proof?.ownedRef &&
        ownedCleanupRefs.has(proof.ownedRef) &&
        hasStartedMatchingRequest(
          node,
          handler,
          proof.ownedRef,
          isOwnedSetter,
          resetSetters.size,
          context,
        )
      ) {
        matched = true;
      }
    });
    if (matched) return true;
  }
  return false;
};
