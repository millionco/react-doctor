import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getJsxAttributeName } from "../../../utils/get-jsx-attribute-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { isTypeScriptTypePosition } from "../../../utils/is-typescript-type-position.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import type { EffectStateWriteSite } from "./collect-effect-state-write-facts.js";

const isNull = (value: EsTreeNode | undefined): boolean =>
  isNodeOfType(value, "Literal") && value.value === null;

const isGlobalUndefined = (value: EsTreeNode | undefined, scopes: ScopeAnalysis): boolean =>
  isNodeOfType(value, "Identifier") &&
  value.name === "undefined" &&
  scopes.isGlobalReference(value);

const runtimeUses = (symbol: SymbolDescriptor) =>
  symbol.references
    .map(({ identifier }) => identifier)
    .filter((identifier) => !isTypeScriptTypePosition(identifier));

const readUrlCall = (
  expression: EsTreeNode | undefined,
  method: "createObjectURL" | "revokeObjectURL",
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const call = expression && stripParenExpression(expression);
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 1) {
    return null;
  }
  const member = stripParenExpression(call.callee);
  return isNodeOfType(member, "MemberExpression") &&
    !member.computed &&
    !member.optional &&
    getStaticPropertyName(member) === method &&
    isProvenUnmodifiedGlobalNamespaceReference(member.object, "URL", scopes, method, true)
    ? call
    : null;
};

const onlyExpression = (statement: EsTreeNode): EsTreeNode | undefined => {
  const expressionStatement =
    isNodeOfType(statement, "BlockStatement") && statement.body.length === 1
      ? statement.body[0]
      : statement;
  return isNodeOfType(expressionStatement, "ExpressionStatement")
    ? expressionStatement.expression
    : undefined;
};

const isImageSourceUse = (node: EsTreeNode): boolean => {
  const expression = node.parent;
  const attribute = expression?.parent;
  const opening = attribute?.parent;
  return (
    isNodeOfType(expression, "JSXExpressionContainer") &&
    isNodeOfType(attribute, "JSXAttribute") &&
    getJsxAttributeName(attribute.name) === "src" &&
    isNodeOfType(opening, "JSXOpeningElement") &&
    isNodeOfType(opening.name, "JSXIdentifier") &&
    opening.name.name === "img"
  );
};

const hasPairedDisposal = (
  state: SymbolDescriptor,
  owner: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const references = runtimeUses(state);
  return references.some((dependency) => {
    const deps = dependency.parent;
    const effect = deps?.parent;
    if (
      !isNodeOfType(deps, "ArrayExpression") ||
      deps.elements.length !== 1 ||
      !isNodeOfType(effect, "CallExpression") ||
      effect.arguments[1] !== deps ||
      !isReactApiCall(effect, "useEffect", scopes) ||
      !isNodeOfType(effect.parent, "ExpressionStatement") ||
      !isFunctionLike(owner) ||
      owner.body !== effect.parent.parent
    ) {
      return false;
    }
    const callback = effect.arguments[0];
    if (
      !isFunctionLike(callback) ||
      callback.async ||
      callback.generator ||
      !isNodeOfType(callback.body, "BlockStatement") ||
      callback.body.body.length !== 1
    ) {
      return false;
    }
    const [result] = callback.body.body;
    if (!isNodeOfType(result, "ReturnStatement") || !result.argument) return false;
    const cleanup = stripParenExpression(result.argument);
    if (
      !isFunctionLike(cleanup) ||
      cleanup.async ||
      cleanup.generator ||
      cleanup.params.length !== 0 ||
      !isNodeOfType(cleanup.body, "BlockStatement") ||
      cleanup.body.body.length !== 1
    ) {
      return false;
    }
    const [guard] = cleanup.body.body;
    if (!isNodeOfType(guard, "IfStatement") || guard.alternate) return false;
    const test = stripParenExpression(guard.test);
    const revoke = readUrlCall(onlyExpression(guard.consequent), "revokeObjectURL", scopes);
    const handle = revoke && stripParenExpression(revoke.arguments[0]);
    return (
      isNodeOfType(test, "Identifier") &&
      isNodeOfType(handle, "Identifier") &&
      scopes.symbolFor(test) === state &&
      scopes.symbolFor(handle) === state &&
      references.some(isImageSourceUse) &&
      references.every(
        (reference) =>
          reference === dependency ||
          reference === test ||
          reference === handle ||
          isImageSourceUse(reference),
      )
    );
  });
};

export const isOwnedObjectUrlPreviewClear = (
  write: EffectStateWriteSite,
  effect: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const clear = write.node;
  const value = write.value && stripParenExpression(write.value);
  if (!isNull(value) && !isGlobalUndefined(value, scopes)) return false;
  const callback = effect.arguments[0];
  const owner = findEnclosingFunction(effect);
  if (
    !isNodeOfType(clear, "CallExpression") ||
    clear.optional ||
    clear.arguments.length !== 1 ||
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !owner ||
    !isReactApiCall(effect, "useEffect", scopes)
  ) {
    return false;
  }
  const clearStatement = clear.parent;
  const clearBody = clearStatement?.parent;
  const clearBranch = clearBody?.parent;
  const exit = isNodeOfType(clearBody, "BlockStatement") ? clearBody.body.at(-1) : null;
  if (
    !isNodeOfType(clearStatement, "ExpressionStatement") ||
    !isNodeOfType(clearBody, "BlockStatement") ||
    !isNodeOfType(clearBranch, "IfStatement") ||
    clearBranch.consequent !== clearBody ||
    clearBranch.alternate ||
    clearBranch.parent !== callback.body ||
    clearBody.body.at(-2) !== clearStatement ||
    !isNodeOfType(exit, "ReturnStatement") ||
    exit.argument
  ) {
    return false;
  }
  const pair = resolveReactUseStatePair(write.setter, scopes);
  const state = pair?.stateSymbol;
  const stateCall = pair?.declarator.init;
  if (
    !pair ||
    !state ||
    !isNodeOfType(stateCall, "CallExpression") ||
    !isReactApiCall(stateCall, "useState", scopes) ||
    findEnclosingFunction(pair.declarator) !== owner ||
    stateCall.arguments.length > 1 ||
    !isSymbolReadOnly(state) ||
    !isSymbolReadOnly(pair.setterSymbol)
  ) {
    return false;
  }
  const initial = stateCall.arguments[0];
  if (isNull(value) ? !isNull(initial) : initial && !isGlobalUndefined(initial, scopes)) {
    return false;
  }
  const setterUses = runtimeUses(pair.setterSymbol);
  if (setterUses.length !== 2 || !setterUses.includes(clear.callee)) return false;
  const publicationRef = setterUses.find((reference) => reference !== clear.callee);
  const publication = publicationRef?.parent;
  if (
    !isNodeOfType(publication, "CallExpression") ||
    publication.optional ||
    publication.callee !== publicationRef ||
    publication.arguments.length !== 1 ||
    !isNodeOfType(publication.parent, "ExpressionStatement")
  ) {
    return false;
  }
  const statement = publication.parent;
  const enclosing = statement.parent;
  const branch =
    isNodeOfType(enclosing, "BlockStatement") &&
    enclosing.body.length === 1 &&
    isNodeOfType(enclosing.parent, "IfStatement") &&
    enclosing.parent.consequent === enclosing
      ? enclosing.parent
      : isNodeOfType(enclosing, "IfStatement") && enclosing.consequent === statement
        ? enclosing
        : null;
  const publicationSite = branch ?? statement;
  if (
    publicationSite.parent !== callback.body ||
    publicationSite.range[0] <= clearBranch.range[1]
  ) {
    return false;
  }
  const payload = stripParenExpression(publication.arguments[0]);
  let created = readUrlCall(payload, "createObjectURL", scopes);
  if (!created && branch && isNodeOfType(payload, "Identifier")) {
    const allocation = scopes.symbolFor(payload);
    const guard = stripParenExpression(branch.test);
    if (
      !allocation ||
      !isSymbolReadOnly(allocation) ||
      !isNodeOfType(guard, "Identifier") ||
      scopes.symbolFor(guard) !== allocation ||
      allocation.declarationNode.parent?.parent !== callback.body ||
      allocation.declarationNode.range[0] <= clearBranch.range[1] ||
      allocation.declarationNode.range[1] >= publicationSite.range[0] ||
      runtimeUses(allocation).some((reference) => reference !== payload && reference !== guard)
    ) {
      return false;
    }
    const initializer = getDirectConstInitializer(allocation);
    created = readUrlCall(
      isNodeOfType(initializer, "LogicalExpression") && initializer.operator === "&&"
        ? initializer.right
        : (initializer ?? undefined),
      "createObjectURL",
      scopes,
    );
  }
  return created !== null && hasPairedDisposal(state, owner, scopes);
};
