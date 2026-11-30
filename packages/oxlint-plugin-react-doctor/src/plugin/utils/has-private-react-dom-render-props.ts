import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { getImportedName } from "./get-imported-name.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isSymbolReadOnly } from "./is-symbol-read-only.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";
import { someAst } from "./some-ast.js";

const isNamedProviderCall = (
  call: EsTreeNode | null | undefined,
  source: string,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(call, "CallExpression") || call.optional) return false;
  if (!isNodeOfType(call.callee, "Identifier")) return false;
  if (!isNodeOfType(scopes.symbolFor(call.callee)?.declarationNode, "ImportSpecifier"))
    return false;
  const imported = resolveImportedApiReference(call.callee, scopes);
  return imported?.source === source && imported.importedName === name;
};

const getRootMethodCall = (receiver: EsTreeNode) => {
  const method = receiver.parent;
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.object !== receiver ||
    method.computed ||
    method.optional ||
    !isNodeOfType(method.property, "Identifier")
  ) {
    return null;
  }
  const call = method.parent;
  if (!isNodeOfType(call, "CallExpression") || call.callee !== method || call.optional) return null;
  return { method: method.property.name, call };
};

const hasInternalFunctionReferences = (
  expression: EsTreeNode,
  binding: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(expression, "FunctionDeclaration") &&
    !isNodeOfType(expression, "FunctionExpression")
  ) {
    return false;
  }
  const own =
    expression.id && scopes.ownScopeFor(expression)?.symbolsByName.get(expression.id.name);
  return Boolean(own && own !== binding && own.references.length !== 0);
};

const isConfinedRootBinding = (
  root: SymbolDescriptor,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isSymbolReadOnly(root) ||
    root.references.some(({ identifier }) => isWithinAssignmentTarget(identifier)) ||
    !hasCompleteSymbolReferences(root, program, scopes)
  ) {
    return false;
  }
  const owner = root.declarationNode.parent?.parent;
  if (!isNodeOfType(owner, "Program") && !isNodeOfType(owner, "BlockStatement")) return false;
  return root.references.every(({ identifier }) => {
    const usage = getRootMethodCall(identifier);
    return usage?.method === "render" || usage?.method === "unmount";
  });
};

const hasConfinedRootFactoryReferences = (
  specifier: EsTreeNodeOfType<"ImportSpecifier">,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (getImportedName(specifier) !== "createRoot") return false;
  const factory = scopes.symbolFor(specifier.local);
  if (
    !factory ||
    !isSymbolReadOnly(factory) ||
    !hasCompleteSymbolReferences(factory, program, scopes)
  ) {
    return false;
  }
  return factory.references.every(({ identifier }) => {
    const call = identifier.parent;
    if (!isNodeOfType(call, "CallExpression") || call.callee !== identifier || call.optional) {
      return false;
    }
    const usage = getRootMethodCall(call);
    if (usage?.method === "render" || usage?.method === "unmount") return true;
    const declaration = call.parent;
    if (
      !isNodeOfType(declaration, "VariableDeclarator") ||
      !isNodeOfType(declaration.id, "Identifier")
    ) {
      return false;
    }
    const root = scopes.symbolFor(declaration.id);
    return Boolean(
      root &&
      getDirectConstInitializer(root) === call &&
      isConfinedRootBinding(root, program, scopes),
    );
  });
};

const isOwnedRootRender = (
  element: EsTreeNode,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const render = element.parent;
  if (
    !isNodeOfType(render, "CallExpression") ||
    render.arguments.length !== 1 ||
    render.arguments[0] !== element ||
    !isNodeOfType(render.callee, "MemberExpression")
  ) {
    return false;
  }
  const entry = findEnclosingFunction(render);
  if (entry) {
    const [entryBinding] = getFunctionBindingSymbols(entry, scopes);
    if (
      !entryBinding ||
      entryBinding.references.length !== 0 ||
      hasInternalFunctionReferences(entry, entryBinding, scopes) ||
      !hasCompleteSymbolReferences(entryBinding, program, scopes)
    ) {
      return false;
    }
    const entryDeclaration = entryBinding.declarationNode;
    if (entryDeclaration !== entry && getDirectConstInitializer(entryBinding) !== entry) {
      return false;
    }
    const entryParent = entryDeclaration === entry ? entry.parent : entryDeclaration.parent?.parent;
    const entryScope = isNodeOfType(entryParent, "ExportNamedDeclaration")
      ? entryParent.parent
      : entryParent;
    if (entryScope !== program) return false;
  }
  const receiver = render.callee.object;
  const member = getRootMethodCall(receiver);
  if (member?.method !== "render" || member.call !== render) return false;
  if (isNamedProviderCall(receiver, "react-dom/client", "createRoot", scopes)) return true;
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const root = scopes.symbolFor(receiver);
  return Boolean(
    root &&
    isNamedProviderCall(
      getDirectConstInitializer(root),
      "react-dom/client",
      "createRoot",
      scopes,
    ) &&
    isConfinedRootBinding(root, program, scopes),
  );
};

export const hasPrivateReactDomRenderProps = (
  component: EsTreeNode,
  scopes: ScopeAnalysis,
  options?: { requireConfinedRoots?: boolean },
): boolean => {
  const program = scopes.rootScope.node;
  if (!isNodeOfType(program, "Program")) return false;
  const [owner] = getFunctionBindingSymbols(component, scopes);
  if (
    !owner ||
    owner.references.length === 0 ||
    hasInternalFunctionReferences(component, owner, scopes) ||
    !isSymbolReadOnly(owner) ||
    !hasCompleteSymbolReferences(owner, program, scopes)
  ) {
    return false;
  }
  const declaration = owner.declarationNode;
  const topLevel = isNodeOfType(declaration, "FunctionDeclaration")
    ? declaration
    : declaration.parent;
  if (topLevel?.parent !== program) return false;
  if (
    isNodeOfType(declaration, "VariableDeclarator") &&
    getDirectConstInitializer(owner) !== component
  ) {
    return false;
  }
  if (
    someAst(program, (node) => {
      if (
        isNodeOfType(node, "WithStatement") ||
        isNodeOfType(node, "ImportExpression") ||
        isNodeOfType(node, "TSImportEqualsDeclaration") ||
        isNodeOfType(node, "ExportAllDeclaration") ||
        (isNodeOfType(node, "ExportNamedDeclaration") && Boolean(node.source))
      ) {
        return true;
      }
      if (
        isNodeOfType(node, "Identifier") &&
        (node.name === "require" || node.name === "module" || node.name === "exports") &&
        scopes.isGlobalReference(node)
      ) {
        return true;
      }
      if (isNodeOfType(node, "CallExpression") && isNodeOfType(node.callee, "Identifier")) {
        return node.callee.name === "eval";
      }
      if (!isNodeOfType(node, "ImportDeclaration") || node.importKind === "type") return false;
      return (
        (node.source.value !== "react" && node.source.value !== "react-dom/client") ||
        node.specifiers.length === 0 ||
        node.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") ||
            getImportedName(specifier) === "default" ||
            (options?.requireConfinedRoots === true &&
              node.source.value === "react-dom/client" &&
              specifier.importKind !== "type" &&
              !hasConfinedRootFactoryReferences(specifier, program, scopes)),
        )
      );
    })
  ) {
    return false;
  }
  return owner.references.every(({ identifier }) => {
    const element = identifier.parent;
    if (
      !isNodeOfType(element, "CallExpression") ||
      element.arguments.length !== 2 ||
      element.arguments[0] !== identifier ||
      !isNamedProviderCall(element, "react", "createElement", scopes)
    ) {
      return false;
    }
    const props = element.arguments[1];
    return (
      isNodeOfType(props, "ObjectExpression") &&
      props.properties.every(
        (property) =>
          isNodeOfType(property, "Property") &&
          property.kind === "init" &&
          !property.computed &&
          getStaticPropertyKeyName(property) !== "__proto__",
      ) &&
      isOwnedRootRender(element, program, scopes)
    );
  });
};
