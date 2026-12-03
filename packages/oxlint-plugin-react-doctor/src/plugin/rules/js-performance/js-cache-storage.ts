import { STORAGE_OBJECTS } from "../../constants/dom.js";
import { DUPLICATE_STORAGE_READ_THRESHOLD } from "../../constants/thresholds.js";
import { defineRule } from "../../utils/define-rule.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getNodeEndIndex } from "../../utils/get-node-end-index.js";
import { getNodeStartIndex } from "../../utils/get-node-start-index.js";
import { hasDynamicScope } from "../../utils/has-dynamic-scope.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isGlobalNamespaceUnmodified } from "../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isMemberProperty } from "../../utils/is-member-property.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";

const ARRAY_ITERATION_CALLBACK_METHOD_NAMES: ReadonlySet<string> = new Set([
  "forEach",
  "map",
  "filter",
  "reduce",
  "some",
  "every",
]);

// An inline callback passed to an array-iteration member call runs once per
// element of a single invocation of the ENCLOSING function, so its storage
// reads multiply the enclosing function's reads rather than starting a new
// independent tally.
const isInlineIterationCallback = (functionNode: EsTreeNode): boolean => {
  const parent = functionNode.parent;
  if (!isNodeOfType(parent, "CallExpression")) return false;
  if (parent.arguments?.[0] !== functionNode) return false;
  const callee = parent.callee;
  return (
    isNodeOfType(callee, "MemberExpression") &&
    !callee.computed &&
    isNodeOfType(callee.property, "Identifier") &&
    ARRAY_ITERATION_CALLBACK_METHOD_NAMES.has(callee.property.name)
  );
};

const getStorageAreaKey = (
  receiver: EsTreeNodeOfType<"Identifier">,
  context: RuleContext,
): string => {
  const { scopes } = context;
  const binding = scopes.symbolFor(receiver);
  if (!binding && scopes.isGlobalReference(receiver)) return `ambient:${receiver.name}`;

  const lexicalKey = `lexical:${receiver.name}`;
  const initializer = binding && getDirectConstInitializer(binding);
  if (!binding || !initializer) return lexicalKey;
  const origin = stripParenExpression(initializer);
  if (
    !isNodeOfType(origin, "Identifier") ||
    origin.name === receiver.name ||
    !STORAGE_OBJECTS.has(origin.name) ||
    !scopes.isGlobalReference(origin)
  ) {
    return lexicalKey;
  }

  const declaration = binding.declarationNode.parent;
  if (!isNodeOfType(declaration, "VariableDeclaration")) return lexicalKey;
  const block = declaration.parent;
  if (!isNodeOfType(block, "BlockStatement") && !isNodeOfType(block, "Program")) return lexicalKey;
  const declarationEnd = getNodeEndIndex(declaration);
  if (declarationEnd < 0 || getNodeStartIndex(receiver) < declarationEnd) return lexicalKey;

  // Follow a direct const only after initialization in the same activation.
  let ancestor = receiver.parent;
  while (ancestor && !isFunctionLike(ancestor)) {
    if (ancestor === block) {
      return !hasDynamicScope(scopes) && isGlobalNamespaceUnmodified(origin.name, scopes)
        ? `ambient:${origin.name}`
        : lexicalKey;
    }
    ancestor = ancestor.parent;
  }
  return lexicalKey;
};

export const jsCacheStorage = defineRule({
  id: "js-cache-storage",
  title: "Repeated localStorage reads",
  tags: ["test-noise"],
  severity: "warn",
  recommendation:
    "Read `localStorage`/`sessionStorage` once and reuse the value. Every read has to parse the data again, which is slow",
  create: (context: RuleContext) => {
    // Scope each tally to a function and count each storage area separately.
    // The base map covers module-scope reads outside any function.
    const storageReadCountStack: Array<Map<string, number>> = [new Map()];
    const enterFunctionScope = (node: EsTreeNode): void => {
      if (isInlineIterationCallback(node)) return;
      storageReadCountStack.push(new Map());
    };
    const exitFunctionScope = (node: EsTreeNode): void => {
      if (isInlineIterationCallback(node)) return;
      if (storageReadCountStack.length > 1) storageReadCountStack.pop();
    };

    return {
      FunctionDeclaration: enterFunctionScope,
      "FunctionDeclaration:exit": exitFunctionScope,
      FunctionExpression: enterFunctionScope,
      "FunctionExpression:exit": exitFunctionScope,
      ArrowFunctionExpression: enterFunctionScope,
      "ArrowFunctionExpression:exit": exitFunctionScope,
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (!isMemberProperty(node.callee, "getItem")) return;
        const receiver = stripParenExpression(node.callee.object);
        if (!isNodeOfType(receiver, "Identifier") || !STORAGE_OBJECTS.has(receiver.name)) return;
        if (!isNodeOfType(node.arguments?.[0], "Literal")) return;

        const storageReadCounts = storageReadCountStack[storageReadCountStack.length - 1];
        const storageKey = String(node.arguments[0].value);
        const tallyKey = `${getStorageAreaKey(receiver, context)}:${storageKey}`;
        const readCount = (storageReadCounts.get(tallyKey) ?? 0) + 1;
        storageReadCounts.set(tallyKey, readCount);

        if (readCount === DUPLICATE_STORAGE_READ_THRESHOLD) {
          const storageName = receiver.name;
          context.report({
            node,
            message: `This is slow because ${storageName}.getItem("${storageKey}") runs several times & re-parses the data each call, so read it once & reuse the value`,
          });
        }
      },
    };
  },
});
