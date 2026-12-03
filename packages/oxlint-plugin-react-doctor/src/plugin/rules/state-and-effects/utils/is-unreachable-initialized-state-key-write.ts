import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasClosedReactStateProvider } from "../../../utils/has-closed-react-state-provider.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isPrimitiveLiteral } from "../../../utils/is-primitive-literal.js";
import { isProvenUnmodifiedReactApiCall } from "../../../utils/is-proven-unmodified-react-api-call.js";
import { isWithinAssignmentTarget } from "../../../utils/is-within-assignment-target.js";
import { hasStockReactStateProvider } from "../../../utils/react-state-provider-snapshot.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const readStringLiteral = (node: EsTreeNode): string | null => {
  const expression = stripParenExpression(node);
  return isNodeOfType(expression, "Literal") && typeof expression.value === "string"
    ? expression.value
    : null;
};

const readGuardKeys = (
  member: EsTreeNodeOfType<"MemberExpression">,
  owner: EsTreeNode,
  ownerBody: EsTreeNode,
  scopes: ScopeAnalysis,
): ReadonlyArray<string> => {
  const staticKey = getStaticPropertyKeyName(member, { allowComputedString: true });
  if (staticKey !== null) return [staticKey];
  const property = stripParenExpression(member.property);
  if (!isNodeOfType(property, "Identifier")) return [];
  const binding = scopes.symbolFor(property);
  const declaration = binding?.declarationNode;
  if (
    binding?.kind !== "const" ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    declaration.id !== binding.bindingIdentifier ||
    declaration.parent?.parent !== ownerBody ||
    !declaration.init
  )
    return [];
  const initializer = stripParenExpression(declaration.init);
  const directKey = readStringLiteral(initializer);
  if (directKey !== null) return [directKey];
  if (!isNodeOfType(initializer, "ConditionalExpression")) return [];
  const test = stripParenExpression(initializer.test);
  const input = isNodeOfType(test, "Identifier") ? scopes.symbolFor(test) : null;
  if (input?.kind !== "parameter" || input.scope !== scopes.ownScopeFor(owner)) return [];
  const consequent = readStringLiteral(initializer.consequent);
  const alternate = readStringLiteral(initializer.alternate);
  return consequent !== null && alternate !== null ? [consequent, alternate] : [];
};

export const isUnreachableInitializedStateKeyWrite = (
  write: EsTreeNode,
  effect: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const statement = write.parent;
  if (
    !isNodeOfType(write, "CallExpression") ||
    write.optional ||
    !isNodeOfType(statement, "ExpressionStatement")
  )
    return false;
  const block = isNodeOfType(statement.parent, "BlockStatement") ? statement.parent : null;
  if (block && block.body.length !== 1) return false;
  const consequent = block ?? statement;
  const guard = consequent.parent;
  if (!isNodeOfType(guard, "IfStatement") || guard.consequent !== consequent || guard.alternate)
    return false;
  const check = stripParenExpression(guard.test);
  if (!isNodeOfType(check, "BinaryExpression") || check.operator !== "===") return false;
  const left = stripParenExpression(check.left);
  const right = stripParenExpression(check.right);
  const [member, missing] = isNodeOfType(left, "MemberExpression") ? [left, right] : [right, left];
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.optional ||
    !isNodeOfType(missing, "Identifier") ||
    missing.name !== "undefined"
  )
    return false;

  const { scopes } = context;
  const owner = findEnclosingFunction(effect);
  const ownerBody = owner && "body" in owner ? owner.body : null;
  if (
    !owner ||
    !isNodeOfType(ownerBody, "BlockStatement") ||
    effect.parent?.parent !== ownerBody ||
    findEnclosingFunction(write) !== effect.arguments[0] ||
    !scopes.isGlobalReference(missing)
  )
    return false;

  const pair = resolveReactUseStatePair(write.callee, scopes);
  const state = pair?.stateSymbol;
  if (!pair || !state || scopes.symbolFor(member.object) !== state) return false;
  const declaration = pair.declarator;
  const stateCall = declaration.init;
  if (
    declaration.parent?.parent !== ownerBody ||
    !isNodeOfType(stateCall, "CallExpression") ||
    !isNodeOfType(stateCall.callee, "Identifier") ||
    stateCall.arguments.length !== 1 ||
    pair.setterSymbol.references.length !== 1 ||
    pair.setterSymbol.references[0].identifier !== write.callee ||
    pair.setterSymbol.references[0].flag !== "read"
  )
    return false;

  const initializer = stripParenExpression(stateCall.arguments[0]);
  if (!isNodeOfType(initializer, "ObjectExpression")) return false;
  const initializedKeys = new Set<string>();
  for (const entry of initializer.properties) {
    if (!isNodeOfType(entry, "Property") || entry.kind !== "init" || entry.method) return false;
    const key = getStaticPropertyKeyName(entry, { allowComputedString: true });
    const literal = stripParenExpression(entry.value);
    if (
      key === null ||
      key === "__proto__" ||
      initializedKeys.has(key) ||
      !isNodeOfType(literal, "Literal") ||
      literal.value === undefined ||
      !isPrimitiveLiteral(literal)
    )
      return false;
    initializedKeys.add(key);
  }
  const isInitializedRead = (candidate: EsTreeNodeOfType<"MemberExpression">): boolean => {
    const keys = readGuardKeys(candidate, owner, ownerBody, scopes);
    return keys.length > 0 && keys.every((key) => initializedKeys.has(key));
  };
  if (!isInitializedRead(member)) return false;

  const value = write.arguments[0];
  if (write.arguments.length !== 1 || !isNodeOfType(value, "ObjectExpression")) return false;
  const [spread, field] = value.properties;
  if (
    value.properties.length !== 2 ||
    !isNodeOfType(spread, "SpreadElement") ||
    scopes.symbolFor(spread.argument) !== state ||
    !isNodeOfType(field, "Property") ||
    field.kind !== "init" ||
    field.method ||
    !isNodeOfType(field.value, "Literal") ||
    field.value.value !== false
  )
    return false;
  const memberKey = getStaticPropertyKeyName(member, { allowComputedString: true });
  const fieldKey = getStaticPropertyKeyName(field, { allowComputedString: true });
  if (
    memberKey !== null
      ? fieldKey !== memberKey
      : !field.computed || scopes.symbolFor(field.key) !== scopes.symbolFor(member.property)
  )
    return false;

  const program = scopes.rootScope.node;
  const dependencies = effect.arguments[1];
  if (!isNodeOfType(dependencies, "ArrayExpression")) return false;
  return (
    hasClosedReactStateProvider(stateCall, scopes) &&
    isProvenUnmodifiedReactApiCall(effect, "useEffect", scopes) &&
    hasCompleteSymbolReferences(pair.setterSymbol, program, scopes) &&
    hasCompleteSymbolReferences(state, program, scopes) &&
    state.references.every(({ identifier, flag }) => {
      if (flag !== "read") return false;
      const parent = identifier.parent;
      if (parent === spread || parent === dependencies) return true;
      return (
        isNodeOfType(parent, "MemberExpression") &&
        parent.object === identifier &&
        !isWithinAssignmentTarget(parent) &&
        isInitializedRead(parent)
      );
    }) &&
    hasStockReactStateProvider(context)
  );
};
