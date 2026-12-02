import { hasLexicalReceiverReference } from "../../utils/has-lexical-receiver-reference.js";
import { isTypedReduxStoreFactoryInitialization } from "./utils/is-typed-redux-store-factory-initialization.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { closureCaptures } from "../../semantic/closure-captures.js";
import { isProvenImportedQueryClientRef } from "../../utils/is-proven-imported-query-client-ref.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import { collectSynchronouslyEffectInvokedFunctions } from "../../utils/collect-effect-invoked-functions.js";
import { containsNonDeterministicSource } from "../../utils/contains-non-deterministic-source.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { executesDuringRender } from "../../utils/executes-during-render.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findDeferredExecutionBoundary } from "../../utils/find-deferred-execution-boundary.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { findRenderPhaseComponentOrHook } from "../../utils/find-render-phase-component-or-hook.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { getRangeStart } from "../../utils/get-range-start.js";
import { getStaticKeyName } from "../../utils/get-static-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { getSymbolMutationInspector } from "../../utils/get-symbol-mutation-inspector.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getValueImportSource } from "../../utils/get-value-import-declaration.js";
import { hasEnclosingTypeParameterNamed } from "../../utils/has-enclosing-type-parameter-named.js";
import { hasVisibleBindingNamed } from "../../utils/has-visible-binding-named.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isOutsideAllFunctions } from "../../utils/is-outside-all-functions.js";
import { isProvenGlobalNamespaceReference } from "../../utils/is-proven-global-namespace-reference.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { isResultDiscardedCall } from "../../utils/is-result-discarded-call.js";
import {
  resolveReactRefObjectSymbol,
  resolveReactRefSymbol,
} from "../../utils/react-ref-origin.js";
import { resolveConstIdentifierAlias } from "../../utils/resolve-const-identifier-alias.js";
import { resolveReactUseStatePair } from "../../utils/resolve-react-use-state-pair.js";
import { someAst } from "../../utils/some-ast.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";
import { isStoredFunctionLocalBinding } from "./utils/is-stored-function-local-binding.js";

interface RefCurrentWrite {
  node: EsTreeNode;
  refSymbol: SymbolDescriptor;
  value: EsTreeNode | null;
  operator: string;
}

const getRefCurrentWrite = (node: EsTreeNode, scopes: ScopeAnalysis): RefCurrentWrite | null => {
  if (isNodeOfType(node, "AssignmentExpression")) {
    const refSymbol = resolveReactRefSymbol(node.left, scopes);
    return refSymbol ? { node, refSymbol, value: node.right, operator: node.operator } : null;
  }
  if (!isNodeOfType(node, "CallExpression")) return null;
  const callee = stripParenExpression(node.callee);
  if (!isNodeOfType(callee, "MemberExpression") || getStaticPropertyName(callee) !== "assign") {
    return null;
  }
  const receiver = stripParenExpression(callee.object);
  if (
    !isNodeOfType(receiver, "Identifier") ||
    receiver.name !== "Object" ||
    !isProvenUnmodifiedGlobalNamespaceReference(receiver, "Object", scopes, "assign")
  ) {
    return null;
  }
  const [target, ...sources] = node.arguments;
  if (!target || isNodeOfType(target, "SpreadElement")) return null;
  const refSymbol = resolveReactRefObjectSymbol(target, scopes);
  if (!refSymbol) return null;
  let hasCurrentProperty = false;
  let hasUnprovenInitialization = false;
  let initializationValue: EsTreeNode | null = null;
  for (const source of sources) {
    const expression = stripParenExpression(source);
    if (!isNodeOfType(expression, "ObjectExpression")) {
      hasUnprovenInitialization = true;
      continue;
    }
    let currentValue: EsTreeNode | null = null;
    let sourceHasCurrentProperty = false;
    for (const property of expression.properties) {
      const propertyName = getStaticPropertyKeyName(property, { allowComputedString: true });
      if (!propertyName || !isNodeOfType(property, "Property") || property.kind !== "init") {
        hasUnprovenInitialization = true;
      }
      if (propertyName !== "current" || !isNodeOfType(property, "Property")) continue;
      sourceHasCurrentProperty = true;
      currentValue = property.kind === "init" ? property.value : null;
    }
    if (!sourceHasCurrentProperty) continue;
    if (hasCurrentProperty) hasUnprovenInitialization = true;
    hasCurrentProperty = true;
    initializationValue = currentValue;
  }
  return hasCurrentProperty
    ? {
        node,
        refSymbol,
        value: hasUnprovenInitialization ? null : initializationValue,
        operator: "=",
      }
    : null;
};

const REPEATED_ANCESTOR_TYPES = new Set([
  "DoWhileStatement",
  "ForInStatement",
  "ForOfStatement",
  "ForStatement",
  "WhileStatement",
]);

const isSameRefCurrentMember = (
  node: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(node, "MemberExpression") || getStaticPropertyName(node) !== "current") {
    return false;
  }
  const receiver = stripParenExpression(node.object);
  return (
    isNodeOfType(receiver, "Identifier") &&
    resolveConstIdentifierAlias(receiver, scopes)?.id === refSymbol.id
  );
};

const isSameRefCurrentAlias = (
  node: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const expression = stripParenExpression(node);
  if (isSameRefCurrentMember(expression, refSymbol, scopes)) return true;
  if (!isNodeOfType(expression, "Identifier")) return false;
  const aliasSymbol = scopes.symbolFor(expression);
  return (
    aliasSymbol?.kind === "const" &&
    aliasSymbol.initializer !== null &&
    isSameRefCurrentMember(stripParenExpression(aliasSymbol.initializer), refSymbol, scopes)
  );
};

const resolveInitializationValue = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number> = new Set(),
): EsTreeNode | null => {
  const expression = stripParenExpression(node);
  if (!isNodeOfType(expression, "Identifier")) return expression;
  const symbol = scopes.symbolFor(expression);
  if (symbol?.kind === "let" && !visitedSymbolIds.has(symbol.id)) {
    const assignment = findTransparentExpressionRoot(expression).parent;
    const statement = assignment?.parent;
    const block = statement?.parent;
    if (
      assignment?.type === "AssignmentExpression" &&
      assignment.right === findTransparentExpressionRoot(expression) &&
      statement?.type === "ExpressionStatement" &&
      block?.type === "BlockStatement" &&
      findDeferredExecutionBoundary(symbol.bindingIdentifier) ===
        findDeferredExecutionBoundary(expression)
    ) {
      const previousStatement =
        block.body[block.body.findIndex((candidate) => candidate === statement) - 1];
      const previousAssignment =
        previousStatement?.type === "ExpressionStatement"
          ? stripParenExpression(previousStatement.expression)
          : null;
      if (
        previousAssignment?.type === "AssignmentExpression" &&
        previousAssignment.operator === "=" &&
        previousAssignment.left.type === "Identifier" &&
        scopes.symbolFor(previousAssignment.left)?.id === symbol.id
      ) {
        visitedSymbolIds.add(symbol.id);
        return resolveInitializationValue(previousAssignment.right, scopes, visitedSymbolIds);
      }
    }
    return null;
  }
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !symbol.initializer ||
    symbol.references.some((reference) => reference.flag !== "read") ||
    visitedSymbolIds.has(symbol.id)
  ) {
    return null;
  }
  visitedSymbolIds.add(symbol.id);
  return resolveInitializationValue(symbol.initializer, scopes, visitedSymbolIds);
};

const isProvablyTruthyInitializationValue = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const expression = resolveInitializationValue(node, scopes);
  if (!expression) return false;
  if (isNodeOfType(expression, "CallExpression")) {
    const callee = stripParenExpression(expression.callee);
    return isNodeOfType(callee, "Identifier") && callee.name.startsWith("create");
  }
  return (
    isNodeOfType(expression, "NewExpression") ||
    isNodeOfType(expression, "ObjectExpression") ||
    isNodeOfType(expression, "ArrayExpression") ||
    isNodeOfType(expression, "ArrowFunctionExpression") ||
    isNodeOfType(expression, "FunctionExpression") ||
    isNodeOfType(expression, "ClassExpression")
  );
};

const getInitializationValueName = (node: EsTreeNode, scopes: ScopeAnalysis): string | null => {
  const expression = resolveInitializationValue(node, scopes);
  if (!expression) return null;
  if (isNodeOfType(expression, "NewExpression") || isNodeOfType(expression, "CallExpression")) {
    const callee = stripParenExpression(expression.callee);
    if (!isNodeOfType(callee, "Identifier")) return null;
    return callee.name.startsWith("create") && callee.name.length > "create".length
      ? callee.name.slice("create".length)
      : callee.name;
  }
  return null;
};

const isMatchingReturnType = (
  typeNode: EsTreeNode,
  initializationValue: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(typeNode, "TSTypeReference")) return false;
  const typeName = typeNode.typeName;
  if (!isNodeOfType(typeName, "Identifier") || typeName.name !== "ReturnType") return false;
  const [returnTypeArgument] = typeNode.typeArguments?.params ?? [];
  if (!returnTypeArgument || !isNodeOfType(returnTypeArgument, "TSTypeQuery")) return false;
  const queriedName = returnTypeArgument.exprName;
  const expression = stripParenExpression(initializationValue);
  if (!isNodeOfType(queriedName, "Identifier") || !isNodeOfType(expression, "CallExpression")) {
    return false;
  }
  const callee = stripParenExpression(expression.callee);
  if (!isNodeOfType(callee, "Identifier")) return false;
  const queriedSymbol = scopes.symbolFor(queriedName);
  const calleeSymbol = scopes.symbolFor(callee);
  return queriedSymbol && calleeSymbol
    ? queriedSymbol.id === calleeSymbol.id
    : queriedName.name === callee.name;
};

const isClosedTruthyTypeDomain = (
  typeNode: EsTreeNode,
  initializationValue: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const initializationExpression = stripParenExpression(initializationValue);
  if (isNodeOfType(typeNode, "TSTypeLiteral")) {
    return isNodeOfType(initializationExpression, "ObjectExpression");
  }
  if (isNodeOfType(typeNode, "TSArrayType") || isNodeOfType(typeNode, "TSTupleType")) {
    return isNodeOfType(initializationExpression, "ArrayExpression");
  }
  if (isNodeOfType(typeNode, "TSFunctionType") || isNodeOfType(typeNode, "TSConstructorType")) {
    return (
      isNodeOfType(initializationExpression, "ArrowFunctionExpression") ||
      isNodeOfType(initializationExpression, "FunctionExpression") ||
      isNodeOfType(initializationExpression, "ClassExpression")
    );
  }
  if (isNodeOfType(typeNode, "TSObjectKeyword")) {
    return true;
  }
  if (isNodeOfType(typeNode, "TSIndexedAccessType")) {
    return isNodeOfType(initializationExpression, "ObjectExpression");
  }
  if (!isNodeOfType(typeNode, "TSTypeReference")) return false;
  const typeName = typeNode.typeName;
  if (
    isNodeOfType(initializationExpression, "ObjectExpression") ||
    isMatchingReturnType(typeNode, initializationExpression, scopes)
  ) {
    return true;
  }
  return (
    isNodeOfType(typeName, "Identifier") &&
    typeName.name === getInitializationValueName(initializationExpression, scopes)
  );
};

const refHasClosedFalsySentinelDomain = (
  refSymbol: SymbolDescriptor,
  initializationValue: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const initializer = refSymbol.initializer ? stripParenExpression(refSymbol.initializer) : null;
  if (!initializer || !isNodeOfType(initializer, "CallExpression")) return false;
  const [initialValue] = initializer.arguments ?? [];
  if (
    (initialValue && isNodeOfType(initialValue, "SpreadElement")) ||
    (initialValue && !isEmptySentinel(initialValue, scopes))
  ) {
    return false;
  }
  const [declaredType] = initializer.typeArguments?.params ?? [];
  if (!declaredType) return false;
  const domainTypes = isNodeOfType(declaredType, "TSUnionType")
    ? declaredType.types
    : [declaredType];
  let hasTruthyDomain = false;
  for (const memberType of domainTypes) {
    if (
      isNodeOfType(memberType, "TSNullKeyword") ||
      isNodeOfType(memberType, "TSUndefinedKeyword")
    ) {
      continue;
    }
    if (!isClosedTruthyTypeDomain(memberType, initializationValue, scopes)) return false;
    hasTruthyDomain = true;
  }
  return hasTruthyDomain;
};

const refHasEmptySentinelInitializer = (
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const initializer = refSymbol.initializer ? stripParenExpression(refSymbol.initializer) : null;
  if (!initializer || !isNodeOfType(initializer, "CallExpression")) return false;
  const [initialValue] = initializer.arguments ?? [];
  return Boolean(
    !initialValue ||
    (!isNodeOfType(initialValue, "SpreadElement") && isEmptySentinel(initialValue, scopes)),
  );
};

const refHasDeclaredType = (refSymbol: SymbolDescriptor): boolean => {
  const initializer = refSymbol.initializer ? stripParenExpression(refSymbol.initializer) : null;
  return Boolean(
    initializer &&
    isNodeOfType(initializer, "CallExpression") &&
    (initializer.typeArguments?.params.length ?? 0) > 0,
  );
};

const isSafeRefIdentifierUse = (identifier: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const expressionRoot = findTransparentExpressionRoot(identifier);
  const parent = expressionRoot.parent;
  if (
    parent &&
    isNodeOfType(parent, "CallExpression") &&
    parent.arguments[0] === expressionRoot &&
    isResultDiscardedCall(parent, { areConciseArrowReturnsDiscarded: false }) &&
    getRefCurrentWrite(parent, scopes)
  ) {
    return true;
  }
  if (
    parent &&
    isNodeOfType(parent, "VariableDeclarator") &&
    parent.id === expressionRoot &&
    parent.parent !== null &&
    isNodeOfType(parent.parent, "VariableDeclaration") &&
    parent.parent.kind === "const"
  ) {
    return true;
  }
  if (
    parent &&
    isNodeOfType(parent, "MemberExpression") &&
    parent.object === expressionRoot &&
    getStaticPropertyName(parent) === "current"
  ) {
    return true;
  }
  if (!parent || !isNodeOfType(parent, "VariableDeclarator") || parent.init !== expressionRoot) {
    return false;
  }
  return (
    isNodeOfType(parent.id, "Identifier") &&
    parent.parent !== null &&
    isNodeOfType(parent.parent, "VariableDeclaration") &&
    parent.parent.kind === "const"
  );
};

const refDoesNotEscape = (
  branchRoot: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  let didEscape = false;
  walkAst(branchRoot, (child: EsTreeNode): boolean | void => {
    if (didEscape) return false;
    if (!isNodeOfType(child, "Identifier")) return;
    if (resolveConstIdentifierAlias(child, scopes)?.id !== refSymbol.id) return;
    if (child === refSymbol.bindingIdentifier || isSafeRefIdentifierUse(child, scopes)) return;
    didEscape = true;
    return false;
  });
  return !didEscape;
};

const expressionContainsRefCurrent = (
  expression: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  let didFindRefCurrent = false;
  walkAst(expression, (child: EsTreeNode): boolean | void => {
    if (didFindRefCurrent) return false;
    if (resolveReactRefSymbol(child, scopes)?.id !== refSymbol.id) return;
    didFindRefCurrent = true;
    return false;
  });
  return didFindRefCurrent;
};

const getWriteTarget = (node: EsTreeNode): EsTreeNode | null => {
  if (
    isNodeOfType(node, "AssignmentExpression") ||
    isNodeOfType(node, "ForInStatement") ||
    isNodeOfType(node, "ForOfStatement")
  ) {
    return node.left;
  }
  if (
    isNodeOfType(node, "UpdateExpression") ||
    (isNodeOfType(node, "UnaryExpression") && node.operator === "delete")
  ) {
    return node.argument;
  }
  return null;
};

const isEmptySentinel = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const expression = stripParenExpression(node);
  return (
    (isNodeOfType(expression, "Literal") && expression.value === null) ||
    (isNodeOfType(expression, "Identifier") &&
      expression.name === "undefined" &&
      scopes.isGlobalReference(expression))
  );
};

const isInitializationInputIndependent = (
  node: EsTreeNode,
  renderOwner: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: Set<number> = new Set(),
  initializationRoot: EsTreeNode = node,
): boolean => {
  let isInputIndependent = true;
  walkAst(node, (child: EsTreeNode): boolean | void => {
    if (!isInputIndependent) return false;
    if (resolveReactRefSymbol(child, scopes)) return false;
    if (!isNodeOfType(child, "Identifier")) return;
    const symbol = scopes.symbolFor(child);
    if (!symbol) return;
    if (symbol.kind === "import") return false;
    if (symbol.kind === "let" || symbol.kind === "var" || symbol.kind === "using") {
      if (
        symbol.kind !== "using" &&
        isStoredFunctionLocalBinding(child, symbol, initializationRoot)
      ) {
        return;
      }
      isInputIndependent = false;
      return false;
    }
    if (isOutsideAllFunctions(symbol)) return false;
    if (symbol.kind === "parameter") {
      if (symbol.scope.node === renderOwner) isInputIndependent = false;
      return false;
    }
    if (!symbol.initializer || symbol.references.some((reference) => reference.flag !== "read")) {
      isInputIndependent = false;
      return false;
    }
    if (visitedSymbolIds.has(symbol.id)) return false;
    visitedSymbolIds.add(symbol.id);
    if (
      !isInitializationInputIndependent(
        symbol.initializer,
        renderOwner,
        scopes,
        visitedSymbolIds,
        initializationRoot,
      )
    ) {
      isInputIndependent = false;
    }
    return false;
  });
  return isInputIndependent;
};

const isPassiveRefRecordInitialization = (
  value: EsTreeNode,
  writeNode: EsTreeNode,
  renderOwner: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(value, "ObjectExpression") ||
    !isNodeOfType(writeNode, "AssignmentExpression") ||
    writeNode.operator !== "=" ||
    !isNodeOfType(writeNode.parent, "ExpressionStatement") ||
    !isNodeOfType(writeNode.parent.parent, "BlockStatement")
  ) {
    return false;
  }
  const assignmentBlock = writeNode.parent.parent;
  const writeStart = getRangeStart(writeNode);
  if (
    writeStart === null ||
    someAst(
      renderOwner,
      (node) =>
        isNodeOfType(node, "Identifier") && node.name === "eval" && scopes.isGlobalReference(node),
    )
  ) {
    return false;
  }
  const storedValues = new Set<EsTreeNode>();
  const storedCallbacks = new Set<EsTreeNode>();
  const callbackSymbols = new Set<SymbolDescriptor>();
  const setSymbols = new Set<SymbolDescriptor>();
  const renderScope = scopes.ownScopeFor(renderOwner);
  let hasStoredRenderRef = false;

  const isPassiveValue = (node: EsTreeNode): boolean => {
    const expression = stripParenExpression(node);
    if (isNodeOfType(expression, "ObjectExpression")) {
      return expression.properties.every((property) => {
        if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.method) {
          return false;
        }
        const name = getStaticPropertyKeyName(property, { allowComputedString: true });
        if (name === "__proto__") return false;
        if (name === null) {
          const key = stripParenExpression(property.key);
          if (!property.computed || !isNodeOfType(key, "Identifier")) return false;
          const keySymbol = scopes.symbolFor(key);
          const keyInitializer = keySymbol && getDirectConstInitializer(keySymbol);
          if (
            keySymbol?.scope !== scopes.rootScope ||
            !keyInitializer ||
            !keySymbol.references.every((reference) => reference.flag === "read")
          ) {
            return false;
          }
          const symbolCall = stripParenExpression(keyInitializer);
          if (
            !isNodeOfType(symbolCall, "CallExpression") ||
            symbolCall.arguments.length !== 0 ||
            !isProvenUnmodifiedGlobalNamespaceReference(
              symbolCall.callee,
              "Symbol",
              scopes,
              undefined,
              true,
            )
          ) {
            return false;
          }
        }
        return isPassiveValue(property.value);
      });
    }
    if (isNodeOfType(expression, "Literal")) return !("regex" in expression);
    if (!isNodeOfType(expression, "Identifier")) return false;
    const symbol = scopes.symbolFor(expression);
    const initializer = symbol && getDirectConstInitializer(symbol);
    if (
      !symbol ||
      !initializer ||
      !symbol.references.every((reference) => reference.flag === "read")
    ) {
      return false;
    }
    storedValues.add(expression);
    const containingProperty = findTransparentExpressionRoot(expression).parent;
    if (isNodeOfType(containingProperty, "Property") && containingProperty.shorthand) {
      storedValues.add(containingProperty.key);
    }
    if (
      symbol.scope === renderScope &&
      resolveReactRefObjectSymbol(expression, scopes) === symbol
    ) {
      hasStoredRenderRef = true;
      return true;
    }
    const declaration = symbol.declarationNode.parent;
    const declarationStart = getRangeStart(symbol.declarationNode);
    if (
      declaration?.parent !== assignmentBlock ||
      declarationStart === null ||
      declarationStart >= writeStart
    ) {
      return false;
    }
    const initialValue = stripParenExpression(initializer);
    if (isNodeOfType(initialValue, "ArrowFunctionExpression")) {
      if (
        someAst(
          initialValue,
          (node) =>
            isNodeOfType(node, "ThisExpression") ||
            isNodeOfType(node, "Super") ||
            (isNodeOfType(node, "MetaProperty") && node.meta.name === "new") ||
            (isNodeOfType(node, "Identifier") &&
              node.name === "arguments" &&
              scopes.isGlobalReference(node)),
        )
      ) {
        return false;
      }
      callbackSymbols.add(symbol);
      storedCallbacks.add(initialValue);
      return true;
    }
    if (
      !isNodeOfType(initialValue, "NewExpression") ||
      initialValue.arguments.length !== 0 ||
      !isProvenUnmodifiedGlobalNamespaceReference(
        initialValue.callee,
        "Set",
        scopes,
        undefined,
        true,
      )
    ) {
      return false;
    }
    setSymbols.add(symbol);
    return true;
  };

  return (
    isPassiveValue(value) &&
    hasStoredRenderRef &&
    [...callbackSymbols].every((symbol) =>
      symbol.references.every((reference) => storedValues.has(reference.identifier)),
    ) &&
    [...storedCallbacks].every((callback) =>
      closureCaptures(callback, scopes).every((reference) => {
        const symbol = reference.resolvedSymbol;
        if (!symbol || reference.flag !== "read") return false;
        if (symbol.kind === "import" || isOutsideAllFunctions(symbol)) return true;
        if (symbol.kind !== "const" || symbol.references.some((use) => use.flag !== "read")) {
          return false;
        }
        if (setSymbols.has(symbol)) return true;
        if (symbol.scope !== renderScope) return false;
        if (resolveReactRefObjectSymbol(reference.identifier, scopes) === symbol) return true;
        const statePair = resolveReactUseStatePair(reference.identifier, scopes);
        return (
          statePair?.setterSymbol === symbol &&
          statePair.declarator.init !== null &&
          isReactApiCall(statePair.declarator.init, "useState", scopes, {
            resolveNamedAliases: true,
          })
        );
      }),
    ) &&
    [...setSymbols].every((symbol) =>
      symbol.references.every(
        (reference) =>
          storedValues.has(reference.identifier) ||
          [...storedCallbacks].some((callback) => isAstDescendant(reference.identifier, callback)),
      ),
    )
  );
};

const isPredictableInitializationValue = (
  node: EsTreeNode,
  writeNode: EsTreeNode,
  refSymbol: SymbolDescriptor,
  renderOwner: EsTreeNode,
  scopes: ScopeAnalysis,
  requiresClosedTruthyDomain: boolean,
): boolean => {
  const initializationExpression = stripParenExpression(node);
  const value = resolveInitializationValue(node, scopes);
  return Boolean(
    value &&
    (isInitializationInputIndependent(value, renderOwner, scopes) ||
      (value === stripParenExpression(node) &&
        isPassiveRefRecordInitialization(value, writeNode, renderOwner, scopes))) &&
    !containsNonDeterministicSource(value) &&
    ((isProvablyTruthyInitializationValue(value, scopes) &&
      (!requiresClosedTruthyDomain ||
        !refHasDeclaredType(refSymbol) ||
        (isNodeOfType(initializationExpression, "ArrowFunctionExpression") &&
          !hasLexicalReceiverReference(initializationExpression, scopes)) ||
        isNodeOfType(initializationExpression, "FunctionExpression"))) ||
      refHasClosedFalsySentinelDomain(refSymbol, value, scopes)),
  );
};

const hasRepeatedExecutionAncestor = (node: EsTreeNode, stop: EsTreeNode): boolean => {
  let ancestor = node.parent;
  while (ancestor && ancestor !== stop) {
    if (isFunctionLike(ancestor) || REPEATED_ANCESTOR_TYPES.has(ancestor.type)) return true;
    ancestor = ancestor.parent;
  }
  return ancestor !== stop;
};

const getBranchConstraints = (
  node: EsTreeNode,
  branchRoot: EsTreeNode,
): Map<EsTreeNode, boolean> => {
  const constraints = new Map<EsTreeNode, boolean>();
  let descendant = node;
  let ancestor = descendant.parent;
  while (ancestor && descendant !== branchRoot) {
    if (isNodeOfType(ancestor, "IfStatement")) {
      if (ancestor.consequent === descendant) constraints.set(ancestor, true);
      if (ancestor.alternate === descendant) constraints.set(ancestor, false);
    }
    descendant = ancestor;
    ancestor = ancestor.parent;
  }
  return constraints;
};

const canExecuteTogether = (
  firstConstraints: Map<EsTreeNode, boolean>,
  secondConstraints: Map<EsTreeNode, boolean>,
): boolean => {
  for (const [statement, branch] of firstConstraints) {
    const otherBranch = secondConstraints.get(statement);
    if (otherBranch !== undefined && otherBranch !== branch) return false;
  }
  return true;
};

const hasNoCoExecutableCompetingWrite = (
  write: RefCurrentWrite,
  renderOwner: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
  requiresExclusiveWriter: boolean,
): boolean => {
  const writeConstraints = getBranchConstraints(write.node, renderOwner);
  const synchronouslyInvokedFunctions = collectSynchronouslyEffectInvokedFunctions(
    renderOwner,
    scopes,
  );
  let hasCompetingWrite = false;
  walkAst(renderOwner, (child: EsTreeNode): boolean | void => {
    if (hasCompetingWrite) return false;
    if (child === write.node) return;
    const competingWrite = getRefCurrentWrite(child, scopes);
    const writtenExpression = getWriteTarget(child);
    const deferredExecutionBoundary = findDeferredExecutionBoundary(child);
    const assignedValue = isNodeOfType(child, "AssignmentExpression")
      ? child.operator === "="
        ? child.right
        : null
      : competingWrite?.value;
    const deferredWriteValue = assignedValue
      ? resolveInitializationValue(assignedValue, scopes)
      : null;
    const isDeferredTruthyWrite =
      deferredExecutionBoundary !== null &&
      deferredExecutionBoundary !== renderOwner &&
      !synchronouslyInvokedFunctions.has(deferredExecutionBoundary) &&
      !executesDuringRender(deferredExecutionBoundary, scopes) &&
      deferredWriteValue !== null &&
      !isNodeOfType(deferredWriteValue, "CallExpression") &&
      isProvablyTruthyInitializationValue(deferredWriteValue, scopes);
    if (
      (!requiresExclusiveWriter && isDeferredTruthyWrite) ||
      !(
        competingWrite?.refSymbol.id === refSymbol.id ||
        (writtenExpression && expressionContainsRefCurrent(writtenExpression, refSymbol, scopes))
      ) ||
      (!requiresExclusiveWriter &&
        !canExecuteTogether(writeConstraints, getBranchConstraints(child, renderOwner)))
    ) {
      return;
    }
    hasCompetingWrite = true;
    return false;
  });
  return !hasCompetingWrite;
};

const hasNoPriorCoExecutableWrite = (
  write: RefCurrentWrite,
  branchRoot: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const writeConstraints = getBranchConstraints(write.node, branchRoot);
  const writeStart = getRangeStart(write.node);
  let hasCoExecutableWrite = false;
  walkAst(branchRoot, (child: EsTreeNode): boolean | void => {
    if (hasCoExecutableWrite) return false;
    const childStart = getRangeStart(child);
    const priorWrite = getRefCurrentWrite(child, scopes);
    if (
      child === write.node ||
      !priorWrite ||
      writeStart === null ||
      childStart === null ||
      childStart >= writeStart ||
      priorWrite.refSymbol.id !== refSymbol.id ||
      hasRepeatedExecutionAncestor(child, branchRoot)
    ) {
      return;
    }
    if (canExecuteTogether(writeConstraints, getBranchConstraints(child, branchRoot))) {
      hasCoExecutableWrite = true;
      return false;
    }
  });
  return !hasCoExecutableWrite;
};

const isStrictRefNullCheck = (
  expression: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const test = stripParenExpression(expression);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return false;
  const left = stripParenExpression(test.left);
  const right = stripParenExpression(test.right);
  return (
    (isNodeOfType(left, "Literal") &&
      left.value === null &&
      isSameRefCurrentMember(right, refSymbol, scopes)) ||
    (isNodeOfType(right, "Literal") &&
      right.value === null &&
      isSameRefCurrentMember(left, refSymbol, scopes))
  );
};

const isNativeDocumentTypeofGuard = (expression: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const test = stripParenExpression(expression);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "!==") return false;
  const isDocumentTypeof = (node: EsTreeNode): boolean => {
    const candidate = stripParenExpression(node);
    if (!isNodeOfType(candidate, "UnaryExpression") || candidate.operator !== "typeof") {
      return false;
    }
    const receiver = stripParenExpression(candidate.argument);
    return (
      isNodeOfType(receiver, "Identifier") &&
      receiver.name === "document" &&
      scopes.isGlobalReference(receiver)
    );
  };
  const left = stripParenExpression(test.left);
  const right = stripParenExpression(test.right);
  return (
    (isNodeOfType(left, "Literal") && left.value === "undefined" && isDocumentTypeof(right)) ||
    (isNodeOfType(right, "Literal") && right.value === "undefined" && isDocumentTypeof(left))
  );
};

const alternativeDocumentProviders = [
  "Document",
  "HTMLDocument",
  "top",
  "parent",
  "frames",
  "opener",
];

const hasUnprovedDocumentReference = (scopes: ScopeAnalysis, factoryCall: EsTreeNode): boolean => {
  const program = scopes.rootScope.node;
  if (!isNodeOfType(program, "Program") || program.sourceType !== "module") return true;
  const mutations = getSymbolMutationInspector(scopes);
  let hasUnprovedReference = false;
  walkAst(program, (node) => {
    if (hasUnprovedReference) return false;
    const candidate = isNodeOfType(node, "MemberExpression")
      ? node
      : isNodeOfType(node, "CallExpression")
        ? node.arguments[0]
        : null;
    const mutatedProperties = candidate ? mutations.getMutationPropertyNames(candidate) : undefined;
    if (
      mutatedProperties === null ||
      mutatedProperties?.has("createElement") ||
      mutatedProperties?.has("__proto__")
    ) {
      hasUnprovedReference = true;
      return false;
    }
    if (!isNodeOfType(node, "Identifier") && !isNodeOfType(node, "MemberExpression")) return;
    if (
      (isNodeOfType(node, "MemberExpression") && getStaticPropertyName(node) === "ownerDocument") ||
      alternativeDocumentProviders.some((name) =>
        isProvenGlobalNamespaceReference(node, name, scopes),
      )
    ) {
      hasUnprovedReference = true;
      return false;
    }
    if (!isProvenGlobalNamespaceReference(node, "document", scopes)) return;
    const expression = findTransparentExpressionRoot(node);
    const consumer = expression.parent;
    if (isNodeOfType(consumer, "UnaryExpression") && consumer.operator === "typeof") return;
    if (
      isNodeOfType(consumer, "MemberExpression") &&
      consumer.object === expression &&
      !consumer.computed &&
      getStaticPropertyName(consumer) === "createElement" &&
      consumer.parent === factoryCall
    ) {
      return;
    }
    hasUnprovedReference = true;
    return false;
  });
  return hasUnprovedReference;
};

const isBrowserGuardedDetachedDiv = (
  test: EsTreeNode,
  write: RefCurrentWrite,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(test, "LogicalExpression") || test.operator !== "&&" || !write.value) {
    return false;
  }
  if (
    !(
      isStrictRefNullCheck(test.left, refSymbol, scopes) &&
      isNativeDocumentTypeofGuard(test.right, scopes)
    ) &&
    !(
      isStrictRefNullCheck(test.right, refSymbol, scopes) &&
      isNativeDocumentTypeofGuard(test.left, scopes)
    )
  ) {
    return false;
  }
  const call = stripParenExpression(write.value);
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 1) {
    return false;
  }
  const [argument] = call.arguments;
  const callee = stripParenExpression(call.callee);
  if (
    !isNodeOfType(argument, "Literal") ||
    argument.value !== "div" ||
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier") ||
    callee.property.name !== "createElement" ||
    !isNodeOfType(callee.object, "Identifier") ||
    callee.object.name !== "document"
  ) {
    return false;
  }
  return (
    isProvenUnmodifiedGlobalNamespaceReference(
      callee.object,
      "document",
      scopes,
      "createElement",
      true,
    ) && !hasUnprovedDocumentReference(scopes, call)
  );
};

const isPredictableGuardedInitialization = (
  write: RefCurrentWrite,
  guardedBranch: EsTreeNode,
  renderOwner: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
  requiresClosedTruthyDomain: boolean,
  context: Pick<RuleContext, "scopes" | "filename" | "sourceCode" | "getSourceText">,
  isProvenDetachedElementConstruction = false,
): boolean =>
  write.value !== null &&
  refHasEmptySentinelInitializer(refSymbol, scopes) &&
  (isProvenDetachedElementConstruction ||
    isPredictableInitializationValue(
      write.value,
      write.node,
      refSymbol,
      renderOwner,
      scopes,
      requiresClosedTruthyDomain,
    ) ||
    isTypedReduxStoreFactoryInitialization(write.value, refSymbol, context) ||
    (isNodeOfType(write.node, "AssignmentExpression") &&
      findDeferredExecutionBoundary(refSymbol.bindingIdentifier) === renderOwner &&
      hasNoCoExecutableCompetingWrite(write, renderOwner, refSymbol, scopes, true) &&
      isProvenImportedQueryClientRef(write.value, refSymbol, scopes, context.filename))) &&
  !hasRepeatedExecutionAncestor(write.node, guardedBranch) &&
  (guardedBranch === renderOwner || !hasRepeatedExecutionAncestor(guardedBranch, renderOwner)) &&
  hasNoPriorCoExecutableWrite(write, renderOwner, refSymbol, scopes) &&
  hasNoCoExecutableCompetingWrite(
    write,
    renderOwner,
    refSymbol,
    scopes,
    isProvenDetachedElementConstruction,
  ) &&
  refDoesNotEscape(renderOwner, refSymbol, scopes);

const ALTERNATE_IMAGE_PROVIDERS: ReadonlySet<string> = new Set([
  "globalThis",
  "global",
  "self",
  "document",
  "parent",
  "top",
  "frames",
  "opener",
  "Window",
  "Image",
  "HTMLImageElement",
  "eval",
  "Function",
  "execScript",
  "addEventListener",
  "removeEventListener",
  "event",
  "setTimeout",
  "setInterval",
]);

const isOrdinaryWindowUse = (windowReference: EsTreeNode, constructor: EsTreeNode): boolean => {
  const use = windowReference.parent;
  if (use === constructor) return true;
  if (isNodeOfType(use, "UnaryExpression") && use.operator === "typeof") return true;
  if (
    !isNodeOfType(use, "MemberExpression") ||
    use.object !== windowReference ||
    use.computed ||
    use.optional
  ) {
    return false;
  }
  const call = use.parent;
  if (!isNodeOfType(call, "CallExpression") || call.callee !== use || call.optional) return false;
  const name = getStaticPropertyName(use);
  return (
    name === "clearTimeout" ||
    (name === "setTimeout" && isNodeOfType(call.arguments[0], "ArrowFunctionExpression"))
  );
};

const hasReactRefOverride = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (!isNodeOfType(node, "Identifier") && !isNodeOfType(node, "MemberExpression")) return false;
  const receiver = isNodeOfType(node, "MemberExpression") ? node.object : node;
  const symbol = resolveConstIdentifierAlias(receiver, scopes);
  if (
    !symbol ||
    getValueImportSource(symbol) !== "react" ||
    (!isNodeOfType(symbol.declarationNode, "ImportNamespaceSpecifier") &&
      !isNodeOfType(symbol.declarationNode, "ImportDefaultSpecifier"))
  ) {
    return false;
  }
  if (isNodeOfType(node, "MemberExpression")) {
    const property = getStaticPropertyName(node);
    return (property === "useRef" || property === null) && isWithinAssignmentTarget(node);
  }
  const properties = getSymbolMutationInspector(scopes).getMutationPropertyNames(node);
  return properties === null || properties?.has("useRef") === true;
};

const hasClosedNativeImageProvider = (constructor: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module" ||
    !isProvenUnmodifiedGlobalNamespaceReference(constructor, "Image", scopes, undefined, true)
  ) {
    return false;
  }

  // Follow the rule's ordinary browser-global contract only where the file
  // neither changes nor exposes another route to the Image constructor.
  let hasUnprovedUse = false;
  walkAst(program, (node) => {
    if (hasUnprovedUse) return false;
    if (
      (node.type as string) === "TSGlobalDeclaration" ||
      isNodeOfType(node, "ThisExpression") ||
      hasReactRefOverride(node, scopes) ||
      (isNodeOfType(node, "TSModuleDeclaration") && getStaticKeyName(node.id) === "global") ||
      (isNodeOfType(node, "JSXOpeningElement") &&
        isNodeOfType(node.name, "JSXIdentifier") &&
        node.name.name === "script")
    ) {
      hasUnprovedUse = true;
      return false;
    }
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    if (node.name === "window") {
      hasUnprovedUse = !isOrdinaryWindowUse(node, constructor);
    } else if (ALTERNATE_IMAGE_PROVIDERS.has(node.name) || /^on[a-z]/.test(node.name)) {
      hasUnprovedUse = true;
    }
  });
  return !hasUnprovedUse;
};

const hasClosedNativeImageRefType = (
  refSymbol: SymbolDescriptor,
  renderOwner: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const initializer = getDirectConstInitializer(refSymbol);
  if (
    !isNodeOfType(initializer, "CallExpression") ||
    initializer.optional ||
    findEnclosingFunction(initializer) !== renderOwner ||
    !isReactApiCall(initializer, "useRef", scopes) ||
    initializer.arguments.length !== 1 ||
    !isNodeOfType(initializer.arguments[0], "Literal") ||
    initializer.arguments[0].value !== null
  ) {
    return false;
  }
  const callee = stripParenExpression(initializer.callee);
  const provider = isNodeOfType(callee, "MemberExpression") ? callee.object : callee;
  if (!isNodeOfType(provider, "Identifier")) return false;
  const importSymbol = scopes.symbolFor(provider);
  if (!importSymbol || getValueImportSource(importSymbol) !== "react") return false;
  if (isNodeOfType(callee, "MemberExpression")) {
    if (
      callee.computed ||
      callee.optional ||
      !isNodeOfType(importSymbol.declarationNode, "ImportNamespaceSpecifier")
    ) {
      return false;
    }
  } else if (
    !isNodeOfType(importSymbol.declarationNode, "ImportSpecifier") ||
    getImportedName(importSymbol.declarationNode) !== "useRef"
  ) {
    return false;
  }

  const types = initializer.typeArguments?.params;
  const type = types?.[0];
  if (types?.length !== 1 || !isNodeOfType(type, "TSUnionType") || type.types.length !== 2) {
    return false;
  }
  const imageType = type.types.find((member) => isNodeOfType(member, "TSTypeReference"));
  return (
    isNodeOfType(imageType, "TSTypeReference") &&
    isNodeOfType(imageType.typeName, "Identifier") &&
    imageType.typeName.name === "HTMLImageElement" &&
    !imageType.typeArguments &&
    !hasVisibleBindingNamed(imageType, "HTMLImageElement", scopes) &&
    !hasEnclosingTypeParameterNamed(imageType, "HTMLImageElement") &&
    type.types.some((member) => isNodeOfType(member, "TSNullKeyword"))
  );
};

const isDirectImageNullGuard = (
  node: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const test = stripParenExpression(node);
  if (isNodeOfType(test, "UnaryExpression") && test.operator === "!") {
    return isSameRefCurrentMember(stripParenExpression(test.argument), refSymbol, scopes);
  }
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return false;
  const left = stripParenExpression(test.left);
  const right = stripParenExpression(test.right);
  return (
    (isNodeOfType(left, "Literal") &&
      left.value === null &&
      isSameRefCurrentMember(right, refSymbol, scopes)) ||
    (isNodeOfType(right, "Literal") &&
      right.value === null &&
      isSameRefCurrentMember(left, refSymbol, scopes))
  );
};

const isInertEarlyAbort = (
  node: EsTreeNode,
  renderOwner: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(node, "IfStatement") ||
    node.alternate ||
    !isNodeOfType(node.test, "UnaryExpression") ||
    node.test.operator !== "!" ||
    !isNodeOfType(node.test.argument, "Identifier") ||
    !isNodeOfType(node.consequent, "ReturnStatement") ||
    !isNodeOfType(node.consequent.argument, "Literal") ||
    node.consequent.argument.value !== null
  ) {
    return false;
  }
  const symbol = scopes.symbolFor(node.test.argument);
  return (
    symbol?.scope.node === renderOwner &&
    (symbol.kind === "const" || symbol.kind === "parameter") &&
    symbol.references.every((reference) => reference.flag === "read")
  );
};

const hasExclusiveImageRefWriter = (
  write: RefCurrentWrite,
  renderOwner: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  let hasOtherWriter = false;
  walkAst(renderOwner, (node) => {
    if (hasOtherWriter) return false;
    if (node === write.node) return;
    const target = getWriteTarget(node);
    hasOtherWriter =
      getRefCurrentWrite(node, scopes)?.refSymbol.id === write.refSymbol.id ||
      (target !== null && expressionContainsRefCurrent(target, write.refSymbol, scopes));
  });
  return !hasOtherWriter;
};

const isGuardedNativeImageIife = (
  write: RefCurrentWrite,
  renderOwner: EsTreeNode,
  refSymbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    write.operator !== "=" ||
    !write.value ||
    !isNodeOfType(write.node, "AssignmentExpression") ||
    !isSameRefCurrentMember(write.node.left, refSymbol, scopes)
  ) {
    return false;
  }
  const factory = stripParenExpression(write.value);
  if (!isNodeOfType(factory, "NewExpression") || factory.arguments.length !== 0) return false;
  const constructor = factory.callee;
  if (
    !isNodeOfType(constructor, "MemberExpression") ||
    constructor.computed ||
    constructor.optional ||
    getStaticPropertyName(constructor) !== "Image" ||
    !isNodeOfType(constructor.object, "Identifier") ||
    constructor.object.name !== "window" ||
    !scopes.isGlobalReference(constructor.object)
  ) {
    return false;
  }

  const callback = findEnclosingFunction(write.node);
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !isFunctionLike(renderOwner)
  ) {
    return false;
  }
  const callee = findTransparentExpressionRoot(callback);
  const call = callee.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.callee !== callee ||
    call.arguments.length !== 0
  ) {
    return false;
  }
  const declaration = call.parent;
  const declarationStatement = declaration?.parent;
  // A direct const initialization in the render body has one call site and
  // cannot repeat through a surrounding loop, callback, or other wrapper.
  if (
    !isNodeOfType(declaration, "VariableDeclarator") ||
    declaration.init !== call ||
    !isNodeOfType(declaration.id, "Identifier") ||
    !isNodeOfType(declarationStatement, "VariableDeclaration") ||
    declarationStatement.kind !== "const" ||
    declarationStatement.parent !== renderOwner.body
  ) {
    return false;
  }

  const body = callback.body.body;
  if (
    body.length < 2 ||
    body.length > 3 ||
    (body.length === 3 && !isInertEarlyAbort(body[0], renderOwner, scopes))
  ) {
    return false;
  }
  const guard = body[body.length - 2];
  const result = body[body.length - 1];
  if (
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate ||
    !isNodeOfType(guard.consequent, "BlockStatement") ||
    guard.consequent.body.length !== 1 ||
    !isNodeOfType(guard.consequent.body[0], "ExpressionStatement") ||
    guard.consequent.body[0].expression !== write.node ||
    !isDirectImageNullGuard(guard.test, refSymbol, scopes) ||
    !isNodeOfType(result, "ReturnStatement") ||
    !result.argument ||
    !isSameRefCurrentMember(stripParenExpression(result.argument), refSymbol, scopes)
  ) {
    return false;
  }
  return (
    hasClosedNativeImageRefType(refSymbol, renderOwner, scopes) &&
    hasClosedNativeImageProvider(constructor, scopes) &&
    hasExclusiveImageRefWriter(write, renderOwner, scopes) &&
    refDoesNotEscape(renderOwner, refSymbol, scopes)
  );
};

const isDocumentedLazyInitialization = (
  write: RefCurrentWrite,
  refSymbol: SymbolDescriptor,
  context: Pick<RuleContext, "scopes" | "filename" | "sourceCode" | "getSourceText">,
): boolean => {
  const scopes = context.scopes;
  const renderOwner = findRenderPhaseComponentOrHook(write.node, scopes);
  if (!renderOwner) return false;
  if (write.operator === "??=" || write.operator === "||=") {
    return isPredictableGuardedInitialization(
      write,
      renderOwner,
      renderOwner,
      refSymbol,
      scopes,
      write.operator === "||=",
      context,
    );
  }
  if (write.operator !== "=") return false;
  if (isGuardedNativeImageIife(write, renderOwner, refSymbol, scopes)) return true;
  let descendant: EsTreeNode = write.node;
  let ancestor = descendant.parent;
  while (ancestor) {
    const test = isNodeOfType(ancestor, "IfStatement") ? stripParenExpression(ancestor.test) : null;
    if (
      isNodeOfType(ancestor, "IfStatement") &&
      ancestor.consequent === descendant &&
      test &&
      findRenderPhaseComponentOrHook(refSymbol.declarationNode, scopes) === renderOwner &&
      isBrowserGuardedDetachedDiv(test, write, refSymbol, scopes) &&
      isPredictableGuardedInitialization(
        write,
        ancestor.consequent,
        renderOwner,
        refSymbol,
        scopes,
        false,
        context,
        true,
      )
    ) {
      return true;
    }
    if (
      isNodeOfType(ancestor, "IfStatement") &&
      test &&
      isNodeOfType(test, "UnaryExpression") &&
      test.operator === "!" &&
      isSameRefCurrentAlias(test.argument, refSymbol, scopes) &&
      ancestor.consequent === descendant &&
      isPredictableGuardedInitialization(
        write,
        ancestor.consequent,
        renderOwner,
        refSymbol,
        scopes,
        true,
        context,
      )
    ) {
      return true;
    }
    if (
      isNodeOfType(ancestor, "IfStatement") &&
      isNodeOfType(test, "BinaryExpression") &&
      ["===", "==", "!==", "!="].includes(test.operator)
    ) {
      const { left, right } = test;
      const comparesEmptySentinel =
        (isSameRefCurrentAlias(left, refSymbol, scopes) && isEmptySentinel(right, scopes)) ||
        (isSameRefCurrentAlias(right, refSymbol, scopes) && isEmptySentinel(left, scopes));
      const isEquality = test.operator === "===" || test.operator === "==";
      const guardedBranch = isEquality ? ancestor.consequent : ancestor.alternate;
      if (
        comparesEmptySentinel &&
        guardedBranch === descendant &&
        guardedBranch &&
        isPredictableGuardedInitialization(
          write,
          guardedBranch,
          renderOwner,
          refSymbol,
          scopes,
          false,
          context,
        )
      )
        return true;
    }
    descendant = ancestor;
    ancestor = descendant.parent;
  }
  return false;
};

// Replay the same import and project probes under the sidecar recorder.
export const collectRefCurrentInRenderDependencies = (
  program: EsTreeNode,
  context: Pick<RuleContext, "scopes" | "filename" | "sourceCode" | "getSourceText">,
): void => {
  walkAst(program, (node) => {
    const write = getRefCurrentWrite(node, context.scopes);
    if (write) isDocumentedLazyInitialization(write, write.refSymbol, context);
  });
};

export const noRefCurrentInRender = defineRule({
  id: "no-ref-current-in-render",
  title: "Ref mutated during render",
  severity: "error",
  recommendation:
    "Move ref writes into an event handler or effect. Render must stay pure because React can replay or discard it. The predictable null-guarded lazy initialization pattern remains supported.",
  create: (context) => {
    const report = (node: EsTreeNode) => {
      context.report({
        node,
        message:
          "This ref is mutated during render. React can replay or discard render work, so the mutation can leak from UI that never commits.",
      });
    };

    const reportWrite = (node: EsTreeNode) => {
      const write = getRefCurrentWrite(node, context.scopes);
      if (!write || !findRenderPhaseComponentOrHook(node, context.scopes)) return;
      if (isDocumentedLazyInitialization(write, write.refSymbol, context)) return;
      report(isNodeOfType(node, "AssignmentExpression") ? node.left : node);
    };

    return {
      AssignmentExpression(node: EsTreeNodeOfType<"AssignmentExpression">) {
        reportWrite(node);
      },
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        const callee = stripParenExpression(node.callee);
        if (
          !isNodeOfType(callee, "MemberExpression") ||
          getStaticPropertyName(callee) !== "assign"
        ) {
          return;
        }
        reportWrite(node);
      },
      UpdateExpression(node: EsTreeNodeOfType<"UpdateExpression">) {
        if (!resolveReactRefSymbol(node.argument, context.scopes)) return;
        if (!findRenderPhaseComponentOrHook(node.argument, context.scopes)) return;
        report(node.argument);
      },
    };
  },
});
