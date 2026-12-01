import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { getValueImportDeclaration } from "./get-value-import-declaration.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isErasedTypeScriptBinding } from "./is-erased-typescript-binding.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isTypeScriptTypePosition } from "./is-typescript-type-position.js";
import { resolveRuntimeValueBinding } from "./resolve-runtime-value-binding.js";
import { walkAst } from "./walk-ast.js";

export const getClosedClassicReactJsxReceiver = (
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"ImportDefaultSpecifier" | "ImportNamespaceSpecifier"> | null => {
  const binding = resolveRuntimeValueBinding(scopes.rootScope, "React");
  if (!binding || binding.scope !== scopes.rootScope) return null;
  const program = scopes.rootScope.node;
  const specifier = binding.declarationNode;
  const declaration = getValueImportDeclaration(binding);
  if (
    !isNodeOfType(program, "Program") ||
    (!isNodeOfType(specifier, "ImportDefaultSpecifier") &&
      !isNodeOfType(specifier, "ImportNamespaceSpecifier")) ||
    !isNodeOfType(declaration, "ImportDeclaration") ||
    declaration.source.value !== "react" ||
    declaration.attributes?.length ||
    binding.references.some(
      ({ identifier, flag }) => flag !== "read" || !isTypeScriptTypePosition(identifier),
    ) ||
    !hasCompleteSymbolReferences(binding, program, scopes)
  ) {
    return null;
  }

  const pendingScopes = [scopes.rootScope];
  for (let scope = pendingScopes.pop(); scope; scope = pendingScopes.pop()) {
    if (
      scope.symbols.some(
        (symbol) =>
          symbol.name === "React" && symbol !== binding && !isErasedTypeScriptBinding(symbol),
      )
    ) {
      return null;
    }
    pendingScopes.push(...scope.children);
  }

  let sawJsx = false;
  let closed = true;
  walkAst(program, (node) => {
    if (!closed) return false;
    if (isNodeOfType(node, "JSXOpeningElement") || isNodeOfType(node, "JSXOpeningFragment")) {
      sawJsx = true;
      closed = resolveRuntimeValueBinding(scopes.scopeFor(node), "React") === binding;
    }
    return closed;
  });
  return sawJsx && closed ? specifier : null;
};
