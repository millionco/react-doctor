import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { hasClosedReactCollectionRuntime } from "../../utils/has-closed-react-set-runtime.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { hasReadonlySymbolReferences } from "../../utils/has-readonly-symbol-references.js";
import { isDirectNamedReactHookCall } from "../../utils/is-direct-named-react-hook-call.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { hasStockReactStateProvider } from "../../utils/react-state-provider-snapshot.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { walkAst } from "../../utils/walk-ast.js";
import { unwrapExpression } from "./exhaustive-deps-low-level.js";

const getDirectArrowResult = (callback: EsTreeNode | null | undefined, parameterCount: number) => {
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== parameterCount
  ) {
    return null;
  }
  const result = getSingleReturnExpression(callback);
  return result && unwrapExpression(result);
};

const isSimpleMapEntry = (
  entry: EsTreeNode | null,
  declaredSeeds: ReadonlySet<SymbolDescriptor>,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(entry, "ArrayExpression") || entry.elements.length !== 2) return false;
  const [key, value] = entry.elements;
  if (!isNodeOfType(key, "Literal")) return false;
  if (isNodeOfType(value, "Literal")) return true;
  if (!isNodeOfType(value, "Identifier")) return false;
  const resolved = scopes.symbolFor(value);
  return resolved !== null && declaredSeeds.has(resolved);
};

const closedMapProviders = new WeakMap<ScopeAnalysis, EsTreeNode | null>();

const readClosedMapProvider = (context: RuleContext): EsTreeNode | null => {
  const { scopes } = context;
  if (!hasClosedReactCollectionRuntime(context, "Map")) return null;
  let provider: EsTreeNode | null = null;
  let closed = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!closed) return false;
    if (
      !isNodeOfType(node, "Identifier") ||
      node.name !== "Map" ||
      !scopes.isGlobalReference(node)
    ) {
      return;
    }
    if (
      provider === null &&
      isNodeOfType(node.parent, "NewExpression") &&
      node.parent.callee === node
    ) {
      provider = node;
      return;
    }
    closed = false;
    return false;
  });
  return closed ? provider : null;
};

const hasClosedMapProvider = (constructor: EsTreeNode, context: RuleContext): boolean => {
  const { scopes } = context;
  if (!closedMapProviders.has(scopes)) {
    closedMapProviders.set(scopes, readClosedMapProvider(context));
  }
  return closedMapProviders.get(scopes) === constructor;
};

export const findPrivateMapMemoReadCoverage = (
  hook: EsTreeNodeOfType<"CallExpression">,
  missingKeys: ReadonlyArray<string>,
  context: RuleContext,
): string | null => {
  const { scopes } = context;
  if (
    missingKeys.length !== 1 ||
    hook.arguments.length !== 2 ||
    !isDirectNamedReactHookCall(hook, "useMemo", scopes)
  ) {
    return null;
  }
  const owner = findEnclosingFunction(hook);
  const [callback, deps] = hook.arguments;
  const helperCall = getDirectArrowResult(callback, 0);
  if (
    !owner ||
    !isNodeOfType(deps, "ArrayExpression") ||
    deps.elements.length !== 1 ||
    !isNodeOfType(deps.elements[0], "Identifier") ||
    !isNodeOfType(helperCall, "CallExpression") ||
    helperCall.optional ||
    !isNodeOfType(helperCall.callee, "Identifier") ||
    helperCall.callee.name !== missingKeys[0] ||
    helperCall.arguments.length !== 1 ||
    !isNodeOfType(helperCall.arguments[0], "Literal")
  ) {
    return null;
  }
  const helper = scopes.symbolFor(helperCall.callee);
  const dependency = deps.elements[0];
  const receiver = scopes.symbolFor(dependency);
  if (
    !helper ||
    !receiver ||
    findEnclosingFunction(helper.bindingIdentifier) !== owner ||
    findEnclosingFunction(receiver.bindingIdentifier) !== owner
  ) {
    return null;
  }
  const reader = getDirectConstInitializer(helper);
  const lookup = getDirectArrowResult(reader, 1);
  if (
    !isNodeOfType(reader, "ArrowFunctionExpression") ||
    !isNodeOfType(reader.params[0], "Identifier") ||
    !isNodeOfType(lookup, "CallExpression") ||
    lookup.optional ||
    !isNodeOfType(lookup.callee, "MemberExpression") ||
    lookup.callee.computed ||
    lookup.callee.optional ||
    !isNodeOfType(lookup.callee.property, "Identifier") ||
    lookup.callee.property.name !== "get" ||
    !isNodeOfType(lookup.callee.object, "Identifier") ||
    scopes.symbolFor(lookup.callee.object) !== receiver ||
    lookup.arguments.length !== 1 ||
    !isNodeOfType(lookup.arguments[0], "Identifier") ||
    scopes.symbolFor(lookup.arguments[0])?.bindingIdentifier !== reader.params[0]
  ) {
    return null;
  }
  const allocationHook = getDirectConstInitializer(receiver);
  if (
    !isNodeOfType(allocationHook, "CallExpression") ||
    allocationHook.arguments.length !== 2 ||
    !isDirectNamedReactHookCall(allocationHook, "useMemo", scopes)
  ) {
    return null;
  }
  const [factory, allocationDeps] = allocationHook.arguments;
  const allocation = getDirectArrowResult(factory, 0);
  if (
    !isNodeOfType(allocationDeps, "ArrayExpression") ||
    allocationDeps.elements.length === 0 ||
    !isNodeOfType(allocation, "NewExpression") ||
    !isNodeOfType(allocation.callee, "Identifier") ||
    allocation.callee.name !== "Map" ||
    !scopes.isGlobalReference(allocation.callee) ||
    allocation.arguments.length !== 1 ||
    !isNodeOfType(allocation.arguments[0], "ArrayExpression")
  ) {
    return null;
  }

  const declaredSeeds = new Set<SymbolDescriptor>();
  for (const dependency of allocationDeps.elements) {
    if (!isNodeOfType(dependency, "Identifier")) return null;
    const seed = scopes.symbolFor(dependency);
    if (seed?.kind !== "parameter" || findEnclosingFunction(seed.bindingIdentifier) !== owner) {
      return null;
    }
    declaredSeeds.add(seed);
  }
  if (
    !allocation.arguments[0].elements.every((entry) =>
      isSimpleMapEntry(entry, declaredSeeds, scopes),
    )
  ) {
    return null;
  }

  // The only receiver uses are the native lookup and its exact memo input.
  // A different receiver, replaced method, alias, or escape voids that proof.
  const read = lookup.callee.object;
  const call = helperCall.callee;
  return helper.references.length === 1 &&
    helper.references[0]?.identifier === call &&
    hasReadonlySymbolReferences(helper) &&
    receiver.references.length === 2 &&
    receiver.references.every(
      ({ identifier }) => identifier === read || identifier === dependency,
    ) &&
    hasReadonlySymbolReferences(receiver) &&
    hasCompleteSymbolReferences(helper, scopes.rootScope.node, scopes) &&
    hasCompleteSymbolReferences(receiver, scopes.rootScope.node, scopes) &&
    hasClosedMapProvider(allocation.callee, context) &&
    hasStockReactStateProvider(context)
    ? call.name
    : null;
};
