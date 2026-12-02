import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { findExportedValue } from "./find-exported-value.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isNodeOfType } from "./is-node-of-type.js";

export const hasClosedDefaultFunctionExport = (
  component: EsTreeNode,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(component, "FunctionDeclaration") ||
    !component.id ||
    findExportedValue(program, "default") !== component
  )
    return false;
  const bindings = getFunctionBindingSymbols(component, scopes);
  const [binding] = bindings;
  return (
    bindings.length === 1 &&
    binding?.declarationNode === component &&
    hasCompleteSymbolReferences(binding, program, scopes) &&
    binding.references.every(
      ({ flag, identifier }) =>
        flag === "read" &&
        isNodeOfType(identifier.parent, "ExportDefaultDeclaration") &&
        identifier.parent.declaration === identifier,
    )
  );
};
