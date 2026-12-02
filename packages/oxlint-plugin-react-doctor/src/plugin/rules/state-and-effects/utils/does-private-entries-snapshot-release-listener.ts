import { getSingleInlineArrowExpression } from "../../../utils/get-single-inline-arrow-expression.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getResolvedStaticPropertyName } from "../../../utils/get-resolved-static-property-name.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isProvenGlobalNamespaceReference } from "../../../utils/is-proven-global-namespace-reference.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isMemberProperty } from "../../../utils/is-member-property.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../../utils/rule-context.js";

const readNativeListenerEntryIteration = (
  expression: EsTreeNode | null | undefined,
  methodName: "addEventListener" | "removeEventListener",
  context: RuleContext,
) => {
  const iteration = expression && stripParenExpression(expression);
  if (!isNodeOfType(iteration, "CallExpression") || iteration.optional) return null;
  const iterationCallee = stripParenExpression(iteration.callee);
  const [iterateEntry] = iteration.arguments;
  if (
    !isMemberProperty(iterationCallee, "forEach") ||
    iterationCallee.computed ||
    iterationCallee.optional ||
    iteration.arguments.length !== 1 ||
    !isNodeOfType(iterateEntry, "ArrowFunctionExpression")
  ) {
    return null;
  }
  const [entry] = iterateEntry.params;
  if (
    iterateEntry.params.length !== 1 ||
    !isNodeOfType(entry, "ArrayPattern") ||
    entry.elements.length !== 2 ||
    !entry.elements.every((element) => isNodeOfType(element, "Identifier"))
  ) {
    return null;
  }
  const listenerExpression = getSingleInlineArrowExpression(iterateEntry);
  const listenerCall = listenerExpression && stripParenExpression(listenerExpression);
  if (
    !isNodeOfType(listenerCall, "CallExpression") ||
    listenerCall.optional ||
    listenerCall.arguments.length !== 2 ||
    !listenerCall.arguments.every((argument, index) => {
      const binding = entry.elements[index];
      const value = stripParenExpression(argument);
      return (
        isNodeOfType(binding, "Identifier") &&
        isNodeOfType(value, "Identifier") &&
        context.scopes.symbolFor(value)?.bindingIdentifier === binding
      );
    })
  ) {
    return null;
  }
  const listenerCallee = stripParenExpression(listenerCall.callee);
  if (
    !isMemberProperty(listenerCallee, methodName) ||
    listenerCallee.optional ||
    listenerCallee.computed
  ) {
    return null;
  }
  const receiver = stripParenExpression(listenerCallee.object);
  const collection = stripParenExpression(iterationCallee.object);
  if (
    !isNodeOfType(receiver, "Identifier") ||
    (receiver.name !== "document" && receiver.name !== "window") ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      receiver,
      receiver.name,
      context.scopes,
      methodName,
      true,
    )
  ) {
    return null;
  }
  return { listenerCall, receiver: receiver.name, collection };
};

const readObjectEntriesRecord = (expression: EsTreeNode, context: RuleContext) => {
  const entries = stripParenExpression(expression);
  if (!isNodeOfType(entries, "CallExpression") || entries.optional) return null;
  const callee = stripParenExpression(entries.callee);
  const [record] = entries.arguments;
  if (
    !record ||
    !isMemberProperty(callee, "entries") ||
    callee.optional ||
    callee.computed ||
    entries.arguments.length !== 1 ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      callee.object,
      "Object",
      context.scopes,
      "entries",
      true,
    )
  ) {
    return null;
  }
  return stripParenExpression(record);
};

const isDirectLocalListenerFunction = (expression: EsTreeNode, context: RuleContext): boolean => {
  const value = stripParenExpression(expression);
  if (isFunctionLike(value)) return true;
  if (!isNodeOfType(value, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(value);
  if (!symbol) return false;
  if (symbol.kind === "function") {
    return isFunctionLike(symbol.declarationNode) && isSymbolReadOnly(symbol);
  }
  const initializer = getDirectConstInitializer(symbol);
  return initializer !== null && isFunctionLike(stripParenExpression(initializer));
};

const prototypeAccessByProgram = new WeakMap<EsTreeNode, boolean>();
const PROTOTYPE_ACCESS_NAMES = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "getPrototypeOf",
  "setPrototypeOf",
  "getOwnPropertyDescriptor",
  "getOwnPropertyDescriptors",
  "__lookupGetter__",
  "__lookupSetter__",
  "__defineGetter__",
  "__defineSetter__",
]);

const hasUnresolvedPrototypeAccess = (context: RuleContext): boolean => {
  const program = context.scopes.rootScope.node;
  const cached = prototypeAccessByProgram.get(program);
  if (cached !== undefined) return cached;
  // The two traversals depend on stock array iteration and native listener methods.
  // A prototype alias can invalidate either contract despite the private snapshot.
  let found = false;
  walkAst(program, (node) => {
    if (found) return false;
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const name = getResolvedStaticPropertyName(node, context.scopes, {
        allowConstNumericLiteral: true,
        stringifyNonStringLiterals: true,
      });
      found = name === null || PROTOTYPE_ACCESS_NAMES.has(name);
    }
    found ||= isProvenGlobalNamespaceReference(node, "Reflect", context.scopes);
    if (isNodeOfType(node, "Identifier") && (node.name === "eval" || node.name === "Function")) {
      found ||= context.scopes.isGlobalReference(node);
    }
  });
  prototypeAccessByProgram.set(program, found);
  return found;
};

export const doesPrivateEntriesSnapshotReleaseListener = (
  callback: EsTreeNode,
  registrationCall: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(callback) || !isNodeOfType(callback.body, "BlockStatement")) return false;
  const cleanupReturn = callback.body.body.at(-1);
  const setup = callback.body.body.at(-2);
  if (
    !isNodeOfType(cleanupReturn, "ReturnStatement") ||
    !isNodeOfType(cleanupReturn.argument, "ArrowFunctionExpression") ||
    cleanupReturn.argument.params.length !== 0 ||
    !isNodeOfType(setup, "ExpressionStatement")
  ) {
    return false;
  }
  const registration = readNativeListenerEntryIteration(
    setup.expression,
    "addEventListener",
    context,
  );
  if (registration?.listenerCall !== registrationCall) return false;
  const cleanup = readNativeListenerEntryIteration(
    getSingleInlineArrowExpression(cleanupReturn.argument),
    "removeEventListener",
    context,
  );
  if (!cleanup || cleanup.receiver !== registration.receiver) return false;
  const setupRecord = readObjectEntriesRecord(registration.collection, context);
  const cleanupRecord = readObjectEntriesRecord(cleanup.collection, context);
  const sharedSnapshot = setupRecord === null && cleanupRecord === null;
  const setupBinding = sharedSnapshot ? registration.collection : setupRecord;
  const cleanupBinding = sharedSnapshot ? cleanup.collection : cleanupRecord;
  if (!isNodeOfType(setupBinding, "Identifier") || !isNodeOfType(cleanupBinding, "Identifier")) {
    return false;
  }
  const collection = context.scopes.symbolFor(setupBinding);
  const program = context.scopes.rootScope.node;
  if (
    !collection ||
    context.scopes.symbolFor(cleanupBinding) !== collection ||
    findEnclosingFunction(collection.declarationNode) !== callback ||
    collection.references.length !== 2 ||
    !collection.references.every(
      (reference) =>
        reference.flag === "read" &&
        (reference.identifier === setupBinding || reference.identifier === cleanupBinding),
    )
  ) {
    return false;
  }
  const initializer = getDirectConstInitializer(collection);
  if (!initializer) return false;
  // Re-enumeration must see the same own listeners. The two entry reads above
  // are the only uses of the private literal, so nothing can change its entries.
  const record = sharedSnapshot
    ? readObjectEntriesRecord(initializer, context)
    : stripParenExpression(initializer);
  // An invalid listener in a later entry can interrupt setup before it returns cleanup.
  return (
    isNodeOfType(record, "ObjectExpression") &&
    record.properties.every(
      (property) =>
        isNodeOfType(property, "Property") &&
        property.kind === "init" &&
        !property.computed &&
        getStaticPropertyKeyName(property) !== "__proto__" &&
        isDirectLocalListenerFunction(property.value, context),
    ) &&
    hasCompleteSymbolReferences(collection, program, context.scopes) &&
    !hasUnresolvedPrototypeAccess(context)
  );
};
