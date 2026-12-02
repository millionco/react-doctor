import { isClosedClassPrimitiveProducer } from "./utils/is-closed-class-primitive-producer.js";

import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getGlobalRequireModuleSource } from "../../utils/get-global-require-module-source.js";
import { isProvenGlobalNamespaceReference } from "../../utils/is-proven-global-namespace-reference.js";
import {
  BARE_RETURN_BLOCK_STATEMENT_COUNT,
  DIRECT_PROP_PATH_MEMBER_COUNT,
  PRECEDING_STATEMENT_OFFSET,
} from "./constants.js";
import { getEquivalentSymbols } from "../../utils/get-equivalent-symbols.js";
import { isReactNamespaceImport } from "../../utils/is-react-api-call.js";
import { getRootIdentifier } from "../../utils/get-root-identifier.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { getImportDeclarationForSymbol } from "../../utils/get-import-declaration-for-symbol.js";
import { hasReactDefaultProviderMutation } from "../../utils/has-react-default-provider-mutation.js";
import { isBindingAssignmentTarget } from "../../utils/is-binding-assignment-target.js";
import { isMemberMutationTarget } from "../../utils/is-member-mutation-target.js";
import { hasEmptyRecordComparatorConvergence } from "./utils/has-empty-record-comparator-convergence.js";
import { isClassPostMountProducer } from "./utils/is-class-post-mount-producer.js";
import { collectPatternNames } from "../../utils/collect-pattern-names.js";
import { collectReferenceIdentifierNames } from "../../utils/collect-reference-identifier-names.js";
import { collectMutationReceiverKinds } from "../../utils/collect-mutation-receiver-kinds.js";
import { areExpressionsStructurallyEqual } from "../../utils/are-expressions-structurally-equal.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingClass } from "../../utils/find-enclosing-class.js";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { getCalleeName } from "../../utils/get-callee-name.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getStaticThisOrAliasFieldName } from "../../utils/get-static-this-or-alias-field-name.js";
import { getPropertyKeyName } from "../../utils/get-property-key-name.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isLocalArrayDifferenceCall } from "../../utils/is-local-array-difference-call.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isSymbolReadOnly } from "../../utils/is-symbol-read-only.js";
import { isImmediatelyInvokedFunction } from "../../utils/is-immediately-invoked-function.js";
import { isSetStateCallInLifecycle } from "../../utils/is-set-state-in-lifecycle.js";
import { readsPostMountValue } from "../../utils/reads-post-mount-value.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";

const LIFECYCLE_NAMES = new Set(["componentDidUpdate"]);
const MESSAGE =
  "Calling setState in componentDidUpdate can trigger another update immediately, loop forever, and freeze the component.";

const DIFFERENCE_OPERATORS = new Set(["!=", "!=="]);
const EQUALITY_OPERATORS = new Set(["==", "===", "!=", "!=="]);
const EQUALITY_COMPARATOR_NAME_PATTERN = /^(?:deepEqual|equals?|isEqual|isSame)(?:$|[A-Z_])/;
const FUNCTION_NODE_TYPES = new Set<string>([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);
const CLASS_NODE_TYPES = new Set<string>(["ClassDeclaration", "ClassExpression"]);
const callbackRefFieldNamesByClass = new WeakMap<EsTreeNode, ReadonlySet<string>>();

const isLifecycleMethodFunction = (node: EsTreeNode): boolean => {
  if (!FUNCTION_NODE_TYPES.has(node.type)) return false;
  const parent = node.parent;
  if (
    !parent ||
    (!isNodeOfType(parent, "MethodDefinition") &&
      !isNodeOfType(parent, "Property") &&
      !isNodeOfType(parent, "PropertyDefinition"))
  ) {
    return false;
  }
  const key = (parent as { key?: EsTreeNode }).key;
  if (!key) return false;
  if (isNodeOfType(key, "Identifier")) return LIFECYCLE_NAMES.has(key.name);
  if (isNodeOfType(key, "Literal") && typeof key.value === "string") {
    return LIFECYCLE_NAMES.has(key.value);
  }
  return false;
};

const findEnclosingLifecycleFunction = (setStateCall: EsTreeNode): EsTreeNode | null => {
  let ancestor: EsTreeNode | null | undefined = setStateCall.parent;
  while (ancestor) {
    if (isLifecycleMethodFunction(ancestor)) return ancestor;
    ancestor = ancestor.parent ?? null;
  }
  return null;
};

const isThisStateOrPropsMember = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "MemberExpression") &&
  isNodeOfType(node.object, "ThisExpression") &&
  isNodeOfType(node.property, "Identifier") &&
  (node.property.name === "state" || node.property.name === "props");

const containsThisStateOrProps = (node: EsTreeNode): boolean => {
  let found = false;
  walkAst(node, (child) => {
    if (isThisStateOrPropsMember(child)) {
      found = true;
      return false;
    }
  });
  return found;
};

const referencesAnyName = (node: EsTreeNode, names: ReadonlySet<string>): boolean => {
  if (names.size === 0) return false;
  const referenced = new Set<string>();
  collectReferenceIdentifierNames(node, referenced);
  for (const name of names) {
    if (referenced.has(name)) return true;
  }
  return false;
};

// Locals initialized from a lifecycle parameter (`prevProps` / `prevState` /
// snapshot) or from `this.state` / `this.props` — e.g.
// `const { isKeyboardOpen: wasKeyboardOpen } = prevState.keyboard`.
const collectDiffSourceLocalNames = (
  lifecycleFunction: EsTreeNode,
  paramNames: ReadonlySet<string>,
): Set<string> => {
  const derivedNames = new Set<string>();
  const body = (lifecycleFunction as { body?: EsTreeNode }).body;
  if (!body) return derivedNames;
  walkAst(body, (node) => {
    if (FUNCTION_NODE_TYPES.has(node.type) && !isImmediatelyInvokedFunction(node)) return false;
    if (!isNodeOfType(node, "VariableDeclarator")) return;
    const init = node.init;
    if (!init) return;
    if (
      !referencesAnyName(init, paramNames) &&
      !referencesAnyName(init, derivedNames) &&
      !containsThisStateOrProps(init)
    ) {
      return;
    }
    collectPatternNames(node.id, derivedNames);
  });
  return derivedNames;
};

const isStatefulOperand = (
  node: EsTreeNode,
  paramNames: ReadonlySet<string>,
  derivedNames: ReadonlySet<string>,
): boolean =>
  referencesAnyName(node, paramNames) ||
  referencesAnyName(node, derivedNames) ||
  containsThisStateOrProps(node);

const getStaticMemberName = (node: EsTreeNode): string | null => {
  if (!isNodeOfType(node, "MemberExpression") || node.computed === true) return null;
  return isNodeOfType(node.property, "Identifier") ? node.property.name : null;
};

const getMemberIdentity = (property: EsTreeNode): string | null => {
  const propertyName = getPropertyKeyName(property);
  if (propertyName !== undefined) {
    return isNodeOfType(property, "PrivateIdentifier") ? `#${propertyName}` : propertyName;
  }
  return isNodeOfType(property, "Literal") && typeof property.value === "string"
    ? property.value
    : null;
};

interface StateSourcePath {
  domain: string;
  members: string[];
  source: "current" | "previous";
}

interface StateSourceComparison {
  comparedValue: EsTreeNode;
  isDifference: boolean;
  path: StateSourcePath;
}

interface StateSourceTruthiness {
  isTruthy: boolean;
  path: StateSourcePath;
}

interface GuardBranch {
  terms: EsTreeNode[];
}

interface ExpressionTruthiness {
  expression: EsTreeNode;
  isTruthy: boolean;
}

interface GuardPathCondition {
  isTruthful: boolean;
  test: EsTreeNode;
}

const NO_PREVIOUS_SOURCE_PATHS = new Map<number, StateSourcePath>();

const collectPreviousSourcePaths = (
  pattern: EsTreeNode | null | undefined,
  domain: string,
  members: ReadonlyArray<string>,
  previousSourcePaths: Map<number, StateSourcePath>,
  scopes: ScopeAnalysis,
): void => {
  if (!pattern) return;
  const unwrappedPattern = stripParenExpression(pattern);
  if (isNodeOfType(unwrappedPattern, "Identifier")) {
    const symbolId = scopes.symbolFor(unwrappedPattern)?.id;
    if (symbolId === undefined) return;
    previousSourcePaths.set(symbolId, {
      domain,
      members: [...members],
      source: "previous",
    });
    return;
  }
  if (isNodeOfType(unwrappedPattern, "AssignmentPattern")) {
    collectPreviousSourcePaths(unwrappedPattern.left, domain, members, previousSourcePaths, scopes);
    return;
  }
  if (!isNodeOfType(unwrappedPattern, "ObjectPattern")) return;
  for (const property of unwrappedPattern.properties) {
    if (!isNodeOfType(property, "Property")) continue;
    const propertyName = getStaticPropertyKeyName(property, { allowComputedString: true });
    if (!propertyName) continue;
    collectPreviousSourcePaths(
      property.value,
      domain,
      [...members, propertyName],
      previousSourcePaths,
      scopes,
    );
  }
};

const getStateSourcePath = (
  node: EsTreeNode,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
  allowCurrentPropDestructure = false,
): StateSourcePath | null => {
  let currentNode = stripParenExpression(node);
  const members: string[] = [];
  while (isNodeOfType(currentNode, "MemberExpression")) {
    if (allowCurrentPropDestructure && currentNode.optional) return null;
    const memberName = getStaticMemberName(currentNode);
    if (!memberName) return null;
    members.unshift(memberName);
    currentNode = stripParenExpression(currentNode.object as EsTreeNode);
  }
  if (isNodeOfType(currentNode, "ThisExpression")) {
    const [domain, ...pathMembers] = members;
    if (domain !== "props" && domain !== "state") return null;
    return { domain, members: pathMembers, source: "current" };
  }
  if (!isNodeOfType(currentNode, "Identifier")) return null;
  const symbol = scopes.symbolFor(currentNode);
  const symbolId = symbol?.id;
  const previousSourcePath = symbolId === undefined ? undefined : previousSourcePaths.get(symbolId);
  if (previousSourcePath && allowCurrentPropDestructure) {
    const lifecycle = findEnclosingLifecycleFunction(currentNode);
    const program = findProgramRoot(currentNode);
    if (
      !symbol ||
      !lifecycle ||
      !isFunctionLike(lifecycle) ||
      lifecycle.params[0] !== symbol.bindingIdentifier ||
      !program ||
      !isSymbolReadOnly(symbol) ||
      symbol.references.some(({ identifier }) => isBindingAssignmentTarget(identifier)) ||
      !hasCompleteSymbolReferences(symbol, program, scopes)
    )
      return null;
  }
  if (!previousSourcePath && allowCurrentPropDestructure && symbol?.kind === "const") {
    const declaration = symbol.declarationNode;
    const property = symbol.bindingIdentifier.parent;
    const program = findProgramRoot(currentNode);
    if (
      isNodeOfType(declaration, "VariableDeclarator") &&
      declaration.init &&
      isNodeOfType(declaration.id, "ObjectPattern") &&
      isNodeOfType(property, "Property") &&
      property.parent === declaration.id &&
      property.value === symbol.bindingIdentifier &&
      !property.computed &&
      isNodeOfType(property.key, "Identifier") &&
      program &&
      findEnclosingLifecycleFunction(declaration) === findEnclosingLifecycleFunction(currentNode) &&
      isSymbolReadOnly(symbol) &&
      !symbol.references.some(({ identifier }) => isBindingAssignmentTarget(identifier)) &&
      hasCompleteSymbolReferences(symbol, program, scopes)
    ) {
      const initializer = stripParenExpression(declaration.init);
      if (
        isNodeOfType(initializer, "MemberExpression") &&
        !initializer.computed &&
        !initializer.optional &&
        isNodeOfType(initializer.object, "ThisExpression") &&
        getStaticMemberName(initializer) === "props"
      ) {
        return { domain: "props", members: [property.key.name, ...members], source: "current" };
      }
    }
  }
  return previousSourcePath
    ? {
        ...previousSourcePath,
        members: [...previousSourcePath.members, ...members],
      }
    : null;
};

const haveMatchingStateSourcePaths = (left: StateSourcePath, right: StateSourcePath): boolean =>
  left.domain === right.domain &&
  left.members.length === right.members.length &&
  left.members.every((member, index) => member === right.members[index]);

const collectConjunctiveStateSourceComparisons = (
  test: EsTreeNode,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  comparisons: StateSourceComparison[],
  scopes: ScopeAnalysis,
): void => {
  const expression = stripParenExpression(test);
  if (isNodeOfType(expression, "LogicalExpression") && expression.operator === "&&") {
    collectConjunctiveStateSourceComparisons(
      expression.left as EsTreeNode,
      previousSourcePaths,
      comparisons,
      scopes,
    );
    collectConjunctiveStateSourceComparisons(
      expression.right as EsTreeNode,
      previousSourcePaths,
      comparisons,
      scopes,
    );
    return;
  }
  if (
    !isNodeOfType(expression, "BinaryExpression") ||
    !EQUALITY_OPERATORS.has(expression.operator)
  ) {
    return;
  }
  const leftPath = getStateSourcePath(expression.left as EsTreeNode, previousSourcePaths, scopes);
  const rightPath = getStateSourcePath(expression.right as EsTreeNode, previousSourcePaths, scopes);
  if (Boolean(leftPath) === Boolean(rightPath)) return;
  const path = leftPath ?? rightPath;
  if (!path) return;
  comparisons.push({
    comparedValue: (leftPath ? expression.right : expression.left) as EsTreeNode,
    isDifference: DIFFERENCE_OPERATORS.has(expression.operator),
    path,
  });
};

const getStateSourceTruthiness = (
  term: EsTreeNode,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
): StateSourceTruthiness | null => {
  let expression = stripParenExpression(term);
  let isTruthy = true;
  while (isNodeOfType(expression, "UnaryExpression") && expression.operator === "!") {
    isTruthy = !isTruthy;
    expression = stripParenExpression(expression.argument as EsTreeNode);
  }
  const path = getStateSourcePath(expression, previousSourcePaths, scopes);
  return path ? { isTruthy, path } : null;
};

const areExpressionsBindingEquivalent = (
  firstExpression: EsTreeNode,
  secondExpression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean =>
  areExpressionsStructurallyEqual(firstExpression, secondExpression, {
    areIdentifiersEqual: (firstIdentifier, secondIdentifier) => {
      if (
        !isNodeOfType(firstIdentifier, "Identifier") ||
        !isNodeOfType(secondIdentifier, "Identifier")
      ) {
        return false;
      }
      const firstSymbol = scopes.symbolFor(firstIdentifier);
      const secondSymbol = scopes.symbolFor(secondIdentifier);
      return firstSymbol || secondSymbol
        ? firstSymbol?.id === secondSymbol?.id
        : firstIdentifier.name === secondIdentifier.name;
    },
  });

const isHistoricalToCurrentTransitionGuard = (
  terms: ReadonlyArray<EsTreeNode>,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
): boolean => {
  const comparisons: StateSourceComparison[] = [];
  const truthinessTests: StateSourceTruthiness[] = [];
  for (const term of terms) {
    collectConjunctiveStateSourceComparisons(term, previousSourcePaths, comparisons, scopes);
    const truthinessTest = getStateSourceTruthiness(term, previousSourcePaths, scopes);
    if (truthinessTest) truthinessTests.push(truthinessTest);
  }
  return (
    comparisons.some((comparison, index) =>
      comparisons
        .slice(index + 1)
        .some(
          (candidate) =>
            comparison.path.source !== candidate.path.source &&
            comparison.isDifference !== candidate.isDifference &&
            haveMatchingStateSourcePaths(comparison.path, candidate.path) &&
            areExpressionsBindingEquivalent(
              comparison.comparedValue,
              candidate.comparedValue,
              scopes,
            ),
        ),
    ) ||
    truthinessTests.some((truthinessTest, index) =>
      truthinessTests
        .slice(index + 1)
        .some(
          (candidate) =>
            truthinessTest.path.source !== candidate.path.source &&
            truthinessTest.isTruthy !== candidate.isTruthy &&
            haveMatchingStateSourcePaths(truthinessTest.path, candidate.path),
        ),
    )
  );
};

const isPreviousCurrentComparatorGuard = (
  test: EsTreeNode,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
  isTruthfulBranch: boolean,
  setStateCall: EsTreeNode,
): boolean => {
  let expression = stripParenExpression(test);
  let expectsTruthy = isTruthfulBranch;
  while (isNodeOfType(expression, "UnaryExpression") && expression.operator === "!") {
    expectsTruthy = !expectsTruthy;
    expression = stripParenExpression(expression.argument as EsTreeNode);
  }
  if (!isNodeOfType(expression, "CallExpression")) return false;
  const isArrayDifference = expectsTruthy && isLocalArrayDifferenceCall(expression, scopes);
  if (isArrayDifference) {
    let ancestor = setStateCall.parent;
    while (ancestor && !isLifecycleMethodFunction(ancestor)) {
      if (isFunctionLike(ancestor)) return false;
      ancestor = ancestor.parent;
    }
  }
  if (
    !isArrayDifference &&
    (expectsTruthy || !EQUALITY_COMPARATOR_NAME_PATTERN.test(getCalleeName(expression) ?? ""))
  )
    return false;
  const paths = (expression.arguments ?? [])
    .map((argument) => getStateSourcePath(argument, previousSourcePaths, scopes, isArrayDifference))
    .filter((path): path is StateSourcePath => Boolean(path));
  return paths.some((path, index) =>
    paths
      .slice(index + 1)
      .some(
        (candidate) =>
          path.domain === "props" &&
          (!isArrayDifference || path.members.length > 0) &&
          path.source !== candidate.source &&
          haveMatchingStateSourcePaths(path, candidate),
      ),
  );
};

const isEmptyRecordComparatorGuard = (
  test: EsTreeNode,
  setStateCall: EsTreeNode,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
  isTruthfulBranch: boolean,
): boolean => {
  let expression = stripParenExpression(test);
  let expectsEqual = isTruthfulBranch;
  while (isNodeOfType(expression, "UnaryExpression") && expression.operator === "!") {
    expectsEqual = !expectsEqual;
    expression = stripParenExpression(expression.argument);
  }
  if (
    expectsEqual ||
    !isNodeOfType(expression, "CallExpression") ||
    expression.arguments.length !== 2
  )
    return false;
  const [first, second] = expression.arguments;
  if (
    !first ||
    !second ||
    isNodeOfType(first, "SpreadElement") ||
    isNodeOfType(second, "SpreadElement")
  )
    return false;
  const firstPath = getStateSourcePath(first, previousSourcePaths, scopes);
  const secondPath = getStateSourcePath(second, previousSourcePaths, scopes);
  const fieldName = firstPath?.members[0];
  if (
    !firstPath ||
    !secondPath ||
    firstPath.domain !== "state" ||
    firstPath.source === secondPath.source ||
    firstPath.members.length !== 1 ||
    !fieldName ||
    !haveMatchingStateSourcePaths(firstPath, secondPath)
  )
    return false;
  const previousPropsPaths = new Map(
    [...previousSourcePaths].filter(([, path]) => path.domain === "props"),
  );
  return hasEmptyRecordComparatorConvergence({
    comparison: expression,
    fieldName,
    setStateCall,
    scopes,
    isPropsTransitionUpdate: (call) => {
      const owner = findEnclosingLifecycleFunction(call);
      let child = call;
      for (
        let ancestor = child.parent;
        ancestor && ancestor !== owner;
        ancestor = ancestor.parent
      ) {
        if (
          isNodeOfType(ancestor, "IfStatement") &&
          child === ancestor.consequent &&
          collectTruthfulGuardBranches(ancestor.test, scopes).every((branch) =>
            isHistoricalToCurrentTransitionGuard(branch.terms, previousPropsPaths, scopes),
          )
        )
          return true;
        child = ancestor;
      }
      return false;
    },
  });
};

const isUndefinedIdentifier = (node: EsTreeNode): boolean => {
  const unwrappedNode = stripParenExpression(node);
  return isNodeOfType(unwrappedNode, "Identifier") && unwrappedNode.name === "undefined";
};

const getThisFieldName = (node: EsTreeNode): string | null => {
  const unwrappedNode = stripParenExpression(node);
  if (
    !isNodeOfType(unwrappedNode, "MemberExpression") ||
    !isNodeOfType(stripParenExpression(unwrappedNode.object as EsTreeNode), "ThisExpression")
  ) {
    return null;
  }
  if (isNodeOfType(unwrappedNode.property, "PrivateIdentifier")) {
    return `#${unwrappedNode.property.name}`;
  }
  return getStaticPropertyKeyName(unwrappedNode, { allowComputedString: true });
};

const isDirectRefParameterValue = (
  node: EsTreeNode,
  parameterSymbolId: number,
  scopes: ScopeAnalysis,
): boolean => {
  const unwrappedNode = stripParenExpression(node);
  if (isNodeOfType(unwrappedNode, "Identifier")) {
    return scopes.symbolFor(unwrappedNode)?.id === parameterSymbolId;
  }
  if (!isNodeOfType(unwrappedNode, "LogicalExpression") || unwrappedNode.operator !== "??") {
    return false;
  }
  const left = stripParenExpression(unwrappedNode.left as EsTreeNode);
  return (
    isNodeOfType(left, "Identifier") &&
    scopes.symbolFor(left)?.id === parameterSymbolId &&
    isUndefinedIdentifier(unwrappedNode.right as EsTreeNode)
  );
};

const getCallbackRefAssignedFields = (
  callback: EsTreeNode,
  scopes: ScopeAnalysis,
  classNode: EsTreeNode | null = null,
  visitedHandlerNames: ReadonlySet<string> = new Set(),
): ReadonlySet<string> => {
  const parameters = (callback as { params?: EsTreeNode[] }).params ?? [];
  const firstParameter = parameters[0];
  if (!firstParameter) return new Set();
  const parameterIdentifier = isNodeOfType(firstParameter, "AssignmentPattern")
    ? firstParameter.left
    : firstParameter;
  if (!isNodeOfType(parameterIdentifier, "Identifier")) return new Set();
  const parameterSymbolId = scopes.symbolFor(parameterIdentifier)?.id;
  if (parameterSymbolId === undefined) return new Set();
  const body = (callback as { body?: EsTreeNode }).body;
  if (!body) return new Set();
  const receiverKinds = collectMutationReceiverKinds(callback);
  const thisAliasNames = new Set<string>();
  let didAddThisAlias = true;
  while (didAddThisAlias) {
    didAddThisAlias = false;
    walkAst(body, (node) => {
      if (
        node !== body &&
        ((FUNCTION_NODE_TYPES.has(node.type) && !isImmediatelyInvokedFunction(node)) ||
          CLASS_NODE_TYPES.has(node.type))
      ) {
        return false;
      }
      if (
        !isNodeOfType(node, "VariableDeclarator") ||
        !isNodeOfType(node.id, "Identifier") ||
        !node.init
      ) {
        return;
      }
      const initializer = stripParenExpression(node.init);
      if (
        !isNodeOfType(initializer, "ThisExpression") &&
        (!isNodeOfType(initializer, "Identifier") || !thisAliasNames.has(initializer.name))
      ) {
        return;
      }
      if (thisAliasNames.has(node.id.name)) return;
      thisAliasNames.add(node.id.name);
      didAddThisAlias = true;
    });
  }
  const isThisOrAlias = (node: EsTreeNode): boolean => {
    const candidate = stripParenExpression(node);
    return (
      isNodeOfType(candidate, "ThisExpression") ||
      (isNodeOfType(candidate, "Identifier") && thisAliasNames.has(candidate.name))
    );
  };
  const getThisOrAliasFieldName = (node: EsTreeNode): string | null => {
    const candidate = stripParenExpression(node);
    if (
      !isNodeOfType(candidate, "MemberExpression") ||
      !isThisOrAlias(candidate.object as EsTreeNode)
    ) {
      return null;
    }
    if (isNodeOfType(candidate.property, "PrivateIdentifier")) {
      return `#${candidate.property.name}`;
    }
    return getStaticPropertyKeyName(candidate, { allowComputedString: true });
  };
  const assignedFieldNames = new Set<string>();
  walkAst(body, (node) => {
    if (
      node !== body &&
      ((FUNCTION_NODE_TYPES.has(node.type) && !isImmediatelyInvokedFunction(node)) ||
        CLASS_NODE_TYPES.has(node.type))
    ) {
      return false;
    }
    const assignmentTarget =
      (isNodeOfType(node, "AssignmentExpression") && (node.left as EsTreeNode)) ||
      (isNodeOfType(node, "UpdateExpression") && (node.argument as EsTreeNode)) ||
      (isNodeOfType(node, "UnaryExpression") &&
        node.operator === "delete" &&
        (node.argument as EsTreeNode)) ||
      null;
    if (assignmentTarget) {
      const fieldName = getThisOrAliasFieldName(assignmentTarget);
      if (!fieldName) return;
      if (
        isNodeOfType(node, "AssignmentExpression") &&
        node.operator === "=" &&
        isDirectRefParameterValue(node.right as EsTreeNode, parameterSymbolId, scopes)
      ) {
        assignedFieldNames.add(fieldName);
        return;
      }
      assignedFieldNames.delete(fieldName);
      return;
    }
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = stripParenExpression(node.callee);
    if (!isNodeOfType(callee, "MemberExpression")) return;
    const handlerName = getStaticThisOrAliasFieldName(callee, thisAliasNames);
    const [forwardedValue] = node.arguments;
    if (
      classNode &&
      handlerName &&
      !visitedHandlerNames.has(handlerName) &&
      forwardedValue &&
      !isNodeOfType(forwardedValue, "SpreadElement") &&
      isDirectRefParameterValue(forwardedValue as EsTreeNode, parameterSymbolId, scopes)
    ) {
      const handler = getClassMemberCallback(classNode, handlerName);
      if (handler) {
        const nextVisitedHandlerNames = new Set([...visitedHandlerNames, handlerName]);
        for (const fieldName of getCallbackRefAssignedFields(
          handler,
          scopes,
          classNode,
          nextVisitedHandlerNames,
        )) {
          assignedFieldNames.add(fieldName);
        }
      }
      return;
    }
    const receiver = stripParenExpression(callee.object as EsTreeNode);
    if (!isNodeOfType(receiver, "Identifier")) return;
    const receiverKind = receiverKinds.get(receiver.name);
    if (!receiverKind) return;
    const methodName = getStaticPropertyKeyName(callee, { allowComputedString: true });
    const [target, propertyOrSource, assignedValue, ...remainingArguments] = node.arguments;
    if (!target || isNodeOfType(target, "SpreadElement") || !isThisOrAlias(target as EsTreeNode)) {
      return;
    }
    if (receiverKind === "object" && methodName === "assign") {
      for (const source of [propertyOrSource, assignedValue, ...remainingArguments]) {
        if (!source || isNodeOfType(source, "SpreadElement")) continue;
        const objectExpression = stripParenExpression(source as EsTreeNode);
        if (!isNodeOfType(objectExpression, "ObjectExpression")) continue;
        for (const property of objectExpression.properties) {
          if (!isNodeOfType(property, "Property")) continue;
          const propertyName = getStaticPropertyKeyName(property, { allowComputedString: true });
          if (!propertyName) continue;
          if (isDirectRefParameterValue(property.value as EsTreeNode, parameterSymbolId, scopes)) {
            assignedFieldNames.add(propertyName);
          } else {
            assignedFieldNames.delete(propertyName);
          }
        }
      }
      return;
    }
    if (
      receiverKind === "reflect" &&
      methodName === "set" &&
      propertyOrSource &&
      !isNodeOfType(propertyOrSource, "SpreadElement")
    ) {
      const propertyNameNode = stripParenExpression(propertyOrSource as EsTreeNode);
      const propertyName =
        isNodeOfType(propertyNameNode, "Literal") && typeof propertyNameNode.value === "string"
          ? propertyNameNode.value
          : null;
      if (!propertyName || !assignedValue || isNodeOfType(assignedValue, "SpreadElement")) return;
      if (isDirectRefParameterValue(assignedValue as EsTreeNode, parameterSymbolId, scopes)) {
        assignedFieldNames.add(propertyName);
      } else {
        assignedFieldNames.delete(propertyName);
      }
    }
  });
  return assignedFieldNames;
};

const getClassMemberCallback = (classNode: EsTreeNode, memberName: string): EsTreeNode | null => {
  const classBody = (classNode as { body?: { body?: EsTreeNode[] } }).body?.body ?? [];
  for (const member of classBody) {
    if (!isNodeOfType(member, "MethodDefinition") && !isNodeOfType(member, "PropertyDefinition")) {
      continue;
    }
    if (member.static === true) continue;
    const key = member.key as EsTreeNode;
    const keyName = getMemberIdentity(key);
    if (keyName !== memberName) continue;
    const value = member.value as EsTreeNode | null | undefined;
    return value && FUNCTION_NODE_TYPES.has(value.type) ? value : null;
  }
  return null;
};

const collectCallbackRefFieldsFromExpression = (
  expression: EsTreeNode,
  classNode: EsTreeNode,
  fieldNames: Set<string>,
  scopes: ScopeAnalysis,
): void => {
  const unwrappedExpression = stripParenExpression(expression);
  if (FUNCTION_NODE_TYPES.has(unwrappedExpression.type)) {
    for (const fieldName of getCallbackRefAssignedFields(unwrappedExpression, scopes, classNode)) {
      fieldNames.add(fieldName);
    }
    return;
  }
  const handlerName = getThisFieldName(unwrappedExpression);
  if (handlerName) {
    const callback = getClassMemberCallback(classNode, handlerName);
    if (callback) {
      for (const fieldName of getCallbackRefAssignedFields(callback, scopes, classNode)) {
        fieldNames.add(fieldName);
      }
    }
    return;
  }
  if (isNodeOfType(unwrappedExpression, "ConditionalExpression")) {
    collectCallbackRefFieldsFromExpression(
      unwrappedExpression.consequent as EsTreeNode,
      classNode,
      fieldNames,
      scopes,
    );
    collectCallbackRefFieldsFromExpression(
      unwrappedExpression.alternate as EsTreeNode,
      classNode,
      fieldNames,
      scopes,
    );
    return;
  }
  if (isNodeOfType(unwrappedExpression, "LogicalExpression")) {
    if (unwrappedExpression.operator !== "&&") {
      collectCallbackRefFieldsFromExpression(
        unwrappedExpression.left as EsTreeNode,
        classNode,
        fieldNames,
        scopes,
      );
    }
    collectCallbackRefFieldsFromExpression(
      unwrappedExpression.right as EsTreeNode,
      classNode,
      fieldNames,
      scopes,
    );
  }
};

export const getCallbackRefFieldNames = (
  classNode: EsTreeNode | null,
  scopes: ScopeAnalysis,
): ReadonlySet<string> => {
  if (!classNode) return new Set();
  const cachedFieldNames = callbackRefFieldNamesByClass.get(classNode);
  if (cachedFieldNames) return cachedFieldNames;
  const fieldNames = new Set<string>();
  const classBody = (classNode as { body?: EsTreeNode }).body;
  if (classBody) {
    walkAst(classBody, (node) => {
      if (node !== classBody && CLASS_NODE_TYPES.has(node.type)) return false;
      if (
        !isNodeOfType(node, "JSXAttribute") ||
        !isNodeOfType(node.name, "JSXIdentifier") ||
        node.name.name !== "ref" ||
        !node.value ||
        !isNodeOfType(node.value, "JSXExpressionContainer") ||
        !node.value.expression
      ) {
        return;
      }
      collectCallbackRefFieldsFromExpression(
        node.value.expression as EsTreeNode,
        classNode,
        fieldNames,
        scopes,
      );
    });
  }
  callbackRefFieldNamesByClass.set(classNode, fieldNames);
  return fieldNames;
};

const collectLifecycleWrittenFieldNames = (lifecycleFunction: EsTreeNode): ReadonlySet<string> => {
  const fieldNames = new Set<string>();
  const body = (lifecycleFunction as { body?: EsTreeNode }).body;
  if (!body) return fieldNames;
  walkAst(body, (node) => {
    if (FUNCTION_NODE_TYPES.has(node.type) && !isImmediatelyInvokedFunction(node)) return false;
    const target =
      (isNodeOfType(node, "AssignmentExpression") && (node.left as EsTreeNode)) ||
      (isNodeOfType(node, "UpdateExpression") && (node.argument as EsTreeNode)) ||
      null;
    if (!target) return;
    const fieldName = getThisFieldName(target);
    if (fieldName) fieldNames.add(fieldName);
  });
  return fieldNames;
};

const getThisStateFieldName = (node: EsTreeNode): string | null => {
  const unwrappedNode = stripParenExpression(node);
  if (!isNodeOfType(unwrappedNode, "MemberExpression")) return null;
  const object = stripParenExpression(unwrappedNode.object as EsTreeNode);
  if (
    !isNodeOfType(object, "MemberExpression") ||
    !isNodeOfType(stripParenExpression(object.object as EsTreeNode), "ThisExpression") ||
    getStaticMemberName(object) !== "state"
  ) {
    return null;
  }
  return getStaticMemberName(unwrappedNode);
};

const collectLocalInitializers = (lifecycleFunction: EsTreeNode): Map<string, EsTreeNode> => {
  const initializers = new Map<string, EsTreeNode>();
  const body = (lifecycleFunction as { body?: EsTreeNode }).body;
  if (!body) return initializers;
  walkAst(body, (node) => {
    if (FUNCTION_NODE_TYPES.has(node.type) && !isImmediatelyInvokedFunction(node)) return false;
    if (
      isNodeOfType(node, "VariableDeclarator") &&
      isNodeOfType(node.id, "Identifier") &&
      node.init
    ) {
      initializers.set(node.id.name, node.init as EsTreeNode);
    }
  });
  return initializers;
};

const derivesFromPostMountValue = (
  node: EsTreeNode,
  localInitializers: ReadonlyMap<string, EsTreeNode>,
  callbackRefFieldNames: ReadonlySet<string>,
  visitedNames: ReadonlySet<string> = new Set(),
): boolean => {
  if (readsPostMountValue(node)) return true;
  const fieldName = getThisFieldName(node);
  if (fieldName && callbackRefFieldNames.has(fieldName)) return true;
  const referencedNames = new Set<string>();
  collectReferenceIdentifierNames(node, referencedNames);
  for (const referencedName of referencedNames) {
    if (visitedNames.has(referencedName)) continue;
    const initializer = localInitializers.get(referencedName);
    if (!initializer) continue;
    const nextVisitedNames = new Set([...visitedNames, referencedName]);
    if (
      derivesFromPostMountValue(
        initializer,
        localInitializers,
        callbackRefFieldNames,
        nextVisitedNames,
      )
    ) {
      return true;
    }
  }
  return false;
};

const getSetStateFieldValue = (setStateCall: EsTreeNode, fieldName: string): EsTreeNode | null => {
  if (!isNodeOfType(setStateCall, "CallExpression")) return null;
  const argument = setStateCall.arguments?.[0];
  if (!argument || !isNodeOfType(argument, "ObjectExpression")) return null;
  for (const property of argument.properties ?? []) {
    if (!isNodeOfType(property, "Property") || property.computed === true) continue;
    const propertyName =
      (isNodeOfType(property.key, "Identifier") && property.key.name) ||
      (isNodeOfType(property.key, "Literal") &&
        typeof property.key.value === "string" &&
        property.key.value) ||
      null;
    if (propertyName === fieldName) return property.value as EsTreeNode;
  }
  return null;
};

const setStatePreservesSourcePath = (
  setStateCall: EsTreeNode,
  sourcePath: StateSourcePath,
): boolean => {
  if (sourcePath.domain !== "state") return true;
  const [sourceFieldName] = sourcePath.members;
  if (!sourceFieldName || !isNodeOfType(setStateCall, "CallExpression")) return false;
  const argument = setStateCall.arguments?.[0];
  if (!argument || !isNodeOfType(argument, "ObjectExpression")) return false;
  for (const property of argument.properties ?? []) {
    if (!isNodeOfType(property, "Property") || property.computed === true) return false;
    const propertyName =
      (isNodeOfType(property.key, "Identifier") && property.key.name) ||
      (isNodeOfType(property.key, "Literal") &&
        typeof property.key.value === "string" &&
        property.key.value) ||
      null;
    if (propertyName === sourceFieldName) return false;
  }
  return true;
};

const isStableConvergenceValue = (
  value: EsTreeNode,
  scopes: ScopeAnalysis,
  localInitializers: ReadonlyMap<string, EsTreeNode>,
  callbackRefFieldNames: ReadonlySet<string>,
  setStateCall?: EsTreeNode,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
  allowsClosedClassProducer = true,
): boolean => {
  const unwrappedValue = stripParenExpression(value);
  const sourcePath = getStateSourcePath(unwrappedValue, NO_PREVIOUS_SOURCE_PATHS, scopes);
  if (
    isUndefinedIdentifier(unwrappedValue) ||
    isNodeOfType(unwrappedValue, "Literal") ||
    (sourcePath !== null &&
      (!setStateCall || setStatePreservesSourcePath(setStateCall, sourcePath))) ||
    derivesFromPostMountValue(unwrappedValue, localInitializers, callbackRefFieldNames) ||
    (allowsClosedClassProducer &&
      setStateCall !== undefined &&
      isClassPostMountProducer({
        call: unwrappedValue,
        setStateCall,
        scopes,
        callbackRefFields: callbackRefFieldNames,
      }))
  ) {
    return true;
  }
  if (
    allowsClosedClassProducer &&
    setStateCall &&
    isClosedClassPrimitiveProducer({
      call: unwrappedValue,
      setStateCall,
      scopes,
      resolveClassMember: getClassMemberCallback,
    })
  )
    return true;
  if (!isNodeOfType(unwrappedValue, "Identifier")) return false;
  const symbol = scopes.symbolFor(unwrappedValue);
  if (
    symbol?.kind !== "const" ||
    !symbol.initializer ||
    visitedSymbolIds.has(symbol.id) ||
    symbol.references.some((reference) => reference.flag !== "read")
  ) {
    return false;
  }
  return isStableConvergenceValue(
    symbol.initializer,
    scopes,
    localInitializers,
    callbackRefFieldNames,
    setStateCall,
    new Set([...visitedSymbolIds, symbol.id]),
    allowsClosedClassProducer && getDirectConstInitializer(symbol) === symbol.initializer,
  );
};

const isConvergentExactGuard = (
  test: EsTreeNode,
  setStateCall: EsTreeNode,
  isTruthfulBranch: boolean,
  scopes: ScopeAnalysis,
  localInitializers: ReadonlyMap<string, EsTreeNode>,
  callbackRefFieldNames: ReadonlySet<string>,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
): boolean => {
  const expression = stripParenExpression(test);
  if (isNodeOfType(expression, "UnaryExpression") && expression.operator === "!") {
    return isConvergentExactGuard(
      expression.argument as EsTreeNode,
      setStateCall,
      !isTruthfulBranch,
      scopes,
      localInitializers,
      callbackRefFieldNames,
      visitedSymbolIds,
    );
  }
  if (isNodeOfType(expression, "Identifier")) {
    const symbol = scopes.symbolFor(expression);
    if (
      symbol?.kind === "const" &&
      symbol.initializer &&
      !visitedSymbolIds.has(symbol.id) &&
      !symbol.references.some((reference) => reference.flag !== "read")
    ) {
      return isConvergentExactGuard(
        symbol.initializer,
        setStateCall,
        isTruthfulBranch,
        scopes,
        localInitializers,
        callbackRefFieldNames,
        new Set([...visitedSymbolIds, symbol.id]),
      );
    }
  }
  if (isNodeOfType(expression, "LogicalExpression")) {
    if (expression.operator !== "&&" && expression.operator !== "||") return false;
    const leftIsConvergent = isConvergentExactGuard(
      expression.left as EsTreeNode,
      setStateCall,
      isTruthfulBranch,
      scopes,
      localInitializers,
      callbackRefFieldNames,
      visitedSymbolIds,
    );
    const rightIsConvergent = isConvergentExactGuard(
      expression.right as EsTreeNode,
      setStateCall,
      isTruthfulBranch,
      scopes,
      localInitializers,
      callbackRefFieldNames,
      visitedSymbolIds,
    );
    const requiresEveryBranch =
      (isTruthfulBranch && expression.operator === "||") ||
      (!isTruthfulBranch && expression.operator === "&&");
    return requiresEveryBranch
      ? leftIsConvergent && rightIsConvergent
      : leftIsConvergent || rightIsConvergent;
  }
  if (
    !isNodeOfType(expression, "BinaryExpression") ||
    !(isTruthfulBranch
      ? DIFFERENCE_OPERATORS.has(expression.operator)
      : EQUALITY_OPERATORS.has(expression.operator) &&
        !DIFFERENCE_OPERATORS.has(expression.operator))
  ) {
    return false;
  }
  const leftFieldName = getThisStateFieldName(expression.left as EsTreeNode);
  const rightFieldName = getThisStateFieldName(expression.right as EsTreeNode);
  const matchesConvergentAssignment = (
    fieldName: string | null,
    comparedValue: EsTreeNode,
  ): boolean => {
    if (!fieldName) return false;
    const assignedValue = getSetStateFieldValue(setStateCall, fieldName);
    return (
      assignedValue !== null &&
      areExpressionsBindingEquivalent(comparedValue, assignedValue, scopes) &&
      isStableConvergenceValue(
        comparedValue,
        scopes,
        localInitializers,
        callbackRefFieldNames,
        setStateCall,
      )
    );
  };
  return (
    matchesConvergentAssignment(leftFieldName, expression.right as EsTreeNode) ||
    matchesConvergentAssignment(rightFieldName, expression.left as EsTreeNode)
  );
};

const collectTruthfulGuardBranches = (
  test: EsTreeNode,
  scopes: ScopeAnalysis,
  visitedSymbolIds: ReadonlySet<number> = new Set(),
): GuardBranch[] => {
  const expression = stripParenExpression(test);
  if (isNodeOfType(expression, "Identifier")) {
    const symbol = scopes.symbolFor(expression);
    if (
      symbol?.kind === "const" &&
      symbol.initializer &&
      !visitedSymbolIds.has(symbol.id) &&
      !symbol.references.some((reference) => reference.flag !== "read")
    ) {
      return collectTruthfulGuardBranches(
        symbol.initializer,
        scopes,
        new Set([...visitedSymbolIds, symbol.id]),
      );
    }
  }
  if (!isNodeOfType(expression, "LogicalExpression")) return [{ terms: [expression] }];
  if (expression.operator === "||") {
    return [
      ...collectTruthfulGuardBranches(expression.left as EsTreeNode, scopes, visitedSymbolIds),
      ...collectTruthfulGuardBranches(expression.right as EsTreeNode, scopes, visitedSymbolIds),
    ];
  }
  if (expression.operator !== "&&") return [{ terms: [expression] }];
  const leftBranches = collectTruthfulGuardBranches(
    expression.left as EsTreeNode,
    scopes,
    visitedSymbolIds,
  );
  const rightBranches = collectTruthfulGuardBranches(
    expression.right as EsTreeNode,
    scopes,
    visitedSymbolIds,
  );
  return leftBranches.flatMap((leftBranch) =>
    rightBranches.map((rightBranch) => ({
      terms: [...leftBranch.terms, ...rightBranch.terms],
    })),
  );
};

const getExpressionTruthiness = (term: EsTreeNode): ExpressionTruthiness => {
  let expression = stripParenExpression(term);
  let isTruthy = true;
  while (isNodeOfType(expression, "UnaryExpression") && expression.operator === "!") {
    isTruthy = !isTruthy;
    expression = stripParenExpression(expression.argument as EsTreeNode);
  }
  return { expression, isTruthy };
};

const isConvergentTruthinessGuard = (
  terms: ReadonlyArray<EsTreeNode>,
  setStateCall: EsTreeNode,
  scopes: ScopeAnalysis,
  localInitializers: ReadonlyMap<string, EsTreeNode>,
  callbackRefFieldNames: ReadonlySet<string>,
): boolean => {
  const truthinessTests = terms.map(getExpressionTruthiness);
  return truthinessTests.some((stateTest, stateTestIndex) => {
    const fieldName = getThisStateFieldName(stateTest.expression);
    if (!fieldName) return false;
    const assignedValue = getSetStateFieldValue(setStateCall, fieldName);
    if (!assignedValue) return false;
    return truthinessTests.some(
      (valueTest, valueTestIndex) =>
        stateTestIndex !== valueTestIndex &&
        stateTest.isTruthy !== valueTest.isTruthy &&
        areExpressionsBindingEquivalent(valueTest.expression, assignedValue, scopes) &&
        isStableConvergenceValue(
          valueTest.expression,
          scopes,
          localInitializers,
          callbackRefFieldNames,
          setStateCall,
        ),
    );
  });
};

const isConvergentUndefinedClearGuard = (
  terms: ReadonlyArray<EsTreeNode>,
  setStateCall: EsTreeNode,
): boolean => {
  if (!isNodeOfType(setStateCall, "CallExpression")) return false;
  const argument = setStateCall.arguments?.[0];
  if (!argument || !isNodeOfType(argument, "ObjectExpression")) return false;
  for (const property of argument.properties ?? []) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed === true ||
      !isUndefinedIdentifier(property.value as EsTreeNode)
    ) {
      continue;
    }
    const fieldName =
      (isNodeOfType(property.key, "Identifier") && property.key.name) ||
      (isNodeOfType(property.key, "Literal") &&
        typeof property.key.value === "string" &&
        property.key.value) ||
      null;
    if (
      fieldName &&
      terms.some((term) => getThisStateFieldName(stripParenExpression(term)) === fieldName)
    ) {
      return true;
    }
  }
  return false;
};

const isDiffGuardTest = (
  test: EsTreeNode,
  paramNames: ReadonlySet<string>,
  derivedNames: ReadonlySet<string>,
  isTruthfulBranch: boolean,
): boolean => {
  const expression = stripParenExpression(test);
  if (isNodeOfType(expression, "LogicalExpression")) {
    if (expression.operator !== "&&" && expression.operator !== "||") return false;
    const leftIsDiffGuard = isDiffGuardTest(
      expression.left as EsTreeNode,
      paramNames,
      derivedNames,
      isTruthfulBranch,
    );
    const rightIsDiffGuard = isDiffGuardTest(
      expression.right as EsTreeNode,
      paramNames,
      derivedNames,
      isTruthfulBranch,
    );
    const requiresEveryBranch =
      (isTruthfulBranch && expression.operator === "||") ||
      (!isTruthfulBranch && expression.operator === "&&");
    return requiresEveryBranch
      ? leftIsDiffGuard && rightIsDiffGuard
      : leftIsDiffGuard || rightIsDiffGuard;
  }
  if (
    !isNodeOfType(expression, "BinaryExpression") ||
    !(isTruthfulBranch
      ? DIFFERENCE_OPERATORS.has(expression.operator)
      : EQUALITY_OPERATORS.has(expression.operator) &&
        !DIFFERENCE_OPERATORS.has(expression.operator))
  ) {
    return false;
  }
  return (
    isStatefulOperand(expression.left as EsTreeNode, paramNames, derivedNames) &&
    isStatefulOperand(expression.right as EsTreeNode, paramNames, derivedNames) &&
    (referencesAnyName(expression.left, paramNames) ||
      referencesAnyName(expression.right, paramNames) ||
      referencesAnyName(expression.left, derivedNames) ||
      referencesAnyName(expression.right, derivedNames))
  );
};

const isTruthfulGuardTest = (
  test: EsTreeNode,
  setStateCall: EsTreeNode,
  paramNames: ReadonlySet<string>,
  derivedNames: ReadonlySet<string>,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
  localInitializers: ReadonlyMap<string, EsTreeNode>,
  callbackRefFieldNames: ReadonlySet<string>,
): boolean =>
  collectTruthfulGuardBranches(test, scopes).every(
    (branch) =>
      branch.terms.some((term) => isDiffGuardTest(term, paramNames, derivedNames, true)) ||
      branch.terms.some((term) =>
        isPreviousCurrentComparatorGuard(term, previousSourcePaths, scopes, true, setStateCall),
      ) ||
      branch.terms.some((term) =>
        isEmptyRecordComparatorGuard(term, setStateCall, previousSourcePaths, scopes, true),
      ) ||
      isHistoricalToCurrentTransitionGuard(branch.terms, previousSourcePaths, scopes) ||
      branch.terms.some((term) =>
        isConvergentExactGuard(
          term,
          setStateCall,
          true,
          scopes,
          localInitializers,
          callbackRefFieldNames,
        ),
      ) ||
      isConvergentTruthinessGuard(
        branch.terms,
        setStateCall,
        scopes,
        localInitializers,
        callbackRefFieldNames,
      ) ||
      isConvergentUndefinedClearGuard(branch.terms, setStateCall),
  );

const isHistoricalTransitionAcrossPathConditions = (
  conditions: ReadonlyArray<GuardPathCondition>,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
): boolean => {
  const truthinessTests = conditions
    .map((condition) => {
      const truthinessTest = getStateSourceTruthiness(condition.test, previousSourcePaths, scopes);
      return truthinessTest
        ? {
            ...truthinessTest,
            isTruthy: condition.isTruthful ? truthinessTest.isTruthy : !truthinessTest.isTruthy,
          }
        : null;
    })
    .filter((truthinessTest): truthinessTest is StateSourceTruthiness => Boolean(truthinessTest));
  return truthinessTests.some((truthinessTest, index) =>
    truthinessTests
      .slice(index + 1)
      .some(
        (candidate) =>
          truthinessTest.path.source !== candidate.path.source &&
          truthinessTest.isTruthy !== candidate.isTruthy &&
          haveMatchingStateSourcePaths(truthinessTest.path, candidate.path),
      ),
  );
};

const isPrecededByPropsEqualityReturn = (
  setStateCall: EsTreeNode,
  lifecycleFunction: EsTreeNode,
  previousPropsParameter: EsTreeNode | undefined,
  previousSourcePaths: ReadonlyMap<number, StateSourcePath>,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isFunctionLike(lifecycleFunction)) return false;
  const body = lifecycleFunction.body;
  const statement = setStateCall.parent;
  if (
    !isNodeOfType(body, "BlockStatement") ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    stripParenExpression(statement.expression) !== setStateCall ||
    statement.parent !== body ||
    !isNodeOfType(previousPropsParameter, "Identifier") ||
    lifecycleFunction.async === true ||
    (!isNodeOfType(lifecycleFunction, "ArrowFunctionExpression") &&
      lifecycleFunction.generator === true)
  ) {
    return false;
  }
  const statementIndex = body.body.findIndex((candidate) => candidate === statement);
  const precedingStatement = body.body[statementIndex - PRECEDING_STATEMENT_OFFSET];
  if (!isNodeOfType(precedingStatement, "IfStatement") || precedingStatement.alternate)
    return false;
  const consequent = precedingStatement.consequent;
  const exit =
    isNodeOfType(consequent, "BlockStatement") &&
    consequent.body.length === BARE_RETURN_BLOCK_STATEMENT_COUNT
      ? consequent.body[0]
      : consequent;
  if (!isNodeOfType(exit, "ReturnStatement") || exit.argument) return false;
  const test = stripParenExpression(precedingStatement.test);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return false;
  const left = getStateSourcePath(test.left, previousSourcePaths, scopes);
  const right = getStateSourcePath(test.right, previousSourcePaths, scopes);
  if (
    !left ||
    !right ||
    left.domain !== "props" ||
    right.domain !== "props" ||
    left.source === right.source ||
    left.members.length !== DIRECT_PROP_PATH_MEMBER_COUNT ||
    !haveMatchingStateSourcePaths(left, right)
  ) {
    return false;
  }
  const previousPropsSymbol = scopes.symbolFor(previousPropsParameter);
  if (
    !previousPropsSymbol ||
    previousPropsSymbol.references.some(
      (reference) => reference.flag !== "read" || isBindingAssignmentTarget(reference.identifier),
    )
  )
    return false;
  const classNode = findEnclosingClass(lifecycleFunction);
  const superClass = classNode?.superClass ? stripParenExpression(classNode.superClass) : null;
  const provider = isNodeOfType(superClass, "Identifier") ? scopes.symbolFor(superClass) : null;
  const importDeclaration = provider ? getImportDeclarationForSymbol(provider) : null;
  const importedName = provider ? getImportedName(provider.declarationNode) : null;
  if (
    !isNodeOfType(classNode, "ClassDeclaration") ||
    !classNode.id ||
    !provider ||
    !importDeclaration ||
    importDeclaration.source.value !== "react" ||
    importDeclaration.importKind === "type" ||
    !isNodeOfType(provider.declarationNode, "ImportSpecifier") ||
    provider.declarationNode.importKind === "type" ||
    (importedName !== "Component" && importedName !== "PureComponent") ||
    provider.references.some(
      (reference) =>
        reference.flag !== "read" ||
        isBindingAssignmentTarget(reference.identifier) ||
        (!isNodeOfType(reference.identifier.parent, "ClassDeclaration") &&
          !isNodeOfType(reference.identifier.parent, "ClassExpression")) ||
        reference.identifier.parent.superClass !== reference.identifier,
    ) ||
    hasReactDefaultProviderMutation(importedName, scopes)
  ) {
    return false;
  }
  let hasSourceMutation = false;
  const classSymbols = getEquivalentSymbols(classNode.id, scopes);
  const classSymbolIds = new Set(classSymbols.map((symbol) => symbol.id));
  for (const classSymbol of classSymbols) {
    if (
      classSymbol.references.some((reference) => {
        if (reference.flag !== "read" || isBindingAssignmentTarget(reference.identifier))
          return true;
        const referenceRoot = findTransparentExpressionRoot(reference.identifier);
        const parent = referenceRoot.parent;
        if (isNodeOfType(parent, "VariableDeclarator") && parent.init === referenceRoot) {
          const alias = isNodeOfType(parent.id, "Identifier") ? scopes.symbolFor(parent.id) : null;
          return (
            !isNodeOfType(parent.parent, "VariableDeclaration") ||
            parent.parent.kind !== "const" ||
            !alias ||
            alias.references.some(
              (aliasReference) =>
                aliasReference.flag !== "read" ||
                isBindingAssignmentTarget(aliasReference.identifier),
            )
          );
        }
        return (
          isNodeOfType(parent, "AssignmentExpression") ||
          isNodeOfType(parent, "Property") ||
          isNodeOfType(parent, "ArrayExpression") ||
          isNodeOfType(parent, "ReturnStatement") ||
          isNodeOfType(parent, "ArrowFunctionExpression")
        );
      })
    )
      return false;
  }
  for (const siblingProvider of scopes.rootScope.symbols) {
    if (
      getImportedName(siblingProvider.declarationNode) !== importedName ||
      getImportDeclarationForSymbol(siblingProvider)?.source.value !== "react"
    )
      continue;
    if (
      siblingProvider.references.some(
        (reference) =>
          (!isNodeOfType(reference.identifier.parent, "ClassDeclaration") &&
            !isNodeOfType(reference.identifier.parent, "ClassExpression")) ||
          reference.identifier.parent.superClass !== reference.identifier,
      )
    )
      return false;
  }
  walkAst(scopes.rootScope.node, (node) => {
    if (hasSourceMutation) return false;
    if (getGlobalRequireModuleSource(node, scopes) === "react") hasSourceMutation = true;
    if (
      isProvenGlobalNamespaceReference(node, "eval", scopes) ||
      isProvenGlobalNamespaceReference(node, "Function", scopes)
    )
      hasSourceMutation = true;
    if (isNodeOfType(node, "MemberExpression")) {
      const rootIdentifier = getRootIdentifier(node);
      const rootSymbol = rootIdentifier ? scopes.symbolFor(rootIdentifier) : null;
      if (rootSymbol && classSymbolIds.has(rootSymbol.id)) {
        hasSourceMutation = true;
      }
      if (isNodeOfType(node.object, "Identifier")) {
        const namespace = scopes.symbolFor(node.object);
        const namespaceImport = namespace ? getImportDeclarationForSymbol(namespace) : null;
        if (
          (namespaceImport?.source.value === "react" ||
            isReactNamespaceImport(node.object, scopes)) &&
          getStaticMemberName(node) === importedName &&
          !(
            (isNodeOfType(node.parent, "ClassDeclaration") ||
              isNodeOfType(node.parent, "ClassExpression")) &&
            node.parent.superClass === node
          )
        ) {
          hasSourceMutation = true;
        }
      }
    }
    if (findEnclosingClass(node) !== classNode) return;
    if (isNodeOfType(node, "ThisExpression")) {
      const parent = node.parent;
      const boundReceiver =
        isNodeOfType(parent, "CallExpression") && isNodeOfType(parent.callee, "MemberExpression")
          ? stripParenExpression(parent.callee.object)
          : null;
      if (
        !(isNodeOfType(parent, "MemberExpression") && parent.object === node) &&
        !(
          isNodeOfType(parent, "CallExpression") &&
          isNodeOfType(parent.callee, "MemberExpression") &&
          getStaticMemberName(parent.callee) === "bind" &&
          isNodeOfType(boundReceiver, "MemberExpression") &&
          isNodeOfType(boundReceiver.object, "ThisExpression") &&
          classNode.body.body.some(
            (member) =>
              isNodeOfType(member, "MethodDefinition") &&
              !member.static &&
              member.kind === "method" &&
              getStaticPropertyKeyName(member, { allowComputedString: true }) ===
                getStaticMemberName(boundReceiver),
          )
        )
      )
        hasSourceMutation = true;
    }
    if (
      (isNodeOfType(node, "MethodDefinition") || isNodeOfType(node, "PropertyDefinition")) &&
      node.parent === classNode.body
    ) {
      const classMemberName = getStaticPropertyKeyName(node, { allowComputedString: true });
      if (
        classMemberName === null ||
        classMemberName === "setState" ||
        classMemberName === "props" ||
        (classMemberName === "componentDidUpdate" && node.value !== lifecycleFunction)
      )
        hasSourceMutation = true;
    }
    if (isNodeOfType(node, "VariableDeclarator") && node.init) {
      const initializer = stripParenExpression(node.init);
      if (
        isNodeOfType(initializer, "MemberExpression") &&
        isNodeOfType(stripParenExpression(initializer.object), "ThisExpression") &&
        getStaticMemberName(initializer) === "props"
      )
        hasSourceMutation = true;
    }
    if (!isNodeOfType(node, "MemberExpression") || !isMemberMutationTarget(node)) return;
    let receiver: EsTreeNode = node;
    while (isNodeOfType(receiver, "MemberExpression"))
      receiver = stripParenExpression(receiver.object);
    if (
      isNodeOfType(receiver, "Identifier") &&
      scopes.symbolFor(receiver)?.id === previousPropsSymbol.id
    ) {
      hasSourceMutation = true;
    }
    if (isNodeOfType(receiver, "ThisExpression")) {
      let field: EsTreeNode = node;
      while (
        isNodeOfType(field, "MemberExpression") &&
        !isNodeOfType(stripParenExpression(field.object), "ThisExpression")
      ) {
        field = stripParenExpression(field.object);
      }
      const fieldName = getStaticMemberName(field);
      if (
        fieldName === "props" ||
        fieldName === "setState" ||
        fieldName === "componentDidUpdate" ||
        fieldName === null
      )
        hasSourceMutation = true;
    }
  });
  return !hasSourceMutation;
};

const isInsideDiffGuard = (setStateCall: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const lifecycleFunction = findEnclosingLifecycleFunction(setStateCall);
  if (!lifecycleFunction) return false;
  const paramNames = new Set<string>();
  const parameters = (lifecycleFunction as { params?: EsTreeNode[] }).params ?? [];
  for (const param of parameters) {
    collectPatternNames(param, paramNames);
  }
  const previousSourcePaths = new Map<number, StateSourcePath>();
  const [previousPropsParameter, previousStateParameter] = parameters;
  collectPreviousSourcePaths(previousPropsParameter, "props", [], previousSourcePaths, scopes);
  collectPreviousSourcePaths(previousStateParameter, "state", [], previousSourcePaths, scopes);
  if (
    isPrecededByPropsEqualityReturn(
      setStateCall,
      lifecycleFunction,
      previousPropsParameter,
      previousSourcePaths,
      scopes,
    )
  )
    return true;
  const derivedNames = collectDiffSourceLocalNames(lifecycleFunction, paramNames);
  const localInitializers = collectLocalInitializers(lifecycleFunction);
  const lifecycleWrittenFieldNames = collectLifecycleWrittenFieldNames(lifecycleFunction);
  const callbackRefFieldNames = new Set(
    [...getCallbackRefFieldNames(findEnclosingClass(lifecycleFunction), scopes)].filter(
      (fieldName) => !lifecycleWrittenFieldNames.has(fieldName),
    ),
  );

  let child: EsTreeNode = setStateCall;
  let ancestor: EsTreeNode | null | undefined = setStateCall.parent;
  const pathConditions: GuardPathCondition[] = [];
  while (ancestor && ancestor !== lifecycleFunction) {
    let guardTest: EsTreeNode | null = null;
    let isTruthfulBranch = true;
    if (isNodeOfType(ancestor, "IfStatement")) {
      if (child === ancestor.consequent) {
        guardTest = ancestor.test as EsTreeNode;
      } else if (child === ancestor.alternate) {
        guardTest = ancestor.test as EsTreeNode;
        isTruthfulBranch = false;
      }
    } else if (isNodeOfType(ancestor, "ConditionalExpression")) {
      if (child === ancestor.consequent) {
        guardTest = ancestor.test as EsTreeNode;
      } else if (child === ancestor.alternate) {
        guardTest = ancestor.test as EsTreeNode;
        isTruthfulBranch = false;
      }
    } else if (
      isNodeOfType(ancestor, "LogicalExpression") &&
      ancestor.operator === "&&" &&
      child === ancestor.right
    ) {
      guardTest = ancestor.left as EsTreeNode;
    }
    if (guardTest) {
      pathConditions.push({ isTruthful: isTruthfulBranch, test: guardTest });
    }
    if (
      guardTest &&
      (isTruthfulBranch
        ? isTruthfulGuardTest(
            guardTest,
            setStateCall,
            paramNames,
            derivedNames,
            previousSourcePaths,
            scopes,
            localInitializers,
            callbackRefFieldNames,
          )
        : isDiffGuardTest(guardTest, paramNames, derivedNames, false) ||
          isPreviousCurrentComparatorGuard(
            guardTest,
            previousSourcePaths,
            scopes,
            false,
            setStateCall,
          ) ||
          isEmptyRecordComparatorGuard(
            guardTest,
            setStateCall,
            previousSourcePaths,
            scopes,
            false,
          ) ||
          isConvergentExactGuard(
            guardTest,
            setStateCall,
            false,
            scopes,
            localInitializers,
            callbackRefFieldNames,
          ))
    ) {
      return true;
    }
    if (isHistoricalTransitionAcrossPathConditions(pathConditions, previousSourcePaths, scopes)) {
      return true;
    }
    child = ancestor;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

interface SettingsShape {
  mode?: "allowed" | "disallow-in-func";
}

const resolveSettings = (
  settings: Readonly<Record<string, unknown>> | undefined,
): Required<SettingsShape> => {
  const reactDoctor = settings?.["react-doctor"];
  const ruleSettings =
    typeof reactDoctor === "object" && reactDoctor !== null
      ? ((reactDoctor as { noDidUpdateSetState?: SettingsShape }).noDidUpdateSetState ?? {})
      : {};
  return { mode: ruleSettings.mode ?? "allowed" };
};

// Port of `oxc_linter::rules::react::no_did_update_set_state`. Flags
// `this.setState(...)` inside `componentDidUpdate`. With
// `mode: "disallow-in-func"`, also flags nested-function call sites.
export const noDidUpdateSetState = defineRule({
  id: "no-did-update-set-state",
  title: "setState in componentDidUpdate",
  severity: "warn",
  recommendation:
    "Setting state in `componentDidUpdate` causes another render and can loop. Use `getDerivedStateFromProps` instead.",
  create: (context) => {
    const { mode } = resolveSettings(context.settings);
    return {
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (!isNodeOfType(node.callee, "MemberExpression")) return;
        if (!isNodeOfType(stripParenExpression(node.callee.object), "ThisExpression")) return;
        if (
          !isNodeOfType(node.callee.property, "Identifier") ||
          node.callee.property.name !== "setState"
        ) {
          return;
        }
        const shouldFlag = isSetStateCallInLifecycle(node, LIFECYCLE_NAMES, {
          disallowInNestedFunctions: mode === "disallow-in-func",
        });
        if (!shouldFlag) return;
        if (isInsideDiffGuard(node, context.scopes)) return;
        context.report({ node: node.callee, message: MESSAGE });
      },
    };
  },
});
