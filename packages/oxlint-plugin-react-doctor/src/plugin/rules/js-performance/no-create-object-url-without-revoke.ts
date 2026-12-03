import { resolveReactRefSymbol } from "../../utils/react-ref-origin.js";
import { resolveDetachedDownloadClick } from "./resolve-detached-download-click.js";
import { isInClosedBooleanCallbackDeadBranch } from "../../utils/is-in-closed-boolean-callback-dead-branch.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { getEffectCallback } from "../../utils/get-effect-callback.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { doNodesCoverEveryPathAfterNode } from "../../utils/do-nodes-cover-every-path-after-node.js";
import { defineRule } from "../../utils/define-rule.js";
import { FUNCTION_LIKE_TYPES } from "../../constants/js.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { resolveStaticLocalCallFunction } from "../../utils/get-order-independent-local-function.js";
import { getStaticObjectPropertyValue } from "../../utils/get-static-object-property-value.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { getValueImportSource } from "../../utils/get-value-import-declaration.js";
import { isAstNode } from "../../utils/is-ast-node.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { isNodeReachableWithinFunction } from "../../utils/is-node-reachable-within-function.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import {
  isProvenGlobalNamespaceReference,
  isProvenGlobalObjectReference,
} from "../../utils/is-proven-global-namespace-reference.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isSetterIdentifier } from "../../utils/is-setter-identifier.js";
import { resolveReactUseStatePair } from "../../utils/resolve-react-use-state-pair.js";
import { statementAlwaysExits } from "../../utils/statement-always-exits.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { RuleContext } from "../../utils/rule-context.js";

const ESCAPE_ASSIGNMENT_TARGET_PROPERTIES = new Set(["href", "src", "current"]);

const MESSAGE =
  "`URL.createObjectURL(...)` pins the underlying Blob/File in memory, and this produced URL is not provably revoked. Store the URL and pass that same value to `URL.revokeObjectURL` once you're done so the Blob can be freed.";

const isUrlMethodCall = (
  node: EsTreeNodeOfType<"CallExpression">,
  methodName: string,
  scopes: ScopeAnalysis,
  considerNamespaceEscapes = false,
): boolean => {
  const callee = stripParenExpression(node.callee);
  return (
    isNodeOfType(callee, "MemberExpression") &&
    getStaticPropertyName(callee) === methodName &&
    isProvenUnmodifiedGlobalNamespaceReference(
      callee.object,
      "URL",
      scopes,
      methodName,
      considerNamespaceEscapes,
    )
  );
};

const CACHE_STORE_METHOD_NAMES = new Set(["add", "set"]);
const CACHE_EVICTION_METHOD_NAMES = new Set(["clear", "delete"]);
const LOOP_STATEMENT_TYPES = new Set([
  "DoWhileStatement",
  "ForInStatement",
  "ForOfStatement",
  "ForStatement",
  "WhileStatement",
]);

interface ModuleScopeCache {
  readonly kind: "map" | "set";
  readonly symbolId: number;
}

interface CacheRetention {
  readonly kind: "map-key" | "map-value" | "set-element";
  readonly propertyPath: readonly string[];
}

interface ProducedValueBinding {
  readonly acquiredAt: number;
  readonly binding: EsTreeNode;
}

interface BindingPathAlias {
  readonly binding: EsTreeNode;
  readonly propertyPath: readonly string[];
}

const getModuleScopeCache = (node: EsTreeNode, scopes: ScopeAnalysis): ModuleScopeCache | null => {
  let cacheReference = stripParenExpression(node);
  const visitedSymbolIds = new Set<number>();
  let symbol = isNodeOfType(cacheReference, "Identifier") ? scopes.symbolFor(cacheReference) : null;
  while (
    symbol?.initializer &&
    symbol.kind === "const" &&
    isNodeOfType(stripParenExpression(symbol.initializer), "Identifier") &&
    !visitedSymbolIds.has(symbol.id)
  ) {
    visitedSymbolIds.add(symbol.id);
    cacheReference = stripParenExpression(symbol.initializer);
    symbol = scopes.symbolFor(cacheReference);
  }
  if (
    !symbol ||
    symbol.kind !== "const" ||
    symbol.scope.kind !== "module" ||
    !/cache/i.test(symbol.name)
  ) {
    return null;
  }
  const initializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
  if (!initializer || !isNodeOfType(initializer, "NewExpression")) return null;
  if (isProvenGlobalNamespaceReference(initializer.callee, "Map", scopes)) {
    return { kind: "map", symbolId: symbol.id };
  }
  if (isProvenGlobalNamespaceReference(initializer.callee, "Set", scopes)) {
    return { kind: "set", symbolId: symbol.id };
  }
  return null;
};

const getModuleScopeCacheSymbolId = (node: EsTreeNode, scopes: ScopeAnalysis): number | null =>
  getModuleScopeCache(node, scopes)?.symbolId ?? null;

const identifierResolvesToSymbolId = (
  expression: EsTreeNode,
  symbolId: number,
  scopes: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const candidate = stripParenExpression(expression);
  if (!isNodeOfType(candidate, "Identifier")) return false;
  const symbol = scopes.symbolFor(candidate);
  if (!symbol) return false;
  if (symbol.id === symbolId) return true;
  if (symbol.kind !== "const" || !symbol.initializer || visitedSymbolIds.has(symbol.id)) {
    return false;
  }
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  return identifierResolvesToSymbolId(symbol.initializer, symbolId, scopes, nextVisitedSymbolIds);
};

const isModuleScopeCacheReference = (node: EsTreeNode, scopes: ScopeAnalysis): boolean =>
  getModuleScopeCacheSymbolId(node, scopes) !== null;

const expressionRetainsCandidate = (
  container: EsTreeNode,
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const storedExpression = stripParenExpression(container);
  const candidateExpression = stripParenExpression(expression);
  if (storedExpression === candidateExpression) return true;
  if (
    isNodeOfType(storedExpression, "Literal") &&
    isNodeOfType(candidateExpression, "Literal") &&
    storedExpression.value === candidateExpression.value
  ) {
    return true;
  }
  if (
    isNodeOfType(candidateExpression, "Identifier") &&
    isNodeOfType(storedExpression, "Identifier") &&
    (() => {
      const candidateSymbol = scopes.symbolFor(candidateExpression);
      const storedSymbol = scopes.symbolFor(storedExpression);
      return Boolean(
        (candidateSymbol &&
          identifierResolvesToSymbolId(storedExpression, candidateSymbol.id, scopes)) ||
        (storedSymbol &&
          identifierResolvesToSymbolId(candidateExpression, storedSymbol.id, scopes)),
      );
    })()
  ) {
    return true;
  }
  if (isNodeOfType(storedExpression, "ArrayExpression")) {
    return storedExpression.elements.some((element) => {
      if (!element) return false;
      return expressionRetainsCandidate(
        isNodeOfType(element, "SpreadElement") ? element.argument : element,
        candidateExpression,
        scopes,
      );
    });
  }
  if (!isNodeOfType(storedExpression, "ObjectExpression")) return false;
  return storedExpression.properties.some((property) => {
    if (isNodeOfType(property, "SpreadElement")) {
      return expressionRetainsCandidate(property.argument, candidateExpression, scopes);
    }
    return (
      isNodeOfType(property, "Property") &&
      expressionRetainsCandidate(property.value, candidateExpression, scopes)
    );
  });
};

const expressionsReferToSameValue = (
  firstExpression: EsTreeNode,
  secondExpression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const firstCandidate = stripParenExpression(firstExpression);
  const secondCandidate = stripParenExpression(secondExpression);
  if (firstCandidate === secondCandidate) return true;
  if (
    isNodeOfType(firstCandidate, "Literal") &&
    isNodeOfType(secondCandidate, "Literal") &&
    firstCandidate.value === secondCandidate.value
  ) {
    return true;
  }
  if (!isNodeOfType(firstCandidate, "Identifier") || !isNodeOfType(secondCandidate, "Identifier")) {
    return false;
  }
  const firstSymbol = scopes.symbolFor(firstCandidate);
  const secondSymbol = scopes.symbolFor(secondCandidate);
  return Boolean(
    (firstSymbol && identifierResolvesToSymbolId(secondCandidate, firstSymbol.id, scopes)) ||
    (secondSymbol && identifierResolvesToSymbolId(firstCandidate, secondSymbol.id, scopes)),
  );
};

const findRetainedPropertyPath = (
  container: EsTreeNode,
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): readonly string[] | null => {
  const candidate = stripParenExpression(container);
  if (expressionsReferToSameValue(candidate, expression, scopes)) return [];
  if (!isNodeOfType(candidate, "ObjectExpression")) return null;
  for (const property of candidate.properties) {
    if (!isNodeOfType(property, "Property")) continue;
    const propertyName = getStaticPropertyKeyName(property, { allowComputedString: true });
    if (!propertyName) continue;
    const nestedPath = findRetainedPropertyPath(property.value, expression, scopes);
    if (nestedPath) return [propertyName, ...nestedPath];
  }
  return null;
};

const getCacheRetention = (
  store: EsTreeNodeOfType<"CallExpression">,
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): CacheRetention | null => {
  const callee = stripParenExpression(store.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return null;
  const cache = getModuleScopeCache(callee.object, scopes);
  if (!cache) return null;
  const methodName = getStaticPropertyName(callee);
  if (cache.kind === "set" && methodName === "add") {
    const element = store.arguments[0];
    return isAstNode(element) && expressionRetainsCandidate(element, expression, scopes)
      ? { kind: "set-element", propertyPath: [] }
      : null;
  }
  if (cache.kind !== "map" || methodName !== "set") return null;
  const key = store.arguments[0];
  if (isAstNode(key) && expressionRetainsCandidate(key, expression, scopes)) {
    return { kind: "map-key", propertyPath: [] };
  }
  const value = store.arguments[1];
  if (!isAstNode(value)) return null;
  const propertyPath = findRetainedPropertyPath(value, expression, scopes);
  return propertyPath ? { kind: "map-value", propertyPath } : null;
};

const isCacheStoreOfExpression = (
  call: EsTreeNodeOfType<"CallExpression">,
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(call.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const storeMethodName = getStaticPropertyName(callee);
  if (
    !storeMethodName ||
    !CACHE_STORE_METHOD_NAMES.has(storeMethodName) ||
    !isModuleScopeCacheReference(callee.object, scopes)
  ) {
    return false;
  }
  return call.arguments.some(
    (argument) => isAstNode(argument) && expressionRetainsCandidate(argument, expression, scopes),
  );
};

const isRevokeOfExpression = (
  call: EsTreeNodeOfType<"CallExpression">,
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const revokedUrl = call.arguments[0];
  return (
    isUrlMethodCall(call, "revokeObjectURL", scopes) &&
    isAstNode(revokedUrl) &&
    expressionRetainsCandidate(revokedUrl, expression, scopes)
  );
};

const isRevokeOfProducedBinding = (
  call: EsTreeNodeOfType<"CallExpression">,
  binding: EsTreeNode,
  scopes: ScopeAnalysis,
  considerNamespaceEscapes = false,
): boolean => {
  const revokedUrl = call.arguments[0];
  if (
    !isUrlMethodCall(call, "revokeObjectURL", scopes, considerNamespaceEscapes) ||
    !isAstNode(revokedUrl)
  ) {
    return false;
  }
  const revokedCandidate = stripParenExpression(revokedUrl);
  const bindingCandidate = stripParenExpression(binding);
  if (revokedCandidate === bindingCandidate) return true;
  if (
    !isNodeOfType(revokedCandidate, "Identifier") ||
    !isNodeOfType(bindingCandidate, "Identifier")
  ) {
    return false;
  }
  const revokedSymbol = scopes.symbolFor(revokedCandidate);
  const bindingSymbol = scopes.symbolFor(bindingCandidate);
  return Boolean(revokedSymbol && bindingSymbol && revokedSymbol.id === bindingSymbol.id);
};

const isNamedReactValueCall = (
  node: EsTreeNode | null | undefined,
  name: string,
  scopes: ScopeAnalysis,
): node is EsTreeNodeOfType<"CallExpression"> => {
  if (!isNodeOfType(node, "CallExpression") || node.optional) return false;
  const callee = stripParenExpression(node.callee);
  if (!isNodeOfType(callee, "Identifier")) return false;
  const binding = scopes.symbolFor(callee);
  return Boolean(
    binding &&
    isNodeOfType(binding.declarationNode, "ImportSpecifier") &&
    getValueImportSource(binding) === "react" &&
    getImportedName(binding.declarationNode) === name,
  );
};

const isDirectUrlCleanupSetup = (
  call: EsTreeNodeOfType<"CallExpression">,
  binding: SymbolDescriptor,
  createCall: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const cleanup = findEnclosingFunction(call);
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator || cleanup.params.length > 0) {
    return false;
  }
  const body = cleanup.body;
  if (isNodeOfType(body, "BlockStatement")) {
    const [statement] = body.body;
    if (
      body.body.length !== 1 ||
      !isNodeOfType(statement, "ExpressionStatement") ||
      stripParenExpression(statement.expression) !== call
    ) {
      return false;
    }
  } else if (!body || stripParenExpression(body) !== call) {
    return false;
  }

  const cleanupReturn = findTransparentExpressionRoot(cleanup).parent;
  if (!isNodeOfType(cleanupReturn, "ReturnStatement")) return false;
  const effect = findEnclosingFunction(cleanupReturn);
  if (!isFunctionLike(effect) || effect.async || effect.generator) return false;
  const setup = effect.body;
  if (!isNodeOfType(setup, "BlockStatement") || cleanupReturn.parent !== setup) return false;
  const effectRoot = findTransparentExpressionRoot(effect);
  const effectCall = effectRoot.parent;
  if (
    !isNamedReactValueCall(effectCall, "useEffect", scopes) ||
    effectCall.arguments[0] !== effectRoot
  ) {
    return false;
  }

  const declaration = binding.declarationNode;
  if (!isNodeOfType(declaration, "VariableDeclarator") || !declaration.init) return false;
  const allocation = declaration.parent;
  if (
    !isNodeOfType(allocation, "VariableDeclaration") ||
    allocation.declarations.length !== 1 ||
    allocation.parent !== setup ||
    setup.body.some(
      (statement) =>
        isNodeOfType(statement, "VariableDeclaration") &&
        (statement.kind === "using" || statement.kind === "await using"),
    )
  ) {
    return false;
  }
  const initializer = stripParenExpression(declaration.init);
  if (
    initializer !== createCall &&
    !(
      isNodeOfType(initializer, "LogicalExpression") &&
      initializer.operator === "&&" &&
      stripParenExpression(initializer.right) === createCall
    ) &&
    !(
      isNodeOfType(initializer, "ConditionalExpression") &&
      (stripParenExpression(initializer.consequent) === createCall ||
        stripParenExpression(initializer.alternate) === createCall)
    )
  ) {
    return false;
  }

  const allocationIndex = setup.body.findIndex((statement) => statement === allocation);
  const returnIndex = setup.body.findIndex((statement) => statement === cleanupReturn);
  return (
    allocationIndex >= 0 &&
    returnIndex > allocationIndex &&
    setup.body.slice(allocationIndex + 1, returnIndex).every((statement) => {
      if (!isNodeOfType(statement, "ExpressionStatement")) return false;
      const update = stripParenExpression(statement.expression);
      if (
        !isNodeOfType(update, "CallExpression") ||
        update.optional ||
        update.arguments.length !== 1
      ) {
        return false;
      }
      const value = stripParenExpression(update.arguments[0]);
      const setter = stripParenExpression(update.callee);
      if (
        !isNodeOfType(value, "Identifier") ||
        scopes.symbolFor(value)?.id !== binding.id ||
        !isNodeOfType(setter, "Identifier")
      ) {
        return false;
      }
      const state = resolveReactUseStatePair(setter, scopes);
      return (
        state?.setterSymbol.kind === "const" &&
        isNamedReactValueCall(state.declarator.init, "useState", scopes)
      );
    })
  );
};

const findRevokeConsumer = (
  reference: EsTreeNode,
  binding: EsTreeNode,
  createCall: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const referenceRoot = findTransparentExpressionRoot(reference);
  const parent = referenceRoot.parent;
  if (isNodeOfType(parent, "CallExpression")) {
    return isRevokeOfProducedBinding(parent, binding, scopes) ? parent : null;
  }
  if (!isNodeOfType(parent, "Property") || parent.value !== referenceRoot) return null;
  const bindingSymbol = scopes.symbolFor(binding);
  if (bindingSymbol?.kind !== "const") return null;
  const record = parent.parent;
  if (!isNodeOfType(record, "ObjectExpression") || record.properties.length !== 1) return null;
  const recordRoot = findTransparentExpressionRoot(record);
  const projection = recordRoot.parent;
  if (
    !isNodeOfType(projection, "MemberExpression") ||
    projection.object !== recordRoot ||
    projection.optional
  ) {
    return null;
  }
  const key = getStaticPropertyName(projection);
  if (
    key === null ||
    key === "__proto__" ||
    getStaticObjectPropertyValue(record, key) !== referenceRoot
  ) {
    return null;
  }
  const argument = findTransparentExpressionRoot(projection);
  const call = argument.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments.length !== 1 ||
    call.arguments[0] !== argument
  ) {
    return null;
  }
  const callee = stripParenExpression(call.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    !isUrlMethodCall(call, "revokeObjectURL", scopes)
  ) {
    return null;
  }
  return isDirectUrlCleanupSetup(call, bindingSymbol, createCall, scopes) ? call : null;
};

const collectRetainedSymbolIds = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
  symbolIds: Set<number>,
): void => {
  const candidate = stripParenExpression(expression);
  if (isNodeOfType(candidate, "Identifier")) {
    const symbol = scopes.symbolFor(candidate);
    if (symbol) {
      if (symbolIds.has(symbol.id)) return;
      symbolIds.add(symbol.id);
      if (symbol.kind === "const" && symbol.initializer) {
        collectRetainedSymbolIds(symbol.initializer, scopes, symbolIds);
      }
    }
    return;
  }
  if (isNodeOfType(candidate, "ArrayExpression")) {
    for (const element of candidate.elements) {
      if (!element) continue;
      collectRetainedSymbolIds(
        isNodeOfType(element, "SpreadElement") ? element.argument : element,
        scopes,
        symbolIds,
      );
    }
    return;
  }
  if (!isNodeOfType(candidate, "ObjectExpression")) return;
  for (const property of candidate.properties) {
    if (isNodeOfType(property, "SpreadElement")) {
      collectRetainedSymbolIds(property.argument, scopes, symbolIds);
    } else if (isNodeOfType(property, "Property")) {
      collectRetainedSymbolIds(property.value, scopes, symbolIds);
    }
  }
};

const findCallResultExpression = (call: EsTreeNode): EsTreeNode => {
  let resultExpression = findTransparentExpressionRoot(call);
  while (resultExpression.parent) {
    const parent = resultExpression.parent;
    if (isNodeOfType(parent, "AwaitExpression") && parent.argument === resultExpression) {
      resultExpression = findTransparentExpressionRoot(parent);
      continue;
    }
    if (
      isNodeOfType(parent, "SequenceExpression") &&
      parent.expressions.at(-1) === resultExpression
    ) {
      resultExpression = findTransparentExpressionRoot(parent);
      continue;
    }
    break;
  }
  return resultExpression;
};

const findBoundCallResult = (call: EsTreeNode): EsTreeNode | null => {
  const resultExpression = analyzeContainingExpression(call).expressionRoot;
  const consumer = resultExpression.parent;
  if (!consumer) return null;
  if (
    isNodeOfType(consumer, "VariableDeclarator") &&
    consumer.init === resultExpression &&
    isNodeOfType(consumer.id, "Identifier")
  ) {
    return consumer.id;
  }
  if (
    isNodeOfType(consumer, "AssignmentExpression") &&
    consumer.right === resultExpression &&
    isNodeOfType(consumer.left, "Identifier")
  ) {
    return consumer.left;
  }
  return null;
};

const isExpressionBranchOf = (parent: EsTreeNode, node: EsTreeNode): boolean =>
  (isNodeOfType(parent, "LogicalExpression") &&
    (stripParenExpression(parent.left) === stripParenExpression(node) ||
      stripParenExpression(parent.right) === stripParenExpression(node))) ||
  (isNodeOfType(parent, "ConditionalExpression") &&
    (stripParenExpression(parent.consequent) === stripParenExpression(node) ||
      stripParenExpression(parent.alternate) === stripParenExpression(node)));

const isGuardedExpressionBranchOf = (parent: EsTreeNode, node: EsTreeNode): boolean =>
  (isNodeOfType(parent, "LogicalExpression") &&
    stripParenExpression(parent.right) === stripParenExpression(node)) ||
  (isNodeOfType(parent, "ConditionalExpression") &&
    (stripParenExpression(parent.consequent) === stripParenExpression(node) ||
      stripParenExpression(parent.alternate) === stripParenExpression(node)));

interface ContainingExpressionAnalysis {
  expressionRoot: EsTreeNode;
  isGuarded: boolean;
}

const analyzeContainingExpression = (node: EsTreeNode): ContainingExpressionAnalysis => {
  let expressionRoot = findCallResultExpression(node);
  let isGuarded = false;
  let parent = expressionRoot.parent ?? null;
  while (parent && isExpressionBranchOf(parent, expressionRoot)) {
    if (isGuardedExpressionBranchOf(parent, expressionRoot)) isGuarded = true;
    expressionRoot = findCallResultExpression(parent);
    parent = expressionRoot.parent ?? null;
  }
  return { expressionRoot, isGuarded };
};

const bindingIsReturnedFromBoundary = (
  binding: EsTreeNode,
  createCall: EsTreeNode,
  executionBoundary: EsTreeNode | null,
  context: RuleContext,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const symbol = context.scopes.symbolFor(binding);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return false;
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  return symbol.references.some((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const consumer = referenceRoot.parent;
    if (
      isNodeOfType(consumer, "ReturnStatement") &&
      context.cfg.enclosingFunction(consumer) === executionBoundary
    ) {
      return doNodesCoverEveryPathAfterNode(createCall, [consumer], context);
    }
    if (
      isNodeOfType(consumer, "VariableDeclarator") &&
      consumer.init === referenceRoot &&
      isNodeOfType(consumer.id, "Identifier") &&
      consumer.parent &&
      isNodeOfType(consumer.parent, "VariableDeclaration") &&
      consumer.parent.kind === "const"
    ) {
      return bindingIsReturnedFromBoundary(
        consumer.id,
        createCall,
        executionBoundary,
        context,
        nextVisitedSymbolIds,
      );
    }
    return false;
  });
};

const isReturnedCleanupFromBoundary = (
  candidate: EsTreeNode,
  createCall: EsTreeNode,
  executionBoundary: EsTreeNode | null,
  context: RuleContext,
  hasPositiveResultGuard: boolean,
): boolean => {
  const cleanupFunction = findEnclosingFunction(candidate);
  if (!cleanupFunction || cleanupFunction === executionBoundary) return false;
  const cleanupRoot = findTransparentExpressionRoot(cleanupFunction);
  const cleanupConsumer = cleanupRoot.parent;
  if (
    isNodeOfType(cleanupConsumer, "ReturnStatement") &&
    context.cfg.enclosingFunction(cleanupConsumer) === executionBoundary
  ) {
    return (
      hasPositiveResultGuard ||
      doNodesCoverEveryPathAfterNode(createCall, [cleanupConsumer], context)
    );
  }
  if (
    isNodeOfType(executionBoundary, "ArrowFunctionExpression") &&
    stripParenExpression(executionBoundary.body) === stripParenExpression(cleanupRoot)
  ) {
    return true;
  }
  if (
    !isNodeOfType(cleanupConsumer, "VariableDeclarator") ||
    cleanupConsumer.init !== cleanupRoot ||
    !isNodeOfType(cleanupConsumer.id, "Identifier")
  ) {
    return false;
  }
  return bindingIsReturnedFromBoundary(cleanupConsumer.id, createCall, executionBoundary, context);
};

const statementContainsBypassingControlFlow = (statement: EsTreeNode): boolean => {
  let didFindExit = false;
  const rootIsLoop = LOOP_STATEMENT_TYPES.has(statement.type);
  walkAst(statement, (child) => {
    if (child !== statement && FUNCTION_LIKE_TYPES.has(child.type)) return false;
    if (child !== statement && LOOP_STATEMENT_TYPES.has(child.type)) return false;
    if (
      isNodeOfType(child, "ReturnStatement") ||
      isNodeOfType(child, "ThrowStatement") ||
      (!rootIsLoop &&
        (isNodeOfType(child, "BreakStatement") || isNodeOfType(child, "ContinueStatement")))
    ) {
      didFindExit = true;
      return false;
    }
  });
  return didFindExit;
};

const isPositiveGuardOnResult = (
  candidate: EsTreeNode,
  resultExpression: EsTreeNode,
  acquiredAt: number,
  executionBoundary: EsTreeNode | null,
  scopes: ScopeAnalysis,
): boolean => {
  const resultCandidate = stripParenExpression(resultExpression);
  if (!isNodeOfType(resultCandidate, "Identifier")) return false;
  const resultSymbol = scopes.symbolFor(resultCandidate);
  if (!resultSymbol) return false;
  let current = candidate;
  let didFindPositiveResultGuard = false;
  let didCrossUnrelatedCondition = false;
  let didCrossInterveningExit = false;
  while (current.parent && current !== executionBoundary) {
    const parent = current.parent;
    let guardExpression: EsTreeNode | null = null;
    if (isNodeOfType(parent, "IfStatement") && parent.consequent === current) {
      guardExpression = parent.test;
    } else if (
      isNodeOfType(parent, "LogicalExpression") &&
      parent.operator === "&&" &&
      parent.right === current
    ) {
      guardExpression = parent.left;
    } else if (isNodeOfType(parent, "ConditionalExpression") && parent.consequent === current) {
      guardExpression = parent.test;
    }
    if (guardExpression) {
      const guardAlsoControlsResult =
        (isNodeOfType(parent, "IfStatement") &&
          ((parent.consequent === current &&
            isAstDescendant(resultExpression, parent.consequent)) ||
            (parent.alternate === current &&
              parent.alternate !== null &&
              isAstDescendant(resultExpression, parent.alternate)))) ||
        (isNodeOfType(parent, "LogicalExpression") &&
          parent.right === current &&
          isAstDescendant(resultExpression, parent.right)) ||
        (isNodeOfType(parent, "ConditionalExpression") &&
          ((parent.consequent === current &&
            isAstDescendant(resultExpression, parent.consequent)) ||
            (parent.alternate === current && isAstDescendant(resultExpression, parent.alternate))));
      const guardCandidate = stripParenExpression(guardExpression);
      if (
        isNodeOfType(guardCandidate, "Identifier") &&
        identifierResolvesToSymbolId(guardCandidate, resultSymbol.id, scopes)
      ) {
        didFindPositiveResultGuard = true;
      } else if (!guardAlsoControlsResult) {
        didCrossUnrelatedCondition = true;
      }
    } else if (
      (isNodeOfType(parent, "IfStatement") &&
        (parent.consequent === current || parent.alternate === current)) ||
      (isNodeOfType(parent, "LogicalExpression") && parent.right === current) ||
      (isNodeOfType(parent, "ConditionalExpression") &&
        (parent.consequent === current || parent.alternate === current))
    ) {
      const conditionalBranch = isNodeOfType(parent, "IfStatement")
        ? parent.consequent === current
          ? parent.consequent
          : parent.alternate
        : current;
      if (!conditionalBranch || !isAstDescendant(resultExpression, conditionalBranch)) {
        didCrossUnrelatedCondition = true;
      }
    }
    const optionalExecutionRegion =
      ((isNodeOfType(parent, "WhileStatement") ||
        isNodeOfType(parent, "ForStatement") ||
        isNodeOfType(parent, "ForInStatement") ||
        isNodeOfType(parent, "ForOfStatement")) &&
        parent.body === current) ||
      isNodeOfType(parent, "SwitchCase") ||
      (isNodeOfType(parent, "CatchClause") && parent.body === current)
        ? parent
        : null;
    if (optionalExecutionRegion && !isAstDescendant(resultExpression, optionalExecutionRegion)) {
      didCrossUnrelatedCondition = true;
    }
    if (isNodeOfType(parent, "BlockStatement")) {
      const currentIndex = parent.body.findIndex(
        (statement) =>
          statement.range[0] === current.range[0] && statement.range[1] === current.range[1],
      );
      const priorStatements = parent.body.slice(0, currentIndex);
      const matchingExitGuardIndex = priorStatements.findLastIndex((statement) => {
        if (
          !isNodeOfType(statement, "IfStatement") ||
          statement.alternate ||
          !statementAlwaysExits(statement.consequent)
        ) {
          return false;
        }
        const guardCandidate = stripParenExpression(statement.test);
        if (!isNodeOfType(guardCandidate, "UnaryExpression") || guardCandidate.operator !== "!") {
          return false;
        }
        const guardedValue = stripParenExpression(guardCandidate.argument);
        return (
          isNodeOfType(guardedValue, "Identifier") &&
          identifierResolvesToSymbolId(guardedValue, resultSymbol.id, scopes)
        );
      });
      if (matchingExitGuardIndex >= 0) {
        const interveningStatements = priorStatements.slice(matchingExitGuardIndex + 1);
        didFindPositiveResultGuard = true;
        if (interveningStatements.some(statementContainsBypassingControlFlow)) {
          didCrossInterveningExit = true;
        }
      }
      const unrelatedPriorStatements = (
        matchingExitGuardIndex >= 0
          ? priorStatements.filter((_, index) => index !== matchingExitGuardIndex)
          : priorStatements
      ).filter((statement) => statement.range[1] > acquiredAt);
      if (unrelatedPriorStatements.some(statementContainsBypassingControlFlow)) {
        didCrossInterveningExit = true;
      }
    }
    current = parent;
  }
  return didFindPositiveResultGuard && !didCrossUnrelatedCondition && !didCrossInterveningExit;
};

const isWithinConditionallyEvaluatedExpression = (
  candidate: EsTreeNode,
  executionBoundary: EsTreeNode | null,
): boolean => {
  let current = candidate;
  while (current.parent && current !== executionBoundary) {
    const parent = current.parent;
    if (
      (isNodeOfType(parent, "LogicalExpression") && parent.right === current) ||
      (isNodeOfType(parent, "ConditionalExpression") &&
        (parent.consequent === current || parent.alternate === current))
    ) {
      return true;
    }
    current = parent;
  }
  return false;
};

const consumerIsGuaranteedAfterResult = (
  consumer: EsTreeNode,
  resultCall: EsTreeNode,
  producedValue: ProducedValueBinding,
  executionBoundary: EsTreeNode | null,
  context: RuleContext,
): boolean => {
  const resultExpression = producedValue.binding;
  const hasPositiveResultGuard = isPositiveGuardOnResult(
    consumer,
    resultExpression,
    producedValue.acquiredAt,
    executionBoundary,
    context.scopes,
  );
  const isConditionallyEvaluated = isWithinConditionallyEvaluatedExpression(
    consumer,
    executionBoundary,
  );
  if (
    isReturnedCleanupFromBoundary(
      consumer,
      resultCall,
      executionBoundary,
      context,
      hasPositiveResultGuard,
    )
  ) {
    if (hasPositiveResultGuard) return true;
    if (isConditionallyEvaluated) return false;
    return context.cfg.isUnconditionalFromEntry(consumer);
  }
  if (context.cfg.enclosingFunction(consumer) !== executionBoundary) return false;
  const consumerRunsAfterResult =
    consumer.range[0] > resultCall.range[1] ||
    (consumer.range[0] <= resultCall.range[0] && consumer.range[1] >= resultCall.range[1]);
  if (
    !isConditionallyEvaluated &&
    context.cfg.isUnconditionalFromEntry(consumer) &&
    consumerRunsAfterResult
  ) {
    return true;
  }
  const boundaryControlFlow = executionBoundary ? context.cfg.cfgFor(executionBoundary) : null;
  const resultBlock = boundaryControlFlow?.blockOf(resultCall);
  const consumerBlock = boundaryControlFlow?.blockOf(consumer);
  if (
    !isConditionallyEvaluated &&
    resultBlock &&
    resultBlock === consumerBlock &&
    consumer.range[0] > resultCall.range[1]
  ) {
    return true;
  }
  return consumerRunsAfterResult && hasPositiveResultGuard;
};

const identifierIsWithinAssignmentTarget = (identifier: EsTreeNode): boolean => {
  let current = identifier;
  while (current.parent) {
    const parent = current.parent;
    if (
      (isNodeOfType(parent, "Property") && parent.value === current) ||
      (isNodeOfType(parent, "RestElement") && parent.argument === current) ||
      (isNodeOfType(parent, "AssignmentPattern") && parent.left === current) ||
      isNodeOfType(parent, "ObjectPattern") ||
      isNodeOfType(parent, "ArrayPattern")
    ) {
      current = parent;
      continue;
    }
    return (
      (isNodeOfType(parent, "AssignmentExpression") ||
        isNodeOfType(parent, "ForInStatement") ||
        isNodeOfType(parent, "ForOfStatement")) &&
      parent.left === current
    );
  }
  return false;
};

const bindingValueHasNoWritesBefore = (
  producedValue: ProducedValueBinding,
  consumer: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const binding = stripParenExpression(producedValue.binding);
  if (!isNodeOfType(binding, "Identifier")) return true;
  const symbol = scopes.symbolFor(binding);
  if (!symbol) return false;
  return !symbol.references.some(
    (reference) =>
      (reference.flag !== "read" || identifierIsWithinAssignmentTarget(reference.identifier)) &&
      reference.identifier.range[0] > producedValue.acquiredAt &&
      reference.identifier.range[0] < consumer.range[0],
  );
};

const bindingValueRemainsCurrentAtConsumer = (
  producedValue: ProducedValueBinding,
  resultCall: EsTreeNode,
  consumer: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (!bindingValueHasNoWritesBefore(producedValue, consumer, scopes)) return false;
  let current = resultCall.parent ?? null;
  while (current) {
    if (LOOP_STATEMENT_TYPES.has(current.type) && !isAstDescendant(consumer, current)) return false;
    if (FUNCTION_LIKE_TYPES.has(current.type) || isNodeOfType(current, "Program")) break;
    current = current.parent ?? null;
  }
  return true;
};

const collectProvenValueBindings = (
  binding: EsTreeNode,
  acquiredAt: number,
  scopes: ScopeAnalysis,
  bindings: ProducedValueBinding[],
  visitedSymbolIds = new Set<number>(),
): void => {
  const symbol = scopes.symbolFor(binding);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return;
  visitedSymbolIds.add(symbol.id);
  const producedValue = { acquiredAt, binding };
  bindings.push(producedValue);
  for (const reference of symbol.references) {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const consumer = referenceRoot.parent;
    if (
      isNodeOfType(consumer, "VariableDeclarator") &&
      consumer.init === referenceRoot &&
      isNodeOfType(consumer.id, "Identifier") &&
      consumer.parent &&
      isNodeOfType(consumer.parent, "VariableDeclaration") &&
      consumer.parent.kind === "const" &&
      reference.identifier.range[0] > acquiredAt &&
      bindingValueHasNoWritesBefore(producedValue, consumer, scopes)
    ) {
      collectProvenValueBindings(
        consumer.id,
        consumer.range[1],
        scopes,
        bindings,
        visitedSymbolIds,
      );
    }
  }
};

const findControlTransferTarget = (
  transfer: EsTreeNodeOfType<"BreakStatement"> | EsTreeNodeOfType<"ContinueStatement">,
): EsTreeNode | null => {
  const labelName = transfer.label?.name ?? null;
  let current = transfer.parent ?? null;
  while (current) {
    if (
      labelName !== null &&
      isNodeOfType(current, "LabeledStatement") &&
      current.label.name === labelName
    ) {
      return current;
    }
    if (
      labelName === null &&
      (LOOP_STATEMENT_TYPES.has(current.type) ||
        (isNodeOfType(transfer, "BreakStatement") && isNodeOfType(current, "SwitchStatement")))
    ) {
      return current;
    }
    if (FUNCTION_LIKE_TYPES.has(current.type) || isNodeOfType(current, "Program")) break;
    current = current.parent ?? null;
  }
  return null;
};

const throwIsCaughtWithinStatement = (
  throwStatement: EsTreeNodeOfType<"ThrowStatement">,
  statement: EsTreeNode,
): boolean => {
  let current = throwStatement.parent ?? null;
  while (current) {
    if (
      isNodeOfType(current, "TryStatement") &&
      current.handler &&
      isAstDescendant(throwStatement, current.block)
    ) {
      return current === statement || isAstDescendant(current, statement);
    }
    if (FUNCTION_LIKE_TYPES.has(current.type) || isNodeOfType(current, "Program")) break;
    current = current.parent ?? null;
  }
  return false;
};

const statementCanBypassFollowingSibling = (statement: EsTreeNode): boolean => {
  let canBypass = false;
  walkAst(statement, (child) => {
    if (canBypass) return false;
    if (child !== statement && FUNCTION_LIKE_TYPES.has(child.type)) return false;
    if (isNodeOfType(child, "ReturnStatement")) {
      canBypass = true;
      return false;
    }
    if (isNodeOfType(child, "ThrowStatement")) {
      canBypass = !throwIsCaughtWithinStatement(child, statement);
      return !canBypass;
    }
    if (isNodeOfType(child, "BreakStatement") || isNodeOfType(child, "ContinueStatement")) {
      const target = findControlTransferTarget(child);
      canBypass = Boolean(!target || (target !== statement && !isAstDescendant(target, statement)));
      return !canBypass;
    }
  });
  return canBypass;
};

const statementAlwaysRevokesResult = (
  statement: EsTreeNode,
  resultExpression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (isNodeOfType(statement, "BlockStatement")) {
    for (const child of statement.body) {
      if (statementAlwaysRevokesResult(child, resultExpression, scopes)) return true;
      if (statementAlwaysExits(child) || statementCanBypassFollowingSibling(child)) return false;
    }
    return false;
  }
  if (isNodeOfType(statement, "IfStatement")) {
    return Boolean(
      statement.alternate &&
      statementAlwaysRevokesResult(statement.consequent, resultExpression, scopes) &&
      statementAlwaysRevokesResult(statement.alternate, resultExpression, scopes),
    );
  }
  if (isNodeOfType(statement, "SwitchStatement")) {
    if (!statement.cases.some((switchCase) => switchCase.test === null)) return false;
    return statement.cases.every((_, caseIndex) => {
      for (const switchCase of statement.cases.slice(caseIndex)) {
        for (const child of switchCase.consequent) {
          if (statementAlwaysRevokesResult(child, resultExpression, scopes)) return true;
          if (statementAlwaysExits(child) || statementCanBypassFollowingSibling(child)) {
            return false;
          }
        }
      }
      return false;
    });
  }
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const expression = stripParenExpression(statement.expression);
  return (
    isNodeOfType(expression, "CallExpression") &&
    isRevokeOfProducedBinding(expression, resultExpression, scopes)
  );
};

const boundaryHasExhaustiveDisposal = (
  resultCall: EsTreeNode,
  producedValues: readonly ProducedValueBinding[],
  executionBoundary: EsTreeNode | null,
  context: RuleContext,
): boolean => {
  if (!executionBoundary) return false;
  let didFindExhaustiveDisposal = false;
  walkAst(executionBoundary, (child) => {
    if (child !== executionBoundary && FUNCTION_LIKE_TYPES.has(child.type)) return false;
    if (
      (isNodeOfType(child, "IfStatement") || isNodeOfType(child, "SwitchStatement")) &&
      child.range[0] > resultCall.range[1] &&
      isNodeReachableWithinFunction(child, context) &&
      producedValues.some(
        (producedValue) =>
          bindingValueRemainsCurrentAtConsumer(producedValue, resultCall, child, context.scopes) &&
          consumerIsGuaranteedAfterResult(
            child,
            resultCall,
            producedValue,
            executionBoundary,
            context,
          ) &&
          statementAlwaysRevokesResult(child, producedValue.binding, context.scopes),
      )
    ) {
      didFindExhaustiveDisposal = true;
      return false;
    }
  });
  return didFindExhaustiveDisposal;
};

const isGuaranteedScheduledRevoke = (
  revokeCall: EsTreeNodeOfType<"CallExpression">,
  createCall: EsTreeNodeOfType<"CallExpression">,
  producedValue: ProducedValueBinding,
  executionBoundary: EsTreeNode | null,
  context: RuleContext,
): boolean => {
  const callback = findEnclosingFunction(revokeCall);
  if (!callback || callback === executionBoundary) return false;
  const callbackRoot = findTransparentExpressionRoot(callback);
  const schedulerCall = callbackRoot.parent;
  if (
    !isNodeOfType(schedulerCall, "CallExpression") ||
    schedulerCall.arguments[0] !== callbackRoot ||
    !isNodeOfType(schedulerCall.parent, "ExpressionStatement")
  ) {
    return false;
  }
  const scheduler = stripParenExpression(schedulerCall.callee);
  const schedulerName = isNodeOfType(scheduler, "Identifier")
    ? scheduler.name
    : isNodeOfType(scheduler, "MemberExpression")
      ? getStaticPropertyName(scheduler)
      : null;
  if (schedulerName !== "queueMicrotask" && schedulerName !== "setTimeout") return false;
  const isDirectGlobalScheduler =
    isNodeOfType(scheduler, "Identifier") &&
    isProvenGlobalNamespaceReference(scheduler, schedulerName, context.scopes);
  const schedulerObject = isNodeOfType(scheduler, "MemberExpression")
    ? stripParenExpression(scheduler.object)
    : null;
  const isGlobalObjectScheduler = Boolean(
    schedulerObject &&
    isNodeOfType(schedulerObject, "Identifier") &&
    (schedulerObject.name === "window" ||
      schedulerObject.name === "globalThis" ||
      schedulerObject.name === "self") &&
    isProvenUnmodifiedGlobalNamespaceReference(
      schedulerObject,
      schedulerObject.name,
      context.scopes,
      schedulerName,
    ),
  );
  if (!isDirectGlobalScheduler && !isGlobalObjectScheduler) return false;
  const schedulingSite =
    context.cfg.enclosingFunction(schedulerCall) === executionBoundary
      ? schedulerCall
      : isUrlMethodCall(createCall, "createObjectURL", context.scopes, true) &&
          isUrlMethodCall(revokeCall, "revokeObjectURL", context.scopes, true)
        ? resolveDetachedDownloadClick(createCall, schedulerCall, revokeCall, context.scopes)
        : null;
  return (
    schedulingSite !== null &&
    context.cfg.isUnconditionalFromEntry(revokeCall) &&
    isNodeReachableWithinFunction(revokeCall, context) &&
    bindingValueRemainsCurrentAtConsumer(
      producedValue,
      createCall,
      schedulingSite,
      context.scopes,
    ) &&
    consumerIsGuaranteedAfterResult(
      schedulingSite,
      createCall,
      producedValue,
      executionBoundary,
      context,
    )
  );
};

const finalizerHazardsByScope = new WeakMap<ScopeAnalysis, boolean>();

const hasFinalizerNamespaceHazard = (scopes: ScopeAnalysis): boolean => {
  const cachedHazard = finalizerHazardsByScope.get(scopes);
  if (cachedHazard !== undefined) return cachedHazard;

  let hasHazard = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasHazard) return false;
    if (isNodeOfType(node, "WithStatement")) {
      hasHazard = true;
      return false;
    }
    if (!isNodeOfType(node, "Identifier") && !isNodeOfType(node, "MemberExpression")) return;
    if (
      isNodeOfType(node, "Identifier") &&
      (node.name === "eval" || node.name === "Function") &&
      scopes.isGlobalReference(node)
    ) {
      hasHazard = true;
      return false;
    }

    const expression = findTransparentExpressionRoot(node);
    const member = expression.parent;
    const memberName =
      isNodeOfType(member, "MemberExpression") && member.object === expression
        ? getStaticPropertyName(member)
        : null;
    if (isProvenGlobalObjectReference(node, scopes)) {
      hasHazard =
        memberName === null ||
        memberName === "global" ||
        memberName === "globalThis" ||
        memberName === "self" ||
        memberName === "window" ||
        memberName === "eval" ||
        memberName === "Function";
      return;
    }
    if (!isProvenGlobalNamespaceReference(node, "URL", scopes)) return;

    if (isNodeOfType(member, "NewExpression") && member.callee === expression) return;

    if (member && (memberName === "createObjectURL" || memberName === "revokeObjectURL")) {
      const method = findTransparentExpressionRoot(member);
      const call = method.parent;
      if (isNodeOfType(call, "CallExpression") && call.callee === method) return;
    }
    hasHazard = true;
  });
  finalizerHazardsByScope.set(scopes, hasHazard);
  return hasHazard;
};

const isRevokedInImmediatelyFollowingFinally = (
  createCall: EsTreeNodeOfType<"CallExpression">,
  binding: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const owner = findEnclosingFunction(createCall);
  if (!isFunctionLike(owner) || owner.async || owner.generator) return false;

  const declarator = binding.parent;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.id !== binding ||
    !declarator.init ||
    stripParenExpression(declarator.init) !== createCall
  ) {
    return false;
  }

  const declaration = declarator.parent;
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1
  ) {
    return false;
  }

  const block = declaration.parent;
  if (!isNodeOfType(block, "BlockStatement")) return false;
  const declarationIndex = block.body.findIndex((statement) => statement === declaration);
  if (declarationIndex < 0) return false;
  const followingStatement = block.body[declarationIndex + 1];
  if (!isNodeOfType(followingStatement, "TryStatement")) return false;

  const firstFinalizerStatement = followingStatement.finalizer?.body[0];
  if (!isNodeOfType(firstFinalizerStatement, "ExpressionStatement")) return false;
  const revokeCall = firstFinalizerStatement.expression;
  if (
    !isNodeOfType(revokeCall, "CallExpression") ||
    revokeCall.optional ||
    revokeCall.arguments.length !== 1
  ) {
    return false;
  }
  const callee = stripParenExpression(revokeCall.callee);
  const receiver = isNodeOfType(callee, "MemberExpression")
    ? stripParenExpression(callee.object)
    : null;
  return (
    isNodeOfType(receiver, "Identifier") &&
    receiver.name === "URL" &&
    scopes.isGlobalReference(receiver) &&
    isRevokeOfProducedBinding(revokeCall, binding, scopes, true) &&
    !hasFinalizerNamespaceHazard(scopes)
  );
};

const BLOB_URL_GLOBAL_OBJECT_NAMES = new Set([
  "window",
  "globalThis",
  "self",
  "global",
  "document",
  "frames",
  "frameElement",
  "parent",
  "top",
  "opener",
  "eval",
  "Function",
]);
const BLOB_URL_INDIRECT_REALM_MEMBERS = new Set([
  "URL",
  "Blob",
  "ownerDocument",
  "defaultView",
  "contentDocument",
  "contentWindow",
  "constructor",
  "__proto__",
  "getPrototypeOf",
  "setPrototypeOf",
  "defineProperty",
  "defineProperties",
  "__defineGetter__",
  "__defineSetter__",
]);
const BLOB_URL_METHOD_NAMES = new Set(["createObjectURL", "revokeObjectURL"]);
const directBlobUrlAccessByScopes = new WeakMap<ScopeAnalysis, boolean>();

const hasOnlyDirectBlobUrlAccess = (scopes: ScopeAnalysis): boolean => {
  const cached = directBlobUrlAccessByScopes.get(scopes);
  if (cached !== undefined) return cached;
  let hasOpaqueAccess = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasOpaqueAccess) return false;
    if (isNodeOfType(node, "MemberExpression")) {
      const name = getStaticPropertyName(node) ?? "";
      const receiver = stripParenExpression(node.object);
      if (
        BLOB_URL_INDIRECT_REALM_MEMBERS.has(name) ||
        (BLOB_URL_METHOD_NAMES.has(name) &&
          (!isNodeOfType(receiver, "Identifier") ||
            receiver.name !== "URL" ||
            !scopes.isGlobalReference(receiver)))
      ) {
        hasOpaqueAccess = true;
        return false;
      }
    }
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    if (BLOB_URL_GLOBAL_OBJECT_NAMES.has(node.name)) {
      hasOpaqueAccess = true;
      return false;
    }
    const root = findTransparentExpressionRoot(node);
    const parent = root.parent;
    if (node.name === "Blob") {
      hasOpaqueAccess = !isNodeOfType(parent, "NewExpression") || parent.callee !== root;
    } else if (node.name === "URL") {
      if (
        !isNodeOfType(parent, "MemberExpression") ||
        parent.object !== root ||
        !BLOB_URL_METHOD_NAMES.has(getStaticPropertyName(parent) ?? "")
      ) {
        hasOpaqueAccess = true;
        return false;
      }
      const member = findTransparentExpressionRoot(parent);
      const call = member.parent;
      hasOpaqueAccess = !isNodeOfType(call, "CallExpression") || call.callee !== member;
    }
  });
  directBlobUrlAccessByScopes.set(scopes, !hasOpaqueAccess);
  return !hasOpaqueAccess;
};

const readBareIfBody = (node: EsTreeNode | null | undefined): EsTreeNode | null => {
  if (!isNodeOfType(node, "IfStatement") || node.alternate) return null;
  const body = node.consequent;
  if (!isNodeOfType(body, "BlockStatement")) return body;
  return body.body.length === 1 ? body.body[0] : null;
};

const asyncEffectPrivateBlobCreationIsDisposed = (
  createCall: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const argument = createCall.arguments[0];
  if (
    createCall.optional ||
    createCall.arguments.length !== 1 ||
    !isNodeOfType(argument, "Identifier")
  )
    return false;
  const blob = scopes.symbolFor(argument);
  const initializer = blob && getDirectConstInitializer(blob);
  if (
    !isNodeOfType(initializer, "NewExpression") ||
    !isNodeOfType(initializer.callee, "Identifier") ||
    initializer.callee.name !== "Blob" ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      initializer.callee,
      "Blob",
      scopes,
      undefined,
      true,
    ) ||
    !blob ||
    blob.references.length !== 1
  )
    return false;

  const allocationRoot = findTransparentExpressionRoot(createCall);
  const assignment = allocationRoot.parent;
  const statement = assignment?.parent;
  const block = statement?.parent;
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.right !== allocationRoot ||
    !isNodeOfType(assignment.left, "Identifier") ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    !isNodeOfType(block, "BlockStatement")
  )
    return false;
  const body: readonly EsTreeNode[] = block.body;
  const allocationIndex = body.indexOf(statement);
  const guard = body[allocationIndex - 1];
  const guardExit = readBareIfBody(guard);
  if (
    !isNodeOfType(guard, "IfStatement") ||
    !isNodeOfType(guard.test, "Identifier") ||
    !isNodeOfType(guardExit, "ReturnStatement") ||
    guardExit.argument ||
    blob.declarationNode.parent !== body[allocationIndex - 2]
  )
    return false;

  const asynchronousWork = findEnclosingFunction(createCall);
  if (
    !isNodeOfType(asynchronousWork, "ArrowFunctionExpression") ||
    !asynchronousWork.async ||
    asynchronousWork.params.length !== 0 ||
    !isNodeOfType(asynchronousWork.body, "BlockStatement")
  )
    return false;
  const [firstStatement] = asynchronousWork.body.body;
  if (
    !isNodeOfType(firstStatement, "ExpressionStatement") ||
    !isNodeOfType(stripParenExpression(firstStatement.expression), "AwaitExpression")
  )
    return false;
  let container: EsTreeNode | null | undefined = block;
  while (container !== asynchronousWork.body) {
    if (!isNodeOfType(container, "BlockStatement") && !isNodeOfType(container, "IfStatement"))
      return false;
    container = container.parent;
  }
  const workRoot = findTransparentExpressionRoot(asynchronousWork);
  const invocation = workRoot.parent;
  if (
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.optional ||
    invocation.callee !== workRoot ||
    invocation.arguments.length !== 0
  )
    return false;
  const invocationRoot = findTransparentExpressionRoot(invocation);
  const use = invocationRoot.parent;
  const discard =
    isNodeOfType(use, "UnaryExpression") && use.operator === "void" ? use : invocationRoot;
  const effectStatement = discard.parent;
  const effect = findEnclosingFunction(invocation);
  if (
    !isNodeOfType(effectStatement, "ExpressionStatement") ||
    effectStatement.expression !== discard ||
    !isFunctionLike(effect) ||
    effect.async ||
    !isNodeOfType(effect.body, "BlockStatement")
  )
    return false;
  const effectCall = findTransparentExpressionRoot(effect).parent;
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    !isReactApiCall(effectCall, "useEffect", scopes) ||
    getEffectCallback(effectCall) !== effect
  )
    return false;
  const effectBody: readonly EsTreeNode[] = effect.body.body;
  const invocationIndex = effectBody.indexOf(effectStatement);
  const returned = effectBody[invocationIndex + 1];
  if (
    invocationIndex < 0 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !isNodeOfType(returned.argument, "ArrowFunctionExpression") ||
    returned.argument.async ||
    returned.argument.params.length !== 0 ||
    !isNodeOfType(returned.argument.body, "BlockStatement") ||
    returned.argument.body.body.length !== 2
  )
    return false;

  const [stopStatement, revokeGuard] = returned.argument.body.body;
  const stop = isNodeOfType(stopStatement, "ExpressionStatement") ? stopStatement.expression : null;
  const revokeStatement = readBareIfBody(revokeGuard);
  const revoke = isNodeOfType(revokeStatement, "ExpressionStatement")
    ? revokeStatement.expression
    : null;
  if (
    !isNodeOfType(stop, "AssignmentExpression") ||
    stop.operator !== "=" ||
    !isNodeOfType(stop.left, "Identifier") ||
    !isNodeOfType(stop.right, "Literal") ||
    stop.right.value !== true ||
    !isNodeOfType(revokeGuard, "IfStatement") ||
    !isNodeOfType(revokeGuard.test, "Identifier") ||
    !isNodeOfType(revoke, "CallExpression") ||
    revoke.optional ||
    revoke.arguments.length !== 1 ||
    !isNodeOfType(revoke.arguments[0], "Identifier") ||
    !isUrlMethodCall(revoke, "revokeObjectURL", scopes)
  )
    return false;
  const cancelled = scopes.symbolFor(guard.test);
  const handle = scopes.symbolFor(assignment.left);
  if (
    !cancelled ||
    cancelled.kind !== "let" ||
    !isNodeOfType(cancelled.initializer, "Literal") ||
    cancelled.initializer.value !== false ||
    cancelled.references.length !== 2 ||
    !handle ||
    handle.kind !== "let" ||
    !isNodeOfType(handle.initializer, "Literal") ||
    handle.initializer.value !== null ||
    scopes.symbolFor(stop.left) !== cancelled ||
    scopes.symbolFor(revokeGuard.test) !== handle ||
    scopes.symbolFor(revoke.arguments[0]) !== handle
  )
    return false;
  if (
    ![cancelled, handle].every(
      (symbol) =>
        isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
        symbol.declarationNode.id === symbol.bindingIdentifier &&
        symbol.declarationNode.parent?.parent === effect.body &&
        symbol.declarationNode.range[1] < effectStatement.range[0] &&
        hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes),
    )
  )
    return false;
  if (
    handle.references.some(
      ({ identifier, flag }) =>
        identifier !== assignment.left &&
        identifier !== handle.bindingIdentifier &&
        (flag !== "read" || isWithinAssignmentTarget(identifier)),
    )
  )
    return false;

  // Build the private Blob before checking cancellation so construction can
  // run user code without making the later allocation miss teardown.
  return (
    hasCompleteSymbolReferences(blob, scopes.rootScope.node, scopes) &&
    hasOnlyDirectBlobUrlAccess(scopes)
  );
};

const boundCreationIsDisposed = (
  createCall: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const resultExpression = findBoundCallResult(createCall);
  if (!resultExpression) return false;
  const resultSymbol = context.scopes.symbolFor(resultExpression);
  if (!resultSymbol) return false;
  if (isRevokedInImmediatelyFollowingFinally(createCall, resultExpression, context.scopes)) {
    return true;
  }
  const executionBoundary = context.cfg.enclosingFunction(createCall);
  const valueBindings: ProducedValueBinding[] = [];
  collectProvenValueBindings(resultExpression, createCall.range[1], context.scopes, valueBindings);
  const didFindGuaranteedRevoke = valueBindings.some((producedValue) => {
    const bindingSymbol = context.scopes.symbolFor(producedValue.binding);
    return bindingSymbol?.references.some((reference) => {
      const consumer = findRevokeConsumer(
        reference.identifier,
        producedValue.binding,
        createCall,
        context.scopes,
      );
      return Boolean(
        consumer &&
        bindingValueRemainsCurrentAtConsumer(producedValue, createCall, consumer, context.scopes) &&
        isNodeReachableWithinFunction(consumer, context) &&
        (consumerIsGuaranteedAfterResult(
          consumer,
          createCall,
          producedValue,
          executionBoundary,
          context,
        ) ||
          isGuaranteedScheduledRevoke(
            consumer,
            createCall,
            producedValue,
            executionBoundary,
            context,
          )),
      );
    });
  });
  return (
    didFindGuaranteedRevoke ||
    boundaryHasExhaustiveDisposal(createCall, valueBindings, executionBoundary, context)
  );
};

interface ProgramDisposalIndex {
  readonly cacheEvictionsBySymbolId: Map<number, EsTreeNodeOfType<"CallExpression">[]>;
  readonly cacheStoresByRetainedSymbolId: Map<number, EsTreeNodeOfType<"CallExpression">[]>;
  readonly callsByInitializer: Map<EsTreeNode, EsTreeNodeOfType<"CallExpression">[]>;
  readonly callExpressions: EsTreeNodeOfType<"CallExpression">[];
  readonly forOfStatements: EsTreeNodeOfType<"ForOfStatement">[];
  readonly revokeCallsByArgumentSymbolId: Map<number, EsTreeNodeOfType<"CallExpression">[]>;
}

const buildProgramDisposalIndex = (
  programRoot: EsTreeNode,
  context: RuleContext,
): ProgramDisposalIndex => {
  const { scopes } = context;
  const index: ProgramDisposalIndex = {
    cacheEvictionsBySymbolId: new Map(),
    cacheStoresByRetainedSymbolId: new Map(),
    callsByInitializer: new Map(),
    callExpressions: [],
    forOfStatements: [],
    revokeCallsByArgumentSymbolId: new Map(),
  };
  walkAst(programRoot, (child) => {
    if (isNodeOfType(child, "ForOfStatement")) index.forOfStatements.push(child);
    if (!isNodeOfType(child, "CallExpression")) return;
    index.callExpressions.push(child);
    const resolvedInitializer = resolveStaticLocalCallFunction(child, scopes);
    if (resolvedInitializer && FUNCTION_LIKE_TYPES.has(resolvedInitializer.type)) {
      const calls = index.callsByInitializer.get(resolvedInitializer) ?? [];
      calls.push(child);
      index.callsByInitializer.set(resolvedInitializer, calls);
    }
    if (isUrlMethodCall(child, "revokeObjectURL", scopes)) {
      const revokedUrl = child.arguments[0];
      if (!isAstNode(revokedUrl)) return;
      const revokedSymbolIds = new Set<number>();
      collectRetainedSymbolIds(revokedUrl, scopes, revokedSymbolIds);
      for (const revokedSymbolId of revokedSymbolIds) {
        const revokeCalls = index.revokeCallsByArgumentSymbolId.get(revokedSymbolId) ?? [];
        revokeCalls.push(child);
        index.revokeCallsByArgumentSymbolId.set(revokedSymbolId, revokeCalls);
      }
      return;
    }
    const callee = stripParenExpression(child.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return;
    const methodName = getStaticPropertyName(callee) ?? "";
    if (!CACHE_EVICTION_METHOD_NAMES.has(methodName) && !CACHE_STORE_METHOD_NAMES.has(methodName)) {
      return;
    }
    const cacheSymbolId = getModuleScopeCacheSymbolId(callee.object, scopes);
    if (cacheSymbolId === null) return;
    if (CACHE_EVICTION_METHOD_NAMES.has(methodName)) {
      const evictions = index.cacheEvictionsBySymbolId.get(cacheSymbolId) ?? [];
      evictions.push(child);
      index.cacheEvictionsBySymbolId.set(cacheSymbolId, evictions);
      return;
    }
    const retainedSymbolIds = new Set<number>();
    for (const argument of child.arguments) {
      if (isAstNode(argument)) collectRetainedSymbolIds(argument, scopes, retainedSymbolIds);
    }
    for (const retainedSymbolId of retainedSymbolIds) {
      const stores = index.cacheStoresByRetainedSymbolId.get(retainedSymbolId) ?? [];
      stores.push(child);
      index.cacheStoresByRetainedSymbolId.set(retainedSymbolId, stores);
    }
  });
  return index;
};

const isPropertyPathPrefix = (
  prefix: readonly string[],
  propertyPath: readonly string[],
): boolean => prefix.every((propertyName, index) => propertyPath[index] === propertyName);

const getPatternPropertyName = (property: EsTreeNodeOfType<"Property">): string | null => {
  return getStaticPropertyKeyName(property, { allowComputedString: true });
};

const collectBindingPathAliasesFromPattern = (
  pattern: EsTreeNode,
  targetPath: readonly string[],
  patternPath: readonly string[],
  aliases: BindingPathAlias[],
): void => {
  if (isNodeOfType(pattern, "Identifier")) {
    if (isPropertyPathPrefix(patternPath, targetPath)) {
      aliases.push({ binding: pattern, propertyPath: targetPath.slice(patternPath.length) });
    }
    return;
  }
  if (isNodeOfType(pattern, "AssignmentPattern")) {
    collectBindingPathAliasesFromPattern(pattern.left, targetPath, patternPath, aliases);
    return;
  }
  if (!isNodeOfType(pattern, "ObjectPattern")) return;
  for (const property of pattern.properties) {
    if (!isNodeOfType(property, "Property")) continue;
    const propertyName = getPatternPropertyName(property);
    if (!propertyName) continue;
    collectBindingPathAliasesFromPattern(
      property.value,
      targetPath,
      [...patternPath, propertyName],
      aliases,
    );
  }
};

const bindingPathIsRevokedBefore = (
  currentValue: ProducedValueBinding,
  guardedValue: ProducedValueBinding,
  resultCall: EsTreeNodeOfType<"CallExpression">,
  beforeNode: EsTreeNode,
  propertyPath: readonly string[],
  context: RuleContext,
  visitedStates: Set<string>,
): boolean => {
  const symbol = context.scopes.symbolFor(currentValue.binding);
  if (!symbol) return false;
  const stateKey = `${symbol.id}:${JSON.stringify(propertyPath)}`;
  if (visitedStates.has(stateKey)) return false;
  visitedStates.add(stateKey);
  const executionBoundary = context.cfg.enclosingFunction(resultCall);
  return symbol.references.some((reference) => {
    if (reference.identifier.range[0] <= currentValue.acquiredAt) return false;
    let candidate = findTransparentExpressionRoot(reference.identifier);
    let consumedPathLength = 0;
    while (consumedPathLength < propertyPath.length) {
      const member = candidate.parent;
      if (
        !member ||
        !isNodeOfType(member, "MemberExpression") ||
        stripParenExpression(member.object) !== stripParenExpression(candidate) ||
        getStaticPropertyName(member) !== propertyPath[consumedPathLength]
      ) {
        break;
      }
      consumedPathLength++;
      candidate = findTransparentExpressionRoot(member);
    }
    const remainingPath = propertyPath.slice(consumedPathLength);
    const consumer = candidate.parent;
    if (
      remainingPath.length === 0 &&
      consumer &&
      isNodeOfType(consumer, "CallExpression") &&
      consumer.range[0] < beforeNode.range[0] &&
      isUrlMethodCall(consumer, "revokeObjectURL", context.scopes) &&
      isAstNode(consumer.arguments[0]) &&
      stripParenExpression(consumer.arguments[0]) === stripParenExpression(candidate) &&
      bindingValueRemainsCurrentAtConsumer(currentValue, resultCall, consumer, context.scopes) &&
      isNodeReachableWithinFunction(consumer, context) &&
      consumerIsGuaranteedAfterResult(
        consumer,
        resultCall,
        guardedValue,
        executionBoundary,
        context,
      )
    ) {
      return true;
    }
    if (
      !consumer ||
      !isNodeOfType(consumer, "VariableDeclarator") ||
      consumer.init !== candidate ||
      !consumer.parent ||
      !isNodeOfType(consumer.parent, "VariableDeclaration") ||
      consumer.parent.kind !== "const" ||
      !bindingValueRemainsCurrentAtConsumer(currentValue, resultCall, consumer, context.scopes)
    ) {
      return false;
    }
    const aliases: BindingPathAlias[] = [];
    collectBindingPathAliasesFromPattern(consumer.id, remainingPath, [], aliases);
    return aliases.some((alias) =>
      bindingPathIsRevokedBefore(
        { acquiredAt: consumer.range[1], binding: alias.binding },
        guardedValue,
        resultCall,
        beforeNode,
        alias.propertyPath,
        context,
        visitedStates,
      ),
    );
  });
};

const boundResultIsRevokedBefore = (
  resultCall: EsTreeNodeOfType<"CallExpression">,
  beforeNode: EsTreeNode,
  context: RuleContext,
  propertyPath: readonly string[] = [],
): boolean => {
  const resultExpression = findBoundCallResult(resultCall);
  if (!resultExpression) return false;
  const executionBoundary = context.cfg.enclosingFunction(resultCall);
  if (context.cfg.enclosingFunction(beforeNode) !== executionBoundary) return false;
  const producedValue = { acquiredAt: resultCall.range[1], binding: resultExpression };
  return bindingPathIsRevokedBefore(
    producedValue,
    producedValue,
    resultCall,
    beforeNode,
    propertyPath,
    context,
    new Set(),
  );
};

const cacheGetMatchesKey = (
  call: EsTreeNodeOfType<"CallExpression">,
  cacheSymbolId: number,
  keyExpression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(call.callee);
  const keyArgument = call.arguments[0];
  return Boolean(
    isNodeOfType(callee, "MemberExpression") &&
    getStaticPropertyName(callee) === "get" &&
    getModuleScopeCacheSymbolId(callee.object, scopes) === cacheSymbolId &&
    isAstNode(keyArgument) &&
    expressionRetainsCandidate(keyArgument, keyExpression, scopes),
  );
};

const cacheKeyIsRevokedBefore = (
  cacheSymbolId: number,
  keyExpression: EsTreeNode,
  beforeNode: EsTreeNode,
  index: ProgramDisposalIndex,
  context: RuleContext,
  propertyPath: readonly string[] = [],
): boolean =>
  index.callExpressions.some(
    (call) =>
      call.range[0] < beforeNode.range[0] &&
      cacheGetMatchesKey(call, cacheSymbolId, keyExpression, context.scopes) &&
      boundResultIsRevokedBefore(call, beforeNode, context, propertyPath),
  );

const expressionMatchesBindingPath = (
  expression: EsTreeNode,
  binding: EsTreeNode,
  propertyPath: readonly string[],
  scopes: ScopeAnalysis,
): boolean => {
  let candidate = stripParenExpression(expression);
  const observedPath: string[] = [];
  while (isNodeOfType(candidate, "MemberExpression")) {
    const propertyName = getStaticPropertyName(candidate);
    if (!propertyName) return false;
    observedPath.unshift(propertyName);
    candidate = stripParenExpression(candidate.object);
  }
  return (
    observedPath.length === propertyPath.length &&
    observedPath.every((propertyName, index) => propertyName === propertyPath[index]) &&
    expressionsReferToSameValue(candidate, binding, scopes)
  );
};

const statementAlwaysRevokesBindingPath = (
  statement: EsTreeNode,
  binding: EsTreeNode,
  propertyPath: readonly string[],
  scopes: ScopeAnalysis,
): boolean => {
  if (isNodeOfType(statement, "BlockStatement")) {
    for (const child of statement.body) {
      if (statementAlwaysRevokesBindingPath(child, binding, propertyPath, scopes)) return true;
      if (statementAlwaysExits(child) || statementCanBypassFollowingSibling(child)) return false;
    }
    return false;
  }
  if (isNodeOfType(statement, "IfStatement")) {
    return Boolean(
      statement.alternate &&
      statementAlwaysRevokesBindingPath(statement.consequent, binding, propertyPath, scopes) &&
      statementAlwaysRevokesBindingPath(statement.alternate, binding, propertyPath, scopes),
    );
  }
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const expression = stripParenExpression(statement.expression);
  const revokedExpression = isNodeOfType(expression, "CallExpression")
    ? expression.arguments[0]
    : null;
  return Boolean(
    isNodeOfType(expression, "CallExpression") &&
    isUrlMethodCall(expression, "revokeObjectURL", scopes) &&
    isAstNode(revokedExpression) &&
    expressionMatchesBindingPath(revokedExpression, binding, propertyPath, scopes),
  );
};

const callbackAlwaysRevokesRetention = (
  callback: EsTreeNode,
  retention: CacheRetention,
  scopes: ScopeAnalysis,
): boolean => {
  const candidate = stripParenExpression(callback);
  if (
    !isNodeOfType(candidate, "ArrowFunctionExpression") &&
    !isNodeOfType(candidate, "FunctionExpression")
  ) {
    return false;
  }
  const parameterIndex = retention.kind === "map-key" ? 1 : 0;
  const parameter = candidate.params[parameterIndex];
  if (!parameter || !isNodeOfType(parameter, "Identifier")) return false;
  const body = stripParenExpression(candidate.body);
  const revokedExpression = isNodeOfType(body, "CallExpression") ? body.arguments[0] : null;
  if (
    isNodeOfType(body, "CallExpression") &&
    isUrlMethodCall(body, "revokeObjectURL", scopes) &&
    isAstNode(revokedExpression)
  ) {
    return expressionMatchesBindingPath(
      revokedExpression,
      parameter,
      retention.propertyPath,
      scopes,
    );
  }
  return statementAlwaysRevokesBindingPath(body, parameter, retention.propertyPath, scopes);
};

const expressionIsRevokedBefore = (
  expression: EsTreeNode,
  beforeNode: EsTreeNode,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const executionBoundary = context.cfg.enclosingFunction(beforeNode);
  return index.callExpressions.some(
    (call) =>
      call.range[0] < beforeNode.range[0] &&
      context.cfg.enclosingFunction(call) === executionBoundary &&
      context.cfg.isUnconditionalFromEntry(call) &&
      isRevokeOfExpression(call, expression, context.scopes),
  );
};

const cacheClearIsSafe = (
  clearCall: EsTreeNodeOfType<"CallExpression">,
  store: EsTreeNodeOfType<"CallExpression">,
  cacheSymbolId: number,
  retention: CacheRetention,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const executionBoundary = context.cfg.enclosingFunction(clearCall);
  const hasForEachProtocol = index.callExpressions.some((call) => {
    if (
      call.range[0] <= store.range[1] ||
      call.range[0] >= clearCall.range[0] ||
      context.cfg.enclosingFunction(call) !== executionBoundary
    ) {
      return false;
    }
    const callee = stripParenExpression(call.callee);
    const callback = call.arguments[0];
    return Boolean(
      isNodeOfType(callee, "MemberExpression") &&
      getStaticPropertyName(callee) === "forEach" &&
      getModuleScopeCacheSymbolId(callee.object, context.scopes) === cacheSymbolId &&
      isAstNode(callback) &&
      callbackAlwaysRevokesRetention(callback, retention, context.scopes) &&
      context.cfg.isUnconditionalFromEntry(call),
    );
  });
  if (hasForEachProtocol) return true;
  return index.forOfStatements.some((loop) => {
    if (
      loop.range[0] <= store.range[1] ||
      loop.range[0] >= clearCall.range[0] ||
      context.cfg.enclosingFunction(loop) !== executionBoundary ||
      !context.cfg.isUnconditionalFromEntry(loop) ||
      !isNodeOfType(loop.left, "VariableDeclaration")
    ) {
      return false;
    }
    const declaration = loop.left.declarations[0];
    const right = stripParenExpression(loop.right);
    if (
      !declaration ||
      !isNodeOfType(declaration.id, "Identifier") ||
      !isNodeOfType(right, "CallExpression")
    ) {
      return false;
    }
    const valuesCallee = stripParenExpression(right.callee);
    const expectedIterationMethod = retention.kind === "map-key" ? "keys" : "values";
    return Boolean(
      isNodeOfType(valuesCallee, "MemberExpression") &&
      getStaticPropertyName(valuesCallee) === expectedIterationMethod &&
      getModuleScopeCacheSymbolId(valuesCallee.object, context.scopes) === cacheSymbolId &&
      retention.propertyPath.length === 0 &&
      statementAlwaysRevokesResult(loop.body, declaration.id, context.scopes),
    );
  });
};

const cacheEvictionIsSafe = (
  eviction: EsTreeNodeOfType<"CallExpression">,
  store: EsTreeNodeOfType<"CallExpression">,
  cacheSymbolId: number,
  retention: CacheRetention,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const callee = stripParenExpression(eviction.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const methodName = getStaticPropertyName(callee);
  if (methodName === "clear") {
    return cacheClearIsSafe(eviction, store, cacheSymbolId, retention, index, context);
  }
  const keyExpression = eviction.arguments[0];
  if (retention.kind === "set-element" || retention.kind === "map-key") {
    return Boolean(
      methodName === "delete" &&
      isAstNode(keyExpression) &&
      expressionIsRevokedBefore(keyExpression, eviction, index, context),
    );
  }
  if (retention.kind !== "map-value") return false;
  return Boolean(
    methodName === "delete" &&
    isAstNode(keyExpression) &&
    cacheKeyIsRevokedBefore(
      cacheSymbolId,
      keyExpression,
      eviction,
      index,
      context,
      retention.propertyPath,
    ),
  );
};

const cacheStoreHasSafeOwnership = (
  store: EsTreeNodeOfType<"CallExpression">,
  expression: EsTreeNode,
  cacheSymbolId: number,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const retention = getCacheRetention(store, expression, context.scopes);
  if (!retention) return false;
  const evictions = index.cacheEvictionsBySymbolId.get(cacheSymbolId) ?? [];
  if (
    !evictions.every((eviction) =>
      cacheEvictionIsSafe(eviction, store, cacheSymbolId, retention, index, context),
    )
  ) {
    return false;
  }
  const callee = stripParenExpression(store.callee);
  if (!isNodeOfType(callee, "MemberExpression") || getStaticPropertyName(callee) !== "set") {
    return true;
  }
  const keyExpression = store.arguments[0];
  if (!isAstNode(keyExpression)) return true;
  if (retention.kind === "map-key") return true;
  const executionBoundary = context.cfg.enclosingFunction(store);
  if (isNodeOfType(executionBoundary, "Program")) return true;
  return cacheKeyIsRevokedBefore(
    cacheSymbolId,
    keyExpression,
    store,
    index,
    context,
    retention.propertyPath,
  );
};

const moduleDisposesEveryReturnedResult = (
  createCall: EsTreeNode,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const enclosingFunction = findEnclosingFunction(createCall);
  if (!enclosingFunction) return false;
  const returnedExpression = analyzeContainingExpression(createCall).expressionRoot;
  const isExplicitReturn = isNodeOfType(returnedExpression.parent, "ReturnStatement");
  const isConciseArrowReturn =
    isNodeOfType(enclosingFunction, "ArrowFunctionExpression") &&
    stripParenExpression(enclosingFunction.body) === stripParenExpression(returnedExpression);
  if (!isExplicitReturn && !isConciseArrowReturn) {
    return false;
  }
  let didFindCall = false;
  let didFindUndisposedCall = false;
  for (const child of index.callsByInitializer.get(enclosingFunction) ?? []) {
    if (didFindUndisposedCall) break;
    didFindCall = true;
    const resultExpression =
      findBoundCallResult(child) ?? analyzeContainingExpression(child).expressionRoot;
    let didDisposeResult = false;
    const executionBoundary = context.cfg.enclosingFunction(child);
    const producedValues: ProducedValueBinding[] = [];
    const resultCandidate = stripParenExpression(resultExpression);
    if (isNodeOfType(resultCandidate, "Identifier") && scopes.symbolFor(resultCandidate)) {
      collectProvenValueBindings(resultCandidate, child.range[1], scopes, producedValues);
    } else {
      producedValues.push({ acquiredAt: child.range[1], binding: resultExpression });
    }
    for (const producedValue of producedValues) {
      if (didDisposeResult) break;
      const producedSymbol = scopes.symbolFor(producedValue.binding);
      const candidateConsumers = producedSymbol
        ? [
            ...(index.cacheStoresByRetainedSymbolId.get(producedSymbol.id) ?? []),
            ...(index.revokeCallsByArgumentSymbolId.get(producedSymbol.id) ?? []),
          ]
        : (() => {
            const ancestors: EsTreeNodeOfType<"CallExpression">[] = [];
            let ancestor = resultExpression.parent ?? null;
            while (ancestor && context.cfg.enclosingFunction(ancestor) === executionBoundary) {
              if (isNodeOfType(ancestor, "CallExpression")) ancestors.push(ancestor);
              ancestor = ancestor.parent ?? null;
            }
            return ancestors;
          })();
      for (const candidate of candidateConsumers) {
        if (didDisposeResult) break;
        if (
          isNodeReachableWithinFunction(candidate, context) &&
          bindingValueRemainsCurrentAtConsumer(producedValue, child, candidate, scopes) &&
          consumerIsGuaranteedAfterResult(
            candidate,
            child,
            producedValue,
            executionBoundary,
            context,
          )
        ) {
          if (isRevokeOfProducedBinding(candidate, producedValue.binding, scopes)) {
            didDisposeResult = true;
            continue;
          }
          if (!isCacheStoreOfExpression(candidate, producedValue.binding, scopes)) continue;
          const candidateCallee = stripParenExpression(candidate.callee);
          if (isNodeOfType(candidateCallee, "MemberExpression")) {
            const cacheSymbolId = getModuleScopeCacheSymbolId(candidateCallee.object, scopes);
            didDisposeResult =
              cacheSymbolId !== null &&
              cacheStoreHasSafeOwnership(
                candidate,
                producedValue.binding,
                cacheSymbolId,
                index,
                context,
              );
          }
        }
      }
    }
    if (
      !didDisposeResult &&
      boundaryHasExhaustiveDisposal(child, producedValues, executionBoundary, context)
    ) {
      didDisposeResult = true;
    }
    if (!didDisposeResult) {
      didFindUndisposedCall = true;
    }
  }
  return didFindCall && !didFindUndisposedCall;
};

const directCacheStoreHasSafeOwnership = (
  createCall: EsTreeNode,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const storedExpression = analyzeContainingExpression(createCall).expressionRoot;
  const store = storedExpression.parent;
  if (
    !store ||
    !isNodeOfType(store, "CallExpression") ||
    !isCacheStoreOfExpression(store, storedExpression, context.scopes)
  ) {
    return false;
  }
  const callee = stripParenExpression(store.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const cacheSymbolId = getModuleScopeCacheSymbolId(callee.object, context.scopes);
  return (
    cacheSymbolId !== null &&
    cacheStoreHasSafeOwnership(store, storedExpression, cacheSymbolId, index, context)
  );
};

const isStateSetterCallee = (
  callee: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const candidate = stripParenExpression(callee);
  if (isNodeOfType(candidate, "ConditionalExpression")) {
    return (
      isStateSetterCallee(candidate.consequent, scopes, new Set(visitedSymbolIds)) &&
      isStateSetterCallee(candidate.alternate, scopes, new Set(visitedSymbolIds))
    );
  }
  if (!isNodeOfType(candidate, "Identifier")) return false;
  if (isSetterIdentifier(candidate.name)) return true;
  const symbol = scopes.symbolFor(candidate);
  if (symbol?.kind !== "const" || !symbol.initializer || visitedSymbolIds.has(symbol.id)) {
    return false;
  }
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  return isStateSetterCallee(symbol.initializer, scopes, nextVisitedSymbolIds);
};

const SET_ATTRIBUTE_URL_NAMES = new Set(["href", "src"]);

const resolveStaticString = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): string | null => {
  const candidate = stripParenExpression(expression);
  if (isNodeOfType(candidate, "Literal") && typeof candidate.value === "string") {
    return candidate.value;
  }
  if (isNodeOfType(candidate, "TemplateLiteral") && candidate.expressions.length === 0) {
    return candidate.quasis[0]?.value.cooked ?? candidate.quasis[0]?.value.raw ?? null;
  }
  if (!isNodeOfType(candidate, "Identifier")) return null;
  const symbol = scopes.symbolFor(candidate);
  if (symbol?.kind !== "const" || !symbol.initializer || visitedSymbolIds.has(symbol.id)) {
    return null;
  }
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  return resolveStaticString(symbol.initializer, scopes, nextVisitedSymbolIds);
};

const getResolvedMemberPropertyName = (
  member: EsTreeNodeOfType<"MemberExpression">,
  scopes: ScopeAnalysis,
): string | null =>
  getStaticPropertyName(member) ??
  (member.computed && isAstNode(member.property)
    ? resolveStaticString(member.property, scopes)
    : null);

const isUrlSetAttributeCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  urlArgument: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(call.callee);
  if (!isNodeOfType(callee, "MemberExpression")) return false;
  const methodName = getResolvedMemberPropertyName(callee, scopes);
  if (methodName !== "setAttribute") return false;
  const [attributeName, attributeValue] = call.arguments;
  if (!isAstNode(attributeName) || !isAstNode(attributeValue)) return false;
  const resolvedAttributeName = resolveStaticString(attributeName, scopes);
  if (!resolvedAttributeName || !SET_ATTRIBUTE_URL_NAMES.has(resolvedAttributeName)) return false;
  return stripParenExpression(attributeValue) === stripParenExpression(urlArgument);
};

const isDirectIfBranchStatement = (candidate: EsTreeNode): boolean => {
  const statement = findTransparentExpressionRoot(candidate).parent ?? null;
  if (
    !statement ||
    (!isNodeOfType(statement, "ExpressionStatement") &&
      !isNodeOfType(statement, "VariableDeclaration"))
  ) {
    return false;
  }
  let container = statement.parent ?? null;
  if (container && isNodeOfType(container, "BlockStatement")) container = container.parent ?? null;
  return container !== null && isNodeOfType(container, "IfStatement");
};

const isNestedInReturnedValue = (node: EsTreeNode): boolean => {
  let current = findTransparentExpressionRoot(node);
  while (current.parent) {
    const resultExpression = findCallResultExpression(current);
    if (resultExpression !== current) {
      current = resultExpression;
      continue;
    }
    const parent = current.parent;
    if (isNodeOfType(parent, "ReturnStatement") && parent.argument === current) return true;
    if (
      isNodeOfType(parent, "ArrowFunctionExpression") &&
      stripParenExpression(parent.body) === stripParenExpression(current)
    ) {
      return true;
    }
    if (isNodeOfType(parent, "Property") && parent.value === current) {
      current = parent;
      continue;
    }
    if (
      (isNodeOfType(parent, "ObjectExpression") &&
        parent.properties.some((property) => property === current)) ||
      (isNodeOfType(parent, "ArrayExpression") &&
        parent.elements.some((element) => element === current)) ||
      (isNodeOfType(parent, "SpreadElement") && parent.argument === current)
    ) {
      current = findTransparentExpressionRoot(parent);
      continue;
    }
    if (isExpressionBranchOf(parent, current)) {
      current = findTransparentExpressionRoot(parent);
      continue;
    }
    return false;
  }
  return false;
};

const boundValueHasHardEscape = (
  binding: EsTreeNode,
  context: RuleContext,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const symbol = context.scopes.symbolFor(binding);
  if (!symbol || visitedSymbolIds.has(symbol.id)) return false;
  const nextVisitedSymbolIds = new Set(visitedSymbolIds);
  nextVisitedSymbolIds.add(symbol.id);
  return symbol.references.some((reference) => {
    const referenceRoot = findTransparentExpressionRoot(reference.identifier);
    const consumer = referenceRoot.parent;
    if (
      isNodeOfType(consumer, "VariableDeclarator") &&
      consumer.init === referenceRoot &&
      isNodeOfType(consumer.id, "Identifier") &&
      consumer.parent &&
      isNodeOfType(consumer.parent, "VariableDeclaration") &&
      consumer.parent.kind === "const"
    ) {
      return boundValueHasHardEscape(consumer.id, context, nextVisitedSymbolIds);
    }
    if (
      isNodeOfType(consumer, "AssignmentExpression") &&
      consumer.right === referenceRoot &&
      isNodeOfType(consumer.left, "MemberExpression") &&
      ESCAPE_ASSIGNMENT_TARGET_PROPERTIES.has(
        getResolvedMemberPropertyName(consumer.left, context.scopes) ?? "",
      )
    ) {
      return true;
    }
    if (isNestedInReturnedValue(referenceRoot)) return true;
    if (isNodeOfType(consumer, "JSXExpressionContainer") && consumer.parent) {
      return isNodeOfType(consumer.parent, "JSXAttribute");
    }
    return Boolean(
      isNodeOfType(consumer, "CallExpression") &&
      isUrlSetAttributeCall(consumer, referenceRoot, context.scopes),
    );
  });
};

const refOwnershipValuesMatch = (
  first: EsTreeNode,
  second: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (expressionsReferToSameValue(first, second, scopes)) return true;
  const firstRef = resolveReactRefSymbol(first, scopes);
  return Boolean(firstRef && resolveReactRefSymbol(second, scopes)?.id === firstRef.id);
};

const AMBIENT_REALM_NAMES = new Set([
  "document",
  "eval",
  "frames",
  "Function",
  "global",
  "globalThis",
  "Object",
  "opener",
  "parent",
  "Reflect",
  "self",
  "setInterval",
  "setTimeout",
  "top",
  "window",
]);
const REALM_ACCESS_PROPERTIES = new Set([
  "constructor",
  "contentDocument",
  "contentWindow",
  "defaultView",
  "document",
  "eval",
  "Function",
  "ownerDocument",
  "setInterval",
  "setTimeout",
  "view",
  "window",
]);
const directObjectUrlUseByScope = new WeakMap<ScopeAnalysis, boolean>();

const usesObjectUrlMethodsDirectly = (scopes: ScopeAnalysis): boolean => {
  const cached = directObjectUrlUseByScope.get(scopes);
  if (cached !== undefined) return cached;
  let onlyDirectUses = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!onlyDirectUses) return false;
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const key = isNodeOfType(node, "MemberExpression") ? node.property : node.key;
      const property = isNodeOfType(node, "MemberExpression")
        ? getStaticPropertyName(node)
        : getStaticPropertyKeyName(node, { allowComputedString: true });
      if (
        (node.computed && !isNodeOfType(stripParenExpression(key), "Literal")) ||
        property === "URL" ||
        (property && REALM_ACCESS_PROPERTIES.has(property))
      ) {
        onlyDirectUses = false;
      }
      return;
    }
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    if (AMBIENT_REALM_NAMES.has(node.name)) {
      onlyDirectUses = false;
      return false;
    }
    if (node.name !== "URL") return;
    const receiver = findTransparentExpressionRoot(node);
    const member = receiver.parent;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== receiver ||
      member.computed
    ) {
      onlyDirectUses = false;
      return false;
    }
    const method = getStaticPropertyName(member);
    const operation = findTransparentExpressionRoot(member).parent;
    onlyDirectUses =
      ((method === "createObjectURL" || method === "revokeObjectURL") &&
        isNodeOfType(operation, "CallExpression") &&
        stripParenExpression(operation.callee) === member) ||
      (method === "revokeObjectURL" &&
        isNodeOfType(operation, "UnaryExpression") &&
        operation.operator === "typeof");
  });
  directObjectUrlUseByScope.set(scopes, onlyDirectUses);
  return onlyDirectUses;
};

const isNativeObjectUrlRevokerAvailability = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const test = stripParenExpression(node);
  if (
    !isNodeOfType(test, "BinaryExpression") ||
    test.operator !== "===" ||
    !isNodeOfType(test.right, "Literal") ||
    test.right.value !== "function"
  ) {
    return false;
  }
  const typeCheck = stripParenExpression(test.left);
  if (!isNodeOfType(typeCheck, "UnaryExpression") || typeCheck.operator !== "typeof") {
    return false;
  }
  const method = stripParenExpression(typeCheck.argument);
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.computed ||
    !isNodeOfType(method.object, "Identifier") ||
    method.object.name !== "URL" ||
    getStaticPropertyName(method) !== "revokeObjectURL"
  ) {
    return false;
  }
  // The File API exposes creation and revocation on the same native URL object.
  return (
    isProvenUnmodifiedGlobalNamespaceReference(
      method.object,
      "URL",
      scopes,
      "createObjectURL",
      true,
    ) &&
    isProvenUnmodifiedGlobalNamespaceReference(
      method.object,
      "URL",
      scopes,
      "revokeObjectURL",
      true,
    ) &&
    usesObjectUrlMethodsDirectly(scopes)
  );
};

const refValueIsRevoked = (
  statement: EsTreeNode,
  reference: EsTreeNode,
  nextValue: EsTreeNode | null,
  scopes: ScopeAnalysis,
  allowNativeAvailabilityCheck = false,
): boolean => {
  if (isNodeOfType(statement, "BlockStatement"))
    return Boolean(
      statement.body[0] &&
      refValueIsRevoked(
        statement.body[0],
        reference,
        nextValue,
        scopes,
        allowNativeAvailabilityCheck,
      ),
    );
  if (isNodeOfType(statement, "IfStatement")) {
    let test = stripParenExpression(statement.test);
    if (
      isNodeOfType(test, "LogicalExpression") &&
      test.operator === "&&" &&
      allowNativeAvailabilityCheck &&
      isNativeObjectUrlRevokerAvailability(test.right, scopes)
    ) {
      test = stripParenExpression(test.left);
    }
    const guard =
      isNodeOfType(test, "LogicalExpression") && test.operator === "&&" ? test.left : test;
    if (!refOwnershipValuesMatch(guard, reference, scopes)) return false;
    if (guard !== test) {
      if (
        !isNodeOfType(test, "LogicalExpression") ||
        !isNodeOfType(test.right, "BinaryExpression") ||
        test.right.operator !== "!==" ||
        !nextValue ||
        !refOwnershipValuesMatch(test.right.left, reference, scopes) ||
        !refOwnershipValuesMatch(test.right.right, nextValue, scopes)
      )
        return false;
    }
    return refValueIsRevoked(
      statement.consequent,
      reference,
      nextValue,
      scopes,
      allowNativeAvailabilityCheck,
    );
  }
  return (
    isNodeOfType(statement, "ExpressionStatement") &&
    isNodeOfType(statement.expression, "CallExpression") &&
    isUrlMethodCall(statement.expression, "revokeObjectURL", scopes) &&
    Boolean(
      statement.expression.arguments[0] &&
      refOwnershipValuesMatch(statement.expression.arguments[0], reference, scopes),
    )
  );
};

const refStoreHasReplacementCleanup = (
  store: EsTreeNode,
  reference: EsTreeNode,
  nextValue: EsTreeNode,
  isArray: boolean,
  scopes: ScopeAnalysis,
  allowNativeAvailabilityCheck = false,
): boolean => {
  const statement = store.parent;
  const block = statement?.parent;
  if (!isNodeOfType(statement, "ExpressionStatement") || !isNodeOfType(block, "BlockStatement"))
    return false;
  const position = block.body.findIndex((child) => child === statement);
  const previous = block.body[position - 1];
  if (!previous) return false;
  if (!isArray)
    return refValueIsRevoked(previous, reference, nextValue, scopes, allowNativeAvailabilityCheck);
  const declaration = block.body[position - 2];
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1
  )
    return false;
  const item = declaration.declarations[0];
  const pop = item.init;
  return (
    isNodeOfType(item.id, "Identifier") &&
    isNodeOfType(pop, "CallExpression") &&
    isNodeOfType(pop.callee, "MemberExpression") &&
    getStaticPropertyName(pop.callee) === "pop" &&
    refOwnershipValuesMatch(pop.callee.object, reference, scopes) &&
    refValueIsRevoked(previous, item.id, null, scopes)
  );
};

const getTopLevelReactEffectStatement = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"ExpressionStatement"> | null => {
  const callee = call.callee;
  if (!isNodeOfType(callee, "Identifier") || !isReactApiCall(call, "useEffect", scopes)) {
    return null;
  }
  const specifier = scopes.symbolFor(callee)?.declarationNode;
  const declaration = specifier?.parent;
  if (
    !isNodeOfType(specifier, "ImportSpecifier") ||
    specifier.importKind === "type" ||
    !isNodeOfType(declaration, "ImportDeclaration") ||
    declaration.importKind === "type" ||
    declaration.source.value !== "react"
  ) {
    return null;
  }
  const statement = findTransparentExpressionRoot(call).parent;
  const owner = findEnclosingFunction(call);
  return isFunctionLike(owner) &&
    isNodeOfType(statement, "ExpressionStatement") &&
    statement.parent === owner.body
    ? statement
    : null;
};

const getCreationEffectStatement = (
  createCall: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"ExpressionStatement"> | null => {
  const callback = findEnclosingFunction(createCall);
  if (!isFunctionLike(callback) || callback.async || callback.generator) return null;
  const callbackRoot = findTransparentExpressionRoot(callback);
  const call = callbackRoot.parent;
  if (!isNodeOfType(call, "CallExpression") || call.arguments[0] !== callbackRoot) return null;
  return getTopLevelReactEffectStatement(call, scopes);
};

const refStoreHasUnmountCleanup = (
  reference: EsTreeNode,
  store: EsTreeNode,
  isArray: boolean,
  index: ProgramDisposalIndex,
  context: RuleContext,
  creationEffect?: EsTreeNodeOfType<"ExpressionStatement">,
): boolean => {
  const ref = resolveReactRefSymbol(reference, context.scopes);
  if (!ref || ref.references.some((usage) => usage.flag !== "read")) return false;
  const initializer = ref.initializer;
  if (!isNodeOfType(initializer, "CallExpression")) return false;
  const initialValue = initializer.arguments[0];
  if (
    isArray
      ? !isNodeOfType(initialValue, "ArrayExpression") || initialValue.elements.length !== 0
      : Boolean(
          initialValue &&
          !(isNodeOfType(initialValue, "Literal") && initialValue.value === null) &&
          !(
            isNodeOfType(initialValue, "Identifier") &&
            initialValue.name === "undefined" &&
            !context.scopes.symbolFor(initialValue)
          ),
        )
  )
    return false;
  const cleanup = index.callExpressions.flatMap((call) => {
    if (
      !isReactApiCall(call, "useEffect", context.scopes) ||
      !isNodeOfType(call.arguments[1], "ArrayExpression") ||
      call.arguments[1].elements.length !== 0
    )
      return [];
    const effect = getEffectCallback(call, context.scopes);
    if (
      !effect ||
      !isFunctionLike(effect) ||
      effect.async ||
      effect.generator ||
      findEnclosingFunction(call) !== findEnclosingFunction(initializer)
    )
      return [];
    if (creationEffect) {
      const registration = getTopLevelReactEffectStatement(call, context.scopes);
      if (
        !registration ||
        stripParenExpression(call.arguments[0] as EsTreeNode) !== effect ||
        registration.parent !== creationEffect.parent ||
        registration.range[0] >= creationEffect.range[0]
      ) {
        return [];
      }
    }
    const returned =
      isNodeOfType(effect.body, "BlockStatement") &&
      effect.body.body.length === 1 &&
      isNodeOfType(effect.body.body[0], "ReturnStatement")
        ? effect.body.body[0].argument
        : effect.body;
    if (!returned || !isFunctionLike(returned) || returned.async || returned.generator) return [];
    const body = returned.body;
    const first = isNodeOfType(body, "BlockStatement") ? body.body[0] : body;
    if (!first) return [];
    if (!isArray)
      return refValueIsRevoked(first, reference, null, context.scopes, Boolean(creationEffect))
        ? [returned]
        : [];
    const expression = isNodeOfType(first, "ExpressionStatement") ? first.expression : first;
    if (
      !isNodeOfType(expression, "CallExpression") ||
      !isNodeOfType(expression.callee, "MemberExpression") ||
      getStaticPropertyName(expression.callee) !== "forEach" ||
      !refOwnershipValuesMatch(expression.callee.object, reference, context.scopes)
    )
      return [];
    const callback = expression.arguments[0];
    return callback &&
      callbackAlwaysRevokesRetention(
        callback,
        { kind: "set-element", propertyPath: [] },
        context.scopes,
      )
      ? [returned]
      : [];
  })[0];
  if (!cleanup) return false;
  return ref.references.every((usage) => {
    const member = usage.identifier.parent;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== usage.identifier ||
      getStaticPropertyName(member) !== "current"
    )
      return false;
    const consumer = member.parent;
    if (isNodeOfType(consumer, "AssignmentExpression") && consumer.left === member) {
      if (consumer === store) return consumer.operator === "=";
      if (consumer.operator !== "=") return false;
      if (
        !isArray &&
        refStoreHasReplacementCleanup(
          consumer,
          member,
          consumer.right,
          false,
          context.scopes,
          Boolean(creationEffect),
        )
      )
        return true;
      const previousStatement = consumer.parent?.parent;
      if (
        !isAstDescendant(consumer, cleanup) &&
        !(
          isNodeOfType(previousStatement, "BlockStatement") &&
          refValueIsRevoked(
            previousStatement,
            member,
            null,
            context.scopes,
            Boolean(creationEffect),
          )
        )
      )
        return false;
      const value = consumer.right;
      return isArray
        ? isNodeOfType(value, "ArrayExpression") && value.elements.length === 0
        : (isNodeOfType(value, "Literal") && value.value === null) ||
            (isNodeOfType(value, "Identifier") &&
              value.name === "undefined" &&
              !context.scopes.symbolFor(value));
    }
    if (
      isNodeOfType(consumer, "UpdateExpression") ||
      (isNodeOfType(consumer, "UnaryExpression") && consumer.operator === "delete")
    )
      return false;
    if (isArray && isNodeOfType(consumer, "MemberExpression")) {
      const call = consumer.parent;
      if (!isNodeOfType(call, "CallExpression") || call.callee !== consumer) return false;
      if (call === store) return true;
      if (getStaticPropertyName(consumer) === "push")
        return Boolean(
          call.arguments.length === 1 &&
          refStoreHasReplacementCleanup(call, member, call.arguments[0], true, context.scopes),
        );
      if (getStaticPropertyName(consumer) === "forEach") return isAstDescendant(call, cleanup);
      if (getStaticPropertyName(consumer) === "pop") {
        const declaration = call.parent?.parent;
        const block = declaration?.parent;
        if (!isNodeOfType(block, "BlockStatement")) return false;
        const following = block.body[block.body.findIndex((child) => child === declaration) + 2];
        const push = isNodeOfType(following, "ExpressionStatement") ? following.expression : null;
        return Boolean(
          isNodeOfType(push, "CallExpression") &&
          isNodeOfType(push.callee, "MemberExpression") &&
          getStaticPropertyName(push.callee) === "push" &&
          refOwnershipValuesMatch(push.callee.object, reference, context.scopes) &&
          push.arguments.length === 1 &&
          refStoreHasReplacementCleanup(push, reference, push.arguments[0], true, context.scopes),
        );
      }
      return false;
    }
    if (isNodeOfType(consumer, "CallExpression"))
      return isUrlMethodCall(consumer, "revokeObjectURL", context.scopes);
    return (
      (isNodeOfType(consumer, "IfStatement") && consumer.test === member) ||
      isNodeOfType(consumer, "LogicalExpression") ||
      isNodeOfType(consumer, "BinaryExpression")
    );
  });
};

const refOwnedCreationIsDisposed = (
  createCall: EsTreeNodeOfType<"CallExpression">,
  index: ProgramDisposalIndex,
  context: RuleContext,
): boolean => {
  const binding = findBoundCallResult(createCall);
  const symbol = binding ? context.scopes.symbolFor(binding) : null;
  if (!binding || !symbol) return false;
  const producedValue = { binding, acquiredAt: createCall.range[1] };
  return symbol.references.some((usage) => {
    const consumer = usage.identifier.parent;
    if (
      !consumer ||
      !bindingValueRemainsCurrentAtConsumer(producedValue, createCall, consumer, context.scopes) ||
      !consumerIsGuaranteedAfterResult(
        consumer,
        createCall,
        producedValue,
        context.cfg.enclosingFunction(createCall),
        context,
      )
    )
      return false;
    let store = consumer;
    let nextValue: EsTreeNode = usage.identifier;
    if (isNodeOfType(consumer, "CallExpression") && isNodeOfType(consumer.callee, "Identifier")) {
      const helperSymbol = context.scopes.symbolFor(consumer.callee);
      if (helperSymbol?.references.some((reference) => reference.flag !== "read")) return false;
      const helperInitializer = helperSymbol?.initializer;
      const helper =
        isNodeOfType(helperInitializer, "CallExpression") &&
        isReactApiCall(helperInitializer, "useCallback", context.scopes)
          ? getEffectCallback(helperInitializer, context.scopes)
          : resolveStaticLocalCallFunction(consumer, context.scopes);
      if (
        !helper ||
        !isFunctionLike(helper) ||
        helper.async ||
        helper.generator ||
        !isNodeOfType(helper.body, "BlockStatement") ||
        consumer.arguments.length !== 1 ||
        !isNodeOfType(helper.params[0], "Identifier")
      )
        return false;
      nextValue = helper.params[0];
      const assignment = helper.body.body[1];
      if (!isNodeOfType(assignment, "ExpressionStatement")) return false;
      store = assignment.expression;
    }
    const isArray =
      isNodeOfType(store, "CallExpression") &&
      isNodeOfType(store.callee, "MemberExpression") &&
      getStaticPropertyName(store.callee) === "push";
    let reference: EsTreeNode | null = null;
    if (
      isNodeOfType(store, "AssignmentExpression") &&
      store.operator === "=" &&
      refOwnershipValuesMatch(store.right, nextValue, context.scopes)
    )
      reference = store.left;
    else if (
      isArray &&
      isNodeOfType(store, "CallExpression") &&
      isNodeOfType(store.callee, "MemberExpression") &&
      store.arguments.length === 1 &&
      refOwnershipValuesMatch(store.arguments[0], nextValue, context.scopes)
    )
      reference = store.callee.object;
    if (!reference) return false;
    if (
      refStoreHasReplacementCleanup(store, reference, nextValue, isArray, context.scopes) &&
      refStoreHasUnmountCleanup(reference, store, isArray, index, context)
    ) {
      return true;
    }

    // Register the disposer before the allocation effect can throw after storing the URL.
    const creationEffect = isArray ? null : getCreationEffectStatement(createCall, context.scopes);
    return Boolean(
      creationEffect &&
      refStoreHasReplacementCleanup(store, reference, nextValue, false, context.scopes, true) &&
      refStoreHasUnmountCleanup(reference, store, false, index, context, creationEffect),
    );
  });
};

const escapeIsLeaky = (callNode: EsTreeNode, context: RuleContext): boolean => {
  const containingExpression = analyzeContainingExpression(callNode);
  const topNode = containingExpression.expressionRoot;
  const guarded = containingExpression.isGuarded;
  const parent = topNode.parent ?? null;
  if (!parent) return false;
  const storedResultIsGuarded = guarded || isDirectIfBranchStatement(parent);

  if (
    isNodeOfType(parent, "AssignmentExpression") &&
    stripParenExpression(parent.right) === stripParenExpression(topNode)
  ) {
    const target = parent.left;
    if (
      isNodeOfType(target, "MemberExpression") &&
      ESCAPE_ASSIGNMENT_TARGET_PROPERTIES.has(
        getResolvedMemberPropertyName(target, context.scopes) ?? "",
      )
    ) {
      return true;
    }
    // The guarded creation assigned to a pre-declared variable is the same
    // "object URL for fetched data" leak as the guarded VariableDeclarator.
    if (isNodeOfType(target, "Identifier")) {
      return storedResultIsGuarded || boundValueHasHardEscape(target, context);
    }
    return false;
  }

  if (isNodeOfType(parent, "ReturnStatement")) return true;
  if (isNestedInReturnedValue(topNode)) return true;

  if (
    isNodeOfType(parent, "ArrowFunctionExpression") &&
    stripParenExpression(parent.body) === stripParenExpression(topNode)
  ) {
    return true;
  }

  if (isNodeOfType(parent, "JSXExpressionContainer") && parent.parent) {
    return isNodeOfType(parent.parent, "JSXAttribute");
  }

  // A conditional/logical creation stored in a variable is the
  // "object URL for fetched data, kept in state" leak; an unguarded
  // `const x = URL.createObjectURL(file)` is the ambiguous
  // avatar/preview case the spec keeps quiet.
  if (
    isNodeOfType(parent, "VariableDeclarator") &&
    parent.init &&
    stripParenExpression(parent.init) === stripParenExpression(topNode)
  ) {
    return (
      storedResultIsGuarded ||
      (isNodeOfType(parent.id, "Identifier") && boundValueHasHardEscape(parent.id, context))
    );
  }

  // Passed directly to a state setter (`setImageUrl(URL.createObjectURL(...))`)
  // or set as an element URL attribute (`a.setAttribute('href', ...)`).
  if (isNodeOfType(parent, "CallExpression")) {
    if (isStateSetterCallee(parent.callee, context.scopes)) return true;
    if (isUrlSetAttributeCall(parent, topNode, context.scopes)) return true;
    if (isCacheStoreOfExpression(parent, topNode, context.scopes)) return true;
  }

  return false;
};

// Flags `URL.createObjectURL(...)` whose produced URL escapes (assigned to
// an element `href`/`src` directly or via `setAttribute`, stored into a ref,
// returned, rendered inline in JSX, passed to a state setter, or a guarded
// value bound to a variable — declared or assigned)
// when no matching cleanup is proven after creation. The blob URL pins its
// Blob/File in memory until revoked, so an un-revoked URL leaks.
export const noCreateObjectUrlWithoutRevoke = defineRule({
  id: "no-create-object-url-without-revoke",
  title: "createObjectURL without revokeObjectURL",
  tags: ["test-noise"],
  severity: "warn",
  category: "Performance",
  recommendation:
    "Call `URL.revokeObjectURL(url)` once the object URL is no longer needed (after the download, in a `useEffect` cleanup, or on unmount). An object URL keeps its Blob/File alive for the document lifetime until it is revoked.",
  create: (context: RuleContext) => {
    let programRoot: EsTreeNode | null = null;
    let programDisposalIndex: ProgramDisposalIndex | null = null;
    return {
      Program(node: EsTreeNodeOfType<"Program">) {
        programRoot = node;
      },
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (!isUrlMethodCall(node, "createObjectURL", context.scopes)) return;
        if (!escapeIsLeaky(node, context)) return;
        if (isInClosedBooleanCallbackDeadBranch(node, context)) return;
        if (boundCreationIsDisposed(node, context)) return;
        if (asyncEffectPrivateBlobCreationIsDisposed(node, context)) return;
        if (programRoot) {
          programDisposalIndex ??= buildProgramDisposalIndex(programRoot, context);
          if (refOwnedCreationIsDisposed(node, programDisposalIndex, context)) return;
          if (directCacheStoreHasSafeOwnership(node, programDisposalIndex, context)) return;
          if (moduleDisposesEveryReturnedResult(node, programDisposalIndex, context)) return;
        }
        context.report({ node, message: MESSAGE });
      },
    };
  },
});
