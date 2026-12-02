import { hasStockAppendOnlyExternalStoreProvider } from "../../../utils/react-state-provider-snapshot.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { EXTERNAL_STORE_SHIM_SOURCE } from "./is-supported-external-store-provider.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findProgramRoot } from "../../../utils/find-program-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getRuntimeStaticDependencySource } from "../../../utils/get-runtime-static-dependency-source.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";

const getSnapshotIdentifier = (
  getter: EsTreeNode | null | undefined,
): EsTreeNodeOfType<"Identifier"> | null => {
  if (!isNodeOfType(getter, "ArrowFunctionExpression") || getter.async || getter.params.length > 0)
    return null;
  const body = getter.body;
  if (isNodeOfType(body, "BlockStatement")) {
    if (body.body.length !== 1 || !isNodeOfType(body.body[0], "ReturnStatement")) return null;
    const value = body.body[0].argument;
    return isNodeOfType(value, "Identifier") ? value : null;
  }
  const value = stripParenExpression(body);
  return isNodeOfType(value, "Identifier") ? value : null;
};

const getAppendAssignment = (
  node: EsTreeNode | null | undefined,
  registry: SymbolDescriptor,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"AssignmentExpression"> | null => {
  if (
    !isNodeOfType(node, "AssignmentExpression") ||
    node.operator !== "=" ||
    !isNodeOfType(node.left, "Identifier") ||
    scopes.symbolFor(node.left) !== registry ||
    !isNodeOfType(node.parent, "ExpressionStatement") ||
    !isNodeOfType(node.right, "ArrayExpression") ||
    node.right.elements.length !== 2
  ) {
    return null;
  }
  const [prefix, added] = node.right.elements;
  if (
    !isNodeOfType(prefix, "SpreadElement") ||
    !isNodeOfType(prefix.argument, "Identifier") ||
    scopes.symbolFor(prefix.argument) !== registry ||
    !isNodeOfType(added, "Identifier")
  ) {
    return null;
  }
  const addedSymbol = scopes.symbolFor(added);
  if (!addedSymbol || addedSymbol === registry || addedSymbol.kind !== "parameter") return null;
  return node;
};

const isClosedRegistry = (
  read: EsTreeNodeOfType<"Identifier">,
  scopes: ScopeAnalysis,
  program: EsTreeNodeOfType<"Program">,
): boolean => {
  const registry = scopes.symbolFor(read);
  if (
    !registry ||
    registry.kind !== "let" ||
    !isNodeOfType(registry.declarationNode, "VariableDeclarator") ||
    registry.declarationNode.id !== registry.bindingIdentifier ||
    registry.declarationNode.parent?.parent !== program ||
    !isNodeOfType(registry.initializer, "ArrayExpression") ||
    registry.initializer.elements.length !== 0 ||
    !hasCompleteSymbolReferences(registry, program, scopes)
  ) {
    return false;
  }

  let sawAppend = false;
  for (const reference of registry.references) {
    if (reference.identifier === read) continue;
    const parent = reference.identifier.parent;
    if (getAppendAssignment(parent, registry, scopes)?.left === reference.identifier) {
      sawAppend = true;
      continue;
    }
    if (
      reference.flag !== "read" ||
      !isNodeOfType(parent, "SpreadElement") ||
      !isNodeOfType(parent.parent, "ArrayExpression") ||
      !getAppendAssignment(parent.parent.parent, registry, scopes)
    ) {
      return false;
    }
  }
  return sawAppend;
};

const UNSUPPORTED_GLOBAL_REFERENCES = new Set([
  "Array",
  "Object",
  "Reflect",
  "Symbol",
  "Proxy",
  "eval",
  "Function",
  "window",
  "document",
  "globalThis",
  "global",
  "self",
  "top",
  "parent",
  "frames",
  "require",
  "module",
]);
const REFLECTIVE_MEMBER_NAMES = new Set(["constructor", "prototype", "__proto__"]);

const hasUntrackedRegistryAccess = (program: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  let unsafe = false;
  walkAst(program, (node) => {
    if (unsafe) return false;
    const imported = getRuntimeStaticDependencySource(node);
    if (
      (imported !== null && imported !== "react" && imported !== EXTERNAL_STORE_SHIM_SOURCE) ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "MetaProperty") ||
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "MemberExpression") &&
        (node.computed || REFLECTIVE_MEMBER_NAMES.has(getStaticPropertyName(node) ?? ""))) ||
      (isNodeOfType(node, "Property") &&
        isNodeOfType(node.parent, "ObjectPattern") &&
        (node.computed || REFLECTIVE_MEMBER_NAMES.has(getStaticPropertyKeyName(node) ?? ""))) ||
      (isNodeOfType(node, "Identifier") &&
        UNSUPPORTED_GLOBAL_REFERENCES.has(node.name) &&
        scopes.isGlobalReference(node) &&
        scopes.referenceFor(node))
    ) {
      unsafe = true;
      return false;
    }
  });
  return unsafe;
};

const hasUnmodifiedClassicReactFactory = (site: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  for (let scope = scopes.scopeFor(site); scope; ) {
    const react = scope.symbolsByName.get("React");
    if (react) {
      if (react.kind !== "import" || react.references.length !== 0) return false;
      const imported = resolveImportedApiReference(react.bindingIdentifier, scopes);
      return (
        imported?.source === "react" &&
        (imported.isNamespace || imported.importedName === "default")
      );
    }
    if (!scope.parent) return false;
    scope = scope.parent;
  }
  return false;
};

const rendersRegistryEntryAtOriginalIndex = (
  callback: EsTreeNodeOfType<"ArrowFunctionExpression">,
  keyIndex: EsTreeNodeOfType<"Identifier">,
  scopes: ScopeAnalysis,
): boolean => {
  const [entry, index] = callback.params;
  const element = stripParenExpression(callback.body);
  if (
    callback.async ||
    !isNodeOfType(entry, "Identifier") ||
    !isNodeOfType(index, "Identifier") ||
    !isNodeOfType(element, "JSXElement")
  )
    return false;

  const opening = element.openingElement;
  const attribute = opening.attributes[0];
  const indexSymbol = scopes.symbolFor(index);
  return (
    opening.selfClosing &&
    hasUnmodifiedClassicReactFactory(opening, scopes) &&
    opening.attributes.length === 1 &&
    isNodeOfType(opening.name, "JSXIdentifier") &&
    scopes.referenceFor(opening.name)?.resolvedSymbol?.bindingIdentifier === entry &&
    isNodeOfType(attribute, "JSXAttribute") &&
    isNodeOfType(attribute.name, "JSXIdentifier") &&
    attribute.name.name === "key" &&
    isNodeOfType(attribute.value, "JSXExpressionContainer") &&
    attribute.value.expression === keyIndex &&
    indexSymbol?.references.length === 1 &&
    indexSymbol.references[0].identifier === keyIndex
  );
};

export const isAppendOnlyExternalStoreMap = (
  iterator: EsTreeNodeOfType<"CallExpression">,
  keyIndex: EsTreeNodeOfType<"Identifier">,
  context: RuleContext,
): boolean => {
  const scopes = context.scopes;
  if (
    iterator.optional ||
    !isNodeOfType(iterator.callee, "MemberExpression") ||
    iterator.callee.optional ||
    getStaticPropertyName(iterator.callee) !== "map" ||
    !isNodeOfType(iterator.callee.object, "Identifier") ||
    iterator.arguments.length !== 1 ||
    !isNodeOfType(iterator.arguments[0], "ArrowFunctionExpression") ||
    iterator.arguments[0].params.length !== 2 ||
    !rendersRegistryEntryAtOriginalIndex(iterator.arguments[0], keyIndex, scopes)
  ) {
    return false;
  }
  const receiver = iterator.callee.object;
  const snapshot = scopes.symbolFor(receiver);
  if (
    !snapshot ||
    snapshot.references.length !== 1 ||
    snapshot.references[0].identifier !== receiver
  )
    return false;
  const initializer = getDirectConstInitializer(snapshot);
  if (
    !isNodeOfType(initializer, "CallExpression") ||
    initializer.optional ||
    initializer.arguments.length !== 2 ||
    findEnclosingFunction(initializer) !== findEnclosingFunction(iterator) ||
    !isNodeOfType(initializer.callee, "Identifier") ||
    scopes.symbolFor(initializer.callee)?.kind !== "import"
  ) {
    return false;
  }
  const sourceText = context.sourceCode?.getText?.();
  if (sourceText === undefined || /@jsx(?:ImportSource|Runtime|Frag)?\b/.test(sourceText))
    return false;

  const api = resolveImportedApiReference(initializer.callee, scopes);
  if (api?.importedName !== "useSyncExternalStore") return false;
  const getter = getSnapshotIdentifier(initializer.arguments[1]);
  const program = findProgramRoot(iterator);
  return (
    getter !== null &&
    isNodeOfType(program, "Program") &&
    program.sourceType === "module" &&
    hasCompleteSymbolReferences(snapshot, program, scopes) &&
    isClosedRegistry(getter, scopes, program) &&
    !hasUntrackedRegistryAccess(program, scopes) &&
    hasStockAppendOnlyExternalStoreProvider(context, api.source)
  );
};
