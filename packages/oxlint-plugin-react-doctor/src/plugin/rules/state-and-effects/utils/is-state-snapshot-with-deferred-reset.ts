import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isProvenGlobalNamespaceReference } from "../../../utils/is-proven-global-namespace-reference.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isWithinAssignmentTarget } from "../../../utils/is-within-assignment-target.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";
import type { EffectStateWriteSite } from "./collect-effect-state-write-facts.js";
import { isLiveRegionState } from "./is-live-region-state.js";

type Primitive = string | number | boolean | null;

interface StateField {
  symbol: SymbolDescriptor;
  key: string;
}

interface StateComparison extends StateField {
  value: Primitive;
}

const readField = (node: EsTreeNode, scopes: ScopeAnalysis): StateField | null => {
  const member = stripParenExpression(node);
  if (!isNodeOfType(member, "MemberExpression") || member.optional) return null;
  const object = stripParenExpression(member.object);
  const key = getStaticPropertyName(member);
  if (key === null || !isNodeOfType(object, "Identifier")) return null;
  const symbol = scopes.symbolFor(object);
  return symbol ? { symbol, key } : null;
};

const readLiteral = (node: EsTreeNode): Primitive | undefined => {
  const expression = stripParenExpression(node);
  if (isNodeOfType(expression, "UnaryExpression") && expression.operator === "-") {
    const argument = stripParenExpression(expression.argument);
    if (isNodeOfType(argument, "Literal") && typeof argument.value === "number") {
      return -argument.value;
    }
  }
  if (!isNodeOfType(expression, "Literal")) return undefined;
  const { value } = expression;
  return value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    typeof value === "number"
    ? value
    : undefined;
};

const readDataRecord = (
  expression: EsTreeNode,
  readValue: (value: EsTreeNode) => Primitive | undefined,
): ReadonlyMap<string, Primitive> | null => {
  const record = stripParenExpression(expression);
  if (!isNodeOfType(record, "ObjectExpression")) return null;
  const values = new Map<string, Primitive>();
  for (const property of record.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init") return null;
    const key = getStaticPropertyKeyName(property, { allowComputedString: true });
    const value = readValue(property.value);
    if (key === null || key === "__proto__" || value === undefined || values.has(key)) return null;
    values.set(key, value);
  }
  return values;
};

const constantRecords = new WeakMap<SymbolDescriptor, ReadonlyMap<string, Primitive> | null>();

const readConstant = (node: EsTreeNode, scopes: ScopeAnalysis): Primitive | undefined => {
  const literal = readLiteral(node);
  if (literal !== undefined) return literal;
  const field = readField(node, scopes);
  if (!field) return undefined;
  const cached = constantRecords.get(field.symbol);
  if (cached !== undefined) return cached?.get(field.key);

  const initializer = getDirectConstInitializer(field.symbol);
  const values = initializer ? readDataRecord(initializer, readLiteral) : null;
  const isClosed =
    values &&
    hasCompleteSymbolReferences(field.symbol, scopes.rootScope.node, scopes) &&
    field.symbol.references.every((reference) => {
      const object = findTransparentExpressionRoot(reference.identifier);
      const member = object.parent;
      if (reference.flag !== "read" || !isNodeOfType(member, "MemberExpression")) return false;
      const key = getStaticPropertyName(member);
      return (
        member.object === object &&
        !member.optional &&
        key !== null &&
        values.has(key) &&
        !isWithinAssignmentTarget(findTransparentExpressionRoot(member))
      );
    });
  constantRecords.set(field.symbol, isClosed ? values : null);
  return isClosed ? values.get(field.key) : undefined;
};

const readStrictComparison = (node: EsTreeNode, scopes: ScopeAnalysis): StateComparison | null => {
  const comparison = stripParenExpression(node);
  if (!isNodeOfType(comparison, "BinaryExpression") || comparison.operator !== "===") return null;
  const fromLeft = readField(comparison.left, scopes);
  const rightValue = readConstant(comparison.right, scopes);
  if (fromLeft && rightValue !== undefined) return { ...fromLeft, value: rightValue };
  const fromRight = readField(comparison.right, scopes);
  const leftValue = readConstant(comparison.left, scopes);
  return fromRight && leftValue !== undefined ? { ...fromRight, value: leftValue } : null;
};

const readUpdaterReset = (
  updater: EsTreeNode,
  marker: StateComparison,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  if (
    !isNodeOfType(updater, "ArrowFunctionExpression") ||
    updater.async ||
    updater.params.length !== 1 ||
    !isNodeOfType(updater.params[0], "Identifier")
  ) {
    return null;
  }
  const previousSymbol = scopes.symbolFor(updater.params[0]);
  if (!previousSymbol) return null;
  const body = stripParenExpression(updater.body);
  let test: EsTreeNode;
  let reset: EsTreeNode | null | undefined;
  let unchanged: EsTreeNode | null | undefined;
  if (isNodeOfType(body, "ConditionalExpression")) {
    test = body.test;
    reset = body.consequent;
    unchanged = body.alternate;
  } else if (isNodeOfType(body, "BlockStatement") && body.body.length === 2) {
    const [branch, fallback] = body.body;
    if (
      !isNodeOfType(branch, "IfStatement") ||
      branch.alternate ||
      !isNodeOfType(fallback, "ReturnStatement")
    ) {
      return null;
    }
    const branchStatement = isNodeOfType(branch.consequent, "BlockStatement")
      ? branch.consequent.body.length === 1
        ? branch.consequent.body[0]
        : null
      : branch.consequent;
    if (!isNodeOfType(branchStatement, "ReturnStatement")) return null;
    test = branch.test;
    reset = branchStatement.argument;
    unchanged = fallback.argument;
  } else {
    return null;
  }
  const previous = unchanged ? stripParenExpression(unchanged) : null;
  const guard = readStrictComparison(test, scopes);
  return guard &&
    guard.symbol === previousSymbol &&
    guard.key === marker.key &&
    guard.value === marker.value &&
    isNodeOfType(previous, "Identifier") &&
    scopes.symbolFor(previous) === previousSymbol
    ? (reset ?? null)
    : null;
};

const readStandaloneCall = (node: EsTreeNode): EsTreeNodeOfType<"CallExpression"> | null => {
  if (!isNodeOfType(node, "ExpressionStatement")) return null;
  const expression = stripParenExpression(node.expression);
  return isNodeOfType(expression, "CallExpression") && !expression.optional ? expression : null;
};

const STATEMENT_BYPASS_TYPES = new Set<string>([
  "ReturnStatement",
  "ThrowStatement",
  "BreakStatement",
  "ContinueStatement",
  "TryStatement",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
  "AwaitExpression",
  "YieldExpression",
]);

const canBypassLaterStatement = (statement: EsTreeNode): boolean => {
  let canBypass = false;
  walkAst(statement, (node) => {
    if (canBypass || isFunctionLike(node)) return false;
    if (STATEMENT_BYPASS_TYPES.has(node.type)) {
      canBypass = true;
      return false;
    }
  });
  return canBypass;
};

const GLOBAL_OBJECT_NAMES = new Set(["global", "globalThis", "self", "window"]);

const hasEscapingGlobalObject = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (
    !isNodeOfType(node, "Identifier") ||
    !GLOBAL_OBJECT_NAMES.has(node.name) ||
    !scopes.isGlobalReference(node)
  ) {
    return false;
  }
  const object = findTransparentExpressionRoot(node);
  const member = object.parent;
  return (
    !isNodeOfType(member, "MemberExpression") ||
    member.object !== object ||
    GLOBAL_OBJECT_NAMES.has(getStaticPropertyName(member) ?? "")
  );
};

const timerAssignmentByScope = new WeakMap<ScopeAnalysis, boolean>();

const hasUnprovenGlobalTimer = (scopes: ScopeAnalysis): boolean => {
  const cached = timerAssignmentByScope.get(scopes);
  if (cached !== undefined) return cached;
  let hasAssignment = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasAssignment) return false;
    if (
      hasEscapingGlobalObject(node, scopes) ||
      ((isNodeOfType(node, "Identifier") || isNodeOfType(node, "MemberExpression")) &&
        isProvenGlobalNamespaceReference(node, "setTimeout", scopes) &&
        isWithinAssignmentTarget(findTransparentExpressionRoot(node)))
    ) {
      hasAssignment = true;
      return false;
    }
  });
  timerAssignmentByScope.set(scopes, hasAssignment);
  return hasAssignment;
};

const isMarkerResetTimer = (
  statement: EsTreeNode,
  marker: StateComparison,
  scopes: ScopeAnalysis,
): boolean => {
  const timer = readStandaloneCall(statement);
  if (!timer || timer.arguments.length !== 2) return false;
  const [firstArgument, delay] = timer.arguments;
  if (
    !isNodeOfType(firstArgument, "ArrowFunctionExpression") ||
    firstArgument.async ||
    firstArgument.params.length !== 0 ||
    !delay ||
    readLiteral(delay) !== 0 ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      timer.callee,
      "setTimeout",
      scopes,
      undefined,
      true,
    ) ||
    hasUnprovenGlobalTimer(scopes)
  ) {
    return false;
  }
  const body = stripParenExpression(firstArgument.body);
  const resetCall = isNodeOfType(body, "BlockStatement")
    ? body.body.length === 1 && body.body[0] && readStandaloneCall(body.body[0])
    : body;
  if (!isNodeOfType(resetCall, "CallExpression") || resetCall.optional) return false;
  const [argument] = resetCall.arguments;
  if (!argument || resetCall.arguments.length !== 1) return false;
  if (!isNodeOfType(resetCall.callee, "Identifier")) return false;
  const pair = resolveReactUseStatePair(resetCall.callee, scopes);
  if (
    pair?.stateSymbol !== marker.symbol ||
    pair.setterSymbol.kind !== "const" ||
    scopes.symbolFor(resetCall.callee) !== pair.setterSymbol ||
    !isNodeOfType(pair.declarator.init, "CallExpression")
  ) {
    return false;
  }
  const seed = pair.declarator.init.arguments[0];
  if (!seed) return false;
  const reset = stripParenExpression(argument);
  const record = isNodeOfType(reset, "ObjectExpression")
    ? reset
    : readUpdaterReset(reset, marker, scopes);
  const initialValues = readDataRecord(seed, (value) => readConstant(value, scopes));
  const resetValues = record && readDataRecord(record, (value) => readConstant(value, scopes));
  return Boolean(
    resetValues &&
    initialValues &&
    initialValues.size === resetValues.size &&
    resetValues.has(marker.key) &&
    resetValues.get(marker.key) !== marker.value &&
    [...resetValues].every(([key, value]) => initialValues.get(key) === value),
  );
};

export const isStateSnapshotWithDeferredReset = (
  write: EffectStateWriteSite,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const value = write.value && stripParenExpression(write.value);
  const statement = write.node.parent;
  const branch = statement?.parent;
  const condition = branch?.parent;
  if (
    !isNodeOfType(value, "TemplateLiteral") ||
    value.expressions.length === 0 ||
    !isNodeOfType(statement, "ExpressionStatement") ||
    !isNodeOfType(branch, "BlockStatement") ||
    !isNodeOfType(condition, "IfStatement") ||
    condition.consequent !== branch
  ) {
    return false;
  }
  const marker = readStrictComparison(condition.test, scopes);
  if (
    !marker ||
    !value.expressions.every(
      (expression) => readField(expression, scopes)?.symbol === marker.symbol,
    )
  ) {
    return false;
  }

  const output = resolveReactUseStatePair(write.setter, scopes)?.stateSymbol;
  if (!output || !isLiveRegionState(output, context)) return false;

  // The same branch publishes the event snapshot, then schedules a reset that
  // restores the idle record. A sibling timer on another path proves nothing.
  const siblings: ReadonlyArray<EsTreeNode> = branch.body;
  const writeIndex = siblings.indexOf(statement);
  if (writeIndex === -1) return false;
  for (const sibling of siblings.slice(writeIndex + 1)) {
    if (isMarkerResetTimer(sibling, marker, scopes)) return true;
    if (canBypassLaterStatement(sibling)) return false;
  }
  return false;
};
