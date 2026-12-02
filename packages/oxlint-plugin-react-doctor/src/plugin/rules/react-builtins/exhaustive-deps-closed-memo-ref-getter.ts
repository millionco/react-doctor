import { HTML_TAGS } from "../../constants/html-tags.js";
import type {
  ReferenceDescriptor,
  ScopeAnalysis,
  SymbolDescriptor,
} from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getImportDeclarationForSymbol } from "../../utils/get-import-declaration-for-symbol.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";

const closedNamedReactImportsByScopes = new WeakMap<ScopeAnalysis, boolean>();
const providerAccessNames = new Set([
  "React",
  "Object",
  "Reflect",
  "Function",
  "eval",
  "require",
  "module",
  "global",
  "globalThis",
  "self",
  "window",
]);

const hasClosedNamedReactImports = (scopes: ScopeAnalysis): boolean => {
  const cached = closedNamedReactImportsByScopes.get(scopes);
  if (cached !== undefined) return cached;
  let closed = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!closed) return false;
    if (isNodeOfType(node, "ImportDeclaration")) {
      // Inline type specifiers can leave a runtime import under verbatimModuleSyntax.
      if (node.importKind === "type") return false;
      closed =
        node.source.value === "react" &&
        node.specifiers.length > 0 &&
        !node.attributes?.length &&
        node.specifiers.every(
          (specifier) =>
            isNodeOfType(specifier, "ImportSpecifier") && getImportedName(specifier) !== "default",
        );
    } else if (
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "ExportNamedDeclaration") && node.source && node.exportKind !== "type") ||
      (isNodeOfType(node, "ExportAllDeclaration") && node.exportKind !== "type") ||
      (isNodeOfType(node, "Identifier") &&
        providerAccessNames.has(node.name) &&
        scopes.isGlobalReference(node))
    ) {
      closed = false;
    }
    if (!closed) return false;
  });
  closedNamedReactImportsByScopes.set(scopes, closed);
  return closed;
};

const isDirectNamedReactHookCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  if (call.optional || !isNodeOfType(call.callee, "Identifier")) return false;
  const symbol = scopes.symbolFor(call.callee);
  if (!symbol || !isNodeOfType(symbol.declarationNode, "ImportSpecifier")) return false;
  const imported = symbol.declarationNode;
  const declaration = getImportDeclarationForSymbol(symbol);
  return Boolean(
    declaration?.source.value === "react" &&
    declaration.importKind !== "type" &&
    imported.importKind !== "type" &&
    getImportedName(imported) === name &&
    symbol.references.every(({ flag }) => flag === "read"),
  );
};

const getDirectNonOptionalMember = (
  node: EsTreeNode | null | undefined,
  name: string,
): EsTreeNodeOfType<"MemberExpression"> | null =>
  isNodeOfType(node, "MemberExpression") &&
  !node.computed &&
  !node.optional &&
  getStaticPropertyName(node) === name
    ? node
    : null;

const getSimpleReferenceMember = (
  reference: ReferenceDescriptor,
  name: string,
): EsTreeNodeOfType<"MemberExpression"> | null => {
  const identifier = reference.identifier;
  const member = getDirectNonOptionalMember(identifier.parent, name);
  if (!member || member.object !== identifier || reference.flag !== "read") return null;
  const root = findTransparentExpressionRoot(member);
  const consumer = root.parent;
  if (
    (isNodeOfType(consumer, "CallExpression") && consumer.callee === root) ||
    (isNodeOfType(consumer, "TaggedTemplateExpression") && consumer.tag === root) ||
    (isNodeOfType(consumer, "UnaryExpression") && consumer.operator === "delete")
  ) {
    return null;
  }
  return member;
};

const isReturnedNativeClickValue = (
  value: EsTreeNode,
  ownerBody: EsTreeNodeOfType<"BlockStatement">,
  lastInitializationIndex: number,
): boolean => {
  const container = findTransparentExpressionRoot(value).parent;
  const attribute = container?.parent;
  const element = attribute?.parent;
  const jsx = element?.parent;
  if (!isNodeOfType(jsx, "JSXElement")) return false;
  const returned = findTransparentExpressionRoot(jsx);
  const statement = returned.parent;
  if (
    !isNodeOfType(statement, "ReturnStatement") ||
    statement.argument !== returned ||
    statement.parent !== ownerBody ||
    ownerBody.body.findIndex((entry) => Object.is(entry, statement)) <= lastInitializationIndex
  ) {
    return false;
  }
  return (
    isNodeOfType(container, "JSXExpressionContainer") &&
    isNodeOfType(attribute, "JSXAttribute") &&
    isNodeOfType(attribute.name, "JSXIdentifier") &&
    attribute.name.name === "onClick" &&
    isNodeOfType(element, "JSXOpeningElement") &&
    isNodeOfType(element.name, "JSXIdentifier") &&
    HTML_TAGS.has(element.name.name)
  );
};

const isDeferredClickReference = (
  reference: ReferenceDescriptor,
  ownerBody: EsTreeNodeOfType<"BlockStatement">,
  lastInitializationIndex: number,
): boolean => {
  if (reference.flag !== "read") return false;
  const identifier = findTransparentExpressionRoot(reference.identifier);
  if (isReturnedNativeClickValue(identifier, ownerBody, lastInitializationIndex)) return true;
  const call = identifier.parent;
  if (!isNodeOfType(call, "CallExpression") || call.callee !== identifier || call.optional) {
    return false;
  }
  const wrapper = findTransparentExpressionRoot(call).parent;
  return (
    isNodeOfType(wrapper, "ArrowFunctionExpression") &&
    wrapper.body === findTransparentExpressionRoot(call) &&
    isReturnedNativeClickValue(wrapper, ownerBody, lastInitializationIndex)
  );
};

const isMatchedSetter = (
  setter: EsTreeNodeOfType<"Property">,
  ref: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const method = setter.value;
  if (
    !isNodeOfType(method, "FunctionExpression") ||
    method.params.length !== 1 ||
    !isNodeOfType(method.params[0], "Identifier") ||
    method.body.body.length !== 1
  ) {
    return false;
  }
  const [statement] = method.body.body;
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const assignment = stripParenExpression(statement.expression);
  if (!isNodeOfType(assignment, "AssignmentExpression") || assignment.operator !== "=") {
    return false;
  }
  const current = getDirectNonOptionalMember(assignment.left, "current");
  const parameter = scopes.symbolFor(method.params[0]);
  return Boolean(
    current &&
    scopes.symbolFor(current.object) === ref &&
    parameter &&
    isNodeOfType(assignment.right, "Identifier") &&
    scopes.symbolFor(assignment.right) === parameter,
  );
};

const getLocalDeclarationIndex = (
  symbol: SymbolDescriptor,
  ownerBody: EsTreeNodeOfType<"BlockStatement">,
): number => {
  const statement = symbol.declarationNode.parent;
  return isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    isNodeOfType(statement, "VariableDeclaration") &&
    statement.parent === ownerBody
    ? ownerBody.body.findIndex((entry) => Object.is(entry, statement))
    : -1;
};

export const isClosedMemoRefGetterCapture = (
  reference: ReferenceDescriptor,
  receiver: SymbolDescriptor,
  callback: EsTreeNode,
  hook: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const member = reference.identifier.parent;
  const key = isNodeOfType(member, "MemberExpression") ? getStaticPropertyName(member) : null;
  if (
    !key ||
    !getSimpleReferenceMember(reference, key) ||
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    !isNodeOfType(hook, "CallExpression") ||
    hook.arguments[0] !== callback ||
    hook.arguments.length !== 2 ||
    !isNodeOfType(hook.parent, "VariableDeclarator") ||
    !isNodeOfType(hook.parent.id, "Identifier")
  ) {
    return false;
  }
  const owner = findEnclosingFunction(hook);
  const ownerBody = isFunctionLike(owner) ? owner.body : null;
  const callable = scopes.symbolFor(hook.parent.id);
  const memo = getDirectConstInitializer(receiver);
  if (
    !isNodeOfType(ownerBody, "BlockStatement") ||
    !callable ||
    getDirectConstInitializer(callable) !== hook ||
    !isNodeOfType(memo, "CallExpression") ||
    memo.arguments.length !== 2 ||
    !isNodeOfType(memo.arguments[1], "ArrayExpression") ||
    !isNodeOfType(memo.arguments[0], "ArrowFunctionExpression") ||
    memo.arguments[0].async ||
    memo.arguments[0].params.length !== 0
  ) {
    return false;
  }
  const factoryResult = getSingleReturnExpression(memo.arguments[0]);
  const object = factoryResult && stripParenExpression(factoryResult);
  if (!isNodeOfType(object, "ObjectExpression")) return false;
  let getter: EsTreeNodeOfType<"Property"> | undefined;
  let setter: EsTreeNodeOfType<"Property"> | undefined;
  for (const property of object.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed ||
      getStaticPropertyKeyName(property) !== key
    ) {
      return false;
    }
    if (property.kind === "get" && !getter) getter = property;
    else if (property.kind === "set" && !setter) setter = property;
    else return false;
  }
  const returned = getter && getSingleReturnExpression(getter.value);
  const current = getDirectNonOptionalMember(returned && stripParenExpression(returned), "current");
  const ref =
    current && isNodeOfType(current.object, "Identifier") ? scopes.symbolFor(current.object) : null;
  if (!ref) return false;
  const initializations = [callable, receiver, ref].map((symbol) =>
    getLocalDeclarationIndex(symbol, ownerBody),
  );
  if (initializations.includes(-1)) return false;
  const lastInitializationIndex = Math.max(...initializations);
  const refCall = getDirectConstInitializer(ref);
  if (!isNodeOfType(refCall, "CallExpression") || refCall.arguments.length !== 1) return false;
  const initial = refCall.arguments[0];
  if (!isNodeOfType(initial, "Literal") || initial.value !== null) return false;
  const program = scopes.rootScope.node;
  return (
    isDirectNamedReactHookCall(hook, "useCallback", scopes) &&
    isDirectNamedReactHookCall(memo, "useMemo", scopes) &&
    isDirectNamedReactHookCall(refCall, "useRef", scopes) &&
    hasClosedNamedReactImports(scopes) &&
    (!setter || isMatchedSetter(setter, ref, scopes)) &&
    hasCompleteSymbolReferences(callable, program, scopes) &&
    hasCompleteSymbolReferences(receiver, program, scopes) &&
    hasCompleteSymbolReferences(ref, program, scopes) &&
    callable.references.length > 0 &&
    callable.references.every((usage) =>
      isDeferredClickReference(usage, ownerBody, lastInitializationIndex),
    ) &&
    receiver.references.every((usage) => {
      const property = getSimpleReferenceMember(usage, key);
      return (
        property !== null &&
        !isWithinAssignmentTarget(property) &&
        findEnclosingFunction(usage.identifier) === callback
      );
    }) &&
    ref.references.every((usage) => getSimpleReferenceMember(usage, "current") !== null)
  );
};
