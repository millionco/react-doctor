import { isAppendOnlyExternalStoreMap } from "./utils/is-append-only-external-store-map.js";
import { isFixedLiteralJsxReductionKey } from "./utils/is-fixed-literal-jsx-reduction-key.js";
import { isMemoizedCountSlotMap } from "../../utils/is-memoized-count-slot-map.js";
import { isClosedLiteralTextPlaceholder } from "../../utils/is-closed-literal-text-placeholder.js";
import { hasFixedAnimatedSlotKeys } from "./utils/has-fixed-animated-slot-keys.js";
import { isEmblaPositionButton } from "../../utils/is-embla-position-button.js";
import { isReactPropRegExpTextLeaf } from "../../utils/is-react-prop-regexp-text-leaf.js";
import { isArrayApplyPlaceholderMap } from "../../utils/is-array-apply-placeholder-map.js";
import { STRING_SPLIT_MAX_ARGUMENT_COUNT } from "../../constants/thresholds.js";
import { isPrimitiveStringTokenSplitChild } from "./utils/is-primitive-string-token-split-child.js";
import { isClosedPrimitiveTextLeafKey } from "./utils/is-closed-primitive-text-leaf-key.js";
import { isClosedEditableStringPositionKey } from "./utils/is-closed-editable-string-position-key.js";
import { isInheritedStringTokenReceiver } from "../../utils/is-inherited-string-token-receiver.js";
import { isLiteralJsonTextKey } from "../../utils/is-literal-json-text-key.js";
import { createClosedJsonSnapshotOrdinalMap } from "../../utils/is-closed-json-snapshot-ordinal-map.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isClosedLocalTextWrapperKey } from "./utils/is-closed-local-text-wrapper-key.js";
import { createClosedRegExpTokenCheck } from "../../utils/create-closed-regexp-token-check.js";
import { hasOnlyJsxKeyIndexReads } from "../../utils/has-only-jsx-key-index-reads.js";
import { isIndexQuantityOption } from "../../utils/is-index-quantity-option.js";
import { isJsxFragmentElement } from "../../utils/is-jsx-fragment-element.js";
import { isPrimitiveAccumulator } from "../../utils/is-primitive-accumulator.js";
import { isLocalRecordStringMember } from "../../utils/is-local-record-string-member.js";
import { isFixedTextMap } from "../../utils/is-fixed-text-map.js";
import { isFixedGeneratedOrdinalKey } from "../../utils/is-fixed-generated-ordinal-key.js";
import { isPositionOnlyMap } from "../../utils/is-position-only-map.js";
import { isPlaceholderIndexProjectionMap } from "../../utils/is-placeholder-index-projection-map.js";
import { isStableRepeatedTextTupleMap } from "../../utils/is-stable-repeated-text-tuple-map.js";
import { isPositionOnlyTextReplacement } from "../../utils/is-position-only-text-replacement.js";
import { isFixedIntrinsicJsxMap } from "../../utils/is-fixed-intrinsic-jsx-map.js";
import { hasVerifiedViteGeometryProject } from "../../utils/read-verified-vite-geometry-project.js";
import { isClosedGeneratedGeometrySlotMap } from "../../utils/is-closed-generated-geometry-slot-map.js";
import { getStaticObjectPropertyValue } from "../../utils/get-static-object-property-value.js";
import { getNonNullishGuardedKeyValue } from "../../utils/get-non-nullish-guarded-key-value.js";
import { getStaticKeyName } from "../../utils/get-static-key-name.js";
import { getClosedMemoArrayFromSource } from "../../utils/get-closed-memo-array-from-source.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { isReactApiCall } from "../../utils/is-react-api-call.js";
import { findEnclosingClass } from "../../utils/find-enclosing-class.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { INDEX_PARAMETER_NAMES } from "../../constants/react.js";
import { areExpressionsStructurallyEqual } from "../../utils/are-expressions-structurally-equal.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { findSameFileTypeDeclarations } from "../../utils/find-same-file-type-declaration.js";
import { getRootIdentifierName } from "../../utils/get-root-identifier-name.js";
import { collectPatternNames } from "../../utils/collect-pattern-names.js";
import { findVariableInitializer } from "../../utils/find-variable-initializer.js";
import { getImportBindingForName } from "../../utils/find-import-source-for-name.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isClosedPageLinkGroup } from "../../utils/is-closed-page-link-group.js";
import { isConstDeclaredBinding } from "../../utils/is-const-declared-binding.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import {
  containsStatefulDescendant,
  hasOpaqueHtmlAttribute,
  hasStatefulHtmlAttribute,
  PURE_SVG_PRIMITIVE_TAGS,
  STATELESS_HTML_LEAF_TAGS,
} from "../../utils/jsx-stateless-leaf.js";

const STRING_COERCION_FUNCTIONS = new Set(["String", "Number"]);

// Inline text-run elements: an index-keyed sequence of these renders
// decomposed text (syntax-highlight tokens, ANSI-decoded fragments) whose
// position IS its identity, matching the string-derived carve-out in
// spirit. Block/list rows (`li`, `tr`, `div`) stay conservative — their
// items are data records that can carry real identity.
const INLINE_TEXT_LEAF_TAGS = new Set([
  "span",
  "b",
  "i",
  "em",
  "strong",
  "small",
  "mark",
  "del",
  "ins",
  "sub",
  "sup",
  "u",
  "s",
  "code",
  "kbd",
  "samp",
  "var",
  "abbr",
  "cite",
  "q",
  "bdi",
  "bdo",
  "time",
  "data",
]);

const ITERATOR_METHOD_NAMES = new Set(["map", "flatMap", "forEach"]);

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

const TYPE_RESOLUTION_DEPTH_LIMIT = 4;

const ARITHMETIC_KEY_OPERATORS = new Set(["+", "-", "*", "/", "%"]);
const bindingMutationResultsByProgram = new WeakMap<EsTreeNode, Map<EsTreeNode, boolean>>();

interface StaticKeyBranchValue {
  isNullish: boolean | null;
  isTruthy: boolean | null;
}

const UNKNOWN_STATIC_KEY_BRANCH_VALUE: StaticKeyBranchValue = {
  isNullish: null,
  isTruthy: null,
};

const mergeStaticKeyBranchValues = (
  firstValue: StaticKeyBranchValue,
  secondValue: StaticKeyBranchValue,
): StaticKeyBranchValue => ({
  isNullish: firstValue.isNullish === secondValue.isNullish ? firstValue.isNullish : null,
  isTruthy: firstValue.isTruthy === secondValue.isTruthy ? firstValue.isTruthy : null,
});

const readStaticKeyBranchValue = (
  expression: EsTreeNode,
  depth: number,
): StaticKeyBranchValue | null => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return null;
  const node = stripParenExpression(expression);
  if (isNodeOfType(node, "Literal")) {
    return {
      isNullish: node.value === null,
      isTruthy: Boolean(node.value),
    };
  }
  if (
    isNodeOfType(node, "ArrayExpression") ||
    isNodeOfType(node, "ObjectExpression") ||
    isNodeOfType(node, "ArrowFunctionExpression") ||
    isNodeOfType(node, "FunctionExpression") ||
    isNodeOfType(node, "ClassExpression") ||
    isNodeOfType(node, "NewExpression")
  ) {
    return { isNullish: false, isTruthy: true };
  }
  if (isNodeOfType(node, "TemplateLiteral")) {
    const hasStaticContent = (node.quasis ?? []).some(
      (quasi) => typeof quasi.value?.cooked === "string" && quasi.value.cooked.length > 0,
    );
    return {
      isNullish: false,
      isTruthy: hasStaticContent ? true : null,
    };
  }
  if (isNodeOfType(node, "BinaryExpression")) {
    return { isNullish: false, isTruthy: null };
  }
  if (isNodeOfType(node, "Identifier")) {
    const binding = findVariableInitializer(node, node.name);
    if (!binding) {
      if (node.name === "undefined") return { isNullish: true, isTruthy: false };
      if (node.name === "NaN") return { isNullish: false, isTruthy: false };
      if (node.name === "Infinity") return { isNullish: false, isTruthy: true };
      return null;
    }
    if (!isConstDeclaredBinding(binding) || !binding.initializer) return null;
    const declarator = binding.bindingIdentifier.parent;
    if (
      !declarator ||
      !isNodeOfType(declarator, "VariableDeclarator") ||
      declarator.id !== binding.bindingIdentifier ||
      declarator.init !== binding.initializer
    ) {
      return null;
    }
    return readStaticKeyBranchValue(binding.initializer, depth + 1);
  }
  if (isNodeOfType(node, "CallExpression") && isNodeOfType(node.callee, "Identifier")) {
    const hasLocalBinding = Boolean(findVariableInitializer(node.callee, node.callee.name));
    if (!hasLocalBinding && STRING_COERCION_FUNCTIONS.has(node.callee.name)) {
      return { isNullish: false, isTruthy: null };
    }
  }
  if (isNodeOfType(node, "UnaryExpression")) {
    if (node.operator === "void") return { isNullish: true, isTruthy: false };
    if (node.operator === "typeof") return { isNullish: false, isTruthy: true };
    if (node.operator === "+" || node.operator === "-" || node.operator === "~") {
      return { isNullish: false, isTruthy: null };
    }
    if (node.operator !== "!") return null;
    const argumentValue = readStaticKeyBranchValue(node.argument, depth + 1);
    if (!argumentValue || argumentValue.isTruthy === null) return null;
    return { isNullish: false, isTruthy: !argumentValue.isTruthy };
  }
  if (isNodeOfType(node, "SequenceExpression")) {
    const finalExpression = node.expressions.at(-1);
    return finalExpression ? readStaticKeyBranchValue(finalExpression, depth + 1) : null;
  }
  if (isNodeOfType(node, "LogicalExpression")) {
    const leftValue =
      readStaticKeyBranchValue(node.left, depth + 1) ?? UNKNOWN_STATIC_KEY_BRANCH_VALUE;
    if (node.operator === "&&" && leftValue.isTruthy !== null) {
      return leftValue.isTruthy ? readStaticKeyBranchValue(node.right, depth + 1) : leftValue;
    }
    if (node.operator === "||" && leftValue.isTruthy !== null) {
      return leftValue.isTruthy ? leftValue : readStaticKeyBranchValue(node.right, depth + 1);
    }
    if (node.operator === "??" && leftValue.isNullish !== null) {
      return leftValue.isNullish ? readStaticKeyBranchValue(node.right, depth + 1) : leftValue;
    }
    const rightValue =
      readStaticKeyBranchValue(node.right, depth + 1) ?? UNKNOWN_STATIC_KEY_BRANCH_VALUE;
    if (node.operator === "||") {
      return {
        isNullish: rightValue.isNullish === false ? false : null,
        isTruthy: rightValue.isTruthy === true ? true : null,
      };
    }
    if (node.operator === "&&") {
      return {
        isNullish: leftValue.isNullish === false && rightValue.isNullish === false ? false : null,
        isTruthy: rightValue.isTruthy === false ? false : null,
      };
    }
    return {
      isNullish: rightValue.isNullish === false ? false : null,
      isTruthy:
        leftValue.isTruthy !== null && leftValue.isTruthy === rightValue.isTruthy
          ? leftValue.isTruthy
          : null,
    };
  }
  if (isNodeOfType(node, "ConditionalExpression")) {
    const testValue = readStaticKeyBranchValue(node.test, depth + 1);
    if (testValue?.isTruthy !== null && testValue?.isTruthy !== undefined) {
      return readStaticKeyBranchValue(
        testValue.isTruthy ? node.consequent : node.alternate,
        depth + 1,
      );
    }
    const consequentValue =
      readStaticKeyBranchValue(node.consequent, depth + 1) ?? UNKNOWN_STATIC_KEY_BRANCH_VALUE;
    const alternateValue =
      readStaticKeyBranchValue(node.alternate, depth + 1) ?? UNKNOWN_STATIC_KEY_BRANCH_VALUE;
    return mergeStaticKeyBranchValues(consequentValue, alternateValue);
  }
  return null;
};

// The identifiers a key expression could get its value from — the bare
// identifier, template-literal slots, `x.toString()`, `String(x)` /
// `Number(x)`, `x + ""` / `"" + x` coercions, arithmetic offsets
// (`x + 1`, `x * 2`), and unary negation (`-x`).
const extractCandidateIdentifiers = (
  expression: EsTreeNode,
  depth = 0,
): Array<EsTreeNodeOfType<"Identifier">> => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return [];
  const node = stripParenExpression(expression);
  if (isNodeOfType(node, "Identifier")) return [node];

  // `-index` / `+index` / `~index` — still index-derived: the mapping
  // from position to key is injective, so reorders remint keys.
  if (
    isNodeOfType(node, "UnaryExpression") &&
    (node.operator === "-" || node.operator === "+" || node.operator === "~") &&
    node.argument
  ) {
    return extractCandidateIdentifiers(node.argument, depth + 1);
  }

  if (isNodeOfType(node, "TemplateLiteral")) {
    const identifiers: Array<EsTreeNodeOfType<"Identifier">> = [];
    for (const templateExpression of node.expressions ?? []) {
      identifiers.push(...extractCandidateIdentifiers(templateExpression, depth + 1));
    }
    return identifiers;
  }

  if (isNodeOfType(node, "LogicalExpression")) {
    const leftValue = readStaticKeyBranchValue(node.left, 0);
    if (leftValue) {
      if (node.operator === "&&" && leftValue.isTruthy !== null) {
        return extractCandidateIdentifiers(leftValue.isTruthy ? node.right : node.left, depth + 1);
      }
      if (node.operator === "||" && leftValue.isTruthy !== null) {
        return extractCandidateIdentifiers(leftValue.isTruthy ? node.left : node.right, depth + 1);
      }
      if (node.operator === "??" && leftValue.isNullish !== null) {
        return extractCandidateIdentifiers(leftValue.isNullish ? node.right : node.left, depth + 1);
      }
    }
    return [
      ...extractCandidateIdentifiers(node.left, depth + 1),
      ...extractCandidateIdentifiers(node.right, depth + 1),
    ];
  }

  if (isNodeOfType(node, "ConditionalExpression")) {
    const testValue = readStaticKeyBranchValue(node.test, 0);
    if (testValue && testValue.isTruthy !== null) {
      return extractCandidateIdentifiers(
        testValue.isTruthy ? node.consequent : node.alternate,
        depth + 1,
      );
    }
    return [
      ...extractCandidateIdentifiers(node.consequent, depth + 1),
      ...extractCandidateIdentifiers(node.alternate, depth + 1),
    ];
  }

  if (isNodeOfType(node, "SequenceExpression")) {
    const finalExpression = node.expressions.at(-1);
    return finalExpression ? extractCandidateIdentifiers(finalExpression, depth + 1) : [];
  }

  if (isNodeOfType(node, "CallExpression")) {
    if (
      isNodeOfType(node.callee, "MemberExpression") &&
      isNodeOfType(node.callee.property, "Identifier") &&
      node.callee.property.name === "toString"
    ) {
      return extractCandidateIdentifiers(node.callee.object, depth + 1);
    }
    if (
      isNodeOfType(node.callee, "Identifier") &&
      STRING_COERCION_FUNCTIONS.has(node.callee.name) &&
      !findVariableInitializer(node.callee, node.callee.name) &&
      node.arguments?.[0]
    ) {
      return extractCandidateIdentifiers(node.arguments[0], depth + 1);
    }
    return [];
  }

  if (isNodeOfType(node, "BinaryExpression")) {
    if (node.operator === "+") {
      if (
        isNodeOfType(node.left, "Identifier") &&
        isNodeOfType(node.right, "Literal") &&
        node.right.value === ""
      ) {
        return [node.left];
      }
      if (
        isNodeOfType(node.right, "Identifier") &&
        isNodeOfType(node.left, "Literal") &&
        node.left.value === ""
      ) {
        return [node.right];
      }
    }
    // `index + 1` / `index - 1` / `index * 2` — a numeric-literal offset
    // keeps the key index-derived (injective in the position).
    if (ARITHMETIC_KEY_OPERATORS.has(node.operator)) {
      if (
        isNodeOfType(node.left, "Identifier") &&
        isNodeOfType(node.right, "Literal") &&
        typeof node.right.value === "number"
      ) {
        return [node.left];
      }
      if (
        isNodeOfType(node.right, "Identifier") &&
        isNodeOfType(node.left, "Literal") &&
        typeof node.left.value === "number"
      ) {
        return [node.right];
      }
    }
  }

  return [];
};

// `Array(count)` / `new Array(count)` with at most one argument is a
// placeholder construction: a numeric argument makes N identityless
// holes, and any other single value makes a one-element list that
// cannot reorder. Two-plus arguments build a real element list instead.
const isArrayConstructorPlaceholderCall = (node: EsTreeNode | null | undefined): boolean => {
  if (!node) return false;
  if (
    (isNodeOfType(node, "CallExpression") || isNodeOfType(node, "NewExpression")) &&
    isNodeOfType(node.callee, "Identifier") &&
    node.callee.name === "Array"
  ) {
    return (node.arguments?.length ?? 0) <= 1;
  }
  return false;
};

const isArrayFromCall = (node: EsTreeNode | null | undefined): boolean => {
  if (!node) return false;
  if (!isNodeOfType(node, "CallExpression")) return false;
  const callee = node.callee;
  return Boolean(
    isNodeOfType(callee, "MemberExpression") &&
    isNodeOfType(callee.object, "Identifier") &&
    callee.object.name === "Array" &&
    isNodeOfType(callee.property, "Identifier") &&
    callee.property.name === "from",
  );
};

const isBindingReassignedOrMutated = (referenceNode: EsTreeNode, bindingName: string): boolean => {
  const programRoot = findProgramRoot(referenceNode);
  const binding = findVariableInitializer(referenceNode, bindingName);
  if (!programRoot || !binding?.initializer) return true;
  let mutationResultsByBinding = bindingMutationResultsByProgram.get(programRoot);
  if (!mutationResultsByBinding) {
    mutationResultsByBinding = new Map();
    bindingMutationResultsByProgram.set(programRoot, mutationResultsByBinding);
  }
  const cachedResult = mutationResultsByBinding.get(binding.bindingIdentifier);
  if (cachedResult !== undefined) return cachedResult;
  let hasShadowedWrite = false;
  const belongsToBinding = (identifier: EsTreeNode): boolean => {
    if (!isNodeOfType(identifier, "Identifier") || identifier.name !== bindingName) return false;
    const candidateBinding = findVariableInitializer(identifier, bindingName);
    if (candidateBinding && candidateBinding.bindingIdentifier !== binding.bindingIdentifier) {
      hasShadowedWrite = true;
      return false;
    }
    return true;
  };
  let didFindWrite = false;
  walkAst(programRoot, (child: EsTreeNode): boolean | void => {
    if (didFindWrite) return false;
    if (
      isNodeOfType(child, "AssignmentExpression") &&
      isNodeOfType(child.left, "Identifier") &&
      belongsToBinding(child.left)
    ) {
      didFindWrite = true;
      return false;
    }
    if (
      isNodeOfType(child, "UpdateExpression") &&
      isNodeOfType(child.argument, "Identifier") &&
      belongsToBinding(child.argument)
    ) {
      didFindWrite = true;
      return false;
    }
    if (
      isNodeOfType(child, "CallExpression") &&
      isNodeOfType(child.callee, "MemberExpression") &&
      isNodeOfType(child.callee.object, "Identifier") &&
      isNodeOfType(child.callee.property, "Identifier") &&
      MUTATING_ARRAY_METHOD_NAMES.has(child.callee.property.name) &&
      belongsToBinding(child.callee.object)
    ) {
      didFindWrite = true;
      return false;
    }
  });
  if (!didFindWrite && hasShadowedWrite) {
    const declarator = binding.bindingIdentifier.parent;
    const initializer = stripParenExpression(binding.initializer);
    // Removing an unrelated name collision must not expose the broader legacy
    // placeholder heuristics. Admit only an unaliased hole-array allocation.
    const lengthObject =
      isNodeOfType(initializer, "CallExpression") && initializer.arguments.length === 1
        ? initializer.arguments[0]
        : null;
    const lengthProperty =
      isNodeOfType(lengthObject, "ObjectExpression") && lengthObject.properties.length === 1
        ? lengthObject.properties[0]
        : null;
    const hasOnlyPlaceholderHoles =
      isArrayFromCall(initializer) &&
      isNodeOfType(initializer, "CallExpression") &&
      !initializer.optional &&
      isNodeOfType(initializer.callee, "MemberExpression") &&
      !initializer.callee.computed &&
      !initializer.callee.optional &&
      !findVariableInitializer(initializer, "Array") &&
      isNodeOfType(lengthProperty, "Property") &&
      !lengthProperty.computed &&
      lengthProperty.kind === "init" &&
      isNodeOfType(lengthProperty.key, "Identifier") &&
      lengthProperty.key.name === "length" &&
      isNodeOfType(lengthProperty.value, "Literal") &&
      typeof lengthProperty.value.value === "number" &&
      Number.isInteger(lengthProperty.value.value) &&
      lengthProperty.value.value >= 0;
    if (
      !isNodeOfType(declarator, "VariableDeclarator") ||
      declarator.id !== binding.bindingIdentifier ||
      !findEnclosingFunction(declarator) ||
      !hasOnlyPlaceholderHoles
    ) {
      didFindWrite = true;
    } else {
      walkAst(programRoot, (child: EsTreeNode): boolean | void => {
        if (didFindWrite) return false;
        if (
          isNodeOfType(child, "WithStatement") ||
          (isNodeOfType(child, "CallExpression") &&
            isNodeOfType(child.callee, "Identifier") &&
            child.callee.name === "eval")
        ) {
          didFindWrite = true;
          return false;
        }
        if (
          !isNodeOfType(child, "Identifier") ||
          child.name !== bindingName ||
          child === binding.bindingIdentifier
        )
          return;
        const candidateBinding = findVariableInitializer(child, bindingName);
        if (candidateBinding?.bindingIdentifier !== binding.bindingIdentifier) return;
        const member = child.parent;
        const call = member?.parent;
        const callback = isNodeOfType(call, "CallExpression") ? call.arguments[0] : null;
        if (
          !isNodeOfType(member, "MemberExpression") ||
          member.object !== child ||
          member.computed ||
          member.optional ||
          !isNodeOfType(member.property, "Identifier") ||
          member.property.name !== "map" ||
          !isNodeOfType(call, "CallExpression") ||
          call.optional ||
          call.callee !== member ||
          call.arguments.length !== 1 ||
          !isNodeOfType(callback, "ArrowFunctionExpression") ||
          callback.async ||
          callback.params.length > 2 ||
          callback.params.some((parameter) => isNodeOfType(parameter, "RestElement"))
        ) {
          didFindWrite = true;
          return false;
        }
      });
    }
  }
  mutationResultsByBinding.set(binding.bindingIdentifier, didFindWrite);
  return didFindWrite;
};

/**
 * True if the receiver looks like a placeholder constructor whose
 * elements have no identity beyond their position — i.e. `Array.from(...)`,
 * `Array(N)`, `new Array(N)`, `<placeholder>.fill(...)`, or
 * `[...<placeholder>]`.
 */
const isStaticPlaceholderReceiver = (receiver: EsTreeNode, depth = 0): boolean => {
  if (isArrayFromCall(receiver)) return true;
  if (isArrayConstructorPlaceholderCall(receiver)) return true;

  if (isNodeOfType(receiver, "Identifier")) {
    if (depth >= TYPE_RESOLUTION_DEPTH_LIMIT) return false;
    const binding = findVariableInitializer(receiver, receiver.name);
    if (!binding?.initializer) return false;
    if (!isStaticPlaceholderReceiver(binding.initializer, depth + 1)) return false;
    return !isBindingReassignedOrMutated(receiver, receiver.name);
  }

  if (isNodeOfType(receiver, "CallExpression")) {
    const callee = receiver.callee;
    if (
      isNodeOfType(callee, "MemberExpression") &&
      isNodeOfType(callee.property, "Identifier") &&
      callee.property.name === "fill" &&
      depth < TYPE_RESOLUTION_DEPTH_LIMIT &&
      isStaticPlaceholderReceiver(callee.object, depth + 1)
    )
      return true;
  }

  if (isNodeOfType(receiver, "ArrayExpression") && receiver.elements?.length === 1) {
    const only = receiver.elements[0];
    if (only && isNodeOfType(only, "SpreadElement") && depth < TYPE_RESOLUTION_DEPTH_LIMIT) {
      return isStaticPlaceholderReceiver(only.argument, depth + 1);
    }
  }

  return false;
};

const isSpreadFreeArrayLiteral = (node: EsTreeNode): boolean => {
  const stripped = stripParenExpression(node);
  if (!isNodeOfType(stripped, "ArrayExpression")) return false;
  const elements = stripped.elements ?? [];
  if (elements.length === 0) return false;
  for (const element of elements) {
    if (!element || isNodeOfType(element, "SpreadElement")) return false;
  }
  return true;
};

const isUseMemoCall = (node: EsTreeNode): boolean => {
  if (!isNodeOfType(node, "CallExpression")) return false;
  const callee = node.callee;
  if (isNodeOfType(callee, "Identifier")) return callee.name === "useMemo";
  return (
    isNodeOfType(callee, "MemberExpression") &&
    isNodeOfType(callee.property, "Identifier") &&
    callee.property.name === "useMemo"
  );
};

// `useMemo(factory, [])` computes the list exactly once for the
// component's lifetime — it can never reorder or filter afterwards.
const hasEmptyDependencyArray = (useMemoCall: EsTreeNode): boolean => {
  if (!isNodeOfType(useMemoCall, "CallExpression")) return false;
  const dependencies = useMemoCall.arguments?.[1];
  return Boolean(
    dependencies &&
    isNodeOfType(dependencies, "ArrayExpression") &&
    (dependencies.elements ?? []).length === 0,
  );
};

// `useMemo(() => [ … ], deps)` where every return is a spread-free
// array literal — the memoized list is rebuilt positionally each time,
// so it can never reorder or filter.
const useMemoReturnsArrayLiteral = (useMemoCall: EsTreeNode): boolean => {
  if (!isNodeOfType(useMemoCall, "CallExpression")) return false;
  const factory = useMemoCall.arguments?.[0];
  if (!factory || !isFunctionLike(factory)) return false;
  const body = factory.body;
  if (!isNodeOfType(body, "BlockStatement")) return isSpreadFreeArrayLiteral(body);
  let didFindReturn = false;
  let allReturnsAreFixedArrays = true;
  walkAst(body, (child: EsTreeNode): boolean | void => {
    if (isFunctionLike(child)) return false;
    if (isNodeOfType(child, "ReturnStatement")) {
      didFindReturn = true;
      if (!child.argument || !isSpreadFreeArrayLiteral(child.argument)) {
        allReturnsAreFixedArrays = false;
      }
      return false;
    }
  });
  return didFindReturn && allReturnsAreFixedArrays;
};

/**
 * `useMemo(factory, [])` and `useMemo(() => [ … ], deps)` receivers are
 * provably fixed: the list is computed once (or rebuilt positionally
 * from a literal) and can never reorder or filter afterwards. Plain
 * array literals do NOT qualify — corpus misses (audius pwdChecks,
 * tracecat commonProps) show literal rows carry real identity (labels,
 * property names) that should be the key.
 */
const isFixedMemoReceiver = (receiver: EsTreeNode): boolean => {
  const node = stripParenExpression(receiver);
  if (!isNodeOfType(node, "Identifier")) return false;
  const binding = findVariableInitializer(node, node.name);
  if (!binding?.initializer) return false;
  // Only a direct declarator init proves the value — a destructuring
  // default only applies when the source is undefined.
  const declarator = binding.bindingIdentifier.parent;
  if (
    !declarator ||
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== binding.initializer
  ) {
    return false;
  }
  const initializer = stripParenExpression(binding.initializer);
  if (!isUseMemoCall(initializer)) return false;
  if (!useMemoReturnsArrayLiteral(initializer) && !hasEmptyDependencyArray(initializer))
    return false;
  return !isBindingReassignedOrMutated(node, node.name);
};

const isArrayFromLengthObjectCall = (node: EsTreeNode): boolean => {
  if (!isArrayFromCall(node)) return false;
  if (!isNodeOfType(node, "CallExpression")) return false;
  const first = node.arguments?.[0];
  if (!first || !isNodeOfType(first, "ObjectExpression")) return false;
  const callback = node.arguments[1];
  if (
    first.properties.length === 1 &&
    callback &&
    (hasOnlyJsxKeyIndexReads(callback) || isIndexQuantityOption(callback)) &&
    !findVariableInitializer(node, "Array")
  ) {
    const property = first.properties[0];
    if (
      isNodeOfType(property, "Property") &&
      !property.computed &&
      property.kind === "init" &&
      isNodeOfType(property.key, "Identifier") &&
      property.key.name === "length"
    )
      return true;
  }
  for (const prop of first.properties ?? []) {
    if (!isNodeOfType(prop, "Property")) continue;
    const key = prop.key;
    const isLengthKey =
      (isNodeOfType(key, "Identifier") && key.name === "length") ||
      (isNodeOfType(key, "Literal") && key.value === "length");
    if (!isLengthKey) continue;
    if (isNodeOfType(prop.value, "Literal") && typeof prop.value.value === "number") return true;
    if (isNodeOfType(prop.value, "Identifier") && prop.value.name === "undefined") return true;
    // also accept simple identifier — `{length: count}` — assume it's a numeric
    // constant; almost always is in placeholder constructions.
    if (isNodeOfType(prop.value, "Identifier")) return true;
    // `{length: values.length}` — a `.length` read is a numeric count too.
    if (
      isNodeOfType(prop.value, "MemberExpression") &&
      isNodeOfType(prop.value.property, "Identifier") &&
      prop.value.property.name === "length"
    )
      return true;
  }
  return false;
};

const isStringKeywordAnnotation = (typeAnnotation: EsTreeNode | null | undefined): boolean =>
  Boolean(
    typeAnnotation &&
    isNodeOfType(typeAnnotation, "TSTypeAnnotation") &&
    isNodeOfType(typeAnnotation.typeAnnotation, "TSStringKeyword"),
  );

// Does `typeNode` (a type-literal, or a reference to a same-file
// interface / type alias) declare `propertyName: string`?
const typeDeclaresStringProperty = (
  typeNode: EsTreeNode,
  propertyName: string,
  referenceNode: EsTreeNode,
  depth: number,
  requireExactPropertyIdentity = false,
): boolean => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return false;
  if (
    requireExactPropertyIdentity &&
    (isNodeOfType(typeNode, "TSTypeAliasDeclaration") ||
      isNodeOfType(typeNode, "TSInterfaceDeclaration")) &&
    typeNode.typeParameters
  )
    return false;
  let members: ReadonlyArray<EsTreeNode> | null = null;
  if (isNodeOfType(typeNode, "TSTypeLiteral")) members = typeNode.members;
  else if (isNodeOfType(typeNode, "TSInterfaceDeclaration")) members = typeNode.body.body;
  if (members) {
    let matchedStringProperty = false;
    for (const member of members) {
      if (!isNodeOfType(member, "TSPropertySignature")) continue;
      if (requireExactPropertyIdentity && member.computed) return false;
      const memberName = requireExactPropertyIdentity
        ? getStaticKeyName(member.key)
        : isNodeOfType(member.key, "Identifier")
          ? member.key.name
          : null;
      if (memberName !== propertyName) continue;
      const isStringProperty = isStringKeywordAnnotation(member.typeAnnotation);
      if (!requireExactPropertyIdentity) return isStringProperty;
      if (matchedStringProperty || member.optional || !isStringProperty) return false;
      matchedStringProperty = true;
    }
    return matchedStringProperty;
  }
  if (isNodeOfType(typeNode, "TSTypeAliasDeclaration")) {
    return typeDeclaresStringProperty(
      typeNode.typeAnnotation,
      propertyName,
      referenceNode,
      depth + 1,
      requireExactPropertyIdentity,
    );
  }
  if (isNodeOfType(typeNode, "TSTypeReference") && isNodeOfType(typeNode.typeName, "Identifier")) {
    const declarations = findSameFileTypeDeclarations(referenceNode, typeNode.typeName.name);
    if (requireExactPropertyIdentity && (typeNode.typeArguments || declarations.length !== 1))
      return false;
    return declarations.some((declaration) =>
      typeDeclaresStringProperty(
        declaration,
        propertyName,
        referenceNode,
        depth + 1,
        requireExactPropertyIdentity,
      ),
    );
  }
  return false;
};

// `{ name }: MatchedNameProps` / `{ name }: { name: string }` — the
// identifier is destructured from an object pattern whose annotation
// (inline type literal, or same-file interface / type alias) declares
// the property as `string`.
const isDestructuredFromStringTypedPattern = (
  bindingIdentifier: EsTreeNode,
  requireExactPropertyIdentity = false,
): boolean => {
  const property = bindingIdentifier.parent;
  if (!property || !isNodeOfType(property, "Property")) return false;
  if (requireExactPropertyIdentity && (property.computed || property.value !== bindingIdentifier))
    return false;
  const propertyName = requireExactPropertyIdentity
    ? getStaticKeyName(property.key)
    : isNodeOfType(property.key, "Identifier")
      ? property.key.name
      : null;
  if (propertyName === null) return false;
  const pattern = property.parent;
  if (!pattern || !isNodeOfType(pattern, "ObjectPattern")) return false;
  const typeAnnotation = pattern.typeAnnotation;
  if (!typeAnnotation || !isNodeOfType(typeAnnotation, "TSTypeAnnotation")) return false;
  return typeDeclaresStringProperty(
    typeAnnotation.typeAnnotation,
    propertyName,
    bindingIdentifier,
    0,
    requireExactPropertyIdentity,
  );
};

// Provably-string expressions only — a wrong exemption here silences a
// real reorder hazard, so name heuristics are deliberately not used.
const isProvablyStringValued = (expression: EsTreeNode, depth: number): boolean => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return false;
  const node = stripParenExpression(expression);
  if (isNodeOfType(node, "Literal")) return typeof node.value === "string";
  if (isNodeOfType(node, "TemplateLiteral")) return true;
  if (
    isNodeOfType(node, "CallExpression") &&
    isNodeOfType(node.callee, "Identifier") &&
    node.callee.name === "String"
  ) {
    return true;
  }
  if (isNodeOfType(node, "Identifier")) {
    const binding = findVariableInitializer(node, node.name);
    if (!binding) return false;
    if (binding.initializer && isProvablyStringValued(binding.initializer, depth + 1)) return true;
    if (
      isNodeOfType(binding.bindingIdentifier, "Identifier") &&
      isStringKeywordAnnotation(binding.bindingIdentifier.typeAnnotation)
    ) {
      return true;
    }
    return isDestructuredFromStringTypedPattern(binding.bindingIdentifier);
  }
  return false;
};

const isPlainStringTokenReceiver = (
  receiver: EsTreeNode,
  context: RuleContext,
  allowLocalRecordString: boolean,
  tokenCallback: EsTreeNode | null,
  depth = 0,
): boolean => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return false;
  const candidate = stripParenExpression(receiver);
  if (isNodeOfType(candidate, "Identifier")) {
    const binding = findVariableInitializer(candidate, candidate.name);
    return Boolean(
      binding?.initializer &&
      isConstDeclaredBinding(binding) &&
      !isBindingReassignedOrMutated(candidate, candidate.name) &&
      isPlainStringTokenReceiver(
        binding.initializer,
        context,
        allowLocalRecordString,
        tokenCallback,
        depth + 1,
      ),
    );
  }
  if (
    !isNodeOfType(candidate, "CallExpression") ||
    !isNodeOfType(candidate.callee, "MemberExpression")
  )
    return false;
  const method = getStaticPropertyName(candidate.callee);
  if (method === "split") {
    const separator = candidate.arguments[0];
    return (
      isProvablyStringValued(candidate.callee.object, 0) ||
      (allowLocalRecordString &&
        !candidate.optional &&
        !candidate.callee.optional &&
        candidate.arguments.length <= STRING_SPLIT_MAX_ARGUMENT_COUNT &&
        (!candidate.arguments[1] ||
          (isNodeOfType(candidate.arguments[1], "Literal") &&
            typeof candidate.arguments[1].value === "number")) &&
        (!separator ||
          (isNodeOfType(separator, "Literal") && typeof separator.value === "string")) &&
        isLocalRecordStringMember(candidate.callee.object, context, tokenCallback))
    );
  }
  const predicate = candidate.arguments[0];
  return (
    method === "filter" &&
    isNodeOfType(predicate, "Identifier") &&
    predicate.name === "Boolean" &&
    !findVariableInitializer(predicate, "Boolean") &&
    isPlainStringTokenReceiver(
      candidate.callee.object,
      context,
      allowLocalRecordString,
      tokenCallback,
      depth + 1,
    )
  );
};

const hasProvablyStringFirstArgument = (callNode: EsTreeNode): boolean => {
  if (!isNodeOfType(callNode, "CallExpression")) return false;
  const source = callNode.arguments?.[0];
  return Boolean(source && isProvablyStringValued(source, 0));
};

/**
 * `[...str]` and `Array.from(str)` slice ONE PROVEN string into its
 * characters. Character position IS the entry's stable identity —
 * nothing reorders, filters, or carries per-item state — so an index
 * key is correct there. `.split(...)` output does NOT qualify: split
 * lines/tokens are data rows (corpus misses: bulwarkmail shortcut keys,
 * tracecat validation lines), and the doc excludes only placeholder
 * constructions.
 */
const isStringDerivedReceiver = (receiver: EsTreeNode, depth = 0): boolean => {
  const node = stripParenExpression(receiver);
  // `const chars = [...name]; chars.map(...)` — follow the local
  // binding to its initializer (bounded, one hop per level).
  if (isNodeOfType(node, "Identifier")) {
    if (depth >= TYPE_RESOLUTION_DEPTH_LIMIT) return false;
    const binding = findVariableInitializer(node, node.name);
    if (!binding?.initializer) return false;
    return isStringDerivedReceiver(binding.initializer, depth + 1);
  }
  if (isNodeOfType(node, "ArrayExpression") && node.elements?.length === 1) {
    const only = node.elements[0];
    if (only && isNodeOfType(only, "SpreadElement")) {
      return isProvablyStringValued(only.argument, 0);
    }
  }
  return isArrayFromCall(node) && hasProvablyStringFirstArgument(node);
};

// The call this function is an iterator callback of — `items.map(fn)`,
// `items.flatMap(fn)`, `items.forEach(fn)`, `Array.from(src, fn)` —
// or null when the function is not directly such a callback.
const findIteratorCallOfCallback = (
  functionNode: EsTreeNode,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const parent = functionNode.parent;
  if (!parent || !isNodeOfType(parent, "CallExpression")) return null;
  if (!parent.arguments.includes(functionNode as never)) return null;
  const callee = parent.callee;
  if (
    isNodeOfType(callee, "MemberExpression") &&
    isNodeOfType(callee.property, "Identifier") &&
    ITERATOR_METHOD_NAMES.has(callee.property.name)
  ) {
    return parent;
  }
  if (isArrayFromCall(parent) && parent.arguments[1] === functionNode) return parent;
  return null;
};

interface EnclosingParameterInfo {
  functionNode: EsTreeNode;
  parameterPosition: number;
  parameterRoot: EsTreeNode;
}

// If the binding identifier is declared inside a function's parameter
// list, return the function, the parameter slot it sits in, and the
// top-level pattern node of that slot.
const findEnclosingParameter = (bindingIdentifier: EsTreeNode): EnclosingParameterInfo | null => {
  let current: EsTreeNode = bindingIdentifier;
  while (current.parent) {
    const parent = current.parent;
    if (isFunctionLike(parent)) {
      const parameters = parent.params ?? [];
      const parameterPosition = parameters.indexOf(current as never);
      return parameterPosition >= 0
        ? { functionNode: parent, parameterPosition, parameterRoot: current }
        : null;
    }
    if (isNodeOfType(parent, "VariableDeclarator") || isNodeOfType(parent, "Program")) return null;
    current = parent;
  }
  return null;
};

// `.entries()` on anything except `Object` — an Array `entries()` tuple
// leads with the positional index. (`Object.entries` tuples lead with a
// stable property key instead.)
const isArrayEntriesCall = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "CallExpression") &&
  isNodeOfType(node.callee, "MemberExpression") &&
  isNodeOfType(node.callee.property, "Identifier") &&
  node.callee.property.name === "entries" &&
  !(isNodeOfType(node.callee.object, "Identifier") && node.callee.object.name === "Object");

const containsArrayEntriesCall = (node: EsTreeNode): boolean => {
  let didFindEntriesCall = false;
  walkAst(node, (child: EsTreeNode): boolean | void => {
    if (didFindEntriesCall) return false;
    if (isArrayEntriesCall(child)) {
      didFindEntriesCall = true;
      return false;
    }
  });
  return didFindEntriesCall;
};

// `[...items.entries()].map(([index, item]) => …)` — the first tuple
// element of an array `entries()` destructure IS the positional index.
// Name-gated: a `Map#entries()` tuple leads with a stable key instead,
// and the two receivers are indistinguishable statically.
const isEntriesTupleIndexParameter = (
  bindingIdentifier: EsTreeNode,
  indexName: string,
  parameterInfo: EnclosingParameterInfo,
): boolean => {
  if (!INDEX_PARAMETER_NAMES.has(indexName)) return false;
  const arrayPattern = bindingIdentifier.parent;
  if (!arrayPattern || !isNodeOfType(arrayPattern, "ArrayPattern")) return false;
  if (arrayPattern !== parameterInfo.parameterRoot) return false;
  if (arrayPattern.elements?.[0] !== bindingIdentifier) return false;
  const iteratorCall = findIteratorCallOfCallback(parameterInfo.functionNode);
  if (!iteratorCall) return false;
  const source = isArrayFromCall(iteratorCall)
    ? iteratorCall.arguments?.[0]
    : isNodeOfType(iteratorCall.callee, "MemberExpression")
      ? iteratorCall.callee.object
      : null;
  return Boolean(source && containsArrayEntriesCall(source));
};

// A destructured-parameter DEFAULT resolving to a spread-free array
// literal (`{ bullets = LOCKED_FEATURE_BULLETS }`) marks the list as
// static content shipped with the component — position is the row's
// identity unless a caller overrides it, which corpus data shows they
// don't for this shape.
const isStaticDefaultLiteralReceiver = (receiver: EsTreeNode): boolean => {
  const node = stripParenExpression(receiver);
  if (!isNodeOfType(node, "Identifier")) return false;
  const binding = findVariableInitializer(node, node.name);
  if (!binding?.initializer) return false;
  const declarator = binding.bindingIdentifier.parent;
  const isDirectDeclaratorInit =
    declarator &&
    isNodeOfType(declarator, "VariableDeclarator") &&
    declarator.init === binding.initializer;
  if (isDirectDeclaratorInit) return false;
  const defaultExpression = stripParenExpression(binding.initializer);
  if (isSpreadFreeArrayLiteral(defaultExpression)) return true;
  if (!isNodeOfType(defaultExpression, "Identifier")) return false;
  const moduleBinding = findVariableInitializer(defaultExpression, defaultExpression.name);
  if (!moduleBinding?.initializer) return false;
  const moduleDeclarator = moduleBinding.bindingIdentifier.parent;
  if (
    !moduleDeclarator ||
    !isNodeOfType(moduleDeclarator, "VariableDeclarator") ||
    moduleDeclarator.init !== moduleBinding.initializer
  ) {
    return false;
  }
  if (!isSpreadFreeArrayLiteral(stripParenExpression(moduleBinding.initializer))) return false;
  return !isBindingReassignedOrMutated(defaultExpression, defaultExpression.name);
};

// `for (const [index, item] of items.entries()) { … }` — same tuple
// shape as above, bound by a for-of instead of a callback.
const isForOfEntriesTupleBinding = (bindingIdentifier: EsTreeNode): boolean => {
  const arrayPattern = bindingIdentifier.parent;
  if (!arrayPattern || !isNodeOfType(arrayPattern, "ArrayPattern")) return false;
  if (arrayPattern.elements?.[0] !== bindingIdentifier) return false;
  const declarator = arrayPattern.parent;
  if (!declarator || !isNodeOfType(declarator, "VariableDeclarator")) return false;
  const declaration = declarator.parent;
  if (!declaration || !isNodeOfType(declaration, "VariableDeclaration")) return false;
  const forOfStatement = declaration.parent;
  if (!forOfStatement || !isNodeOfType(forOfStatement, "ForOfStatement")) return false;
  if (forOfStatement.left !== declaration) return false;
  return isArrayEntriesCall(stripParenExpression(forOfStatement.right));
};

// A numeric-literal declarator is a positional counter only when it
// drives a `for(;;)` loop or is incremented / reassigned somewhere —
// a plain `const index = 5` is a fixed value, not an array index.
const isLoopCounterDeclarator = (
  declarator: EsTreeNode,
  referenceNode: EsTreeNode,
  indexName: string,
): boolean => {
  const declaration = declarator.parent;
  if (declaration && isNodeOfType(declaration, "VariableDeclaration")) {
    const forStatement = declaration.parent;
    if (
      forStatement &&
      isNodeOfType(forStatement, "ForStatement") &&
      forStatement.init === declaration
    ) {
      return true;
    }
  }
  return isBindingReassignedOrMutated(referenceNode, indexName);
};

const findEnclosingWhileLoop = (
  node: EsTreeNode,
): EsTreeNodeOfType<"WhileStatement"> | EsTreeNodeOfType<"DoWhileStatement"> | null => {
  let current = node.parent;
  while (current) {
    if (isNodeOfType(current, "WhileStatement") || isNodeOfType(current, "DoWhileStatement")) {
      return current;
    }
    if (isFunctionLike(current) || isNodeOfType(current, "Program")) return null;
    current = current.parent;
  }
  return null;
};

const isStaticMemberChain = (expression: EsTreeNode): boolean => {
  const candidate = stripParenExpression(expression);
  if (isNodeOfType(candidate, "Identifier") || isNodeOfType(candidate, "ThisExpression")) {
    return true;
  }
  return Boolean(
    isNodeOfType(candidate, "MemberExpression") &&
    !candidate.computed &&
    isNodeOfType(candidate.property, "Identifier") &&
    isStaticMemberChain(candidate.object),
  );
};

const findLengthBoundCollections = (expression: EsTreeNode): EsTreeNode[] => {
  const collections: EsTreeNode[] = [];
  walkAst(expression, (child: EsTreeNode): boolean | void => {
    if (
      isNodeOfType(child, "MemberExpression") &&
      !child.computed &&
      isStaticMemberChain(child.object) &&
      isNodeOfType(child.property, "Identifier") &&
      child.property.name === "length"
    ) {
      collections.push(child.object);
    }
  });
  return collections;
};

const areSameBoundStaticMemberChains = (first: EsTreeNode, second: EsTreeNode): boolean =>
  isStaticMemberChain(first) &&
  isStaticMemberChain(second) &&
  areExpressionsStructurallyEqual(first, second, {
    areIdentifiersEqual: (firstIdentifier, secondIdentifier) => {
      if (
        !isNodeOfType(firstIdentifier, "Identifier") ||
        !isNodeOfType(secondIdentifier, "Identifier") ||
        firstIdentifier.name !== secondIdentifier.name
      ) {
        return false;
      }
      const firstBinding = findVariableInitializer(firstIdentifier, firstIdentifier.name);
      const secondBinding = findVariableInitializer(secondIdentifier, secondIdentifier.name);
      return firstBinding?.bindingIdentifier === secondBinding?.bindingIdentifier;
    },
  });

const RELATIONAL_BOUND_OPERATORS = new Set(["<", "<=", ">", ">="]);

const loopTestBoundsCounterByLength = (
  expression: EsTreeNode,
  indexName: string,
  bindingIdentifier: EsTreeNode,
): boolean => {
  const readsCounter = (candidate: EsTreeNode): boolean => {
    let didReadCounter = false;
    walkAst(candidate, (child: EsTreeNode): boolean | void => {
      if (didReadCounter) return false;
      if (
        isNodeOfType(child, "Identifier") &&
        child.name === indexName &&
        findVariableInitializer(child, indexName)?.bindingIdentifier === bindingIdentifier
      ) {
        didReadCounter = true;
        return false;
      }
    });
    return didReadCounter;
  };
  const readsLength = (candidate: EsTreeNode): boolean => {
    let didReadLength = false;
    walkAst(candidate, (child: EsTreeNode): boolean | void => {
      if (didReadLength) return false;
      if (
        isNodeOfType(child, "MemberExpression") &&
        !child.computed &&
        isNodeOfType(child.property, "Identifier") &&
        child.property.name === "length"
      ) {
        didReadLength = true;
        return false;
      }
    });
    return didReadLength;
  };
  let didFindLengthBound = false;
  walkAst(expression, (child: EsTreeNode): boolean | void => {
    if (didFindLengthBound) return false;
    if (
      !isNodeOfType(child, "BinaryExpression") ||
      !RELATIONAL_BOUND_OPERATORS.has(child.operator)
    ) {
      return;
    }
    if (
      (readsCounter(child.left) && readsLength(child.right)) ||
      (readsCounter(child.right) && readsLength(child.left))
    ) {
      didFindLengthBound = true;
      return false;
    }
  });
  return didFindLengthBound;
};

const isDataIndexedWhileLoopCounter = (
  referenceNode: EsTreeNode,
  bindingIdentifier: EsTreeNode,
  indexName: string,
): boolean => {
  if (!INDEX_PARAMETER_NAMES.has(indexName)) return false;
  const loop = findEnclosingWhileLoop(referenceNode);
  if (!loop) return false;
  let doesTestReadCounter = false;
  walkAst(loop.test, (child: EsTreeNode): boolean | void => {
    if (doesTestReadCounter) return false;
    if (!isNodeOfType(child, "Identifier") || child.name !== indexName) return;
    if (findVariableInitializer(child, indexName)?.bindingIdentifier === bindingIdentifier) {
      doesTestReadCounter = true;
      return false;
    }
  });
  if (!doesTestReadCounter) return false;
  const lengthBoundCollections = findLengthBoundCollections(loop.test);
  if (lengthBoundCollections.length === 0) return false;
  let didFindIndexedCollectionRead = false;
  walkAst(loop.body, (child: EsTreeNode): boolean | void => {
    if (didFindIndexedCollectionRead) return false;
    if (isFunctionLike(child)) return false;
    if (
      !isNodeOfType(child, "MemberExpression") ||
      !child.computed ||
      !isNodeOfType(child.property, "Identifier") ||
      child.property.name !== indexName
    ) {
      return;
    }
    const binding = findVariableInitializer(child.property, indexName);
    if (
      binding?.bindingIdentifier === bindingIdentifier &&
      lengthBoundCollections.some((collection) =>
        areSameBoundStaticMemberChains(collection, child.object),
      )
    ) {
      didFindIndexedCollectionRead = true;
      return false;
    }
  });
  return didFindIndexedCollectionRead;
};

interface PositionalIndexBinding {
  // The `.map` / `.flatMap` / `.forEach` / `Array.from` call whose
  // callback binds the index, when the index came from one.
  iteratorCall: EsTreeNodeOfType<"CallExpression"> | null;
  // The function whose parameter binds the index — the iterator
  // callback, or a render helper the index is forwarded into. Null for
  // loop counters and for-of tuple bindings.
  bindingFunction: EsTreeNode | null;
  // Slot of the index parameter within `bindingFunction`, or null when
  // the index isn't a direct parameter (entries tuples, counters).
  indexParameterPosition: number | null;
  isDataIndexedLoopCounter?: boolean;
  loopCounter?: EsTreeNodeOfType<"Identifier">;
}

interface PositionalIndexUse {
  identifier: EsTreeNodeOfType<"Identifier">;
  binding: PositionalIndexBinding;
}

/**
 * Resolves whether an identifier is PROVABLY the positional array
 * index, by classifying its binding. Per the official rule prompt,
 * only indexes NAMED `index` / `idx` / `i` fire:
 *   - second-or-later direct parameter named like an index → index,
 *     whether the function is an iterator callback or a render helper
 *     the map index is forwarded into;
 *   - FIRST parameter of an iterator callback → the item, never the
 *     index (regardless of name);
 *   - FIRST parameter of a NON-iterator function named like an index →
 *     index (`const getButtons = (index) => …` called as
 *     `rows.map((row, index) => getButtons(index))`);
 *   - array `entries()` tuple destructures → index (name-gated);
 *   - numeric-literal loop counters named like an index → index;
 *   - a variable laundered from any of the above (`const key = index`,
 *     `const key = \`item-\${i}\``) → index, resolved transitively.
 * Unprovable bindings (state values, props, imports) stay silent —
 * precision over recall.
 */
const resolvePositionalIndexBinding = (
  identifierNode: EsTreeNodeOfType<"Identifier">,
  depth: number,
): PositionalIndexBinding | null => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return null;
  const binding = findVariableInitializer(identifierNode, identifierNode.name);
  if (!binding) return null;

  const parameterInfo = findEnclosingParameter(binding.bindingIdentifier);
  if (parameterInfo) {
    const isDirectIdentifierParameter =
      parameterInfo.parameterRoot === binding.bindingIdentifier ||
      (isNodeOfType(parameterInfo.parameterRoot, "AssignmentPattern") &&
        parameterInfo.parameterRoot.left === binding.bindingIdentifier);
    const iteratorCall = findIteratorCallOfCallback(parameterInfo.functionNode);
    if (parameterInfo.parameterPosition >= 1) {
      if (!isDirectIdentifierParameter) return null;
      if (!INDEX_PARAMETER_NAMES.has(identifierNode.name)) return null;
      return {
        iteratorCall,
        bindingFunction: parameterInfo.functionNode,
        indexParameterPosition: parameterInfo.parameterPosition,
      };
    }
    if (
      isEntriesTupleIndexParameter(binding.bindingIdentifier, identifierNode.name, parameterInfo)
    ) {
      return {
        iteratorCall: null,
        bindingFunction: parameterInfo.functionNode,
        indexParameterPosition: null,
      };
    }
    if (
      !iteratorCall &&
      isDirectIdentifierParameter &&
      INDEX_PARAMETER_NAMES.has(identifierNode.name)
    ) {
      return {
        iteratorCall: null,
        bindingFunction: parameterInfo.functionNode,
        indexParameterPosition: 0,
      };
    }
    return null;
  }

  const declarator = binding.bindingIdentifier.parent;
  if (
    declarator &&
    isNodeOfType(declarator, "VariableDeclarator") &&
    declarator.id === binding.bindingIdentifier &&
    declarator.init
  ) {
    if (
      isDataIndexedWhileLoopCounter(identifierNode, binding.bindingIdentifier, identifierNode.name)
    ) {
      return {
        iteratorCall: null,
        bindingFunction: null,
        indexParameterPosition: null,
        isDataIndexedLoopCounter: true,
      };
    }
    const initializer = stripParenExpression(declarator.init);
    if (isNodeOfType(initializer, "Literal") && typeof initializer.value === "number") {
      if (!INDEX_PARAMETER_NAMES.has(identifierNode.name)) return null;
      return isLoopCounterDeclarator(declarator, identifierNode, identifierNode.name)
        ? {
            iteratorCall: null,
            bindingFunction: null,
            indexParameterPosition: null,
            loopCounter: identifierNode,
          }
        : null;
    }
    return findPositionalIndexUse(initializer, depth + 1)?.binding ?? null;
  }

  if (
    INDEX_PARAMETER_NAMES.has(identifierNode.name) &&
    isForOfEntriesTupleBinding(binding.bindingIdentifier)
  ) {
    return { iteratorCall: null, bindingFunction: null, indexParameterPosition: null };
  }

  return null;
};

const findPositionalIndexUse = (
  expression: EsTreeNode,
  depth: number,
): PositionalIndexUse | null => {
  for (const candidate of extractCandidateIdentifiers(expression)) {
    const binding = resolvePositionalIndexBinding(candidate, depth);
    if (binding) return { identifier: candidate, binding };
  }
  return null;
};

const isRepeatedLiteralPlaceholderIterator = (
  iteratorCall: EsTreeNodeOfType<"CallExpression">,
): boolean => {
  if (!isNodeOfType(iteratorCall.callee, "MemberExpression")) return false;
  const receiver = iteratorCall.callee.object;
  if (!isNodeOfType(receiver, "ArrayExpression")) return false;
  const firstElement = receiver.elements[0];
  if (
    !isNodeOfType(firstElement, "Literal") ||
    !receiver.elements.every(
      (element) => isNodeOfType(element, "Literal") && element.value === firstElement.value,
    )
  )
    return false;
  const callback = iteratorCall.arguments[0];
  if (!callback || !isFunctionLike(callback)) return false;
  let readsIndexedData = false;
  walkAst(callback.body, (node) => {
    if (readsIndexedData) return false;
    let candidates: EsTreeNode[] = [];
    if (isNodeOfType(node, "MemberExpression") && node.computed) candidates = [node.property];
    else if (isNodeOfType(node, "CallExpression")) candidates = node.arguments;
    readsIndexedData = candidates.some(
      (candidate) => findPositionalIndexUse(candidate, 0)?.binding.bindingFunction === callback,
    );
  });
  return !readsIndexedData;
};

const iteratorCallExemptsIndexKey = (iteratorCall: EsTreeNodeOfType<"CallExpression">): boolean => {
  if (isArrayFromCall(iteratorCall)) {
    return (
      isArrayFromLengthObjectCall(iteratorCall) || hasProvablyStringFirstArgument(iteratorCall)
    );
  }
  if (!isNodeOfType(iteratorCall.callee, "MemberExpression")) return false;
  const receiver = iteratorCall.callee.object;
  return (
    isRepeatedLiteralPlaceholderIterator(iteratorCall) ||
    isStaticPlaceholderReceiver(receiver) ||
    isFixedMemoReceiver(receiver) ||
    isStaticDefaultLiteralReceiver(receiver) ||
    isStringDerivedReceiver(receiver)
  );
};

const methodReceivesOnlyPlaceholderIndices = (binding: PositionalIndexBinding): boolean => {
  if (binding.iteratorCall || binding.indexParameterPosition === null || !binding.bindingFunction)
    return false;
  const method = binding.bindingFunction.parent;
  if (
    !isNodeOfType(method, "MethodDefinition") ||
    method.computed ||
    method.static ||
    !isNodeOfType(method.key, "Identifier")
  )
    return false;
  const owner = findEnclosingClass(method);
  if (!owner) return false;
  const methodName = method.key.name;
  const parameterPosition = binding.indexParameterPosition;
  let foundCall = false;
  let allCallsUsePlaceholders = true;
  walkAst(findProgramRoot(owner) ?? owner, (child) => {
    if (!allCallsUsePlaceholders) return false;
    if (!isNodeOfType(child, "MemberExpression")) return;
    const propertyName = getStaticPropertyName(child);
    if (
      propertyName === null &&
      isNodeOfType(child.object, "ThisExpression") &&
      findEnclosingClass(child) === owner
    ) {
      allCallsUsePlaceholders = false;
      return;
    }
    if (propertyName !== methodName) return;
    if (!isNodeOfType(child.object, "ThisExpression") || findEnclosingClass(child) !== owner) {
      allCallsUsePlaceholders = false;
      return;
    }
    const call = child.parent;
    if (!isNodeOfType(call, "CallExpression") || call.callee !== child) {
      allCallsUsePlaceholders = false;
      return;
    }
    foundCall = true;
    const argument = call.arguments[parameterPosition];
    const source =
      argument && !isNodeOfType(argument, "SpreadElement")
        ? findPositionalIndexUse(argument, 0)
        : null;
    if (
      !source?.binding.iteratorCall ||
      !iteratorCallExemptsIndexKey(source.binding.iteratorCall)
    ) {
      allCallsUsePlaceholders = false;
    }
  });
  return foundCall && allCallsUsePlaceholders;
};

const isReactNamespaceIdentifier = (node: EsTreeNode): boolean => {
  if (!isNodeOfType(node, "Identifier")) return false;
  const importBinding = getImportBindingForName(node, node.name);
  const visibleBinding = findVariableInitializer(node, node.name);
  if (!importBinding) return node.name === "React" && !visibleBinding;
  return (
    visibleBinding?.initializer?.type.startsWith("Import") === true &&
    importBinding.source === "react" &&
    (importBinding.isNamespace || importBinding.exportedName === "default")
  );
};

const isReactChildrenObject = (node: EsTreeNode): boolean => {
  const candidate = stripParenExpression(node);
  if (isNodeOfType(candidate, "Identifier")) {
    const importBinding = getImportBindingForName(candidate, candidate.name);
    const visibleBinding = findVariableInitializer(candidate, candidate.name);
    return Boolean(
      visibleBinding?.initializer?.type === "ImportSpecifier" &&
      importBinding?.source === "react" &&
      importBinding.exportedName === "Children",
    );
  }
  return Boolean(
    isNodeOfType(candidate, "MemberExpression") &&
    !candidate.computed &&
    isReactNamespaceIdentifier(candidate.object) &&
    isNodeOfType(candidate.property, "Identifier") &&
    candidate.property.name === "Children",
  );
};

const isReactChildrenToArrayCall = (node: EsTreeNode): boolean => {
  const candidate = stripParenExpression(node);
  if (
    !isNodeOfType(candidate, "CallExpression") ||
    !isNodeOfType(candidate.callee, "MemberExpression") ||
    candidate.callee.computed ||
    !isReactChildrenObject(candidate.callee.object) ||
    !isNodeOfType(candidate.callee.property, "Identifier") ||
    candidate.callee.property.name !== "toArray"
  ) {
    return false;
  }
  const normalizedValueNode = candidate.arguments?.[0];
  const normalizedValue = normalizedValueNode ? stripParenExpression(normalizedValueNode) : null;
  if (
    !normalizedValue ||
    !isNodeOfType(normalizedValue, "Identifier") ||
    normalizedValue.name !== "children"
  ) {
    return false;
  }
  const normalizedBinding = findVariableInitializer(normalizedValue, normalizedValue.name);
  return Boolean(normalizedBinding && findEnclosingParameter(normalizedBinding.bindingIdentifier));
};

const isSameIdentifier = (first: EsTreeNode, second: EsTreeNode): boolean => {
  const firstIdentifier = stripParenExpression(first);
  const secondIdentifier = stripParenExpression(second);
  if (
    !isNodeOfType(firstIdentifier, "Identifier") ||
    !isNodeOfType(secondIdentifier, "Identifier") ||
    firstIdentifier.name !== secondIdentifier.name
  ) {
    return false;
  }
  const firstBinding = findVariableInitializer(firstIdentifier, firstIdentifier.name);
  const secondBinding = findVariableInitializer(secondIdentifier, secondIdentifier.name);
  return firstBinding?.bindingIdentifier === secondBinding?.bindingIdentifier;
};

const isReactChildrenArrayNormalization = (node: EsTreeNode): boolean => {
  const candidate = stripParenExpression(node);
  if (!isNodeOfType(candidate, "ConditionalExpression")) return false;
  const test = stripParenExpression(candidate.test);
  if (
    !isNodeOfType(test, "CallExpression") ||
    !isNodeOfType(test.callee, "MemberExpression") ||
    test.callee.computed ||
    !isNodeOfType(test.callee.object, "Identifier") ||
    test.callee.object.name !== "Array" ||
    findVariableInitializer(test.callee.object, "Array") ||
    !isNodeOfType(test.callee.property, "Identifier") ||
    test.callee.property.name !== "isArray"
  ) {
    return false;
  }
  const testedValueNode = test.arguments?.[0];
  if (!testedValueNode) return false;
  const testedValue = stripParenExpression(testedValueNode);
  if (!isNodeOfType(testedValue, "Identifier")) return false;
  const testedBinding = findVariableInitializer(testedValue, testedValue.name);
  if (
    testedValue.name !== "children" ||
    !testedBinding ||
    !findEnclosingParameter(testedBinding.bindingIdentifier)
  ) {
    return false;
  }
  const branchWrapsTestedValue = (branch: EsTreeNode): boolean => {
    const unwrappedBranch = stripParenExpression(branch);
    return (
      isNodeOfType(unwrappedBranch, "ArrayExpression") &&
      unwrappedBranch.elements?.length === 1 &&
      Boolean(
        unwrappedBranch.elements[0] && isSameIdentifier(unwrappedBranch.elements[0], testedValue),
      )
    );
  };
  return (
    (isSameIdentifier(candidate.consequent, testedValue) &&
      branchWrapsTestedValue(candidate.alternate)) ||
    (isSameIdentifier(candidate.alternate, testedValue) &&
      branchWrapsTestedValue(candidate.consequent))
  );
};

const isMutatedEmptyArrayBinding = (
  identifierNode: EsTreeNodeOfType<"Identifier">,
  depth: number,
): boolean => {
  const binding = findVariableInitializer(identifierNode, identifierNode.name);
  const initializer = binding?.initializer ? stripParenExpression(binding.initializer) : null;
  if (
    !binding ||
    !initializer ||
    !isNodeOfType(initializer, "ArrayExpression") ||
    initializer.elements?.length !== 0
  ) {
    return false;
  }
  const program = findProgramRoot(identifierNode);
  if (!program) return false;
  let didFindReactChildPush = false;
  walkAst(program, (child: EsTreeNode): boolean | void => {
    if (didFindReactChildPush) return false;
    if (
      !isNodeOfType(child, "CallExpression") ||
      !isNodeOfType(child.callee, "MemberExpression") ||
      child.callee.computed ||
      !isNodeOfType(child.callee.object, "Identifier") ||
      child.callee.object.name !== identifierNode.name ||
      !isNodeOfType(child.callee.property, "Identifier") ||
      child.callee.property.name !== "push"
    ) {
      return;
    }
    const receiverBinding = findVariableInitializer(child.callee.object, identifierNode.name);
    if (
      receiverBinding?.bindingIdentifier === binding.bindingIdentifier &&
      (child.arguments ?? []).some((argument) => {
        const candidate = stripParenExpression(argument);
        const canCarryReactChild =
          isNodeOfType(candidate, "Identifier") ||
          isNodeOfType(candidate, "JSXElement") ||
          isNodeOfType(candidate, "JSXFragment");
        if (!canCarryReactChild) return false;
        let doesCarryReactChild = false;
        walkAst(candidate, (argumentChild: EsTreeNode): boolean | void => {
          if (doesCarryReactChild) return false;
          if (!isNodeOfType(argumentChild, "Identifier")) return;
          const argumentBinding = findVariableInitializer(argumentChild, argumentChild.name);
          const declarator = argumentBinding?.bindingIdentifier.parent;
          const declaration = declarator?.parent;
          const forOfStatement = declaration?.parent;
          if (
            declarator &&
            isNodeOfType(declarator, "VariableDeclarator") &&
            declaration &&
            isNodeOfType(declaration, "VariableDeclaration") &&
            forOfStatement &&
            isNodeOfType(forOfStatement, "ForOfStatement") &&
            forOfStatement.left === declaration &&
            isDynamicReactChildrenExpression(forOfStatement.right, depth + 1)
          ) {
            doesCarryReactChild = true;
            return false;
          }
        });
        return doesCarryReactChild;
      })
    ) {
      didFindReactChildPush = true;
      return false;
    }
  });
  return didFindReactChildPush;
};

const isDynamicReactChildrenExpression = (expression: EsTreeNode, depth: number): boolean => {
  if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return false;
  const candidate = stripParenExpression(expression);
  if (isReactChildrenToArrayCall(candidate) || isReactChildrenArrayNormalization(candidate)) {
    return true;
  }
  if (isNodeOfType(candidate, "Identifier")) {
    if (isMutatedEmptyArrayBinding(candidate, depth)) return true;
    const binding = findVariableInitializer(candidate, candidate.name);
    return Boolean(
      binding?.initializer && isDynamicReactChildrenExpression(binding.initializer, depth + 1),
    );
  }
  if (
    isNodeOfType(candidate, "CallExpression") &&
    isNodeOfType(candidate.callee, "MemberExpression") &&
    !candidate.callee.computed &&
    isNodeOfType(candidate.callee.property, "Identifier") &&
    candidate.callee.property.name === "filter"
  ) {
    return isDynamicReactChildrenExpression(candidate.callee.object, depth + 1);
  }
  return false;
};

// The key expression as a template literal — directly, or laundered one
// declarator hop (`const key = \`\${section.id}-\${idx}\`; … key={key}`).
const resolveKeyTemplateLiteral = (
  expression: EsTreeNode,
): EsTreeNodeOfType<"TemplateLiteral"> | null => {
  const node = stripParenExpression(expression);
  if (isNodeOfType(node, "TemplateLiteral")) return node;
  if (!isNodeOfType(node, "Identifier")) return null;
  const binding = findVariableInitializer(node, node.name);
  if (!binding?.initializer) return null;
  const declarator = binding.bindingIdentifier.parent;
  if (
    !declarator ||
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== binding.initializer
  ) {
    return null;
  }
  const initializer = stripParenExpression(binding.initializer);
  return isNodeOfType(initializer, "TemplateLiteral") ? initializer : null;
};

/**
 * True when a composite template key carries a member-read identity
 * whose root binding lives OUTSIDE the function that binds the index —
 * `\`\${section.id}-\${idx}\`` where `section` is an enclosing prop or
 * outer map item. The outer id scopes the inner index, and corpus data
 * shows such lists are static within that scope. Identity rooted at the
 * SAME map's item (`\`\${backlink.path}-\${idx}\``) does NOT exempt:
 * appending the index still remints every key on reorder or filter.
 */
const templateHasOuterMemberIdentity = (
  template: EsTreeNodeOfType<"TemplateLiteral">,
  bindingFunction: EsTreeNode | null,
): boolean => {
  if (!bindingFunction) return false;
  const expressions = template.expressions ?? [];
  if (expressions.length < 2) return false;
  for (const expression of expressions) {
    // `${String(section.id)}-${index}` — the coercion wrapper hides
    // the member read from root-identifier resolution; unwrap it.
    const unwrapped =
      isNodeOfType(expression, "CallExpression") &&
      isNodeOfType(expression.callee, "Identifier") &&
      STRING_COERCION_FUNCTIONS.has(expression.callee.name) &&
      expression.arguments?.[0]
        ? expression.arguments[0]
        : expression;
    const stripped = stripParenExpression(unwrapped);
    // Bare identifiers (`${prefix}-${index}`) carry no per-entity
    // identity — only property reads do.
    if (isNodeOfType(stripped, "Identifier")) continue;
    const rootName = getRootIdentifierName(stripped, { followCallChains: true });
    if (rootName === null) continue;
    const rootBinding = findVariableInitializer(expression, rootName);
    if (!rootBinding) continue;
    let cursor: EsTreeNode | null | undefined = rootBinding.bindingIdentifier;
    let isBoundInsideIndexFunction = false;
    while (cursor) {
      if (cursor === bindingFunction) {
        isBoundInsideIndexFunction = true;
        break;
      }
      cursor = cursor.parent ?? null;
    }
    if (!isBoundInsideIndexFunction) return true;
  }
  return false;
};

const findBareItemNamesReferencedByTemplate = (
  template: EsTreeNodeOfType<"TemplateLiteral">,
  itemNames: ReadonlySet<string>,
): Set<string> => {
  const referencedItemNames = new Set<string>();
  for (const expression of template.expressions ?? []) {
    const unwrappedExpression = stripParenExpression(expression);
    if (
      isNodeOfType(unwrappedExpression, "Identifier") &&
      itemNames.has(unwrappedExpression.name)
    ) {
      referencedItemNames.add(unwrappedExpression.name);
    }
  }
  return referencedItemNames;
};

// `for (let i = 0; i < count; i++) { children.push(<Col key={i} />) }` is
// the imperative twin of the exempt `Array.from({length: count}).map(…)`
// placeholder — the counter has no identity beyond its position.
const isNumericPlaceholderLoopCounter = (
  indexIdentifier: EsTreeNodeOfType<"Identifier">,
): boolean => {
  const indexName = indexIdentifier.name;
  const binding = findVariableInitializer(indexIdentifier, indexName);
  if (!binding) return false;
  const declarator = binding.bindingIdentifier.parent;
  if (!declarator || !isNodeOfType(declarator, "VariableDeclarator")) return false;
  const declaration = declarator.parent;
  if (!declaration || !isNodeOfType(declaration, "VariableDeclaration")) return false;
  if (
    !declarator.init ||
    !isNodeOfType(declarator.init, "Literal") ||
    typeof declarator.init.value !== "number"
  ) {
    return false;
  }
  const forStatement = declaration.parent;
  if (
    forStatement &&
    isNodeOfType(forStatement, "ForStatement") &&
    forStatement.init === declaration
  ) {
    return !(
      forStatement.test &&
      loopTestBoundsCounterByLength(forStatement.test, indexName, binding.bindingIdentifier)
    );
  }
  const whileLoop = findEnclosingWhileLoop(indexIdentifier);
  if (!whileLoop) return false;
  // `for (let i = 0; i < items.length; i++)` walks real list data — the
  // items carry identity, so an index key there still breaks on reorder.
  return !loopTestBoundsCounterByLength(whileLoop.test, indexName, binding.bindingIdentifier);
};

const isCountBuiltPlaceholderArray = (
  iterator: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(iterator.callee, "MemberExpression") ||
    !iterator.arguments[0] ||
    !hasOnlyJsxKeyIndexReads(iterator.arguments[0])
  )
    return false;
  const receiver = stripParenExpression(iterator.callee.object);
  const symbol = isNodeOfType(receiver, "Identifier") ? context.scopes.symbolFor(receiver) : null;
  if (
    !symbol ||
    symbol.kind !== "const" ||
    !isNodeOfType(symbol.initializer, "ArrayExpression") ||
    symbol.initializer.elements.length !== 0
  )
    return false;
  const owningFunction = findEnclosingFunction(symbol.initializer);
  let builderLoop: EsTreeNode | null = null;
  let hasPush = false;
  const isPlaceholder = (expression: EsTreeNode, depth = 0): boolean => {
    if (depth > TYPE_RESOLUTION_DEPTH_LIMIT) return false;
    const node = stripParenExpression(expression);
    if (isNodeOfType(node, "Identifier")) {
      const binding = context.scopes.symbolFor(node);
      return Boolean(
        binding?.kind === "const" &&
        binding.initializer &&
        binding.references.every((reference) => reference.flag === "read") &&
        isPlaceholder(binding.initializer, depth + 1),
      );
    }
    if (isNodeOfType(node, "JSXExpressionContainer"))
      return isPlaceholder(node.expression, depth + 1);
    if (isNodeOfType(node, "JSXText") || isNodeOfType(node, "Literal")) return true;
    if (!isNodeOfType(node, "JSXElement") && !isNodeOfType(node, "JSXFragment")) return false;
    if (
      isNodeOfType(node, "JSXElement") &&
      !isJsxFragmentElement(node.openingElement, context.scopes)
    ) {
      const contentNames = new Set<string>();
      for (const child of node.children) {
        if (
          isNodeOfType(child, "JSXExpressionContainer") &&
          isNodeOfType(child.expression, "Identifier") &&
          isPlaceholder(child.expression, depth + 1)
        )
          contentNames.add(child.expression.name);
      }
      if (containsStatefulDescendant(node, { bareIdentifierNames: contentNames })) return false;
    }
    return node.children.every((child) => isPlaceholder(child, depth + 1));
  };
  const hasOnlyOwnedReads = symbol.references.every((reference) => {
    if (findEnclosingFunction(reference.identifier) !== owningFunction) return false;
    const member = reference.identifier.parent;
    if (member === iterator.callee) return true;
    let readParent = member;
    while (isNodeOfType(readParent, "ConditionalExpression")) readParent = readParent.parent;
    if (
      isNodeOfType(readParent, "JSXExpressionContainer") ||
      isNodeOfType(readParent, "ReturnStatement")
    )
      return true;
    const call = member?.parent;
    if (
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== reference.identifier ||
      getStaticPropertyName(member) !== "push" ||
      !isNodeOfType(call, "CallExpression") ||
      call.callee !== member ||
      call.arguments.length === 0 ||
      !call.arguments.every((argument) => isPlaceholder(argument))
    )
      return false;
    let ancestor = call.parent;
    while (ancestor && !isNodeOfType(ancestor, "ForStatement") && !isFunctionLike(ancestor))
      ancestor = ancestor.parent;
    if (
      !isNodeOfType(ancestor, "ForStatement") ||
      !isNodeOfType(ancestor.init, "VariableDeclaration")
    )
      return false;
    const counter = ancestor.init.declarations[0]?.id;
    if (!isNodeOfType(counter, "Identifier") || !isNumericPlaceholderLoopCounter(counter))
      return false;
    if (builderLoop && builderLoop !== ancestor) return false;
    builderLoop = ancestor;
    hasPush = true;
    return true;
  });
  return hasOnlyOwnedReads && hasPush;
};

const EMPTY_NAME_SET: ReadonlySet<string> = new Set();

// The first-parameter names of the function binding the index — `token`
// in `const renderToken = (token, i) => …`, or the map item — resolved
// from the binding itself so laundered keys (`const key = \`p-\${i}\``)
// still find the sibling item.
const findIteratorItemNamesOfBinding = (binding: PositionalIndexBinding): Set<string> => {
  const names = new Set<string>();
  if (!binding.bindingFunction || !isFunctionLike(binding.bindingFunction)) return names;
  if (binding.indexParameterPosition === null || binding.indexParameterPosition < 1) return names;
  const firstParameter = (binding.bindingFunction.params ?? [])[0];
  if (firstParameter) collectPatternNames(firstParameter, names);
  return names;
};

const DERIVED_NAME_SCAN_BUDGET = 200;

// Locals derived from the iteration item inside the index-binding
// function — `children` in `const children = node.content?.map(…)` —
// render the item's own content, which travels with the row.
const collectDerivedRowContentNames = (
  bindingFunction: EsTreeNode | null,
  itemNames: ReadonlySet<string>,
  context: RuleContext,
): Set<string> => {
  const names = new Set<string>();
  if (!bindingFunction || itemNames.size === 0) return names;
  let budget = DERIVED_NAME_SCAN_BUDGET;
  walkAst(bindingFunction, (child: EsTreeNode): boolean | void => {
    if (budget <= 0) return false;
    budget -= 1;
    if (isFunctionLike(child) && child !== bindingFunction) return false;
    if (isNodeOfType(child, "Identifier") && isPrimitiveAccumulator(child, context.scopes)) {
      names.add(child.name);
    }
    if (
      isNodeOfType(child, "VariableDeclarator") &&
      isNodeOfType(child.id, "Identifier") &&
      child.init
    ) {
      const rootName = getRootIdentifierName(child.init as EsTreeNode, {
        followCallChains: true,
      });
      if (rootName !== null && itemNames.has(rootName)) names.add(child.id.name);
    }
  });
  return names;
};

/**
 * A fragment has no DOM identity of its own, but its CHILDREN inherit
 * the key's identity. Display-only fragment rows (member reads, bare
 * item text runs, item-invoked renderer calls) survive reorder without
 * observable harm; anything stateful — form controls, media, custom
 * components, unknown calls — keeps the diagnostic.
 */
const fragmentHasStatefulChildren = (
  openingElement: EsTreeNode,
  itemNames: ReadonlySet<string>,
  derivedNames: ReadonlySet<string>,
  areBareItemsDynamicReactChildren: boolean,
): boolean => {
  const jsxElement = openingElement.parent;
  if (!jsxElement || !isNodeOfType(jsxElement, "JSXElement")) return false;
  const children = jsxElement.children ?? [];
  const hasTopLevelElementChildren = children.some((child) => isNodeOfType(child, "JSXElement"));
  // A fragment of PURE text runs (`{index > 0 ? " and " : null}{part}`)
  // renders decomposed text whose position is its identity; once real
  // elements appear, bare item reads are treated conservatively again.
  const bareIdentifierNames = hasTopLevelElementChildren
    ? derivedNames
    : areBareItemsDynamicReactChildren
      ? derivedNames
      : new Set([...derivedNames, ...itemNames]);
  return children.some((child) =>
    containsStatefulDescendant(child, {
      memberRootNames: itemNames,
      allowAnyMemberRead: true,
      bareIdentifierNames,
      callCalleeRootNames: itemNames,
    }),
  );
};

const elementHasDirectItemChild = (
  openingElement: EsTreeNode,
  itemNames: ReadonlySet<string>,
): boolean => {
  const jsxElement = openingElement.parent;
  if (!jsxElement || !isNodeOfType(jsxElement, "JSXElement")) return false;
  return (jsxElement.children ?? []).some((child) => {
    if (!isNodeOfType(child, "JSXExpressionContainer")) return false;
    const expression = stripParenExpression(child.expression);
    return isNodeOfType(expression, "Identifier") && itemNames.has(expression.name);
  });
};

// A callback that conditionally skips rows (`if (…) return null`)
// renders a FILTERED projection — positions shift as data changes, so
// even attribute-only SVG primitives get misassociated.
const callbackFiltersRows = (bindingFunction: EsTreeNode | null): boolean => {
  if (!bindingFunction) return false;
  let didFindNullReturn = false;
  walkAst(bindingFunction, (child: EsTreeNode): boolean | void => {
    if (didFindNullReturn) return false;
    if (isFunctionLike(child) && child !== bindingFunction) return false;
    if (
      isNodeOfType(child, "ReturnStatement") &&
      child.argument &&
      isNodeOfType(child.argument, "Literal") &&
      child.argument.value === null
    ) {
      didFindNullReturn = true;
      return false;
    }
  });
  return didFindNullReturn;
};

// An index-keyed list inside an `aria-hidden` container (a height-0 /
// visibility-hidden sizer used only to measure rows) is invisible and
// non-interactive — "users can see & submit the wrong data" cannot occur.
const isLiteralTrueAriaHidden = (attribute: EsTreeNode): boolean => {
  if (!isNodeOfType(attribute, "JSXAttribute")) return false;
  if (!isNodeOfType(attribute.name, "JSXIdentifier") || attribute.name.name !== "aria-hidden") {
    return false;
  }
  if (!attribute.value) return true;
  if (isNodeOfType(attribute.value, "Literal")) return attribute.value.value === "true";
  if (isNodeOfType(attribute.value, "JSXExpressionContainer")) {
    const expression = attribute.value.expression as EsTreeNode;
    return isNodeOfType(expression, "Literal") && expression.value === true;
  }
  return false;
};

const hasAriaHiddenAncestor = (attributeNode: EsTreeNode): boolean => {
  let current: EsTreeNode | null | undefined = attributeNode.parent;
  while (current) {
    if (isNodeOfType(current, "Program")) return false;
    if (isFunctionLike(current)) {
      // Iterator callbacks (`{items.map((item, i) => …)}`) render inline
      // within the surrounding JSX, so the walk continues through them;
      // any other function boundary leaves the render tree.
      const parent = current.parent;
      const isInlineRenderCallback =
        isNodeOfType(parent, "CallExpression") && parent.arguments.includes(current as never);
      if (!isInlineRenderCallback) return false;
    }
    if (isNodeOfType(current, "JSXElement")) {
      const opening = current.openingElement as EsTreeNode;
      if (
        isNodeOfType(opening, "JSXOpeningElement") &&
        (opening.attributes ?? []).some((attribute) => isLiteralTrueAriaHidden(attribute))
      ) {
        return true;
      }
    }
    current = current.parent ?? null;
  }
  return false;
};

const getReportableIndexUse = (key: EsTreeNode, node: EsTreeNode): PositionalIndexUse | null => {
  const indexUse = findPositionalIndexUse(key, 0);
  if (!indexUse || methodReceivesOnlyPlaceholderIndices(indexUse.binding)) return null;
  if (isNumericPlaceholderLoopCounter(indexUse.binding.loopCounter ?? indexUse.identifier))
    return null;
  if (indexUse.binding.iteratorCall && iteratorCallExemptsIndexKey(indexUse.binding.iteratorCall))
    return null;
  const keyTemplate = resolveKeyTemplateLiteral(key);
  if (keyTemplate && templateHasOuterMemberIdentity(keyTemplate, indexUse.binding.bindingFunction))
    return null;
  if (hasAriaHiddenAncestor(node) && !indexUse.binding.isDataIndexedLoopCounter) return null;
  return indexUse;
};

// A single direct map read keeps the original slots private. An expression-body
// callback then lets us verify that each result renders only its own slot.
const hasStablePrivateArraySlots = (
  attribute: EsTreeNodeOfType<"JSXAttribute">,
  use: PositionalIndexUse,
  context: RuleContext,
): boolean => {
  const call = use.binding.iteratorCall;
  const callee = call?.callee;
  const children = call?.parent;
  const container = children?.parent;
  if (
    !isNodeOfType(children, "JSXExpressionContainer") ||
    children.expression !== call ||
    (!isNodeOfType(container, "JSXElement") && !isNodeOfType(container, "JSXFragment")) ||
    !container.children.every(
      (child) =>
        child === children || (isNodeOfType(child, "JSXText") && child.value.trim() === ""),
    ) ||
    !call ||
    call.optional ||
    call.arguments.length !== 1 ||
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    callee.computed ||
    getStaticPropertyName(callee) !== "map" ||
    !isNodeOfType(callee.object, "Identifier")
  )
    return false;

  const callback = call.arguments[0];
  const opening = attribute.parent;
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 2 ||
    !isNodeOfType(callback.params[0], "Identifier") ||
    !isNodeOfType(callback.params[1], "Identifier") ||
    !isNodeOfType(opening, "JSXOpeningElement") ||
    !isNodeOfType(opening.parent, "JSXElement") ||
    stripParenExpression(callback.body) !== opening.parent ||
    !isNodeOfType(attribute.value, "JSXExpressionContainer") ||
    stripParenExpression(attribute.value.expression) !== use.identifier
  )
    return false;

  const scopes = context.scopes;
  const receiver = scopes.symbolFor(callee.object);
  const initializer = receiver?.initializer && stripParenExpression(receiver.initializer);
  const program = scopes.rootScope.node;
  if (
    receiver?.kind !== "const" ||
    receiver.scope !== scopes.rootScope ||
    !isNodeOfType(receiver.declarationNode, "VariableDeclarator") ||
    receiver.declarationNode.parent?.parent !== program ||
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module" ||
    !isNodeOfType(initializer, "ArrayExpression") ||
    !isSpreadFreeArrayLiteral(initializer) ||
    !initializer.elements.every(
      (element) =>
        isNodeOfType(element, "Literal") ||
        (isNodeOfType(element, "Identifier") && scopes.symbolFor(element)?.kind === "import"),
    ) ||
    receiver.references.length !== 1 ||
    receiver.references[0]?.identifier !== callee.object ||
    !hasCompleteSymbolReferences(receiver, program, scopes) ||
    hasOpaqueArrayAccess(program)
  )
    return false;

  const item = scopes.symbolFor(callback.params[0]);
  if (!item) return false;
  let hasDynamicContent = false;
  walkAst(opening.parent, (node) => {
    if (hasDynamicContent) return false;
    if (isNodeOfType(node, "JSXOpeningElement")) {
      const name = node.name;
      hasDynamicContent =
        !isNodeOfType(name, "JSXIdentifier") ||
        (!/^[a-z]/.test(name.name) && scopes.symbolFor(name)?.kind !== "import");
    } else if (isNodeOfType(node, "JSXExpressionContainer") && node !== attribute.value) {
      const expression = stripParenExpression(node.expression);
      hasDynamicContent =
        !isNodeOfType(expression, "Literal") &&
        !isNodeOfType(expression, "JSXEmptyExpression") &&
        (!isNodeOfType(expression, "Identifier") || scopes.symbolFor(expression) !== item);
    } else if (isNodeOfType(node, "JSXSpreadAttribute") || isNodeOfType(node, "JSXSpreadChild")) {
      hasDynamicContent = true;
    }
  });
  return !hasDynamicContent;
};

const opaqueArrayAccessByProgram = new WeakMap<EsTreeNode, boolean>();
const ARRAY_INTRINSIC_NAMES = new Set([
  "Array",
  "Object",
  "Reflect",
  "Symbol",
  "Function",
  "eval",
  "window",
  "self",
  "globalThis",
  "global",
]);
const PROTOTYPE_PROPERTIES = new Set(["Array", "constructor", "prototype", "__proto__"]);

const hasOpaqueArrayAccess = (program: EsTreeNode): boolean => {
  const cached = opaqueArrayAccessByProgram.get(program);
  if (cached !== undefined) return cached;
  let found = false;
  walkAst(program, (node) => {
    if (found) return false;
    found =
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "Identifier") && ARRAY_INTRINSIC_NAMES.has(node.name)) ||
      (isNodeOfType(node, "MemberExpression") &&
        (node.computed || PROTOTYPE_PROPERTIES.has(getStaticPropertyName(node) ?? "")));
  });
  opaqueArrayAccessByProgram.set(program, found);
  return found;
};

// Render maps assume ordinary arrays; known local custom receivers and overrides are excluded.
const hasKnownLocalCustomMapReceiver = (
  receiver: EsTreeNode,
  context: RuleContext,
  visitedSymbols: ReadonlySet<number> = new Set(),
): boolean => {
  const value = stripParenExpression(receiver);
  if (isNodeOfType(value, "ObjectExpression")) return true;
  if (isNodeOfType(value, "ConditionalExpression")) {
    return (
      hasKnownLocalCustomMapReceiver(value.consequent, context, visitedSymbols) ||
      hasKnownLocalCustomMapReceiver(value.alternate, context, visitedSymbols)
    );
  }
  if (isNodeOfType(value, "LogicalExpression")) {
    return (
      hasKnownLocalCustomMapReceiver(value.left, context, visitedSymbols) ||
      hasKnownLocalCustomMapReceiver(value.right, context, visitedSymbols)
    );
  }
  if (!isNodeOfType(value, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(value);
  if (!symbol || visitedSymbols.has(symbol.id)) return false;
  const nextVisited = new Set(visitedSymbols).add(symbol.id);
  if (
    isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    isNodeOfType(symbol.declarationNode.parent, "VariableDeclaration") &&
    isNodeOfType(symbol.declarationNode.parent.parent, "ExportNamedDeclaration")
  )
    return true;
  for (const reference of symbol.references) {
    if (reference.flag !== "read") return true;
    const node = reference.identifier;
    const parent = node.parent;
    if (
      isNodeOfType(parent, "MemberExpression") &&
      parent.object === node &&
      !parent.computed &&
      !parent.optional &&
      getStaticPropertyName(parent) === "map"
    ) {
      const call = parent.parent;
      if (isNodeOfType(call, "CallExpression") && call.callee === parent && !call.optional)
        continue;
      return true;
    }
    if (
      isNodeOfType(parent, "VariableDeclarator") &&
      parent.init === node &&
      isNodeOfType(parent.id, "Identifier")
    ) {
      if (hasKnownLocalCustomMapReceiver(parent.id, context, nextVisited)) return true;
      continue;
    }
    // Passing, exporting or storing the receiver may install an own map implementation.
    return true;
  }
  return Boolean(
    symbol.initializer && hasKnownLocalCustomMapReceiver(symbol.initializer, context, nextVisited),
  );
};

// Follow local JSX values to an ordinary render return, rejecting stored element transports.
const isDirectMuiSpanRenderResult = (jsxElement: EsTreeNode, context: RuleContext): boolean => {
  let value = jsxElement;
  const visited = new Set<EsTreeNode>();
  while (!visited.has(value)) {
    visited.add(value);
    const parent = value.parent;
    if (!parent) return false;
    if (isNodeOfType(parent, "JSXElement") || isNodeOfType(parent, "JSXFragment")) {
      if (
        isNodeOfType(parent, "JSXElement") &&
        (!isNodeOfType(parent.openingElement.name, "JSXIdentifier") ||
          !STATELESS_HTML_LEAF_TAGS.has(parent.openingElement.name.name) ||
          hasOpaqueHtmlAttribute(parent.openingElement) ||
          hasStatefulHtmlAttribute(parent.openingElement))
      )
        return false;
      if (!parent.children.some((child) => child === value)) return false;
      value = parent;
      continue;
    }
    if (isNodeOfType(parent, "JSXExpressionContainer")) {
      const container = parent.parent;
      if (
        !container ||
        (!isNodeOfType(container, "JSXElement") && !isNodeOfType(container, "JSXFragment")) ||
        !container.children.some((child) => child === parent)
      )
        return false;
      if (
        isNodeOfType(container, "JSXElement") &&
        (!isNodeOfType(container.openingElement.name, "JSXIdentifier") ||
          !STATELESS_HTML_LEAF_TAGS.has(container.openingElement.name.name) ||
          hasOpaqueHtmlAttribute(container.openingElement) ||
          hasStatefulHtmlAttribute(container.openingElement))
      )
        return false;
      value = container;
      continue;
    }
    if (
      isNodeOfType(parent, "ConditionalExpression") &&
      (parent.consequent === value || parent.alternate === value)
    ) {
      value = parent;
      continue;
    }
    if (
      isNodeOfType(parent, "LogicalExpression") &&
      (parent.left === value || parent.right === value)
    ) {
      value = parent;
      continue;
    }
    let owner: EsTreeNode | null = null;
    if (isNodeOfType(parent, "ReturnStatement") && parent.argument === value) {
      owner = findEnclosingFunction(parent);
    } else if (isNodeOfType(parent, "ArrowFunctionExpression") && parent.body === value) {
      owner = parent;
    }
    if (!owner) return false;
    const invocation = owner.parent;
    if (isNodeOfType(invocation, "CallExpression") && invocation.arguments[0] === owner) {
      const callee = invocation.callee;
      if (
        invocation.optional ||
        !isNodeOfType(callee, "MemberExpression") ||
        callee.computed ||
        callee.optional ||
        !isNodeOfType(callee.property, "Identifier") ||
        callee.property.name !== "map" ||
        hasKnownLocalCustomMapReceiver(callee.object, context)
      )
        return false;
      value = invocation;
      continue;
    }
    // Known local callers can transport returned elements; do not follow their value aliases.
    let binding: EsTreeNode | null = null;
    let exportNode: EsTreeNode | null | undefined;
    if (isNodeOfType(owner, "FunctionDeclaration")) {
      binding = owner.id ?? null;
      exportNode = owner.parent;
    } else if (
      isNodeOfType(invocation, "VariableDeclarator") &&
      invocation.init === owner &&
      isNodeOfType(invocation.id, "Identifier") &&
      isNodeOfType(invocation.parent, "VariableDeclaration") &&
      invocation.parent.kind === "const"
    ) {
      binding = invocation.id;
      exportNode = invocation.parent.parent;
    }
    if (
      !binding ||
      !isNodeOfType(exportNode, "ExportNamedDeclaration") ||
      !isNodeOfType(exportNode.parent, "Program")
    )
      return false;
    const functionDeclaration = isNodeOfType(owner, "FunctionDeclaration") ? owner : null;
    const outerSymbol = functionDeclaration?.id
      ? context.scopes.scopeFor(owner).symbolsByName.get(functionDeclaration.id.name)
      : context.scopes.symbolFor(binding);
    if (!outerSymbol || (functionDeclaration && outerSymbol.declarationNode !== owner))
      return false;
    const selfName =
      isNodeOfType(owner, "FunctionDeclaration") || isNodeOfType(owner, "FunctionExpression")
        ? owner.id
        : null;
    const selfSymbol = selfName ? context.scopes.symbolFor(selfName) : null;
    if (selfName && selfSymbol?.declarationNode !== owner) return false;

    return (selfSymbol ? [outerSymbol, selfSymbol] : [outerSymbol]).every((symbol) =>
      symbol.references.every((reference) => {
        const node = reference.identifier;
        const use = node.parent;
        return (
          reference.flag === "read" &&
          isNodeOfType(node, "JSXIdentifier") &&
          (isNodeOfType(use, "JSXOpeningElement") || isNodeOfType(use, "JSXClosingElement")) &&
          use.name === node
        );
      }),
    );
  }
  return false;
};

// Recognize immutable direct MUI span wrappers with static inline-text styling.
const isDirectMuiStyledSpan = (
  openingElement: EsTreeNodeOfType<"JSXOpeningElement">,
  context: RuleContext,
  wrapperCertificates: Map<number, boolean>,
  factoryCertificates: Map<number, boolean>,
): boolean => {
  if (!isNodeOfType(openingElement.name, "JSXIdentifier")) return false;
  const symbol = context.scopes.symbolFor(openingElement.name);
  if (!symbol || symbol.kind !== "const") return false;
  const cached = wrapperCertificates.get(symbol.id);
  if (cached !== undefined) return cached;
  const classify = (): boolean => {
    const declaration = symbol.declarationNode;
    if (
      !isNodeOfType(declaration, "VariableDeclarator") ||
      declaration.id !== symbol.bindingIdentifier ||
      !isNodeOfType(declaration.parent, "VariableDeclaration") ||
      declaration.parent.kind !== "const" ||
      declaration.parent.parent?.type === "ExportNamedDeclaration" ||
      declaration.parent.parent?.type === "ExportDefaultDeclaration" ||
      !declaration.init
    )
      return false;
    const definition = stripParenExpression(declaration.init);
    if (!isNodeOfType(definition, "TaggedTemplateExpression")) return false;
    const tag = stripParenExpression(definition.tag);
    if (
      !isNodeOfType(tag, "CallExpression") ||
      tag.optional ||
      tag.arguments.length !== 1 ||
      !isNodeOfType(tag.arguments[0], "Literal") ||
      tag.arguments[0].value !== "span" ||
      !isNodeOfType(tag.callee, "Identifier")
    )
      return false;
    const factory = context.scopes.symbolFor(tag.callee);
    if (!factory || factory.kind !== "import") return false;
    const specifier = factory.declarationNode;
    if (
      !isNodeOfType(specifier, "ImportSpecifier") ||
      !isNodeOfType(specifier.imported, "Identifier") ||
      specifier.imported.name !== "styled" ||
      !isNodeOfType(specifier.parent, "ImportDeclaration") ||
      specifier.parent.source.value !== "@mui/material" ||
      specifier.parent.importKind === "type" ||
      specifier.importKind === "type"
    )
      return false;
    // A factory alias, member write, call escape or export is outside this certificate.
    let factorySafe = factoryCertificates.get(factory.id);
    if (factorySafe === undefined) {
      factorySafe =
        factory.references.length > 0 &&
        factory.references.every((reference) => {
          const node = reference.identifier;
          const call = node.parent;
          return (
            reference.flag === "read" &&
            isNodeOfType(call, "CallExpression") &&
            call.callee === node &&
            !call.optional &&
            call.arguments.length === 1 &&
            isNodeOfType(call.arguments[0], "Literal") &&
            call.arguments[0].value === "span" &&
            isNodeOfType(call.parent, "TaggedTemplateExpression") &&
            call.parent.tag === call
          );
        });
      factoryCertificates.set(factory.id, factorySafe);
    }
    if (!factorySafe) return false;
    const styleDeclarations = definition.quasi.quasis
      .map((part) => part.value.cooked ?? part.value.raw)
      .join("palette")
      .split(";");
    if (
      !styleDeclarations.every((declaration) => {
        const style = declaration.trim();
        return (
          style === "" ||
          /^(?:background|background-color|color|text-decoration)\s*:[^{}]+$/.test(style)
        );
      })
    )
      return false;
    // Restrict interpolations to destructured theme palette member reads.
    if (
      !definition.quasi.expressions.every((expression) => {
        if (
          !isNodeOfType(expression, "ArrowFunctionExpression") ||
          expression.async ||
          expression.params.length !== 1 ||
          !isNodeOfType(expression.params[0], "ObjectPattern")
        )
          return false;
        const properties = expression.params[0].properties;
        if (properties.length !== 1) return false;
        const property = properties[0];
        if (
          !isNodeOfType(property, "Property") ||
          property.computed ||
          property.method ||
          property.kind !== "init" ||
          !isNodeOfType(property.key, "Identifier") ||
          property.key.name !== "theme" ||
          !isNodeOfType(property.value, "Identifier")
        )
          return false;
        const themeSymbol = context.scopes.symbolFor(property.value);
        if (!themeSymbol) return false;
        let value = stripParenExpression(expression.body);
        const names: string[] = [];
        while (isNodeOfType(value, "MemberExpression")) {
          if (value.computed || value.optional || !isNodeOfType(value.property, "Identifier"))
            return false;
          names.unshift(value.property.name);
          value = stripParenExpression(value.object);
        }
        return (
          names.length >= 2 &&
          names[0] === "palette" &&
          isNodeOfType(value, "Identifier") &&
          context.scopes.symbolFor(value) === themeSymbol
        );
      })
    )
      return false;
    // Every component use must stay a key-only JSX element. Never follow value aliases.
    if (symbol.references.length === 0) return false;
    return symbol.references.every((reference) => {
      const node = reference.identifier;
      const parent = node.parent;
      if (reference.flag !== "read" || !isNodeOfType(node, "JSXIdentifier")) return false;
      if (!isNodeOfType(parent, "JSXClosingElement") && !isNodeOfType(parent, "JSXOpeningElement"))
        return false;
      const element = parent.parent;
      if (
        parent.name !== node ||
        !isNodeOfType(element, "JSXElement") ||
        !isDirectMuiSpanRenderResult(element, context)
      )
        return false;
      if (isNodeOfType(parent, "JSXClosingElement")) return true;
      return parent.attributes.every(
        (attribute) =>
          isNodeOfType(attribute, "JSXAttribute") &&
          isNodeOfType(attribute.name, "JSXIdentifier") &&
          attribute.name.name === "key",
      );
    });
  };
  const result = classify();
  wrapperCertificates.set(symbol.id, result);
  return result;
};

export const noArrayIndexAsKey = defineRule({
  id: "no-array-index-as-key",
  title: "Array index used as a key",
  severity: "warn",
  recommendation:
    "Use a stable id from the item, like `key={item.id}` or `key={item.slug}`. Index keys break when the list reorders or filters.",
  create: (context: RuleContext) => {
    let isClosedJsonSnapshotOrdinalMap = createClosedJsonSnapshotOrdinalMap(context);
    const isClosedRegExpTokenMap = createClosedRegExpTokenCheck(context);
    const styledSpanCertificates = new Map<number, boolean>();
    const styledFactoryCertificates = new Map<number, boolean>();
    const reportIndexKey = (node: EsTreeNode, indexName: string): void => {
      context.report({
        node,
        message: `Your users can see & submit the wrong data when this list reorders or filters, so use a stable id like \`key={item.id}\`, not the array index "${indexName}".`,
      });
    };
    return {
      Program() {
        isClosedJsonSnapshotOrdinalMap = createClosedJsonSnapshotOrdinalMap(context);
      },
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (!isReactApiCall(node, "cloneElement", context.scopes, { resolveNamedAliases: true }))
          return;
        const overrides = node.arguments[1];
        if (!overrides) return;
        const key = getStaticObjectPropertyValue(overrides, "key");
        if (!key) return;
        const indexUse = getReportableIndexUse(key, node);
        if (!indexUse) return;
        reportIndexKey(key, indexUse.identifier.name);
      },
      JSXAttribute(node: EsTreeNodeOfType<"JSXAttribute">) {
        if (!isNodeOfType(node.name, "JSXIdentifier") || node.name.name !== "key") return;
        if (!node.value || !isNodeOfType(node.value, "JSXExpressionContainer")) return;

        const originalIndexUse = getReportableIndexUse(node.value.expression, node);
        if (!originalIndexUse) return;
        const selectedKeyValue = getNonNullishGuardedKeyValue({
          keyExpression: node.value.expression,
          keyUse: node,
          mapCallback: originalIndexUse.binding.bindingFunction,
          iteratorCall: originalIndexUse.binding.iteratorCall,
          scopes: context.scopes,
        });
        const indexUse = selectedKeyValue
          ? getReportableIndexUse(selectedKeyValue, node)
          : originalIndexUse;
        if (!indexUse) return;
        if (hasStablePrivateArraySlots(node, indexUse, context)) return;
        if (
          indexUse.binding.iteratorCall &&
          (isClosedJsonSnapshotOrdinalMap(indexUse.binding.iteratorCall) ||
            isFixedIntrinsicJsxMap(indexUse.binding.iteratorCall, context.scopes) ||
            isPositionOnlyMap(indexUse.binding.iteratorCall, context.scopes) ||
            isPositionOnlyTextReplacement(indexUse.binding.iteratorCall, node, context.scopes) ||
            isCountBuiltPlaceholderArray(indexUse.binding.iteratorCall, context) ||
            isFixedGeneratedOrdinalKey(indexUse.binding.iteratorCall, node, context) ||
            isLiteralJsonTextKey({
              keyAttribute: node,
              iteratorCall: indexUse.binding.iteratorCall,
              scopes: context.scopes,
            }) ||
            isMemoizedCountSlotMap(indexUse.binding.iteratorCall, context) ||
            isStableRepeatedTextTupleMap(
              indexUse.binding.iteratorCall,
              context.scopes,
              () => context.getSourceText?.() ?? context.sourceCode?.getText?.(),
            ) ||
            isArrayApplyPlaceholderMap(indexUse.binding.iteratorCall, context.scopes) ||
            hasFixedAnimatedSlotKeys(node, indexUse.binding.iteratorCall, context) ||
            isPlaceholderIndexProjectionMap(indexUse.binding.iteratorCall, context.scopes) ||
            isFixedTextMap(indexUse.binding.iteratorCall, node, context))
        )
          return;
        if (
          indexUse.binding.iteratorCall &&
          (isClosedEditableStringPositionKey(node, indexUse.binding.iteratorCall, context) ||
            (isClosedGeneratedGeometrySlotMap(node, indexUse.binding.iteratorCall, context) &&
              hasVerifiedViteGeometryProject(context)))
        )
          return;
        if (
          indexUse.binding.iteratorCall === null &&
          indexUse.binding.indexParameterPosition === 0 &&
          indexUse.binding.bindingFunction &&
          isClosedPageLinkGroup(
            indexUse.binding.bindingFunction,
            indexUse.identifier,
            node,
            context.scopes,
          )
        )
          return;
        if (
          indexUse.binding.iteratorCall === null &&
          indexUse.binding.indexParameterPosition === 2 &&
          isFixedLiteralJsxReductionKey(node, context)
        )
          return;
        if (isClosedLocalTextWrapperKey({ attribute: node, context })) return;
        if (
          indexUse.binding.iteratorCall &&
          node.value.expression === indexUse.identifier &&
          isAppendOnlyExternalStoreMap(indexUse.binding.iteratorCall, indexUse.identifier, context)
        )
          return;
        const indexName = indexUse.identifier.name;
        const iteratorCall = indexUse.binding.iteratorCall;
        const keyedElement = node.parent?.parent;
        if (
          iteratorCall &&
          isNodeOfType(keyedElement, "JSXElement") &&
          isClosedLiteralTextPlaceholder({
            jsxElement: keyedElement,
            keyAttribute: node,
            iteratorCall,
            scopes: context.scopes,
          })
        ) {
          return;
        }
        const keyTemplate = resolveKeyTemplateLiteral(node.value.expression);

        const itemNames = findIteratorItemNamesOfBinding(indexUse.binding);
        const derivedNames = collectDerivedRowContentNames(
          indexUse.binding.bindingFunction,
          itemNames,
          context,
        );
        const iteratorCallee = indexUse.binding.iteratorCall?.callee;
        const hasDynamicReactChildren = Boolean(
          iteratorCallee &&
          isNodeOfType(iteratorCallee, "MemberExpression") &&
          isDynamicReactChildrenExpression(iteratorCallee.object, 0),
        );

        if (
          indexUse.binding.iteratorCall &&
          isEmblaPositionButton(node, indexUse.binding.iteratorCall, context)
        )
          return;
        const openingElement = node.parent;
        if (openingElement && isNodeOfType(openingElement, "JSXOpeningElement")) {
          const elementName = openingElement.name as EsTreeNode;
          if (isNodeOfType(elementName, "JSXIdentifier")) {
            const isStyledSpan = isDirectMuiStyledSpan(
              openingElement,
              context,
              styledSpanCertificates,
              styledFactoryCertificates,
            );
            const effectiveTag = isStyledSpan ? "span" : elementName.name;
            if (effectiveTag === "Fragment") {
              if (
                !fragmentHasStatefulChildren(
                  openingElement,
                  itemNames,
                  derivedNames,
                  hasDynamicReactChildren,
                )
              ) {
                return;
              }
            } else if (PURE_SVG_PRIMITIVE_TAGS.has(effectiveTag)) {
              // Pure SVG primitives (`<g>`, `<path>`, …) only re-diff
              // attributes on reorder — no observable consequence, UNLESS
              // the callback filters rows out (positions shift with data).
              if (!callbackFiltersRows(indexUse.binding.bindingFunction)) return;
            } else if (STATELESS_HTML_LEAF_TAGS.has(effectiveTag)) {
              // Stateless HTML leaf element whose subtree contains no
              // form controls, no media, no custom components, no
              // function-call children — reorder hazard doesn't apply.
              // For inline text runs (`<span key={i}>{token.text}</span>`),
              // member reads of the iteration item are the text itself, not
              // stateful UI; block rows keep the conservative treatment,
              // exempting only locals DERIVED from the item (recursive
              // renderer `children`).
              const jsxElement = openingElement.parent;
              if (jsxElement && isNodeOfType(jsxElement, "JSXElement")) {
                const isInlineTextRun = INLINE_TEXT_LEAF_TAGS.has(effectiveTag);
                if (
                  isInlineTextRun &&
                  indexUse.binding.iteratorCall &&
                  isReactPropRegExpTextLeaf({
                    jsxElement,
                    iteratorCall: indexUse.binding.iteratorCall,
                    indexIdentifier: indexUse.identifier,
                    context,
                  })
                )
                  return;

                const allowLocalRecordString =
                  isInlineTextRun &&
                  openingElement.attributes.every(
                    (attribute) =>
                      isNodeOfType(attribute, "JSXAttribute") &&
                      isNodeOfType(attribute.name, "JSXIdentifier") &&
                      (attribute.name.name === "key" || attribute.name.name === "className"),
                  ) &&
                  jsxElement.children.every(
                    (child) =>
                      isNodeOfType(child, "JSXText") ||
                      (isNodeOfType(child, "JSXExpressionContainer") &&
                        isNodeOfType(child.expression, "Identifier") &&
                        itemNames.has(child.expression.name) &&
                        Boolean(
                          context.scopes
                            .symbolFor(child.expression)
                            ?.references.every((reference) => reference.flag === "read"),
                        )),
                  );
                let primitiveItemNames = EMPTY_NAME_SET;
                if (
                  (iteratorCallee &&
                    isNodeOfType(iteratorCallee, "MemberExpression") &&
                    (isPlainStringTokenReceiver(
                      iteratorCallee.object,
                      context,
                      allowLocalRecordString,
                      indexUse.binding.bindingFunction,
                    ) ||
                      isInheritedStringTokenReceiver(
                        iteratorCallee.object,
                        context.filename,
                        context.scopes,
                      ))) ||
                  (isInlineTextRun &&
                    indexUse.binding.iteratorCall &&
                    isClosedRegExpTokenMap(indexUse.binding.iteratorCall))
                )
                  primitiveItemNames = itemNames;
                else if (keyTemplate)
                  primitiveItemNames = findBareItemNamesReferencedByTemplate(
                    keyTemplate,
                    itemNames,
                  );
                const { iteratorCall, bindingFunction } = indexUse.binding;
                if (
                  primitiveItemNames.size === 0 &&
                  isInlineTextRun &&
                  iteratorCall &&
                  bindingFunction &&
                  iteratorCall.arguments[0] === bindingFunction &&
                  getSingleReturnExpression(bindingFunction) === jsxElement &&
                  openingElement.attributes.length === 1 &&
                  jsxElement.children.length === 1 &&
                  elementHasDirectItemChild(openingElement, itemNames)
                ) {
                  const memoSource = getClosedMemoArrayFromSource(iteratorCall, context.scopes);
                  const memoSourceBinding =
                    memoSource && context.scopes.symbolFor(memoSource)?.bindingIdentifier;
                  if (
                    isNodeOfType(memoSourceBinding, "Identifier") &&
                    (isStringKeywordAnnotation(memoSourceBinding.typeAnnotation) ||
                      isDestructuredFromStringTypedPattern(memoSourceBinding, true))
                  ) {
                    primitiveItemNames = itemNames;
                  }
                }

                const selectedIteratorCall = indexUse.binding.iteratorCall;
                const isStateful =
                  (hasDynamicReactChildren &&
                    elementHasDirectItemChild(openingElement, itemNames)) ||
                  containsStatefulDescendant(jsxElement, {
                    primitiveChild:
                      selectedIteratorCall && primitiveItemNames === itemNames
                        ? (expression) =>
                            isPrimitiveStringTokenSplitChild(
                              expression,
                              selectedIteratorCall,
                              jsxElement,
                              context.scopes,
                            )
                        : undefined,
                    certifiedRootIntrinsicTag: isStyledSpan ? "span" : undefined,
                    memberRootNames: isInlineTextRun ? itemNames : EMPTY_NAME_SET,
                    bareIdentifierNames:
                      primitiveItemNames.size > 0
                        ? new Set([...derivedNames, ...primitiveItemNames])
                        : derivedNames,
                  });
                if (!isStateful) return;
              }
            }
          }
          if (
            isNodeOfType(elementName, "JSXMemberExpression") &&
            isNodeOfType(elementName.object, "JSXIdentifier") &&
            isNodeOfType(elementName.property, "JSXIdentifier") &&
            elementName.object.name === "React" &&
            elementName.property.name === "Fragment" &&
            !fragmentHasStatefulChildren(
              openingElement,
              itemNames,
              derivedNames,
              hasDynamicReactChildren,
            )
          ) {
            return;
          }
        }

        if (
          isClosedPrimitiveTextLeafKey(node, context, (input) => isProvablyStringValued(input, 0))
        )
          return;

        reportIndexKey(node, indexName);
      },
    };
  },
});
