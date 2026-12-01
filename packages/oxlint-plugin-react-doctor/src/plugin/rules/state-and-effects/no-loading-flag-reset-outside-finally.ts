import * as path from "node:path";
import { findNearestPackageDirectory } from "../../utils/read-nearest-package-manifest.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import {
  hasStaticViteModuleResolution,
  resolveUniqueViteRelativeModule,
} from "../../utils/has-static-vite-module-resolution.js";
import { isProvenGlobalNamespaceReference } from "../../utils/is-proven-global-namespace-reference.js";
import {
  isGlobalNamespaceUnmodified,
  isProvenUnmodifiedGlobalNamespaceReference,
} from "../../utils/is-proven-unmodified-global-namespace-reference.js";
import { collectLoadingLifecycleResets } from "../../utils/collect-loading-lifecycle-resets.js";
import { resolveConstIdentifierAlias } from "../../utils/resolve-const-identifier-alias.js";
import { isNodeOnUnconditionalPath } from "../../utils/is-node-on-unconditional-path.js";
import { doNodesCoverEveryPathAfterNode } from "../../utils/do-nodes-cover-every-path-after-node.js";
import { EMPTY_RULE_VISITORS } from "../../utils/empty-rule-visitors.js";
import { EFFECT_HOOK_NAMES } from "../../constants/react.js";
import { analyzeScopes, type ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { collectReturnedCleanupFunctions } from "../../utils/collect-returned-cleanup-functions.js";
import { collectConstAliasSymbols } from "../../utils/collect-const-alias-symbols.js";
import { defineRule } from "../../utils/define-rule.js";
import { doNodesCoverEveryPathFromFunctionEntry } from "../../utils/do-nodes-cover-every-path-from-function-entry.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getImportDeclarationForSymbol } from "../../utils/get-import-declaration-for-symbol.js";
import { getImportBindingForName } from "../../utils/find-import-source-for-name.js";
import { findVariableInitializer } from "../../utils/find-variable-initializer.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getReactUseCallbackCall } from "../../utils/get-react-use-callback-call.js";
import { getRuntimeStaticDependencySource } from "../../utils/get-runtime-static-dependency-source.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { isTypeScriptTypePosition } from "../../utils/is-typescript-type-position.js";

import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import {
  chainCarriesRejectionHandler,
  isDefinitelyNonThenableValue,
  isInsideNonRethrowingTry,
  isNeverRejectingHelperCall,
  isNonRejectingPromiseConstruction,
  isPromiseResolveCall,
  subtreeContainsThrow,
} from "../../utils/is-never-rejecting-expression.js";
import { isDeclaredPromiseReturningProp } from "../../utils/is-declared-promise-returning-prop.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { nodeDominatesNode } from "../../utils/node-dominates-node.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { getResolvedStaticPropertyName } from "../../utils/get-resolved-static-property-name.js";
import { isProvenNonThrowingBuiltInCall } from "../../utils/is-proven-non-throwing-built-in-call.js";
import { isProvenPromiseExpression } from "../../utils/is-proven-promise-expression.js";
import { isClosedReactHookCall } from "../../utils/is-closed-react-hook-call.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { isReadonlyNamedReactCall } from "../../utils/is-readonly-named-react-call.js";
import { isSymbolReadOnly } from "../../utils/is-symbol-read-only.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { isReactHookResultReference } from "../../utils/is-react-hook-result-reference.js";
import type { ResolvedCrossFileExport } from "../../utils/resolve-cross-file-export.js";
import { resolveCrossFileExport } from "../../utils/resolve-cross-file-export.js";
import { resolveExactLocalFunction } from "../../utils/resolve-exact-local-function.js";
import { resolveExpressionKey } from "../../utils/resolve-expression-key.js";
import type { RuleContext } from "../../utils/rule-context.js";
import type { RuleVisitors } from "../../utils/rule-visitors.js";
import { serializeReferenceKey } from "../../utils/serialize-reference-key.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { subtreeCanThrowSynchronously } from "../../utils/subtree-can-throw-synchronously.js";
import { walkAst } from "../../utils/walk-ast.js";
import { walkOwnFunctionScope } from "../../utils/walk-own-function-scope.js";
import { walkSynchronousCallbackFlow } from "../../utils/walk-synchronous-callback-flow.js";
import { isMatchingSpinnerParameterReset } from "./utils/is-matching-spinner-parameter-reset.js";

const MESSAGE =
  "This resets a loading/busy flag only on the success path: if the awaited call rejects the reset never runs and the flag stays stuck truthy (a spinner that never stops, a button disabled forever). Move the reset into a `finally` block, or mirror it on every catch, so it clears on rejection too.";
const FULFILLMENT_ONLY_RESET_MESSAGE =
  "This promise clears the loading flag only on fulfillment. If the submission rejects, the flag stays set. Clear it in a `.finally()` handler or reset it on both outcomes.";
const TEST_FILE_BASENAME_SUFFIXES: ReadonlyArray<string> = [".test.", ".spec.", ".cy."];

const TEST_FILE_PATH_SEGMENTS: ReadonlyArray<string> = [
  "/__tests__/",
  "/__test__/",
  "/__mocks__/",
  "/tests/",
  "/test/",
];

const isTestFileFilename = (rawFilename: string | undefined): boolean => {
  if (!rawFilename) return false;
  const filename = rawFilename.replaceAll("\\", "/");
  const lastSlash = filename.lastIndexOf("/");
  const basename = lastSlash === -1 ? filename : filename.slice(lastSlash + 1);
  if (TEST_FILE_BASENAME_SUFFIXES.some((suffix) => basename.includes(suffix))) return true;
  const rootedFilename = filename.startsWith("/") ? filename : `/${filename}`;
  return TEST_FILE_PATH_SEGMENTS.some((segment) => rootedFilename.includes(segment));
};

const LOADING_FLAG_SETTER_PATTERN =
  /(loading|busy|submitting|saving|pending|fetching|processing|uploading|spinner|disabl|refreshing|updating|inflight|working|posting|sending|deleting)/i;
const STATE_HOOK_NAMES = new Set(["useState", "useReducer"]);
const USE_REF_HOOK_NAMES = new Set(["useRef"]);
const getNodeStart = (node: EsTreeNode): number | null => {
  const start = (node as { start?: unknown }).start;
  return typeof start === "number" ? start : null;
};

const getNodeEnd = (node: EsTreeNode): number | null => {
  const end = (node as { end?: unknown }).end;
  return typeof end === "number" ? end : null;
};
const getSetterBooleanValue = (
  node: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): { setterKey: string; setterName: string; value: boolean } | null => {
  if (!isNodeOfType(node.callee, "Identifier")) return null;
  if (
    !isReactHookResultReference(node.callee, STATE_HOOK_NAMES, 1, context.scopes) &&
    !context.scopes.isGlobalReference(node.callee)
  ) {
    return null;
  }
  const setterKey = resolveExpressionKey(node.callee, context);
  if (!setterKey) return null;
  let setterSymbol = context.scopes.symbolFor(node.callee);
  const visitedSymbolIds = new Set<number>();
  while (
    setterSymbol?.kind === "const" &&
    setterSymbol.initializer &&
    !visitedSymbolIds.has(setterSymbol.id)
  ) {
    visitedSymbolIds.add(setterSymbol.id);
    const initializer = stripParenExpression(setterSymbol.initializer);
    if (!isNodeOfType(initializer, "Identifier")) break;
    setterSymbol = context.scopes.symbolFor(initializer);
  }
  const setterName = isNodeOfType(setterSymbol?.bindingIdentifier, "Identifier")
    ? setterSymbol.bindingIdentifier.name
    : node.callee.name;
  const firstArgument = node.arguments[0];
  if (!firstArgument) return null;
  const strippedArgument = stripParenExpression(firstArgument);
  if (isNodeOfType(strippedArgument, "Literal")) {
    if (typeof strippedArgument.value !== "boolean") return null;
    return { setterKey, setterName, value: strippedArgument.value };
  }
  if (
    isNodeOfType(strippedArgument, "ArrowFunctionExpression") &&
    !isNodeOfType(strippedArgument.body, "BlockStatement")
  ) {
    const returnedValue = stripParenExpression(strippedArgument.body);
    if (isNodeOfType(returnedValue, "Literal") && typeof returnedValue.value === "boolean") {
      return { setterKey, setterName, value: returnedValue.value };
    }
  }
  return null;
};
const classifyResetContext = (
  callNode: EsTreeNode,
  functionNode: EsTreeNode,
): "finally" | "catch" | "plain" => {
  let child: EsTreeNode = callNode;
  let cursor: EsTreeNode | null | undefined = callNode.parent;
  while (cursor && cursor !== functionNode) {
    if (isNodeOfType(cursor, "CatchClause")) return "catch";
    if (isNodeOfType(cursor, "TryStatement") && cursor.finalizer === child) return "finally";
    child = cursor;
    cursor = cursor.parent ?? null;
  }
  return "plain";
};
const NEVER_REJECTING_ANALYSIS_MAX_DEPTH = 3;

const REDUX_DISPATCH_CALLEE_NAME_PATTERN = /dispatch$/i;
const isThunkActionDispatchCall = (callNode: EsTreeNodeOfType<"CallExpression">): boolean => {
  const callee = stripParenExpression(callNode.callee);
  if (!isNodeOfType(callee, "Identifier")) return false;
  if (!REDUX_DISPATCH_CALLEE_NAME_PATTERN.test(callee.name)) return false;
  const firstArgument = callNode.arguments[0];
  return (
    Boolean(firstArgument) && isNodeOfType(stripParenExpression(firstArgument), "CallExpression")
  );
};

const getUseCallbackWrappedFunction = (
  expression: EsTreeNode,
  scopes?: ScopeAnalysis,
  requireReactProvenance = false,
): EsTreeNode => {
  const stripped = stripParenExpression(expression);
  if (!isNodeOfType(stripped, "CallExpression")) return stripped;
  const callee = stripParenExpression(stripped.callee);
  const calleeName = isNodeOfType(callee, "Identifier")
    ? callee.name
    : isNodeOfType(callee, "MemberExpression") &&
        !callee.computed &&
        isNodeOfType(callee.property, "Identifier")
      ? callee.property.name
      : null;
  if (calleeName !== "useCallback") return stripped;
  if (
    requireReactProvenance &&
    (!scopes ||
      !isReactApiCall(stripped, "useCallback", scopes, {
        allowGlobalReactNamespace: true,
        resolveNamedAliases: true,
      }))
  ) {
    return stripped;
  }
  const wrappedFunction = stripped.arguments[0];
  return wrappedFunction && isFunctionLike(wrappedFunction) ? wrappedFunction : stripped;
};
const isDefinitelyNonRejectingArrayValue = (
  expression: EsTreeNode,
  depth: number,
  scopes?: ScopeAnalysis,
  visitedSymbolIds = new Set<number>(),
): boolean => {
  const stripped = stripParenExpression(expression);
  if (isDefinitelyNonThenableValue(stripped)) return true;
  if (isNodeOfType(stripped, "CallExpression")) {
    return isNeverRejectingExpression(stripped, depth, scopes);
  }
  if (!scopes || !isNodeOfType(stripped, "Identifier")) return false;
  const symbol = scopes.symbolFor(stripped);
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !symbol.initializer ||
    visitedSymbolIds.has(symbol.id) ||
    symbol.references.some((reference) => reference.flag !== "read")
  ) {
    return false;
  }
  visitedSymbolIds.add(symbol.id);
  return isDefinitelyNonRejectingArrayValue(
    symbol.initializer,
    depth - 1,
    scopes,
    visitedSymbolIds,
  );
};
const isArrayBindingOfNeverRejectingPromises = (
  identifier: EsTreeNodeOfType<"Identifier">,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  if (depth <= 0) return false;
  const binding = findVariableInitializer(identifier, identifier.name);
  if (!binding?.initializer) return false;
  const initializer = stripParenExpression(binding.initializer);
  if (!isNodeOfType(initializer, "ArrayExpression")) return false;
  if (
    !initializer.elements.every(
      (element) =>
        element === null || isDefinitelyNonRejectingArrayValue(element, depth - 1, scopes),
    )
  ) {
    return false;
  }
  if (!scopes) return false;
  const arraySymbol = scopes.symbolFor(identifier);
  if (!arraySymbol) return false;
  const synchronouslyExecutedNodes = new Set<EsTreeNode>();
  walkSynchronousCallbackFlow(binding.scopeOwner, (node) => {
    synchronouslyExecutedNodes.add(node);
  });
  for (const aliasSymbol of collectConstAliasSymbols(arraySymbol, scopes)) {
    for (const reference of aliasSymbol.references) {
      if (reference.identifier.range[0] > identifier.range[0]) continue;
      if (!synchronouslyExecutedNodes.has(reference.identifier)) continue;
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const parent = referenceRoot.parent;
      if (
        isNodeOfType(parent, "VariableDeclarator") &&
        parent.init === referenceRoot &&
        isNodeOfType(parent.id, "Identifier")
      ) {
        continue;
      }
      if (isNodeOfType(parent, "MemberExpression") && parent.object === referenceRoot) {
        const memberParent = parent.parent;
        if (isNodeOfType(memberParent, "AssignmentExpression") && memberParent.left === parent) {
          const propertyName = getStaticPropertyName(parent);
          const isNumericIndex =
            (propertyName !== null && /^\d+$/.test(propertyName)) ||
            (parent.computed &&
              isNodeOfType(parent.property, "Literal") &&
              typeof parent.property.value === "number" &&
              Number.isInteger(parent.property.value) &&
              parent.property.value >= 0);
          if (
            memberParent.operator === "=" &&
            isNumericIndex &&
            isDefinitelyNonRejectingArrayValue(memberParent.right, depth - 1, scopes)
          ) {
            continue;
          }
          return false;
        }
        if (
          isNodeOfType(memberParent, "CallExpression") &&
          memberParent.callee === parent &&
          getStaticPropertyName(parent) === "push"
        ) {
          if (
            !memberParent.arguments.every((argument) =>
              isDefinitelyNonRejectingArrayValue(argument, depth - 1, scopes),
            )
          ) {
            return false;
          }
          continue;
        }
        if (getStaticPropertyName(parent) === "length") continue;
        return false;
      }
      if (reference.flag !== "read") return false;
      if (isNodeOfType(parent, "CallExpression")) {
        if (getPromiseCombinatorMethodName(parent, scopes) === "all") continue;
        return false;
      }
      if (isNodeOfType(parent, "ReturnStatement")) return false;
    }
  }
  return true;
};

const getPromiseCombinatorMethodName = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  scopes?: ScopeAnalysis,
): string | null => {
  const callee = stripParenExpression(callNode.callee);
  if (!isNodeOfType(callee, "MemberExpression") || callee.computed) return null;
  if (!isNodeOfType(callee.object, "Identifier") || callee.object.name !== "Promise") return null;
  if (scopes && !scopes.isGlobalReference(callee.object)) return null;
  return isNodeOfType(callee.property, "Identifier") ? callee.property.name : null;
};

const getCustomIteratorFunction = (
  argument: EsTreeNode,
  scopes?: ScopeAnalysis,
): EsTreeNode | null => {
  if (!isNodeOfType(argument, "ObjectExpression")) return null;
  if (argument.properties.length !== 1) return null;
  const property = argument.properties[0];
  if (!isNodeOfType(property, "Property") || !property.computed) return null;
  const key = stripParenExpression(property.key);
  if (!isNodeOfType(key, "MemberExpression")) return null;
  const receiver = stripParenExpression(key.object);
  if (
    !isNodeOfType(receiver, "Identifier") ||
    receiver.name !== "Symbol" ||
    (scopes && !scopes.isGlobalReference(receiver)) ||
    getStaticPropertyName(key) !== "iterator"
  ) {
    return null;
  }
  const iteratorFunction = stripParenExpression(property.value);
  return isFunctionLike(iteratorFunction) ? iteratorFunction : null;
};

const isAllSettledArrayExpressionEvaluationSafe = (
  arrayExpression: EsTreeNodeOfType<"ArrayExpression">,
  scopes?: ScopeAnalysis,
): boolean =>
  arrayExpression.elements.every((element) => {
    if (element === null) return true;
    const value = stripParenExpression(element);
    if (isNodeOfType(value, "Literal")) return true;
    if (isNodeOfType(value, "TemplateLiteral")) return value.expressions.length === 0;
    if (isFunctionLike(value)) return true;
    if (isNodeOfType(value, "ArrayExpression")) {
      return isAllSettledArrayExpressionEvaluationSafe(value, scopes);
    }
    if (!scopes || !isNodeOfType(value, "Identifier")) return false;
    const symbol = scopes.symbolFor(value);
    return Boolean(
      symbol &&
      symbol.declarationNode.range[0] < value.range[0] &&
      symbol.references.every((reference) => reference.flag === "read"),
    );
  });

const PROMISE_ARRAY_INTRINSIC_ACCESS = new Set([
  "Array",
  "Object",
  "Reflect",
  "Symbol",
  "globalThis",
  "window",
  "document",
  "self",
  "global",
  "process",
  "parent",
  "top",
  "frames",
  "Function",
  "eval",
  "require",
  "module",
  "exports",
]);
const INTRINSIC_PROTOTYPE_PROPERTIES = new Set([
  "prototype",
  "__proto__",
  "constructor",
  "getPrototypeOf",
]);
const CLOSED_PROMISE_FACTORY_METHODS = new Set(["resolve", "reject", "allSettled"]);
const closedPromiseArrayScope = new WeakMap<ScopeAnalysis, boolean>();

const hasClosedPromiseArrayIntrinsics = (scopes: ScopeAnalysis): boolean => {
  const cached = closedPromiseArrayScope.get(scopes);
  if (cached !== undefined) return cached;
  let closed = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!closed) return false;
    const dependency = getRuntimeStaticDependencySource(node);
    if (
      (dependency !== null && dependency !== "react") ||
      isNodeOfType(node, "ThisExpression") ||
      isNodeOfType(node, "ImportExpression") ||
      (isNodeOfType(node, "TSImportEqualsDeclaration") && node.importKind !== "type")
    ) {
      closed = false;
      return false;
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const name = getStaticPropertyName(node);
      if (name === null || INTRINSIC_PROTOTYPE_PROPERTIES.has(name)) closed = false;
    }
    if (
      isNodeOfType(node, "ObjectPattern") &&
      node.properties.some((property) => {
        if (!isNodeOfType(property, "Property")) return false;
        const name = getStaticPropertyKeyName(property, { allowComputedString: true });
        return name === null || INTRINSIC_PROTOTYPE_PROPERTIES.has(name);
      })
    )
      closed = false;
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    if (PROMISE_ARRAY_INTRINSIC_ACCESS.has(node.name)) closed = false;
    if (node.name !== "Promise") return;
    const member = node.parent;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== node ||
      member.optional ||
      !CLOSED_PROMISE_FACTORY_METHODS.has(getStaticPropertyName(member) ?? "") ||
      !isNodeOfType(member.parent, "CallExpression") ||
      member.parent.callee !== member ||
      member.parent.optional
    ) {
      closed = false;
    }
  });
  closedPromiseArrayScope.set(scopes, closed);
  return closed;
};

const isScalarConstant = (rawValue: EsTreeNode): boolean => {
  const value = stripParenExpression(rawValue);
  if (isNodeOfType(value, "TemplateLiteral")) return value.expressions.length === 0;
  return (
    isNodeOfType(value, "Literal") &&
    !("regex" in value) &&
    (value.value === null || typeof value.value !== "object")
  );
};

const getInitializedConstTask = (
  callee: EsTreeNodeOfType<"Identifier">,
  invocation: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const symbol = scopes.symbolFor(callee);
  const initializer = symbol ? getDirectConstInitializer(symbol) : null;
  const declaration = symbol?.declarationNode.parent;
  const block = declaration?.parent;
  if (
    !initializer ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    !isNodeOfType(block, "BlockStatement") ||
    findEnclosingFunction(declaration) !== findEnclosingFunction(invocation)
  )
    return null;
  let useStatement: EsTreeNode = invocation;
  while (useStatement.parent && useStatement.parent !== block) {
    useStatement = useStatement.parent;
  }
  const declarationIndex = block.body.findIndex((statement) => statement === declaration);
  const useIndex = block.body.findIndex((statement) => statement === useStatement);
  return declarationIndex >= 0 && useIndex > declarationIndex
    ? stripParenExpression(initializer)
    : null;
};

const isEagerSafePromiseArrayElement = (element: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const call = stripParenExpression(element);
  if (isScalarConstant(call)) return true;
  if (!isNodeOfType(call, "CallExpression") || call.optional) return false;
  const method = getPromiseCombinatorMethodName(call, scopes);
  if (method === "resolve" || method === "reject") {
    return (
      call.arguments.length <= 1 &&
      call.arguments.every(isScalarConstant) &&
      isProvenPromiseExpression(call, scopes, { requireUnmodifiedGlobalPromise: true })
    );
  }
  if (call.arguments.length !== 0) return false;
  const callee = stripParenExpression(call.callee);
  const task = isNodeOfType(callee, "Identifier")
    ? getInitializedConstTask(callee, call, scopes)
    : callee;
  if (!isFunctionLike(task) || !task.async || task.generator || task.params.length !== 0)
    return false;
  if (!isNodeOfType(task.body, "BlockStatement")) return isScalarConstant(task.body);
  if (task.body.body.length !== 1) return false;
  const [completion] = task.body.body;
  return (
    (isNodeOfType(completion, "ReturnStatement") || isNodeOfType(completion, "ThrowStatement")) &&
    (!completion.argument || isScalarConstant(completion.argument))
  );
};

const isProvenLocalArrayBinding = (argument: EsTreeNode, scopes?: ScopeAnalysis): boolean => {
  if (!scopes || !isNodeOfType(argument, "Identifier")) return false;
  const symbol = scopes.symbolFor(argument);
  const initializer = symbol?.initializer ? stripParenExpression(symbol.initializer) : null;
  return Boolean(
    symbol?.kind === "const" &&
    isNodeOfType(initializer, "ArrayExpression") &&
    isAllSettledArrayExpressionEvaluationSafe(initializer, scopes) &&
    symbol.references.every(
      (reference) => reference.flag === "read" && reference.identifier === argument,
    ),
  );
};

const isProvenNonThrowingArrayFactoryCall = (
  argument: EsTreeNode,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  if (!scopes || !isNodeOfType(argument, "CallExpression")) return false;
  const callee = stripParenExpression(argument.callee);
  if (!isNodeOfType(callee, "Identifier") || argument.arguments.length > 0) return false;
  const factory = resolveExactLocalFunction(callee, scopes);
  if (!isNodeOfType(factory, "ArrowFunctionExpression") || factory.async) return false;
  const factoryResult = stripParenExpression(factory.body);
  if (
    isNodeOfType(factoryResult, "BlockStatement") ||
    !isNodeOfType(factoryResult, "ArrayExpression") ||
    !isAllSettledArrayExpressionEvaluationSafe(factoryResult, scopes)
  ) {
    return false;
  }
  return (
    !subtreeCanThrowSynchronously(factory, factory, scopes) &&
    !helperHasUnhandledSynchronousCall(factory, depth, scopes)
  );
};

const isCustomIteratorExecutionProvenNonThrowing = (
  iteratorFunction: EsTreeNodeOfType<"FunctionExpression">,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  if (iteratorFunction.async || iteratorFunction.params.length > 0) return false;
  let hasOpaqueOperation = false;
  walkOwnFunctionScope(iteratorFunction, (candidate) => {
    if (hasOpaqueOperation) return false;
    if (
      isNodeOfType(candidate, "MemberExpression") ||
      isNodeOfType(candidate, "SpreadElement") ||
      isNodeOfType(candidate, "NewExpression") ||
      isNodeOfType(candidate, "AwaitExpression") ||
      isNodeOfType(candidate, "TaggedTemplateExpression") ||
      isNodeOfType(candidate, "ForInStatement") ||
      isNodeOfType(candidate, "ForOfStatement") ||
      (isNodeOfType(candidate, "VariableDeclarator") &&
        (isNodeOfType(candidate.id, "ArrayPattern") ||
          isNodeOfType(candidate.id, "ObjectPattern"))) ||
      (isNodeOfType(candidate, "YieldExpression") && candidate.delegate)
    ) {
      hasOpaqueOperation = true;
      return false;
    }
  });
  if (hasOpaqueOperation) return false;
  return scopes
    ? !subtreeCanThrowSynchronously(iteratorFunction, iteratorFunction, scopes) &&
        !helperHasUnhandledSynchronousCall(iteratorFunction, depth, scopes)
    : !subtreeContainsThrow(iteratorFunction, false);
};

const isNeverRejectingPromiseCombinatorCall = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  const methodName = getPromiseCombinatorMethodName(callNode, scopes);
  if (methodName === "allSettled") {
    const argument = callNode.arguments[0] ? stripParenExpression(callNode.arguments[0]) : null;
    if (!argument) return false;
    if (isNodeOfType(argument, "ArrayExpression")) {
      return (
        isAllSettledArrayExpressionEvaluationSafe(argument, scopes) ||
        Boolean(
          scopes &&
          !callNode.optional &&
          callNode.arguments.length === 1 &&
          argument.elements.every((element) =>
            Boolean(element && isEagerSafePromiseArrayElement(element, scopes)),
          ) &&
          isProvenPromiseExpression(callNode, scopes, { requireUnmodifiedGlobalPromise: true }) &&
          hasClosedPromiseArrayIntrinsics(scopes),
        )
      );
    }
    if (isProvenLocalArrayBinding(argument, scopes)) return true;
    if (isProvenNonThrowingArrayFactoryCall(argument, depth, scopes)) return true;
    if (isNodeOfType(argument, "Literal")) return typeof argument.value === "string";
    if (isNodeOfType(argument, "TemplateLiteral")) return argument.expressions.length === 0;
    const iteratorFunction = getCustomIteratorFunction(argument, scopes);
    if (!isNodeOfType(iteratorFunction, "FunctionExpression") || !iteratorFunction.generator) {
      return false;
    }
    return isCustomIteratorExecutionProvenNonThrowing(iteratorFunction, depth, scopes);
  }
  if (methodName !== "all") return false;
  const argument = callNode.arguments[0];
  if (!argument) return false;
  const stripped = stripParenExpression(argument);
  if (isNodeOfType(stripped, "ArrayExpression")) {
    return stripped.elements.every(
      (element) => element === null || isDefinitelyNonRejectingArrayValue(element, depth, scopes),
    );
  }
  if (isNodeOfType(stripped, "Identifier")) {
    return isArrayBindingOfNeverRejectingPromises(stripped, depth, scopes);
  }
  return false;
};

const SYNC_ARRAY_METHOD_NAMES = new Set([
  "sort",
  "map",
  "filter",
  "flatMap",
  "some",
  "every",
  "find",
  "findIndex",
  "forEach",
  "slice",
  "concat",
  "join",
  "reduce",
  "includes",
  "indexOf",
  "reverse",
  "flat",
  "toSorted",
  "toReversed",
]);
const isSyncArrayLiteralMethodCall = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  scopes?: ScopeAnalysis,
): boolean => {
  const callee = stripParenExpression(callNode.callee);
  if (!isNodeOfType(callee, "MemberExpression") || callee.computed) return false;
  if (!isNodeOfType(callee.property, "Identifier")) return false;
  if (!SYNC_ARRAY_METHOD_NAMES.has(callee.property.name)) return false;
  const receiver = stripParenExpression(callee.object);
  if (!isNodeOfType(receiver, "ArrayExpression")) return false;
  return (callNode.arguments ?? []).every((argument) => {
    const strippedArgument = stripParenExpression(argument);
    if (!isFunctionLike(strippedArgument)) return !subtreeContainsThrow(strippedArgument);
    if (!scopes) return !subtreeContainsThrow(strippedArgument, false);
    return (
      !subtreeCanThrowSynchronously(strippedArgument, strippedArgument, scopes) &&
      !helperHasUnhandledSynchronousCall(
        strippedArgument,
        NEVER_REJECTING_ANALYSIS_MAX_DEPTH,
        scopes,
      )
    );
  });
};

const returnedExpressionCanReject = (
  expression: EsTreeNode,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  const returned = stripParenExpression(expression);
  if (isNodeOfType(returned, "CallExpression")) {
    if (isSyncArrayLiteralMethodCall(returned, scopes)) return false;
    return !isNeverRejectingExpression(returned, depth, scopes);
  }
  if (isNodeOfType(returned, "NewExpression")) {
    const isPromiseConstruction =
      isNodeOfType(returned.callee, "Identifier") && returned.callee.name === "Promise";
    return isPromiseConstruction && !isNonRejectingPromiseConstruction(returned, scopes);
  }
  return false;
};
const getDirectThisMemberName = (expression: EsTreeNode): string | null => {
  const stripped = stripParenExpression(expression);
  if (!isNodeOfType(stripped, "MemberExpression")) return null;
  if (!isNodeOfType(stripParenExpression(stripped.object), "ThisExpression")) return null;
  return getStaticPropertyName(stripped);
};

const getClassMemberName = (member: EsTreeNode): string | null => {
  if (!isNodeOfType(member, "MethodDefinition") && !isNodeOfType(member, "PropertyDefinition")) {
    return null;
  }
  if (!member.computed && isNodeOfType(member.key, "Identifier")) return member.key.name;
  if (member.computed && isNodeOfType(member.key, "Literal")) {
    return typeof member.key.value === "string" ? member.key.value : null;
  }
  return null;
};

const resolveStableClassHelperFunction = (
  callNode: EsTreeNodeOfType<"CallExpression">,
): EsTreeNode | null => {
  const helperName = getDirectThisMemberName(callNode.callee);
  if (!helperName) return null;
  let classNode: EsTreeNode | null | undefined = callNode.parent;
  while (
    classNode &&
    !isNodeOfType(classNode, "ClassDeclaration") &&
    !isNodeOfType(classNode, "ClassExpression")
  ) {
    classNode = classNode.parent ?? null;
  }
  if (!classNode) return null;
  const matchingHelpers: EsTreeNode[] = [];
  for (const member of classNode.body.body) {
    if (getClassMemberName(member) !== helperName) continue;
    if (isNodeOfType(member, "MethodDefinition") && member.kind === "method") {
      matchingHelpers.push(member.value);
      continue;
    }
    if (
      isNodeOfType(member, "PropertyDefinition") &&
      member.value &&
      isFunctionLike(member.value)
    ) {
      matchingHelpers.push(member.value);
    }
  }
  if (matchingHelpers.length !== 1) return null;
  let isReassigned = false;
  walkAst(classNode, (candidate) => {
    if (isReassigned) return false;
    if (
      isNodeOfType(candidate, "AssignmentExpression") &&
      getDirectThisMemberName(candidate.left) === helperName
    ) {
      isReassigned = true;
      return false;
    }
    if (
      (isNodeOfType(candidate, "UpdateExpression") ||
        (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "delete")) &&
      getDirectThisMemberName(candidate.argument) === helperName
    ) {
      isReassigned = true;
      return false;
    }
  });
  return isReassigned ? null : matchingHelpers[0];
};
const resolveSameFileHelperFunction = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  scopes?: ScopeAnalysis,
): EsTreeNode | null => {
  const callee = stripParenExpression(callNode.callee);
  if (isNodeOfType(callee, "Identifier")) {
    const binding = findVariableInitializer(callee, callee.name);
    if (!binding?.initializer) return null;
    const declaration = binding.bindingIdentifier.parent;
    if (scopes && isNodeOfType(declaration, "FunctionDeclaration")) {
      return resolveExactLocalFunction(callee, scopes);
    }
    if (
      !isNodeOfType(declaration, "FunctionDeclaration") &&
      !isNodeOfType(declaration, "ImportSpecifier") &&
      !isNodeOfType(declaration, "ImportDefaultSpecifier") &&
      (!isNodeOfType(declaration, "VariableDeclarator") ||
        !isNodeOfType(declaration.parent, "VariableDeclaration") ||
        declaration.parent.kind !== "const")
    ) {
      return null;
    }
    return getUseCallbackWrappedFunction(binding.initializer);
  }
  return resolveStableClassHelperFunction(callNode);
};

const helperHasUnhandledSynchronousCall = (
  helper: EsTreeNode,
  depth: number,
  scopes?: ScopeAnalysis,
  visitedFunctions = new Set<EsTreeNode>(),
): boolean => {
  if (visitedFunctions.has(helper)) return false;
  visitedFunctions.add(helper);
  let hasUnhandledCall = false;
  walkOwnFunctionScope(helper, (child: EsTreeNode) => {
    if (hasUnhandledCall) return false;
    if (isNodeOfType(child, "NewExpression")) {
      if (
        !isNonRejectingPromiseConstruction(child, scopes) &&
        !isInsideNonRethrowingTry(child, helper)
      ) {
        hasUnhandledCall = true;
        return false;
      }
      return;
    }
    if (isNodeOfType(child, "MemberExpression")) {
      const parent = child.parent;
      if (isNodeOfType(parent, "CallExpression") && parent.callee === child) return;
      const receiver = stripParenExpression(child.object);
      const propertyName = getStaticPropertyName(child);
      let isKnownGetter = false;
      if (propertyName && isNodeOfType(receiver, "Identifier")) {
        const receiverInitializer = scopes?.symbolFor(receiver)?.initializer;
        const objectExpression = receiverInitializer
          ? stripParenExpression(receiverInitializer)
          : null;
        if (isNodeOfType(objectExpression, "ObjectExpression")) {
          isKnownGetter = objectExpression.properties.some(
            (property) =>
              isNodeOfType(property, "Property") &&
              property.kind === "get" &&
              ((isNodeOfType(property.key, "Identifier") && property.key.name === propertyName) ||
                (isNodeOfType(property.key, "Literal") && property.key.value === propertyName)),
          );
        }
      }
      if (propertyName && isNodeOfType(receiver, "ThisExpression")) {
        let classNode: EsTreeNode | null | undefined = helper.parent;
        while (
          classNode &&
          !isNodeOfType(classNode, "ClassDeclaration") &&
          !isNodeOfType(classNode, "ClassExpression")
        ) {
          classNode = classNode.parent ?? null;
        }
        isKnownGetter = Boolean(
          classNode?.body.body.some(
            (member) =>
              isNodeOfType(member, "MethodDefinition") &&
              member.kind === "get" &&
              getClassMemberName(member) === propertyName,
          ),
        );
      }
      if (isKnownGetter && !isInsideNonRethrowingTry(child, helper)) {
        hasUnhandledCall = true;
        return false;
      }
      return;
    }
    if (!isNodeOfType(child, "CallExpression")) return;
    let ancestor: EsTreeNode | null | undefined = child.parent;
    while (ancestor && ancestor !== helper) {
      if (isNodeOfType(ancestor, "AwaitExpression")) return;
      if (isNodeOfType(ancestor, "CallExpression")) return;
      if (isNodeOfType(ancestor, "ReturnStatement")) break;
      ancestor = ancestor.parent ?? null;
    }
    if (isInsideNonRethrowingTry(child, helper)) return;
    if (scopes && isProvenNonThrowingBuiltInCall(child, scopes)) return;
    if (
      isPromiseResolveCall(child, scopes) ||
      chainCarriesRejectionHandler(child, scopes) ||
      isSyncArrayLiteralMethodCall(child, scopes) ||
      isThunkActionDispatchCall(child) ||
      isNeverRejectingPromiseCombinatorCall(child, depth, scopes)
    ) {
      return;
    }
    const callee = stripParenExpression(child.callee);
    if (
      scopes &&
      isNodeOfType(callee, "Identifier") &&
      isReactHookResultReference(callee, STATE_HOOK_NAMES, 1, scopes)
    ) {
      return;
    }
    if (
      isNodeOfType(callee, "Identifier") &&
      callee.name === "queueMicrotask" &&
      (!scopes || scopes.isGlobalReference(callee))
    ) {
      const callback = child.arguments[0];
      const resolvedCallback = callback
        ? isFunctionLike(stripParenExpression(callback))
          ? stripParenExpression(callback)
          : scopes
            ? resolveExactLocalFunction(callback, scopes)
            : null
        : null;
      if (resolvedCallback) return;
    }
    if (isNodeOfType(callee, "MemberExpression")) {
      const receiver = stripParenExpression(callee.object);
      if (getStaticPropertyName(callee) === "push" && isNodeOfType(receiver, "Identifier")) {
        const receiverSymbol = scopes?.symbolFor(receiver);
        const receiverInitializer = receiverSymbol?.initializer
          ? stripParenExpression(receiverSymbol.initializer)
          : null;
        if (
          isNodeOfType(receiverInitializer, "ArrayExpression") &&
          receiverSymbol?.references.every((reference) => {
            const referenceRoot = findTransparentExpressionRoot(reference.identifier);
            const referenceMember = referenceRoot.parent;
            const assignment = referenceMember?.parent;
            return !(
              isNodeOfType(referenceMember, "MemberExpression") &&
              referenceMember.object === referenceRoot &&
              getStaticPropertyName(referenceMember) === "push" &&
              isNodeOfType(assignment, "AssignmentExpression") &&
              assignment.left === referenceMember
            );
          }) &&
          child.arguments.every((argument) => {
            const innerArgument = stripParenExpression(argument);
            return (
              isDefinitelyNonThenableValue(innerArgument) ||
              isNeverRejectingExpression(innerArgument, depth - 1, scopes)
            );
          })
        ) {
          return;
        }
      }
    }
    const localFunction =
      scopes && isNodeOfType(callee, "Identifier")
        ? resolveExactLocalFunction(callee, scopes)
        : null;
    if (scopes && localFunction && isFunctionLike(localFunction)) {
      if (localFunction.async) return;
      if (
        !subtreeCanThrowSynchronously(localFunction, localFunction, scopes) &&
        !helperHasUnhandledSynchronousCall(localFunction, depth - 1, scopes, visitedFunctions)
      ) {
        return;
      }
    }
    hasUnhandledCall = true;
    return false;
  });
  return hasUnhandledCall;
};

const isRejectionProofAsyncHelperBody = (
  helper: EsTreeNode,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  if (depth <= 0) return false;
  if (scopes && subtreeCanThrowSynchronously(helper, helper, scopes)) return false;
  if (helperHasUnhandledSynchronousCall(helper, depth, scopes)) return false;
  let isRejectionProof = true;
  walkOwnFunctionScope(helper, (child: EsTreeNode) => {
    if (!isRejectionProof) return false;
    if (isNodeOfType(child, "AwaitExpression")) {
      const awaited = child.argument ? stripParenExpression(child.argument) : null;
      const isSafeAwait =
        (awaited !== null && isNeverRejectingExpression(awaited, depth - 1, scopes)) ||
        isInsideNonRethrowingTry(child, helper);
      if (!isSafeAwait) isRejectionProof = false;
      return;
    }
    if (isNodeOfType(child, "ThrowStatement")) {
      if (!isInsideNonRethrowingTry(child, helper)) isRejectionProof = false;
      return;
    }
    if (isNodeOfType(child, "ReturnStatement") && child.argument) {
      if (returnedExpressionCanReject(child.argument, depth - 1, scopes)) {
        isRejectionProof = false;
      }
    }
  });
  if (
    isNodeOfType(helper, "ArrowFunctionExpression") &&
    !isNodeOfType(helper.body, "BlockStatement") &&
    returnedExpressionCanReject(helper.body, depth - 1, scopes)
  ) {
    isRejectionProof = false;
  }
  return isRejectionProof;
};
const CROSS_FILE_RESOLUTION_BUDGET_PER_FILE = 3;
let currentLintedFilename: string | undefined;
let crossFileResolutionsRemaining = 0;
const crossFileResolutionMemo = new Map<string, ResolvedCrossFileExport | null>();
const budgetedCrossFileSpecifiers = new Set<string>();
let isAnalyzingForeignHelperBody = false;

const resolveCrossFileExportWithinBudget = (
  specifier: string,
  exportedName: string,
): ResolvedCrossFileExport | null => {
  if (!currentLintedFilename) return null;
  const memoKey = `${specifier}\u0000${exportedName}`;
  const memoized = crossFileResolutionMemo.get(memoKey);
  if (memoized !== undefined) return memoized;
  if (!budgetedCrossFileSpecifiers.has(specifier)) {
    if (crossFileResolutionsRemaining <= 0) return null;
    crossFileResolutionsRemaining -= 1;
    budgetedCrossFileSpecifiers.add(specifier);
  }
  const resolved = resolveCrossFileExport(currentLintedFilename, specifier, exportedName);
  crossFileResolutionMemo.set(memoKey, resolved);
  return resolved;
};

const isStableForeignHelper = (helper: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const declaration = helper.parent;
  if (isNodeOfType(helper, "FunctionDeclaration")) {
    if (!helper.id) return false;
    const symbol = scopes.scopeFor(helper).symbolsByName.get(helper.id.name);
    return Boolean(symbol && symbol.references.every((reference) => reference.flag === "read"));
  }
  if (!isNodeOfType(declaration, "VariableDeclarator")) return true;
  const variableDeclaration = declaration.parent;
  if (
    !isNodeOfType(variableDeclaration, "VariableDeclaration") ||
    variableDeclaration.kind !== "const"
  ) {
    return false;
  }
  const binding = isNodeOfType(declaration.id, "Identifier")
    ? scopes.symbolFor(declaration.id)
    : null;
  return Boolean(binding && binding.references.every((reference) => reference.flag === "read"));
};

const isRejectionProofForeignHelperBody = (
  helper: EsTreeNode,
  depth: number,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isStableForeignHelper(helper, scopes)) return false;
  isAnalyzingForeignHelperBody = true;
  try {
    return isRejectionProofAsyncHelperBody(helper, depth, scopes);
  } finally {
    isAnalyzingForeignHelperBody = false;
  }
};
const isNeverRejectingImportedAsyncHelperCall = (
  callee: EsTreeNodeOfType<"Identifier">,
  depth: number,
): boolean => {
  const importBinding = getImportBindingForName(callee, callee.name);
  if (!importBinding || importBinding.isNamespace || !importBinding.exportedName) return false;
  const resolved = resolveCrossFileExportWithinBudget(
    importBinding.source,
    importBinding.exportedName,
  );
  if (!resolved) return false;
  const foreignScopes = analyzeScopes(resolved.programNode);
  const foreignHelper = getUseCallbackWrappedFunction(resolved.node, foreignScopes, true);
  if (!isFunctionLike(foreignHelper) || !foreignHelper.async) return false;
  if (!isStableForeignHelper(resolved.node, foreignScopes)) return false;
  return isRejectionProofForeignHelperBody(foreignHelper, depth, foreignScopes);
};
const resolveImportedHelperIdentifierThroughConstAliases = (
  callee: EsTreeNodeOfType<"Identifier">,
): EsTreeNodeOfType<"Identifier"> | null => {
  let identifier = callee;
  const visitedNames = new Set<string>();
  while (!visitedNames.has(identifier.name)) {
    visitedNames.add(identifier.name);
    const binding = findVariableInitializer(identifier, identifier.name);
    if (!binding?.initializer) return identifier;
    const initializer = stripParenExpression(binding.initializer);
    if (
      isNodeOfType(initializer, "ImportSpecifier") ||
      isNodeOfType(initializer, "ImportDefaultSpecifier")
    ) {
      return identifier;
    }
    const declarator = binding.bindingIdentifier.parent;
    const declaration = declarator?.parent;
    if (
      !isNodeOfType(declarator, "VariableDeclarator") ||
      !isNodeOfType(declaration, "VariableDeclaration") ||
      declaration.kind !== "const"
    ) {
      return null;
    }
    if (!isNodeOfType(initializer, "Identifier")) return null;
    identifier = initializer;
  }
  return null;
};
const getHookReturnedObjectExpression = (
  hookFunction: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"ObjectExpression"> | null => {
  const unwrapReturnedExpression = (expression: EsTreeNode): EsTreeNode | null => {
    const stripped = stripParenExpression(expression);
    if (isNodeOfType(stripped, "ObjectExpression")) return stripped;
    if (!isNodeOfType(stripped, "CallExpression")) return null;
    if (
      !isReactApiCall(stripped, "useMemo", scopes, {
        allowGlobalReactNamespace: true,
        resolveNamedAliases: true,
      })
    ) {
      return null;
    }
    const memoFactory = stripped.arguments[0];
    if (!isFunctionLike(memoFactory)) return null;
    if (!isNodeOfType(memoFactory.body, "BlockStatement")) {
      return unwrapReturnedExpression(memoFactory.body);
    }
    let factoryReturned: EsTreeNode | null = null;
    walkOwnFunctionScope(memoFactory, (child: EsTreeNode) => {
      if (factoryReturned) return false;
      if (isNodeOfType(child, "ReturnStatement") && child.argument) {
        factoryReturned = unwrapReturnedExpression(child.argument);
      }
    });
    return factoryReturned;
  };

  if (!isFunctionLike(hookFunction)) return null;
  if (!isNodeOfType(hookFunction.body, "BlockStatement")) {
    const returned = unwrapReturnedExpression(hookFunction.body);
    return returned && isNodeOfType(returned, "ObjectExpression") ? returned : null;
  }
  let returnedObject: EsTreeNodeOfType<"ObjectExpression"> | null = null;
  walkOwnFunctionScope(hookFunction, (child: EsTreeNode) => {
    if (returnedObject) return false;
    if (!isNodeOfType(child, "ReturnStatement") || !child.argument) return;
    const returned = unwrapReturnedExpression(child.argument);
    if (returned && isNodeOfType(returned, "ObjectExpression")) returnedObject = returned;
  });
  return returnedObject;
};
const resolveHookReturnedFunctionProperty = (
  returnedObject: EsTreeNodeOfType<"ObjectExpression">,
  propertyName: string,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  for (const property of returnedObject.properties) {
    if (!isNodeOfType(property, "Property") || property.computed) continue;
    const keyName = isNodeOfType(property.key, "Identifier")
      ? property.key.name
      : isNodeOfType(property.key, "Literal") && typeof property.key.value === "string"
        ? property.key.value
        : null;
    if (keyName !== propertyName) continue;
    const value = stripParenExpression(property.value as EsTreeNode);
    if (isFunctionLike(value)) return value;
    if (!isNodeOfType(value, "Identifier")) return null;
    const symbol = scopes.symbolFor(value);
    if (
      !symbol ||
      symbol.kind !== "const" ||
      symbol.references.some((reference) => reference.flag !== "read")
    ) {
      return null;
    }
    const binding = findVariableInitializer(value, value.name);
    if (!binding?.initializer) return null;
    return getUseCallbackWrappedFunction(binding.initializer, scopes, true);
  }
  return null;
};

const HOOK_NAME_PATTERN = /^use[A-Z0-9]/;
const isNeverRejectingImportedHookFunctionCall = (
  callee: EsTreeNodeOfType<"Identifier">,
  depth: number,
  consumerScopes: ScopeAnalysis,
): boolean => {
  const binding = findVariableInitializer(callee, callee.name);
  if (!binding || binding.initializer) return false;
  const destructuredProperty = binding.bindingIdentifier.parent;
  if (!isNodeOfType(destructuredProperty, "Property")) return false;
  if (destructuredProperty.computed) return false;
  if (!isNodeOfType(destructuredProperty.key, "Identifier")) return false;
  const propertyName = destructuredProperty.key.name;
  const objectPattern = destructuredProperty.parent;
  if (!objectPattern || !isNodeOfType(objectPattern, "ObjectPattern")) return false;
  const declarator = objectPattern.parent;
  if (!declarator || !isNodeOfType(declarator, "VariableDeclarator")) return false;
  const variableDeclaration = declarator.parent;
  if (
    !isNodeOfType(variableDeclaration, "VariableDeclaration") ||
    variableDeclaration.kind !== "const"
  ) {
    return false;
  }
  const consumerBinding = consumerScopes.symbolFor(callee);
  if (
    !consumerBinding ||
    consumerBinding.references.some((reference) => reference.flag !== "read")
  ) {
    return false;
  }
  if (declarator.id !== objectPattern || !declarator.init) return false;
  const hookCall = stripParenExpression(declarator.init);
  if (!isNodeOfType(hookCall, "CallExpression")) return false;
  const hookCallee = stripParenExpression(hookCall.callee);
  if (!isNodeOfType(hookCallee, "Identifier")) return false;
  if (!HOOK_NAME_PATTERN.test(hookCallee.name)) return false;
  const hookImportBinding = getImportBindingForName(hookCallee, hookCallee.name);
  if (!hookImportBinding || hookImportBinding.isNamespace || !hookImportBinding.exportedName) {
    return false;
  }
  const resolved = resolveCrossFileExportWithinBudget(
    hookImportBinding.source,
    hookImportBinding.exportedName,
  );
  if (!resolved) return false;
  const foreignScopes = analyzeScopes(resolved.programNode);
  const hookFunction = getUseCallbackWrappedFunction(resolved.node, foreignScopes, true);
  if (!isStableForeignHelper(resolved.node, foreignScopes)) return false;
  const returnedObject = getHookReturnedObjectExpression(hookFunction, foreignScopes);
  if (!returnedObject) return false;
  const returnedFunction = resolveHookReturnedFunctionProperty(
    returnedObject,
    propertyName,
    foreignScopes,
  );
  if (!returnedFunction || !isFunctionLike(returnedFunction) || !returnedFunction.async) {
    return false;
  }
  return isRejectionProofForeignHelperBody(returnedFunction, depth, foreignScopes);
};
const isNeverRejectingLocalAsyncHelperCall = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  if (depth <= 0) return false;
  const helper = resolveSameFileHelperFunction(callNode, scopes);
  if (helper && isFunctionLike(helper)) {
    return Boolean(helper.async) && isRejectionProofAsyncHelperBody(helper, depth, scopes);
  }
  if (isAnalyzingForeignHelperBody) return false;
  const callee = stripParenExpression(callNode.callee);
  if (!isNodeOfType(callee, "Identifier")) return false;
  if (helper && isNodeOfType(helper, "ImportSpecifier")) {
    return isNeverRejectingImportedAsyncHelperCall(callee, depth);
  }
  const importedHelperIdentifier = resolveImportedHelperIdentifierThroughConstAliases(callee);
  if (importedHelperIdentifier) {
    const importBinding = getImportBindingForName(
      importedHelperIdentifier,
      importedHelperIdentifier.name,
    );
    if (importBinding) {
      return isNeverRejectingImportedAsyncHelperCall(importedHelperIdentifier, depth);
    }
  }
  if (helper) return false;
  return scopes ? isNeverRejectingImportedHookFunctionCall(callee, depth, scopes) : false;
};

const isNeverRejectingExpression = (
  expression: EsTreeNode,
  depth: number,
  scopes?: ScopeAnalysis,
): boolean => {
  const inner = stripParenExpression(expression);
  if (isDefinitelyNonThenableValue(inner)) return true;
  if (isNonRejectingPromiseConstruction(inner, scopes)) return true;
  if (!isNodeOfType(inner, "CallExpression")) return false;
  if (isPromiseResolveCall(inner, scopes)) return true;
  if (isThunkActionDispatchCall(inner)) return true;
  if (chainCarriesRejectionHandler(inner, scopes)) return true;
  if (isNeverRejectingPromiseCombinatorCall(inner, depth, scopes)) return true;
  const sameFileHelper = resolveSameFileHelperFunction(inner, scopes);
  if (sameFileHelper && isFunctionLike(sameFileHelper)) {
    if (sameFileHelper.async) {
      return isRejectionProofAsyncHelperBody(sameFileHelper, depth, scopes);
    }
    return (
      !helperHasUnhandledSynchronousCall(sameFileHelper, depth, scopes) &&
      isNeverRejectingHelperCall(inner, scopes)
    );
  }
  if (isNeverRejectingHelperCall(inner, scopes)) return true;
  return isNeverRejectingLocalAsyncHelperCall(inner, depth, scopes);
};
const promiseRealmIsUnmodifiedByScopes = new WeakMap<ScopeAnalysis, boolean>();
const OPAQUE_REALM_GLOBAL_NAMES = new Set([
  "Object",
  "Reflect",
  "Function",
  "eval",
  "setTimeout",
  "setInterval",
  "document",
  "frames",
]);
const GLOBAL_REALM_RECEIVER_NAMES = new Set(["window", "self", "globalThis", "global"]);
const isUnrestrictedRealmReceiver = (node: EsTreeNode): boolean => {
  const reference = findTransparentExpressionRoot(node);
  const member = reference.parent;
  return !(
    isNodeOfType(member, "MemberExpression") &&
    member.object === reference &&
    !member.computed &&
    getStaticPropertyName(member) === "localStorage"
  );
};
const PROMISE_METHOD_NAMES = new Set(["then", "catch", "finally"]);
const PROTOTYPE_ESCAPE_PROPERTY_NAMES = new Set([
  "constructor",
  "prototype",
  "__proto__",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
]);
const isPromiseRealmUnmodified = (scopes: ScopeAnalysis): boolean => {
  const cached = promiseRealmIsUnmodifiedByScopes.get(scopes);
  if (cached !== undefined) return cached;
  if (!isGlobalNamespaceUnmodified("Promise", scopes)) {
    promiseRealmIsUnmodifiedByScopes.set(scopes, false);
    return false;
  }
  let hasOpaquePrototypeMutation = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasOpaquePrototypeMutation) return false;
    if (
      isNodeOfType(node, "ThisExpression") ||
      (isNodeOfType(node, "Identifier") &&
        scopes.isGlobalReference(node) &&
        (OPAQUE_REALM_GLOBAL_NAMES.has(node.name) ||
          (GLOBAL_REALM_RECEIVER_NAMES.has(node.name) && isUnrestrictedRealmReceiver(node))))
    ) {
      hasOpaquePrototypeMutation = true;
      return false;
    }
    if (isNodeOfType(node, "ObjectPattern")) {
      if (
        node.properties.some((property) => {
          if (!isNodeOfType(property, "Property") || property.computed) return true;
          const key = isNodeOfType(property.key, "Identifier")
            ? property.key.name
            : isNodeOfType(property.key, "Literal")
              ? property.key.value
              : null;
          return (
            typeof key !== "string" ||
            PROTOTYPE_ESCAPE_PROPERTY_NAMES.has(key) ||
            PROMISE_METHOD_NAMES.has(key)
          );
        })
      ) {
        hasOpaquePrototypeMutation = true;
        return false;
      }
    }
    if (!isNodeOfType(node, "MemberExpression")) return;
    const property = getStaticPropertyName(node);
    if (
      property === null ||
      PROTOTYPE_ESCAPE_PROPERTY_NAMES.has(property) ||
      (PROMISE_METHOD_NAMES.has(property) && isWithinAssignmentTarget(node)) ||
      isProvenGlobalNamespaceReference(node, "Reflect", scopes) ||
      isProvenGlobalNamespaceReference(node, "Object", scopes)
    ) {
      hasOpaquePrototypeMutation = true;
      return false;
    }
  });
  if (hasOpaquePrototypeMutation) {
    promiseRealmIsUnmodifiedByScopes.set(scopes, false);
    return false;
  }
  promiseRealmIsUnmodifiedByScopes.set(scopes, true);
  return true;
};

const isDefinitelyInitializedRead = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (isNodeOfType(node, "Literal")) return true;
  if (!isNodeOfType(node, "Identifier")) return false;
  const symbol = scopes.symbolFor(node);
  if (!symbol) return false;
  if (symbol.kind === "parameter") return true;
  const declaration = symbol.declarationNode.parent;
  const block = declaration?.parent;
  const useStart = getNodeStart(node);
  const declarationEnd = declaration ? getNodeEnd(declaration) : null;
  return (
    symbol.kind === "const" &&
    isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    symbol.declarationNode.id === symbol.bindingIdentifier &&
    isNodeOfType(declaration, "VariableDeclaration") &&
    isNodeOfType(block, "BlockStatement") &&
    findEnclosingFunction(node) === findEnclosingFunction(declaration) &&
    isAstDescendant(node, block) &&
    useStart !== null &&
    declarationEnd !== null &&
    declarationEnd < useStart
  );
};

const isDirectAsyncPromiseProducer = (call: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (!isNodeOfType(call, "CallExpression") || call.optional) return false;
  const callee = stripParenExpression(call.callee);
  if (!isNodeOfType(callee, "Identifier") || !scopes.symbolFor(callee)) return false;
  if (!call.arguments.every((argument) => isDefinitelyInitializedRead(argument, scopes)))
    return false;
  const local = resolveExactLocalFunction(callee, scopes);
  if (local && isFunctionLike(local) && local.async) {
    return (
      !("generator" in local && local.generator) &&
      (scopes.symbolFor(callee)?.kind === "function" || isDefinitelyInitializedRead(callee, scopes))
    );
  }
  const symbol = scopes.symbolFor(callee);
  if (
    symbol?.kind !== "import" ||
    !symbol.references.every((reference) => reference.flag === "read") ||
    !hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes)
  )
    return false;
  const binding = getImportBindingForName(callee, callee.name);
  if (!binding?.source.startsWith(".") || binding.isNamespace || !binding.exportedName)
    return false;
  const resolved = resolveCrossFileExportWithinBudget(binding.source, binding.exportedName);
  if (
    !resolved ||
    !currentLintedFilename ||
    findNearestPackageDirectory(resolved.filePath) !==
      findNearestPackageDirectory(path.resolve(currentLintedFilename)) ||
    resolveUniqueViteRelativeModule(currentLintedFilename, binding.source) !== resolved.filePath ||
    !isFunctionLike(resolved.node) ||
    !resolved.node.async
  )
    return false;
  if ("generator" in resolved.node && resolved.node.generator) return false;
  const foreignScopes = analyzeScopes(resolved.programNode);
  return (
    isStableForeignHelper(resolved.node, foreignScopes) && isPromiseRealmUnmodified(foreignScopes)
  );
};

const isLiteralStateNotification = (call: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 1)
    return false;
  const [argument] = call.arguments;
  if (!isNodeOfType(argument, "Literal") || typeof argument.value !== "string") return false;
  const callee = stripParenExpression(call.callee);
  if (isNodeOfType(callee, "MemberExpression") && !callee.computed && !callee.optional) {
    const receiver = stripParenExpression(callee.object);
    return (
      isProvenUnmodifiedGlobalNamespaceReference(receiver, "console", scopes, undefined, true) &&
      isProvenNonThrowingBuiltInCall(call, scopes)
    );
  }
  if (!isNodeOfType(callee, "Identifier")) return false;
  const symbol = scopes.symbolFor(callee);
  const declarator = symbol?.declarationNode;
  if (symbol?.kind !== "const" || !isNodeOfType(declarator, "VariableDeclarator")) return false;
  return (
    isNodeOfType(declarator.id, "ArrayPattern") &&
    declarator.id.elements[1] === symbol.bindingIdentifier &&
    symbol.references.every((reference) => reference.flag === "read") &&
    hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes) &&
    isNodeOfType(declarator.init, "CallExpression") &&
    isReactApiCall(declarator.init, "useState", scopes)
  );
};

const hasTerminalStateNotificationCatch = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(expression, "CallExpression") ||
    expression.optional ||
    expression.arguments.length !== 1
  )
    return false;
  const catchMember = stripParenExpression(expression.callee);
  if (
    !isNodeOfType(catchMember, "MemberExpression") ||
    catchMember.computed ||
    catchMember.optional ||
    getStaticPropertyName(catchMember) !== "catch"
  )
    return false;
  const [onRejected] = expression.arguments;
  if (
    !isNodeOfType(onRejected, "ArrowFunctionExpression") ||
    onRejected.async ||
    onRejected.params.length !== 0 ||
    !isNodeOfType(onRejected.body, "BlockStatement") ||
    onRejected.body.body.length === 0 ||
    !onRejected.body.body.every(
      (statement) =>
        isNodeOfType(statement, "ExpressionStatement") &&
        isLiteralStateNotification(stripParenExpression(statement.expression), scopes),
    )
  )
    return false;
  const fulfilled = stripParenExpression(catchMember.object);
  if (
    !isNodeOfType(fulfilled, "CallExpression") ||
    fulfilled.optional ||
    fulfilled.arguments.length !== 1 ||
    !isNodeOfType(fulfilled.arguments[0], "ArrowFunctionExpression")
  )
    return false;
  const thenMember = stripParenExpression(fulfilled.callee);
  return (
    isNodeOfType(thenMember, "MemberExpression") &&
    !thenMember.computed &&
    !thenMember.optional &&
    getStaticPropertyName(thenMember) === "then" &&
    currentLintedFilename !== undefined &&
    hasStaticViteModuleResolution(currentLintedFilename) &&
    isPromiseRealmUnmodified(scopes) &&
    isDirectAsyncPromiseProducer(stripParenExpression(thenMember.object), scopes)
  );
};

const isNeverRejectingAwaitedExpression = (
  awaitNode: EsTreeNodeOfType<"AwaitExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const awaited = awaitNode.argument;
  if (!awaited) return false;
  return (
    hasTerminalStateNotificationCatch(stripParenExpression(awaited), scopes) ||
    isNeverRejectingExpression(awaited, NEVER_REJECTING_ANALYSIS_MAX_DEPTH, scopes)
  );
};

const CANCELLATION_GUARD_TEST_PATTERN =
  /cancel|abort|unmount|mounted|stale|ignore|dispos|request|token|generation|flight|attempt|version|action|load/i;
const ASYNC_OWNERSHIP_NAME_PATTERN =
  /id|key|request|token|generation|flight|attempt|version|action|load/i;
const isCancellationGuardTest = (test: EsTreeNode): boolean => {
  let matches = false;
  walkAst(test, (child: EsTreeNode) => {
    if (matches) return false;
    if (isNodeOfType(child, "Identifier") && CANCELLATION_GUARD_TEST_PATTERN.test(child.name)) {
      matches = true;
      return false;
    }
    if (
      isNodeOfType(child, "Literal") &&
      typeof child.value === "string" &&
      child.value === "AbortError"
    ) {
      matches = true;
      return false;
    }
  });
  return matches;
};

interface AsyncOwnershipComparison {
  refCurrent: EsTreeNodeOfType<"MemberExpression">;
  token: EsTreeNodeOfType<"Identifier">;
  mode: "owns" | "lost";
  isOrdered: boolean;
}

const getReactRefCurrent = (
  expression: EsTreeNode,
  context: RuleContext,
): EsTreeNodeOfType<"MemberExpression"> | null => {
  const stripped = stripParenExpression(expression);
  if (
    !isNodeOfType(stripped, "MemberExpression") ||
    getStaticPropertyName(stripped) !== "current"
  ) {
    return null;
  }
  const receiver = stripParenExpression(stripped.object);
  if (!isNodeOfType(receiver, "Identifier")) return null;
  const binding = findVariableInitializer(receiver, receiver.name);
  const initializer = binding?.initializer ? stripParenExpression(binding.initializer) : null;
  return initializer &&
    isNodeOfType(initializer, "CallExpression") &&
    isReactApiCall(initializer, USE_REF_HOOK_NAMES, context.scopes, {
      allowGlobalReactNamespace: true,
      allowUnboundBareCalls: true,
    })
    ? stripped
    : null;
};

const getStableOwnershipToken = (
  expression: EsTreeNode,
  context: RuleContext,
): EsTreeNodeOfType<"Identifier"> | null => {
  const stripped = stripParenExpression(expression);
  if (!isNodeOfType(stripped, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(stripped);
  const initializer = symbol?.initializer ? stripParenExpression(symbol.initializer) : null;
  const isStableAsyncIdentity =
    Boolean(initializer && isNodeOfType(initializer, "ObjectExpression")) ||
    Boolean(initializer && getReactRefCurrent(initializer, context)) ||
    Boolean(
      initializer &&
      isNodeOfType(initializer, "UpdateExpression") &&
      initializer.operator === "++" &&
      getReactRefCurrent(initializer.argument, context),
    );
  return symbol &&
    symbol.kind === "const" &&
    symbol.references.every((reference) => reference.flag === "read") &&
    isStableAsyncIdentity
    ? stripped
    : null;
};

const getAsyncOwnershipComparison = (
  test: EsTreeNode,
  context: RuleContext,
): AsyncOwnershipComparison | null => {
  const stripped = stripParenExpression(test);
  if (!isNodeOfType(stripped, "BinaryExpression")) return null;
  const leftRef = getReactRefCurrent(stripped.left, context);
  const rightRef = getReactRefCurrent(stripped.right, context);
  const leftToken = getStableOwnershipToken(stripped.left, context);
  const rightToken = getStableOwnershipToken(stripped.right, context);
  if (stripped.operator === "===" || stripped.operator === "==") {
    if (leftRef && rightToken) {
      return { refCurrent: leftRef, token: rightToken, mode: "owns", isOrdered: false };
    }
    if (rightRef && leftToken) {
      return { refCurrent: rightRef, token: leftToken, mode: "owns", isOrdered: false };
    }
    return null;
  }
  if (stripped.operator === "!==" || stripped.operator === "!=") {
    if (leftRef && rightToken) {
      return { refCurrent: leftRef, token: rightToken, mode: "lost", isOrdered: false };
    }
    if (rightRef && leftToken) {
      return { refCurrent: rightRef, token: leftToken, mode: "lost", isOrdered: false };
    }
    return null;
  }
  if (stripped.operator === "<=" && leftRef && rightToken) {
    return { refCurrent: leftRef, token: rightToken, mode: "owns", isOrdered: true };
  }
  if (stripped.operator === ">=" && rightRef && leftToken) {
    return { refCurrent: rightRef, token: leftToken, mode: "owns", isOrdered: true };
  }
  return null;
};

const isStableAsyncOwnershipValue = (
  expression: EsTreeNode,
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const parameterOwnsFunction = (symbol: ReturnType<ScopeAnalysis["symbolFor"]>): boolean =>
    Boolean(
      symbol?.kind === "parameter" &&
      symbol.references.every((reference) => reference.flag === "read") &&
      (isAstDescendant(symbol.bindingIdentifier, functionNode) ||
        isAstDescendant(functionNode, symbol.scope.node)),
    );
  const value = stripParenExpression(expression);
  if (isNodeOfType(value, "MemberExpression")) {
    let receiver = stripParenExpression(value.object);
    while (isNodeOfType(receiver, "MemberExpression")) {
      receiver = stripParenExpression(receiver.object);
    }
    return Boolean(
      isNodeOfType(receiver, "Identifier") &&
      parameterOwnsFunction(context.scopes.symbolFor(receiver)) &&
      ASYNC_OWNERSHIP_NAME_PATTERN.test(getStaticPropertyName(value) ?? receiver.name),
    );
  }
  if (!isNodeOfType(value, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(value);
  if (!symbol || !ASYNC_OWNERSHIP_NAME_PATTERN.test(value.name)) return false;
  if (symbol.kind === "parameter") {
    return parameterOwnsFunction(symbol);
  }
  if (
    symbol.kind !== "const" ||
    !symbol.initializer ||
    symbol.references.some((reference) => reference.flag !== "read")
  ) {
    return false;
  }
  const initializer = stripParenExpression(symbol.initializer);
  return (
    Boolean(getReactRefCurrent(initializer, context)) ||
    (isNodeOfType(initializer, "UpdateExpression") &&
      initializer.operator === "++" &&
      Boolean(getReactRefCurrent(initializer.argument, context))) ||
    isStableAsyncOwnershipValue(initializer, functionNode, context)
  );
};

const isStableAsyncOwnershipGuard = (
  expression: EsTreeNode,
  expectedMode: AsyncOwnershipComparison["mode"],
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const comparison = stripParenExpression(expression);
  if (!isNodeOfType(comparison, "BinaryExpression")) return false;
  const leftRef = getReactRefCurrent(comparison.left, context);
  const rightRef = getReactRefCurrent(comparison.right, context);
  const refCurrent = leftRef ?? rightRef;
  const ownerValue = leftRef ? comparison.right : rightRef ? comparison.left : null;
  if (!refCurrent || !ownerValue) return false;
  const owns =
    comparison.operator === "==" ||
    comparison.operator === "===" ||
    (comparison.operator === "<=" && Boolean(leftRef)) ||
    (comparison.operator === ">=" && Boolean(rightRef));
  const lost =
    comparison.operator === "!=" ||
    comparison.operator === "!==" ||
    (comparison.operator === ">" && Boolean(leftRef)) ||
    (comparison.operator === "<" && Boolean(rightRef));
  if ((expectedMode === "owns" && !owns) || (expectedMode === "lost" && !lost)) return false;
  const refReceiver = stripParenExpression(refCurrent.object);
  const refKey = serializeReferenceKey({ node: refCurrent, scopes: context.scopes });
  const ownerKey = serializeReferenceKey({ node: ownerValue, scopes: context.scopes });
  let didFindOwnershipClaim = false;
  walkAst(getOwningFunction(functionNode), (candidate) => {
    if (
      didFindOwnershipClaim ||
      !isNodeOfType(candidate, "AssignmentExpression") ||
      candidate.range[0] >= expression.range[0] ||
      serializeReferenceKey({ node: candidate.left, scopes: context.scopes }) !== refKey
    ) {
      return didFindOwnershipClaim ? false : undefined;
    }
    const candidateOwnerKey = serializeReferenceKey({
      node: candidate.right,
      scopes: context.scopes,
    });
    if (ownerKey && candidateOwnerKey === ownerKey) {
      didFindOwnershipClaim = true;
      return false;
    }
    walkAst(candidate.right, (ownerChild) => {
      if (
        isNodeOfType(ownerChild, "Identifier") &&
        ASYNC_OWNERSHIP_NAME_PATTERN.test(ownerChild.name)
      ) {
        didFindOwnershipClaim = true;
        return false;
      }
    });
    return didFindOwnershipClaim ? false : undefined;
  });
  return Boolean(
    isNodeOfType(refReceiver, "Identifier") &&
    ASYNC_OWNERSHIP_NAME_PATTERN.test(refReceiver.name) &&
    isStableAsyncOwnershipValue(ownerValue, functionNode, context) &&
    didFindOwnershipClaim,
  );
};

interface CatchPathState {
  isCleared: boolean;
  isCancellationPath: boolean;
  isOwnershipLossPath: boolean;
}

interface CatchPathAnalysis {
  states: CatchPathState[];
  hasUnsafeExit: boolean;
}

const dedupeCatchPathStates = (states: CatchPathState[]): CatchPathState[] => {
  const statesByKey = new Map<string, CatchPathState>();
  for (const state of states) {
    statesByKey.set(
      `${Number(state.isCleared)}:${Number(state.isCancellationPath)}:${Number(state.isOwnershipLossPath)}`,
      state,
    );
  }
  return [...statesByKey.values()];
};

const catchHandlerCanBypassReset = (
  handler: EsTreeNode,
  functionNode: EsTreeNode,
  setterKey: string,
  context: RuleContext,
  doesContinuingPathReachReset: boolean,
): boolean => {
  const expressionUnconditionallyClearsFlag = (expression: EsTreeNode): boolean => {
    const stripped = stripParenExpression(expression);
    if (isNodeOfType(stripped, "CallExpression")) {
      const setter = getSetterBooleanValue(stripped, context);
      if (setter?.setterKey === setterKey && !setter.value) return true;
      const helper = resolveSameFileHelperFunction(stripped, context.scopes);
      if (!helper || !isFunctionLike(helper) || helper.async) return false;
      let clearsUnconditionally = false;
      walkOwnFunctionScope(helper, (child: EsTreeNode) => {
        if (!isNodeOfType(child, "CallExpression")) return;
        const helperSetter = getSetterBooleanValue(child, context);
        if (
          helperSetter?.setterKey === setterKey &&
          !helperSetter.value &&
          isUnconditionallyExecutedWithinFunction(child, helper, context)
        ) {
          clearsUnconditionally = true;
          return false;
        }
      });
      return clearsUnconditionally;
    }
    return false;
  };

  const analyzeExpression = (
    expression: EsTreeNode,
    states: CatchPathState[],
  ): CatchPathAnalysis => {
    const stripped = stripParenExpression(expression);
    if (isNodeOfType(stripped, "ConditionalExpression")) {
      const consequent = analyzeExpression(
        stripped.consequent,
        states.map((state) => ({ ...state })),
      );
      if (consequent.hasUnsafeExit) return consequent;
      const alternate = analyzeExpression(
        stripped.alternate,
        states.map((state) => ({ ...state })),
      );
      return {
        states: dedupeCatchPathStates([...consequent.states, ...alternate.states]),
        hasUnsafeExit: alternate.hasUnsafeExit,
      };
    }
    if (isNodeOfType(stripped, "SequenceExpression")) {
      let sequenceStates = states;
      for (const sequenceExpression of stripped.expressions) {
        const analyzed = analyzeExpression(sequenceExpression, sequenceStates);
        if (analyzed.hasUnsafeExit) return analyzed;
        sequenceStates = analyzed.states;
      }
      return { states: sequenceStates, hasUnsafeExit: false };
    }
    if (isNodeOfType(stripped, "LogicalExpression")) {
      const left = analyzeExpression(stripped.left, states);
      if (left.hasUnsafeExit) return left;
      const right = analyzeExpression(
        stripped.right,
        left.states.map((state) => ({ ...state })),
      );
      return {
        states: dedupeCatchPathStates([...left.states, ...right.states]),
        hasUnsafeExit: right.hasUnsafeExit,
      };
    }
    const hasAbruptCompletion = doesContinuingPathReachReset
      ? subtreeCallsDefinitelyThrowingLocalFunction(stripped, context)
      : subtreeHasAbruptSynchronousOperation(stripped, functionNode, context);
    if (
      hasAbruptCompletion &&
      states.some(
        (state) =>
          !state.isCleared &&
          !state.isOwnershipLossPath &&
          !(doesContinuingPathReachReset && state.isCancellationPath),
      )
    ) {
      return { states: [], hasUnsafeExit: true };
    }
    if (!expressionUnconditionallyClearsFlag(stripped)) {
      return { states, hasUnsafeExit: false };
    }
    return {
      states: states.map((state) => ({ ...state, isCleared: true })),
      hasUnsafeExit: false,
    };
  };

  const analyzeStatements = (
    statements: EsTreeNode[],
    initialStates: CatchPathState[],
  ): CatchPathAnalysis => {
    let states = initialStates;
    for (const statement of statements) {
      if (states.length === 0) break;
      if (isNodeOfType(statement, "ReturnStatement") || isNodeOfType(statement, "ThrowStatement")) {
        if (statement.argument) {
          const argumentAnalysis = analyzeExpression(statement.argument, states);
          if (argumentAnalysis.hasUnsafeExit) return argumentAnalysis;
          states = argumentAnalysis.states;
        }
        const hasUnsafeExit = states.some(
          (state) =>
            !state.isCleared &&
            !state.isOwnershipLossPath &&
            !(doesContinuingPathReachReset && state.isCancellationPath),
        );
        if (hasUnsafeExit) return { states: [], hasUnsafeExit: true };
        states = [];
        continue;
      }
      if (isNodeOfType(statement, "BlockStatement")) {
        const nested = analyzeStatements(statement.body as EsTreeNode[], states);
        if (nested.hasUnsafeExit) return nested;
        states = nested.states;
        continue;
      }
      if (isNodeOfType(statement, "IfStatement")) {
        const testAnalysis = analyzeExpression(statement.test, states);
        if (testAnalysis.hasUnsafeExit) return testAnalysis;
        states = testAnalysis.states;
        const isCancellationPath = isCancellationGuardTest(statement.test as EsTreeNode);
        const ownershipComparison = getAsyncOwnershipComparison(
          statement.test as EsTreeNode,
          context,
        );
        const isOwnershipLossPath =
          ownershipComparison?.mode === "lost" ||
          isStableAsyncOwnershipGuard(statement.test as EsTreeNode, "lost", functionNode, context);
        const consequent = analyzeStatements(
          isNodeOfType(statement.consequent, "BlockStatement")
            ? (statement.consequent.body as EsTreeNode[])
            : [statement.consequent as EsTreeNode],
          states.map((state) => ({
            ...state,
            isCancellationPath: state.isCancellationPath || isCancellationPath,
            isOwnershipLossPath: state.isOwnershipLossPath || isOwnershipLossPath,
          })),
        );
        if (consequent.hasUnsafeExit) return consequent;
        const alternate = statement.alternate
          ? analyzeStatements(
              isNodeOfType(statement.alternate, "BlockStatement")
                ? (statement.alternate.body as EsTreeNode[])
                : [statement.alternate as EsTreeNode],
              states.map((state) => ({ ...state })),
            )
          : { states: states.map((state) => ({ ...state })), hasUnsafeExit: false };
        if (alternate.hasUnsafeExit) return alternate;
        states = dedupeCatchPathStates([...consequent.states, ...alternate.states]);
        continue;
      }
      if (isNodeOfType(statement, "VariableDeclaration")) {
        for (const declaration of statement.declarations) {
          if (!declaration.init) continue;
          const initializerAnalysis = analyzeExpression(declaration.init, states);
          if (initializerAnalysis.hasUnsafeExit) return initializerAnalysis;
          states = initializerAnalysis.states;
        }
        continue;
      }
      if (isNodeOfType(statement, "ExpressionStatement")) {
        const analyzed = analyzeExpression(statement.expression as EsTreeNode, states);
        if (analyzed.hasUnsafeExit) return analyzed;
        states = analyzed.states;
      }
    }
    return { states, hasUnsafeExit: false };
  };

  const body = isNodeOfType(handler, "CatchClause") ? handler.body : handler;
  const statements = isNodeOfType(body, "BlockStatement")
    ? (body.body as EsTreeNode[])
    : [body as EsTreeNode];
  const analysis = analyzeStatements(statements, [
    { isCleared: false, isCancellationPath: false, isOwnershipLossPath: false },
  ]);
  return (
    analysis.hasUnsafeExit ||
    (!doesContinuingPathReachReset && analysis.states.some((state) => !state.isCleared))
  );
};
const isRejectionSwallowedBeforeReset = (
  awaitNode: EsTreeNode,
  functionNode: EsTreeNode,
  resetStart: number,
  setterKey: string,
  context: RuleContext,
): boolean => {
  let child: EsTreeNode = awaitNode;
  let cursor: EsTreeNode | null | undefined = awaitNode.parent;
  while (cursor && cursor !== functionNode) {
    if (isNodeOfType(cursor, "TryStatement") && cursor.block === child && cursor.handler) {
      const tryEnd = getNodeEnd(cursor);
      const resetContinuesAfterCatch = tryEnd !== null && tryEnd < resetStart;
      if (
        tryEnd !== null &&
        !catchHandlerCanBypassReset(
          cursor.handler,
          functionNode,
          setterKey,
          context,
          resetContinuesAfterCatch,
        )
      ) {
        return true;
      }
    }
    child = cursor;
    cursor = cursor.parent ?? null;
  }
  return false;
};

const collectConditionalBranches = (
  node: EsTreeNode,
  functionNode: EsTreeNode,
): Map<EsTreeNode, "consequent" | "alternate"> => {
  const branches = new Map<EsTreeNode, "consequent" | "alternate">();
  let child: EsTreeNode = node;
  let cursor: EsTreeNode | null | undefined = node.parent;
  while (cursor && cursor !== functionNode) {
    if (isNodeOfType(cursor, "IfStatement")) {
      if (cursor.consequent === child) branches.set(cursor, "consequent");
      else if (cursor.alternate === child) branches.set(cursor, "alternate");
    }
    if (isNodeOfType(cursor, "ConditionalExpression")) {
      if (cursor.consequent === child) branches.set(cursor, "consequent");
      else if (cursor.alternate === child) branches.set(cursor, "alternate");
    }
    child = cursor;
    cursor = cursor.parent ?? null;
  }
  return branches;
};
const enclosingSwitchCase = (
  node: EsTreeNode,
  functionNode: EsTreeNode,
): EsTreeNodeOfType<"SwitchCase"> | null => {
  let cursor: EsTreeNode | null | undefined = node.parent;
  while (cursor && cursor !== functionNode) {
    if (isNodeOfType(cursor, "SwitchCase")) return cursor;
    if (isFunctionLike(cursor)) return null;
    cursor = cursor.parent ?? null;
  }
  return null;
};

const statementAlwaysExits = (node: EsTreeNode | null | undefined): boolean => {
  if (!node) return false;
  if (
    isNodeOfType(node, "BreakStatement") ||
    isNodeOfType(node, "ContinueStatement") ||
    isNodeOfType(node, "ReturnStatement") ||
    isNodeOfType(node, "ThrowStatement")
  ) {
    return true;
  }
  if (isNodeOfType(node, "BlockStatement")) {
    return statementAlwaysExits(node.body.at(-1));
  }
  if (isNodeOfType(node, "IfStatement") && node.alternate) {
    return statementAlwaysExits(node.consequent) && statementAlwaysExits(node.alternate);
  }
  return false;
};

const areSwitchCasesExclusive = (
  firstCase: EsTreeNodeOfType<"SwitchCase">,
  secondCase: EsTreeNodeOfType<"SwitchCase">,
): boolean => {
  const switchStatement = firstCase.parent;
  if (!isNodeOfType(switchStatement, "SwitchStatement") || secondCase.parent !== switchStatement) {
    return false;
  }
  const firstIndex = switchStatement.cases.findIndex((candidate) => candidate === firstCase);
  const secondIndex = switchStatement.cases.findIndex((candidate) => candidate === secondCase);
  if (firstIndex === -1 || secondIndex === -1) return false;
  const earlierIndex = Math.min(firstIndex, secondIndex);
  const laterIndex = Math.max(firstIndex, secondIndex);
  for (let caseIndex = earlierIndex; caseIndex < laterIndex; caseIndex += 1) {
    const currentCase = switchStatement.cases[caseIndex];
    if (statementAlwaysExits(currentCase.consequent.at(-1))) return true;
  }
  return false;
};

const areOnExclusiveBranches = (
  first: EsTreeNode,
  second: EsTreeNode,
  functionNode: EsTreeNode,
): boolean => {
  const firstBranches = collectConditionalBranches(first, functionNode);
  const secondBranches = collectConditionalBranches(second, functionNode);
  for (const [ifNode, branch] of firstBranches) {
    const otherBranch = secondBranches.get(ifNode);
    if (otherBranch && otherBranch !== branch) return true;
  }
  const firstCase = enclosingSwitchCase(first, functionNode);
  const secondCase = enclosingSwitchCase(second, functionNode);
  if (firstCase && secondCase && firstCase !== secondCase) {
    return areSwitchCasesExclusive(firstCase, secondCase);
  }
  return false;
};

interface SetterCall {
  value: boolean;
  start: number;
  context: "finally" | "catch" | "plain";
  node: EsTreeNode;
  protectingTry: EsTreeNodeOfType<"TryStatement"> | null;
  isUnconditional: boolean;
}

interface AwaitSite {
  node: EsTreeNodeOfType<"AwaitExpression">;
  start: number;
}

const REACT_SETTER_CALLEE_PATTERN = /^set[A-Z]/;
const isProvenNonThrowingSynchronousCall = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (isProvenNonThrowingBuiltInCall(callNode, context.scopes)) return true;
  const callee = stripParenExpression(callNode.callee);
  if (
    isNodeOfType(callee, "MemberExpression") &&
    getStaticPropertyName(callee) === "setValue" &&
    isNodeOfType(stripParenExpression(callee.object), "Identifier")
  ) {
    const receiver = stripParenExpression(callee.object);
    const receiverSymbol = context.scopes.symbolFor(receiver);
    const initializer = receiverSymbol?.initializer
      ? stripParenExpression(receiverSymbol.initializer)
      : null;
    const hookCallee =
      initializer && isNodeOfType(initializer, "CallExpression")
        ? stripParenExpression(initializer.callee)
        : null;
    if (hookCallee && isNodeOfType(hookCallee, "Identifier")) {
      const importBinding = getImportBindingForName(hookCallee, hookCallee.name);
      if (importBinding?.source === "react-hook-form" && importBinding.exportedName === "useForm") {
        return true;
      }
    }
  }
  if (isNodeOfType(callee, "Identifier")) {
    if (
      isReactHookResultReference(callee, STATE_HOOK_NAMES, 1, context.scopes) ||
      (context.scopes.isGlobalReference(callee) && REACT_SETTER_CALLEE_PATTERN.test(callee.name))
    ) {
      return true;
    }
    if (context.scopes.isGlobalReference(callee) && callee.name === "String") {
      const firstArgument = callNode.arguments[0];
      const strippedArgument = firstArgument ? stripParenExpression(firstArgument) : null;
      return Boolean(
        callNode.arguments.length === 1 &&
        strippedArgument &&
        isNodeOfType(strippedArgument, "Identifier") &&
        context.scopes.symbolFor(strippedArgument)?.kind === "catch-clause-parameter",
      );
    }
    const localFunction = resolveExactLocalFunction(callee, context.scopes);
    if (localFunction && isFunctionLike(localFunction) && !localFunction.async) {
      return (
        !subtreeCanThrowSynchronously(localFunction, localFunction, context.scopes) &&
        !helperHasUnhandledSynchronousCall(
          localFunction,
          NEVER_REJECTING_ANALYSIS_MAX_DEPTH,
          context.scopes,
        )
      );
    }
    return false;
  }
  return false;
};

const subtreeHasAbruptSynchronousOperation = (
  root: EsTreeNode,
  functionBoundary: EsTreeNode,
  context: RuleContext,
): boolean => {
  let canCompleteAbruptly = false;
  walkAst(root, (candidate) => {
    if (canCompleteAbruptly) return false;
    if (candidate !== root && isFunctionLike(candidate)) return false;
    if (isInsideNonRethrowingTry(candidate, functionBoundary)) return;
    if (isNodeOfType(candidate, "ThrowStatement") || isNodeOfType(candidate, "NewExpression")) {
      canCompleteAbruptly = true;
      return false;
    }
    if (
      isNodeOfType(candidate, "CallExpression") &&
      !isProvenNonThrowingSynchronousCall(candidate, context)
    ) {
      canCompleteAbruptly = true;
      return false;
    }
  });
  return canCompleteAbruptly;
};

const subtreeCallsDefinitelyThrowingLocalFunction = (
  root: EsTreeNode,
  context: RuleContext,
): boolean => {
  let doesDefinitelyThrow = false;
  const localFunctionThrowCoverage = new Map<EsTreeNode, boolean>();
  walkAst(root, (candidate) => {
    if (doesDefinitelyThrow) return false;
    if (candidate !== root && isFunctionLike(candidate)) return false;
    if (!isNodeOfType(candidate, "CallExpression")) return;
    const localFunction = resolveExactLocalFunction(candidate.callee, context.scopes);
    if (!localFunction || !isFunctionLike(localFunction) || localFunction.async) return;
    let doesLocalFunctionDefinitelyThrow = localFunctionThrowCoverage.get(localFunction);
    if (doesLocalFunctionDefinitelyThrow === undefined) {
      const escapingThrows: EsTreeNode[] = [];
      walkOwnFunctionScope(localFunction, (helperChild) => {
        if (
          isNodeOfType(helperChild, "ThrowStatement") &&
          !isInsideNonRethrowingTry(helperChild, localFunction)
        ) {
          escapingThrows.push(helperChild);
        }
      });
      doesLocalFunctionDefinitelyThrow = doNodesCoverEveryPathFromFunctionEntry(
        localFunction,
        escapingThrows,
        context,
      );
      localFunctionThrowCoverage.set(localFunction, doesLocalFunctionDefinitelyThrow);
    }
    if (doesLocalFunctionDefinitelyThrow) {
      doesDefinitelyThrow = true;
      return false;
    }
  });
  return doesDefinitelyThrow;
};

const hasAbruptCompletionBefore = (
  boundary: EsTreeNode,
  node: EsTreeNode,
  context: RuleContext,
  shouldTreatPotentiallyThrowingCallsAsAbrupt = true,
): boolean => {
  const nodeStart = getNodeStart(node);
  if (nodeStart === null) return true;
  let hasAbruptCompletion = false;
  walkAst(boundary, (child: EsTreeNode) => {
    if (hasAbruptCompletion) return false;
    if (child !== boundary && isFunctionLike(child)) return false;
    const childStart = getNodeStart(child);
    if (childStart === null || childStart >= nodeStart) return;
    if (isNodeOfType(child, "ReturnStatement") || isNodeOfType(child, "ThrowStatement")) {
      hasAbruptCompletion = true;
      return false;
    }
    if (isNodeOfType(child, "NewExpression")) {
      hasAbruptCompletion = true;
      return false;
    }
    if (
      shouldTreatPotentiallyThrowingCallsAsAbrupt &&
      isNodeOfType(child, "CallExpression") &&
      !isProvenNonThrowingSynchronousCall(child, context)
    ) {
      hasAbruptCompletion = true;
      return false;
    }
  });
  return hasAbruptCompletion;
};

const isUnconditionallyExecutedWithinFunction = (
  node: EsTreeNode,
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  let cursor: EsTreeNode | null | undefined = node.parent;
  while (cursor && cursor !== functionNode) {
    if (
      isNodeOfType(cursor, "IfStatement") ||
      isNodeOfType(cursor, "SwitchCase") ||
      isNodeOfType(cursor, "ConditionalExpression") ||
      isNodeOfType(cursor, "LogicalExpression") ||
      isNodeOfType(cursor, "ForStatement") ||
      isNodeOfType(cursor, "ForInStatement") ||
      isNodeOfType(cursor, "ForOfStatement") ||
      isNodeOfType(cursor, "WhileStatement") ||
      isNodeOfType(cursor, "DoWhileStatement")
    ) {
      return false;
    }
    cursor = cursor.parent ?? null;
  }
  return cursor === functionNode && !hasAbruptCompletionBefore(functionNode, node, context);
};

const getExceptionalResetProtection = (
  callNode: EsTreeNode,
  functionNode: EsTreeNode,
  context: RuleContext,
): Pick<SetterCall, "protectingTry" | "isUnconditional"> => {
  let child = callNode;
  let cursor: EsTreeNode | null | undefined = callNode.parent;
  let isUnconditional = true;
  while (cursor && cursor !== functionNode) {
    if (
      isNodeOfType(cursor, "IfStatement") ||
      isNodeOfType(cursor, "SwitchCase") ||
      isNodeOfType(cursor, "ConditionalExpression") ||
      isNodeOfType(cursor, "LogicalExpression") ||
      isNodeOfType(cursor, "ForStatement") ||
      isNodeOfType(cursor, "ForInStatement") ||
      isNodeOfType(cursor, "ForOfStatement") ||
      isNodeOfType(cursor, "WhileStatement") ||
      isNodeOfType(cursor, "DoWhileStatement")
    ) {
      isUnconditional = false;
    }
    if (isNodeOfType(cursor, "CatchClause")) {
      const tryStatement = cursor.parent;
      return {
        protectingTry: isNodeOfType(tryStatement, "TryStatement") ? tryStatement : null,
        isUnconditional:
          isUnconditional && !hasAbruptCompletionBefore(cursor.body, callNode, context),
      };
    }
    if (isNodeOfType(cursor, "TryStatement") && cursor.finalizer === child) {
      return {
        protectingTry: cursor,
        isUnconditional:
          isUnconditional &&
          Boolean(cursor.finalizer) &&
          !hasAbruptCompletionBefore(cursor.finalizer, callNode, context, false),
      };
    }
    child = cursor;
    cursor = cursor.parent ?? null;
  }
  return { protectingTry: null, isUnconditional: false };
};

const isInitiallyActiveLifecycleGuard = (guard: EsTreeNode, context: RuleContext): boolean => {
  const expression = stripParenExpression(guard);
  if (isNodeOfType(expression, "Identifier")) {
    const binding = findVariableInitializer(expression, expression.name);
    const initializer = binding?.initializer ? stripParenExpression(binding.initializer) : null;
    return Boolean(
      initializer && isNodeOfType(initializer, "Literal") && initializer.value === true,
    );
  }
  if (
    !isNodeOfType(expression, "MemberExpression") ||
    getStaticPropertyName(expression) !== "current"
  ) {
    return false;
  }
  const receiver = stripParenExpression(expression.object);
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const binding = findVariableInitializer(receiver, receiver.name);
  const initializer = binding?.initializer ? stripParenExpression(binding.initializer) : null;
  const initialValue =
    initializer && isNodeOfType(initializer, "CallExpression") ? initializer.arguments[0] : null;
  return Boolean(
    initializer &&
    isNodeOfType(initializer, "CallExpression") &&
    isReactApiCall(initializer, USE_REF_HOOK_NAMES, context.scopes, {
      allowGlobalReactNamespace: true,
      allowUnboundBareCalls: true,
    }) &&
    initialValue &&
    isNodeOfType(initialValue, "Literal") &&
    initialValue.value === true,
  );
};

const isInsideTryFinalizer = (
  node: EsTreeNode,
  tryStatement: EsTreeNodeOfType<"TryStatement">,
): boolean => {
  let cursor: EsTreeNode | null | undefined = node;
  while (cursor && cursor !== tryStatement) {
    if (cursor === tryStatement.finalizer) return true;
    cursor = cursor.parent ?? null;
  }
  return false;
};

interface BlockEntry {
  block: EsTreeNodeOfType<"BlockStatement">;
  entry: EsTreeNode;
}

const getDirectBlockEntry = (node: EsTreeNode, functionNode: EsTreeNode): BlockEntry | null => {
  let entry = node;
  let cursor: EsTreeNode | null | undefined = node.parent;
  while (cursor && cursor !== functionNode) {
    if (isNodeOfType(cursor, "BlockStatement")) return { block: cursor, entry };
    entry = cursor;
    cursor = cursor.parent ?? null;
  }
  return null;
};

const claimPrecedesTruthySet = (
  claimNode: EsTreeNode,
  truthySet: SetterCall,
  firstRiskyAwait: AwaitSite,
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const claimStart = getNodeStart(claimNode);
  if (
    claimStart === null ||
    claimStart >= firstRiskyAwait.start ||
    truthySet.start >= firstRiskyAwait.start
  ) {
    return false;
  }
  const claimEntry = getDirectBlockEntry(claimNode, functionNode);
  const truthyEntry = getDirectBlockEntry(truthySet.node, functionNode);
  if (!claimEntry || !truthyEntry || claimEntry.block !== truthyEntry.block) return false;
  let claimCursor: EsTreeNode | null | undefined = claimNode.parent;
  while (claimCursor && claimCursor !== claimEntry.block) {
    if (
      isNodeOfType(claimCursor, "IfStatement") ||
      isNodeOfType(claimCursor, "SwitchCase") ||
      isNodeOfType(claimCursor, "ConditionalExpression") ||
      isNodeOfType(claimCursor, "LogicalExpression") ||
      isNodeOfType(claimCursor, "ForStatement") ||
      isNodeOfType(claimCursor, "ForInStatement") ||
      isNodeOfType(claimCursor, "ForOfStatement") ||
      isNodeOfType(claimCursor, "WhileStatement") ||
      isNodeOfType(claimCursor, "DoWhileStatement")
    ) {
      return false;
    }
    claimCursor = claimCursor.parent ?? null;
  }
  const claimIndex = claimEntry.block.body.findIndex((statement) => statement === claimEntry.entry);
  const truthyIndex = claimEntry.block.body.findIndex(
    (statement) => statement === truthyEntry.entry,
  );
  if (claimIndex === -1 || truthyIndex === -1 || claimIndex >= truthyIndex) return false;
  return claimEntry.block.body
    .slice(claimIndex + 1, truthyIndex)
    .every(
      (statement) =>
        !subtreeHasAbruptSynchronousOperation(statement as EsTreeNode, functionNode, context),
    );
};

const getOwningFunction = (functionNode: EsTreeNode): EsTreeNode => {
  let ownerFunction = functionNode;
  let cursor: EsTreeNode | null | undefined = functionNode.parent;
  while (cursor) {
    if (isFunctionLike(cursor)) ownerFunction = cursor;
    cursor = cursor.parent ?? null;
  }
  return ownerFunction;
};

const isEffectInvalidationPairedWithReset = (
  writeNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  context: RuleContext,
): boolean => {
  const truthyCall = truthySets[0]?.node;
  if (!truthyCall || !isNodeOfType(truthyCall, "CallExpression")) return false;
  const setter = getSetterBooleanValue(truthyCall, context);
  if (!setter) return false;
  let effectCallback: EsTreeNode | null | undefined = writeNode.parent;
  while (effectCallback && !isFunctionLike(effectCallback)) {
    effectCallback = effectCallback.parent ?? null;
  }
  if (!effectCallback || !isEffectCallback(effectCallback, context)) return false;
  if (!isUnconditionallyExecutedWithinFunction(writeNode, effectCallback, context)) return false;
  const writeEntry = getDirectBlockEntry(writeNode, effectCallback);
  if (!writeEntry) return false;
  let isPaired = false;
  walkOwnFunctionScope(effectCallback, (candidate) => {
    if (isPaired || !isNodeOfType(candidate, "CallExpression")) return;
    const candidateSetter = getSetterBooleanValue(candidate, context);
    if (
      candidateSetter?.setterKey !== setter.setterKey ||
      candidateSetter.value ||
      !isUnconditionallyExecutedWithinFunction(candidate, effectCallback, context)
    ) {
      return;
    }
    const resetEntry = getDirectBlockEntry(candidate, effectCallback);
    if (!resetEntry || resetEntry.block !== writeEntry.block) return;
    const writeIndex = writeEntry.block.body.findIndex(
      (statement) => statement === writeEntry.entry,
    );
    const resetIndex = resetEntry.block.body.findIndex(
      (statement) => statement === resetEntry.entry,
    );
    if (writeIndex === -1 || resetIndex === -1) return;
    if (resetIndex <= writeIndex) {
      isPaired = true;
      return false;
    }
    isPaired = writeEntry.block.body
      .slice(writeIndex + 1, resetIndex)
      .every(
        (statement) =>
          !subtreeHasAbruptSynchronousOperation(statement as EsTreeNode, effectCallback, context),
      );
    return isPaired ? false : undefined;
  });
  return isPaired;
};

const isUnconditionalReturnBranch = (statement: EsTreeNode): boolean => {
  if (isNodeOfType(statement, "ReturnStatement")) return true;
  return Boolean(
    isNodeOfType(statement, "BlockStatement") &&
    statement.body.length === 1 &&
    isNodeOfType(statement.body[0] as EsTreeNode, "ReturnStatement"),
  );
};

const findSingleFlightSnapshotClaim = (
  tokenInitializer: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  firstRiskyAwait: AwaitSite,
  resetNode: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const snapshotEntry = getDirectBlockEntry(tokenInitializer, functionNode);
  const resetEntry = getDirectBlockEntry(resetNode, functionNode);
  if (!snapshotEntry || !resetEntry) return null;
  const claimCandidates: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  const releaseCandidates: EsTreeNodeOfType<"AssignmentExpression">[] = [];
  walkOwnFunctionScope(functionNode, (candidate) => {
    if (
      !isNodeOfType(candidate, "AssignmentExpression") ||
      candidate.operator !== "=" ||
      !getReactRefCurrent(candidate.left, context)
    ) {
      return;
    }
    const assignedValue = stripParenExpression(candidate.right);
    if (!isNodeOfType(assignedValue, "Literal") || typeof assignedValue.value !== "boolean") {
      return;
    }
    const candidateKey = serializeReferenceKey({
      node: candidate.left,
      scopes: context.scopes,
    });
    if (!candidateKey) return;
    if (!assignedValue.value) {
      const candidateEntry = getDirectBlockEntry(candidate, functionNode);
      if (candidateEntry?.block === resetEntry.block) releaseCandidates.push(candidate);
      return;
    }
    if (
      !truthySets.some((truthySet) =>
        claimPrecedesTruthySet(candidate, truthySet, firstRiskyAwait, functionNode, context),
      )
    ) {
      return;
    }
    const candidateEntry = getDirectBlockEntry(candidate, functionNode);
    if (!candidateEntry || candidateEntry.block !== snapshotEntry.block) return;
    const candidateIndex = candidateEntry.block.body.findIndex(
      (statement) => statement === candidateEntry.entry,
    );
    const snapshotIndex = candidateEntry.block.body.findIndex(
      (statement) => statement === snapshotEntry.entry,
    );
    if (candidateIndex === -1 || snapshotIndex === -1 || candidateIndex >= snapshotIndex) return;
    const guardIndex = candidateEntry.block.body.findLastIndex((statement, statementIndex) => {
      if (
        statementIndex >= candidateIndex ||
        !isNodeOfType(statement, "IfStatement") ||
        statement.alternate !== null ||
        !isUnconditionalReturnBranch(statement.consequent)
      ) {
        return false;
      }
      return (
        serializeReferenceKey({
          node: stripParenExpression(statement.test),
          scopes: context.scopes,
        }) === candidateKey
      );
    });
    if (
      guardIndex === -1 ||
      !candidateEntry.block.body
        .slice(guardIndex + 1, candidateIndex)
        .every(
          (statement) =>
            !subtreeHasAbruptSynchronousOperation(statement as EsTreeNode, functionNode, context),
        )
    ) {
      return;
    }
    claimCandidates.push(candidate);
  });
  const claim = claimCandidates.find((claimCandidate) => {
    const candidateKey = serializeReferenceKey({
      node: claimCandidate.left,
      scopes: context.scopes,
    });
    return releaseCandidates.some(
      (releaseCandidate) =>
        serializeReferenceKey({
          node: releaseCandidate.left,
          scopes: context.scopes,
        }) === candidateKey,
    );
  });
  if (!claim) return null;
  const claimKey = serializeReferenceKey({ node: claim.left, scopes: context.scopes });
  const release = releaseCandidates.find(
    (releaseCandidate) =>
      serializeReferenceKey({
        node: releaseCandidate.left,
        scopes: context.scopes,
      }) === claimKey,
  );
  if (!claimKey || !release) return null;
  const releaseEntry = getDirectBlockEntry(release, functionNode);
  if (!releaseEntry || releaseEntry.block !== resetEntry.block) return null;
  const releaseIndex = resetEntry.block.body.findIndex(
    (statement) => statement === releaseEntry.entry,
  );
  const resetIndex = resetEntry.block.body.findIndex((statement) => statement === resetEntry.entry);
  if (
    releaseIndex === -1 ||
    resetIndex === -1 ||
    !resetEntry.block.body
      .slice(Math.min(releaseIndex, resetIndex) + 1, Math.max(releaseIndex, resetIndex))
      .every(
        (statement) =>
          !subtreeHasAbruptSynchronousOperation(statement as EsTreeNode, functionNode, context),
      )
  ) {
    return null;
  }
  let didFindUnsafeWrite = false;
  walkAst(getOwningFunction(functionNode), (candidate) => {
    if (didFindUnsafeWrite || candidate === claim || candidate === release) return;
    const writeTarget = isNodeOfType(candidate, "AssignmentExpression")
      ? candidate.left
      : isNodeOfType(candidate, "UpdateExpression") ||
          (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "delete")
        ? candidate.argument
        : null;
    if (
      writeTarget &&
      serializeReferenceKey({ node: writeTarget, scopes: context.scopes }) === claimKey &&
      !isEffectInvalidationPairedWithReset(candidate, truthySets, context)
    ) {
      didFindUnsafeWrite = true;
    }
  });
  return didFindUnsafeWrite ? null : claim;
};

const isCleanupInvalidationPairedWithRestart = (
  writeNode: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  resetNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const cleanup = findEnclosingFunction(writeNode);
  const effect = cleanup && findEnclosingFunction(cleanup);
  if (!cleanup || !effect || !isEffectCallback(effect, context)) return false;
  if (!collectReturnedCleanupFunctions(effect, context.scopes).includes(cleanup)) return false;
  const effectCall = findTransparentExpressionRoot(effect).parent;
  if (!isNodeOfType(effectCall, "CallExpression")) return false;
  const dependencies = effectCall.arguments[1];
  if (!isNodeOfType(dependencies, "ArrayExpression")) return false;
  const hasStableDependencies = dependencies.elements.every((dependency) => {
    if (!dependency) return false;
    if (isNodeOfType(dependency, "Literal")) return true;
    const callback = getReactUseCallbackCall(dependency, context.scopes);
    const callbackDependencies = callback?.arguments[1];
    return Boolean(
      callbackDependencies &&
      isNodeOfType(callbackDependencies, "ArrayExpression") &&
      callbackDependencies.elements.length === 0,
    );
  });
  if (hasStableDependencies) return true;
  return doesEffectRestartLoadingRequest(effect, functionNode, truthySets, context, {
    cleanup,
    invalidation: writeNode,
    resetNode,
  });
};

const resolveDirectStateSetter = (setter: EsTreeNode, context: RuleContext) => {
  const symbol = context.scopes.symbolFor(setter);
  const declaration = symbol?.declarationNode;
  const initializer = symbol?.initializer && stripParenExpression(symbol.initializer);
  return symbol?.kind === "const" &&
    isNodeOfType(declaration, "VariableDeclarator") &&
    isNodeOfType(declaration.id, "ArrayPattern") &&
    declaration.id.elements[1] === symbol.bindingIdentifier &&
    isNodeOfType(initializer, "CallExpression") &&
    isClosedReactHookCall(initializer, "useState", context.scopes)
    ? symbol
    : null;
};

const isClosedResetPairedWithRestart = (
  effect: EsTreeNode,
  cleanup: EsTreeNode,
  invalidation: EsTreeNode,
  functionNode: EsTreeNode,
  truthyCall: EsTreeNodeOfType<"CallExpression">,
  resetNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(effect, "ArrowFunctionExpression") ||
    effect.async ||
    !isNodeOfType(effect.body, "BlockStatement") ||
    !isNodeOfType(cleanup, "ArrowFunctionExpression") ||
    cleanup.async ||
    !isNodeOfType(cleanup.body, "BlockStatement") ||
    cleanup.body.body.length !== 1 ||
    !isNodeOfType(invalidation, "AssignmentExpression") ||
    invalidation.operator !== "+=" ||
    !isNodeOfType(invalidation.right, "Literal") ||
    invalidation.right.value !== 1 ||
    cleanup.body.body[0] !== invalidation.parent
  )
    return false;
  const [gate, launch, returned] = effect.body.body;
  if (
    effect.body.body.length !== 3 ||
    !isNodeOfType(gate, "IfStatement") ||
    gate.alternate ||
    !isNodeOfType(gate.consequent, "BlockStatement") ||
    gate.consequent.body.length !== 1 ||
    !isNodeOfType(gate.consequent.body[0], "ReturnStatement") ||
    gate.consequent.body[0].argument ||
    !isNodeOfType(returned, "ReturnStatement") ||
    returned.argument !== cleanup ||
    !isNodeOfType(launch, "ExpressionStatement")
  )
    return false;
  const invocation =
    isNodeOfType(launch.expression, "UnaryExpression") && launch.expression.operator === "void"
      ? launch.expression.argument
      : launch.expression;
  if (
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.optional ||
    invocation.arguments.length !== 0 ||
    resolveSameFileHelperFunction(invocation, context.scopes) !== functionNode
  )
    return false;

  const test = stripParenExpression(gate.test);
  if (!isNodeOfType(test, "UnaryExpression") || test.operator !== "!") return false;
  const gateValue = stripParenExpression(test.argument);
  if (!isNodeOfType(gateValue, "Identifier")) return false;
  const gateSymbol = context.scopes.symbolFor(gateValue);
  const owner = getOwningFunction(functionNode);
  if (
    !gateSymbol ||
    gateSymbol.kind !== "parameter" ||
    findEnclosingFunction(gateSymbol.bindingIdentifier) !== owner ||
    gateSymbol.references.some((reference) => reference.flag !== "read")
  )
    return false;
  const effectCall = findTransparentExpressionRoot(effect).parent;
  const hasGateDependency = (call: EsTreeNode | null | undefined): boolean => {
    if (
      !isNodeOfType(call, "CallExpression") ||
      !isClosedReactHookCall(call, "useEffect", context.scopes) ||
      findEnclosingFunction(call) !== owner ||
      !context.cfg.isUnconditionalFromEntry(call)
    )
      return false;
    const dependencies = call.arguments[1];
    return (
      isNodeOfType(dependencies, "ArrayExpression") &&
      dependencies.elements.some(
        (value) =>
          isNodeOfType(value, "Identifier") && context.scopes.symbolFor(value) === gateSymbol,
      )
    );
  };
  if (!hasGateDependency(effectCall) || !isNodeOfType(effectCall, "CallExpression")) return false;
  const restartDependencies = effectCall.arguments[1];
  const callbackSymbol = isNodeOfType(invocation.callee, "Identifier")
    ? context.scopes.symbolFor(invocation.callee)
    : null;
  const callbackInitializer =
    callbackSymbol?.initializer && stripParenExpression(callbackSymbol.initializer);
  if (
    callbackSymbol?.kind !== "const" ||
    !isNodeOfType(callbackInitializer, "CallExpression") ||
    !isClosedReactHookCall(callbackInitializer, "useCallback", context.scopes) ||
    !isNodeOfType(restartDependencies, "ArrayExpression") ||
    !restartDependencies.elements.some(
      (element) =>
        isNodeOfType(element, "Identifier") && context.scopes.symbolFor(element) === callbackSymbol,
    )
  )
    return false;

  let hasDirectEval = false;
  walkAst(owner, (node) => {
    if (
      isNodeOfType(node, "CallExpression") &&
      isNodeOfType(node.callee, "Identifier") &&
      node.callee.name === "eval" &&
      context.scopes.isGlobalReference(node.callee)
    ) {
      hasDirectEval = true;
      return false;
    }
  });
  if (hasDirectEval) return false;

  const holder = getReactRefCurrent(invalidation.left, context);
  const holderSymbol = holder && context.scopes.symbolFor(holder.object);
  const hook = holderSymbol?.initializer && stripParenExpression(holderSymbol.initializer);
  const seed = isNodeOfType(hook, "CallExpression") ? hook.arguments[0] : null;
  if (
    !holderSymbol ||
    holderSymbol.kind !== "const" ||
    !isNodeOfType(hook, "CallExpression") ||
    !isClosedReactHookCall(hook, "useRef", context.scopes) ||
    hook.arguments.length !== 1 ||
    !isNodeOfType(seed, "Literal") ||
    seed.value !== 0
  )
    return false;
  let acquisition: EsTreeNode | null = null;
  const comparisons: EsTreeNodeOfType<"BinaryExpression">[] = [];
  for (const reference of holderSymbol.references) {
    const member = reference.identifier.parent;
    if (
      reference.flag !== "read" ||
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== reference.identifier ||
      getStaticPropertyName(member) !== "current"
    )
      return false;
    const use = member.parent;
    if (member === holder && use === invalidation) continue;
    if (
      isNodeOfType(use, "UpdateExpression") &&
      use.operator === "++" &&
      use.prefix &&
      use.argument === member &&
      findEnclosingFunction(use) === functionNode &&
      !acquisition
    ) {
      acquisition = use;
    } else if (
      isNodeOfType(use, "BinaryExpression") &&
      (use.operator === "===" || use.operator === "!==") &&
      findEnclosingFunction(use) === functionNode
    ) {
      comparisons.push(use);
    } else {
      return false;
    }
  }
  const claimDeclaration = acquisition?.parent;
  if (
    !isNodeOfType(claimDeclaration, "VariableDeclarator") ||
    !isNodeOfType(claimDeclaration.id, "Identifier")
  )
    return false;
  const claimStatement = claimDeclaration.parent;
  if (
    !isNodeOfType(functionNode, "ArrowFunctionExpression") ||
    !functionNode.async ||
    functionNode.params.length !== 0 ||
    !isNodeOfType(functionNode.body, "BlockStatement") ||
    functionNode.body.body[0] !== claimStatement ||
    !isNodeOfType(claimStatement, "VariableDeclaration") ||
    claimStatement.declarations.length !== 1
  )
    return false;
  const token = context.scopes.symbolFor(claimDeclaration.id);
  if (
    !token ||
    token.kind !== "const" ||
    token.references.some((reference) => reference.flag !== "read") ||
    comparisons.some(
      (comparison) =>
        context.scopes.symbolFor(comparison.left) !== token &&
        context.scopes.symbolFor(comparison.right) !== token,
    )
  )
    return false;

  const loadingSetter = truthyCall.callee;
  const setterSymbol = resolveDirectStateSetter(loadingSetter, context);
  if (!setterSymbol || !isNodeOfType(resetNode, "CallExpression")) return false;

  const { protectingTry } = getExceptionalResetProtection(resetNode, functionNode, context);
  const truthyEntry = getDirectBlockEntry(truthyCall, functionNode);
  const tryEntry = protectingTry && getDirectBlockEntry(protectingTry, functionNode);
  if (
    !protectingTry ||
    !isInsideTryFinalizer(resetNode, protectingTry) ||
    !truthyEntry ||
    truthyEntry.block !== functionNode.body ||
    !isNodeOfType(truthyEntry.entry, "ExpressionStatement") ||
    truthyEntry.entry.expression !== truthyCall ||
    !tryEntry ||
    tryEntry.block !== truthyEntry.block ||
    tryEntry.entry !== protectingTry
  )
    return false;
  const statements = truthyEntry.block.body;
  const truthyIndex = statements.findIndex((statement) => statement === truthyEntry.entry);
  const tryIndex = statements.findIndex((statement) => statement === protectingTry);
  if (
    truthyIndex === -1 ||
    tryIndex <= truthyIndex ||
    !statements.slice(truthyIndex + 1, tryIndex).every((statement) => {
      const call = isNodeOfType(statement, "ExpressionStatement") ? statement.expression : null;
      return (
        isNodeOfType(call, "CallExpression") &&
        !call.optional &&
        call.arguments.length === 1 &&
        isNodeOfType(call.arguments[0], "Literal") &&
        Boolean(resolveDirectStateSetter(call.callee, context))
      );
    })
  )
    return false;

  const coveredEntries: EsTreeNode[] = [protectingTry];
  const hasReset = collectLoadingLifecycleResets(owner, loadingSetter, context).some((reset) => {
    if (
      reset.onlyInactive ||
      !isNodeOfType(reset.value, "Literal") ||
      reset.value.value !== false ||
      !isNodeOfType(reset.boundary, "ArrowFunctionExpression") ||
      !hasGateDependency(findTransparentExpressionRoot(reset.boundary).parent)
    )
      return false;
    const resetCall = reset.value.parent;
    if (!isNodeOfType(resetCall, "CallExpression") || resetCall.arguments.length !== 1)
      return false;
    const resetEntry = getDirectBlockEntry(resetCall, reset.boundary);
    if (
      !resetEntry ||
      resetEntry.block !== reset.boundary.body ||
      !isNodeOfType(resetEntry.entry, "ExpressionStatement") ||
      resetEntry.entry.expression !== resetCall
    )
      return false;
    const resetIndex = resetEntry.block.body.findIndex(
      (statement) => statement === resetEntry.entry,
    );
    if (
      resetIndex === -1 ||
      resetEntry.block.body
        .slice(0, resetIndex)
        .some((statement) =>
          subtreeHasAbruptSynchronousOperation(statement, reset.boundary, context),
        )
    )
      return false;
    return setterSymbol.references.every((reference) => {
      if (reference.flag !== "read") return false;
      const call = reference.identifier.parent;
      if (
        !isNodeOfType(call, "CallExpression") ||
        call.optional ||
        call.callee !== reference.identifier ||
        call.arguments.length !== 1 ||
        !isNodeOfType(call.arguments[0], "Literal")
      )
        return false;
      if (call === resetCall || call === truthyCall) return true;
      if (findEnclosingFunction(call) !== functionNode || call.arguments[0].value !== false)
        return false;
      coveredEntries.push(call);
      return true;
    });
  });
  return hasReset && doNodesCoverEveryPathFromFunctionEntry(functionNode, coveredEntries, context);
};

const doesEffectRestartLoadingRequest = (
  effect: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  context: RuleContext,
  cleanupInvalidation?: { cleanup: EsTreeNode; invalidation: EsTreeNode; resetNode: EsTreeNode },
): boolean => {
  const truthyCall = truthySets[0]?.node;
  if (!isNodeOfType(truthyCall, "CallExpression")) return false;
  const resets = collectLoadingLifecycleResets(
    getOwningFunction(functionNode),
    truthyCall.callee,
    context,
  );
  const resetValues = new Set(
    resets.flatMap((reset) => [...reset.inactiveKeys].filter((key) => reset.dependencies.has(key))),
  );
  const coveredNodes: EsTreeNode[] = [];
  walkOwnFunctionScope(effect, (candidate) => {
    if (
      isNodeOfType(candidate, "CallExpression") &&
      resolveSameFileHelperFunction(candidate, context.scopes) === functionNode
    )
      coveredNodes.push(candidate);
    if (
      !isNodeOfType(candidate, "IfStatement") ||
      candidate.alternate ||
      !(
        isUnconditionalReturnBranch(candidate.consequent) ||
        (isNodeOfType(candidate.consequent, "BlockStatement") &&
          isNodeOfType(candidate.consequent.body.at(-1), "ReturnStatement") &&
          candidate.consequent.body
            .slice(0, -1)
            .every((statement) => isNodeOfType(statement, "ExpressionStatement")))
      )
    )
      return;
    const test = stripParenExpression(candidate.test);
    if (!isNodeOfType(test, "UnaryExpression") || test.operator !== "!") return;
    const guardKey = serializeReferenceKey({ node: test.argument, scopes: context.scopes });
    if (guardKey && resetValues.has(guardKey)) coveredNodes.push(candidate.consequent);
  });
  return (
    doNodesCoverEveryPathFromFunctionEntry(effect, coveredNodes, context, {
      ignoreThrowEdges: true,
    }) ||
    Boolean(
      cleanupInvalidation &&
      truthySets.length === 1 &&
      isClosedResetPairedWithRestart(
        effect,
        cleanupInvalidation.cleanup,
        cleanupInvalidation.invalidation,
        functionNode,
        truthyCall,
        cleanupInvalidation.resetNode,
        context,
      ),
    )
  );
};

const hasLoadingRequestRestartOnKeys = (
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  requiredKeys: ReadonlySet<string>,
  context: RuleContext,
): boolean => {
  const callbackCall = findTransparentExpressionRoot(functionNode).parent;
  const callbackDependencies = isNodeOfType(callbackCall, "CallExpression")
    ? callbackCall.arguments[1]
    : null;
  if (!isNodeOfType(callbackDependencies, "ArrayExpression")) return false;
  const callbackKeys = callbackDependencies.elements.flatMap((dependency) => {
    const key = dependency && serializeReferenceKey({ node: dependency, scopes: context.scopes });
    return key ? [key] : [];
  });
  let restarts = false;
  walkOwnFunctionScope(getOwningFunction(functionNode), (candidate) => {
    if (
      !isNodeOfType(candidate, "CallExpression") ||
      !isReactApiCall(candidate, EFFECT_HOOK_NAMES, context.scopes, {
        allowUnboundBareCalls: true,
        allowGlobalReactNamespace: true,
      })
    )
      return;
    const effect = candidate.arguments[0];
    const dependencies = candidate.arguments[1];
    if (!isFunctionLike(effect) || !isNodeOfType(dependencies, "ArrayExpression")) return;
    const followsCallback = dependencies.elements.some(
      (dependency) =>
        dependency && getReactUseCallbackCall(dependency, context.scopes) === callbackCall,
    );
    const coveredKeys = new Set(
      dependencies.elements.flatMap((dependency) => {
        const key =
          dependency && serializeReferenceKey({ node: dependency, scopes: context.scopes });
        return key ? [key] : [];
      }),
    );
    if (followsCallback) for (const key of callbackKeys) coveredKeys.add(key);
    if (
      [...requiredKeys].every((key) => coveredKeys.has(key)) &&
      doesEffectRestartLoadingRequest(effect, functionNode, truthySets, context)
    )
      restarts = true;
  });
  return restarts;
};

const isLifecycleResetPairedInvalidation = (
  write: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  context: RuleContext,
): boolean => {
  const truthyCall = truthySets[0]?.node;
  if (!isNodeOfType(truthyCall, "CallExpression")) return false;
  const owner = getOwningFunction(functionNode);
  const effect = findEnclosingFunction(write);
  if (effect && isEffectCallback(effect, context)) {
    const calls: EsTreeNode[] = [];
    walkOwnFunctionScope(effect, (candidate) => {
      if (
        isNodeOfType(candidate, "CallExpression") &&
        resolveSameFileHelperFunction(candidate, context.scopes) === functionNode
      )
        calls.push(candidate);
    });
    if (doNodesCoverEveryPathAfterNode(write, calls, context)) return true;
  }
  return collectLoadingLifecycleResets(owner, truthyCall.callee, context).some(
    (reset) =>
      isNodeOfType(reset.boundary, "BlockStatement") &&
      isNodeOnUnconditionalPath(write, reset.boundary) &&
      hasLoadingRequestRestartOnKeys(functionNode, truthySets, reset.dependencies, context),
  );
};

const isInactiveResetBackedInvalidation = (
  write: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  context: RuleContext,
): boolean => {
  const effect = findEnclosingFunction(write);
  const truthyCall = truthySets[0]?.node;
  if (!effect || !isEffectCallback(effect, context) || !isNodeOfType(truthyCall, "CallExpression"))
    return false;
  const effectCall = findTransparentExpressionRoot(effect).parent;
  const dependencies = isNodeOfType(effectCall, "CallExpression") ? effectCall.arguments[1] : null;
  if (!isNodeOfType(dependencies, "ArrayExpression")) return false;
  const resets = collectLoadingLifecycleResets(
    getOwningFunction(functionNode),
    truthyCall.callee,
    context,
  );
  let branch = write;
  while (branch.parent && branch.parent !== effect) {
    const parent = branch.parent;
    if (isNodeOfType(parent, "IfStatement") && parent.consequent === branch && !parent.alternate) {
      const guard = stripParenExpression(parent.test);
      if (isNodeOfType(guard, "UnaryExpression") && guard.operator === "!") {
        const key = serializeReferenceKey({ node: guard.argument, scopes: context.scopes });
        return Boolean(
          key &&
          dependencies.elements.some(
            (dependency) =>
              dependency &&
              serializeReferenceKey({ node: dependency, scopes: context.scopes }) === key,
          ) &&
          resets.some((reset) => reset.dependencies.has(key) && reset.inactiveKeys.has(key)),
        );
      }
    }
    branch = parent;
  }
  return false;
};

const findOwnershipClaim = (
  comparison: AsyncOwnershipComparison,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  firstRiskyAwait: AwaitSite,
  resetNode: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const refKey = serializeReferenceKey({
    node: comparison.refCurrent,
    scopes: context.scopes,
  });
  const tokenKey = serializeReferenceKey({ node: comparison.token, scopes: context.scopes });
  if (!refKey || !tokenKey) return null;
  const candidates: EsTreeNode[] = [];
  const tokenSymbol = context.scopes.symbolFor(comparison.token);
  const tokenInitializer = tokenSymbol?.initializer
    ? stripParenExpression(tokenSymbol.initializer)
    : null;
  const firstTruthyNode = truthySets[0]?.node;
  const loadingSetterKey =
    firstTruthyNode && isNodeOfType(firstTruthyNode, "CallExpression")
      ? getSetterBooleanValue(firstTruthyNode, context)?.setterKey
      : null;
  const isPairedOwnershipTransfer = (writeNode: EsTreeNode): boolean => {
    if (!loadingSetterKey) return false;
    let writeFunction: EsTreeNode | null | undefined = writeNode.parent;
    while (writeFunction && !isFunctionLike(writeFunction)) {
      writeFunction = writeFunction.parent ?? null;
    }
    if (!writeFunction) return false;
    const writeEntry = getDirectBlockEntry(writeNode, writeFunction);
    if (!writeEntry) return false;
    let isPaired = false;
    walkOwnFunctionScope(writeFunction, (child) => {
      if (isPaired || !isNodeOfType(child, "CallExpression")) return;
      const setter = getSetterBooleanValue(child, context);
      if (setter?.setterKey !== loadingSetterKey) return;
      const setterEntry = getDirectBlockEntry(child, writeFunction);
      if (
        !setterEntry ||
        setterEntry.block !== writeEntry.block ||
        !isNodeOnUnconditionalPath(child, setterEntry.block)
      )
        return;
      const writeIndex = writeEntry.block.body.findIndex(
        (statement) => statement === writeEntry.entry,
      );
      const setterIndex = setterEntry.block.body.findIndex(
        (statement) => statement === setterEntry.entry,
      );
      if (writeIndex === -1 || setterIndex <= writeIndex) return;
      isPaired = writeEntry.block.body
        .slice(writeIndex + 1, setterIndex)
        .every(
          (statement) => !subtreeHasAbruptSynchronousOperation(statement, writeFunction, context),
        );
      return isPaired ? false : undefined;
    });
    return isPaired;
  };
  if (comparison.isOrdered && !isNodeOfType(tokenInitializer, "UpdateExpression")) return null;
  if (
    tokenInitializer &&
    isNodeOfType(tokenInitializer, "UpdateExpression") &&
    tokenInitializer.operator === "++" &&
    serializeReferenceKey({ node: tokenInitializer.argument, scopes: context.scopes }) === refKey
  ) {
    candidates.push(tokenInitializer);
  }
  if (
    tokenInitializer &&
    getReactRefCurrent(tokenInitializer, context) &&
    serializeReferenceKey({ node: tokenInitializer, scopes: context.scopes }) === refKey
  ) {
    const singleFlightClaim = findSingleFlightSnapshotClaim(
      tokenInitializer,
      functionNode,
      truthySets,
      firstRiskyAwait,
      resetNode,
      context,
    );
    if (singleFlightClaim) candidates.push(singleFlightClaim);
  }
  if (tokenInitializer && isNodeOfType(tokenInitializer, "UpdateExpression")) {
    const generationKey = serializeReferenceKey({
      node: tokenInitializer.argument,
      scopes: context.scopes,
    });
    if (generationKey && generationKey === refKey) {
      const ownerFunction = getOwningFunction(functionNode);
      let didFindOtherGenerationWrite = false;
      walkAst(ownerFunction, (candidate) => {
        if (didFindOtherGenerationWrite || candidate === tokenInitializer) return;
        const writeTarget = isNodeOfType(candidate, "AssignmentExpression")
          ? candidate.left
          : isNodeOfType(candidate, "UpdateExpression") ||
              (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "delete")
            ? candidate.argument
            : null;
        if (
          writeTarget &&
          serializeReferenceKey({ node: writeTarget, scopes: context.scopes }) === generationKey &&
          !isPairedOwnershipTransfer(candidate) &&
          !isEffectInvalidationPairedWithReset(candidate, truthySets, context) &&
          !isInactiveResetBackedInvalidation(candidate, functionNode, truthySets, context) &&
          !isLifecycleResetPairedInvalidation(candidate, functionNode, truthySets, context) &&
          !isCleanupInvalidationPairedWithRestart(
            candidate,
            functionNode,
            truthySets,
            resetNode,
            context,
          )
        ) {
          didFindOtherGenerationWrite = true;
        }
      });
      if (didFindOtherGenerationWrite) return null;
    }
  }
  walkOwnFunctionScope(functionNode, (candidate) => {
    if (!isNodeOfType(candidate, "AssignmentExpression") || candidate.operator !== "=") return;
    if (
      serializeReferenceKey({ node: candidate.left, scopes: context.scopes }) === refKey &&
      serializeReferenceKey({ node: candidate.right, scopes: context.scopes }) === tokenKey
    ) {
      candidates.push(candidate);
    }
  });
  const claim = candidates.find((candidate) =>
    truthySets.some((truthySet) =>
      claimPrecedesTruthySet(candidate, truthySet, firstRiskyAwait, functionNode, context),
    ),
  );
  if (!claim) return null;
  let didFindOtherWrite = false;
  walkAst(getOwningFunction(functionNode), (candidate) => {
    if (didFindOtherWrite || candidate === claim) return;
    const writeTarget = isNodeOfType(candidate, "AssignmentExpression")
      ? candidate.left
      : isNodeOfType(candidate, "UpdateExpression") ||
          (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "delete")
        ? candidate.argument
        : null;
    if (
      writeTarget &&
      serializeReferenceKey({ node: writeTarget, scopes: context.scopes }) === refKey &&
      !isPairedOwnershipTransfer(candidate) &&
      !isEffectInvalidationPairedWithReset(candidate, truthySets, context) &&
      !isInactiveResetBackedInvalidation(candidate, functionNode, truthySets, context) &&
      !isLifecycleResetPairedInvalidation(candidate, functionNode, truthySets, context) &&
      !isCleanupInvalidationPairedWithRestart(
        candidate,
        functionNode,
        truthySets,
        resetNode,
        context,
      )
    ) {
      didFindOtherWrite = true;
    }
  });
  return didFindOtherWrite ? null : claim;
};

const isClaimedOwnershipComparison = (
  test: EsTreeNode,
  expectedMode: AsyncOwnershipComparison["mode"],
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  firstRiskyAwait: AwaitSite,
  resetNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const comparison = getAsyncOwnershipComparison(test, context);
  return Boolean(
    comparison &&
    comparison.mode === expectedMode &&
    findOwnershipClaim(comparison, functionNode, truthySets, firstRiskyAwait, resetNode, context),
  );
};

const hasLifecycleGuardWriteOutsideCleanup = (
  effectCallback: EsTreeNode,
  guardKey: string,
  acceptedAssignments: ReadonlySet<EsTreeNode>,
  context: RuleContext,
): boolean => {
  let didFindOtherWrite = false;
  walkAst(effectCallback, (candidate) => {
    if (didFindOtherWrite) return false;
    if (isNodeOfType(candidate, "AssignmentExpression")) {
      if (
        serializeReferenceKey({ node: candidate.left, scopes: context.scopes }) === guardKey &&
        !acceptedAssignments.has(candidate)
      ) {
        didFindOtherWrite = true;
        return false;
      }
      return;
    }
    if (
      (isNodeOfType(candidate, "UpdateExpression") ||
        (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "delete")) &&
      serializeReferenceKey({ node: candidate.argument, scopes: context.scopes }) === guardKey
    ) {
      didFindOtherWrite = true;
      return false;
    }
  });
  return didFindOtherWrite;
};

const collectCleanupBackedLifecycleAssignments = (
  effectCallback: EsTreeNode,
  guardKey: string,
  context: RuleContext,
  initiallyActive = true,
): ReadonlySet<EsTreeNode> | null => {
  const acceptedAssignments = new Set<EsTreeNode>();
  for (const cleanupFunction of collectReturnedCleanupFunctions(effectCallback, context.scopes)) {
    walkOwnFunctionScope(cleanupFunction, (cleanupNode) => {
      const assignedValue = isNodeOfType(cleanupNode, "AssignmentExpression")
        ? stripParenExpression(cleanupNode.right)
        : null;
      if (
        !isNodeOfType(cleanupNode, "AssignmentExpression") ||
        cleanupNode.operator !== "=" ||
        !isNodeOfType(assignedValue, "Literal") ||
        assignedValue.value !== !initiallyActive ||
        serializeReferenceKey({ node: cleanupNode.left, scopes: context.scopes }) !== guardKey ||
        !isUnconditionallyExecutedWithinFunction(cleanupNode, cleanupFunction, context)
      ) {
        return;
      }
      acceptedAssignments.add(cleanupNode);
    });
  }
  if (acceptedAssignments.size === 0) return null;
  walkOwnFunctionScope(effectCallback, (effectNode) => {
    const assignedValue = isNodeOfType(effectNode, "AssignmentExpression")
      ? stripParenExpression(effectNode.right)
      : null;
    if (
      isNodeOfType(effectNode, "AssignmentExpression") &&
      effectNode.operator === "=" &&
      isNodeOfType(assignedValue, "Literal") &&
      assignedValue.value === initiallyActive &&
      serializeReferenceKey({ node: effectNode.left, scopes: context.scopes }) === guardKey &&
      isUnconditionallyExecutedWithinFunction(effectNode, effectCallback, context)
    ) {
      acceptedAssignments.add(effectNode);
    }
  });
  return acceptedAssignments;
};

const isEffectCallback = (node: EsTreeNode, context: RuleContext): boolean => {
  const callbackRoot = findTransparentExpressionRoot(node);
  const callbackCall = callbackRoot.parent;
  return Boolean(
    callbackCall &&
    isNodeOfType(callbackCall, "CallExpression") &&
    callbackCall.arguments[0] === callbackRoot &&
    isReactApiCall(callbackCall, EFFECT_HOOK_NAMES, context.scopes, {
      allowGlobalReactNamespace: true,
      allowUnboundBareCalls: true,
    }),
  );
};

const isCleanupBackedLifecycleGuard = (
  guardExpression: EsTreeNode,
  functionNode: EsTreeNode,
  context: RuleContext,
): boolean => {
  const guardKey = serializeReferenceKey({ node: guardExpression, scopes: context.scopes });
  if (!guardKey || !isInitiallyActiveLifecycleGuard(guardExpression, context)) return false;
  let ownerFunction: EsTreeNode | null | undefined = functionNode.parent;
  while (ownerFunction && !isFunctionLike(ownerFunction)) {
    ownerFunction = ownerFunction.parent ?? null;
  }
  if (!ownerFunction) return false;
  const effectCallbacks: EsTreeNode[] = [];
  if (isEffectCallback(ownerFunction, context)) effectCallbacks.push(ownerFunction);
  walkOwnFunctionScope(ownerFunction, (candidate) => {
    if (!isNodeOfType(candidate, "CallExpression")) return;
    if (
      !isReactApiCall(candidate, EFFECT_HOOK_NAMES, context.scopes, {
        allowGlobalReactNamespace: true,
        allowUnboundBareCalls: true,
      })
    ) {
      return;
    }
    const effectCallback = candidate.arguments[0];
    if (effectCallback && isFunctionLike(effectCallback)) effectCallbacks.push(effectCallback);
  });
  const acceptedAssignments = new Set<EsTreeNode>();
  for (const effectCallback of effectCallbacks) {
    const effectAssignments = collectCleanupBackedLifecycleAssignments(
      effectCallback,
      guardKey,
      context,
    );
    if (!effectAssignments) continue;
    for (const assignment of effectAssignments) acceptedAssignments.add(assignment);
  }
  return Boolean(
    acceptedAssignments.size > 0 &&
    !hasLifecycleGuardWriteOutsideCleanup(ownerFunction, guardKey, acceptedAssignments, context),
  );
};

const isNamedReactRequestHook = (
  call: EsTreeNode,
  name: "useEffect" | "useState",
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    !isNodeOfType(call.callee, "Identifier")
  )
    return false;
  const specifier = scopes.symbolFor(call.callee)?.declarationNode;
  const declaration = specifier?.parent;
  return (
    isNodeOfType(specifier, "ImportSpecifier") &&
    specifier.importKind !== "type" &&
    isNodeOfType(declaration, "ImportDeclaration") &&
    declaration.importKind !== "type" &&
    declaration.source.value === "react" &&
    getImportedName(specifier) === name
  );
};

const hasClosedEffectRequest = (
  effect: EsTreeNode,
  request: EsTreeNode,
  reset: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  awaitSite: AwaitSite,
  context: RuleContext,
): boolean => {
  const scopes = context.scopes;
  const effectRoot = findTransparentExpressionRoot(effect);
  const effectCall = effectRoot.parent;
  if (
    !isNodeOfType(effectCall, "CallExpression") ||
    !isNamedReactRequestHook(effectCall, "useEffect", scopes) ||
    effectCall.arguments.length !== 2 ||
    effectCall.arguments[0] !== effectRoot ||
    !isNodeOfType(effectCall.arguments[1], "ArrayExpression") ||
    effectCall.arguments[1].elements.length !== 0 ||
    !isNodeOfType(effect, "ArrowFunctionExpression") ||
    effect.async ||
    effect.params.length !== 0 ||
    !isNodeOfType(effect.body, "BlockStatement") ||
    !isNodeOfType(request, "ArrowFunctionExpression") ||
    !request.async ||
    request.params.length !== 0 ||
    !isNodeOfType(request.body, "BlockStatement")
  )
    return false;

  const [initial, declaration, invocation, returned] = effect.body.body;
  if (
    effect.body.body.length !== 4 ||
    !isNodeOfType(initial, "VariableDeclaration") ||
    initial.kind !== "let" ||
    initial.declarations.length !== 1 ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(invocation, "ExpressionStatement") ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !isNodeOfType(returned.argument, "ArrowFunctionExpression") ||
    returned.argument.async ||
    returned.argument.params.length !== 0
  )
    return false;
  const cleanupBody = returned.argument.body;
  const cleanupExpression = isNodeOfType(cleanupBody, "BlockStatement")
    ? cleanupBody.body.length === 1 &&
      isNodeOfType(cleanupBody.body[0], "ExpressionStatement") &&
      cleanupBody.body[0].expression
    : cleanupBody;
  if (!cleanupExpression || !isNodeOfType(cleanupExpression, "AssignmentExpression")) return false;
  const requestDeclaration = declaration.declarations[0];
  const namedRequest =
    requestDeclaration && isNodeOfType(requestDeclaration.id, "Identifier")
      ? scopes.symbolFor(requestDeclaration.id)
      : null;
  const launchExpression = stripParenExpression(invocation.expression);
  const launch =
    isNodeOfType(launchExpression, "UnaryExpression") && launchExpression.operator === "void"
      ? stripParenExpression(launchExpression.argument)
      : launchExpression;
  if (
    !namedRequest ||
    namedRequest.initializer !== request ||
    namedRequest.references.length !== 1 ||
    !hasCompleteSymbolReferences(namedRequest, scopes.rootScope.node, scopes) ||
    !isNodeOfType(launch, "CallExpression") ||
    launch.optional ||
    launch.arguments.length !== 0 ||
    launch.callee !== namedRequest.references[0].identifier
  )
    return false;

  const [start, protectedRequest] = request.body.body;
  if (
    request.body.body.length !== 2 ||
    !isNodeOfType(start, "ExpressionStatement") ||
    truthySets.length !== 1 ||
    start.expression !== truthySets[0].node ||
    !isNodeOfType(start.expression, "CallExpression") ||
    start.expression.optional ||
    start.expression.arguments.length !== 1 ||
    !isNodeOfType(start.expression.callee, "Identifier") ||
    !isNodeOfType(reset, "CallExpression") ||
    reset.optional ||
    reset.arguments.length !== 1 ||
    !isNodeOfType(reset.callee, "Identifier") ||
    !isNodeOfType(protectedRequest, "TryStatement") ||
    !isAwaitInsideProtectedTry(awaitSite.node, protectedRequest) ||
    !isNodeOfType(protectedRequest.finalizer, "BlockStatement") ||
    protectedRequest.finalizer.body.length !== 1
  )
    return false;
  const finalizerGuard = protectedRequest.finalizer.body[0];
  if (!isNodeOfType(finalizerGuard, "IfStatement") || finalizerGuard.alternate) return false;
  const resetStatement = isNodeOfType(finalizerGuard.consequent, "BlockStatement")
    ? finalizerGuard.consequent.body.length === 1 && finalizerGuard.consequent.body[0]
    : finalizerGuard.consequent;
  if (
    !resetStatement ||
    !isNodeOfType(resetStatement, "ExpressionStatement") ||
    resetStatement.expression !== reset
  )
    return false;
  const resetCallee = reset.callee;
  const startCallee = start.expression.callee;
  const setter = scopes.symbolFor(resetCallee);
  const stateInit =
    setter && isNodeOfType(setter.declarationNode, "VariableDeclarator")
      ? setter.declarationNode.init
      : null;
  return Boolean(
    setter &&
    setter.kind === "const" &&
    setter === scopes.symbolFor(startCallee) &&
    setter.references.length === 2 &&
    setter.references.every(
      ({ identifier, flag }) =>
        flag === "read" && (identifier === startCallee || identifier === resetCallee),
    ) &&
    hasCompleteSymbolReferences(setter, scopes.rootScope.node, scopes) &&
    stateInit &&
    isNamedReactRequestHook(stateInit, "useState", scopes),
  );
};

const isLocalNegatedCleanupBackedLifecycleGuard = (
  guard: EsTreeNode,
  reset: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  awaitSite: AwaitSite,
  context: RuleContext,
): boolean => {
  const reference = stripParenExpression(guard);
  if (!isNodeOfType(reference, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(reference);
  const literal = symbol?.initializer && stripParenExpression(symbol.initializer);
  if (
    symbol?.kind !== "let" ||
    !isNodeOfType(literal, "Literal") ||
    literal.value !== false ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
  )
    return false;
  const effect = findEnclosingFunction(functionNode);
  if (
    !effect ||
    context.scopes.ownScopeFor(effect) !== symbol.scope ||
    !hasClosedEffectRequest(effect, functionNode, reset, truthySets, awaitSite, context)
  )
    return false;
  const guardKey = serializeReferenceKey({ node: reference, scopes: context.scopes });
  if (!guardKey) return false;
  const assignments = collectCleanupBackedLifecycleAssignments(effect, guardKey, context, false);
  if (
    assignments?.size !== 1 ||
    hasLifecycleGuardWriteOutsideCleanup(effect, guardKey, assignments, context)
  )
    return false;
  const [assignment] = assignments;
  const writes = symbol.references.filter(
    ({ identifier, flag }) => flag !== "read" || isWithinAssignmentTarget(identifier),
  );
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    writes.length !== 1 ||
    writes[0].identifier !== stripParenExpression(assignment.left)
  )
    return false;

  const program = context.scopes.rootScope.node;
  if (!isNodeOfType(program, "Program")) return false;
  const reactExportObjects = new Map<string, EsTreeNode>();
  for (const statement of program.body) {
    if (
      !isNodeOfType(statement, "ImportDeclaration") ||
      statement.source.value !== "react" ||
      statement.importKind === "type"
    )
      continue;
    for (const specifier of statement.specifiers) {
      if (isNodeOfType(specifier, "ImportSpecifier") && specifier.importKind === "type") continue;
      if (!isNodeOfType(specifier, "ImportSpecifier") || getImportedName(specifier) === "default")
        reactExportObjects.set(specifier.local.name, specifier.local);
    }
  }
  // CommonJS interop can expose the React export object behind named imports.
  let hasDynamicScopeOrProvider = false;
  walkAst(program, (node) => {
    if (hasDynamicScopeOrProvider) return false;
    if (isNodeOfType(node, "Identifier") || isNodeOfType(node, "JSXIdentifier")) {
      const binding = reactExportObjects.get(node.name);
      if (binding && node !== binding && !isTypeScriptTypePosition(node)) {
        hasDynamicScopeOrProvider = true;
        return false;
      }
    }
    if (
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      (isNodeOfType(node, "ImportDeclaration") &&
        node.importKind !== "type" &&
        (node.source.value === "node:module" || node.source.value === "module")) ||
      (isNodeOfType(node, "Identifier") &&
        (node.name === "require" || node.name === "module") &&
        context.scopes.referenceFor(node))
    ) {
      hasDynamicScopeOrProvider = true;
      return false;
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const property = getStaticPropertyName(node);
      if (property === "require" || property === "createRequire" || property === "getBuiltinModule")
        hasDynamicScopeOrProvider = true;
    }
    if (isNodeOfType(node, "CallExpression") && !node.optional) {
      const callee = stripParenExpression(node.callee);
      if (isNodeOfType(callee, "Identifier") && callee.name === "eval")
        hasDynamicScopeOrProvider = true;
    }
  });
  return !hasDynamicScopeOrProvider;
};

interface FinalizerGuardExpressions {
  positive: EsTreeNode[];
  negative: EsTreeNode[];
}

const collectLogicalOperands = (
  expression: EsTreeNode,
  operator: "&&" | "||",
  context: RuleContext,
  visitedPredicates = new Set<EsTreeNode>(),
): EsTreeNode[] => {
  let stripped = stripParenExpression(expression);
  while (isNodeOfType(stripped, "CallExpression")) {
    if (stripped.arguments.length > 0 || !isNodeOfType(stripped.callee, "Identifier"))
      return [expression];
    const predicate = resolveExactLocalFunction(stripped.callee, context.scopes);
    if (
      !isFunctionLike(predicate) ||
      predicate.async ||
      predicate.generator ||
      predicate.params.length > 0 ||
      visitedPredicates.has(predicate)
    )
      return [expression];
    visitedPredicates.add(predicate);
    const returnedExpression = getSingleReturnExpression(predicate);
    if (!returnedExpression) return [expression];
    stripped = stripParenExpression(returnedExpression);
  }

  if (isNodeOfType(stripped, "LogicalExpression") && stripped.operator === operator) {
    return [
      ...collectLogicalOperands(stripped.left, operator, context, new Set(visitedPredicates)),
      ...collectLogicalOperands(stripped.right, operator, context, new Set(visitedPredicates)),
    ];
  }
  return [stripped];
};

const collectFinalizerGuardExpressions = (
  resetNode: EsTreeNode,
  protectingTry: EsTreeNodeOfType<"TryStatement">,
  context: RuleContext,
): FinalizerGuardExpressions | null => {
  const positive: EsTreeNode[] = [];
  const negative: EsTreeNode[] = [];
  let child = resetNode;
  let cursor: EsTreeNode | null | undefined = resetNode.parent;
  while (cursor && cursor !== protectingTry) {
    if (isNodeOfType(cursor, "IfStatement")) {
      if (cursor.consequent !== child || cursor.alternate !== null) return null;
      positive.push(...collectLogicalOperands(cursor.test, "&&", context));
    } else if (isNodeOfType(cursor, "LogicalExpression")) {
      if (cursor.operator !== "&&" || cursor.right !== child) return null;
      positive.push(...collectLogicalOperands(cursor.left, "&&", context));
    } else if (isNodeOfType(cursor, "BlockStatement")) {
      const childIndex = cursor.body.findIndex((statement) => statement === child);
      if (childIndex !== -1) {
        for (const statement of cursor.body.slice(0, childIndex)) {
          if (
            !isNodeOfType(statement, "IfStatement") ||
            statement.alternate !== null ||
            !isUnconditionalReturnBranch(statement.consequent)
          ) {
            continue;
          }
          negative.push(...collectLogicalOperands(statement.test, "||", context));
        }
      }
    } else if (
      isNodeOfType(cursor, "SwitchCase") ||
      isNodeOfType(cursor, "ConditionalExpression") ||
      isNodeOfType(cursor, "ForStatement") ||
      isNodeOfType(cursor, "ForInStatement") ||
      isNodeOfType(cursor, "ForOfStatement") ||
      isNodeOfType(cursor, "WhileStatement") ||
      isNodeOfType(cursor, "DoWhileStatement")
    ) {
      return null;
    }
    child = cursor;
    cursor = cursor.parent ?? null;
  }
  return cursor === protectingTry && positive.length + negative.length > 0
    ? { positive, negative }
    : null;
};

const isResetBackedMirroredGuard = (
  expression: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  context: RuleContext,
): boolean => {
  const guard = stripParenExpression(expression);
  const comparison =
    isNodeOfType(guard, "BinaryExpression") && guard.operator === "===" ? guard : null;
  const ref = comparison
    ? (getReactRefCurrent(comparison.left, context) ??
      getReactRefCurrent(comparison.right, context))
    : getReactRefCurrent(guard, context);
  const token = comparison && (ref === comparison.left ? comparison.right : comparison.left);
  if (!ref || !isNodeOfType(ref.object, "Identifier")) return false;
  const referenceSymbol = context.scopes.symbolFor(ref.object);
  const hook = referenceSymbol?.initializer && stripParenExpression(referenceSymbol.initializer);
  if (!isNodeOfType(hook, "CallExpression")) return false;
  const initial = hook.arguments[0];
  if (!isNodeOfType(initial, "Identifier")) return false;
  if (
    !referenceSymbol ||
    referenceSymbol.references.some((reference) => {
      const member = findTransparentExpressionRoot(reference.identifier).parent;
      return (
        reference.flag !== "read" ||
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== reference.identifier ||
        getStaticPropertyName(member) !== "current"
      );
    })
  )
    return false;
  const valueSymbol = resolveConstIdentifierAlias(initial, context.scopes);
  if (
    !valueSymbol ||
    valueSymbol.kind !== "parameter" ||
    valueSymbol.references.some((reference) => reference.flag !== "read")
  )
    return false;
  if (token && resolveConstIdentifierAlias(token, context.scopes)?.id !== valueSymbol.id)
    return false;
  const owner = getOwningFunction(functionNode);
  const refKey = serializeReferenceKey({ node: ref, scopes: context.scopes });
  let synchronized = false;
  let invalidWrite = false;
  walkAst(owner, (candidate) => {
    let target: EsTreeNode | null = null;
    if (isNodeOfType(candidate, "AssignmentExpression")) target = candidate.left;
    else if (
      isNodeOfType(candidate, "UpdateExpression") ||
      (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "delete")
    )
      target = candidate.argument;
    if (!target || serializeReferenceKey({ node: target, scopes: context.scopes }) !== refKey)
      return;
    const boundary = findEnclosingFunction(candidate);
    const value =
      isNodeOfType(candidate, "AssignmentExpression") && candidate.operator === "="
        ? stripParenExpression(candidate.right)
        : null;
    if (
      !isNodeOfType(value, "Identifier") ||
      resolveConstIdentifierAlias(value, context.scopes)?.id !== valueSymbol.id ||
      (boundary !== owner && (!boundary || !isEffectCallback(boundary, context))) ||
      !context.cfg.isUnconditionalFromEntry(candidate)
    ) {
      invalidWrite = true;
    } else {
      if (boundary !== owner) {
        if (!isFunctionLike(boundary) || boundary.async || boundary.generator) {
          invalidWrite = true;
          return;
        }
        const call = findTransparentExpressionRoot(boundary).parent;
        const dependencies = isNodeOfType(call, "CallExpression") ? call.arguments[1] : null;
        if (
          dependencies &&
          (!isNodeOfType(dependencies, "ArrayExpression") ||
            !dependencies.elements.some(
              (dependency) =>
                dependency &&
                resolveConstIdentifierAlias(dependency, context.scopes)?.id === valueSymbol.id,
            ))
        ) {
          invalidWrite = true;
          return;
        }
      }
      synchronized = true;
    }
  });
  if (!synchronized || invalidWrite) return false;
  const truthyCall = truthySets[0]?.node;
  if (!isNodeOfType(truthyCall, "CallExpression")) return false;
  const valueKey = serializeReferenceKey({
    node: valueSymbol.bindingIdentifier,
    scopes: context.scopes,
  });
  return Boolean(
    valueKey &&
    collectLoadingLifecycleResets(owner, truthyCall.callee, context).some((reset) => {
      if (!reset.dependencies.has(valueKey)) return false;
      if (!comparison) return reset.inactiveKeys.has(valueKey);
      if (
        isNodeOfType(reset.value, "Literal") &&
        reset.value.value === false &&
        !reset.onlyInactive
      )
        return true;
      return hasLoadingRequestRestartOnKeys(functionNode, truthySets, new Set([valueKey]), context);
    }),
  );
};

const isPositiveFinalizerGuard = (
  expression: EsTreeNode,
  resetNode: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  firstRiskyAwait: AwaitSite,
  context: RuleContext,
  visitedGuards = new Set<EsTreeNode>(),
): boolean => {
  if (visitedGuards.has(expression)) return false;
  visitedGuards.add(expression);
  const candidate = stripParenExpression(expression);
  if (isNodeOfType(candidate, "UnaryExpression") && candidate.operator === "!") {
    return collectLogicalOperands(candidate.argument, "||", context).every((guard) =>
      isNegativeFinalizerGuard(
        guard,
        resetNode,
        functionNode,
        truthySets,
        firstRiskyAwait,
        context,
        new Set(visitedGuards),
      ),
    );
  }
  return (
    isResetBackedMirroredGuard(expression, functionNode, truthySets, context) ||
    isCleanupBackedLifecycleGuard(expression, functionNode, context) ||
    isStableAsyncOwnershipGuard(expression, "owns", functionNode, context) ||
    isClaimedOwnershipComparison(
      expression,
      "owns",
      functionNode,
      truthySets,
      firstRiskyAwait,
      resetNode,
      context,
    )
  );
};

const isNegativeFinalizerGuard = (
  expression: EsTreeNode,
  resetNode: EsTreeNode,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  firstRiskyAwait: AwaitSite,
  context: RuleContext,
  visitedGuards = new Set<EsTreeNode>(),
): boolean => {
  if (visitedGuards.has(expression)) return false;
  visitedGuards.add(expression);
  const stripped = stripParenExpression(expression);
  if (isNodeOfType(stripped, "UnaryExpression") && stripped.operator === "!") {
    return collectLogicalOperands(stripped.argument, "&&", context).every((guard) =>
      isPositiveFinalizerGuard(
        guard,
        resetNode,
        functionNode,
        truthySets,
        firstRiskyAwait,
        context,
        new Set(visitedGuards),
      ),
    );
  }
  return (
    isLocalNegatedCleanupBackedLifecycleGuard(
      stripped,
      resetNode,
      functionNode,
      truthySets,
      firstRiskyAwait,
      context,
    ) ||
    isClaimedOwnershipComparison(
      stripped,
      "lost",
      functionNode,
      truthySets,
      firstRiskyAwait,
      resetNode,
      context,
    ) ||
    isStableAsyncOwnershipGuard(stripped, "lost", functionNode, context)
  );
};

const isFinalizerResetProvablyGuarded = (
  resetNode: EsTreeNode,
  protectingTry: EsTreeNodeOfType<"TryStatement">,
  functionNode: EsTreeNode,
  truthySets: ReadonlyArray<SetterCall>,
  firstRiskyAwait: AwaitSite,
  context: RuleContext,
): boolean => {
  if (
    truthySets.length === 1 &&
    isMatchingSpinnerParameterReset(
      truthySets[0].node,
      resetNode,
      protectingTry,
      functionNode,
      context.scopes,
    )
  )
    return true;
  const guards = collectFinalizerGuardExpressions(resetNode, protectingTry, context);
  return Boolean(
    guards &&
    guards.positive.every((guard) =>
      isPositiveFinalizerGuard(
        guard,
        resetNode,
        functionNode,
        truthySets,
        firstRiskyAwait,
        context,
      ),
    ) &&
    guards.negative.every((guard) =>
      isNegativeFinalizerGuard(
        guard,
        resetNode,
        functionNode,
        truthySets,
        firstRiskyAwait,
        context,
      ),
    ),
  );
};

const isAwaitInsideProtectedTry = (
  awaitNode: EsTreeNode,
  tryStatement: EsTreeNodeOfType<"TryStatement">,
): boolean => {
  let child = awaitNode;
  let cursor: EsTreeNode | null | undefined = awaitNode.parent;
  while (cursor && cursor !== tryStatement) {
    child = cursor;
    cursor = cursor.parent ?? null;
  }
  return cursor === tryStatement && tryStatement.block === child;
};

const collectExceptionallyProtectedAwaits = (
  awaitSites: ReadonlyArray<AwaitSite>,
  calls: ReadonlyArray<SetterCall>,
): ReadonlySet<EsTreeNode> => {
  const protectedAwaits = new Set<EsTreeNode>();
  const protectingTryStatements = new Set<EsTreeNodeOfType<"TryStatement">>();
  for (const call of calls) {
    if (!call.value && call.context !== "plain" && call.isUnconditional && call.protectingTry) {
      protectingTryStatements.add(call.protectingTry);
    }
  }
  for (const awaitSite of awaitSites) {
    let child: EsTreeNode = awaitSite.node;
    let cursor: EsTreeNode | null | undefined = awaitSite.node.parent;
    while (cursor) {
      if (
        isNodeOfType(cursor, "TryStatement") &&
        cursor.block === child &&
        protectingTryStatements.has(cursor)
      ) {
        protectedAwaits.add(awaitSite.node);
        break;
      }
      if (isFunctionLike(cursor)) break;
      child = cursor;
      cursor = cursor.parent ?? null;
    }
  }
  return protectedAwaits;
};

const findFirstAwaitAfter = (awaitSites: ReadonlyArray<AwaitSite>, start: number): number => {
  let low = 0;
  let high = awaitSites.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (awaitSites[middle].start <= start) low = middle + 1;
    else high = middle;
  }
  return low;
};

const getLiteralBooleanSetterArgument = (node: EsTreeNode): boolean | null => {
  if (!isNodeOfType(node, "CallExpression") || node.optional || node.arguments.length !== 1)
    return null;
  const argument = stripParenExpression(node.arguments[0]);
  return isNodeOfType(argument, "Literal") && typeof argument.value === "boolean"
    ? argument.value
    : null;
};

const isClosedReactStateSetter = (
  callee: EsTreeNode,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(callee, "Identifier")) return false;
  const setter = context.scopes.symbolFor(callee);
  const declarator = setter?.declarationNode;
  if (
    setter?.kind !== "const" ||
    !isNodeOfType(declarator, "VariableDeclarator") ||
    !isNodeOfType(declarator.id, "ArrayPattern") ||
    declarator.id.elements[1] !== setter.bindingIdentifier ||
    !declarator.init
  )
    return false;
  const initializer = stripParenExpression(declarator.init);
  if (
    !isNodeOfType(initializer, "CallExpression") ||
    initializer.optional ||
    !isNodeOfType(initializer.callee, "Identifier") ||
    resolveConstIdentifierAlias(initializer.callee, context.scopes)?.kind !== "import" ||
    !isReactApiCall(initializer, "useState", context.scopes, { resolveNamedAliases: true }) ||
    !hasCompleteSymbolReferences(setter, context.scopes.rootScope.node, context.scopes)
  )
    return false;
  return setter.references.every((reference) => {
    const identifier = findTransparentExpressionRoot(reference.identifier);
    const call = identifier.parent;
    return (
      reference.flag === "read" &&
      isNodeOfType(call, "CallExpression") &&
      call.callee === identifier &&
      findEnclosingFunction(call) === owner &&
      isNodeOfType(findTransparentExpressionRoot(call).parent, "ExpressionStatement") &&
      getLiteralBooleanSetterArgument(call) !== null
    );
  });
};

const isTopLevelLoadingClear = (
  call: SetterCall,
  body: EsTreeNode,
  callee: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(call.node, "CallExpression") ||
    !isNodeOfType(call.node.callee, "Identifier") ||
    context.scopes.symbolFor(call.node.callee) !== context.scopes.symbolFor(callee) ||
    getLiteralBooleanSetterArgument(call.node) !== false
  )
    return false;
  const expression = findTransparentExpressionRoot(call.node);
  const statement = expression.parent;
  if (!isNodeOfType(statement, "ExpressionStatement") || statement.expression !== expression)
    return false;
  const block = statement.parent;
  if (block === body) return true;
  const parent = block?.parent;
  return (
    isNodeOfType(block, "BlockStatement") &&
    block.body.length === 1 &&
    isNodeOfType(parent, "TryStatement") &&
    parent.finalizer === block &&
    parent.parent === body
  );
};

const isTopLevelAwait = (node: EsTreeNode, body: EsTreeNode): boolean => {
  const expression = findTransparentExpressionRoot(node);
  const owner = expression.parent;
  if (isNodeOfType(owner, "ExpressionStatement")) return owner.parent === body;
  return (
    isNodeOfType(owner, "VariableDeclarator") &&
    owner.init === expression &&
    isNodeOfType(owner.parent, "VariableDeclaration") &&
    owner.parent.parent === body
  );
};

const dynamicLoadingScopeByAnalysis = new WeakMap<ScopeAnalysis, boolean>();

const hasDynamicLoadingScope = (scopes: ScopeAnalysis): boolean => {
  const cached = dynamicLoadingScopeByAnalysis.get(scopes);
  if (cached !== undefined) return cached;
  let hasDynamicLookup = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasDynamicLookup) return false;
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = stripParenExpression(node.callee);
    if (isNodeOfType(callee, "Identifier") && callee.name === "eval") hasDynamicLookup = true;
  });
  dynamicLoadingScopeByAnalysis.set(scopes, hasDynamicLookup);
  return hasDynamicLookup;
};

const collectAwaitsAfterCompletedLoadingClear = (
  functionNode: EsTreeNode,
  calls: readonly SetterCall[],
  riskyAwaits: readonly AwaitSite[],
  context: RuleContext,
): ReadonlySet<EsTreeNode> => {
  const clearedAwaits = new Set<EsTreeNode>();
  if (!isFunctionLike(functionNode) || !isNodeOfType(functionNode.body, "BlockStatement"))
    return clearedAwaits;
  const body = functionNode.body;
  const initialActivation = calls.find((call) => call.value)?.node;
  if (!isNodeOfType(initialActivation, "CallExpression")) return clearedAwaits;
  const callee = initialActivation.callee;
  const clears = calls.filter(
    (call) => !call.value && isTopLevelLoadingClear(call, body, callee, context),
  );
  if (clears.length === 0 || !isClosedReactStateSetter(callee, functionNode, context))
    return clearedAwaits;

  if (hasDynamicLoadingScope(context.scopes)) return clearedAwaits;

  for (const awaitSite of riskyAwaits) {
    const awaitEnd = getNodeEnd(awaitSite.node);
    if (awaitEnd === null || !isTopLevelAwait(awaitSite.node, body)) continue;
    if (
      clears.some(
        (clear) =>
          clear.start < awaitSite.start &&
          !calls.some((call) => call.value && clear.start < call.start && call.start < awaitEnd) &&
          nodeDominatesNode(clear.node, awaitSite.node, context),
      )
    ) {
      clearedAwaits.add(awaitSite.node);
    }
  }
  return clearedAwaits;
};

const analyzeFunction = (functionNode: EsTreeNode, context: RuleContext): void => {
  if (!isFunctionLike(functionNode) || !functionNode.async) return;
  const awaitSites: AwaitSite[] = [];
  const settersByKey = new Map<string, SetterCall[]>();
  const registerHelperResets = (callNode: EsTreeNodeOfType<"CallExpression">): void => {
    if (!isNodeOfType(callNode.callee, "Identifier")) return;
    const start = getNodeStart(callNode);
    if (start === null) return;
    const resetContext = classifyResetContext(callNode, functionNode);
    if (resetContext === "plain") return;
    const helper = resolveSameFileHelperFunction(callNode);
    if (!helper || !isFunctionLike(helper) || helper.async) return;
    walkOwnFunctionScope(helper, (child: EsTreeNode) => {
      if (!isNodeOfType(child, "CallExpression")) return;
      const helperSetter = getSetterBooleanValue(child, context);
      if (!helperSetter || helperSetter.value) return;
      if (!LOADING_FLAG_SETTER_PATTERN.test(helperSetter.setterName)) return;
      const list = settersByKey.get(helperSetter.setterKey) ?? [];
      const protection = getExceptionalResetProtection(callNode, functionNode, context);
      list.push({
        value: false,
        start,
        context: resetContext,
        node: callNode,
        ...protection,
        isUnconditional:
          protection.isUnconditional &&
          isUnconditionallyExecutedWithinFunction(child, helper, context),
      });
      settersByKey.set(helperSetter.setterKey, list);
    });
  };

  walkOwnFunctionScope(functionNode, (node) => {
    if (isNodeOfType(node, "AwaitExpression")) {
      const start = getNodeStart(node);
      if (start !== null) awaitSites.push({ node, start });
      return;
    }
    if (!isNodeOfType(node, "CallExpression")) return;
    const setter = getSetterBooleanValue(node, context);
    if (!setter) {
      registerHelperResets(node);
      return;
    }
    if (!LOADING_FLAG_SETTER_PATTERN.test(setter.setterName)) return;
    const start = getNodeStart(node);
    if (start === null) return;
    const list = settersByKey.get(setter.setterKey) ?? [];
    const protection = getExceptionalResetProtection(node, functionNode, context);
    list.push({
      value: setter.value,
      start,
      context: classifyResetContext(node, functionNode),
      node,
      ...protection,
    });
    settersByKey.set(setter.setterKey, list);
  });

  if (awaitSites.length === 0) return;
  const rejectingAwaitNodes = new Set(
    awaitSites
      .filter((awaitSite) => !isNeverRejectingAwaitedExpression(awaitSite.node, context.scopes))
      .map((awaitSite) => awaitSite.node),
  );

  for (const [setterKey, calls] of settersByKey) {
    const truthySets = calls.filter((call) => call.value);
    if (truthySets.length === 0) continue;
    const exceptionallyProtectedAwaits = collectExceptionallyProtectedAwaits(awaitSites, calls);
    const riskyAwaitsWithTruthySet = awaitSites.filter(
      (awaitSite) =>
        rejectingAwaitNodes.has(awaitSite.node) &&
        !exceptionallyProtectedAwaits.has(awaitSite.node) &&
        truthySets.some(
          (truthySet) =>
            truthySet.start < awaitSite.start &&
            !areOnExclusiveBranches(truthySet.node, awaitSite.node, functionNode),
        ),
    );
    if (riskyAwaitsWithTruthySet.length === 0) continue;
    const conditionalExceptionalResets = calls.filter((call) => {
      if (
        call.value ||
        call.context === "plain" ||
        call.isUnconditional ||
        call.protectingTry === null
      ) {
        return false;
      }
      const protectingTry = call.protectingTry;
      if (!isInsideTryFinalizer(call.node, protectingTry)) return true;
      const firstRiskyAwait = riskyAwaitsWithTruthySet.find((awaitSite) =>
        isAwaitInsideProtectedTry(awaitSite.node, protectingTry),
      );
      return !(
        firstRiskyAwait &&
        isFinalizerResetProvablyGuarded(
          call.node,
          protectingTry,
          functionNode,
          truthySets,
          firstRiskyAwait,
          context,
        )
      );
    });
    for (const reset of conditionalExceptionalResets) {
      const catchHandler = reset.protectingTry?.handler;
      if (
        catchHandler &&
        !catchHandlerCanBypassReset(catchHandler, functionNode, setterKey, context, false)
      ) {
        continue;
      }
      const riskyAwait = riskyAwaitsWithTruthySet.find(
        (awaitSite) =>
          reset.protectingTry !== null &&
          isAwaitInsideProtectedTry(awaitSite.node, reset.protectingTry),
      );
      if (riskyAwait) {
        context.report({ node: reset.node, message: MESSAGE });
        return;
      }
    }
    const plainResets = calls.filter((call) => !call.value && call.context === "plain");

    if (plainResets.length === 0) continue;
    const clearedAwaits = collectAwaitsAfterCompletedLoadingClear(
      functionNode,
      calls,
      riskyAwaitsWithTruthySet,
      context,
    );

    for (const reset of plainResets) {
      for (let truthyIndex = truthySets.length - 1; truthyIndex >= 0; truthyIndex -= 1) {
        const truthySet = truthySets[truthyIndex];
        if (truthySet.start >= reset.start) continue;
        if (areOnExclusiveBranches(truthySet.node, reset.node, functionNode)) continue;
        const firstAwaitIndex = findFirstAwaitAfter(awaitSites, truthySet.start);
        for (let awaitIndex = firstAwaitIndex; awaitIndex < awaitSites.length; awaitIndex += 1) {
          const awaitSite = awaitSites[awaitIndex];
          if (awaitSite.start >= reset.start) break;
          if (
            areOnExclusiveBranches(truthySet.node, awaitSite.node, functionNode) ||
            areOnExclusiveBranches(awaitSite.node, reset.node, functionNode) ||
            !rejectingAwaitNodes.has(awaitSite.node) ||
            exceptionallyProtectedAwaits.has(awaitSite.node) ||
            clearedAwaits.has(awaitSite.node) ||
            isRejectionSwallowedBeforeReset(
              awaitSite.node,
              functionNode,
              reset.start,
              setterKey,
              context,
            )
          ) {
            continue;
          }
          context.report({ node: reset.node, message: MESSAGE });
          return;
        }
        break;
      }
    }
  }
};

const getDirectStatementCall = (
  statement: EsTreeNode | undefined,
): EsTreeNodeOfType<"CallExpression"> | null => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const expression = stripParenExpression(statement.expression);
  return isNodeOfType(expression, "CallExpression") && !expression.optional ? expression : null;
};

const getLiteralLoadingSetter = (
  call: EsTreeNodeOfType<"CallExpression">,
  value: boolean,
  context: RuleContext,
) => {
  if (!isNodeOfType(call.callee, "Identifier") || call.arguments.length !== 1) return null;
  const argument = stripParenExpression(call.arguments[0]);
  if (!isNodeOfType(argument, "Literal") || argument.value !== value) return null;
  const symbol = context.scopes.symbolFor(call.callee);
  if (
    symbol?.kind !== "const" ||
    !isSymbolReadOnly(symbol) ||
    !isNodeOfType(symbol.declarationNode, "VariableDeclarator") ||
    !isNodeOfType(symbol.declarationNode.id, "ArrayPattern") ||
    symbol.declarationNode.id.elements[1] !== symbol.bindingIdentifier ||
    !symbol.initializer
  ) {
    return null;
  }
  const initializer = stripParenExpression(symbol.initializer);
  return isNodeOfType(initializer, "CallExpression") &&
    !initializer.optional &&
    isReadonlyNamedReactCall(initializer, "useState", context.scopes) &&
    LOADING_FLAG_SETTER_PATTERN.test(symbol.name)
    ? symbol
    : null;
};

const SETTLEMENT_AND_REACT_METHOD_NAMES = new Set([
  "then",
  "catch",
  "finally",
  "forwardRef",
  "useState",
  "useCallback",
]);
const OPAQUE_PROMISE_ACCESS_NAMES = new Set([
  "Promise",
  "Object",
  "Reflect",
  "constructor",
  "prototype",
  "__proto__",
  "getPrototypeOf",
  "setPrototypeOf",
  "defineProperty",
  "defineProperties",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "defaultView",
]);
const PROMISE_REFLECTION_GLOBAL_NAMES = new Set([
  "Promise",
  "Object",
  "Reflect",
  "globalThis",
  "window",
  "self",
  "document",
]);
const promiseMutationByScope = new WeakMap<ScopeAnalysis, boolean>();
const hasVisiblePromiseMutation = (scopes: ScopeAnalysis): boolean => {
  const cached = promiseMutationByScope.get(scopes);
  if (cached !== undefined) return cached;
  let hasMutation = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasMutation) return false;
    if (isNodeOfType(node, "CallExpression")) {
      const callee = stripParenExpression(node.callee);
      if (
        isNodeOfType(callee, "Identifier") &&
        (callee.name === "eval" ||
          (callee.name === "require" &&
            isNodeOfType(node.arguments[0], "Literal") &&
            node.arguments[0].value === "react"))
      ) {
        hasMutation = true;
      }
    }
    if (
      isNodeOfType(node, "ImportExpression") &&
      isNodeOfType(node.source, "Literal") &&
      node.source.value === "react"
    ) {
      hasMutation = true;
    }
    if (isNodeOfType(node, "Identifier") && scopes.referenceFor(node)) {
      const symbol = scopes.symbolFor(node);
      const isReactObject =
        symbol &&
        (isNodeOfType(symbol.declarationNode, "ImportDefaultSpecifier") ||
          isNodeOfType(symbol.declarationNode, "ImportNamespaceSpecifier")) &&
        getImportDeclarationForSymbol(symbol)?.source.value === "react";
      const isGlobal = scopes.isGlobalReference(node);
      if (isGlobal && (node.name === "Function" || node.name === "Proxy" || node.name === "eval")) {
        hasMutation = true;
      }
      if (isReactObject || (isGlobal && PROMISE_REFLECTION_GLOBAL_NAMES.has(node.name))) {
        const reference = findTransparentExpressionRoot(node);
        const member = reference.parent;
        if (
          !(isNodeOfType(member, "UnaryExpression") && member.operator === "typeof") &&
          (!isNodeOfType(member, "MemberExpression") ||
            member.object !== reference ||
            getResolvedStaticPropertyName(member, scopes) === null)
        ) {
          hasMutation = true;
        }
      }
    }
    if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
      const propertyName = getResolvedStaticPropertyName(node, scopes);
      if (propertyName === null || OPAQUE_PROMISE_ACCESS_NAMES.has(propertyName)) {
        hasMutation = true;
      }
    }
    if (
      isNodeOfType(node, "MethodDefinition") ||
      isNodeOfType(node, "PropertyDefinition") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectExpression"))
    ) {
      const propertyName = getResolvedStaticPropertyName(node, scopes);
      if (propertyName === "then" || (node.computed && propertyName === null)) {
        hasMutation = true;
      }
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const propertyName = getResolvedStaticPropertyName(node, scopes);
      if (
        OPAQUE_PROMISE_ACCESS_NAMES.has(propertyName ?? "") ||
        (SETTLEMENT_AND_REACT_METHOD_NAMES.has(propertyName ?? "") &&
          isWithinAssignmentTarget(node))
      ) {
        hasMutation = true;
      }
    }
  });
  promiseMutationByScope.set(scopes, hasMutation);
  return hasMutation;
};

const analyzeFulfillmentOnlyReset = (
  node: EsTreeNodeOfType<"IfStatement">,
  context: RuleContext,
  reserveImport: (specifier: string) => boolean,
): void => {
  const guard = stripParenExpression(node.test);
  const enclosingBody = node.parent;
  const handler = enclosingBody?.parent;
  if (
    !isNodeOfType(guard, "Identifier") ||
    !isNodeOfType(node.consequent, "BlockStatement") ||
    node.consequent.body.length !== 2 ||
    !isNodeOfType(enclosingBody, "BlockStatement") ||
    enclosingBody.body.at(-1) !== node ||
    !isFunctionLike(handler) ||
    handler.body !== enclosingBody ||
    handler.async ||
    handler.generator
  ) {
    return;
  }
  const start = getDirectStatementCall(node.consequent.body[0]);
  const attach = getDirectStatementCall(node.consequent.body[1]);
  if (!start || !attach || attach.arguments.length !== 1) return;
  const method = stripParenExpression(attach.callee);
  const reset = stripParenExpression(attach.arguments[0]);
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.optional ||
    method.computed ||
    getStaticPropertyName(method) !== "then" ||
    !isNodeOfType(reset, "Identifier")
  ) {
    return;
  }
  const receiver = stripParenExpression(method.object);
  if (!isNodeOfType(receiver, "Identifier")) return;
  const result = context.scopes.symbolFor(guard);
  if (
    !result ||
    context.scopes.symbolFor(receiver) !== result ||
    result.declarationNode.parent?.parent !== enclosingBody ||
    result.references.length !== 2 ||
    !isSymbolReadOnly(result) ||
    !result.references.every(({ identifier }) => identifier === receiver || identifier === guard)
  ) {
    return;
  }
  const acquisition = getDirectConstInitializer(result);
  if (!acquisition) return;
  const acquire = stripParenExpression(acquisition);
  if (!isNodeOfType(acquire, "CallExpression") || acquire.optional) return;

  const loading = getLiteralLoadingSetter(start, true, context);
  const resetSymbol = context.scopes.symbolFor(reset);
  if (
    !loading ||
    loading.references.length !== 2 ||
    !resetSymbol ||
    !isSymbolReadOnly(resetSymbol)
  ) {
    return;
  }
  const resetInitializer = getDirectConstInitializer(resetSymbol);
  if (!resetInitializer) return;
  const resetExpression = stripParenExpression(resetInitializer);
  const resetFunction =
    isNodeOfType(resetExpression, "CallExpression") &&
    !resetExpression.optional &&
    isReadonlyNamedReactCall(resetExpression, "useCallback", context.scopes)
      ? resetExpression.arguments[0]
      : resetExpression;
  if (
    !isFunctionLike(resetFunction) ||
    resetFunction.async ||
    resetFunction.generator ||
    resetFunction.params.length !== 0
  ) {
    return;
  }
  const resetBody = resetFunction.body;
  const finish = isNodeOfType(resetBody, "BlockStatement")
    ? resetBody.body.every((statement) => isNodeOfType(statement, "ExpressionStatement"))
      ? getDirectStatementCall(resetBody.body.at(-1))
      : null
    : isNodeOfType(resetBody, "CallExpression") && !resetBody.optional
      ? resetBody
      : null;
  if (!finish || getLiteralLoadingSetter(finish, false, context) !== loading) return;

  const alternative = node.alternate;
  const synchronousReset = isNodeOfType(alternative, "BlockStatement")
    ? alternative.body.length === 1
      ? getDirectStatementCall(alternative.body[0])
      : null
    : getDirectStatementCall(alternative ?? undefined);
  if (
    !resetSymbol.references.every(({ identifier }) => {
      if (identifier === reset || identifier === synchronousReset?.callee) return true;
      const dependencies = identifier.parent;
      const callbackCall = dependencies?.parent;
      return (
        isNodeOfType(dependencies, "ArrayExpression") &&
        dependencies.elements.some((element) => element === identifier) &&
        isNodeOfType(callbackCall, "CallExpression") &&
        callbackCall.arguments[1] === dependencies &&
        isReadonlyNamedReactCall(callbackCall, "useCallback", context.scopes)
      );
    })
  ) {
    return;
  }
  if (
    hasVisiblePromiseMutation(context.scopes) ||
    !isDeclaredPromiseReturningProp({
      callee: stripParenExpression(acquire.callee),
      filename: context.filename,
      scopes: context.scopes,
      reserveImport,
    })
  ) {
    return;
  }
  context.report({ node: attach, message: FULFILLMENT_ONLY_RESET_MESSAGE });
};

export const noLoadingFlagResetOutsideFinally = defineRule({
  id: "no-loading-flag-reset-outside-finally",
  title: "Loading flag reset outside finally",
  severity: "warn",
  category: "Correctness",
  recommendation:
    "A trailing `setLoading(false)` after an `await` never runs if the awaited call rejects, so the flag stays stuck truthy; reset it in a `finally` block (or mirror the reset on every catch) so it clears on both paths.",
  create: (context: RuleContext): RuleVisitors => {
    if (isTestFileFilename(context.filename)) return EMPTY_RULE_VISITORS;
    currentLintedFilename = context.filename;
    crossFileResolutionsRemaining = CROSS_FILE_RESOLUTION_BUDGET_PER_FILE;
    crossFileResolutionMemo.clear();
    budgetedCrossFileSpecifiers.clear();
    isAnalyzingForeignHelperBody = false;
    const fulfillmentTypeImports = new Set<string>();
    const reserveFulfillmentTypeImport = (specifier: string): boolean => {
      if (fulfillmentTypeImports.has(specifier)) return true;
      if (fulfillmentTypeImports.size >= CROSS_FILE_RESOLUTION_BUDGET_PER_FILE) return false;
      fulfillmentTypeImports.add(specifier);
      return true;
    };
    return {
      IfStatement(node: EsTreeNodeOfType<"IfStatement">) {
        analyzeFulfillmentOnlyReset(node, context, reserveFulfillmentTypeImport);
      },
      ArrowFunctionExpression(node: EsTreeNodeOfType<"ArrowFunctionExpression">) {
        analyzeFunction(node, context);
      },
      FunctionExpression(node: EsTreeNodeOfType<"FunctionExpression">) {
        analyzeFunction(node, context);
      },
      FunctionDeclaration(node: EsTreeNodeOfType<"FunctionDeclaration">) {
        analyzeFunction(node, context);
      },
    };
  },
});
