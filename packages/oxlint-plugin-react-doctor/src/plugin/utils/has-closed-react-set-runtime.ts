import type { RuleContext } from "./rule-context.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasClosedReactValueImports } from "./has-closed-react-value-imports.js";
import { isKeyedDraftTypeReference } from "./is-keyed-draft-type-reference.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { someAst } from "./some-ast.js";

const UNSAFE_MEMBER_NAMES = new Set(["constructor", "__proto__", "prototype"]);

export const hasClosedReactCollectionRuntime = (
  context: RuleContext,
  collection: "Set" | "Map",
): boolean => {
  const { scopes } = context;
  if (!hasClosedReactValueImports(scopes)) return false;
  return !someAst(scopes.rootScope.node, (node) => {
    if (isKeyedDraftTypeReference(node)) return false;
    if (isNodeOfType(node, "TSDeclareFunction")) return true;
    if (
      (isNodeOfType(node, "VariableDeclaration") ||
        isNodeOfType(node, "ClassDeclaration") ||
        isNodeOfType(node, "TSEnumDeclaration") ||
        isNodeOfType(node, "TSModuleDeclaration")) &&
      node.declare
    ) {
      return true;
    }
    if (isNodeOfType(node, "Identifier") && scopes.isGlobalReference(node)) {
      if (node.name === collection || node.name === "undefined") return false;
      const parent = node.parent;
      return !(
        node.name === "window" &&
        isNodeOfType(parent, "UnaryExpression") &&
        parent.operator === "typeof" &&
        parent.argument === node
      );
    }
    if (!isNodeOfType(node, "Property") && !isNodeOfType(node, "MemberExpression")) return false;
    const key = getStaticPropertyKeyName(node, {
      allowComputedString: true,
      stringifyNonStringLiterals: true,
    });
    return (
      (node.computed && key === null) ||
      (key !== null && UNSAFE_MEMBER_NAMES.has(key)) ||
      key === "__lookupGetter__" ||
      key === "__lookupSetter__"
    );
  });
};

export const hasClosedReactSetRuntime = (context: RuleContext): boolean =>
  hasClosedReactCollectionRuntime(context, "Set");
