import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasPrivateReactDomRenderProps } from "../../../utils/has-private-react-dom-render-props.js";
import { hasStockBatchedReactDomClient } from "../../../utils/has-alternate-installed-react-provider.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";

const getNamedReactCall = (
  call: EsTreeNode | null | undefined,
  name: string,
  scopes: ScopeAnalysis,
) => {
  if (!isNodeOfType(call, "CallExpression") || call.optional) return null;
  if (!isNodeOfType(call.callee, "Identifier")) return null;
  if (!isNodeOfType(scopes.symbolFor(call.callee)?.declarationNode, "ImportSpecifier")) {
    return null;
  }
  const imported = resolveImportedApiReference(call.callee, scopes);
  return imported?.source === "react" && imported.importedName === name ? call : null;
};

const getInlineBlock = (node: EsTreeNode | null | undefined) =>
  isNodeOfType(node, "ArrowFunctionExpression") &&
  node.params.length === 0 &&
  !node.async &&
  isNodeOfType(node.body, "BlockStatement")
    ? node.body
    : null;

const getSetterCall = (node: EsTreeNode | null | undefined) => {
  if (!isNodeOfType(node, "ExpressionStatement")) return null;
  const call = node.expression;
  return isNodeOfType(call, "CallExpression") &&
    !call.optional &&
    isNodeOfType(call.callee, "Identifier") &&
    call.arguments.length === 1
    ? { callee: call.callee, value: call.arguments[0] }
    : null;
};

const getSingleStatement = (node: EsTreeNode) =>
  isNodeOfType(node, "BlockStatement") ? (node.body.length === 1 ? node.body[0] : null) : node;

const isEmptyArray = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "ArrayExpression") && node.elements.length === 0;

const isEmptyString = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "Literal") && node.value === "";

const getZeroLengthReference = (node: EsTreeNode | null | undefined) => {
  if (!isNodeOfType(node, "BinaryExpression") || node.operator !== "===") return null;
  const { left, right } = node;
  return isNodeOfType(right, "Literal") &&
    right.value === 0 &&
    isNodeOfType(left, "MemberExpression") &&
    !left.computed &&
    !left.optional &&
    isNodeOfType(left.property, "Identifier") &&
    left.property.name === "length" &&
    isNodeOfType(left.object, "Identifier")
    ? left.object
    : null;
};

const getStateBinding = (
  setter: SymbolDescriptor,
  componentBody: EsTreeNode,
  scopes: ScopeAnalysis,
) => {
  const declaration = setter.declarationNode;
  if (
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.id, "ArrayPattern") ||
    declaration.id.elements.length !== 2 ||
    declaration.id.elements[1] !== setter.bindingIdentifier ||
    declaration.parent?.parent !== componentBody ||
    getNamedReactCall(declaration.init, "useState", scopes)?.arguments.length !== 1
  ) {
    return null;
  }
  const state = declaration.id.elements[0];
  const symbol = isNodeOfType(state, "Identifier") ? scopes.symbolFor(state) : null;
  return symbol && isSymbolReadOnly(symbol) ? symbol : null;
};

const hasOnlyReads = (
  binding: SymbolDescriptor,
  allowed: ReadonlyArray<EsTreeNode>,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (binding.references.length !== allowed.length) return false;
  const allowedReads = new Set(allowed);
  return (
    binding.references.every(
      ({ flag, identifier }) => flag === "read" && allowedReads.has(identifier),
    ) && hasCompleteSymbolReferences(binding, program, scopes)
  );
};

const hasClosedEmptyProjection = (
  visible: SymbolDescriptor,
  list: SymbolDescriptor,
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const memo = getNamedReactCall(getDirectConstInitializer(visible), "useMemo", scopes);
  const body = getInlineBlock(memo?.arguments[0]);
  const deps = memo?.arguments[1];
  if (
    memo?.arguments.length !== 2 ||
    !body ||
    body.body.length !== 2 ||
    !isNodeOfType(deps, "ArrayExpression") ||
    !deps.elements.every((node) => isNodeOfType(node, "Identifier"))
  ) {
    return false;
  }
  const [guard, fallback] = body.body;
  if (!isNodeOfType(guard, "IfStatement") || guard.alternate) return false;
  const emptyReturn = getSingleStatement(guard.consequent);
  const lengthCheck = getZeroLengthReference(guard.test);
  const listDep = deps.elements.find(
    (node) => isNodeOfType(node, "Identifier") && scopes.symbolFor(node) === list,
  );
  if (
    !lengthCheck ||
    scopes.symbolFor(lengthCheck) !== list ||
    !listDep ||
    !isNodeOfType(emptyReturn, "ReturnStatement") ||
    !isEmptyArray(emptyReturn.argument) ||
    !isNodeOfType(fallback, "ReturnStatement") ||
    !isNodeOfType(fallback.argument, "CallExpression")
  ) {
    return false;
  }
  const method = fallback.argument.callee;
  return (
    isNodeOfType(method, "MemberExpression") &&
    !method.optional &&
    !method.computed &&
    isNodeOfType(method.property, "Identifier") &&
    method.property.name === "filter" &&
    isNodeOfType(method.object, "Identifier") &&
    scopes.symbolFor(method.object) === list &&
    hasOnlyReads(list, [lengthCheck, listDep, method.object], program, scopes)
  );
};

const getNonemptySelectionReferences = (test: EsTreeNode, selectedValue: EsTreeNode) => {
  if (!isNodeOfType(test, "UnaryExpression") || test.operator !== "!") return null;
  const call = test.argument;
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 1) {
    return null;
  }
  const method = call.callee;
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.computed ||
    method.optional ||
    !isNodeOfType(method.property, "Identifier") ||
    method.property.name !== "some" ||
    !isNodeOfType(method.object, "Identifier") ||
    !isNodeOfType(selectedValue, "MemberExpression") ||
    selectedValue.optional ||
    selectedValue.computed ||
    !isNodeOfType(selectedValue.property, "Identifier")
  ) {
    return null;
  }
  const index = selectedValue.object;
  if (
    !isNodeOfType(index, "MemberExpression") ||
    !index.computed ||
    index.optional ||
    !isNodeOfType(index.object, "Identifier") ||
    !isNodeOfType(index.property, "Literal") ||
    index.property.value !== 0
  ) {
    return null;
  }
  return [method.object, index.object];
};

export const hasClosedPairedEmptyReset = (
  writerNode: EsTreeNode,
  readerNode: EsTreeNode,
  componentBody: EsTreeNode,
  scalarSymbolId: number,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const writer = getNamedReactCall(writerNode, "useEffect", scopes);
  const reader = getNamedReactCall(readerNode, "useEffect", scopes);
  const writerStatement = writer?.parent;
  const readerStatement = reader?.parent;
  const writerDependencies = writer?.arguments[1];
  if (
    !writer ||
    !reader ||
    writer.arguments.length !== 2 ||
    reader.arguments.length !== 2 ||
    !isNodeOfType(writerStatement, "ExpressionStatement") ||
    writerStatement.parent !== componentBody ||
    !isNodeOfType(readerStatement, "ExpressionStatement") ||
    readerStatement.parent !== componentBody ||
    !isNodeOfType(componentBody, "BlockStatement") ||
    !isNodeOfType(writerDependencies, "ArrayExpression") ||
    writerDependencies.elements.length === 0 ||
    !writerDependencies.elements.every((dependency) => isNodeOfType(dependency, "Identifier"))
  ) {
    return false;
  }
  const readerOrder = componentBody.body.findIndex((statement) => statement === readerStatement);
  const writerOrder = componentBody.body.findIndex((statement) => statement === writerStatement);
  // A later passive reader can still select from the previous commit in this flush.
  if (readerOrder < 0 || writerOrder <= readerOrder) return false;

  const writes = getInlineBlock(writer.arguments[0]);
  const reads = getInlineBlock(reader.arguments[0]);
  const readerDeps = reader.arguments[1];
  if (
    !writes ||
    !reads ||
    writes.body.length !== 2 ||
    reads.body.length !== 2 ||
    !isNodeOfType(readerDeps, "ArrayExpression") ||
    readerDeps.elements.length !== 2
  ) {
    return false;
  }
  const setList = getSetterCall(writes.body[0]);
  const resetScalar = getSetterCall(writes.body[1]);
  if (
    !setList ||
    !resetScalar ||
    !isEmptyArray(setList.value) ||
    !isEmptyString(resetScalar.value)
  ) {
    return false;
  }
  const listSetter = scopes.symbolFor(setList.callee);
  const scalarSetter = scopes.symbolFor(resetScalar.callee);
  if (!listSetter || !scalarSetter) return false;
  const list = getStateBinding(listSetter, componentBody, scopes);
  const scalar = getStateBinding(scalarSetter, componentBody, scopes);
  if (!list || scalar?.id !== scalarSymbolId || list === scalar) return false;

  const [empty, nonempty] = reads.body;
  if (
    !isNodeOfType(empty, "IfStatement") ||
    empty.alternate ||
    !isNodeOfType(empty.consequent, "BlockStatement") ||
    empty.consequent.body.length !== 2 ||
    !isNodeOfType(nonempty, "IfStatement") ||
    nonempty.alternate
  ) {
    return false;
  }
  const [clearGuard, exit] = empty.consequent.body;
  if (
    !isNodeOfType(clearGuard, "IfStatement") ||
    clearGuard.alternate ||
    !isNodeOfType(clearGuard.test, "Identifier") ||
    scopes.symbolFor(clearGuard.test) !== scalar ||
    !isNodeOfType(exit, "ReturnStatement") ||
    exit.argument
  ) {
    return false;
  }
  const clear = getSetterCall(getSingleStatement(clearGuard.consequent));
  const select = getSetterCall(getSingleStatement(nonempty.consequent));
  const lengthCheck = getZeroLengthReference(empty.test);
  if (!clear || !isEmptyString(clear.value) || !select || !lengthCheck) return false;
  const visible = scopes.symbolFor(lengthCheck);
  const visibleDep = readerDeps.elements.find(
    (node) => isNodeOfType(node, "Identifier") && scopes.symbolFor(node) === visible,
  );
  const refersToScalar = readerDeps.elements.some(
    (node) => isNodeOfType(node, "Identifier") && scopes.symbolFor(node) === scalar,
  );
  const nonemptyReferences = getNonemptySelectionReferences(nonempty.test, select.value);
  if (!visible || !visibleDep || !refersToScalar || !nonemptyReferences) return false;
  const program = scopes.rootScope.node;
  const component = findEnclosingFunction(reader);
  return (
    visible !== list &&
    visible !== scalar &&
    component !== null &&
    component !== undefined &&
    scopes.symbolFor(clear.callee) === scalarSetter &&
    scopes.symbolFor(select.callee) === scalarSetter &&
    nonemptyReferences.every((reference) => scopes.symbolFor(reference) === visible) &&
    hasOnlyReads(visible, [lengthCheck, visibleDep, ...nonemptyReferences], program, scopes) &&
    hasOnlyReads(listSetter, [setList.callee], program, scopes) &&
    hasOnlyReads(
      scalarSetter,
      [resetScalar.callee, clear.callee, select.callee],
      program,
      scopes,
    ) &&
    hasClosedEmptyProjection(visible, list, program, scopes) &&
    hasPrivateReactDomRenderProps(component, scopes) &&
    hasStockBatchedReactDomClient(context.filename)
  );
};
