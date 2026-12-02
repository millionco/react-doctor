import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { componentOrHookDisplayNameForFunction } from "./component-or-hook-display-name.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { getSingleReturnExpression } from "./get-single-return-expression.js";
import { getStaticKeyName } from "./get-static-key-name.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { hasStockJsxRuntime } from "./has-configured-jsx-runtime.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPureEventBlockerHandler } from "./is-pure-event-blocker-handler.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "./is-proven-unmodified-global-namespace-reference.js";
import { isUppercaseName } from "./is-uppercase-name.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";
import type { RuleContext } from "./rule-context.js";
import { resolveModulePath } from "./resolve-module-path.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const MAX_ARRAY_LENGTH = 2 ** 32 - 1;
const MAX_RENDER_DEPTH = 20;
const ARRAY_PROTOCOL_NAMES = new Set([
  "Function",
  "Object",
  "Proxy",
  "Reflect",
  "Symbol",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "__proto__",
  "constructor",
  "contentDocument",
  "contentWindow",
  "defaultView",
  "defineProperty",
  "eval",
  "frames",
  "getPrototypeOf",
  "global",
  "globalThis",
  "opener",
  "ownerDocument",
  "parent",
  "prototype",
  "require",
  "self",
  "setPrototypeOf",
  "top",
  "window",
]);
const stockArrayProtocolByScopes = new WeakMap<ScopeAnalysis, boolean>();
const stockArrayConstructorByScopes = new WeakMap<ScopeAnalysis, boolean>();

const isDirectCallCallee = (node: EsTreeNode): boolean =>
  isNodeOfType(node.parent, "CallExpression") &&
  node.parent.callee === node &&
  !node.parent.optional;

const hasStockArrayProtocol = (scopes: ScopeAnalysis, projectedRenderer = false): boolean => {
  const cache = projectedRenderer ? stockArrayConstructorByScopes : stockArrayProtocolByScopes;
  const known = cache.get(scopes);
  if (known !== undefined) return known;
  const root = scopes.rootScope.node;
  if (!isNodeOfType(root, "Program") || root.sourceType !== "module") return false;
  let stock = true;
  walkAst(root, (node) => {
    if (!stock) return false;
    if (isNodeOfType(node, "WithStatement") || isNodeOfType(node, "ImportExpression"))
      stock = false;
    if (isNodeOfType(node, "Property")) {
      const name = getStaticKeyName(node.key);
      stock =
        !node.computed &&
        !ARRAY_PROTOCOL_NAMES.has(name ?? "") &&
        (!projectedRenderer || name !== "type" || !isNodeOfType(node.parent, "ObjectPattern"));
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const name = getStaticPropertyName(node);
      stock =
        !node.computed &&
        !ARRAY_PROTOCOL_NAMES.has(name ?? "") &&
        (!projectedRenderer || (name !== "type" && name !== "createElement"));
    }
    if (!isNodeOfType(node, "Identifier")) return;
    if (
      ARRAY_PROTOCOL_NAMES.has(node.name) ||
      (projectedRenderer && node.name === "createElement")
    ) {
      stock = false;
      return;
    }
    if (node.name === "Array" && scopes.isGlobalReference(node)) {
      const member = node.parent;
      stock =
        isDirectCallCallee(node) ||
        (projectedRenderer && isNodeOfType(member, "NewExpression") && member.callee === node) ||
        (isNodeOfType(member, "MemberExpression") &&
          member.object === node &&
          !member.computed &&
          !member.optional &&
          getStaticPropertyName(member) === "from" &&
          isDirectCallCallee(member));
    }
  });
  cache.set(scopes, stock);
  return stock;
};

const isNativeJsxParent = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "JSXElement") &&
  isNodeOfType(node.openingElement.name, "JSXIdentifier") &&
  /^[a-z][a-z0-9]*$/.test(node.openingElement.name.name) &&
  node.openingElement.attributes.every(
    (attribute) =>
      isNodeOfType(attribute, "JSXAttribute") &&
      isNodeOfType(attribute.name, "JSXIdentifier") &&
      attribute.name.name !== "is" &&
      attribute.name.name !== "ref",
  );

const getFixedCountMapper = (call: EsTreeNode, scopes: ScopeAnalysis) => {
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 2)
    return null;
  const { callee, parent } = call;
  const [source, mapper] = call.arguments;
  if (
    !isNodeOfType(parent, "JSXExpressionContainer") ||
    parent.expression !== call ||
    !isNativeJsxParent(parent.parent) ||
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    callee.optional ||
    !isNodeOfType(callee.object, "Identifier") ||
    callee.object.name !== "Array" ||
    !scopes.isGlobalReference(callee.object) ||
    getStaticPropertyName(callee) !== "from" ||
    !isNodeOfType(source, "CallExpression") ||
    source.optional ||
    !isNodeOfType(source.callee, "Identifier") ||
    source.callee.name !== "Array" ||
    !scopes.isGlobalReference(source.callee) ||
    source.arguments.length !== 1 ||
    !isNodeOfType(mapper, "ArrowFunctionExpression") ||
    mapper.async ||
    mapper.params.length !== 2 ||
    !isNodeOfType(mapper.body, "JSXElement")
  ) {
    return null;
  }
  const [length] = source.arguments;
  const [item, position] = mapper.params;
  if (
    !isNodeOfType(length, "Literal") ||
    typeof length.value !== "number" ||
    !Number.isInteger(length.value) ||
    length.value < 0 ||
    length.value > MAX_ARRAY_LENGTH ||
    !isNodeOfType(item, "Identifier") ||
    !isNodeOfType(position, "Identifier")
  ) {
    return null;
  }
  const itemSymbol = scopes.symbolFor(item);
  const positionSymbol = scopes.symbolFor(position);
  return itemSymbol &&
    positionSymbol &&
    itemSymbol.references.length === 0 &&
    hasCompleteSymbolReferences(itemSymbol, scopes.rootScope.node, scopes)
    ? { mapper, body: mapper.body, positionSymbol, array: callee.object }
    : null;
};

const getNativeJsxRoot = (iterator: EsTreeNode): EsTreeNode | null => {
  const container = iterator.parent;
  if (!isNodeOfType(container, "JSXExpressionContainer")) return null;

  let child: EsTreeNode = container;
  while (isNodeOfType(child.parent, "JSXElement")) {
    const host: EsTreeNodeOfType<"JSXElement"> = child.parent;
    if (!host.children.some((candidate) => candidate === child) || !isNativeJsxParent(host))
      return null;
    child = host;
  }
  return isNodeOfType(child, "JSXElement") ? child : null;
};

const isDirectlyRenderedComponent = (element: EsTreeNode): boolean => {
  let current = element;
  while (isNativeJsxParent(current.parent)) {
    const host = current.parent;
    if (!isNodeOfType(host, "JSXElement") || !host.children.some((child) => child === current))
      return false;
    current = host;
  }
  const value = findTransparentExpressionRoot(current);
  const parent = value.parent;
  const owner = findEnclosingFunction(value);
  const name = owner && componentOrHookDisplayNameForFunction(owner);
  if (!name || !isUppercaseName(name)) return false;
  return (
    (isNodeOfType(parent, "ReturnStatement") && parent.argument === value) ||
    (isNodeOfType(parent, "ArrowFunctionExpression") && parent.body === value)
  );
};

const hasOnlyJsxComponentReads = (
  symbol: SymbolDescriptor,
  scopes: ScopeAnalysis,
  requireDirectRender = false,
): boolean =>
  hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes) &&
  symbol.references.every(({ identifier, flag }) => {
    const parent = identifier.parent;
    return (
      flag === "read" &&
      isNodeOfType(identifier, "JSXIdentifier") &&
      (isNodeOfType(parent, "JSXOpeningElement") || isNodeOfType(parent, "JSXClosingElement")) &&
      parent.name === identifier &&
      (!requireDirectRender ||
        isNodeOfType(parent, "JSXClosingElement") ||
        (isNodeOfType(parent.parent, "JSXElement") && isDirectlyRenderedComponent(parent.parent)))
    );
  });

const isModuleDeclaration = (declaration: EsTreeNode): boolean => {
  const parent = declaration.parent;
  return isNodeOfType(
    isNodeOfType(parent, "ExportNamedDeclaration") ||
      isNodeOfType(parent, "ExportDefaultDeclaration")
      ? parent.parent
      : parent,
    "Program",
  );
};

const getStockMemoCall = (
  renderer: EsTreeNode,
  scopes: ScopeAnalysis,
  filename: string | undefined,
): EsTreeNode | null => {
  const call = renderer.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments.length !== 1 ||
    call.arguments[0] !== renderer ||
    !isNodeOfType(call.callee, "Identifier") ||
    !isNodeOfType(scopes.symbolFor(call.callee)?.declarationNode, "ImportSpecifier")
  ) {
    return null;
  }
  const api = resolveImportedApiReference(call.callee, scopes);
  const program = scopes.rootScope.node;
  if (
    api?.source !== "react" ||
    api.importedName !== "memo" ||
    !filename ||
    !isNodeOfType(program, "Program") ||
    resolveModulePath(filename, "react")
  ) {
    return null;
  }
  // A local module cannot inspect the complete runtime loader, but its
  // explicit alternate React objects and re-exports can expose memo.
  const exposesReactProvider = program.body.some((statement) => {
    if (
      isNodeOfType(statement, "ExportNamedDeclaration") ||
      isNodeOfType(statement, "ExportAllDeclaration")
    ) {
      return statement.source?.value === "react";
    }
    return (
      isNodeOfType(statement, "ImportDeclaration") &&
      statement.source.value === "react" &&
      statement.specifiers.some(
        (specifier) =>
          !isNodeOfType(specifier, "ImportSpecifier") ||
          resolveImportedApiReference(specifier.local, scopes)?.importedName === "default",
      )
    );
  });
  return exposesReactProvider ? null : call;
};

const isDirectComponentRoot = (
  owner: EsTreeNode,
  scopes: ScopeAnalysis,
  filename: string | undefined,
  requirePrivateRender = false,
): boolean => {
  if (!isFunctionLike(owner) || owner.async || owner.generator) return false;
  if (isNodeOfType(owner, "FunctionDeclaration")) {
    if (!owner.id || !isUppercaseName(owner.id.name) || !isNodeOfType(owner.parent, "Program")) {
      return false;
    }
    const bindings = getFunctionBindingSymbols(owner, scopes);
    const moduleBinding = scopes.rootScope.symbolsByName.get(owner.id.name);
    return (
      bindings.length > 0 &&
      (!requirePrivateRender || Boolean(moduleBinding?.references.length)) &&
      bindings.every((binding) => hasOnlyJsxComponentReads(binding, scopes, requirePrivateRender))
    );
  }
  const renderer = findTransparentExpressionRoot(owner);
  const memo = requirePrivateRender ? null : getStockMemoCall(renderer, scopes, filename);
  const value = findTransparentExpressionRoot(memo ?? renderer);
  const declarator = value.parent;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== value ||
    !isNodeOfType(declarator.id, "Identifier") ||
    !isUppercaseName(declarator.id.name) ||
    !isNodeOfType(declarator.parent, "VariableDeclaration") ||
    declarator.parent.kind !== "const" ||
    !isModuleDeclaration(declarator.parent) ||
    ((!memo || requirePrivateRender) && !isNodeOfType(declarator.parent.parent, "Program"))
  ) {
    return false;
  }
  if (isNodeOfType(owner, "FunctionExpression") && owner.id) {
    const inner = scopes.ownScopeFor(owner)?.symbolsByName.get(owner.id.name);
    if (!inner || !hasOnlyJsxComponentReads(inner, scopes, requirePrivateRender)) return false;
  }
  const outer = scopes.symbolFor(declarator.id);
  return (
    outer !== null &&
    (!requirePrivateRender || outer.references.length > 0) &&
    hasOnlyJsxComponentReads(outer, scopes, requirePrivateRender)
  );
};

const getRootFixedMapper = (
  iterator: EsTreeNode,
  scopes: ScopeAnalysis,
  filename: string | undefined,
) => {
  let current = iterator;
  for (let depth = 0; depth < MAX_RENDER_DEPTH; depth += 1) {
    const mapper = getFixedCountMapper(current, scopes);
    const jsx = getNativeJsxRoot(current);
    const owner = jsx && findEnclosingFunction(jsx);
    const returned = owner && getSingleReturnExpression(owner);
    if (!mapper || !jsx || !owner || !returned || stripParenExpression(returned) !== jsx)
      return null;
    if (isDirectComponentRoot(owner, scopes, filename)) return mapper;

    const outerCall = owner.parent;
    if (!isNodeOfType(outerCall, "CallExpression")) return null;
    const outerMapper = getFixedCountMapper(outerCall, scopes);
    if (outerMapper?.mapper !== owner) return null;
    current = outerCall;
  }
  return null;
};

const isClosedOrdinalJsx = (
  node: EsTreeNode,
  indexes: ReadonlySet<SymbolDescriptor>,
  scopes: ScopeAnalysis,
  depth: number,
  nativeProjection?: EsTreeNode,
): boolean => {
  if (depth > MAX_RENDER_DEPTH) return false;
  if (node === nativeProjection) return true;
  const isClosedChild = (child: EsTreeNode): boolean =>
    isClosedOrdinalJsx(child, indexes, scopes, depth + 1, nativeProjection);
  if (isNodeOfType(node, "Identifier")) {
    const symbol = scopes.symbolFor(node);
    return symbol !== null && indexes.has(symbol);
  }
  if (isNodeOfType(node, "Literal")) {
    return typeof node.value === "number" || typeof node.value === "string";
  }
  if (isNodeOfType(node, "BinaryExpression")) {
    return node.operator === "+" && isClosedChild(node.left) && isClosedChild(node.right);
  }
  if (isNodeOfType(node, "TemplateLiteral")) return node.expressions.every(isClosedChild);
  if (isNodeOfType(node, "JSXText") || isNodeOfType(node, "JSXEmptyExpression")) return true;
  if (isNodeOfType(node, "JSXExpressionContainer")) return isClosedChild(node.expression);
  if (isNodeOfType(node, "JSXFragment")) return node.children.every(isClosedChild);
  if (isNodeOfType(node, "JSXElement")) {
    const opening = node.openingElement;
    return (
      isNodeOfType(opening.name, "JSXIdentifier") &&
      (!nativeProjection || isNativeJsxParent(node)) &&
      opening.attributes.every(isClosedChild) &&
      node.children.every(isClosedChild)
    );
  }
  if (isNodeOfType(node, "JSXAttribute")) {
    if (
      !isNodeOfType(node.name, "JSXIdentifier") ||
      node.name.name === "ref" ||
      node.name.name === "is"
    ) {
      return false;
    }
    const expression = node.value;
    if (!expression || isClosedChild(expression)) return true;
    return (
      node.name.name === "onClick" &&
      isNodeOfType(expression, "JSXExpressionContainer") &&
      isNodeOfType(expression.expression, "ArrowFunctionExpression") &&
      !expression.expression.async &&
      expression.expression.params.length === 1 &&
      isNodeOfType(expression.expression.params[0], "Identifier") &&
      isNodeOfType(expression.expression.body, "CallExpression") &&
      !expression.expression.body.optional &&
      expression.expression.body.arguments.length === 0 &&
      isNodeOfType(expression.expression.body.callee, "MemberExpression") &&
      !expression.expression.body.callee.computed &&
      !expression.expression.body.callee.optional &&
      isNodeOfType(expression.expression.body.callee.object, "Identifier") &&
      scopes.symbolFor(expression.expression.body.callee.object)?.bindingIdentifier ===
        expression.expression.params[0] &&
      isPureEventBlockerHandler(node)
    );
  }
  if (nativeProjection || !isNodeOfType(node, "CallExpression")) return false;
  const nested = getFixedCountMapper(node, scopes);
  return (
    nested !== null &&
    isClosedOrdinalJsx(nested.body, new Set([...indexes, nested.positionSymbol]), scopes, depth + 1)
  );
};

const isFixedArrayFromOrdinalKey = (
  iteratorCall: EsTreeNode,
  key: EsTreeNode,
  scopes: ScopeAnalysis,
  filename: string | undefined,
): boolean => {
  const renderer = getFixedCountMapper(iteratorCall, scopes);
  if (
    !renderer ||
    !isNodeOfType(key, "JSXAttribute") ||
    key.parent !== renderer.body.openingElement ||
    !isNodeOfType(key.value, "JSXExpressionContainer") ||
    !isNodeOfType(key.value.expression, "Identifier") ||
    scopes.symbolFor(key.value.expression) !== renderer.positionSymbol
  ) {
    return false;
  }
  // A fixed count provides stable slots within one unconditional renderer.
  // Alternate return pools and arrays passed through another component can
  // still give the same sibling keys to different logical items.
  const root = getRootFixedMapper(iteratorCall, scopes, filename);
  return (
    root !== null &&
    isClosedOrdinalJsx(root.body, new Set([root.positionSymbol]), scopes, 0) &&
    hasStockArrayProtocol(scopes) &&
    isProvenUnmodifiedGlobalNamespaceReference(root.array, "Array", scopes, "from", true)
  );
};

const getDirectMethodCall = (node: EsTreeNode | null, method: string) => {
  if (
    !isNodeOfType(node, "CallExpression") ||
    node.optional ||
    !isNodeOfType(node.callee, "MemberExpression") ||
    node.callee.computed ||
    node.callee.optional ||
    getStaticPropertyName(node.callee) !== method
  ) {
    return null;
  }
  return { receiver: node.callee.object, args: node.arguments };
};

const getFixedOrdinalAllocation = (expression: EsTreeNode, scopes: ScopeAnalysis) => {
  const projection = getDirectMethodCall(expression, "map");
  if (!projection || projection.args.length !== 1) return null;
  const [mapper] = projection.args;
  if (
    !isNodeOfType(mapper, "ArrowFunctionExpression") ||
    mapper.async ||
    mapper.params.length !== 2 ||
    !isNodeOfType(mapper.params[0], "Identifier") ||
    !isNodeOfType(mapper.params[1], "Identifier") ||
    !isNodeOfType(mapper.body, "Identifier")
  ) {
    return null;
  }
  const value = scopes.symbolFor(mapper.params[0]);
  const ordinal = scopes.symbolFor(mapper.params[1]);
  if (
    !value ||
    value.references.length !== 0 ||
    !hasCompleteSymbolReferences(value, scopes.rootScope.node, scopes) ||
    !ordinal ||
    scopes.symbolFor(mapper.body) !== ordinal
  ) {
    return null;
  }
  const fill = getDirectMethodCall(projection.receiver, "fill");
  if (
    !fill ||
    fill.args.length !== 1 ||
    !isNodeOfType(fill.args[0], "Literal") ||
    fill.args[0].value !== null
  ) {
    return null;
  }
  const constructor = fill.receiver;
  if (
    (!isNodeOfType(constructor, "CallExpression") && !isNodeOfType(constructor, "NewExpression")) ||
    (isNodeOfType(constructor, "CallExpression") && constructor.optional) ||
    !isNodeOfType(constructor.callee, "Identifier") ||
    constructor.callee.name !== "Array" ||
    !scopes.isGlobalReference(constructor.callee) ||
    constructor.arguments.length !== 1
  ) {
    return null;
  }
  const [count] = constructor.arguments;
  if (!count) return null;
  const symbol = isNodeOfType(count, "Identifier") ? scopes.symbolFor(count) : null;
  const length = symbol ? getDirectConstInitializer(symbol) : count;
  if (
    !isNodeOfType(length, "Literal") ||
    typeof length.value !== "number" ||
    !Number.isInteger(length.value) ||
    length.value < 0 ||
    length.value > MAX_ARRAY_LENGTH
  ) {
    return null;
  }
  return { array: constructor.callee, lengthDeclaration: symbol?.declarationNode.parent };
};

const hasClosedJsxRuntime = (context: RuleContext): boolean => {
  const { scopes } = context;
  const program = scopes.rootScope.node;
  let sourceText: string | undefined;
  try {
    sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  } catch {
    return false;
  }
  if (
    sourceText === undefined ||
    /@jsx(?:ImportSource|Runtime|Frag)?\b/i.test(sourceText) ||
    !isNodeOfType(program, "Program") ||
    program.body.some((statement) => {
      if (isNodeOfType(statement, "ImportDeclaration")) {
        return statement.importKind !== "type";
      }
      return (
        isNodeOfType(statement, "TSImportEqualsDeclaration") ||
        isNodeOfType(statement, "ExportAllDeclaration") ||
        (isNodeOfType(statement, "ExportNamedDeclaration") && statement.source != null)
      );
    })
  ) {
    return false;
  }
  return true;
};

const isFixedProjectedOrdinalKey = (
  iteratorCall: EsTreeNode,
  key: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const map = getDirectMethodCall(iteratorCall, "map");
  if (!map || map.args.length !== 1 || !isNodeOfType(map.receiver, "Identifier")) return false;
  const [renderer] = map.args;
  if (
    !isNodeOfType(renderer, "ArrowFunctionExpression") ||
    renderer.async ||
    renderer.params.length !== 2
  )
    return false;
  const [item, index] = renderer.params;
  if (!isNodeOfType(item, "Identifier") || !isNodeOfType(index, "Identifier")) return false;
  const itemSymbol = scopes.symbolFor(item);
  const indexSymbol = scopes.symbolFor(index);
  const returned = getSingleReturnExpression(renderer);
  const row = returned && stripParenExpression(returned);
  if (
    !isNodeOfType(row, "JSXElement") ||
    !isNodeOfType(key, "JSXAttribute") ||
    key.parent !== row.openingElement ||
    !isNodeOfType(key.value, "JSXExpressionContainer") ||
    !isNodeOfType(key.value.expression, "Identifier") ||
    !itemSymbol ||
    !indexSymbol ||
    scopes.symbolFor(key.value.expression) !== indexSymbol
  ) {
    return false;
  }
  const slots = scopes.symbolFor(map.receiver);
  const initializer = slots && getDirectConstInitializer(slots);
  if (
    !slots ||
    !initializer ||
    slots.references.length !== 1 ||
    slots.references[0]?.identifier !== map.receiver ||
    !hasCompleteSymbolReferences(slots, scopes.rootScope.node, scopes)
  ) {
    return false;
  }
  const allocation = getFixedOrdinalAllocation(initializer, scopes);
  const root = getNativeJsxRoot(iteratorCall);
  const owner = root && findEnclosingFunction(root);
  if (!allocation || !root || !isFunctionLike(owner) || !isNodeOfType(owner.body, "BlockStatement"))
    return false;
  const declaration = slots.declarationNode.parent;
  if (!isNodeOfType(declaration, "VariableDeclaration") || declaration.declarations.length !== 1)
    return false;
  const statements = owner.body.body;
  const lengthDeclaration = allocation.lengthDeclaration;
  const returnStatement = statements.at(-1);
  if (
    statements.length !== (lengthDeclaration ? 3 : 2) ||
    (lengthDeclaration &&
      (statements[0] !== lengthDeclaration ||
        !isNodeOfType(lengthDeclaration, "VariableDeclaration") ||
        lengthDeclaration.declarations.length !== 1)) ||
    statements.at(-2) !== declaration ||
    !isNodeOfType(returnStatement, "ReturnStatement") ||
    !returnStatement.argument ||
    stripParenExpression(returnStatement.argument) !== root
  ) {
    return false;
  }
  if (
    !hasClosedJsxRuntime(context) ||
    owner.params.length > 1 ||
    owner.params.some((parameter) => !isNodeOfType(parameter, "Identifier"))
  ) {
    return false;
  }
  // The producer makes each item equal to its ordinal. Restrict both renderer
  // parameters to closed scalar JSX so neither can look up a row of other data.
  return (
    isDirectComponentRoot(owner, scopes, undefined, true) &&
    isClosedOrdinalJsx(root, new Set(), scopes, 0, iteratorCall) &&
    isClosedOrdinalJsx(row, new Set([itemSymbol, indexSymbol]), scopes, 0, iteratorCall) &&
    hasStockArrayProtocol(scopes, true) &&
    isProvenUnmodifiedGlobalNamespaceReference(allocation.array, "Array", scopes, undefined, true)
  );
};

const getStaticListFields = (pattern: EsTreeNode, scopes: ScopeAnalysis) => {
  if (!isNodeOfType(pattern, "ObjectPattern")) return null;
  const fields = new Map<string, SymbolDescriptor>();
  for (const property of pattern.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed ||
      !isNodeOfType(property.value, "Identifier")
    ) {
      return null;
    }
    const name = getStaticKeyName(property.key);
    const symbol = scopes.symbolFor(property.value);
    if (!name || fields.has(name) || ARRAY_PROTOCOL_NAMES.has(name) || !symbol) return null;
    fields.set(name, symbol);
  }
  return fields;
};

const isScalarListLiteral = (
  node: EsTreeNode | null | undefined,
): node is EsTreeNodeOfType<"Literal"> =>
  isNodeOfType(node, "Literal") &&
  (typeof node.value === "string" || typeof node.value === "number");

const hasFixedListField = (
  row: EsTreeNode | null,
  fields: ReadonlyMap<string, SymbolDescriptor>,
  listName: string,
  keyName: string | undefined,
  usedKeys: Set<string>,
): boolean => {
  if (!isNodeOfType(row, "ObjectExpression")) return false;
  const seen = new Set<string>();
  for (const property of row.properties) {
    if (
      !isNodeOfType(property, "Property") ||
      property.computed ||
      property.kind !== "init" ||
      property.method
    ) {
      return false;
    }
    const name = getStaticKeyName(property.key);
    if (!name || ARRAY_PROTOCOL_NAMES.has(name) || seen.has(name)) return false;
    seen.add(name);
    if (name === listName) {
      if (
        !isNodeOfType(property.value, "ArrayExpression") ||
        !property.value.elements.every(isScalarListLiteral)
      ) {
        return false;
      }
    } else {
      if (!isScalarListLiteral(property.value)) return false;
      if (name === keyName) {
        const keyValue = String(property.value.value);
        if (usedKeys.has(keyValue)) return false;
        usedKeys.add(keyValue);
      }
    }
  }
  return [...fields.keys()].every((name) => seen.has(name));
};

const isOnlyReadOf = (
  symbol: SymbolDescriptor,
  reference: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean =>
  symbol.references.length === 1 &&
  symbol.references[0]?.identifier === reference &&
  symbol.references[0].flag === "read" &&
  hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes);

const getOnlyJsxKey = (element: EsTreeNodeOfType<"JSXElement">) => {
  const keys = element.openingElement.attributes.filter(
    (attribute) =>
      isNodeOfType(attribute, "JSXAttribute") &&
      isNodeOfType(attribute.name, "JSXIdentifier") &&
      attribute.name.name === "key",
  );
  return keys.length === 1 ? keys[0] : null;
};

const isFixedNestedLiteralKey = (
  iteratorCall: EsTreeNode,
  key: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const innerMap = getDirectMethodCall(iteratorCall, "map");
  if (!innerMap || innerMap.args.length !== 1 || !isNodeOfType(innerMap.receiver, "Identifier")) {
    return false;
  }
  const [innerRenderer] = innerMap.args;
  if (
    !isNodeOfType(innerRenderer, "ArrowFunctionExpression") ||
    innerRenderer.async ||
    innerRenderer.params.length !== 2 ||
    innerRenderer.params.some((parameter) => !isNodeOfType(parameter, "Identifier"))
  ) {
    return false;
  }
  const [entry, index] = innerRenderer.params;
  const entrySymbol = scopes.symbolFor(entry);
  const indexSymbol = scopes.symbolFor(index);
  const innerReturn = getSingleReturnExpression(innerRenderer);
  const innerRow = innerReturn && stripParenExpression(innerReturn);
  if (
    !entrySymbol ||
    !indexSymbol ||
    !isNodeOfType(innerRow, "JSXElement") ||
    !isNodeOfType(key, "JSXAttribute") ||
    key.parent !== innerRow.openingElement ||
    getOnlyJsxKey(innerRow) !== key ||
    !isNodeOfType(key.value, "JSXExpressionContainer") ||
    !isNodeOfType(key.value.expression, "Identifier") ||
    scopes.symbolFor(key.value.expression) !== indexSymbol
  ) {
    return false;
  }

  const outerRenderer = findEnclosingFunction(iteratorCall);
  if (!isNodeOfType(outerRenderer, "ArrowFunctionExpression") || outerRenderer.async) return false;
  const outerCall = outerRenderer.parent;
  const outerMap = getDirectMethodCall(outerCall ?? null, "map");
  if (
    !outerMap ||
    outerMap.args.length !== 1 ||
    outerMap.args[0] !== outerRenderer ||
    !isNodeOfType(outerMap.receiver, "Identifier") ||
    outerRenderer.params.length === 0 ||
    outerRenderer.params.length > 2 ||
    (outerRenderer.params[1] && !isNodeOfType(outerRenderer.params[1], "Identifier"))
  ) {
    return false;
  }
  const fields = getStaticListFields(outerRenderer.params[0], scopes);
  const list = scopes.symbolFor(innerMap.receiver);
  const listName = fields && [...fields].find(([, symbol]) => symbol === list)?.[0];
  const indexParameter = outerRenderer.params[1];
  const outerIndex = indexParameter ? scopes.symbolFor(indexParameter) : null;
  const outerReturn = getSingleReturnExpression(outerRenderer);
  const outerRow = getNativeJsxRoot(iteratorCall);
  if (
    !fields ||
    !list ||
    !listName ||
    !outerReturn ||
    !isNodeOfType(outerRow, "JSXElement") ||
    stripParenExpression(outerReturn) !== outerRow ||
    !isOnlyReadOf(list, innerMap.receiver, scopes)
  ) {
    return false;
  }
  const outerKey = getOnlyJsxKey(outerRow);
  if (
    !isNodeOfType(outerKey, "JSXAttribute") ||
    !isNodeOfType(outerKey.value, "JSXExpressionContainer") ||
    !isNodeOfType(outerKey.value.expression, "Identifier")
  ) {
    return false;
  }
  const outerKeySymbol = scopes.symbolFor(outerKey.value.expression);
  const keyName = [...fields].find(([, symbol]) => symbol === outerKeySymbol)?.[0];
  if (!outerKeySymbol || (outerKeySymbol !== outerIndex && (!keyName || keyName === listName))) {
    return false;
  }

  const usedKeys = new Set<string>();
  const table = scopes.symbolFor(outerMap.receiver);
  const rows = table && getDirectConstInitializer(table);
  if (
    !table ||
    !isNodeOfType(table.declarationNode.parent?.parent, "Program") ||
    !isOnlyReadOf(table, outerMap.receiver, scopes) ||
    !isNodeOfType(rows, "ArrayExpression") ||
    !rows.elements.every((row) => hasFixedListField(row, fields, listName, keyName, usedKeys))
  ) {
    return false;
  }
  const root = outerCall && getNativeJsxRoot(outerCall);
  const owner = root && findEnclosingFunction(root);
  const ownerReturn = owner && getSingleReturnExpression(owner);
  if (!root || !owner || !ownerReturn || stripParenExpression(ownerReturn) !== root) return false;

  const scalarFields = new Set(fields.values());
  if (outerIndex) scalarFields.add(outerIndex);
  scalarFields.delete(list);
  return (
    hasClosedJsxRuntime(context) &&
    isFunctionLike(owner) &&
    owner.params.length <= 1 &&
    owner.params.every((parameter) => isNodeOfType(parameter, "Identifier")) &&
    isDirectComponentRoot(owner, scopes, undefined, true) &&
    hasStockJsxRuntime(context) &&
    isClosedOrdinalJsx(root, new Set(), scopes, 0, outerCall) &&
    isClosedOrdinalJsx(outerRow, scalarFields, scopes, 0, iteratorCall) &&
    isClosedOrdinalJsx(innerRow, new Set([entrySymbol, indexSymbol]), scopes, 0, iteratorCall) &&
    hasStockArrayProtocol(scopes, true)
  );
};

export const isFixedGeneratedOrdinalKey = (
  iteratorCall: EsTreeNode,
  key: EsTreeNode,
  context: RuleContext,
): boolean =>
  isFixedArrayFromOrdinalKey(iteratorCall, key, context.scopes, context.filename) ||
  isFixedProjectedOrdinalKey(iteratorCall, key, context) ||
  isFixedNestedLiteralKey(iteratorCall, key, context);
