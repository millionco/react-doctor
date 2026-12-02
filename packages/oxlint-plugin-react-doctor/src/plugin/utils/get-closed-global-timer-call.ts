import {
  TIMER_CALLEE_NAMES_REQUIRING_CLEANUP,
  TIMER_CLEANUP_CALLEE_NAMES,
} from "../constants/dom.js";
import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getResolvedStaticPropertyName } from "./get-resolved-static-property-name.js";
import { getStaticObjectProperty } from "./get-static-object-property.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { getSymbolMutationInspector } from "./get-symbol-mutation-inspector.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPrimitiveLiteral } from "./is-primitive-literal.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const GLOBAL_TIMER_RECEIVER_NAMES = new Set(["globalThis", "global", "self", "window"]);
const OPAQUE_GLOBAL_TIMER_RECEIVER_NAMES = new Set([
  "frames",
  "top",
  "parent",
  "Window",
  "WindowProxy",
]);
const OPAQUE_TIMER_REALM_PROPERTY_NAMES = new Set([
  "contentWindow",
  "defaultView",
  "frames",
  "parent",
  "top",
]);
const NATIVE_TIMER_API_NAMES = new Set([
  ...TIMER_CALLEE_NAMES_REQUIRING_CLEANUP,
  ...TIMER_CLEANUP_CALLEE_NAMES,
]);

interface DirectGlobalTimerCall {
  readonly name: string;
  readonly realm: string;
}

const DEFINE_PROPERTY_METHODS = new Set(["defineProperty"]);
const closedGlobalTimerUsesByScope = new WeakMap<ScopeAnalysis, boolean>();

const getUnaliasedLocalObject = (node: EsTreeNode, scopes: ScopeAnalysis) => {
  const expression = stripParenExpression(node);
  if (!isNodeOfType(expression, "Identifier")) return null;
  const symbol = scopes.symbolFor(expression);
  if (
    !symbol ||
    symbol.references.length !== 1 ||
    symbol.references[0]?.identifier !== expression ||
    symbol.references[0]?.flag !== "read"
  ) {
    return null;
  }
  const initializer = getDirectConstInitializer(symbol);
  return isNodeOfType(initializer, "ObjectExpression") ? initializer : null;
};

const hasOpaqueTimerRealmAccess = (scopes: ScopeAnalysis): boolean => {
  const mutations = getSymbolMutationInspector(scopes);
  let hasOpaqueAccess = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasOpaqueAccess) return false;
    if (isNodeOfType(node, "CallExpression")) {
      const target = node.arguments[0];
      if (!target) return;
      const propertyNames = mutations.getMutationPropertyNames(target);
      const descriptor = node.arguments[2];
      if (
        propertyNames &&
        isNodeOfType(descriptor, "ObjectExpression") &&
        descriptor.properties.every(
          (property) =>
            isNodeOfType(property, "Property") && property.kind === "init" && !property.computed,
        ) &&
        mutations.isGlobalNamespaceMethod(node.callee, "Object", DEFINE_PROPERTY_METHODS) &&
        getUnaliasedLocalObject(target, scopes)
      ) {
        return;
      }
      hasOpaqueAccess =
        propertyNames === null ||
        (propertyNames !== undefined &&
          [...propertyNames].some(
            (name) => GLOBAL_TIMER_RECEIVER_NAMES.has(name) || NATIVE_TIMER_API_NAMES.has(name),
          ));
      return;
    }
    if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
      const property = getResolvedStaticPropertyName(node, scopes);
      if (property !== null && OPAQUE_TIMER_REALM_PROPERTY_NAMES.has(property))
        hasOpaqueAccess = true;
      return;
    }
    if (!isNodeOfType(node, "MemberExpression")) return;
    const propertyName = getResolvedStaticPropertyName(node, scopes);
    if (propertyName === null) return;
    if (OPAQUE_TIMER_REALM_PROPERTY_NAMES.has(propertyName)) {
      const initializer = getUnaliasedLocalObject(node.object, scopes);
      const property = initializer && getStaticObjectProperty(initializer, propertyName);
      hasOpaqueAccess = !(
        property?.kind === "init" &&
        isPrimitiveLiteral(property.value) &&
        !isWithinAssignmentTarget(node)
      );
      return;
    }
    if (NATIVE_TIMER_API_NAMES.has(propertyName) && isWithinAssignmentTarget(node)) {
      hasOpaqueAccess = true;
    }
  });
  return hasOpaqueAccess;
};

const hasOnlyDirectGlobalTimerUses = (scopes: ScopeAnalysis): boolean => {
  const pendingScopes = [scopes.rootScope];
  while (pendingScopes.length > 0) {
    const scope = pendingScopes.pop();
    if (!scope) break;
    if (scope.kind === "with") return false;
    for (const child of scope.children) pendingScopes.push(child);
    for (const { identifier, flag, resolvedSymbol } of scope.references) {
      if (!isNodeOfType(identifier, "Identifier")) continue;
      const expression = findTransparentExpressionRoot(identifier);
      if (
        (identifier.name === "eval" &&
          (!resolvedSymbol ||
            (isNodeOfType(expression.parent, "CallExpression") &&
              expression.parent.callee === expression))) ||
        (identifier.name === "Function" && !resolvedSymbol)
      ) {
        return false;
      }
      if (resolvedSymbol) continue;
      if (OPAQUE_GLOBAL_TIMER_RECEIVER_NAMES.has(identifier.name)) return false;
      if (identifier.name === "document") {
        const member = expression.parent;
        if (
          !isNodeOfType(member, "MemberExpression") ||
          member.object !== expression ||
          getResolvedStaticPropertyName(member, scopes) === null
        ) {
          return false;
        }
        continue;
      }
      let timerReference = expression;
      if (GLOBAL_TIMER_RECEIVER_NAMES.has(identifier.name)) {
        const member = expression.parent;
        if (
          !isNodeOfType(member, "MemberExpression") ||
          member.object !== expression ||
          !NATIVE_TIMER_API_NAMES.has(getStaticPropertyName(member) ?? "")
        ) {
          return false;
        }
        timerReference = findTransparentExpressionRoot(member);
      } else if (!NATIVE_TIMER_API_NAMES.has(identifier.name)) {
        continue;
      }
      if (
        flag !== "read" ||
        !isNodeOfType(timerReference.parent, "CallExpression") ||
        timerReference.parent.callee !== timerReference
      ) {
        return false;
      }
    }
  }
  return !hasOpaqueTimerRealmAccess(scopes);
};

export const getClosedGlobalTimerCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): DirectGlobalTimerCall | null => {
  if (call.optional) return null;
  const callee = stripParenExpression(call.callee);
  let name: string | null;
  let realm = "globalThis";
  if (isNodeOfType(callee, "MemberExpression")) {
    const receiver = stripParenExpression(callee.object);
    if (
      callee.optional ||
      !isNodeOfType(receiver, "Identifier") ||
      !GLOBAL_TIMER_RECEIVER_NAMES.has(receiver.name) ||
      !scopes.isGlobalReference(receiver)
    ) {
      return null;
    }
    name = getStaticPropertyName(callee);
    realm = receiver.name;
  } else if (isNodeOfType(callee, "Identifier") && scopes.isGlobalReference(callee)) {
    name = callee.name;
  } else {
    return null;
  }
  if (!name || !NATIVE_TIMER_API_NAMES.has(name)) return null;
  let hasClosedUses = closedGlobalTimerUsesByScope.get(scopes);
  if (hasClosedUses === undefined) {
    hasClosedUses = hasOnlyDirectGlobalTimerUses(scopes);
    closedGlobalTimerUsesByScope.set(scopes, hasClosedUses);
  }
  return hasClosedUses ? { name, realm } : null;
};
