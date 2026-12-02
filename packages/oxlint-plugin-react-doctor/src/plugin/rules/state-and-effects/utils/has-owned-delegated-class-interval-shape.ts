import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { getClosedGlobalTimerCall } from "../../../utils/get-closed-global-timer-call.js";
import { getFunctionBindingSymbols } from "../../../utils/get-function-binding-symbols.js";
import { getImportDeclarationForSymbol } from "../../../utils/get-import-declaration-for-symbol.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";

const REACT_OWNED_MEMBERS = new Set([
  "constructor",
  "context",
  "props",
  "refs",
  "state",
  "updater",
  "isReactComponent",
  "setState",
  "forceUpdate",
  "render",
  "componentDidMount",
  "componentDidUpdate",
  "componentDidCatch",
  "componentWillUnmount",
  "componentWillMount",
  "componentWillReceiveProps",
  "componentWillUpdate",
  "UNSAFE_componentWillMount",
  "UNSAFE_componentWillReceiveProps",
  "UNSAFE_componentWillUpdate",
  "shouldComponentUpdate",
  "getSnapshotBeforeUpdate",
  "getChildContext",
  "toString",
  "toLocaleString",
  "valueOf",
  "hasOwnProperty",
  "isPrototypeOf",
  "propertyIsEnumerable",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "__proto__",
]);

const getMethodBody = (method: EsTreeNodeOfType<"FunctionExpression"> | null | undefined) =>
  isNodeOfType(method?.body, "BlockStatement") ? method.body.body : [];

const getExpression = (statement: EsTreeNode | undefined): EsTreeNode | null =>
  isNodeOfType(statement, "ExpressionStatement") ? statement.expression : null;

const getDirectMember = (expression: EsTreeNode | undefined | null) =>
  isNodeOfType(expression, "MemberExpression") &&
  !expression.computed &&
  !expression.optional &&
  isNodeOfType(expression.property, "Identifier")
    ? { object: expression.object, name: expression.property.name }
    : null;

const getThisName = (expression: EsTreeNode | undefined | null): string | null => {
  const member = getDirectMember(expression);
  return isNodeOfType(member?.object, "ThisExpression") ? member.name : null;
};

const getCalledThisName = (statement: EsTreeNode | undefined): string | null => {
  const call = getExpression(statement);
  return isNodeOfType(call, "CallExpression") && !call.optional && call.arguments.length === 0
    ? getThisName(call.callee)
    : null;
};

const isNamedImport = (node: EsTreeNode, source: string, name: string, scopes: ScopeAnalysis) => {
  if (!isNodeOfType(node, "Identifier")) return false;
  const symbol = scopes.symbolFor(node);
  const specifier = symbol?.declarationNode;
  if (
    !symbol ||
    !isNodeOfType(specifier, "ImportSpecifier") ||
    specifier.importKind === "type" ||
    getImportDeclarationForSymbol(symbol)?.importKind === "type"
  )
    return false;
  const imported = resolveImportedApiReference(node, scopes);
  return imported?.source === source && imported.importedName === name;
};

const getWindowTimerCall = (value: EsTreeNode | null, name: string, scopes: ScopeAnalysis) => {
  if (!isNodeOfType(value, "CallExpression") || value.optional) return null;
  const callee = getDirectMember(value.callee);
  const window = callee?.object;
  return isNodeOfType(window, "Identifier") &&
    window.name === "window" &&
    callee?.name === name &&
    getClosedGlobalTimerCall(value, scopes)?.realm === "window"
    ? value
    : null;
};

const isOwnedTick = (callback: EsTreeNode | undefined): boolean => {
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.params.length !== 0 ||
    callback.async ||
    callback.generator
  )
    return false;
  const call = getSingleReturnExpression(callback);
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments.length !== 1 ||
    getThisName(call.callee) !== "setState"
  )
    return false;
  const value = call.arguments[0];
  if (!isNodeOfType(value, "ObjectExpression") || value.properties.length !== 1) return false;
  const property = value.properties[0];
  if (
    !isNodeOfType(property, "Property") ||
    property.kind !== "init" ||
    property.method ||
    property.computed ||
    property.shorthand ||
    getStaticPropertyKeyName(property) === "__proto__"
  ) {
    return false;
  }
  return (
    isNodeOfType(property.value, "Literal") &&
    (typeof property.value.value === "number" ||
      typeof property.value.value === "string" ||
      typeof property.value.value === "boolean" ||
      property.value.value === null)
  );
};

const initializesTheHandle = (
  constructor: EsTreeNodeOfType<"FunctionExpression"> | null,
  handle: string,
  scopes: ScopeAnalysis,
): boolean => {
  const body = getMethodBody(constructor);
  const superCall = getExpression(body[0]);
  const init = getExpression(body[1]);
  const props = constructor?.params[0];
  if (
    body.length !== 2 ||
    !isNodeOfType(props, "Identifier") ||
    !isNodeOfType(superCall, "CallExpression") ||
    superCall.optional ||
    !isNodeOfType(superCall.callee, "Super") ||
    superCall.arguments.length !== 1 ||
    !isNodeOfType(superCall.arguments[0], "Identifier")
  )
    return false;
  const propsSymbol = scopes.symbolFor(props);
  return (
    propsSymbol !== null &&
    propsSymbol !== undefined &&
    scopes.symbolFor(superCall.arguments[0]) === propsSymbol &&
    isNodeOfType(init, "AssignmentExpression") &&
    init.operator === "=" &&
    getThisName(init.left) === handle &&
    isNodeOfType(init.right, "Literal") &&
    init.right.value === null
  );
};

const hasClosedRendererSyntax = (
  owner: EsTreeNodeOfType<"ClassDeclaration">,
  render: EsTreeNodeOfType<"FunctionExpression"> | null,
  scopes: ScopeAnalysis,
  exportName: string,
): boolean => {
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    owner.parent !== program ||
    owner.decorators?.length ||
    !owner.superClass ||
    !isNamedImport(owner.superClass, "react", "Component", scopes) ||
    !isNodeOfType(owner.id, "Identifier")
  )
    return false;
  const ownerSymbol = scopes.symbolFor(owner.id);
  const reference = ownerSymbol?.references[0];
  if (
    !ownerSymbol ||
    ownerSymbol.references.length !== 1 ||
    reference?.flag !== "read" ||
    !hasCompleteSymbolReferences(ownerSymbol, program, scopes)
  )
    return false;
  const element = reference.identifier.parent;
  if (
    !isNodeOfType(element, "CallExpression") ||
    element.optional ||
    element.arguments.length !== 2 ||
    element.arguments[0] !== reference.identifier ||
    !isNodeOfType(element.arguments[1], "Literal") ||
    element.arguments[1].value !== null ||
    !isNamedImport(element.callee, "react", "createElement", scopes)
  )
    return false;
  const renderCall = element.parent;
  const renderMember = isNodeOfType(renderCall, "CallExpression")
    ? getDirectMember(renderCall.callee)
    : null;
  const renderReceiver = renderMember?.object;
  const entryStatement = renderCall?.parent;
  const entryBlock = entryStatement?.parent;
  const entry = entryBlock?.parent;
  const entryExport = entry?.parent;
  if (
    !isNodeOfType(renderCall, "CallExpression") ||
    renderCall.optional ||
    renderCall.arguments.length !== 1 ||
    renderCall.arguments[0] !== element ||
    renderMember?.name !== "render" ||
    !isNodeOfType(renderReceiver, "Identifier") ||
    !isNodeOfType(entryStatement, "ExpressionStatement") ||
    entryStatement.expression !== renderCall ||
    !isNodeOfType(entryBlock, "BlockStatement") ||
    entryBlock.body.length !== 3 ||
    entryBlock.body[1] !== entryStatement ||
    !isNodeOfType(entry, "FunctionDeclaration") ||
    entry.id?.name !== exportName ||
    entry.async ||
    entry.generator ||
    entry.params.length !== 1 ||
    !isNodeOfType(entry.params[0], "Identifier") ||
    !isNodeOfType(entryExport, "ExportNamedDeclaration") ||
    entryExport.declaration !== entry ||
    entryExport.parent !== program
  ) {
    return false;
  }
  const declaration = entryBlock.body[0];
  const returned = entryBlock.body[2];
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !isNodeOfType(returned.argument, "ArrowFunctionExpression") ||
    returned.argument.async ||
    returned.argument.generator ||
    returned.argument.params.length !== 0
  ) {
    return false;
  }
  const [root] = declaration.declarations;
  const rootCall = root.init;
  const cleanupCall = returned.argument.body;
  const cleanupMember = isNodeOfType(cleanupCall, "CallExpression")
    ? getDirectMember(cleanupCall.callee)
    : null;
  if (
    !isNodeOfType(root.id, "Identifier") ||
    !isNodeOfType(rootCall, "CallExpression") ||
    rootCall.optional ||
    rootCall.arguments.length !== 1 ||
    !isNodeOfType(rootCall.arguments[0], "Identifier") ||
    !isNamedImport(rootCall.callee, "react-dom/client", "createRoot", scopes) ||
    !isNodeOfType(cleanupCall, "CallExpression") ||
    cleanupCall.optional ||
    cleanupCall.arguments.length !== 0 ||
    cleanupMember?.name !== "unmount" ||
    !isNodeOfType(cleanupMember.object, "Identifier")
  ) {
    return false;
  }
  const [entryBinding] = getFunctionBindingSymbols(entry, scopes);
  const host = scopes.symbolFor(entry.params[0]);
  const rootBinding = scopes.symbolFor(root.id);
  if (
    !entryBinding ||
    entryBinding.references.length !== 0 ||
    !isSymbolReadOnly(entryBinding) ||
    !hasCompleteSymbolReferences(entryBinding, program, scopes) ||
    !host ||
    scopes.symbolFor(rootCall.arguments[0]) !== host ||
    !rootBinding ||
    !isSymbolReadOnly(rootBinding) ||
    !hasCompleteSymbolReferences(rootBinding, program, scopes) ||
    rootBinding.references.length !== 2 ||
    !rootBinding.references.every(
      (reference) =>
        reference.flag === "read" &&
        (reference.identifier === renderReceiver || reference.identifier === cleanupMember.object),
    )
  ) {
    return false;
  }
  const intrinsic = render && getSingleReturnExpression(render);
  if (
    !isNodeOfType(intrinsic, "CallExpression") ||
    intrinsic.optional ||
    intrinsic.arguments.length !== 2 ||
    !isNamedImport(intrinsic.callee, "react", "createElement", scopes) ||
    !isNodeOfType(intrinsic.arguments[0], "Literal") ||
    typeof intrinsic.arguments[0].value !== "string" ||
    !/^[a-z]+$/.test(intrinsic.arguments[0].value) ||
    !isNodeOfType(intrinsic.arguments[1], "Literal") ||
    intrinsic.arguments[1].value !== null
  ) {
    return false;
  }
  return program.body.every((statement) => {
    if (statement === owner || statement === entryExport) return true;
    if (
      !isNodeOfType(statement, "ImportDeclaration") ||
      statement.importKind === "type" ||
      Boolean(statement.attributes?.length) ||
      statement.specifiers.length === 0
    )
      return false;
    return statement.specifiers.every((specifier) => {
      if (!isNodeOfType(specifier, "ImportSpecifier") || specifier.importKind === "type")
        return false;
      const name = getImportedName(specifier);
      return statement.source.value === "react"
        ? name === "Component" || name === "createElement"
        : statement.source.value === "react-dom/client" && name === "createRoot";
    });
  });
};

interface DelegatedClassIntervalShapeInput {
  readonly hazard: EsTreeNode;
  readonly classBody: EsTreeNodeOfType<"ClassBody">;
  readonly scopes: ScopeAnalysis;
  readonly exportName: string;
  readonly resolveMethod: (name: string) => EsTreeNodeOfType<"FunctionExpression"> | null;
}

export const hasOwnedDelegatedClassIntervalShape = ({
  hazard,
  classBody,
  scopes,
  exportName,
  resolveMethod,
}: DelegatedClassIntervalShapeInput): boolean => {
  const acquire = getWindowTimerCall(hazard, "setInterval", scopes);
  const owner = classBody.parent;
  if (
    !acquire ||
    acquire.arguments.length !== 2 ||
    !isOwnedTick(acquire.arguments[0]) ||
    !isNodeOfType(acquire.arguments[1], "Literal") ||
    typeof acquire.arguments[1].value !== "number" ||
    !isNodeOfType(owner, "ClassDeclaration") ||
    classBody.body.length !== 6
  )
    return false;
  const methods = new Map<string, EsTreeNodeOfType<"FunctionExpression">>();
  for (const member of classBody.body) {
    if (
      !isNodeOfType(member, "MethodDefinition") ||
      !isNodeOfType(member.key, "Identifier") ||
      member.static ||
      member.computed ||
      member.decorators?.length
    ) {
      return false;
    }
    const name = member.key.name;
    const isConstructor = member.kind === "constructor";
    const method = isConstructor ? member.value : resolveMethod(name);
    if (
      !isNodeOfType(method, "FunctionExpression") ||
      method !== member.value ||
      method.async ||
      method.generator ||
      method.params.length !== (isConstructor ? 1 : 0) ||
      !isNodeOfType(method.body, "BlockStatement") ||
      methods.has(name)
    ) {
      return false;
    }
    methods.set(name, method);
  }
  const mount = getMethodBody(methods.get("componentDidMount") ?? null);
  const unmount = getMethodBody(methods.get("componentWillUnmount") ?? null);
  if (mount.length !== 1 || unmount.length !== 1) return false;
  const startName = getCalledThisName(mount[0]);
  const stopName = getCalledThisName(unmount[0]);
  if (
    !startName ||
    !stopName ||
    startName === stopName ||
    REACT_OWNED_MEMBERS.has(startName) ||
    REACT_OWNED_MEMBERS.has(stopName)
  )
    return false;
  const start = getMethodBody(methods.get(startName) ?? null);
  const stop = getMethodBody(methods.get(stopName) ?? null);
  const store = getExpression(start[0]);
  const clear = getWindowTimerCall(getExpression(stop[0]), "clearInterval", scopes);
  const reset = getExpression(stop[1]);
  if (
    start.length !== 1 ||
    stop.length !== 2 ||
    !isNodeOfType(store, "AssignmentExpression") ||
    store.operator !== "=" ||
    store.right !== acquire ||
    !clear ||
    clear.arguments.length !== 1 ||
    !isNodeOfType(reset, "AssignmentExpression") ||
    reset.operator !== "=" ||
    !isNodeOfType(reset.right, "Literal") ||
    reset.right.value !== null
  )
    return false;
  const handle = getThisName(store.left);
  return Boolean(
    handle &&
    !REACT_OWNED_MEMBERS.has(handle) &&
    !methods.has(handle) &&
    getThisName(clear.arguments[0]) === handle &&
    getThisName(reset.left) === handle &&
    initializesTheHandle(methods.get("constructor") ?? null, handle, scopes) &&
    hasClosedRendererSyntax(owner, methods.get("render") ?? null, scopes, exportName),
  );
};
