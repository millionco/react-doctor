import type { ScopeAnalysis, SymbolDescriptor } from "../../../../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "../../../../utils/es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "../../../../utils/find-transparent-expression-root.js";
import { getStaticPropertyName } from "../../../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../../../utils/is-node-of-type.js";
import { isProvenGlobalNamespaceReference } from "../../../../utils/is-proven-global-namespace-reference.js";
import { isWithinAssignmentTarget } from "../../../../utils/is-within-assignment-target.js";
import { stripParenExpression } from "../../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../../utils/walk-ast.js";

type EnumMembers = ReadonlyMap<string, string>;

const membersBySymbol = new WeakMap<SymbolDescriptor, EnumMembers | null>();
const unsafeRuntimeByScope = new WeakMap<ScopeAnalysis, boolean>();

const hasUnsupportedEnumRuntime = (scopes: ScopeAnalysis): boolean => {
  const cached = unsafeRuntimeByScope.get(scopes);
  if (cached !== undefined) return cached;

  let unsupported = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (unsupported) return false;
    if (isNodeOfType(node, "CallExpression")) {
      const callee = stripParenExpression(node.callee);
      if (isNodeOfType(callee, "Identifier") && callee.name === "eval") unsupported = true;
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const propertyName = getStaticPropertyName(node);
      if (
        propertyName === "__proto__" ||
        ((propertyName === "prototype" || propertyName === "getPrototypeOf") &&
          isProvenGlobalNamespaceReference(node.object, "Object", scopes)) ||
        (propertyName === "getPrototypeOf" &&
          isProvenGlobalNamespaceReference(node.object, "Reflect", scopes))
      ) {
        unsupported = true;
      }
    }
    return !unsupported;
  });
  unsafeRuntimeByScope.set(scopes, unsupported);
  return unsupported;
};

const collectClosedEnumMembers = (
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
): EnumMembers | null => {
  const declaration = symbol.declarationNode;
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(declaration, "TSEnumDeclaration") ||
    declaration.const ||
    declaration.declare ||
    !isNodeOfType(program, "Program") ||
    declaration.parent !== program ||
    !program.body.some(
      (statement) =>
        isNodeOfType(statement, "ImportDeclaration") && statement.importKind !== "type",
    ) ||
    symbol.scope.symbols.some((other) => other !== symbol && other.name === symbol.name) ||
    !hasCompleteSymbolReferences(symbol, program, scopes) ||
    hasUnsupportedEnumRuntime(scopes)
  ) {
    return null;
  }

  const members = new Map<string, string>();
  for (const member of declaration.body.members) {
    const key = isNodeOfType(member.id, "Identifier") ? member.id.name : null;
    const initializer = member.initializer;
    if (
      key === null ||
      key === "__proto__" ||
      members.has(key) ||
      !isNodeOfType(initializer, "Literal") ||
      typeof initializer.value !== "string"
    ) {
      return null;
    }
    members.set(key, initializer.value);
  }

  // Ordinary TypeScript enums are mutable objects. Inspect every reference
  // before treating the declared strings as stable values.
  for (const reference of symbol.references) {
    const object = findTransparentExpressionRoot(reference.identifier);
    const member = object.parent;
    if (
      reference.flag !== "read" ||
      !isNodeOfType(member, "MemberExpression") ||
      member.object !== object ||
      member.optional ||
      !members.has(getStaticPropertyName(member) ?? "") ||
      isWithinAssignmentTarget(findTransparentExpressionRoot(member))
    ) {
      return null;
    }
  }
  return members;
};

export const readClosedStringEnumMember = (
  expression: EsTreeNodeOfType<"MemberExpression">,
  scopes: ScopeAnalysis,
): string | undefined => {
  const object = stripParenExpression(expression.object);
  const key = getStaticPropertyName(expression);
  if (key === null || !isNodeOfType(object, "Identifier")) return undefined;
  const symbol = scopes.symbolFor(object);
  if (symbol?.kind !== "ts-enum") return undefined;

  const cached = membersBySymbol.get(symbol);
  if (cached !== undefined) return cached?.get(key);

  const members = collectClosedEnumMembers(symbol, scopes);
  membersBySymbol.set(symbol, members);
  return members?.get(key);
};
