import { EFFECT_HOOK_NAMES } from "../../../constants/react.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getCalleeName } from "../../../utils/get-callee-name.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasDynamicScope } from "../../../utils/has-dynamic-scope.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isReactHookCall } from "../../../utils/is-react-hook-call.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const isEffectDependency = (identifier: EsTreeNode, scopes: RuleContext["scopes"]): boolean => {
  const dependencies = identifier.parent;
  const hook = dependencies?.parent;
  return (
    isNodeOfType(dependencies, "ArrayExpression") &&
    isNodeOfType(hook, "CallExpression") &&
    hook.arguments[1] === dependencies &&
    isReactHookCall(hook, EFFECT_HOOK_NAMES, scopes)
  );
};

const resolveEventReturnedByLocalGetter = (
  registrationReceiver: EsTreeNodeOfType<"MemberExpression">,
  releaseReceiver: EsTreeNodeOfType<"MemberExpression">,
  context: RuleContext,
): EsTreeNodeOfType<"Identifier"> | null => {
  const { scopes } = context;
  if (
    registrationReceiver.computed ||
    releaseReceiver.computed ||
    registrationReceiver.optional ||
    releaseReceiver.optional ||
    !isNodeOfType(registrationReceiver.property, "Identifier") ||
    !isNodeOfType(releaseReceiver.property, "Identifier") ||
    registrationReceiver.property.name !== releaseReceiver.property.name ||
    !isNodeOfType(registrationReceiver.object, "Identifier") ||
    !isNodeOfType(releaseReceiver.object, "Identifier")
  ) {
    return null;
  }

  const carrier = scopes.symbolFor(registrationReceiver.object);
  if (
    !carrier ||
    scopes.symbolFor(releaseReceiver.object) !== carrier ||
    !findEnclosingFunction(carrier.declarationNode) ||
    hasDynamicScope(scopes)
  ) {
    return null;
  }
  const initializer = getDirectConstInitializer(carrier);
  if (!isNodeOfType(initializer, "ObjectExpression") || initializer.properties.length !== 1) {
    return null;
  }
  const [getter] = initializer.properties;
  if (
    !isNodeOfType(getter, "Property") ||
    getter.kind !== "get" ||
    getter.computed ||
    getStaticPropertyKeyName(getter) !== registrationReceiver.property.name ||
    !hasCompleteSymbolReferences(carrier, scopes.rootScope.node, scopes) ||
    !carrier.references.every(
      ({ identifier, flag }) =>
        flag === "read" &&
        (identifier === registrationReceiver.object ||
          identifier === releaseReceiver.object ||
          isEffectDependency(identifier, scopes)),
    )
  ) {
    return null;
  }
  const returned = getSingleReturnExpression(getter.value);
  const value = returned && stripParenExpression(returned);
  return isNodeOfType(value, "Identifier") ? value : null;
};

export const isOwnedCesiumEventListenerPair = (
  registration: EsTreeNodeOfType<"CallExpression">,
  release: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const callee = stripParenExpression(registration.callee);
  const releaseCallee = stripParenExpression(release.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    !isNodeOfType(releaseCallee, "MemberExpression") ||
    registration.optional ||
    callee.optional ||
    release.optional ||
    releaseCallee.optional
  ) {
    return false;
  }
  const { scopes } = context;
  const receiver = stripParenExpression(callee.object);
  const releaseReceiver = stripParenExpression(releaseCallee.object);
  const borrowedIdentifier =
    isNodeOfType(receiver, "MemberExpression") && isNodeOfType(releaseReceiver, "MemberExpression")
      ? resolveEventReturnedByLocalGetter(receiver, releaseReceiver, context)
      : null;
  const event = borrowedIdentifier
    ? scopes.symbolFor(borrowedIdentifier)
    : isNodeOfType(receiver, "Identifier") && isNodeOfType(releaseReceiver, "Identifier")
      ? scopes.symbolFor(receiver)
      : null;
  const initializer = event?.initializer;
  if (
    event?.kind !== "const" ||
    (!borrowedIdentifier &&
      (!isNodeOfType(releaseReceiver, "Identifier") ||
        scopes.symbolFor(releaseReceiver) !== event)) ||
    !isNodeOfType(event.declarationNode, "VariableDeclarator") ||
    event.declarationNode.id !== event.bindingIdentifier ||
    !findEnclosingFunction(event.declarationNode) ||
    !isNodeOfType(initializer, "NewExpression") ||
    initializer.arguments.length !== 0 ||
    !isNodeOfType(initializer.callee, "Identifier")
  ) {
    return false;
  }
  const constructor = scopes.symbolFor(initializer.callee);
  const imported = resolveImportedApiReference(initializer.callee, scopes);
  if (
    constructor?.kind !== "import" ||
    imported?.source !== "cesium" ||
    imported.importedName !== "Event" ||
    !hasCompleteSymbolReferences(constructor, scopes.rootScope.node, scopes) ||
    !constructor.references.every(
      ({ identifier, flag }) =>
        flag === "read" &&
        isNodeOfType(identifier.parent, "NewExpression") &&
        identifier.parent.callee === identifier,
    )
  ) {
    return false;
  }
  const hasAnotherConstructorAccess = scopes.rootScope.symbols.some((symbol) => {
    if (symbol === constructor || symbol.kind !== "import") return false;
    const alternate = resolveImportedApiReference(symbol.bindingIdentifier, scopes);
    if (!alternate) return false;
    const alternateSource = alternate.source.replace(/\.js$/, "");
    if (alternateSource === "@cesium/engine/Source/Core/Event") {
      return alternate.importedName === "default" || alternate.isNamespace;
    }
    return (
      (alternate.source === "cesium" ||
        alternate.source === "@cesium/engine" ||
        alternateSource === "@cesium/engine/index") &&
      (alternate.importedName === "Event" ||
        alternate.importedName === "default" ||
        alternate.isNamespace)
    );
  });
  return (
    !hasAnotherConstructorAccess &&
    hasCompleteSymbolReferences(event, scopes.rootScope.node, scopes) &&
    event.references.every(({ identifier, flag }) => {
      const member = identifier.parent;
      const invocation = member?.parent;
      if (flag !== "read") return false;
      if (identifier === borrowedIdentifier || isEffectDependency(identifier, scopes)) {
        return true;
      }
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== identifier ||
        member.computed ||
        !isNodeOfType(invocation, "CallExpression") ||
        invocation.callee !== member
      ) {
        return false;
      }
      return (
        invocation === registration ||
        invocation === release ||
        getCalleeName(invocation) === "raiseEvent"
      );
    })
  );
};
