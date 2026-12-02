import { isImmediatelyGuardedMapGet } from "./utils/is-immediately-guarded-map-get.js";
import { defineRule } from "../../utils/define-rule.js";
import type { SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { getImportedNameFromModule } from "../../utils/find-import-source-for-name.js";
import { findVariableInitializer } from "../../utils/find-variable-initializer.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { getReadonlyFinderStringPredicateMatch } from "../../utils/get-readonly-finder-string-predicate-match.js";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { isAlwaysMatchingRegexPattern } from "../../utils/is-always-matching-regex-pattern.js";
import { isAlwaysMatchingLiteralStarRegexCall } from "./utils/is-always-matching-literal-star-regex-call.js";
import { isAstNode } from "../../utils/is-ast-node.js";
import { isEarlyExitStatement } from "../../utils/is-early-exit-statement.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isObjectOfMemberAccess } from "../../utils/is-object-of-member-access.js";
import { isPresenceProvenBeforeNode } from "../../utils/is-presence-proven-before-node.js";
import { isTestlikeFilename } from "../../utils/is-testlike-filename.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { resolveExactLocalFunction } from "../../utils/resolve-exact-local-function.js";
import { singleExpressionPredicateBody } from "../../utils/single-expression-predicate-body.js";
import { someAst } from "../../utils/some-ast.js";
import {
  stripParenExpression,
  TRANSPARENT_EXPRESSION_WRAPPER_TYPES,
} from "../../utils/strip-paren-expression.js";
import { subtreeWritesSymbol } from "../../utils/subtree-writes-symbol.js";
import { unwrapNegativeGuardForm } from "../../utils/unwrap-negative-guard-form.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { RuleContext } from "../../utils/rule-context.js";

// Deep structural equality over AST subtrees (positions and parent links
// ignored, regex literals compared by raw source). Needed to prove a
// `.some(pred)` guard uses the identical predicate as the asserted
// `.find(pred)!` — the shared `areExpressionsStructurallyEqual` deliberately
// refuses function nodes.
const NODE_COMPARISON_IGNORED_KEYS = new Set(["parent", "range", "loc", "start", "end"]);
const areNodesLooselyEqual = (first: unknown, second: unknown): boolean => {
  if (first === second) return true;
  if (Array.isArray(first) || Array.isArray(second)) {
    return (
      Array.isArray(first) &&
      Array.isArray(second) &&
      first.length === second.length &&
      first.every((item, itemIndex) => areNodesLooselyEqual(item, second[itemIndex]))
    );
  }
  if (first instanceof RegExp || second instanceof RegExp) {
    return String(first) === String(second);
  }
  if (isAstNode(first) && isAstNode(second)) {
    if (first.type !== second.type) return false;
    const firstRecord = first as unknown as Record<string, unknown>;
    const secondRecord = second as unknown as Record<string, unknown>;
    const comparableKeys = new Set(
      [...Object.keys(firstRecord), ...Object.keys(secondRecord)].filter(
        (key) => !NODE_COMPARISON_IGNORED_KEYS.has(key),
      ),
    );
    for (const key of comparableKeys) {
      if (!areNodesLooselyEqual(firstRecord[key], secondRecord[key])) return false;
    }
    return true;
  }
  if (
    first !== null &&
    second !== null &&
    typeof first === "object" &&
    typeof second === "object"
  ) {
    const firstRecord = first as Record<string, unknown>;
    const secondRecord = second as Record<string, unknown>;
    const keys = new Set([...Object.keys(firstRecord), ...Object.keys(secondRecord)]);
    for (const key of keys) {
      if (!areNodesLooselyEqual(firstRecord[key], secondRecord[key])) return false;
    }
    return true;
  }
  return false;
};

// Built-in methods the language spec types as `T | undefined` / `T | null`
// on a miss: Array `find`/`findLast` (undefined), String `match` (null),
// Map/cache `get` (undefined). `pop`/`shift` are intentionally excluded —
// under a `.length` loop guard they are the idiomatic safe queue-drain —
// and `matchAll` returns an (empty) iterator, never null.
const NO_MATCH_MESSAGES: Readonly<Record<string, string>> = {
  find: "`.find(...)` returns `undefined` when nothing matches, so asserting `!` here crashes on the next access when the predicate misses; handle the missing case with optional chaining or a guard.",
  findLast:
    "`.findLast(...)` returns `undefined` when nothing matches, so asserting `!` here crashes on the next access when the predicate misses; handle the missing case with optional chaining or a guard.",
  match:
    "`.match(...)` returns `null` when the pattern does not match, so asserting `!` here crashes on the next index or access; check the result before reading it.",
  get: "`.get(...)` returns `undefined` when the key is absent, so asserting `!` here crashes on the next access when the key misses; check for the key or handle the missing value.",
};

const MUTATING_ARRAY_METHOD_NAMES = new Set([
  "copyWithin",
  "fill",
  "pop",
  "push",
  "reverse",
  "shift",
  "sort",
  "splice",
  "unshift",
]);

// Normalize a `.get(...)` receiver to a comparable path key so the
// presence proof can match the exact same map: `sides` (Identifier),
// `this` (ThisExpression), or a non-computed member chain like
// `this.updateCallbacks`. Computed or deeper shapes are not comparable.
const receiverPathKey = (node: EsTreeNode): string | null => {
  const target = stripParenExpression(node);
  if (isNodeOfType(target, "Identifier")) return target.name;
  if (isNodeOfType(target, "ThisExpression")) return "this";
  if (
    isNodeOfType(target, "MemberExpression") &&
    !target.computed &&
    isNodeOfType(target.property, "Identifier")
  ) {
    const objectKey = receiverPathKey(target.object as EsTreeNode);
    return objectKey ? `${objectKey}.${target.property.name}` : null;
  }
  return null;
};

// The outermost enclosing function (or Program at top level). A
// `map.get(key)!` inside a nested callback is still provably safe when the
// map is populated in the enclosing function (`for (...) sides.set(...)`),
// so the proof must look past the immediate scope up to the outermost one.
const findOutermostScope = (node: EsTreeNode): EsTreeNode | null => {
  let ancestor = node.parent;
  let outermostFunction: EsTreeNode | null = null;
  let program: EsTreeNode | null = null;
  while (ancestor) {
    if (isFunctionLike(ancestor)) outermostFunction = ancestor;
    if (isNodeOfType(ancestor, "Program")) {
      program = ancestor;
      break;
    }
    ancestor = ancestor.parent ?? null;
  }
  return outermostFunction ?? program;
};

// Methods that populate the map, check the key, or hand out keys that are
// present by construction (`for (const k of map.keys()) map.get(k)!`).
const KEY_PRESENCE_METHOD_NAMES = new Set(["set", "keys", "entries", "forEach"]);

const relevantCallsByScope = new WeakMap<EsTreeNode, EsTreeNodeOfType<"CallExpression">[]>();

const indexedRelevantCalls = (scope: EsTreeNode): EsTreeNodeOfType<"CallExpression">[] => {
  const existing = relevantCallsByScope.get(scope);
  if (existing) return existing;
  const calls: EsTreeNodeOfType<"CallExpression">[] = [];
  walkAst(scope, (child) => {
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = child.callee;
    const methodName = isNodeOfType(callee, "MemberExpression")
      ? getStaticPropertyName(callee)
      : null;
    if (methodName !== "get" && methodName !== "find" && methodName !== "match") {
      calls.push(child);
    }
  });
  relevantCallsByScope.set(scope, calls);
  return calls;
};

const isUnconditionallyBefore = (
  candidate: EsTreeNode,
  assertion: EsTreeNode,
  scope: EsTreeNode,
): boolean => {
  if (candidate.range[0] >= assertion.range[0]) return false;
  let ancestor = candidate.parent ?? null;
  while (ancestor && ancestor !== scope) {
    if (isFunctionLike(ancestor)) return false;
    if (
      isNodeOfType(ancestor, "IfStatement") ||
      isNodeOfType(ancestor, "ConditionalExpression") ||
      isNodeOfType(ancestor, "LogicalExpression") ||
      isNodeOfType(ancestor, "SwitchCase") ||
      isNodeOfType(ancestor, "TryStatement")
    ) {
      return false;
    }
    ancestor = ancestor.parent ?? null;
  }
  return ancestor === scope;
};

// A `map.get(key)!` is likely safe when the same map is populated or
// checked (`map.set(...)` / `map.has(...)`), iterated by its own keys, or
// passed as an argument to a helper (which may populate it) somewhere in
// the enclosing scope, so abstain there — a false negative is preferable
// to a false positive. Matches `this.updateCallbacks`-style member
// receivers too, not just bare identifiers.
const scopeProvesKeyPresence = (
  assertion: EsTreeNode,
  receiver: EsTreeNodeOfType<"Identifier">,
  lookupKey: EsTreeNode,
  context: RuleContext,
): boolean => {
  const scope = findOutermostScope(assertion);
  if (!scope) return false;
  const receiverSymbol = context.scopes.symbolFor(receiver);
  if (!receiverSymbol) return false;
  const receiverMatches = (candidate: EsTreeNode): boolean => {
    const target = stripParenExpression(candidate);
    return (
      isNodeOfType(target, "Identifier") &&
      context.scopes.symbolFor(target)?.id === receiverSymbol.id
    );
  };
  const hasGuard = isPresenceProvenBeforeNode(assertion, (test) =>
    testPositivelyContainsCall(test, (call) => {
      const callee = call.callee;
      return Boolean(
        isNodeOfType(callee, "MemberExpression") &&
        getStaticPropertyName(callee) === "has" &&
        receiverMatches(callee.object as EsTreeNode) &&
        areNodesLooselyEqual(call.arguments[0], lookupKey),
      );
    }),
  );
  if (hasGuard) return true;
  for (const child of indexedRelevantCalls(scope)) {
    if (!isUnconditionallyBefore(child, assertion, scope)) continue;
    const callee = child.callee;
    if (
      isNodeOfType(callee, "MemberExpression") &&
      KEY_PRESENCE_METHOD_NAMES.has(getStaticPropertyName(callee) ?? "") &&
      receiverMatches(callee.object as EsTreeNode)
    ) {
      const methodName = getStaticPropertyName(callee);
      if (methodName === "set" && !areNodesLooselyEqual(child.arguments[0], lookupKey)) continue;
      if (methodName === "set") {
        const lookupKeyExpression = stripParenExpression(lookupKey);
        const lookupKeySymbol = isNodeOfType(lookupKeyExpression, "Identifier")
          ? context.scopes.symbolFor(lookupKeyExpression)
          : null;
        const didWriteLookupKey = Boolean(
          lookupKeySymbol?.references.some(
            (reference) =>
              reference.flag !== "read" &&
              reference.identifier.range[0] > child.range[0] &&
              reference.identifier.range[0] < assertion.range[0],
          ),
        );
        if (didWriteLookupKey) continue;
        const isInvalidated = indexedRelevantCalls(scope).some((laterCall) => {
          if (
            laterCall.range[0] <= child.range[0] ||
            laterCall.range[0] >= assertion.range[0] ||
            !isUnconditionallyBefore(laterCall, assertion, scope)
          ) {
            return false;
          }
          const laterCallee = laterCall.callee;
          if (
            !isNodeOfType(laterCallee, "MemberExpression") ||
            !receiverMatches(laterCallee.object as EsTreeNode)
          ) {
            return false;
          }
          const laterMethodName = getStaticPropertyName(laterCallee);
          return (
            laterMethodName === "clear" ||
            (laterMethodName === "delete" &&
              areNodesLooselyEqual(laterCall.arguments[0], lookupKey))
          );
        });
        if (isInvalidated) continue;
      }
      return true;
    }
    if ((child.arguments ?? []).some((argument) => receiverMatches(argument as EsTreeNode))) {
      return true;
    }
  }
  return false;
};

// The `get` branch only fires when the map's emptiness at construction is
// provable in scope: the receiver must be a local variable initialized with
// a bare `new Map()` / `new WeakMap()` (no entries argument). Parameters,
// call-initialized variables (`const sides = assignSides(...)`), `new
// Map(entries)` lookups, `this.*` fields, and unresolvable receivers all
// carry cross-function population invariants the rule cannot see, so they
// abstain.
const isBareMapConstruction = (
  node: EsTreeNode | null | undefined,
  context: RuleContext,
): boolean => {
  if (!node) return false;
  const target = stripParenExpression(node);
  return (
    isNodeOfType(target, "NewExpression") &&
    isNodeOfType(target.callee, "Identifier") &&
    context.scopes.isGlobalReference(target.callee) &&
    (target.callee.name === "Map" || target.callee.name === "WeakMap") &&
    target.arguments.length === 0
  );
};

const scopeDeclaresEmptyMap = (
  receiver: EsTreeNodeOfType<"Identifier">,
  context: RuleContext,
): boolean => {
  const binding = findVariableInitializer(receiver, receiver.name);
  return isBareMapConstruction(binding?.initializer, context);
};

// Normalize the regex a `.match(...)` receives so it can be compared with
// the receiver of a `.test(...)` call: same identifier, a member chain
// (`this.pattern`), or a regex literal with the same pattern. The `g`/`y`
// flags are dropped from the key — `/x/.test(s)` proves `s.match(/x/g)`
// returns a non-empty array — while semantic flags (`i`, `m`, `s`, `u`)
// must agree for the proof to hold.
const regexComparableKey = (node: EsTreeNode, context?: RuleContext): string | null => {
  const target = stripParenExpression(node);
  if (isNodeOfType(target, "Identifier")) {
    const symbol = context?.scopes.symbolFor(target);
    return symbol ? `id:${symbol.id}` : `id:${target.name}`;
  }
  if (isNodeOfType(target, "Literal") && "regex" in target && target.regex) {
    const semanticFlags = String(target.regex.flags ?? "").replaceAll(/[gy]/g, "");
    return `regex:${target.regex.pattern}:${semanticFlags}`;
  }
  const memberPath = receiverPathKey(target);
  return memberPath && memberPath.includes(".") ? `path:${memberPath}` : null;
};

// Walks up through `&&`/`||` and parens: is this expression consumed as a
// boolean — a branch test (`if`/ternary/`while`) or under a `!` negation
// (`node => !!node.className.match(re)` predicate coercion)? A `.match(...)`
// consumed as a boolean is the guard of a validate-then-extract, not an
// extraction. `ParenthesizedExpression` is a real oxc runtime node absent
// from the TSESTree union, so it is matched by `.type` string, not
// `isNodeOfType`.
// `str.match(re)!` is likely on a proven-matching path when the enclosing
// scope also runs `re.test(...)` (validate-then-extract) or guards on
// another `.match(...)` of the same regex in boolean-test position
// (`if (!line.match(re)) return null; line.match(re)![1]`, or a
// `findUpUntil(el, (n) => !!n.className.match(re))` predicate whose hit
// is re-matched on the next line), so abstain.
const testPositivelyContainsCall = (
  test: EsTreeNode,
  isGuardCall: (call: EsTreeNodeOfType<"CallExpression">) => boolean,
): boolean => {
  const expression = stripParenExpression(test);
  if (unwrapNegativeGuardForm(expression)) return false;
  if (isNodeOfType(expression, "BinaryExpression")) {
    const hasBooleanLiteral = (value: boolean): boolean =>
      [expression.left, expression.right].some((operand) => {
        const target = stripParenExpression(operand as EsTreeNode);
        return isNodeOfType(target, "Literal") && target.value === value;
      });
    const falseLiteral = hasBooleanLiteral(false);
    const trueLiteral = hasBooleanLiteral(true);
    if (
      (falseLiteral && (expression.operator === "===" || expression.operator === "==")) ||
      (trueLiteral && (expression.operator === "!==" || expression.operator === "!="))
    ) {
      return false;
    }
  }
  if (isNodeOfType(expression, "LogicalExpression")) {
    if (expression.operator === "&&") {
      return (
        testPositivelyContainsCall(expression.left as EsTreeNode, isGuardCall) ||
        testPositivelyContainsCall(expression.right as EsTreeNode, isGuardCall)
      );
    }
    if (expression.operator === "||") {
      return (
        testPositivelyContainsCall(expression.left as EsTreeNode, isGuardCall) &&
        testPositivelyContainsCall(expression.right as EsTreeNode, isGuardCall)
      );
    }
  }
  let proven = false;
  walkAst(expression, (child) => {
    if (proven) return false;
    if (isNodeOfType(child, "CallExpression") && isGuardCall(child)) {
      proven = true;
      return false;
    }
  });
  return proven;
};

const scopeProvesMatchTested = (
  assertion: EsTreeNode,
  regexKey: string,
  matchReceiver: EsTreeNode,
  context: RuleContext,
): boolean =>
  isPresenceProvenBeforeNode(assertion, (test) =>
    testPositivelyContainsCall(test, (call) => {
      const callee = call.callee;
      if (!isNodeOfType(callee, "MemberExpression")) return false;
      const methodName = getStaticPropertyName(callee);
      if (methodName === "test") {
        return (
          regexComparableKey(callee.object as EsTreeNode, context) === regexKey &&
          Boolean(
            call.arguments[0] &&
            areNodesLooselyEqual(
              stripParenExpression(call.arguments[0] as EsTreeNode),
              stripParenExpression(matchReceiver),
            ),
          )
        );
      }
      return (
        methodName === "match" &&
        areNodesLooselyEqual(
          stripParenExpression(callee.object as EsTreeNode),
          stripParenExpression(matchReceiver),
        ) &&
        Boolean(
          call.arguments[0] &&
          regexComparableKey(call.arguments[0] as EsTreeNode, context) === regexKey,
        )
      );
    }),
  );

const SINGLE_REQUIRED_LITERAL_PATTERN = /^\^([^\\.^$*+?()[\]{}|])\+$/;

const isMatchingCharacterIndexGuard = (
  test: EsTreeNode,
  sliceReceiver: EsTreeNode,
  sliceStart: EsTreeNode,
  requiredCharacter: string,
  comparisonOperator: "===" | "!==",
): boolean => {
  const target = stripParenExpression(test);
  if (!isNodeOfType(target, "BinaryExpression") || target.operator !== comparisonOperator) {
    return false;
  }
  const operandPairs = [
    [target.left, target.right],
    [target.right, target.left],
  ];
  return operandPairs.some(([candidateIndexRead, candidateCharacter]) => {
    const indexRead = stripParenExpression(candidateIndexRead as EsTreeNode);
    const character = stripParenExpression(candidateCharacter as EsTreeNode);
    return (
      isNodeOfType(indexRead, "MemberExpression") &&
      indexRead.computed &&
      areNodesLooselyEqual(indexRead.object, sliceReceiver) &&
      areNodesLooselyEqual(indexRead.property, sliceStart) &&
      isNodeOfType(character, "Literal") &&
      character.value === requiredCharacter
    );
  });
};

const isFirstStatementOnBranch = (assertion: EsTreeNode, branch: EsTreeNode): boolean => {
  if (!isNodeOfType(branch, "BlockStatement")) return branch === assertion;
  const firstStatement = branch.body[0];
  if (!firstStatement) return false;
  let ancestor: EsTreeNode | null = assertion;
  while (ancestor && ancestor !== branch) {
    if (ancestor === firstStatement) return true;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

const getAssertedResultAccess = (
  assertion: EsTreeNode,
): EsTreeNodeOfType<"MemberExpression"> | null => {
  const parent = assertion.parent;
  return parent && isNodeOfType(parent, "MemberExpression") && parent.object === assertion
    ? parent
    : null;
};

const ANCHORED_REQUIRED_ASCII_CAPTURE =
  /^\^([A-Za-z0-9_-]*)\((\\w\+|\[\\w-\]\+|[A-Za-z0-9_-]+)\)([A-Za-z0-9_-]*)\$$/;
const NON_ASCII_WORD_CHARACTER = /[^A-Za-z0-9_]/;
const NON_ASCII_WORD_OR_HYPHEN_CHARACTER = /[^A-Za-z0-9_-]/;
const MATCH_PROTOTYPE_GLOBALS = new Set([
  "Function",
  "Object",
  "Reflect",
  "RegExp",
  "String",
  "eval",
  "global",
  "globalThis",
  "process",
  "require",
  "self",
  "window",
]);
const MATCH_PROTOTYPE_PROPERTIES = new Set([
  ...MATCH_PROTOTYPE_GLOBALS,
  "__proto__",
  "constructor",
  "getPrototypeOf",
  "prototype",
  "setPrototypeOf",
]);

const hasMatchPrototypeExposure = (context: RuleContext): boolean =>
  someAst(context.scopes.rootScope.node, (candidate) => {
    if (isNodeOfType(candidate, "Identifier")) {
      return (
        MATCH_PROTOTYPE_GLOBALS.has(candidate.name) &&
        context.scopes.referenceFor(candidate) !== null
      );
    }
    if (
      isNodeOfType(candidate, "MemberExpression") ||
      (isNodeOfType(candidate, "Property") && isNodeOfType(candidate.parent, "ObjectPattern"))
    ) {
      const property = getStaticPropertyKeyName(candidate, {
        allowComputedString: true,
        stringifyNonStringLiterals: true,
      });
      return (
        property === null ||
        MATCH_PROTOTYPE_PROPERTIES.has(property) ||
        ((property === "match" || property === "exec") && isWithinAssignmentTarget(candidate))
      );
    }
    return isNodeOfType(candidate, "WithStatement");
  });

const isProvenLiteralMatchCapture = (
  assertion: EsTreeNode,
  call: EsTreeNodeOfType<"CallExpression">,
): boolean => {
  if (
    call.optional ||
    call.arguments.length !== 1 ||
    !isNodeOfType(call.callee, "MemberExpression") ||
    call.callee.optional
  ) {
    return false;
  }
  const receiver = stripParenExpression(call.callee.object);
  const pattern = stripParenExpression(call.arguments[0]);
  if (
    !isNodeOfType(receiver, "Literal") ||
    typeof receiver.value !== "string" ||
    !isNodeOfType(pattern, "Literal") ||
    !("regex" in pattern) ||
    !pattern.regex ||
    pattern.regex.flags !== ""
  ) {
    return false;
  }

  const resultAccess = getAssertedResultAccess(assertion);
  if (
    !resultAccess?.computed ||
    !isNodeOfType(resultAccess.property, "Literal") ||
    (resultAccess.property.value !== 0 && resultAccess.property.value !== 1)
  ) {
    return false;
  }

  // Recognize the grammar and compare the text directly. Never execute an
  // application-provided regular expression during linting.
  const components = ANCHORED_REQUIRED_ASCII_CAPTURE.exec(pattern.regex.pattern);
  if (!components) return false;
  const [, prefix, capturePattern, suffix] = components;
  const text = receiver.value;
  if (
    text.length <= prefix.length + suffix.length ||
    !text.startsWith(prefix) ||
    !text.endsWith(suffix)
  ) {
    return false;
  }
  const capture = text.slice(prefix.length, text.length - suffix.length);
  return capturePattern === "\\w+"
    ? !NON_ASCII_WORD_CHARACTER.test(capture)
    : capturePattern === "[\\w-]+"
      ? !NON_ASCII_WORD_OR_HYPHEN_CHARACTER.test(capture)
      : capture === capturePattern;
};

const isDirectCharacterMatchStatement = (assertion: EsTreeNode): boolean => {
  const resultAccess = getAssertedResultAccess(assertion);
  const resultConsumer = resultAccess?.parent;
  if (!resultAccess || !resultConsumer) return false;
  if (isNodeOfType(resultConsumer, "ReturnStatement")) {
    return resultConsumer.argument === resultAccess;
  }
  if (!isNodeOfType(resultConsumer, "VariableDeclarator") || resultConsumer.init !== resultAccess) {
    return false;
  }
  const declaration = resultConsumer.parent;
  return (
    Boolean(declaration) &&
    isNodeOfType(declaration, "VariableDeclaration") &&
    declaration.declarations.length === 1
  );
};

const isGuardedAnchoredCharacterMatch = (
  assertion: EsTreeNode,
  matchReceiver: EsTreeNode,
  pattern: EsTreeNode,
): boolean => {
  if (!isNodeOfType(pattern, "Literal") || !("regex" in pattern)) return false;
  const requiredCharacterMatch = SINGLE_REQUIRED_LITERAL_PATTERN.exec(pattern.regex?.pattern ?? "");
  const requiredCharacter = requiredCharacterMatch?.[1];
  if (!requiredCharacter) return false;
  if (!isDirectCharacterMatchStatement(assertion)) return false;
  const slicedValue = stripParenExpression(matchReceiver);
  if (!isNodeOfType(slicedValue, "CallExpression")) return false;
  const sliceCallee = stripParenExpression(slicedValue.callee as EsTreeNode);
  if (
    !isNodeOfType(sliceCallee, "MemberExpression") ||
    getStaticPropertyName(sliceCallee) !== "slice" ||
    slicedValue.arguments.length !== 1 ||
    !slicedValue.arguments[0]
  ) {
    return false;
  }
  const sliceReceiver = stripParenExpression(sliceCallee.object as EsTreeNode);
  const sliceStart = stripParenExpression(slicedValue.arguments[0] as EsTreeNode);
  if (
    !isNodeOfType(sliceReceiver, "Identifier") ||
    (!isNodeOfType(sliceStart, "Identifier") && !isNodeOfType(sliceStart, "Literal"))
  ) {
    return false;
  }
  let child: EsTreeNode = assertion;
  let ancestor = assertion.parent ?? null;
  while (ancestor && !isFunctionLike(ancestor)) {
    if (
      isNodeOfType(ancestor, "IfStatement") &&
      ancestor.consequent === child &&
      isFirstStatementOnBranch(assertion, child) &&
      isMatchingCharacterIndexGuard(
        ancestor.test,
        sliceReceiver,
        sliceStart,
        requiredCharacter,
        "===",
      )
    ) {
      return true;
    }
    if (isNodeOfType(ancestor, "BlockStatement")) {
      const assertionStatementIndex = ancestor.body.findIndex((statement) => statement === child);
      const precedingStatement = ancestor.body[assertionStatementIndex - 1];
      if (
        assertionStatementIndex > 0 &&
        isNodeOfType(precedingStatement, "IfStatement") &&
        !precedingStatement.alternate &&
        isEarlyExitStatement(precedingStatement.consequent) &&
        isMatchingCharacterIndexGuard(
          precedingStatement.test,
          sliceReceiver,
          sliceStart,
          requiredCharacter,
          "!==",
        )
      ) {
        return true;
      }
    }
    child = ancestor;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

const getRootIdentifier = (node: EsTreeNode): EsTreeNodeOfType<"Identifier"> | null => {
  let target = stripParenExpression(node);
  while (isNodeOfType(target, "MemberExpression")) {
    if (target.computed || !isNodeOfType(target.property, "Identifier")) return null;
    target = stripParenExpression(target.object as EsTreeNode);
  }
  return isNodeOfType(target, "Identifier") ? target : null;
};

const CLOUDSCAPE_DOM_MODULE = "@cloudscape-design/component-toolkit/dom";

const stableRegexKey = (pattern: EsTreeNode, context: RuleContext): string | null => {
  const target = stripParenExpression(pattern);
  if (isNodeOfType(target, "Literal") && "regex" in target && target.regex) {
    return /[gy]/.test(target.regex.flags ?? "") ? null : regexComparableKey(target);
  }
  if (!isNodeOfType(target, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(target);
  const initializer = symbol?.initializer ? stripParenExpression(symbol.initializer) : null;
  if (
    symbol?.kind !== "const" ||
    symbol.references.some((reference) => reference.flag !== "read") ||
    !initializer ||
    !isNodeOfType(initializer, "Literal") ||
    !("regex" in initializer) ||
    !initializer.regex ||
    /[gy]/.test(initializer.regex.flags ?? "")
  ) {
    return null;
  }
  return regexComparableKey(initializer);
};

const areRegexPatternsEquivalent = (
  first: EsTreeNode,
  second: EsTreeNode,
  context: RuleContext,
): boolean => {
  const firstKey = stableRegexKey(first, context);
  const secondKey = stableRegexKey(second, context);
  if (!firstKey || firstKey !== secondKey) return false;
  const firstPattern = stripParenExpression(first);
  const secondPattern = stripParenExpression(second);
  if (!isNodeOfType(firstPattern, "Identifier") || !isNodeOfType(secondPattern, "Identifier")) {
    return true;
  }
  const firstSymbol = context.scopes.symbolFor(firstPattern);
  return Boolean(firstSymbol && firstSymbol === context.scopes.symbolFor(secondPattern));
};

const doesPredicateTruthRequireMatch = (
  matchCall: EsTreeNode,
  predicateFunction: EsTreeNode,
  prefixDeclaration?: EsTreeNodeOfType<"VariableDeclaration">,
): boolean => {
  if (!isFunctionLike(predicateFunction)) return false;
  if (isNodeOfType(predicateFunction.body, "BlockStatement")) {
    if (prefixDeclaration && predicateFunction.body.body[0] !== prefixDeclaration) return false;
    const statements = prefixDeclaration
      ? predicateFunction.body.body.slice(1)
      : predicateFunction.body.body;
    if (statements.length !== 1 || !isNodeOfType(statements[0], "ReturnStatement")) return false;
  }
  let isNegated = false;
  let child = matchCall;
  let parent = matchCall.parent ?? null;
  while (parent && parent !== predicateFunction) {
    if (isNodeOfType(parent, "UnaryExpression") && parent.operator === "!") {
      isNegated = !isNegated;
      child = parent;
      parent = parent.parent ?? null;
      continue;
    }
    if (
      isNodeOfType(parent, "LogicalExpression") &&
      parent.operator === "&&" &&
      parent.right === child
    ) {
      child = parent;
      parent = parent.parent ?? null;
      continue;
    }
    if (
      TRANSPARENT_EXPRESSION_WRAPPER_TYPES.has(parent.type) ||
      isNodeOfType(parent, "ChainExpression")
    ) {
      child = parent;
      parent = parent.parent ?? null;
      continue;
    }
    if (isNodeOfType(parent, "ReturnStatement") && parent.argument === child) {
      return !isNegated && parent.parent === predicateFunction.body;
    }
    return false;
  }
  return !isNegated && predicateFunction.body === child;
};

const doesPredicateReturnNormalizedMatch = (
  matchCall: EsTreeNode,
  predicateFunction: EsTreeNode,
): boolean => {
  if (
    !isFunctionLike(predicateFunction) ||
    !isNodeOfType(predicateFunction.body, "BlockStatement") ||
    predicateFunction.body.body.length !== 2 ||
    !isNodeOfType(predicateFunction.body.body[0], "VariableDeclaration")
  ) {
    return false;
  }
  const returnStatement = predicateFunction.body.body[1];
  if (!isNodeOfType(returnStatement, "ReturnStatement") || !returnStatement.argument) return false;
  let negationCount = 0;
  let expression = matchCall;
  let parent = expression.parent ?? null;
  while (parent && parent !== returnStatement) {
    if (isNodeOfType(parent, "UnaryExpression") && parent.operator === "!") {
      negationCount += 1;
      expression = parent;
      parent = parent.parent ?? null;
      continue;
    }
    if (
      TRANSPARENT_EXPRESSION_WRAPPER_TYPES.has(parent.type) ||
      isNodeOfType(parent, "ChainExpression")
    ) {
      expression = parent;
      parent = parent.parent ?? null;
      continue;
    }
    return false;
  }
  return (
    parent === returnStatement && returnStatement.argument === expression && negationCount % 2 === 0
  );
};

const isStringTypeofGuardForPath = (test: EsTreeNode, expectedPath: string): boolean => {
  const target = stripParenExpression(test);
  if (!isNodeOfType(target, "BinaryExpression") || target.operator !== "===") return false;
  const operandPairs = [
    [target.left, target.right],
    [target.right, target.left],
  ];
  return operandPairs.some(([candidateTypeof, candidateString]) => {
    const typeofExpression = stripParenExpression(candidateTypeof as EsTreeNode);
    const stringLiteral = stripParenExpression(candidateString as EsTreeNode);
    return (
      isNodeOfType(typeofExpression, "UnaryExpression") &&
      typeofExpression.operator === "typeof" &&
      receiverPathKey(typeofExpression.argument as EsTreeNode) === expectedPath &&
      isNodeOfType(stringLiteral, "Literal") &&
      stringLiteral.value === "string"
    );
  });
};

const isImmediatelyGuardedFinderResult = (
  assertion: EsTreeNode,
  resultSymbol: SymbolDescriptor,
  resultPath: string,
  context: RuleContext,
): boolean => {
  const declarator = resultSymbol.declarationNode;
  const declaration = declarator.parent;
  const declarationBlock = declaration?.parent;
  if (
    !declaration ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.declarations.length !== 1 ||
    !declarationBlock ||
    !isNodeOfType(declarationBlock, "BlockStatement")
  ) {
    return false;
  }
  const declarationIndex = declarationBlock.body.findIndex(
    (statement) => statement === declaration,
  );
  const guardingStatement = declarationBlock.body[declarationIndex + 1];
  if (declarationIndex < 0) return false;
  if (isNodeOfType(guardingStatement, "VariableDeclaration")) {
    const guardedDeclarator = guardingStatement.declarations[0];
    if (
      guardingStatement.kind !== "const" ||
      guardingStatement.declarations.length !== 1 ||
      !guardedDeclarator ||
      !isNodeOfType(guardedDeclarator.id, "Identifier") ||
      !guardedDeclarator.init
    ) {
      return false;
    }
    const conditional = stripParenExpression(guardedDeclarator.init);
    if (!isNodeOfType(conditional, "ConditionalExpression")) return false;
    const guardedResult = stripParenExpression(conditional.test);
    return (
      isNodeOfType(guardedResult, "Identifier") &&
      context.scopes.symbolFor(guardedResult) === resultSymbol &&
      conditional.consequent === getAssertedResultAccess(assertion)
    );
  }
  if (
    !isNodeOfType(guardingStatement, "IfStatement") ||
    !isFirstStatementOnBranch(assertion, guardingStatement.consequent)
  ) {
    return false;
  }
  const guardTest = stripParenExpression(guardingStatement.test);
  if (!isNodeOfType(guardTest, "LogicalExpression") || guardTest.operator !== "&&") return false;
  const guardedResult = stripParenExpression(guardTest.left as EsTreeNode);
  return (
    isNodeOfType(guardedResult, "Identifier") &&
    context.scopes.symbolFor(guardedResult) === resultSymbol &&
    isStringTypeofGuardForPath(guardTest.right as EsTreeNode, resultPath)
  );
};

const isDirectFinderMatchConsumer = (assertion: EsTreeNode): boolean => {
  const resultAccess = getAssertedResultAccess(assertion);
  if (!resultAccess) return false;
  const consumer = resultAccess.parent;
  if (isNodeOfType(consumer, "ReturnStatement")) return consumer.argument === resultAccess;
  if (isNodeOfType(consumer, "ConditionalExpression")) return consumer.consequent === resultAccess;
  return Boolean(
    consumer &&
    isNodeOfType(consumer, "LogicalExpression") &&
    consumer.operator === "??" &&
    consumer.left === resultAccess &&
    isNodeOfType(consumer.parent, "ReturnStatement") &&
    consumer.parent.argument === consumer,
  );
};

const pathUsesOptionalAccess = (node: EsTreeNode): boolean => {
  let current = node;
  while (true) {
    if (isNodeOfType(current, "ChainExpression")) {
      current = current.expression as EsTreeNode;
      continue;
    }
    if (!isNodeOfType(current, "MemberExpression")) return false;
    if (current.optional) return true;
    current = current.object as EsTreeNode;
  }
};

const getNormalizedClassNameRoot = (
  expression: EsTreeNode,
): EsTreeNodeOfType<"Identifier"> | null => {
  const conditional = stripParenExpression(expression);
  if (!isNodeOfType(conditional, "ConditionalExpression")) return null;
  const consequent = stripParenExpression(conditional.consequent);
  const rootIdentifier = getRootIdentifier(consequent);
  if (!rootIdentifier || receiverPathKey(consequent) !== `${rootIdentifier.name}.className`) {
    return null;
  }
  const test = stripParenExpression(conditional.test);
  if (!isNodeOfType(test, "BinaryExpression") || test.operator !== "===") return null;
  const testOperands = [test.left, test.right].map((operand) =>
    stripParenExpression(operand as EsTreeNode),
  );
  const typeofOperand = testOperands.find((operand) => isNodeOfType(operand, "UnaryExpression"));
  const stringOperand = testOperands.find((operand) => isNodeOfType(operand, "Literal"));
  if (
    !typeofOperand ||
    !isNodeOfType(typeofOperand, "UnaryExpression") ||
    typeofOperand.operator !== "typeof" ||
    receiverPathKey(typeofOperand.argument as EsTreeNode) !== `${rootIdentifier.name}.className` ||
    !stringOperand ||
    !isNodeOfType(stringOperand, "Literal") ||
    stringOperand.value !== "string"
  ) {
    return null;
  }
  const alternate = stripParenExpression(conditional.alternate);
  if (!isNodeOfType(alternate, "LogicalExpression") || alternate.operator !== "??") return null;
  const fallback = stripParenExpression(alternate.right as EsTreeNode);
  const attributeCall = stripParenExpression(alternate.left as EsTreeNode);
  if (
    !isNodeOfType(fallback, "Literal") ||
    fallback.value !== "" ||
    !isNodeOfType(attributeCall, "CallExpression") ||
    !isNodeOfType(attributeCall.callee, "MemberExpression") ||
    getStaticPropertyName(attributeCall.callee) !== "getAttribute" ||
    receiverPathKey(attributeCall.callee.object as EsTreeNode) !== rootIdentifier.name
  ) {
    return null;
  }
  const attributeName = attributeCall.arguments[0]
    ? stripParenExpression(attributeCall.arguments[0] as EsTreeNode)
    : null;
  return attributeName && isNodeOfType(attributeName, "Literal") && attributeName.value === "class"
    ? rootIdentifier
    : null;
};

const isMatchProvenByFindUpUntilPredicate = (
  assertion: EsTreeNode,
  matchReceiver: EsTreeNode,
  assertedPattern: EsTreeNode,
  context: RuleContext,
): boolean => {
  const resultIdentifier = getRootIdentifier(matchReceiver);
  const resultPath = receiverPathKey(matchReceiver);
  if (!resultIdentifier || !resultPath) return false;
  const isOptionalResultPath = pathUsesOptionalAccess(matchReceiver);
  if (!isDirectFinderMatchConsumer(assertion) && !isOptionalResultPath) return false;
  const resultSymbol = context.scopes.symbolFor(resultIdentifier);
  const initializer = resultSymbol?.initializer
    ? stripParenExpression(resultSymbol.initializer)
    : null;
  if (resultSymbol?.kind !== "const" || !initializer) {
    return false;
  }
  const finderCall = isNodeOfType(initializer, "CallExpression")
    ? initializer
    : isNodeOfType(initializer, "ConditionalExpression")
      ? (() => {
          const alternate = stripParenExpression(initializer.alternate);
          const consequent = stripParenExpression(initializer.consequent);
          const isNullishAlternate =
            (isNodeOfType(alternate, "Literal") && alternate.value === null) ||
            (isNodeOfType(alternate, "Identifier") &&
              alternate.name === "undefined" &&
              context.scopes.isGlobalReference(alternate));
          return isNullishAlternate && isNodeOfType(consequent, "CallExpression")
            ? consequent
            : null;
        })()
      : null;
  if (!finderCall || !isNodeOfType(finderCall, "CallExpression")) return false;
  if (
    !isOptionalResultPath &&
    !isImmediatelyGuardedFinderResult(assertion, resultSymbol, resultPath, context)
  ) {
    return false;
  }
  const finderCallee = stripParenExpression(finderCall.callee as EsTreeNode);
  if (
    !isNodeOfType(finderCallee, "Identifier") ||
    !(
      (context.scopes.symbolFor(finderCallee)?.kind === "import" &&
        getImportedNameFromModule(assertion, finderCallee.name, CLOUDSCAPE_DOM_MODULE) ===
          "findUpUntil") ||
      (finderCallee.name === "findUpUntil" && context.scopes.isGlobalReference(finderCallee))
    )
  ) {
    return false;
  }
  const predicateArgument = finderCall.arguments[1];
  if (!predicateArgument) return false;
  const predicateFunction = resolveExactLocalFunction(
    predicateArgument as EsTreeNode,
    context.scopes,
  );
  if (!predicateFunction || !isFunctionLike(predicateFunction)) return false;
  if (predicateFunction.async || predicateFunction.generator) return false;
  const predicateParameter = predicateFunction.params?.[0];
  if (!isNodeOfType(predicateParameter, "Identifier")) return false;
  const resultRelativePath = resultPath.slice(resultIdentifier.name.length);
  let didProveMatch = false;
  walkAst(predicateFunction.body as EsTreeNode, (child) => {
    if (didProveMatch || isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const callee = stripParenExpression(child.callee as EsTreeNode);
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      getStaticPropertyName(callee) !== "match" ||
      !child.arguments[0] ||
      !areRegexPatternsEquivalent(child.arguments[0] as EsTreeNode, assertedPattern, context)
    ) {
      return;
    }
    let predicateReceiver = stripParenExpression(callee.object as EsTreeNode);
    if (!doesPredicateTruthRequireMatch(child, predicateFunction)) {
      const directResultInitializer = getDirectConstInitializer(resultSymbol);
      const predicatePattern = stripParenExpression(child.arguments[0] as EsTreeNode);
      const consumerPattern = stripParenExpression(assertedPattern);
      const assertedCall = isNodeOfType(assertion, "TSNonNullExpression")
        ? stripParenExpression(assertion.expression)
        : null;
      const predicateBinding = stripParenExpression(predicateArgument as EsTreeNode);
      const predicateSymbol = isNodeOfType(predicateBinding, "Identifier")
        ? context.scopes.symbolFor(predicateBinding)
        : null;
      if (
        isOptionalResultPath ||
        !directResultInitializer ||
        stripParenExpression(directResultInitializer) !== initializer ||
        !isNodeOfType(predicatePattern, "Literal") ||
        !("regex" in predicatePattern) ||
        !predicatePattern.regex ||
        !isNodeOfType(consumerPattern, "Literal") ||
        !("regex" in consumerPattern) ||
        !consumerPattern.regex ||
        !isNodeOfType(assertedCall, "CallExpression") ||
        assertedCall.optional ||
        assertedCall.arguments.length !== 1 ||
        isNodeOfType(assertedCall.arguments[0], "SpreadElement") ||
        !isNodeOfType(assertedCall.callee, "MemberExpression") ||
        assertedCall.callee.optional ||
        assertedCall.callee.computed ||
        context.scopes.symbolFor(finderCallee)?.kind !== "import" ||
        (predicateBinding !== predicateFunction &&
          (predicateSymbol?.kind !== "const" ||
            predicateSymbol.initializer !== predicateFunction ||
            predicateSymbol.references.some((reference) => reference.flag !== "read")))
      ) {
        return;
      }
      const aliasMatch = getReadonlyFinderStringPredicateMatch(
        child,
        predicateFunction,
        context.scopes,
      );
      if (
        !aliasMatch ||
        !isStringTypeofGuardForPath(aliasMatch.stringGuard, aliasMatch.aliasName) ||
        !doesPredicateTruthRequireMatch(child, predicateFunction, aliasMatch.declaration)
      ) {
        return;
      }
      predicateReceiver = aliasMatch.receiver;
    }
    const predicateRoot = getRootIdentifier(predicateReceiver);
    const predicatePath = receiverPathKey(predicateReceiver);
    if (
      predicateRoot?.name === predicateParameter.name &&
      predicatePath?.slice(predicateParameter.name.length) === resultRelativePath
    ) {
      didProveMatch = true;
      return false;
    }
  });
  return didProveMatch;
};

const isMatchProvenByNormalizedFindUpUntilPredicate = (
  assertion: EsTreeNode,
  matchReceiver: EsTreeNode,
  assertedPattern: EsTreeNode,
  context: RuleContext,
): boolean => {
  const normalizedReceiver = stripParenExpression(matchReceiver);
  if (!isNodeOfType(normalizedReceiver, "Identifier")) return false;
  const normalizedReceiverSymbol = context.scopes.symbolFor(normalizedReceiver);
  const normalizedReceiverInitializer = normalizedReceiverSymbol?.initializer
    ? stripParenExpression(normalizedReceiverSymbol.initializer)
    : null;
  const resultIdentifier = normalizedReceiverInitializer
    ? getNormalizedClassNameRoot(normalizedReceiverInitializer)
    : null;
  if (
    normalizedReceiverSymbol?.kind !== "const" ||
    normalizedReceiverSymbol.references.some((reference) => reference.flag !== "read") ||
    !resultIdentifier
  ) {
    return false;
  }
  const resultSymbol = context.scopes.symbolFor(resultIdentifier);
  const finderCall = resultSymbol?.initializer
    ? stripParenExpression(resultSymbol.initializer)
    : null;
  if (
    resultSymbol?.kind !== "const" ||
    resultSymbol.references.some((reference) => reference.flag !== "read") ||
    !finderCall ||
    !isNodeOfType(finderCall, "CallExpression")
  ) {
    return false;
  }
  const finderCallee = stripParenExpression(finderCall.callee as EsTreeNode);
  if (
    !isNodeOfType(finderCallee, "Identifier") ||
    context.scopes.symbolFor(finderCallee)?.kind !== "import" ||
    getImportedNameFromModule(assertion, finderCallee.name, CLOUDSCAPE_DOM_MODULE) !== "findUpUntil"
  ) {
    return false;
  }
  const isResultPresent = isPresenceProvenBeforeNode(assertion, (test) => {
    const expression = stripParenExpression(test);
    return (
      isNodeOfType(expression, "Identifier") &&
      context.scopes.symbolFor(expression)?.id === resultSymbol.id
    );
  });
  if (!isResultPresent) return false;
  const predicateArgument = finderCall.arguments[1];
  const predicateFunction = predicateArgument
    ? resolveExactLocalFunction(predicateArgument as EsTreeNode, context.scopes)
    : null;
  if (
    !predicateFunction ||
    !isFunctionLike(predicateFunction) ||
    predicateFunction.async ||
    predicateFunction.generator
  ) {
    return false;
  }
  const predicateParameter = predicateFunction.params[0];
  if (!isNodeOfType(predicateParameter, "Identifier")) return false;
  let didProveNormalizedMatch = false;
  walkAst(predicateFunction.body as EsTreeNode, (child) => {
    if (didProveNormalizedMatch || isFunctionLike(child)) return false;
    if (
      !isNodeOfType(child, "CallExpression") ||
      !isNodeOfType(child.callee, "MemberExpression") ||
      getStaticPropertyName(child.callee) !== "match" ||
      !child.arguments[0] ||
      !areRegexPatternsEquivalent(child.arguments[0] as EsTreeNode, assertedPattern, context) ||
      (!doesPredicateTruthRequireMatch(child, predicateFunction) &&
        !doesPredicateReturnNormalizedMatch(child, predicateFunction))
    ) {
      return;
    }
    const predicateReceiver = stripParenExpression(child.callee.object as EsTreeNode);
    if (!isNodeOfType(predicateReceiver, "Identifier")) return;
    const predicateReceiverSymbol = context.scopes.symbolFor(predicateReceiver);
    const predicateReceiverInitializer = predicateReceiverSymbol?.initializer
      ? stripParenExpression(predicateReceiverSymbol.initializer)
      : null;
    const predicateRoot = predicateReceiverInitializer
      ? getNormalizedClassNameRoot(predicateReceiverInitializer)
      : null;
    if (
      predicateReceiverSymbol?.kind === "const" &&
      predicateReceiverSymbol.references.every((reference) => reference.flag === "read") &&
      predicateRoot?.name === predicateParameter.name
    ) {
      didProveNormalizedMatch = true;
      return false;
    }
  });
  return didProveNormalizedMatch;
};

// The scope proves the asserted `.find(pred)!` cannot miss: a
// `.some`/`.findIndex` guard with a structurally identical predicate on
// the same receiver (validate-then-extract for arrays, or ensure-then-find
// after a conditional push), or an `.includes(...)` membership check on a
// projection of the same receiver (`const ids = rows.map(r => r.id)`).
const scopeProvesFindMatch = (
  assertion: EsTreeNode,
  findReceiver: EsTreeNode,
  findPredicate: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isStablePredicate(findPredicate, context)) return false;
  return isPresenceProvenBeforeNode(assertion, (test) =>
    testPositivelyContainsCall(test, (call) => {
      const callee = call.callee;
      if (!isNodeOfType(callee, "MemberExpression")) return false;
      const methodName = getStaticPropertyName(callee);
      if (methodName === "some" || methodName === "findIndex") {
        const guardPredicate = call.arguments[0]
          ? stripParenExpression(call.arguments[0] as EsTreeNode)
          : null;
        if (!guardPredicate || !isStablePredicate(guardPredicate, context)) return false;
        if (methodName === "findIndex") {
          const comparison = call.parent;
          if (!comparison || !isNodeOfType(comparison, "BinaryExpression")) return false;
          const otherOperand = comparison.left === call ? comparison.right : comparison.left;
          const negativeOne = stripParenExpression(otherOperand as EsTreeNode);
          const isNegativeOne =
            isNodeOfType(negativeOne, "UnaryExpression") &&
            negativeOne.operator === "-" &&
            isNodeOfType(negativeOne.argument, "Literal") &&
            negativeOne.argument.value === 1;
          if (!isNegativeOne || (comparison.operator !== "!==" && comparison.operator !== "!=")) {
            return false;
          }
        }
        return (
          areNodesLooselyEqual(
            stripParenExpression(callee.object as EsTreeNode),
            stripParenExpression(findReceiver),
          ) &&
          areNodesLooselyEqual(
            call.arguments[0] ? stripParenExpression(call.arguments[0] as EsTreeNode) : null,
            stripParenExpression(findPredicate),
          )
        );
      }
      if (methodName !== "includes") return false;
      const lookupParts = findEqualityLookupParts(findPredicate);
      if (!lookupParts || !areNodesLooselyEqual(call.arguments[0], lookupParts.comparedValue)) {
        return false;
      }
      const includesReceiver = stripParenExpression(callee.object as EsTreeNode);
      if (!isNodeOfType(includesReceiver, "Identifier")) return false;
      const binding = findVariableInitializer(includesReceiver, includesReceiver.name);
      const initializer = binding?.initializer ? stripParenExpression(binding.initializer) : null;
      const projection =
        initializer &&
        isNodeOfType(initializer, "CallExpression") &&
        isNodeOfType(initializer.callee, "MemberExpression")
          ? initializer.arguments[0]
          : null;
      const projectionFunction = projection
        ? resolveExactLocalFunction(projection as EsTreeNode, context.scopes)
        : null;
      const projectionBody =
        projectionFunction &&
        (isNodeOfType(projectionFunction, "ArrowFunctionExpression") ||
          isNodeOfType(projectionFunction, "FunctionExpression"))
          ? singleExpressionPredicateBody(projectionFunction)
          : null;
      const projectionParameter =
        projectionFunction &&
        (isNodeOfType(projectionFunction, "ArrowFunctionExpression") ||
          isNodeOfType(projectionFunction, "FunctionExpression"))
          ? projectionFunction.params[0]
          : null;
      const projectionObject =
        projectionBody && isNodeOfType(projectionBody, "MemberExpression")
          ? stripParenExpression(projectionBody.object as EsTreeNode)
          : null;
      return Boolean(
        initializer &&
        isNodeOfType(initializer, "CallExpression") &&
        isNodeOfType(initializer.callee, "MemberExpression") &&
        getStaticPropertyName(initializer.callee) === "map" &&
        areNodesLooselyEqual(
          stripParenExpression(initializer.callee.object as EsTreeNode),
          stripParenExpression(findReceiver),
        ) &&
        projectionBody &&
        isNodeOfType(projectionBody, "MemberExpression") &&
        isNodeOfType(projectionParameter, "Identifier") &&
        isNodeOfType(projectionObject, "Identifier") &&
        projectionObject.name === projectionParameter.name &&
        getStaticPropertyName(projectionBody) === lookupParts.propertyName,
      );
    }),
  );
};

const isStablePredicate = (predicate: EsTreeNode, context: RuleContext): boolean => {
  const expression = stripParenExpression(predicate);
  if (
    isNodeOfType(expression, "Identifier") &&
    expression.name === "Boolean" &&
    context.scopes.isGlobalReference(expression)
  ) {
    return true;
  }
  const predicateFunction = resolveExactLocalFunction(expression, context.scopes);
  const functionNode =
    predicateFunction && isFunctionLike(predicateFunction)
      ? predicateFunction
      : isFunctionLike(expression)
        ? expression
        : null;
  if (!functionNode) return false;
  let isStable = true;
  walkAst(functionNode.body as EsTreeNode, (child) => {
    if (!isStable) return false;
    if (child !== functionNode.body && isFunctionLike(child)) return false;
    if (
      isNodeOfType(child, "CallExpression") ||
      isNodeOfType(child, "AssignmentExpression") ||
      isNodeOfType(child, "UpdateExpression")
    ) {
      isStable = false;
      return false;
    }
  });
  return isStable;
};

const findEqualityLookupParts = (
  predicate: EsTreeNode,
): { propertyName: string; comparedValue: EsTreeNode } | null => {
  if (
    !isNodeOfType(predicate, "ArrowFunctionExpression") &&
    !isNodeOfType(predicate, "FunctionExpression")
  ) {
    return null;
  }
  const parameter = predicate.params[0];
  const body = singleExpressionPredicateBody(predicate);
  if (
    !isNodeOfType(parameter, "Identifier") ||
    !body ||
    !isNodeOfType(body, "BinaryExpression") ||
    body.operator !== "==="
  ) {
    return null;
  }
  const operandPairs: Array<[EsTreeNode, EsTreeNode]> = [
    [body.left as EsTreeNode, body.right as EsTreeNode],
    [body.right as EsTreeNode, body.left as EsTreeNode],
  ];
  for (const [candidateMember, comparedValue] of operandPairs) {
    const member = stripParenExpression(candidateMember);
    const memberObject = isNodeOfType(member, "MemberExpression")
      ? stripParenExpression(member.object as EsTreeNode)
      : null;
    if (
      isNodeOfType(member, "MemberExpression") &&
      memberObject &&
      isNodeOfType(memberObject, "Identifier") &&
      memberObject.name === parameter.name
    ) {
      const computedProperty = stripParenExpression(member.property as EsTreeNode);
      const propertyName =
        getStaticPropertyName(member) ??
        (member.computed &&
        isNodeOfType(computedProperty, "Literal") &&
        (typeof computedProperty.value === "number" || typeof computedProperty.value === "string")
          ? String(computedProperty.value)
          : null);
      if (propertyName) return { propertyName, comparedValue };
    }
  }
  return null;
};

const isEnsureThenFind = (
  assertion: EsTreeNode,
  findReceiver: EsTreeNode,
  findPredicate: EsTreeNode,
): boolean => {
  const lookupParts = findEqualityLookupParts(findPredicate);
  if (!lookupParts) return false;
  let child = assertion;
  let ancestor = assertion.parent ?? null;
  while (ancestor && !isFunctionLike(ancestor)) {
    if (isNodeOfType(ancestor, "BlockStatement")) {
      const childIndex = ancestor.body.findIndex((statement) => statement === child);
      for (const statement of ancestor.body.slice(0, childIndex)) {
        if (!isNodeOfType(statement, "IfStatement") || statement.alternate) continue;
        const positiveTest = unwrapNegativeGuardForm(statement.test);
        if (!positiveTest || !isNodeOfType(positiveTest, "CallExpression")) continue;
        if (!isNodeOfType(positiveTest.callee, "MemberExpression")) continue;
        if (
          getStaticPropertyName(positiveTest.callee) !== "some" ||
          !areNodesLooselyEqual(positiveTest.callee.object, findReceiver) ||
          !areNodesLooselyEqual(positiveTest.arguments[0], findPredicate)
        ) {
          continue;
        }
        let didPushMatchingValue = false;
        walkAst(statement.consequent, (candidate) => {
          if (didPushMatchingValue || !isNodeOfType(candidate, "CallExpression")) return;
          if (!isNodeOfType(candidate.callee, "MemberExpression")) return;
          if (
            getStaticPropertyName(candidate.callee) !== "push" ||
            !areNodesLooselyEqual(candidate.callee.object, findReceiver)
          ) {
            return;
          }
          const pushedValue = candidate.arguments[0];
          if (!pushedValue || !isNodeOfType(pushedValue as EsTreeNode, "ObjectExpression")) return;
          didPushMatchingValue = (
            pushedValue as EsTreeNodeOfType<"ObjectExpression">
          ).properties.some(
            (property) =>
              isNodeOfType(property, "Property") &&
              !property.computed &&
              ((isNodeOfType(property.key, "Identifier") &&
                property.key.name === lookupParts.propertyName) ||
                (isNodeOfType(property.key, "Literal") &&
                  property.key.value === lookupParts.propertyName)) &&
              areNodesLooselyEqual(property.value, lookupParts.comparedValue),
          );
        });
        if (didPushMatchingValue) return true;
      }
    }
    child = ancestor;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

const getReceiverRootIdentifier = (node: EsTreeNode): EsTreeNodeOfType<"Identifier"> | null => {
  let target = stripParenExpression(node);
  while (isNodeOfType(target, "MemberExpression")) {
    target = stripParenExpression(target.object as EsTreeNode);
  }
  return isNodeOfType(target, "Identifier") ? target : null;
};

const getReceiverStatePath = (node: EsTreeNode): string | null => {
  const target = stripParenExpression(node);
  if (isNodeOfType(target, "Identifier")) return target.name;
  if (!isNodeOfType(target, "MemberExpression")) return null;
  const objectPath = getReceiverStatePath(target.object as EsTreeNode);
  if (!objectPath) return null;
  return `${objectPath}.${getStaticPropertyName(target) ?? "*"}`;
};

const doesReceiverStateChangeBeforeAssertion = (
  ownerFunction: EsTreeNode,
  receiver: EsTreeNode,
  startOffset: number,
  assertion: EsTreeNode,
  context: RuleContext,
): boolean => {
  const receiverRoot = getReceiverRootIdentifier(receiver);
  const receiverSymbol = receiverRoot ? context.scopes.symbolFor(receiverRoot) : null;
  const receiverPath = getReceiverStatePath(receiver);
  if (!receiverRoot || !receiverSymbol || !receiverPath) return true;
  const receiverAliasPaths = new Map([[receiverSymbol.id, receiverRoot.name]]);
  let didAddAlias = true;
  while (didAddAlias) {
    didAddAlias = false;
    walkAst(ownerFunction, (child) => {
      if (child !== ownerFunction && isFunctionLike(child)) return false;
      if (
        !isNodeOfType(child, "VariableDeclarator") ||
        !isNodeOfType(child.id, "Identifier") ||
        !child.init
      ) {
        return;
      }
      const initializer = stripParenExpression(child.init as EsTreeNode);
      if (
        !isNodeOfType(initializer, "Identifier") &&
        !isNodeOfType(initializer, "MemberExpression")
      ) {
        return;
      }
      const initializerRoot = getReceiverRootIdentifier(initializer);
      const initializerSymbol = initializerRoot ? context.scopes.symbolFor(initializerRoot) : null;
      const initializerBasePath = initializerSymbol
        ? receiverAliasPaths.get(initializerSymbol.id)
        : null;
      const initializerPath = getReceiverStatePath(initializer);
      if (!initializerRoot || !initializerBasePath || !initializerPath) return;
      const aliasSymbol = context.scopes.symbolFor(child.id);
      if (aliasSymbol && !receiverAliasPaths.has(aliasSymbol.id)) {
        const initializerSuffix = initializerPath.slice(initializerRoot.name.length);
        receiverAliasPaths.set(aliasSymbol.id, `${initializerBasePath}${initializerSuffix}`);
        didAddAlias = true;
      }
    });
  }

  let didChangeReceiverState = false;
  walkAst(ownerFunction, (child) => {
    if (didChangeReceiverState) return false;
    if (child !== ownerFunction && isFunctionLike(child)) return false;
    if (child.range[0] <= startOffset || child.range[0] >= assertion.range[0]) return;
    if (isNodeOfType(child, "CallExpression")) {
      didChangeReceiverState = true;
      return false;
    }
    const mutationTarget =
      isNodeOfType(child, "AssignmentExpression") ||
      isNodeOfType(child, "UpdateExpression") ||
      (isNodeOfType(child, "UnaryExpression") && child.operator === "delete")
        ? stripParenExpression(
            (isNodeOfType(child, "AssignmentExpression")
              ? child.left
              : child.argument) as EsTreeNode,
          )
        : null;
    const mutationRoot = mutationTarget ? getReceiverRootIdentifier(mutationTarget) : null;
    const mutationSymbol = mutationRoot ? context.scopes.symbolFor(mutationRoot) : null;
    const mutationBasePath = mutationSymbol ? receiverAliasPaths.get(mutationSymbol.id) : null;
    const mutationPath = mutationTarget ? getReceiverStatePath(mutationTarget) : null;
    if (mutationRoot && mutationBasePath && mutationPath) {
      const mutationSuffix = mutationPath.slice(mutationRoot.name.length);
      const canonicalMutationPath = `${mutationBasePath}${mutationSuffix}`;
      if (
        canonicalMutationPath !== receiverPath &&
        !canonicalMutationPath.startsWith(`${receiverPath}.`) &&
        !receiverPath.startsWith(`${canonicalMutationPath}.`)
      ) {
        return;
      }
      didChangeReceiverState = true;
      return false;
    }
  });
  return didChangeReceiverState;
};

const isFindProvenByGuardedMaximum = (
  assertion: EsTreeNode,
  findReceiver: EsTreeNode,
  findPredicate: EsTreeNode,
  context: RuleContext,
): boolean => {
  const findLookup = findEqualityLookupParts(findPredicate);
  const maximumIdentifier = findLookup ? stripParenExpression(findLookup.comparedValue) : null;
  if (!findLookup || !maximumIdentifier || !isNodeOfType(maximumIdentifier, "Identifier")) {
    return false;
  }
  const maximumSymbol = context.scopes.symbolFor(maximumIdentifier);
  const maximumInitializer = maximumSymbol?.initializer
    ? stripParenExpression(maximumSymbol.initializer)
    : null;
  if (
    maximumSymbol?.kind !== "const" ||
    maximumSymbol.references.some((reference) => reference.flag !== "read") ||
    !maximumInitializer ||
    !isNodeOfType(maximumInitializer, "CallExpression") ||
    !isNodeOfType(maximumInitializer.callee, "MemberExpression") ||
    getStaticPropertyName(maximumInitializer.callee) !== "reduce"
  ) {
    return false;
  }
  const filterCall = stripParenExpression(maximumInitializer.callee.object as EsTreeNode);
  if (
    !isNodeOfType(filterCall, "CallExpression") ||
    !isNodeOfType(filterCall.callee, "MemberExpression") ||
    getStaticPropertyName(filterCall.callee) !== "filter" ||
    !areNodesLooselyEqual(filterCall.callee.object, findReceiver)
  ) {
    return false;
  }
  const filterPredicate = filterCall.arguments[0]
    ? stripParenExpression(filterCall.arguments[0] as EsTreeNode)
    : null;
  if (!filterPredicate || !isStablePredicate(filterPredicate, context)) return false;

  const reducerArgument = maximumInitializer.arguments[0]
    ? stripParenExpression(maximumInitializer.arguments[0] as EsTreeNode)
    : null;
  const reducerFunction = reducerArgument
    ? resolveExactLocalFunction(reducerArgument, context.scopes)
    : null;
  const initialValue = maximumInitializer.arguments[1]
    ? stripParenExpression(maximumInitializer.arguments[1] as EsTreeNode)
    : null;
  if (
    !reducerFunction ||
    !isFunctionLike(reducerFunction) ||
    reducerFunction.async ||
    reducerFunction.generator ||
    !initialValue ||
    !isNodeOfType(initialValue, "Literal") ||
    typeof initialValue.value !== "number"
  ) {
    return false;
  }
  const accumulatorParameter = reducerFunction.params[0];
  const itemParameter = reducerFunction.params[1];
  const reducerBody = singleExpressionPredicateBody(reducerFunction);
  if (
    !isNodeOfType(accumulatorParameter, "Identifier") ||
    !isNodeOfType(itemParameter, "Identifier") ||
    !reducerBody ||
    !isNodeOfType(reducerBody, "CallExpression") ||
    !isNodeOfType(reducerBody.callee, "MemberExpression") ||
    getStaticPropertyName(reducerBody.callee) !== "max"
  ) {
    return false;
  }
  const mathReceiver = stripParenExpression(reducerBody.callee.object as EsTreeNode);
  if (
    !isNodeOfType(mathReceiver, "Identifier") ||
    mathReceiver.name !== "Math" ||
    !context.scopes.isGlobalReference(mathReceiver) ||
    reducerBody.arguments.length !== 2
  ) {
    return false;
  }
  const accumulatorArgument = reducerBody.arguments.find((argument) => {
    const expression = stripParenExpression(argument as EsTreeNode);
    return isNodeOfType(expression, "Identifier") && expression.name === accumulatorParameter.name;
  });
  const itemMemberArgument = reducerBody.arguments.find((argument) => {
    const expression = stripParenExpression(argument as EsTreeNode);
    const rootIdentifier = getRootIdentifier(expression);
    return (
      isNodeOfType(expression, "MemberExpression") &&
      rootIdentifier?.name === itemParameter.name &&
      receiverPathKey(expression)?.slice(itemParameter.name.length + 1) === findLookup.propertyName
    );
  });
  if (!accumulatorArgument || !itemMemberArgument) return false;

  const receiverPath = receiverPathKey(findReceiver);
  if (!receiverPath) return false;
  let ownerFunction: EsTreeNode | null = assertion.parent ?? null;
  while (ownerFunction && !isFunctionLike(ownerFunction)) {
    ownerFunction = ownerFunction.parent ?? null;
  }
  if (!ownerFunction || !isFunctionLike(ownerFunction)) return false;
  const maximumEnd = maximumInitializer.range[1];
  if (
    doesReceiverStateChangeBeforeAssertion(
      ownerFunction.body as EsTreeNode,
      findReceiver,
      maximumEnd,
      assertion,
      context,
    )
  ) {
    return false;
  }

  return isPresenceProvenBeforeNode(assertion, (test) => {
    const comparison = stripParenExpression(test);
    if (!isNodeOfType(comparison, "BinaryExpression")) return false;
    const operandPairs: Array<[EsTreeNode, EsTreeNode, string]> = [
      [comparison.left as EsTreeNode, comparison.right as EsTreeNode, comparison.operator],
      [
        comparison.right as EsTreeNode,
        comparison.left as EsTreeNode,
        comparison.operator === "<" ? ">" : comparison.operator === ">" ? "<" : comparison.operator,
      ],
    ];
    return operandPairs.some(([candidateMaximum, candidateInitial, operator]) => {
      const candidateMaximumIdentifier = stripParenExpression(candidateMaximum);
      return (
        operator === ">" &&
        isNodeOfType(candidateMaximumIdentifier, "Identifier") &&
        context.scopes.symbolFor(candidateMaximumIdentifier)?.id === maximumSymbol.id &&
        areNodesLooselyEqual(stripParenExpression(candidateInitial), initialValue)
      );
    });
  });
};

const isDefinitelyNonNullishMapValue = (value: EsTreeNode | undefined): boolean => {
  if (!value) return false;
  const expression = stripParenExpression(value);
  if (isNodeOfType(expression, "Literal")) return expression.value !== null;
  if (
    isNodeOfType(expression, "ObjectExpression") ||
    isNodeOfType(expression, "ArrayExpression") ||
    isNodeOfType(expression, "ArrowFunctionExpression") ||
    isNodeOfType(expression, "FunctionExpression") ||
    isNodeOfType(expression, "ClassExpression") ||
    isNodeOfType(expression, "NewExpression") ||
    isNodeOfType(expression, "TemplateLiteral")
  ) {
    return true;
  }
  if (isNodeOfType(expression, "ConditionalExpression")) {
    return (
      isDefinitelyNonNullishMapValue(expression.consequent) &&
      isDefinitelyNonNullishMapValue(expression.alternate)
    );
  }
  return false;
};

const unwrapFalseBooleanGuard = (test: EsTreeNode): EsTreeNode | null => {
  const expression = stripParenExpression(test);
  if (isNodeOfType(expression, "LogicalExpression") && expression.operator === "||") {
    return (
      unwrapFalseBooleanGuard(expression.left as EsTreeNode) ??
      unwrapFalseBooleanGuard(expression.right as EsTreeNode)
    );
  }
  if (isNodeOfType(expression, "UnaryExpression") && expression.operator === "!") {
    return stripParenExpression(expression.argument);
  }
  if (!isNodeOfType(expression, "BinaryExpression")) return null;
  const operandPairs: Array<[EsTreeNode, EsTreeNode]> = [
    [expression.left as EsTreeNode, expression.right as EsTreeNode],
    [expression.right as EsTreeNode, expression.left as EsTreeNode],
  ];
  for (const [candidateGuard, candidateBoolean] of operandPairs) {
    const booleanValue = stripParenExpression(candidateBoolean);
    if (!isNodeOfType(booleanValue, "Literal") || typeof booleanValue.value !== "boolean") continue;
    const comparisonProvesFalse =
      ((expression.operator === "===" || expression.operator === "==") &&
        booleanValue.value === false) ||
      ((expression.operator === "!==" || expression.operator === "!=") &&
        booleanValue.value === true);
    if (comparisonProvesFalse) return stripParenExpression(candidateGuard);
  }
  return null;
};

const isEnsureThenMapGet = (
  assertion: EsTreeNode,
  receiver: EsTreeNodeOfType<"Identifier">,
  lookupKey: EsTreeNode,
  context: RuleContext,
): boolean => {
  const stableLookupKey = stripParenExpression(lookupKey);
  const lookupKeyRoot = isNodeOfType(stableLookupKey, "MemberExpression")
    ? getRootIdentifier(stableLookupKey)
    : null;
  const lookupKeySymbol = isNodeOfType(stableLookupKey, "Identifier")
    ? context.scopes.symbolFor(stableLookupKey)
    : lookupKeyRoot
      ? context.scopes.symbolFor(lookupKeyRoot)
      : null;
  if (
    !isNodeOfType(stableLookupKey, "Identifier") &&
    !isNodeOfType(stableLookupKey, "Literal") &&
    (!isNodeOfType(stableLookupKey, "MemberExpression") ||
      !lookupKeyRoot ||
      lookupKeySymbol?.kind !== "const")
  ) {
    return false;
  }
  const receiverSymbol = context.scopes.symbolFor(receiver);
  if (!receiverSymbol) return false;
  const receiverMatches = (candidate: EsTreeNode): boolean => {
    const target = stripParenExpression(candidate);
    return (
      isNodeOfType(target, "Identifier") &&
      context.scopes.symbolFor(target)?.id === receiverSymbol.id
    );
  };
  let child = assertion;
  let ancestor = assertion.parent ?? null;
  while (ancestor && !isFunctionLike(ancestor)) {
    if (isNodeOfType(ancestor, "BlockStatement")) {
      const childIndex = ancestor.body.findIndex((statement) => statement === child);
      for (const statement of ancestor.body.slice(0, childIndex)) {
        if (!isNodeOfType(statement, "IfStatement") || statement.alternate) continue;
        const missingKeyTest = unwrapFalseBooleanGuard(statement.test);
        if (
          !missingKeyTest ||
          !isNodeOfType(missingKeyTest, "CallExpression") ||
          !isNodeOfType(missingKeyTest.callee, "MemberExpression") ||
          getStaticPropertyName(missingKeyTest.callee) !== "has" ||
          !receiverMatches(missingKeyTest.callee.object) ||
          !areNodesLooselyEqual(missingKeyTest.arguments[0], lookupKey)
        ) {
          continue;
        }

        const populationCalls: EsTreeNodeOfType<"CallExpression">[] = [];
        walkAst(statement.consequent, (candidate) => {
          if (isFunctionLike(candidate)) return false;
          if (populationCalls.length > 0 || !isNodeOfType(candidate, "CallExpression")) return;
          if (!isNodeOfType(candidate.callee, "MemberExpression")) return;
          if (
            getStaticPropertyName(candidate.callee) === "set" &&
            receiverMatches(candidate.callee.object) &&
            areNodesLooselyEqual(candidate.arguments[0], lookupKey) &&
            isDefinitelyNonNullishMapValue(candidate.arguments[1]) &&
            isUnconditionallyBefore(candidate, assertion, statement.consequent)
          ) {
            populationCalls.push(candidate);
          }
        });
        const populationCall = populationCalls[0];
        if (!populationCall) continue;
        const populationCallStart = populationCall.range[0];

        const didWriteLookupKey =
          Boolean(
            lookupKeySymbol?.references.some(
              (reference) =>
                reference.flag !== "read" &&
                reference.identifier.range[0] > populationCallStart &&
                reference.identifier.range[0] < assertion.range[0],
            ),
          ) ||
          Boolean(
            lookupKeySymbol &&
            isNodeOfType(stableLookupKey, "MemberExpression") &&
            subtreeWritesSymbol(
              ancestor,
              new Set([lookupKeySymbol.id]),
              context,
              undefined,
              assertion,
            ),
          );
        if (didWriteLookupKey) continue;

        const didWriteReceiver = receiverSymbol.references.some(
          (reference) =>
            reference.flag !== "read" &&
            reference.identifier.range[0] > populationCallStart &&
            reference.identifier.range[0] < assertion.range[0],
        );
        if (didWriteReceiver) continue;

        const wasEntryInvalidated = indexedRelevantCalls(ancestor).some((laterCall) => {
          if (
            laterCall.range[0] <= populationCallStart ||
            laterCall.range[0] >= assertion.range[0] ||
            !isNodeOfType(laterCall.callee, "MemberExpression") ||
            !receiverMatches(laterCall.callee.object)
          ) {
            return false;
          }
          const laterMethodName = getStaticPropertyName(laterCall.callee);
          return (
            laterMethodName === "clear" ||
            (laterMethodName === "delete" &&
              areNodesLooselyEqual(laterCall.arguments[0], lookupKey))
          );
        });
        if (!wasEntryInvalidated) return true;
      }
    }
    child = ancestor;
    ancestor = ancestor.parent ?? null;
  }
  return false;
};

const isPredicateArgument = (
  node: EsTreeNode | null | undefined,
  context: RuleContext,
): boolean => {
  if (!node) return false;
  const expression = stripParenExpression(node);
  if (
    isNodeOfType(expression, "ArrowFunctionExpression") ||
    isNodeOfType(expression, "FunctionExpression")
  ) {
    return true;
  }
  if (!isNodeOfType(expression, "Identifier")) return false;
  if (expression.name === "Boolean" && context.scopes.isGlobalReference(expression)) return true;
  return Boolean(resolveExactLocalFunction(expression, context.scopes));
};

const literalValueKey = (node: EsTreeNode): string | null => {
  const expression = stripParenExpression(node);
  if (!isNodeOfType(expression, "Literal")) return null;
  if (
    typeof expression.value !== "string" &&
    typeof expression.value !== "number" &&
    typeof expression.value !== "boolean"
  ) {
    return null;
  }
  return `${typeof expression.value}:${String(expression.value)}`;
};

const collectLiteralUnionValues = (
  typeNode: EsTreeNode,
  context: RuleContext,
): Set<string> | null => {
  let expression = typeNode;
  if (expression.type === "TSTypeAnnotation" && "typeAnnotation" in expression) {
    expression = expression.typeAnnotation as EsTreeNode;
  }
  if (expression.type === "TSTypeReference" && "typeName" in expression) {
    const typeName = expression.typeName as EsTreeNode;
    if (!isNodeOfType(typeName, "Identifier")) return null;
    const typeSymbol = context.scopes.symbolFor(typeName);
    let declaration = typeSymbol?.declarationNode ?? null;
    if (!declaration) {
      const program = findProgramRoot(typeNode);
      declaration =
        program?.body.find(
          (candidate) =>
            candidate.type === "TSTypeAliasDeclaration" &&
            "id" in candidate &&
            isNodeOfType(candidate.id as EsTreeNode, "Identifier") &&
            candidate.id.name === typeName.name,
        ) ?? null;
    }
    if (
      !declaration ||
      declaration.type !== "TSTypeAliasDeclaration" ||
      !("typeAnnotation" in declaration)
    ) {
      return null;
    }
    expression = declaration.typeAnnotation as EsTreeNode;
  }
  const unionMembers =
    expression.type === "TSUnionType" && "types" in expression
      ? (expression.types as EsTreeNode[])
      : [expression];
  const values = new Set<string>();
  for (const member of unionMembers) {
    if (member.type !== "TSLiteralType" || !("literal" in member)) return null;
    const valueKey = literalValueKey(member.literal as EsTreeNode);
    if (!valueKey) return null;
    values.add(valueKey);
  }
  return values.size > 0 ? values : null;
};

const isExhaustiveLiteralTupleMapping = (
  findReceiver: EsTreeNode,
  findPredicate: EsTreeNode,
  context: RuleContext,
): boolean => {
  const receiver = stripParenExpression(findReceiver);
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const receiverSymbol = context.scopes.symbolFor(receiver);
  if (
    !receiverSymbol ||
    receiverSymbol.kind !== "const" ||
    receiverSymbol.references.some((reference) => reference.flag !== "read")
  ) {
    return false;
  }
  const program = findProgramRoot(receiver);
  if (program && subtreeWritesSymbol(program, new Set([receiverSymbol.id]), context)) return false;
  const hasMutatingCall = receiverSymbol.references.some((reference) => {
    const member = reference.identifier.parent;
    const call = member?.parent;
    return Boolean(
      member &&
      isNodeOfType(member, "MemberExpression") &&
      member.object === reference.identifier &&
      call &&
      isNodeOfType(call, "CallExpression") &&
      call.callee === member &&
      MUTATING_ARRAY_METHOD_NAMES.has(getStaticPropertyName(member) ?? ""),
    );
  });
  if (hasMutatingCall) return false;
  const table = receiverSymbol.initializer
    ? stripParenExpression(receiverSymbol.initializer)
    : null;
  if (!table || !isNodeOfType(table, "ArrayExpression") || table.elements.length === 0) {
    return false;
  }
  const lookup = findEqualityLookupParts(findPredicate);
  if (!lookup || lookup.propertyName !== "0") return false;
  const comparedValue = stripParenExpression(lookup.comparedValue);
  if (!isNodeOfType(comparedValue, "Identifier")) return false;
  const comparedSymbol = context.scopes.symbolFor(comparedValue);
  if (
    !comparedSymbol ||
    comparedSymbol.references.some((reference) => reference.flag !== "read") ||
    !("typeAnnotation" in comparedSymbol.bindingIdentifier) ||
    !comparedSymbol.bindingIdentifier.typeAnnotation
  ) {
    return false;
  }
  const expectedValues = collectLiteralUnionValues(
    comparedSymbol.bindingIdentifier.typeAnnotation as EsTreeNode,
    context,
  );
  if (!expectedValues) return false;
  const tableValues = new Set<string>();
  for (const element of table.elements) {
    const tuple = element ? stripParenExpression(element as EsTreeNode) : null;
    if (!tuple || !isNodeOfType(tuple, "ArrayExpression")) return false;
    const keyElement = tuple.elements[0];
    if (!keyElement) return false;
    const valueKey = literalValueKey(keyElement as EsTreeNode);
    if (!valueKey) return false;
    tableValues.add(valueKey);
  }
  return (
    tableValues.size === expectedValues.size &&
    [...expectedValues].every((value) => tableValues.has(value))
  );
};

export const noNonNullAssertionOnMaybeUndefinedResult = defineRule({
  id: "no-non-null-assertion-on-maybe-undefined-result",
  title: "Non-null assertion on a maybe-undefined result",
  severity: "warn",
  category: "Correctness",
  recommendation:
    "Drop the `!` on `.find`/`.match`/`.get` results and handle the miss (optional chaining, a guard, or a fallback). These built-ins return `undefined`/`null` when nothing matches, so the assertion just moves the crash one line later.",
  create: (context: RuleContext) => {
    const skipTestlikeFile = isTestlikeFilename(context.filename);
    let matchPrototypeExposure: boolean | undefined;
    return {
      TSNonNullExpression(node: EsTreeNodeOfType<"TSNonNullExpression">) {
        if (skipTestlikeFile) return;
        if (!isObjectOfMemberAccess(node as EsTreeNode)) return;
        const inner = stripParenExpression(node.expression as EsTreeNode);
        if (!isNodeOfType(inner, "CallExpression")) return;
        const callee = inner.callee;
        if (!isNodeOfType(callee, "MemberExpression")) return;
        const methodName = getStaticPropertyName(callee);
        if (!methodName) return;
        const message = NO_MATCH_MESSAGES[methodName];
        if (!message) return;

        const args = inner.arguments ?? [];
        if (methodName === "find" || methodName === "findLast") {
          const predicate = args[0] ? stripParenExpression(args[0]) : null;
          if (!isPredicateArgument(predicate, context)) return;
          const findReceiver = callee.object as EsTreeNode;
          if (predicate && isExhaustiveLiteralTupleMapping(findReceiver, predicate, context)) {
            return;
          }
          if (
            predicate &&
            scopeProvesFindMatch(node as EsTreeNode, findReceiver, predicate, context)
          ) {
            return;
          }
          if (
            predicate &&
            isFindProvenByGuardedMaximum(node as EsTreeNode, findReceiver, predicate, context)
          ) {
            return;
          }
          if (predicate && isEnsureThenFind(node as EsTreeNode, findReceiver, predicate)) return;
        }
        if (methodName === "match") {
          if (isProvenLiteralMatchCapture(node, inner)) {
            matchPrototypeExposure ??= hasMatchPrototypeExposure(context);
            if (!matchPrototypeExposure) return;
          }

          if (isAlwaysMatchingLiteralStarRegexCall(inner, context)) return;
          const matchReceiver = callee.object as EsTreeNode;
          const pattern = args[0] ? stripParenExpression(args[0]) : null;
          if (
            pattern &&
            isNodeOfType(pattern, "Literal") &&
            "regex" in pattern &&
            isAlwaysMatchingRegexPattern(pattern.regex?.pattern, pattern.regex?.flags)
          ) {
            return;
          }
          const regexKey = pattern ? regexComparableKey(pattern, context) : null;
          if (
            pattern &&
            isGuardedAnchoredCharacterMatch(node as EsTreeNode, matchReceiver, pattern)
          ) {
            return;
          }
          if (
            pattern &&
            regexKey &&
            isMatchProvenByFindUpUntilPredicate(node as EsTreeNode, matchReceiver, pattern, context)
          ) {
            return;
          }
          if (
            pattern &&
            regexKey &&
            isMatchProvenByNormalizedFindUpUntilPredicate(
              node as EsTreeNode,
              matchReceiver,
              pattern,
              context,
            )
          ) {
            return;
          }
          if (
            regexKey &&
            scopeProvesMatchTested(node as EsTreeNode, regexKey, matchReceiver, context)
          ) {
            return;
          }
        }
        if (methodName === "get") {
          const key = args[0] ? stripParenExpression(args[0]) : null;
          if (!key) return;
          const receiver = stripParenExpression(callee.object as EsTreeNode);
          if (!isNodeOfType(receiver, "Identifier")) return;
          if (!scopeDeclaresEmptyMap(receiver, context)) return;
          if (scopeProvesKeyPresence(node, receiver, key, context)) return;
          if (isEnsureThenMapGet(node, receiver, key, context)) return;
          if (isImmediatelyGuardedMapGet(node, context)) return;
        }

        context.report({ node, message });
      },
    };
  },
});
