import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";

export const isDirectNamedReactApiCall = (
  call: EsTreeNode,
  api: string | ReadonlySet<string>,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    !isNodeOfType(call.callee, "Identifier") ||
    !isNodeOfType(scopes.symbolFor(call.callee)?.declarationNode, "ImportSpecifier")
  )
    return false;
  const imported = resolveImportedApiReference(call.callee, scopes);
  return (
    imported?.source === "react" &&
    imported.importedName !== null &&
    (typeof api === "string" ? imported.importedName === api : api.has(imported.importedName))
  );
};
