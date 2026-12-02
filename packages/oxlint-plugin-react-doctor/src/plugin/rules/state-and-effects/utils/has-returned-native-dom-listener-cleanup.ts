import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectUnreassignedInitializer } from "../../../utils/get-direct-unreassigned-initializer.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { isWithinAssignmentTarget } from "../../../utils/is-within-assignment-target.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";

const DOM_LISTENER_RUNTIME_GLOBALS = new Set([
  "document",
  "window",
  "globalThis",
  "self",
  "global",
  "parent",
  "top",
  "frames",
  "EventTarget",
  "Window",
  "Document",
  "HTMLDocument",
  "Node",
  "Function",
  "eval",
  "require",
  "module",
  "exports",
]);

const hasClosedDomListenerRuntime = (
  registrationReceiver: EsTreeNode,
  cleanupReceiver: EsTreeNode,
  context: RuleContext,
): boolean => {
  let closed = true;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (!closed || node === registrationReceiver || node === cleanupReceiver) return false;
    const dependency =
      (isNodeOfType(node, "ImportDeclaration") && node.importKind !== "type") ||
      ((isNodeOfType(node, "ExportNamedDeclaration") ||
        isNodeOfType(node, "ExportAllDeclaration")) &&
        node.exportKind !== "type")
        ? node.source?.value
        : undefined;
    if (
      (dependency != null && dependency !== "react") ||
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ImportExpression") ||
      (isNodeOfType(node, "TSImportEqualsDeclaration") && node.importKind !== "type")
    ) {
      closed = false;
      return false;
    }
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const member = getStaticPropertyKeyName(node, { allowComputedString: true });
      if (
        member === null ||
        ((member === "addEventListener" || member === "removeEventListener") &&
          isWithinAssignmentTarget(node)) ||
        member === "__proto__" ||
        member === "prototype" ||
        member === "constructor" ||
        member === "__defineGetter__" ||
        member === "__defineSetter__"
      ) {
        closed = false;
        return false;
      }
    }
    if (isNodeOfType(node, "ImportDeclaration") && dependency === "react") {
      closed = node.specifiers.every(
        (specifier) =>
          isNodeOfType(specifier, "ImportSpecifier") && getImportedName(specifier) !== "default",
      );
    }
    if (
      isNodeOfType(node, "Identifier") &&
      (DOM_LISTENER_RUNTIME_GLOBALS.has(node.name) ||
        node.name === "Object" ||
        node.name === "Reflect") &&
      context.scopes.isGlobalReference(node)
    ) {
      closed = false;
      return false;
    }
  });
  return closed;
};

const getOnlyCleanupCall = (cleanup: EsTreeNode) => {
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator || cleanup.params.length) {
    return null;
  }
  if (!isNodeOfType(cleanup.body, "BlockStatement")) return stripParenExpression(cleanup.body);
  const [statement] = cleanup.body.body;
  return cleanup.body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
};

const isClosedLocalListenerHandler = (
  argument: EsTreeNode,
  component: EsTreeNode,
  context: RuleContext,
): boolean => {
  const expression = stripParenExpression(argument);
  const binding = isNodeOfType(expression, "Identifier")
    ? context.scopes.symbolFor(expression)
    : null;
  const initializer = binding?.kind === "const" ? getDirectUnreassignedInitializer(binding) : null;
  const handler = initializer ? stripParenExpression(initializer) : expression;
  if (!isNodeOfType(handler, "ArrowFunctionExpression") || handler.async || handler.params.length)
    return false;
  const body = handler.body;
  if (isNodeOfType(body, "BlockStatement") && body.body.length === 0) return true;
  const statement = isNodeOfType(body, "BlockStatement") ? body.body[0] : null;
  const update = isNodeOfType(body, "BlockStatement")
    ? body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
      ? stripParenExpression(statement.expression)
      : null
    : stripParenExpression(body);
  if (
    !isNodeOfType(update, "CallExpression") ||
    update.optional ||
    !isNodeOfType(update.callee, "Identifier") ||
    update.arguments.length !== 1 ||
    !isNodeOfType(update.arguments[0], "Literal") ||
    typeof update.arguments[0].value !== "boolean"
  )
    return false;
  const state = resolveReactUseStatePair(update.callee, context.scopes);
  return Boolean(
    state &&
    state.setterSymbol.kind === "const" &&
    state.setterSymbol.references.every(
      ({ identifier, flag }) => flag === "read" && !isWithinAssignmentTarget(identifier),
    ) &&
    findEnclosingFunction(state.declarator) === component &&
    isNodeOfType(state.declarator.init, "CallExpression") &&
    isReactApiCall(state.declarator.init, "useState", context.scopes, {
      allowGlobalReactNamespace: false,
      allowUnboundBareCalls: false,
    }),
  );
};

export const hasReturnedNativeDomListenerCleanup = (
  registration: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(registration) ||
    registration.async ||
    registration.generator ||
    registration.params.length ||
    !isNodeOfType(registration.body, "BlockStatement") ||
    registration.body.body.length !== 2
  ) {
    return false;
  }
  const [setup, returned] = registration.body.body;
  const add = isNodeOfType(setup, "ExpressionStatement")
    ? stripParenExpression(setup.expression)
    : null;
  const remove =
    isNodeOfType(returned, "ReturnStatement") && returned.argument
      ? getOnlyCleanupCall(stripParenExpression(returned.argument))
      : null;
  if (
    !isNodeOfType(add, "CallExpression") ||
    !isNodeOfType(remove, "CallExpression") ||
    add.optional ||
    remove.optional ||
    !isNodeOfType(add.callee, "MemberExpression") ||
    !isNodeOfType(remove.callee, "MemberExpression") ||
    add.callee.optional ||
    remove.callee.optional ||
    getStaticPropertyKeyName(add.callee) !== "addEventListener" ||
    getStaticPropertyKeyName(remove.callee) !== "removeEventListener"
  ) {
    return false;
  }
  const receiver = add.callee.object;
  const cleanupReceiver = remove.callee.object;
  const [event, handler, capture] = add.arguments;
  const [cleanupEvent, cleanupHandler, cleanupCapture] = remove.arguments;
  const captureValue = (value: EsTreeNode | undefined) =>
    value === undefined
      ? false
      : isNodeOfType(value, "Literal") && typeof value.value === "boolean"
        ? value.value
        : null;
  const component = findEnclosingFunction(registration);
  const listener = isNodeOfType(handler, "Identifier") ? context.scopes.symbolFor(handler) : null;
  return (
    isNodeOfType(receiver, "Identifier") &&
    (receiver.name === "window" || receiver.name === "document") &&
    context.scopes.isGlobalReference(receiver) &&
    isNodeOfType(cleanupReceiver, "Identifier") &&
    receiver.name === cleanupReceiver.name &&
    context.scopes.isGlobalReference(cleanupReceiver) &&
    add.arguments.length <= 3 &&
    remove.arguments.length <= 3 &&
    isNodeOfType(event, "Literal") &&
    typeof event.value === "string" &&
    isNodeOfType(cleanupEvent, "Literal") &&
    event.value === cleanupEvent.value &&
    captureValue(capture) !== null &&
    captureValue(capture) === captureValue(cleanupCapture) &&
    isNodeOfType(handler, "Identifier") &&
    listener?.kind === "const" &&
    isNodeOfType(cleanupHandler, "Identifier") &&
    context.scopes.symbolFor(cleanupHandler) === listener &&
    !!component &&
    isClosedLocalListenerHandler(handler, component, context) &&
    hasClosedDomListenerRuntime(receiver, cleanupReceiver, context)
  );
};
