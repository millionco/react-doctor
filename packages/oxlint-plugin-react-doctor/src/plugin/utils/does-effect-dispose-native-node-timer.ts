import { isAbsolute } from "node:path";
import { TIMER_CALLEE_NAMES_REQUIRING_CLEANUP } from "../constants/dom.js";
import { EFFECT_HOOK_NAMES } from "../constants/react.js";
import { comparePackageVersions } from "./compare-package-versions.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getImportDeclarationForSymbol } from "./get-import-declaration-for-symbol.js";
import { getImportedName } from "./get-imported-name.js";
import { getValueImportSource } from "./get-value-import-declaration.js";
import { hasConfiguredReactImportOverride } from "./has-configured-react-import-override.js";
import { getSingleReturnExpression } from "./get-single-return-expression.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { parsePackageVersion } from "./parse-package-version.js";
import { readNearestPackageManifest } from "./read-nearest-package-manifest.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";
import type { RuleContext } from "./rule-context.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

// Timeout disposal was introduced on the Node 20 line and backported to Node 18.
// An open range starting on the backport can also select unsupported Node versions.
const MINIMUM_NODE_TIMER_DISPOSAL_VERSION = { major: 20, minor: 5, patch: 0, isPrerelease: false };
const NODE_TIMER_DISPOSAL_BACKPORT = { major: 18, minor: 18, patch: 0, isPrerelease: false };
const NODE_TIMER_DISPOSAL_RANGE_BRANCH =
  /^(>=|\^|~)?\s*(\d+(?:\.\d+){0,2})(?:\s+<(\d+(?:\.0){0,2}))?$/;

const declaresNodeTimerDisposalSupport = (filename: string | undefined): boolean => {
  if (!filename || !isAbsolute(filename)) return false;
  const range = readNearestPackageManifest(filename)?.engines?.node;
  if (typeof range !== "string") return false;
  return range.split("||").every((branch) => {
    const match = NODE_TIMER_DISPOSAL_RANGE_BRANCH.exec(branch.trim());
    if (!match || !match[2]) return false;
    const [, operator, lowerBound, upperBound] = match;
    if (upperBound && operator !== ">=") return false;
    const version = parsePackageVersion(lowerBound);
    if (!version || ![version.major, version.minor, version.patch].every(Number.isSafeInteger)) {
      return false;
    }
    const upperMajor = upperBound === undefined ? null : Number(upperBound.split(".")[0]);
    if (upperMajor !== null && (!Number.isSafeInteger(upperMajor) || upperMajor <= version.major)) {
      return false;
    }
    if (comparePackageVersions(version, MINIMUM_NODE_TIMER_DISPOSAL_VERSION) >= 0) return true;
    return (
      version.major === NODE_TIMER_DISPOSAL_BACKPORT.major &&
      comparePackageVersions(version, NODE_TIMER_DISPOSAL_BACKPORT) >= 0 &&
      (operator !== ">=" || upperMajor === NODE_TIMER_DISPOSAL_BACKPORT.major + 1)
    );
  });
};

const isOwnedByNamedReactEffect = (callback: EsTreeNode, context: RuleContext): boolean => {
  const callbackRoot = findTransparentExpressionRoot(callback);
  const call = callbackRoot.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments[0] !== callbackRoot
  ) {
    return false;
  }
  const callee = stripParenExpression(call.callee);
  if (!isNodeOfType(callee, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(callee);
  if (!symbol || getValueImportSource(symbol) !== "react") return false;
  const importedName = getImportedName(symbol.declarationNode);
  return importedName !== undefined && EFFECT_HOOK_NAMES.has(importedName);
};

const OPAQUE_TIMER_ENVIRONMENT_NAMES = new Set([
  "React",
  "jest",
  "vi",
  "globalThis",
  "global",
  "window",
  "self",
  "document",
  "process",
  "module",
  "require",
  "Object",
  "Reflect",
  "Proxy",
  "eval",
  "Function",
]);
const OPAQUE_TIMER_PROPERTY_NAMES = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "defaultView",
]);

const hasClosedNodeTimerEnvironment = (
  importDeclaration: EsTreeNode,
  disposer: EsTreeNode,
  symbolIdentifier: EsTreeNode,
  context: RuleContext,
): boolean => {
  let hasOpaqueAccess = false;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (hasOpaqueAccess || node === importDeclaration) return false;
    if (isNodeOfType(node, "ImportDeclaration")) {
      if (
        node.importKind !== "type" &&
        (node.source.value !== "react" ||
          node.specifiers.length === 0 ||
          node.specifiers.some((specifier) => {
            const name = getImportedName(specifier);
            return name === undefined || name === "default";
          }))
      ) {
        hasOpaqueAccess = true;
      }
      return false;
    }
    if (
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ExportAllDeclaration") ||
      (isNodeOfType(node, "ExportNamedDeclaration") && node.source)
    ) {
      hasOpaqueAccess = true;
      return false;
    }
    if (isNodeOfType(node, "Identifier") && context.scopes.referenceFor(node)) {
      if (
        OPAQUE_TIMER_ENVIRONMENT_NAMES.has(node.name) ||
        (node.name === "Symbol" && node !== symbolIdentifier) ||
        (TIMER_CALLEE_NAMES_REQUIRING_CLEANUP.has(node.name) &&
          context.scopes.isGlobalReference(node))
      ) {
        hasOpaqueAccess = true;
      }
      return;
    }
    if (isNodeOfType(node, "MemberExpression") && node !== disposer) {
      const propertyName = getStaticPropertyName(node);
      if (
        propertyName === null ||
        OPAQUE_TIMER_PROPERTY_NAMES.has(propertyName) ||
        TIMER_CALLEE_NAMES_REQUIRING_CLEANUP.has(propertyName)
      ) {
        hasOpaqueAccess = true;
      }
    }
  });
  return !hasOpaqueAccess;
};

export const doesEffectDisposeNativeNodeTimer = (
  effectCallback: EsTreeNode,
  registration: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(effectCallback) ||
    effectCallback.async ||
    effectCallback.generator ||
    effectCallback.params.length !== 0 ||
    !isNodeOfType(effectCallback.body, "BlockStatement") ||
    effectCallback.body.body.length !== 2 ||
    registration.optional ||
    registration.arguments.length !== 2
  ) {
    return false;
  }
  const [scheduleCallback, delay] = registration.arguments;
  if (
    !scheduleCallback ||
    !isNodeOfType(stripParenExpression(scheduleCallback), "ArrowFunctionExpression") ||
    isNodeOfType(delay, "SpreadElement")
  ) {
    return false;
  }
  const [allocation, cleanupReturn] = effectCallback.body.body;
  if (
    !isNodeOfType(allocation, "VariableDeclaration") ||
    allocation.kind !== "const" ||
    allocation.declarations.length !== 1 ||
    !isNodeOfType(cleanupReturn, "ReturnStatement") ||
    !cleanupReturn.argument
  ) {
    return false;
  }
  const [handle] = allocation.declarations;
  if (!handle || handle.init !== registration || !isNodeOfType(handle.id, "Identifier"))
    return false;
  const cleanup = stripParenExpression(cleanupReturn.argument);
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator || cleanup.params.length) {
    return false;
  }
  const cleanupStatement =
    isNodeOfType(cleanup.body, "BlockStatement") && cleanup.body.body.length === 1
      ? cleanup.body.body[0]
      : null;
  const cleanupExpression = isNodeOfType(cleanupStatement, "ExpressionStatement")
    ? cleanupStatement.expression
    : getSingleReturnExpression(cleanup);
  if (!cleanupExpression) return false;
  const cleanupCall = stripParenExpression(cleanupExpression);
  if (
    !isNodeOfType(cleanupCall, "CallExpression") ||
    cleanupCall.optional ||
    cleanupCall.arguments.length
  ) {
    return false;
  }
  const disposer = stripParenExpression(cleanupCall.callee);
  if (!isNodeOfType(disposer, "MemberExpression") || !disposer.computed || disposer.optional) {
    return false;
  }
  const receiver = stripParenExpression(disposer.object);
  const key = stripParenExpression(disposer.property);
  if (
    !isNodeOfType(receiver, "Identifier") ||
    !isNodeOfType(key, "MemberExpression") ||
    key.optional ||
    getStaticPropertyName(key) !== "dispose"
  ) {
    return false;
  }
  const handleSymbol = context.scopes.symbolFor(receiver);
  if (
    handleSymbol?.bindingIdentifier !== handle.id ||
    handleSymbol.references.length !== 1 ||
    handleSymbol.references[0]?.identifier !== receiver
  ) {
    return false;
  }
  const symbolIdentifier = stripParenExpression(key.object);
  if (
    !isNodeOfType(symbolIdentifier, "Identifier") ||
    symbolIdentifier.name !== "Symbol" ||
    !context.scopes.isGlobalReference(symbolIdentifier)
  ) {
    return false;
  }
  const factory = stripParenExpression(registration.callee);
  if (!isNodeOfType(factory, "Identifier")) return false;
  const factorySymbol = context.scopes.symbolFor(factory);
  if (
    !factorySymbol ||
    !isNodeOfType(factorySymbol.declarationNode, "ImportSpecifier") ||
    factorySymbol.references.length !== 1 ||
    factorySymbol.references[0]?.identifier !== factory
  ) {
    return false;
  }
  const imported = resolveImportedApiReference(factory, context.scopes);
  const importDeclaration = getImportDeclarationForSymbol(factorySymbol);
  return Boolean(
    imported?.source === "node:timers" &&
    imported.importedName === factory.name &&
    TIMER_CALLEE_NAMES_REQUIRING_CLEANUP.has(factory.name) &&
    importDeclaration?.specifiers.length === 1 &&
    isOwnedByNamedReactEffect(effectCallback, context) &&
    hasClosedNodeTimerEnvironment(importDeclaration, disposer, symbolIdentifier, context) &&
    declaresNodeTimerDisposalSupport(context.filename) &&
    !hasConfiguredReactImportOverride(context.filename, "node:timers"),
  );
};
