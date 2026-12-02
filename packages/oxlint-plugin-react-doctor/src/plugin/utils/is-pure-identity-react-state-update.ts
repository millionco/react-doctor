import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPureIdentityFunction } from "./is-pure-identity-function.js";
import { resolveConstIdentifierAlias } from "./resolve-const-identifier-alias.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";

export const isPureIdentityReactStateUpdate = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const [updater] = call.arguments;
  if (
    !isNodeOfType(call.callee, "Identifier") ||
    !updater ||
    call.arguments.length !== 1 ||
    !isPureIdentityFunction(updater, scopes)
  ) {
    return false;
  }
  const setter = resolveConstIdentifierAlias(call.callee, scopes, true);
  const declarator = setter?.declarationNode;
  const hook = isNodeOfType(declarator, "VariableDeclarator") ? declarator.init : null;
  if (
    setter?.kind !== "const" ||
    !isNodeOfType(hook, "CallExpression") ||
    hook.optional ||
    !isNodeOfType(hook.callee, "Identifier") ||
    scopes.symbolFor(hook.callee)?.kind !== "import"
  ) {
    return false;
  }
  const origin = resolveImportedApiReference(hook.callee, scopes);
  return origin?.source === "react" && origin.importedName === "useState";
};
