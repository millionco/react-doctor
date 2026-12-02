import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isDirectNamedReactHookCall } from "../../utils/is-direct-named-react-hook-call.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { hasStockReactStateProvider } from "../../utils/react-state-provider-snapshot.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { unwrapExpression } from "./exhaustive-deps-low-level.js";

const getStandaloneConst = (statement: EsTreeNode | undefined) => {
  if (
    !isNodeOfType(statement, "VariableDeclaration") ||
    statement.kind !== "const" ||
    statement.declarations.length !== 1
  )
    return null;
  const [declaration] = statement.declarations;
  return declaration && isNodeOfType(declaration.id, "Identifier") && declaration.init
    ? { identifier: declaration.id, value: unwrapExpression(declaration.init) }
    : null;
};

const readDirectMemberCall = (expression: EsTreeNode, method: string) => {
  const call = unwrapExpression(expression);
  if (!isNodeOfType(call, "CallExpression") || call.optional) return null;
  const callee = unwrapExpression(call.callee);
  return isNodeOfType(callee, "MemberExpression") &&
    !callee.computed &&
    !callee.optional &&
    isNodeOfType(callee.property, "Identifier") &&
    callee.property.name === method &&
    isNodeOfType(callee.object, "Identifier")
    ? { receiver: callee.object, arguments: call.arguments }
    : null;
};

const isStringLiteral = (expression: EsTreeNode): boolean =>
  isNodeOfType(expression, "Literal") && typeof expression.value === "string";

const isRuntimeString = (expression: EsTreeNode, parameter: EsTreeNode, scopes: ScopeAnalysis) => {
  const value = unwrapExpression(expression);
  if (isStringLiteral(value)) return true;
  if (!isNodeOfType(value, "ConditionalExpression")) return false;
  const test = unwrapExpression(value.test);
  const consequent = unwrapExpression(value.consequent);
  if (
    !isNodeOfType(test, "BinaryExpression") ||
    test.operator !== "===" ||
    !isNodeOfType(test.right, "Literal") ||
    test.right.value !== "string" ||
    !isNodeOfType(consequent, "Identifier") ||
    !isStringLiteral(unwrapExpression(value.alternate))
  )
    return false;
  const type = unwrapExpression(test.left);
  if (!isNodeOfType(type, "UnaryExpression") || type.operator !== "typeof") return false;
  const operand = unwrapExpression(type.argument);
  return (
    isNodeOfType(operand, "Identifier") &&
    scopes.symbolFor(operand)?.bindingIdentifier === parameter &&
    scopes.symbolFor(consequent)?.bindingIdentifier === parameter
  );
};

export const findNativeSearchParamsMemoReadCoverage = (
  hookCall: EsTreeNodeOfType<"CallExpression">,
  missingKeys: ReadonlyArray<string>,
  context: RuleContext,
): string | null => {
  if (
    missingKeys.length !== 1 ||
    !missingKeys[0]?.endsWith(".get") ||
    !isDirectNamedReactHookCall(hookCall, "useMemo", context.scopes)
  )
    return null;
  const [callback, dependencies] = hookCall.arguments;
  if (
    hookCall.arguments.length !== 2 ||
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    isNodeOfType(callback.body, "BlockStatement") ||
    !isNodeOfType(dependencies, "ArrayExpression") ||
    dependencies.elements.length !== 1 ||
    !dependencies.elements[0]
  )
    return null;
  const read = readDirectMemberCall(callback.body, "get");
  const key = read?.arguments[0];
  if (!read || read.arguments.length !== 1 || !key || !isStringLiteral(unwrapExpression(key)))
    return null;

  // The two reads are the only operations on the private native carrier.
  // Exclude module code or a render prelude which could replace the intrinsic.
  const owner = findEnclosingFunction(hookCall);
  if (
    !isNodeOfType(owner, "FunctionDeclaration") ||
    owner.async ||
    owner.generator ||
    owner.params.length !== 1 ||
    !isNodeOfType(owner.params[0], "Identifier")
  )
    return null;
  const program = findProgramRoot(owner);
  if (
    !isNodeOfType(program, "Program") ||
    program.body.length !== 2 ||
    !isNodeOfType(program.body[0], "ImportDeclaration") ||
    program.body[0].specifiers.length !== 1 ||
    !isNodeOfType(owner.parent, "ExportNamedDeclaration") ||
    !Object.is(program.body[1], owner.parent)
  )
    return null;
  const statements = owner.body.body;
  if (statements.length !== 2 && statements.length !== 3) return null;
  const result = statements.at(-1);
  if (
    !isNodeOfType(result, "ReturnStatement") ||
    !result.argument ||
    !Object.is(unwrapExpression(result.argument), hookCall)
  )
    return null;

  const carrier = getStandaloneConst(statements[0]);
  const allocation = carrier?.value;
  if (
    !carrier ||
    !isNodeOfType(allocation, "NewExpression") ||
    !isNodeOfType(allocation.callee, "Identifier") ||
    allocation.callee.name !== "URLSearchParams" ||
    !context.scopes.isGlobalReference(allocation.callee) ||
    allocation.arguments.length !== 1 ||
    !isRuntimeString(allocation.arguments[0]!, owner.params[0], context.scopes)
  )
    return null;

  let serialization = unwrapExpression(dependencies.elements[0]);
  if (statements.length === 3) {
    const alias = getStandaloneConst(statements[1]);
    if (!alias || !isNodeOfType(serialization, "Identifier")) return null;
    const symbol = context.scopes.symbolFor(alias.identifier);
    if (
      !symbol ||
      context.scopes.symbolFor(serialization) !== symbol ||
      symbol.references.length !== 1 ||
      !hasCompleteSymbolReferences(symbol, program, context.scopes)
    )
      return null;
    serialization = alias.value;
  }
  const serialized = readDirectMemberCall(serialization, "toString");
  if (!serialized || serialized.arguments.length !== 0) return null;

  const symbol = context.scopes.symbolFor(carrier.identifier);
  const covered = `${carrier.identifier.name}.get`;
  return symbol &&
    context.scopes.symbolFor(read.receiver) === symbol &&
    context.scopes.symbolFor(serialized.receiver) === symbol &&
    symbol.references.length === 2 &&
    hasCompleteSymbolReferences(symbol, program, context.scopes) &&
    missingKeys[0] === covered &&
    hasStockReactStateProvider(context)
    ? covered
    : null;
};
