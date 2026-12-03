import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getFunctionBindingName } from "../../utils/get-function-binding-name.js";
import { hasDynamicScope } from "../../utils/has-dynamic-scope.js";
import { isAstDescendant } from "../../utils/is-ast-descendant.js";
import { isBindingAssignmentTarget } from "../../utils/is-binding-assignment-target.js";
import { isGlobalAnimationFrameCallee } from "../../utils/is-global-animation-frame-callee.js";
import { isErasedTypeScriptBinding } from "../../utils/is-erased-typescript-binding.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isLiteralVoidExpression } from "../../utils/is-literal-void-expression.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isPrimitiveLiteral } from "../../utils/is-primitive-literal.js";
import { isTestlikeFilename } from "../../utils/is-testlike-filename.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";

const STOP_GATE_NODE_TYPES: ReadonlySet<string> = new Set([
  "IfStatement",
  "ConditionalExpression",
  "LogicalExpression",
  "SwitchStatement",
  "TryStatement",
]);

const isRequestIdRetained = (callExpression: EsTreeNode): boolean => {
  const parent = callExpression.parent;
  if (!parent) return false;
  if (isNodeOfType(parent, "VariableDeclarator") && parent.init === callExpression) return true;
  if (isNodeOfType(parent, "AssignmentExpression") && parent.right === callExpression) return true;
  return isNodeOfType(parent, "ReturnStatement") && parent.argument === callExpression;
};

const isTerminalFrameExpression = (expression: EsTreeNode, context: RuleContext): boolean => {
  const value = stripParenExpression(expression);
  if (isPrimitiveLiteral(value) || isLiteralVoidExpression(value)) return true;
  if (
    !isNodeOfType(value, "AssignmentExpression") ||
    value.operator !== "=" ||
    !isNodeOfType(value.left, "Identifier") ||
    !isPrimitiveLiteral(stripParenExpression(value.right))
  ) {
    return false;
  }
  const binding = context.scopes.symbolFor(value.left);
  if (
    binding?.kind !== "let" ||
    isErasedTypeScriptBinding(binding) ||
    !isNodeOfType(binding.declarationNode, "VariableDeclarator") ||
    binding.declarationNode.id !== binding.bindingIdentifier ||
    binding.references.some(({ identifier }) => isNodeOfType(identifier.parent, "ExportSpecifier"))
  ) {
    return false;
  }
  const declarationScope = binding.declarationNode.parent?.parent;
  if (
    !isNodeOfType(declarationScope, "Program") &&
    !isNodeOfType(declarationScope, "BlockStatement")
  ) {
    return false;
  }
  // Exported or namespace storage can lower to a property write that invokes a setter.
  let ancestor = value.parent;
  while (ancestor) {
    if (isNodeOfType(ancestor, "TSModuleDeclaration") || isNodeOfType(ancestor, "TSModuleBlock")) {
      return false;
    }
    ancestor = ancestor.parent;
  }
  return true;
};

const isTerminalFrameCallback = (node: EsTreeNode, context: RuleContext): boolean => {
  if (
    !isFunctionLike(node) ||
    node.async ||
    node.generator ||
    !node.params.every((parameter) => isNodeOfType(parameter, "Identifier"))
  ) {
    return false;
  }
  const body = node.body;
  if (!isNodeOfType(body, "BlockStatement")) return isTerminalFrameExpression(body, context);
  return body.body.every(
    (statement) =>
      isNodeOfType(statement, "EmptyStatement") ||
      (isNodeOfType(statement, "ExpressionStatement") &&
        isTerminalFrameExpression(statement.expression, context)) ||
      (isNodeOfType(statement, "ReturnStatement") &&
        (!statement.argument || isTerminalFrameExpression(statement.argument, context))),
  );
};

const isDistinctLocalFrameCallback = (
  callback: EsTreeNodeOfType<"Identifier">,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const binding = scopes.symbolFor(callback);
  if (
    !binding ||
    findEnclosingFunction(binding.declarationNode) !== owner ||
    isErasedTypeScriptBinding(binding) ||
    binding.references.some(
      ({ flag, identifier }) => flag !== "read" || isBindingAssignmentTarget(identifier),
    ) ||
    binding.scope.symbols.some((symbol) => symbol !== binding && symbol.name === binding.name)
  ) {
    return false;
  }
  // A same-named alias can still point back to the owner. Only a separately
  // declared function in this activation establishes a different callback.
  const declaration = binding.declarationNode;
  if (binding.kind === "function") {
    // A block declaration can be represented as hoisted by scope analysis.
    // Its callable value is only proven for reads within the declaring block.
    const block = declaration.parent;
    if (!isNodeOfType(block, "BlockStatement") || !isAstDescendant(callback, block)) {
      return false;
    }
  }
  const initializer =
    binding.kind === "function" ? declaration : getDirectConstInitializer(binding);
  return Boolean(
    initializer &&
    isTerminalFrameCallback(stripParenExpression(initializer), context) &&
    !hasDynamicScope(scopes),
  );
};

const findUnboundedRecursiveRequest = (
  functionNode: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  if (!isFunctionLike(functionNode)) return null;
  const functionName = getFunctionBindingName(functionNode);
  if (!functionName) return null;
  let hasStopGate = false;
  let recursiveRequest: EsTreeNode | null = null;

  walkAst(functionNode.body, (child: EsTreeNode) => {
    if (child !== functionNode.body && isFunctionLike(child)) return false;
    if (STOP_GATE_NODE_TYPES.has(child.type)) hasStopGate = true;
    if (!isNodeOfType(child, "CallExpression")) return;
    if (!isGlobalAnimationFrameCallee(child.callee, context.scopes)) return;
    const callback = child.arguments?.[0];
    if (!isNodeOfType(callback, "Identifier") || callback.name !== functionName) return;
    if (
      isRequestIdRetained(child) ||
      isDistinctLocalFrameCallback(callback, functionNode, context)
    ) {
      return;
    }
    recursiveRequest = child;
  });

  return hasStopGate ? null : recursiveRequest;
};

export const noUnboundedAnimationFrameLoop = defineRule({
  id: "no-unbounded-animation-frame-loop",
  title: "Animation frame loop has no stop path",
  severity: "warn",
  defaultEnabled: false,
  recommendation:
    "Add an explicit stop condition and retain each request ID so the active frame can be cancelled when the animation or component stops.",
  create: (context) => {
    const shouldIgnoreFile = isTestlikeFilename(context.filename);
    const inspectFunction = (node: EsTreeNode): void => {
      if (shouldIgnoreFile) return;
      const recursiveRequest = findUnboundedRecursiveRequest(node, context);
      if (!recursiveRequest) return;
      context.report({
        node: recursiveRequest,
        message:
          "This callback schedules itself forever with no stop path and discards the active request ID. Add a stop condition and retain the ID for cancelAnimationFrame().",
      });
    };

    return {
      FunctionDeclaration(node: EsTreeNodeOfType<"FunctionDeclaration">) {
        inspectFunction(node);
      },
      FunctionExpression(node: EsTreeNodeOfType<"FunctionExpression">) {
        inspectFunction(node);
      },
      ArrowFunctionExpression(node: EsTreeNodeOfType<"ArrowFunctionExpression">) {
        inspectFunction(node);
      },
    };
  },
});
