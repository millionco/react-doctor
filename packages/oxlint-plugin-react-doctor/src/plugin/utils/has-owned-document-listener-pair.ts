import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { getFunctionExportNames } from "./get-function-export-names.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";
import type { RuleContext } from "./rule-context.js";
import { walkAst } from "./walk-ast.js";

interface ListenerField {
  event: string;
  key: string;
}

const DOM_CAPABILITY_NAMES = new Set([
  "document",
  "window",
  "self",
  "globalThis",
  "global",
  "Document",
  "EventTarget",
  "Element",
  "HTMLElement",
  "HTMLBodyElement",
  "Node",
  "Window",
  "Object",
  "Reflect",
  "Function",
  "eval",
  "arguments",
  "require",
]);
const DOM_CAPABILITY_PROPERTIES = new Set([
  "prototype",
  "__proto__",
  "constructor",
  "ownerDocument",
  "defaultView",
  "contentWindow",
  "getRootNode",
]);

const JSX_FACTORY_DIRECTIVE = /@jsx(?:Runtime|ImportSource|Frag|Factory)?\b/i;

const getDirectGlobalListenerCall = (
  node: EsTreeNode | null | undefined,
  scopes: ScopeAnalysis,
  allowWindowAndLiteralCapture = false,
): EsTreeNodeOfType<"CallExpression"> | null => {
  if (
    !isNodeOfType(node, "CallExpression") ||
    node.optional ||
    !isNodeOfType(node.callee, "MemberExpression") ||
    node.callee.computed ||
    node.callee.optional ||
    !isNodeOfType(node.callee.object, "Identifier") ||
    (node.callee.object.name !== "document" &&
      !(allowWindowAndLiteralCapture && node.callee.object.name === "window")) ||
    !scopes.isGlobalReference(node.callee.object) ||
    (node.arguments.length !== 2 &&
      !(
        allowWindowAndLiteralCapture &&
        node.arguments.length === 3 &&
        isNodeOfType(node.arguments[2], "Literal") &&
        typeof node.arguments[2].value === "boolean"
      ))
  )
    return null;
  return node;
};

export const hasUnmodifiedGlobalDomListeners = (
  scopes: ScopeAnalysis,
  allowWindowAndLiteralCapture = false,
): boolean => {
  let valid = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!valid) return false;
    if (
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "ImportDeclaration") &&
        (node.source.value === "react" || node.source.value === "react-dom/client") &&
        node.importKind !== "type" &&
        node.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") &&
            Boolean(scopes.symbolFor(specifier.local)?.references.length),
        ))
    ) {
      valid = false;
      return false;
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const key = getStaticPropertyKeyName(node, { allowComputedString: true });
      const canReplaceListener =
        key === "addEventListener" ||
        key === "removeEventListener" ||
        (node.computed && key === null);
      if (
        DOM_CAPABILITY_PROPERTIES.has(key ?? "") ||
        (canReplaceListener && isWithinAssignmentTarget(node))
      ) {
        valid = false;
        return false;
      }
    }
    if (
      !isNodeOfType(node, "Identifier") ||
      !DOM_CAPABILITY_NAMES.has(node.name) ||
      !scopes.isGlobalReference(node)
    )
      return;
    const member = node.parent;
    const call = getDirectGlobalListenerCall(member?.parent, scopes, allowWindowAndLiteralCapture);
    valid =
      !!call &&
      call.callee === member &&
      (getStaticPropertyKeyName(call.callee) === "addEventListener" ||
        getStaticPropertyKeyName(call.callee) === "removeEventListener");
    return valid;
  });
  return valid;
};

const getExpression = (statement: EsTreeNode | undefined): EsTreeNode | undefined =>
  isNodeOfType(statement, "ExpressionStatement") ? statement.expression : undefined;

const isImportedCall = (
  node: EsTreeNode | null | undefined,
  source: string,
  name: string,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    !isNodeOfType(node, "CallExpression") ||
    node.optional ||
    !isNodeOfType(node.callee, "Identifier")
  )
    return false;
  const binding = scopes.symbolFor(node.callee);
  if (!isNodeOfType(binding?.declarationNode, "ImportSpecifier")) return false;
  const imported = resolveImportedApiReference(node.callee, scopes);
  return imported?.source === source && imported.importedName === name;
};

const getStoredListenerFields = (
  record: EsTreeNodeOfType<"ObjectExpression">,
  addStatements: ReadonlyArray<EsTreeNode>,
  setup: EsTreeNode,
  scopes: ScopeAnalysis,
): ListenerField[] | null => {
  const fields: ListenerField[] = [];
  for (const statement of addStatements) {
    const call = getDirectGlobalListenerCall(getExpression(statement), scopes);
    if (!call || getStaticPropertyKeyName(call.callee) !== "addEventListener") return null;
    const [event, listener] = call.arguments;
    if (
      !isNodeOfType(event, "Literal") ||
      typeof event.value !== "string" ||
      !isNodeOfType(listener, "Identifier")
    )
      return null;
    const symbol = scopes.symbolFor(listener);
    const initializer = symbol && getDirectConstInitializer(symbol);
    if (
      !initializer ||
      !isFunctionLike(initializer) ||
      findEnclosingFunction(initializer) !== setup
    )
      return null;
    const property = record.properties.find(
      (item) =>
        isNodeOfType(item, "Property") &&
        item.kind === "init" &&
        !item.computed &&
        !item.method &&
        isNodeOfType(item.value, "Identifier") &&
        scopes.symbolFor(item.value) === symbol,
    );
    const key = property && getStaticPropertyKeyName(property);
    if (
      !key ||
      key === "__proto__" ||
      fields.some((field) => field.key === key || field.event === event.value)
    )
      return null;
    fields.push({ key, event: event.value });
  }
  return fields;
};

const isBareReturn = (statement: EsTreeNode): boolean => {
  const exit =
    isNodeOfType(statement, "BlockStatement") && statement.body.length === 1
      ? statement.body[0]
      : statement;
  return isNodeOfType(exit, "ReturnStatement") && !exit.argument;
};

const getTruthyCleanupStatements = (
  guard: EsTreeNode | undefined,
  rest: ReadonlyArray<EsTreeNode>,
): ReadonlyArray<EsTreeNode> | null => {
  if (!isNodeOfType(guard, "IfStatement") || guard.alternate) return null;
  if (isNodeOfType(guard.test, "Identifier") && isNodeOfType(guard.consequent, "BlockStatement"))
    return rest.length === 0 ? guard.consequent.body : null;
  if (!isNodeOfType(guard.test, "UnaryExpression") || guard.test.operator !== "!") return null;
  return isBareReturn(guard.consequent) ? rest : null;
};

const getRefCurrentBinding = (
  node: EsTreeNode | null | undefined,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null =>
  isNodeOfType(node, "MemberExpression") &&
  !node.computed &&
  !node.optional &&
  getStaticPropertyKeyName(node) === "current" &&
  isNodeOfType(node.object, "Identifier")
    ? scopes.symbolFor(node.object)
    : null;

const getMountedGuard = (statement: EsTreeNode | undefined): EsTreeNode | null =>
  isNodeOfType(statement, "IfStatement") &&
  !statement.alternate &&
  isNodeOfType(statement.test, "UnaryExpression") &&
  statement.test.operator === "!" &&
  isBareReturn(statement.consequent)
    ? statement.test.argument
    : null;

const hasInitialRefSlot = (
  ref: SymbolDescriptor,
  statement: EsTreeNode | undefined,
  initialValue: boolean | null,
  scopes: ScopeAnalysis,
): boolean => {
  const init = getDirectConstInitializer(ref);
  return (
    isNodeOfType(statement, "VariableDeclaration") &&
    statement.declarations.length === 1 &&
    statement.declarations[0] === ref.declarationNode &&
    isNodeOfType(init, "CallExpression") &&
    isImportedCall(init, "react", "useRef", scopes) &&
    init.arguments.length === 1 &&
    isNodeOfType(init.arguments[0], "Literal") &&
    init.arguments[0].value === initialValue
  );
};

const isDirectLocalCall = (
  node: EsTreeNode | undefined,
  binding: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean =>
  isNodeOfType(node, "CallExpression") &&
  !node.optional &&
  node.arguments.length === 0 &&
  isNodeOfType(node.callee, "Identifier") &&
  scopes.symbolFor(node.callee) === binding;

const ownsMountedGuard = (
  owner: EsTreeNodeOfType<"BlockStatement">,
  guardRead: EsTreeNode,
  mounted: SymbolDescriptor,
  release: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (!hasCompleteSymbolReferences(mounted, scopes.rootScope.node, scopes)) return false;
  const getGuardWrite = (statement: EsTreeNode | undefined, value: boolean): EsTreeNode | null => {
    const write = getExpression(statement);
    return isNodeOfType(write, "AssignmentExpression") &&
      write.operator === "=" &&
      isNodeOfType(write.right, "Literal") &&
      write.right.value === value &&
      getRefCurrentBinding(write.left, scopes) === mounted
      ? write.left
      : null;
  };
  return owner.body.some((statement) => {
    const effect = getExpression(statement);
    if (
      !isNodeOfType(effect, "CallExpression") ||
      !(
        isImportedCall(effect, "react", "useLayoutEffect", scopes) ||
        isImportedCall(effect, "react", "useEffect", scopes)
      ) ||
      effect.arguments.length !== 2
    )
      return false;
    const [callback, dependencies] = effect.arguments;
    if (
      !isFunctionLike(callback) ||
      callback.async ||
      callback.generator ||
      callback.params.length !== 0 ||
      !isNodeOfType(callback.body, "BlockStatement") ||
      callback.body.body.length !== 2 ||
      !isNodeOfType(dependencies, "ArrayExpression") ||
      dependencies.elements.length !== 0
    )
      return false;
    const [activate, returned] = callback.body.body;
    const deactivate = isNodeOfType(returned, "ReturnStatement") ? returned.argument : null;
    if (
      !isFunctionLike(deactivate) ||
      deactivate.async ||
      deactivate.generator ||
      deactivate.params.length !== 0 ||
      !isNodeOfType(deactivate.body, "BlockStatement") ||
      deactivate.body.body.length !== 2
    )
      return false;
    const [invalidate, releaseStatement] = deactivate.body.body;
    const setActive = getGuardWrite(activate, true);
    const setInactive = getGuardWrite(invalidate, false);
    return (
      !!setActive &&
      !!setInactive &&
      isDirectLocalCall(getExpression(releaseStatement), release, scopes) &&
      mounted.references.every(
        ({ identifier, flag }) =>
          flag === "read" &&
          (identifier.parent === guardRead ||
            identifier.parent === setActive ||
            identifier.parent === setInactive),
      )
    );
  });
};

const isPrivateReactDomRender = (reference: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const tag = reference.parent;
  if (
    (!isNodeOfType(tag, "JSXOpeningElement") && !isNodeOfType(tag, "JSXClosingElement")) ||
    tag.name !== reference ||
    !isNodeOfType(tag.parent, "JSXElement")
  )
    return false;
  const element = tag.parent;
  const render = element.parent;
  if (
    !isNodeOfType(render, "CallExpression") ||
    render.optional ||
    render.arguments.length !== 1 ||
    render.arguments[0] !== element ||
    !isNodeOfType(render.callee, "MemberExpression") ||
    render.callee.computed ||
    render.callee.optional ||
    getStaticPropertyKeyName(render.callee) !== "render" ||
    !isNodeOfType(render.callee.object, "Identifier") ||
    !isNodeOfType(render.parent, "ExpressionStatement") ||
    render.parent.parent !== scopes.rootScope.node
  )
    return false;
  const receiver = render.callee.object;
  const root = scopes.symbolFor(receiver);
  const create = root && getDirectConstInitializer(root);
  return (
    !!root &&
    root.scope === scopes.rootScope &&
    root.references.length === 1 &&
    root.references[0].identifier === receiver &&
    root.references[0].flag === "read" &&
    hasCompleteSymbolReferences(root, scopes.rootScope.node, scopes) &&
    isImportedCall(create, "react-dom/client", "createRoot", scopes)
  );
};

const hasPrivateComponentBinding = (component: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const program = scopes.rootScope.node;
  if (!isNodeOfType(program, "Program") || program.sourceType !== "module") return false;
  const [binding] = getFunctionBindingSymbols(component, scopes);
  return Boolean(
    binding &&
    binding.scope === scopes.rootScope &&
    /^[A-Z]/.test(binding.name) &&
    (binding.declarationNode === component || getDirectConstInitializer(binding) === component) &&
    getFunctionExportNames(program, component).length === 0 &&
    hasCompleteSymbolReferences(binding, program, scopes) &&
    binding.references.length > 0 &&
    binding.references.every(
      ({ identifier, flag }) => flag === "read" && isPrivateReactDomRender(identifier, scopes),
    ),
  );
};

export const hasOwnedDocumentListenerPair = (
  setup: EsTreeNode,
  registration: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isFunctionLike(setup) ||
    setup.async ||
    setup.generator ||
    !isNodeOfType(setup.body, "BlockStatement")
  )
    return false;
  const setupBody = setup.body.body;
  const [replacementStatement, mountedGuard, firstAdd, secondAdd, storeStatement] =
    setupBody.slice(-5);
  if (getExpression(firstAdd) !== registration && getExpression(secondAdd) !== registration)
    return false;
  const store = getExpression(storeStatement);
  const replace = getExpression(replacementStatement);
  if (
    !isNodeOfType(store, "AssignmentExpression") ||
    store.operator !== "=" ||
    !isNodeOfType(store.left, "MemberExpression") ||
    store.left.computed ||
    store.left.optional ||
    getStaticPropertyKeyName(store.left) !== "current" ||
    !isNodeOfType(store.left.object, "Identifier") ||
    !isNodeOfType(store.right, "ObjectExpression") ||
    store.right.properties.length !== 2 ||
    !isNodeOfType(replace, "CallExpression") ||
    replace.optional ||
    replace.arguments.length !== 0 ||
    !isNodeOfType(replace.callee, "Identifier") ||
    !firstAdd ||
    !secondAdd
  )
    return false;

  const { scopes } = context;
  const owner = findEnclosingFunction(setup);
  if (
    !isFunctionLike(owner) ||
    owner.async ||
    owner.generator ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    !hasPrivateComponentBinding(owner, scopes) ||
    owner.params.some((param) => !isNodeOfType(param, "Identifier"))
  )
    return false;
  const guardRead = getMountedGuard(mountedGuard);
  const mounted = getRefCurrentBinding(guardRead, scopes);
  const ref = getRefCurrentBinding(store.left, scopes);
  // Both refs must occupy the same unconditional hook slots across renders.
  if (
    !guardRead ||
    !mounted ||
    !ref ||
    !hasInitialRefSlot(mounted, owner.body.body[0], false, scopes) ||
    !hasInitialRefSlot(ref, owner.body.body[1], null, scopes)
  )
    return false;

  const releaseSymbol = scopes.symbolFor(replace.callee);
  const release = releaseSymbol && getDirectConstInitializer(releaseSymbol);
  if (
    !releaseSymbol ||
    !isFunctionLike(release) ||
    release.async ||
    release.generator ||
    release.params.length !== 0 ||
    !isNodeOfType(release.body, "BlockStatement") ||
    releaseSymbol.declarationNode.parent?.parent !== owner.body
  )
    return false;
  const [recordDeclaration, guard, ...tail] = release.body.body;
  const cleanup = getTruthyCleanupStatements(guard, tail);
  if (
    !cleanup ||
    cleanup.length !== 3 ||
    !isNodeOfType(guard, "IfStatement") ||
    !isNodeOfType(recordDeclaration, "VariableDeclaration") ||
    recordDeclaration.kind !== "const" ||
    recordDeclaration.declarations.length !== 1
  )
    return false;
  const [{ id: recordId, init: recordRead }] = recordDeclaration.declarations;
  const recordGuardRead = isNodeOfType(guard.test, "UnaryExpression")
    ? guard.test.argument
    : guard.test;
  const record = isNodeOfType(recordId, "Identifier") && scopes.symbolFor(recordId);
  if (
    !record ||
    !isNodeOfType(recordGuardRead, "Identifier") ||
    scopes.symbolFor(recordGuardRead) !== record ||
    getRefCurrentBinding(recordRead, scopes) !== ref
  )
    return false;

  const clear = getExpression(cleanup[2]);
  if (
    !isNodeOfType(clear, "AssignmentExpression") ||
    clear.operator !== "=" ||
    getRefCurrentBinding(clear.left, scopes) !== ref ||
    !isNodeOfType(clear.right, "Literal") ||
    clear.right.value !== null
  )
    return false;
  const fields = getStoredListenerFields(store.right, [firstAdd, secondAdd], setup, scopes);
  if (!fields) return false;
  const recordUses = new Set<EsTreeNode>([recordGuardRead]);
  for (const cleanupStatement of cleanup.slice(0, 2)) {
    const call = getDirectGlobalListenerCall(getExpression(cleanupStatement), scopes);
    if (!call || getStaticPropertyKeyName(call.callee) !== "removeEventListener") return false;
    const [event, listener] = call.arguments;
    if (
      !isNodeOfType(event, "Literal") ||
      !isNodeOfType(listener, "MemberExpression") ||
      listener.computed ||
      listener.optional ||
      !isNodeOfType(listener.object, "Identifier") ||
      scopes.symbolFor(listener.object) !== record
    )
      return false;
    const key = getStaticPropertyKeyName(listener);
    const match = fields.findIndex((field) => field.event === event.value && field.key === key);
    if (match < 0) return false;
    fields.splice(match, 1);
    recordUses.add(listener.object);
  }
  if (
    !hasCompleteSymbolReferences(record, scopes.rootScope.node, scopes) ||
    !record.references.every(
      ({ identifier, flag }) => flag === "read" && recordUses.has(identifier),
    ) ||
    !hasCompleteSymbolReferences(ref, scopes.rootScope.node, scopes) ||
    !ref.references.every(
      ({ identifier, flag }) =>
        flag === "read" &&
        (identifier.parent === store.left ||
          identifier.parent === recordRead ||
          identifier.parent === clear.left),
    )
  )
    return false;

  const source = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  return (
    !!source &&
    !JSX_FACTORY_DIRECTIVE.test(source) &&
    hasUnmodifiedGlobalDomListeners(scopes) &&
    ownsMountedGuard(owner.body, guardRead, mounted, releaseSymbol, scopes)
  );
};
