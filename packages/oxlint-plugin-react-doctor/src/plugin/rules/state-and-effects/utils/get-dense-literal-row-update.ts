import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { someAst } from "../../../utils/some-ast.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";

interface DenseLiteralRowUpdate {
  readonly control: SymbolDescriptor;
  readonly guardedField: string;
  readonly overriddenField: string;
  readonly approvedNodes: ReadonlyArray<EsTreeNode>;
}

interface ClosedRecordFactory {
  readonly factory: SymbolDescriptor;
  readonly keys: Set<string>;
  readonly approvedNodes: ReadonlyArray<EsTreeNode>;
}

const isClosed = (symbol: SymbolDescriptor, scopes: ScopeAnalysis): boolean =>
  isSymbolReadOnly(symbol) && hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes);

const hasExactReads = (
  symbol: SymbolDescriptor,
  reads: ReadonlyArray<EsTreeNode>,
  scopes: ScopeAnalysis,
): boolean =>
  isClosed(symbol, scopes) &&
  new Set(symbol.references.map(({ identifier }) => identifier.range[0])).size === reads.length &&
  symbol.references.every(
    ({ identifier, flag }) =>
      flag === "read" &&
      reads.some(
        (read) => identifier.range[0] === read.range[0] && identifier.range[1] === read.range[1],
      ),
  );

const isScalarLiteral = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "Literal") &&
  (node.value === null ||
    typeof node.value === "string" ||
    typeof node.value === "number" ||
    typeof node.value === "boolean");

const isEmptyRecord = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "ObjectExpression") && node.properties.length === 0;

const member = (
  node: EsTreeNode | null | undefined,
  name: string,
): EsTreeNodeOfType<"MemberExpression"> | null =>
  isNodeOfType(node, "MemberExpression") &&
  !node.optional &&
  !node.computed &&
  getStaticPropertyName(node) === name
    ? node
    : null;

const readOwnPropertyTest = (
  test: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): ReadonlyArray<EsTreeNode> | null => {
  if (test.optional || test.arguments.length !== 2 || !isNodeOfType(test.callee, "Identifier"))
    return null;
  const symbol = scopes.symbolFor(test.callee);
  const predicate = symbol && getDirectConstInitializer(symbol);
  if (
    !symbol ||
    symbol.scope !== scopes.rootScope ||
    !hasExactReads(symbol, [test.callee], scopes) ||
    !isNodeOfType(predicate, "ArrowFunctionExpression") ||
    predicate.async ||
    predicate.params.length !== 2 ||
    !predicate.params.every((parameter) => isNodeOfType(parameter, "Identifier"))
  ) {
    return null;
  }
  const call = getSingleReturnExpression(predicate);
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 2)
    return null;
  const invoke = member(call.callee, "call");
  const method = member(invoke?.object, "hasOwnProperty");
  const prototype = member(method?.object, "prototype");
  if (
    !invoke ||
    !method ||
    !prototype ||
    !isProvenUnmodifiedGlobalNamespaceReference(prototype.object, "Object", scopes, undefined, true)
  ) {
    return null;
  }
  for (const [index, parameter] of predicate.params.entries()) {
    const binding = scopes.symbolFor(parameter);
    if (!binding || !hasExactReads(binding, [call.arguments[index]], scopes)) return null;
  }
  return [test, call, invoke, method, prototype, prototype.object];
};

const isOwnLiteralRow = (row: EsTreeNode | null, keyField: string, valueField: string): boolean => {
  if (!isNodeOfType(row, "ObjectExpression") || row.properties.length !== 2) return false;
  let hasKey = false;
  let hasValue = false;
  for (const property of row.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.computed)
      return false;
    const name = getStaticPropertyKeyName(property);
    if (name === "__proto__") return false;
    const value = stripParenExpression(property.value);
    if (
      name === keyField &&
      isNodeOfType(value, "Literal") &&
      typeof value.value === "string" &&
      value.value !== "__proto__"
    ) {
      hasKey = true;
    } else if (name === valueField && isScalarLiteral(value)) {
      hasValue = true;
    } else {
      return false;
    }
  }
  return hasKey && hasValue;
};

export const getDenseLiteralRowUpdate = (
  updater: EsTreeNode,
  scopes: ScopeAnalysis,
): DenseLiteralRowUpdate | null => {
  if (
    !isNodeOfType(updater, "ArrowFunctionExpression") ||
    updater.async ||
    updater.params.length !== 1 ||
    !isNodeOfType(updater.params[0], "Identifier") ||
    !isNodeOfType(updater.body, "BlockStatement") ||
    updater.body.body.length !== 4
  ) {
    return null;
  }
  const [guard, declaration, loop, exit] = updater.body.body;
  if (
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate ||
    !isNodeOfType(guard.test, "BinaryExpression") ||
    guard.test.operator !== "!==" ||
    !isNodeOfType(guard.test.left, "MemberExpression") ||
    guard.test.left.optional ||
    guard.test.left.computed ||
    !isNodeOfType(guard.test.right, "Identifier") ||
    !isNodeOfType(guard.consequent, "ReturnStatement") ||
    !guard.consequent.argument ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1 ||
    !isNodeOfType(loop, "ForOfStatement") ||
    loop.await ||
    !isNodeOfType(loop.left, "VariableDeclaration") ||
    loop.left.kind !== "const" ||
    loop.left.declarations.length !== 1 ||
    !isNodeOfType(loop.right, "ArrayExpression") ||
    !loop.right.elements.length ||
    !isNodeOfType(loop.body, "BlockStatement") ||
    loop.body.body.length !== 2 ||
    !isNodeOfType(exit, "ReturnStatement") ||
    !isNodeOfType(exit.argument, "ObjectExpression") ||
    exit.argument.properties.length !== 2
  ) {
    return null;
  }
  const previous = scopes.symbolFor(updater.params[0]);
  const control = scopes.symbolFor(guard.test.right);
  const guardedField = getStaticPropertyName(guard.test.left);
  const [builder] = declaration.declarations;
  const [row] = loop.left.declarations;
  const [skip, write] = loop.body.body;
  const [spread, property] = exit.argument.properties;
  if (
    !previous ||
    control?.kind !== "parameter" ||
    !isClosed(control, scopes) ||
    !guardedField ||
    !isNodeOfType(builder.id, "Identifier") ||
    !isEmptyRecord(builder.init) ||
    !isNodeOfType(row.id, "Identifier") ||
    !isNodeOfType(skip, "IfStatement") ||
    skip.alternate ||
    !isNodeOfType(skip.consequent, "ContinueStatement") ||
    skip.consequent.label ||
    !isNodeOfType(skip.test, "CallExpression") ||
    !isNodeOfType(write, "ExpressionStatement") ||
    !isNodeOfType(write.expression, "AssignmentExpression") ||
    write.expression.operator !== "=" ||
    !isNodeOfType(write.expression.left, "MemberExpression") ||
    !write.expression.left.computed ||
    write.expression.left.optional ||
    !isNodeOfType(spread, "SpreadElement") ||
    !isNodeOfType(property, "Property") ||
    property.kind !== "init" ||
    property.computed
  ) {
    return null;
  }
  const guardedReceiver = guard.test.left.object;
  if (
    !isNodeOfType(guardedReceiver, "Identifier") ||
    ![guardedReceiver, guard.consequent.argument, spread.argument].every(
      (identifier) =>
        isNodeOfType(identifier, "Identifier") && scopes.symbolFor(identifier) === previous,
    ) ||
    !hasExactReads(previous, [guardedReceiver, guard.consequent.argument, spread.argument], scopes)
  ) {
    return null;
  }

  const [ownTarget, ownKey] = skip.test.arguments;
  const update = write.expression;
  const indexedTarget = write.expression.left;
  const indexedKey = indexedTarget.property;
  const datum = update.right;
  const overriddenField = getStaticPropertyKeyName(property);
  const builderSymbol = scopes.symbolFor(builder.id);
  const rowSymbol = scopes.symbolFor(row.id);
  const predicateNodes = readOwnPropertyTest(skip.test, scopes);
  if (
    !overriddenField ||
    overriddenField === "__proto__" ||
    !predicateNodes ||
    !builderSymbol ||
    !rowSymbol ||
    ![ownTarget, indexedTarget.object, property.value].every(
      (identifier) =>
        isNodeOfType(identifier, "Identifier") && scopes.symbolFor(identifier) === builderSymbol,
    ) ||
    !hasExactReads(builderSymbol, [ownTarget, indexedTarget.object, property.value], scopes) ||
    ![ownKey, indexedKey, datum].every(
      (field) =>
        isNodeOfType(field, "MemberExpression") &&
        !field.computed &&
        !field.optional &&
        isNodeOfType(field.object, "Identifier") &&
        scopes.symbolFor(field.object) === rowSymbol,
    ) ||
    !isNodeOfType(ownKey, "MemberExpression") ||
    !isNodeOfType(indexedKey, "MemberExpression") ||
    !isNodeOfType(datum, "MemberExpression") ||
    !hasExactReads(rowSymbol, [ownKey.object, indexedKey.object, datum.object], scopes)
  ) {
    return null;
  }
  const keyField = getStaticPropertyName(ownKey);
  const valueField = getStaticPropertyName(datum);
  if (
    !keyField ||
    !valueField ||
    keyField === valueField ||
    getStaticPropertyName(indexedKey) !== keyField ||
    !loop.right.elements.every((element) => isOwnLiteralRow(element, keyField, valueField))
  ) {
    return null;
  }
  return {
    control,
    guardedField,
    overriddenField,
    approvedNodes: [
      ...predicateNodes,
      guard.test.left,
      loop,
      loop.right,
      update,
      indexedTarget,
      indexedKey,
      ownKey,
      datum,
      spread,
    ],
  };
};

export const readClosedRecordFactory = (
  input: EsTreeNode,
  control: SymbolDescriptor,
  scopes: ScopeAnalysis,
  expectedFactory?: SymbolDescriptor,
): ClosedRecordFactory | null => {
  const expression = stripParenExpression(input);
  const call = isNodeOfType(expression, "ArrowFunctionExpression")
    ? !expression.async && expression.params.length === 0 && getSingleReturnExpression(expression)
    : expression;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    !isNodeOfType(call.callee, "Identifier") ||
    call.arguments.length !== 1 ||
    !isNodeOfType(call.arguments[0], "Identifier") ||
    scopes.symbolFor(call.arguments[0]) !== control
  ) {
    return null;
  }
  const factory = scopes.symbolFor(call.callee);
  const fn = factory && getDirectConstInitializer(factory);
  if (
    !factory ||
    (expectedFactory && factory !== expectedFactory) ||
    factory.scope !== scopes.rootScope ||
    !isClosed(factory, scopes) ||
    !isNodeOfType(fn, "ArrowFunctionExpression") ||
    fn.async ||
    fn.params.length !== 1 ||
    !isNodeOfType(fn.params[0], "Identifier")
  ) {
    return null;
  }
  const record = getSingleReturnExpression(fn);
  const literal = record && stripParenExpression(record);
  if (!isNodeOfType(literal, "ObjectExpression")) return null;
  const parameter = scopes.symbolFor(fn.params[0]);
  const keys = new Set<string>();
  for (const field of literal.properties) {
    if (!isNodeOfType(field, "Property") || field.kind !== "init" || field.computed) return null;
    const key = getStaticPropertyKeyName(field);
    const value = stripParenExpression(field.value);
    if (
      !key ||
      key === "__proto__" ||
      (!isScalarLiteral(value) &&
        !isEmptyRecord(value) &&
        !(parameter && isNodeOfType(value, "Identifier") && scopes.symbolFor(value) === parameter))
    ) {
      return null;
    }
    keys.add(key);
  }
  return { factory, keys, approvedNodes: [call] };
};

const isNamedUseStateCall = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    call.optional ||
    !isNodeOfType(call.callee, "Identifier") ||
    !isNodeOfType(scopes.symbolFor(call.callee)?.declarationNode, "ImportSpecifier")
  ) {
    return false;
  }
  const imported = resolveImportedApiReference(call.callee, scopes);
  return imported?.source === "react" && imported.importedName === "useState";
};

const isUnwrittenScalarStateCall = (call: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (
    !isNodeOfType(call, "CallExpression") ||
    !isNamedUseStateCall(call, scopes) ||
    call.arguments.length !== 1 ||
    !isScalarLiteral(call.arguments[0]) ||
    !isNodeOfType(call.parent, "VariableDeclarator") ||
    !isNodeOfType(call.parent.parent, "VariableDeclaration") ||
    call.parent.parent.kind !== "const" ||
    !isNodeOfType(call.parent.id, "ArrayPattern") ||
    call.parent.id.elements.length !== 2
  ) {
    return false;
  }
  const [value, setter] = call.parent.id.elements;
  if (!isNodeOfType(value, "Identifier") || !isNodeOfType(setter, "Identifier")) return false;
  const setterSymbol = scopes.symbolFor(setter);
  const valueSymbol = scopes.symbolFor(value);
  return Boolean(
    setterSymbol &&
    valueSymbol &&
    hasExactReads(setterSymbol, [], scopes) &&
    isClosed(valueSymbol, scopes),
  );
};

const isScalarStringConversion = (
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  if (
    call.optional ||
    !isNodeOfType(call.callee, "Identifier") ||
    call.callee.name !== "String" ||
    !scopes.isGlobalReference(call.callee) ||
    call.arguments.length !== 1 ||
    !isNodeOfType(call.arguments[0], "Identifier")
  ) {
    return false;
  }
  const symbol = scopes.symbolFor(call.arguments[0]);
  return Boolean(
    symbol &&
    isNodeOfType(symbol.declarationNode, "VariableDeclarator") &&
    isNodeOfType(symbol.declarationNode.id, "ArrayPattern") &&
    symbol.declarationNode.id.elements[0] === symbol.bindingIdentifier &&
    symbol.declarationNode.init &&
    isUnwrittenScalarStateCall(symbol.declarationNode.init, scopes),
  );
};

export const hasClosedRowWriterModule = (
  approvedNodes: ReadonlySet<EsTreeNode>,
  state: SymbolDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  const component = findEnclosingFunction(state.bindingIdentifier);
  if (!isFunctionLike(component)) return false;
  return !someAst(scopes.rootScope.node, (node) => {
    if (approvedNodes.has(node)) return false;
    if (isNodeOfType(node, "ImportDeclaration")) {
      if (node.importKind === "type") return false;
      return (
        node.source.value !== "react" ||
        !node.specifiers.length ||
        node.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") ||
            (specifier.importKind !== "type" &&
              !["useState", "useEffect"].includes(getImportedName(specifier) ?? "")),
        )
      );
    }
    if (isNodeOfType(node, "VariableDeclaration")) return node.kind !== "const";
    if (isNodeOfType(node, "CallExpression")) {
      return !isUnwrittenScalarStateCall(node, scopes) && !isScalarStringConversion(node, scopes);
    }
    if (isNodeOfType(node, "Identifier") && scopes.isGlobalReference(node)) {
      return !(
        node.name === "String" &&
        isNodeOfType(node.parent, "CallExpression") &&
        isScalarStringConversion(node.parent, scopes)
      );
    }
    if (isFunctionLike(node)) {
      return (
        node.async ||
        node.generator ||
        node.params.some(
          (parameter) =>
            !isNodeOfType(parameter, "Identifier") &&
            !(
              node === component &&
              isNodeOfType(parameter, "ObjectPattern") &&
              parameter.properties.every(
                (property) =>
                  isNodeOfType(property, "Property") &&
                  property.shorthand &&
                  !property.computed &&
                  isNodeOfType(property.value, "Identifier"),
              )
            ),
        )
      );
    }
    if (isNodeOfType(node, "ObjectPattern")) {
      return node.parent !== component;
    }
    if (isNodeOfType(node, "ArrayPattern")) {
      return (
        !isNodeOfType(node.parent, "VariableDeclarator") ||
        !isNodeOfType(node.parent.init, "CallExpression") ||
        !(
          approvedNodes.has(node.parent.init) ||
          isUnwrittenScalarStateCall(node.parent.init, scopes)
        )
      );
    }
    if (isNodeOfType(node, "ArrayExpression")) {
      return (
        !isNodeOfType(node.parent, "CallExpression") ||
        !approvedNodes.has(node.parent) ||
        node.parent.arguments[1] !== node
      );
    }
    if (isNodeOfType(node, "BinaryExpression")) return !["===", "!=="].includes(node.operator);
    if (isNodeOfType(node, "Property")) return node.kind !== "init" || node.computed;
    if (isNodeOfType(node, "JSXOpeningElement")) {
      return !isNodeOfType(node.name, "JSXIdentifier") || !/^[a-z]+$/.test(node.name.name);
    }
    if (isNodeOfType(node, "JSXExpressionContainer")) {
      return (
        !isScalarLiteral(node.expression) &&
        !isNodeOfType(node.expression, "ArrowFunctionExpression") &&
        !(
          isNodeOfType(node.expression, "CallExpression") &&
          isScalarStringConversion(node.expression, scopes)
        )
      );
    }
    return (
      isNodeOfType(node, "AssignmentExpression") ||
      isNodeOfType(node, "UpdateExpression") ||
      isNodeOfType(node, "UnaryExpression") ||
      isNodeOfType(node, "MemberExpression") ||
      isNodeOfType(node, "SpreadElement") ||
      isNodeOfType(node, "NewExpression") ||
      isNodeOfType(node, "TaggedTemplateExpression") ||
      isNodeOfType(node, "TemplateLiteral") ||
      isNodeOfType(node, "ForOfStatement") ||
      isNodeOfType(node, "ForInStatement") ||
      isNodeOfType(node, "ClassDeclaration") ||
      isNodeOfType(node, "ClassExpression") ||
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "AwaitExpression") ||
      isNodeOfType(node, "YieldExpression") ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      isNodeOfType(node, "TSExportAssignment") ||
      isNodeOfType(node, "TSEnumDeclaration") ||
      isNodeOfType(node, "TSModuleDeclaration") ||
      isNodeOfType(node, "ExportAllDeclaration") ||
      (isNodeOfType(node, "ExportNamedDeclaration") && Boolean(node.source)) ||
      isNodeOfType(node, "JSXSpreadAttribute")
    );
  });
};
