import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { getResolvedStaticPropertyName } from "../../../utils/get-resolved-static-property-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasPossibleStaticPropertyMutationOrEscape } from "../../../utils/has-static-property-write-before.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isProvenGlobalNamespaceReference } from "../../../utils/is-proven-global-namespace-reference.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { someAst } from "../../../utils/some-ast.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

const BUILTIN_MODULE_ACCESS_METHODS = new Set([
  "getBuiltinModule",
  "require",
  "syncBuiltinESMExports",
]);
const FILESYSTEM_MODULE_SPECS = new Set(["node:fs", "fs"]);
const PROCESS_MODULE_SPECS = new Set(["node:process", "process"]);
const STOCK_FILESYSTEM_MODULE_SPECS = new Set([
  ...FILESYSTEM_MODULE_SPECS,
  "node:module",
  "module",
]);

const DIRECTORY_OVERRIDE_METHODS = new Set([
  "mock",
  "doMock",
  "unstable_mockModule",
  "module",
  "replace",
]);
const directoryOverridesByScope = new WeakMap<ScopeAnalysis, boolean>();

const hasDirectoryProviderOverride = (scopes: ScopeAnalysis): boolean => {
  const cached = directoryOverridesByScope.get(scopes);
  if (cached !== undefined) return cached;
  const hasMutableBuiltinBinding = scopes.rootScope.symbols.some((symbol) => {
    if (symbol.kind !== "import") return false;
    const imported = resolveImportedApiReference(symbol.bindingIdentifier, scopes);
    if (!imported) return false;
    if (FILESYSTEM_MODULE_SPECS.has(imported.source)) {
      // A default export or transpiled namespace can expose the same mutable
      // module object that a separate CommonJS-transpiled named import reads.
      return (
        (imported.isNamespace || imported.importedName === "default") &&
        hasPossibleStaticPropertyMutationOrEscape(symbol.bindingIdentifier, "readdirSync", scopes)
      );
    }
    if (PROCESS_MODULE_SPECS.has(imported.source)) {
      return imported.importedName === "getBuiltinModule";
    }
    if (imported.source !== "node:module" && imported.source !== "module") return false;
    return (
      imported.isNamespace ||
      imported.importedName === "default" ||
      imported.importedName === "syncBuiltinESMExports" ||
      imported.importedName === "createRequire" ||
      imported.importedName === "register" ||
      imported.importedName === "registerHooks"
    );
  });
  const hasDirectoryProviderMock =
    hasMutableBuiltinBinding ||
    someAst(scopes.rootScope.node, (node) => {
      if (
        isNodeOfType(node, "Identifier") &&
        node.name === "require" &&
        scopes.isGlobalReference(node)
      ) {
        return true;
      }
      if (isNodeOfType(node, "MemberExpression")) {
        const memberName = getResolvedStaticPropertyName(node, scopes);
        if (memberName !== null && BUILTIN_MODULE_ACCESS_METHODS.has(memberName)) return true;
        if (memberName === "default" || memberName === null) {
          const provider = resolveImportedApiReference(node.object, scopes);
          if (provider?.isNamespace && FILESYSTEM_MODULE_SPECS.has(provider.source)) return true;
          if (
            memberName === null &&
            (isProvenGlobalNamespaceReference(node.object, "process", scopes) ||
              (provider !== null && PROCESS_MODULE_SPECS.has(provider.source)))
          ) {
            return true;
          }
        }
      }
      if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
        const memberName = getResolvedStaticPropertyName(node, scopes);
        if (memberName !== null && BUILTIN_MODULE_ACCESS_METHODS.has(memberName)) return true;
      }
      if (isNodeOfType(node, "ImportExpression")) {
        return (
          !isNodeOfType(node.source, "Literal") ||
          (typeof node.source.value === "string" &&
            STOCK_FILESYSTEM_MODULE_SPECS.has(node.source.value))
        );
      }
      if (!isNodeOfType(node, "CallExpression") || !node.arguments[0]) return false;
      const callee = stripParenExpression(node.callee);
      const method = isNodeOfType(callee, "Identifier")
        ? callee.name
        : isNodeOfType(callee, "MemberExpression")
          ? getResolvedStaticPropertyName(callee, scopes)
          : null;
      const target = stripParenExpression(node.arguments[0]);
      if (method === "spyOn") {
        const provider = resolveImportedApiReference(target, scopes);
        const property = node.arguments[1];
        return (
          provider !== null &&
          FILESYSTEM_MODULE_SPECS.has(provider.source) &&
          isNodeOfType(property, "Literal") &&
          property.value === "readdirSync"
        );
      }
      if (method === null || !DIRECTORY_OVERRIDE_METHODS.has(method)) return false;
      const module = isNodeOfType(target, "ImportExpression") ? target.source : target;
      return (
        isNodeOfType(module, "Literal") &&
        typeof module.value === "string" &&
        FILESYSTEM_MODULE_SPECS.has(module.value)
      );
    });
  directoryOverridesByScope.set(scopes, hasDirectoryProviderMock);
  return hasDirectoryProviderMock;
};

export const isStockNodeDirectoryListing = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(expression, "CallExpression") || expression.optional) return false;
  const callee = stripParenExpression(expression.callee);
  if (isNodeOfType(callee, "Identifier")) {
    const binding = scopes.symbolFor(callee);
    if (binding?.kind !== "import" || !isNodeOfType(binding.declarationNode, "ImportSpecifier")) {
      return false;
    }
  } else {
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      callee.optional ||
      getStaticPropertyName(callee) !== "readdirSync"
    ) {
      return false;
    }
    const namespace = stripParenExpression(callee.object);
    if (!isNodeOfType(namespace, "Identifier")) return false;
    const binding = scopes.symbolFor(namespace);
    if (
      binding?.kind !== "import" ||
      !isNodeOfType(binding.declarationNode, "ImportNamespaceSpecifier")
    ) {
      return false;
    }
  }
  const imported = resolveImportedApiReference(callee, scopes);
  if (imported?.source !== "node:fs" || imported.importedName !== "readdirSync") return false;
  return !hasDirectoryProviderOverride(scopes);
};
