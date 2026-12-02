import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import { getImportedName } from "./get-imported-name.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { walkAst } from "./walk-ast.js";

export const hasClosedReactValueImports = (
  scopes: ScopeAnalysis,
  allowReactDomClient = false,
): boolean => {
  let closed = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!closed) return false;
    if (isNodeOfType(node, "ImportDeclaration") && node.importKind !== "type") {
      closed =
        (node.source.value === "react" ||
          (allowReactDomClient && node.source.value === "react-dom/client")) &&
        node.specifiers.length > 0 &&
        node.specifiers.every(
          (specifier) =>
            isNodeOfType(specifier, "ImportSpecifier") && getImportedName(specifier) !== "default",
        );
    } else if (
      isNodeOfType(node, "ImportExpression") ||
      (isNodeOfType(node, "TSImportEqualsDeclaration") && node.importKind !== "type") ||
      ((isNodeOfType(node, "ExportNamedDeclaration") ||
        isNodeOfType(node, "ExportAllDeclaration")) &&
        node.exportKind !== "type" &&
        node.source !== null &&
        node.source !== undefined)
    ) {
      closed = false;
    } else if (
      isNodeOfType(node, "Identifier") &&
      (node.name === "require" ||
        node.name === "module" ||
        node.name === "exports" ||
        node.name === "eval" ||
        node.name === "Function") &&
      scopes.isGlobalReference(node)
    ) {
      closed = false;
    }
  });
  return closed;
};
