import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findProgramRoot } from "../../../utils/find-program-root.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { hasJsxRuntimePragma } from "../../../utils/has-jsx-runtime-pragma.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isUppercaseName } from "../../../utils/is-uppercase-name.js";
import {
  getStockReactStateJsxDialect,
  mayUseFixedLiteralJsxReduction,
} from "../../../utils/react-state-provider-snapshot.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../../utils/rule-context.js";

const isDirectMethodCall = (expression: EsTreeNode, method: string): boolean =>
  isNodeOfType(expression, "CallExpression") &&
  !expression.optional &&
  isNodeOfType(expression.callee, "MemberExpression") &&
  !expression.callee.optional &&
  !expression.callee.computed &&
  isNodeOfType(expression.callee.property, "Identifier") &&
  expression.callee.property.name === method;

export const isFixedLiteralJsxReductionKey = (
  attribute: EsTreeNodeOfType<"JSXAttribute">,
  context: RuleContext,
): boolean => {
  const opening = attribute.parent;
  if (
    !isNodeOfType(opening, "JSXOpeningElement") ||
    !isNodeOfType(opening.name, "JSXIdentifier") ||
    opening.name.name !== "span" ||
    opening.attributes.length !== 1 ||
    !isNodeOfType(attribute.value, "JSXExpressionContainer")
  )
    return false;

  const span = opening.parent;
  if (!isNodeOfType(span, "JSXElement") || span.children.length !== 1) return false;
  const [child] = span.children;
  if (!isNodeOfType(child, "JSXExpressionContainer")) return false;

  const callback = findEnclosingFunction(span);
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 3 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2
  )
    return false;
  const [accumulator, item, index] = callback.params;
  if (
    !isNodeOfType(accumulator, "Identifier") ||
    !isNodeOfType(item, "Identifier") ||
    !isNodeOfType(index, "Identifier")
  )
    return false;
  const [appendStatement, returnStatement] = callback.body.body;
  if (
    !isNodeOfType(appendStatement, "ExpressionStatement") ||
    !isNodeOfType(returnStatement, "ReturnStatement") ||
    !returnStatement.argument
  )
    return false;
  const append = stripParenExpression(appendStatement.expression);
  if (
    !isNodeOfType(append, "CallExpression") ||
    !isDirectMethodCall(append, "push") ||
    !isNodeOfType(append.callee, "MemberExpression") ||
    append.arguments.length !== 1 ||
    !Object.is(stripParenExpression(append.arguments[0]), span)
  )
    return false;

  const refersTo = (parameter: EsTreeNode, expression: EsTreeNode): boolean => {
    const operand = stripParenExpression(expression);
    if (!isNodeOfType(operand, "Identifier")) return false;
    const symbol = context.scopes.symbolFor(operand);
    return symbol?.bindingIdentifier === parameter;
  };
  if (
    !refersTo(accumulator, append.callee.object) ||
    !refersTo(accumulator, returnStatement.argument) ||
    !refersTo(item, child.expression) ||
    !refersTo(index, attribute.value.expression)
  )
    return false;

  const reduction = findTransparentExpressionRoot(callback).parent;
  if (
    !isNodeOfType(reduction, "CallExpression") ||
    !isDirectMethodCall(reduction, "reduce") ||
    !isNodeOfType(reduction.callee, "MemberExpression") ||
    reduction.arguments.length !== 2 ||
    !Object.is(stripParenExpression(reduction.arguments[0]), callback)
  )
    return false;
  const seed = stripParenExpression(reduction.arguments[1]);
  const source = stripParenExpression(reduction.callee.object);
  if (
    !isNodeOfType(seed, "ArrayExpression") ||
    seed.elements.length !== 0 ||
    !isNodeOfType(source, "ArrayExpression") ||
    source.elements.length === 0 ||
    !source.elements.every(
      (element) => isNodeOfType(element, "Literal") && typeof element.value === "string",
    )
  )
    return false;

  // This whole-module shape exposes no other execution that could replace an
  // array method or change what this render returns.
  const owner = findEnclosingFunction(reduction);
  if (
    !isNodeOfType(owner, "FunctionDeclaration") ||
    owner.async ||
    owner.generator ||
    owner.params.length !== 0 ||
    !owner.id ||
    !isUppercaseName(owner.id.name)
  )
    return false;
  const result = getSingleReturnExpression(owner);
  if (!result || stripParenExpression(result) !== reduction) return false;
  const program = findProgramRoot(owner);
  if (
    !isNodeOfType(program, "Program") ||
    program.body.length !== 1 ||
    !isNodeOfType(owner.parent, "ExportNamedDeclaration") ||
    owner.parent.parent !== program
  )
    return false;

  const sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  return (
    Boolean(
      sourceText &&
      context.filename &&
      mayUseFixedLiteralJsxReduction(sourceText) &&
      !hasJsxRuntimePragma({ program, filename: context.filename, sourceText }),
    ) && getStockReactStateJsxDialect(context) === "automatic"
  );
};
