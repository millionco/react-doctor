import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { getImportedName } from "./get-imported-name.js";
import { getSingleReturnExpression } from "./get-single-return-expression.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isSymbolReadOnly } from "./is-symbol-read-only.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";
import { someAst } from "./some-ast.js";
import { stripParenExpression } from "./strip-paren-expression.js";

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

const getOnlyOwnedRead = (
  binding: SymbolDescriptor | null,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const reference = binding?.references[0];
  return binding?.references.length === 1 &&
    reference?.flag === "read" &&
    !isWithinAssignmentTarget(reference.identifier) &&
    hasCompleteSymbolReferences(binding, program, scopes)
    ? reference.identifier
    : null;
};

const getConfinedInstanceFieldAccess = (
  component: EsTreeNode,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  if (!isNodeOfType(component, "ArrowFunctionExpression")) return null;
  const field = component.parent;
  const classBody = field?.parent;
  const owner = classBody?.parent;
  if (
    !isNodeOfType(field, "PropertyDefinition") ||
    field.value !== component ||
    field.computed ||
    field.static ||
    field.declare ||
    field.decorators?.length ||
    !isNodeOfType(field.key, "Identifier") ||
    !isNodeOfType(classBody, "ClassBody") ||
    classBody.body.length !== 1 ||
    !isNodeOfType(owner, "ClassDeclaration") ||
    owner.parent !== program ||
    owner.declare ||
    owner.superClass ||
    owner.decorators?.length ||
    !isNodeOfType(owner.id, "Identifier")
  ) {
    return null;
  }
  const className = owner.id.name;
  if (
    someAst(
      component,
      (node) =>
        isNodeOfType(node, "ThisExpression") ||
        (isNodeOfType(node, "Identifier") && node.name === className),
    )
  ) {
    return null;
  }
  const classReference = getOnlyOwnedRead(scopes.symbolFor(owner.id), program, scopes);
  const creation = classReference?.parent;
  const declaration = creation?.parent;
  if (
    !isNodeOfType(creation, "NewExpression") ||
    creation.callee !== classReference ||
    creation.arguments.length !== 0 ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.parent, "VariableDeclaration") ||
    declaration.parent.parent !== program ||
    declaration.parent.declarations.length !== 1 ||
    !isNodeOfType(declaration.id, "Identifier")
  ) {
    return null;
  }
  const instance = scopes.symbolFor(declaration.id);
  if (!instance || getDirectConstInitializer(instance) !== creation) return null;
  const instanceReference = getOnlyOwnedRead(instance, program, scopes);
  const fieldAccess = instanceReference?.parent;
  return isNodeOfType(fieldAccess, "MemberExpression") &&
    fieldAccess.object === instanceReference &&
    !fieldAccess.computed &&
    !fieldAccess.optional &&
    isNodeOfType(fieldAccess.property, "Identifier") &&
    fieldAccess.property.name === field.key.name
    ? fieldAccess
    : null;
};

const INSTANCE_PROTOTYPE_NAMES = new Set([
  "constructor",
  "prototype",
  "__proto__",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "defaultView",
  "contentWindow",
]);
const INSTANCE_RUNTIME_GLOBAL_NAMES = new Set([
  "eval",
  "Function",
  "Object",
  "Reflect",
  "globalThis",
  "global",
  "self",
  "window",
]);

const canObserveInstancePrototype = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  allowLiteralPrimitiveKey = false,
): boolean => {
  if (isNodeOfType(node, "Identifier")) {
    return INSTANCE_RUNTIME_GLOBAL_NAMES.has(node.name) && scopes.isGlobalReference(node);
  }
  if (isNodeOfType(node, "CallExpression")) {
    const callee = stripParenExpression(node.callee);
    if (isNodeOfType(callee, "Identifier") && callee.name === "eval") return true;
  }
  if (isNodeOfType(node, "ImportSpecifier"))
    return getImportedName(node)?.startsWith("__") === true;
  if (!isNodeOfType(node, "MemberExpression") && !isNodeOfType(node, "Property")) return false;
  const key = getStaticPropertyKeyName(node, {
    allowComputedString: true,
    stringifyNonStringLiterals: allowLiteralPrimitiveKey,
  });
  return key === null ? node.computed : INSTANCE_PROTOTYPE_NAMES.has(key);
};

export const hasPrivateReactDomRenderProps = (
  component: EsTreeNode,
  scopes: ScopeAnalysis,
  options?: { requireConfinedRoots?: boolean; allowPrivateInstanceField?: boolean },
): boolean => {
  const program = scopes.rootScope.node;
  if (!isNodeOfType(program, "Program")) return false;
  const instanceField = options?.allowPrivateInstanceField
    ? getConfinedInstanceFieldAccess(component, program, scopes)
    : null;
  let elementTypes: ReadonlyArray<EsTreeNode>;
  if (instanceField) {
    elementTypes = [instanceField];
  } else {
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
    elementTypes = owner.references.map(({ identifier }) => identifier);
  }
  return hasOwnedReactDomElementTypes(
    elementTypes,
    program,
    scopes,
    options?.requireConfinedRoots === true,
    instanceField ? canObserveInstancePrototype : undefined,
  );
};

const hasOwnedReactDomElementTypes = (
  elementTypes: ReadonlyArray<EsTreeNode>,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
  requireConfinedRoots: boolean,
  checkPrototype?: (node: EsTreeNode, scopes: ScopeAnalysis) => boolean,
): boolean => {
  if (
    someAst(program, (node) => {
      if (checkPrototype?.(node, scopes)) return true;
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
            (requireConfinedRoots &&
              node.source.value === "react-dom/client" &&
              specifier.importKind !== "type" &&
              !hasConfinedRootFactoryReferences(specifier, program, scopes)),
        )
      );
    })
  ) {
    return false;
  }
  return elementTypes.every((elementType) => {
    const element = elementType.parent;
    if (
      !isNodeOfType(element, "CallExpression") ||
      element.arguments.length !== 2 ||
      element.arguments[0] !== elementType ||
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

export const hasPrivateFactoryReturnedReactDomRenderProps = (
  component: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    !isNodeOfType(component, "FunctionExpression") ||
    !component.id ||
    component.async ||
    component.generator
  ) {
    return false;
  }
  const self = scopes.symbolFor(component.id);
  if (
    !self ||
    self.references.length !== 0 ||
    !hasCompleteSymbolReferences(self, program, scopes)
  ) {
    return false;
  }

  const returned = findTransparentExpressionRoot(component);
  const parent = returned.parent;
  const factory = isNodeOfType(parent, "ReturnStatement") ? parent.parent?.parent : parent;
  if (
    !isNodeOfType(factory, "ArrowFunctionExpression") ||
    factory.async ||
    factory.params.length !== 0 ||
    getSingleReturnExpression(factory) !== returned
  ) {
    return false;
  }
  const initializer = findTransparentExpressionRoot(factory);
  const declaration = initializer.parent;
  if (
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.id, "Identifier") ||
    declaration.init !== initializer ||
    declaration.parent?.parent !== program
  ) {
    return false;
  }
  const factoryBinding = scopes.symbolFor(declaration.id);
  if (!factoryBinding || getDirectConstInitializer(factoryBinding) !== initializer) return false;
  const factoryUse = getOnlyOwnedRead(factoryBinding, program, scopes);
  const invocation = factoryUse?.parent;
  if (
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.callee !== factoryUse ||
    invocation.optional ||
    invocation.arguments.length !== 0
  ) {
    return false;
  }

  const result = invocation.parent;
  if (
    !isNodeOfType(result, "VariableDeclarator") ||
    !isNodeOfType(result.id, "Identifier") ||
    result.init !== invocation ||
    result.parent?.parent !== program
  ) {
    return false;
  }
  const resultBinding = scopes.symbolFor(result.id);
  if (!resultBinding || getDirectConstInitializer(resultBinding) !== invocation) return false;
  const elementType = getOnlyOwnedRead(resultBinding, program, scopes);
  return (
    elementType !== null &&
    hasOwnedReactDomElementTypes([elementType], program, scopes, true, (node, analysis) =>
      canObserveInstancePrototype(node, analysis, true),
    )
  );
};
