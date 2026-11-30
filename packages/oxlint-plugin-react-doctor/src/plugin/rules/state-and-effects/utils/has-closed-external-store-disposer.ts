import type { SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasClosedReactSetRuntime } from "../../../utils/has-closed-react-set-runtime.js";
import { hasClosedReturnedSetDisposer } from "../../../utils/has-closed-local-callable-listener-registration.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasAlternateInstalledReactProvider } from "../../../utils/has-alternate-installed-react-provider.js";
import { hasConfiguredReactHookOverride } from "../../../utils/has-configured-react-import-override.js";
import { isDirectNamedReactApiCall } from "../../../utils/is-direct-named-react-api-call.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const getSoleRead = (symbol: SymbolDescriptor, context: RuleContext): EsTreeNode | null => {
  const [reference] = symbol.references;
  return symbol.references.length === 1 &&
    reference?.flag === "read" &&
    hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
    ? reference.identifier
    : null;
};

const isOwnedStockStoreSubscription = (callback: EsTreeNode, context: RuleContext): boolean => {
  const callbackRoot = findTransparentExpressionRoot(callback);
  const memoCall = callbackRoot.parent;
  const declaration = memoCall?.parent;
  if (
    !isNodeOfType(memoCall, "CallExpression") ||
    memoCall.arguments[0] !== callbackRoot ||
    !isDirectNamedReactApiCall(memoCall, "useCallback", context.scopes) ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.id, "Identifier")
  ) {
    return false;
  }
  const binding = context.scopes.symbolFor(declaration.id);
  const reference = binding && getSoleRead(binding, context);
  if (!binding || getDirectConstInitializer(binding) !== memoCall || !reference) return false;
  const argument = findTransparentExpressionRoot(reference);
  const storeCall = argument.parent;
  return (
    isNodeOfType(storeCall, "CallExpression") &&
    storeCall.arguments[0] === argument &&
    findEnclosingFunction(storeCall) === findEnclosingFunction(callback) &&
    isDirectNamedReactApiCall(storeCall, "useSyncExternalStore", context.scopes)
  );
};

export const hasClosedExternalStoreDisposer = (
  callback: EsTreeNode,
  registration: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !context.filename ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    callback.params.length !== 1 ||
    !isNodeOfType(callback.params[0], "Identifier") ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2 ||
    !isNodeOfType(registration, "CallExpression") ||
    registration.optional ||
    registration.arguments.length !== 1 ||
    !isNodeOfType(registration.callee, "MemberExpression") ||
    registration.callee.computed ||
    registration.callee.optional ||
    getStaticPropertyKeyName(registration.callee) !== "subscribe" ||
    !isNodeOfType(registration.callee.object, "Identifier")
  ) {
    return false;
  }
  const [declaration, returned] = callback.body.body;
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  ) {
    return false;
  }
  const [disposer] = declaration.declarations;
  if (
    !disposer.init ||
    stripParenExpression(disposer.init) !== registration ||
    !isNodeOfType(disposer.id, "ObjectPattern") ||
    disposer.id.properties.length !== 1
  ) {
    return false;
  }
  const [property] = disposer.id.properties;
  if (
    !isNodeOfType(property, "Property") ||
    property.computed ||
    getStaticPropertyKeyName(property) !== "unsubscribe" ||
    !isNodeOfType(property.value, "Identifier")
  ) {
    return false;
  }
  const { scopes } = context;
  const disposerBinding = scopes.symbolFor(property.value);
  const notifyBinding = scopes.symbolFor(callback.params[0]);
  if (
    !disposerBinding ||
    scopes.symbolFor(stripParenExpression(returned.argument)) !== disposerBinding ||
    !notifyBinding ||
    getSoleRead(notifyBinding, context) !== stripParenExpression(registration.arguments[0])
  ) {
    return false;
  }
  const receiver = registration.callee.object;
  const owner = scopes.symbolFor(receiver);
  const initializer = owner && getDirectConstInitializer(owner);
  if (
    !owner ||
    !initializer ||
    !isNodeOfType(owner.declarationNode.parent?.parent, "Program") ||
    getSoleRead(owner, context) !== receiver ||
    !isOwnedStockStoreSubscription(callback, context)
  ) {
    return false;
  }
  const object = stripParenExpression(initializer);
  if (!isNodeOfType(object, "ObjectExpression") || object.properties.length !== 1) return false;
  const [member] = object.properties;
  return (
    isNodeOfType(member, "Property") &&
    member.kind === "init" &&
    !member.computed &&
    getStaticPropertyKeyName(member) === "subscribe" &&
    hasClosedReturnedSetDisposer(stripParenExpression(member.value), context) &&
    hasClosedReactSetRuntime(context) &&
    isNodeOfType(scopes.rootScope.node, "Program") &&
    !scopes.rootScope.node.body.some(
      (statement) =>
        isNodeOfType(statement, "ImportDeclaration") &&
        statement.importKind !== "type" &&
        statement.specifiers.some(
          (specifier) =>
            isNodeOfType(specifier, "ImportSpecifier") &&
            specifier.importKind !== "type" &&
            getImportedName(specifier)?.startsWith("__"),
        ),
    ) &&
    !hasConfiguredReactHookOverride(context.filename) &&
    !hasAlternateInstalledReactProvider(context.filename)
  );
};
