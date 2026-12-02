import { isAbsolute } from "node:path";
import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasClosedReactValueImports } from "../../../utils/has-closed-react-value-imports.js";
import { hasConfiguredReactHookOverride } from "../../../utils/has-configured-react-import-override.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isDirectNamedReactApiCall } from "../../../utils/is-direct-named-react-api-call.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isKeyedDraftTypeReference } from "../../../utils/is-keyed-draft-type-reference.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { someAst } from "../../../utils/some-ast.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const isStringLiteral = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "Literal") && typeof node.value === "string";

const readMemberCall = (
  node: EsTreeNode,
  method: string,
  argumentCount: number,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const candidate = stripParenExpression(node);
  if (
    !isNodeOfType(candidate, "CallExpression") ||
    candidate.optional ||
    candidate.arguments.length !== argumentCount ||
    !isNodeOfType(candidate.callee, "MemberExpression") ||
    candidate.callee.computed ||
    candidate.callee.optional ||
    !isNodeOfType(candidate.callee.property, "Identifier") ||
    candidate.callee.property.name !== method
  ) {
    return null;
  }
  return candidate;
};

const readMemberReceiver = (call: EsTreeNodeOfType<"CallExpression">): EsTreeNode | null =>
  isNodeOfType(call.callee, "MemberExpression") ? call.callee.object : null;

const readTokenizerInput = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
  approvedGlobals: Set<EsTreeNode>,
): EsTreeNode | null => {
  let current = expression;
  const filter = readMemberCall(current, "filter", 1);
  if (filter) {
    const [predicate] = filter.arguments;
    const receiver = readMemberReceiver(filter);
    if (
      !receiver ||
      !isNodeOfType(predicate, "Identifier") ||
      predicate.name !== "Boolean" ||
      !scopes.isGlobalReference(predicate)
    ) {
      return null;
    }
    approvedGlobals.add(predicate);
    current = receiver;
  }
  const map = readMemberCall(current, "map", 1);
  if (map) {
    const [trim] = map.arguments;
    const receiver = readMemberReceiver(map);
    if (
      !receiver ||
      !isNodeOfType(trim, "ArrowFunctionExpression") ||
      trim.async ||
      trim.params.length !== 1 ||
      !isNodeOfType(trim.params[0], "Identifier")
    )
      return null;
    const returned = getSingleReturnExpression(trim);
    const trimCall = returned ? readMemberCall(returned, "trim", 0) : null;
    const token = trimCall ? readMemberReceiver(trimCall) : null;
    if (
      !isNodeOfType(token, "Identifier") ||
      scopes.symbolFor(token)?.bindingIdentifier !== trim.params[0]
    )
      return null;
    current = receiver;
  }
  const split = readMemberCall(current, "split", 1);
  if (!split || !isStringLiteral(split.arguments[0])) return null;
  const splitInput = readMemberReceiver(split);
  if (!splitInput) return null;
  const input = stripParenExpression(splitInput);
  if (
    isNodeOfType(input, "LogicalExpression") &&
    (input.operator === "||" || input.operator === "??") &&
    isStringLiteral(input.right)
  ) {
    return stripParenExpression(input.left);
  }
  return input;
};

const readPrivateParserArgument = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  approvedGlobals: Set<EsTreeNode>,
): EsTreeNode | null => {
  const [argument] = call.arguments;
  if (
    call.optional ||
    call.arguments.length !== 1 ||
    !isNodeOfType(argument, "Identifier") ||
    !isNodeOfType(call.callee, "Identifier")
  )
    return null;
  const parser = scopes.symbolFor(call.callee);
  if (
    !parser ||
    parser.kind !== "const" ||
    !parser.initializer ||
    !isNodeOfType(parser.declarationNode, "VariableDeclarator") ||
    parser.declarationNode.id !== parser.bindingIdentifier ||
    isNodeOfType(parser.declarationNode.parent?.parent, "ExportNamedDeclaration") ||
    !hasCompleteSymbolReferences(parser, scopes.rootScope.node, scopes)
  )
    return null;
  if (
    !parser.references.every(({ identifier, flag }) => {
      const usage = identifier.parent;
      if (
        flag !== "read" ||
        !isNodeOfType(usage, "CallExpression") ||
        usage.callee !== identifier ||
        usage.optional ||
        usage.arguments.length !== 1
      )
        return false;
      if (usage === call) return true;
      const [otherArgument] = usage.arguments;
      if (isStringLiteral(otherArgument)) return true;
      if (!isNodeOfType(otherArgument, "Identifier")) return false;
      const otherInput = scopes.symbolFor(otherArgument);
      return Boolean(
        otherInput?.kind === "const" &&
        otherInput.initializer &&
        isNodeOfType(otherInput.declarationNode, "VariableDeclarator") &&
        otherInput.declarationNode.id === otherInput.bindingIdentifier &&
        isProvenPrimitiveString(stripParenExpression(otherInput.initializer), scopes),
      );
    })
  )
    return null;
  const functionNode = stripParenExpression(parser.initializer);
  if (
    !isFunctionLike(functionNode) ||
    functionNode.async ||
    functionNode.generator ||
    functionNode.params.length !== 1 ||
    !isNodeOfType(functionNode.params[0], "Identifier")
  )
    return null;
  const expression = getSingleReturnExpression(functionNode);
  if (!expression) return null;
  const consumed = readTokenizerInput(expression, scopes, approvedGlobals);
  return isNodeOfType(consumed, "Identifier") &&
    scopes.symbolFor(consumed)?.bindingIdentifier === functionNode.params[0]
    ? argument
    : null;
};

const isProvenPrimitiveString = (source: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (isStringLiteral(source)) return true;
  if (!isNodeOfType(source, "ConditionalExpression")) return false;
  const guard = stripParenExpression(source.test);
  if (
    !isNodeOfType(guard, "BinaryExpression") ||
    guard.operator !== "===" ||
    !isNodeOfType(guard.left, "UnaryExpression") ||
    guard.left.operator !== "typeof" ||
    !isNodeOfType(guard.left.argument, "Identifier") ||
    !isNodeOfType(guard.right, "Literal") ||
    guard.right.value !== "string" ||
    !isNodeOfType(source.consequent, "Identifier") ||
    !isStringLiteral(source.alternate)
  )
    return false;
  const guarded = scopes.symbolFor(guard.left.argument);
  return guarded !== null && guarded === scopes.symbolFor(source.consequent);
};

const hasClosedStringCollectionProviders = (
  scopes: ScopeAnalysis,
  approvedGlobals: ReadonlySet<EsTreeNode>,
): boolean =>
  hasClosedReactValueImports(scopes) &&
  !someAst(scopes.rootScope.node, (node) => {
    if (isKeyedDraftTypeReference(node)) return false;
    if (isNodeOfType(node, "ThisExpression") || isNodeOfType(node, "TSDeclareFunction"))
      return true;
    if (
      (isNodeOfType(node, "VariableDeclaration") ||
        isNodeOfType(node, "ClassDeclaration") ||
        isNodeOfType(node, "TSEnumDeclaration") ||
        isNodeOfType(node, "TSModuleDeclaration")) &&
      node.declare
    )
      return true;
    if (isNodeOfType(node, "Identifier")) {
      return !approvedGlobals.has(node) && scopes.isGlobalReference(node);
    }
    if (!isNodeOfType(node, "Property") && !isNodeOfType(node, "MemberExpression")) return false;
    const key = getStaticPropertyKeyName(node, {
      allowComputedString: true,
      stringifyNonStringLiterals: true,
    });
    return (
      (node.computed && key === null) ||
      key === "constructor" ||
      key === "prototype" ||
      key === "__proto__" ||
      key === "__lookupGetter__" ||
      key === "__lookupSetter__"
    );
  });

export const readTokenizedStringDependency = (
  callback: EsTreeNode,
  reference: EsTreeNode,
  tokens: SymbolDescriptor,
  scopes: ScopeAnalysis,
  filename: string | undefined,
): string | null => {
  const memo = callback.parent;
  if (
    !filename ||
    !isAbsolute(filename) ||
    !isNodeOfType(memo, "CallExpression") ||
    memo.arguments[0] !== callback ||
    !isDirectNamedReactApiCall(memo, "useMemo", scopes) ||
    !isNodeOfType(memo.arguments[1], "ArrayExpression") ||
    memo.arguments[1].elements.some((element) => isNodeOfType(element, "SpreadElement")) ||
    tokens.kind !== "const" ||
    !tokens.initializer ||
    !isNodeOfType(tokens.declarationNode, "VariableDeclarator") ||
    tokens.declarationNode.id !== tokens.bindingIdentifier ||
    tokens.references.length !== 1 ||
    tokens.references[0].flag !== "read" ||
    tokens.references[0].identifier !== reference
  )
    return null;
  const returned = getSingleReturnExpression(callback);
  const constructed = returned ? stripParenExpression(returned) : null;
  if (
    !isNodeOfType(constructed, "NewExpression") ||
    !isNodeOfType(constructed.callee, "Identifier") ||
    constructed.callee.name !== "Set" ||
    !scopes.isGlobalReference(constructed.callee) ||
    constructed.arguments.length !== 1 ||
    constructed.arguments[0] !== reference
  )
    return null;
  const approvedGlobals = new Set<EsTreeNode>([constructed.callee]);
  const init = stripParenExpression(tokens.initializer);
  const input =
    readTokenizerInput(init, scopes, approvedGlobals) ??
    (isNodeOfType(init, "CallExpression")
      ? readPrivateParserArgument(init, scopes, approvedGlobals)
      : null);
  if (!isNodeOfType(input, "Identifier")) return null;
  const raw = scopes.symbolFor(input);
  if (
    !raw ||
    raw.kind !== "const" ||
    !raw.initializer ||
    !isNodeOfType(raw.declarationNode, "VariableDeclarator") ||
    raw.declarationNode.id !== raw.bindingIdentifier ||
    raw.references.some(({ flag }) => flag !== "read") ||
    !memo.arguments[1].elements.some(
      (dependency) =>
        isNodeOfType(dependency, "Identifier") && scopes.symbolFor(dependency) === raw,
    ) ||
    !isProvenPrimitiveString(stripParenExpression(raw.initializer), scopes) ||
    !hasCompleteSymbolReferences(tokens, scopes.rootScope.node, scopes) ||
    !hasCompleteSymbolReferences(raw, scopes.rootScope.node, scopes) ||
    !hasClosedStringCollectionProviders(scopes, approvedGlobals) ||
    hasConfiguredReactHookOverride(filename)
  )
    return null;
  return raw.name;
};
