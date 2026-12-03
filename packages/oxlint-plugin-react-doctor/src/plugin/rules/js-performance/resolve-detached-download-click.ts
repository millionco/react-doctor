import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../utils/is-proven-unmodified-global-namespace-reference.js";

const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";

const directStatementExpression = (statement: EsTreeNode | undefined): EsTreeNode | undefined =>
  isNodeOfType(statement, "ExpressionStatement") ? statement.expression : undefined;

const readDirectMemberCall = (expression: EsTreeNode | undefined, method: string) => {
  if (
    !isNodeOfType(expression, "CallExpression") ||
    expression.optional ||
    !isNodeOfType(expression.callee, "MemberExpression") ||
    expression.callee.optional ||
    expression.callee.computed ||
    getStaticPropertyName(expression.callee) !== method ||
    !isNodeOfType(expression.callee.object, "Identifier")
  ) {
    return null;
  }
  return { call: expression, receiver: expression.callee.object };
};

const readClickListener = (call: EsTreeNodeOfType<"CallExpression">) => {
  const [eventName, listener, capture] = call.arguments;
  return isNodeOfType(eventName, "Literal") &&
    eventName.value === "click" &&
    isNodeOfType(listener, "Identifier") &&
    (call.arguments.length === 2 ||
      (call.arguments.length === 3 && isNodeOfType(capture, "Literal") && capture.value === false))
    ? listener
    : null;
};

const readDirectPropertyWrite = (statement: EsTreeNode | undefined, property: string) => {
  const expression = directStatementExpression(statement);
  if (
    !isNodeOfType(expression, "AssignmentExpression") ||
    expression.operator !== "=" ||
    !isNodeOfType(expression.left, "MemberExpression") ||
    expression.left.computed ||
    getStaticPropertyName(expression.left) !== property ||
    !isNodeOfType(expression.left.object, "Identifier")
  ) {
    return null;
  }
  return { receiver: expression.left.object, value: expression.right };
};

const hasOnlyExpectedReads = (
  symbol: SymbolDescriptor,
  expected: ReadonlySet<EsTreeNode>,
  scopes: ScopeAnalysis,
): boolean =>
  hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes) &&
  symbol.references.length === expected.size &&
  symbol.references.every(({ flag, identifier }) => flag === "read" && expected.has(identifier));

export const resolveDetachedDownloadClick = (
  createCall: EsTreeNodeOfType<"CallExpression">,
  schedulerCall: EsTreeNodeOfType<"CallExpression">,
  revokeCall: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const url = createCall.parent;
  const urlStatement = url?.parent;
  const block = urlStatement?.parent;
  const owner = findEnclosingFunction(createCall);
  if (
    !isNodeOfType(url, "VariableDeclarator") ||
    url.init !== createCall ||
    !isNodeOfType(url.id, "Identifier") ||
    !isNodeOfType(urlStatement, "VariableDeclaration") ||
    urlStatement.kind !== "const" ||
    urlStatement.declarations.length !== 1 ||
    !isNodeOfType(block, "BlockStatement") ||
    !isNodeOfType(owner, "FunctionDeclaration") ||
    owner.body !== block ||
    owner.async ||
    owner.generator ||
    owner.params.length !== 1 ||
    !isNodeOfType(owner.params[0], "Identifier") ||
    !Object.is(block.body[1], urlStatement) ||
    (block.body.length !== 6 && block.body.length !== 7)
  ) {
    return null;
  }

  const create = readDirectMemberCall(createCall, "createObjectURL");
  const [blob] = createCall.arguments;
  const parameter = scopes.symbolFor(owner.params[0]);
  if (
    !create ||
    create.receiver.name !== "URL" ||
    createCall.arguments.length !== 1 ||
    !isNodeOfType(blob, "Identifier") ||
    !parameter ||
    scopes.symbolFor(blob) !== parameter
  ) {
    return null;
  }

  // A closed module and setup leave no execution path for other registrations,
  // prototype writes, or arbitrary callbacks before the click.
  const module = scopes.rootScope.node;
  const exported = owner.parent;
  if (
    !isNodeOfType(module, "Program") ||
    module.body.length !== 1 ||
    !isNodeOfType(exported, "ExportNamedDeclaration") ||
    module.body[0] !== exported ||
    exported.declaration !== owner
  ) {
    return null;
  }

  // Acquire the native anchor first. A missing browser document can otherwise
  // throw after creation of an object URL in runtimes that implement that API.
  const [anchorStatement, , hrefStatement, ...rest] = block.body;
  if (
    !isNodeOfType(anchorStatement, "VariableDeclaration") ||
    anchorStatement.kind !== "const" ||
    anchorStatement.declarations.length !== 1
  ) {
    return null;
  }
  const [anchor] = anchorStatement.declarations;
  const allocation = readDirectMemberCall(anchor.init ?? undefined, "createElementNS");
  if (
    !isNodeOfType(anchor.id, "Identifier") ||
    !allocation ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      allocation.receiver,
      "document",
      scopes,
      "createElementNS",
      true,
    ) ||
    allocation.call.arguments.length !== 2 ||
    !isNodeOfType(allocation.call.arguments[0], "Literal") ||
    allocation.call.arguments[0].value !== HTML_NAMESPACE ||
    !isNodeOfType(allocation.call.arguments[1], "Literal") ||
    allocation.call.arguments[1].value !== "a"
  ) {
    return null;
  }

  const hasDownload = rest.length === 4;
  const href = readDirectPropertyWrite(hrefStatement, "href");
  const download = hasDownload ? readDirectPropertyWrite(rest[0], "download") : null;
  const [handler, addStatement, clickStatement] = hasDownload ? rest.slice(1) : rest;
  const add = readDirectMemberCall(directStatementExpression(addStatement), "addEventListener");
  const click = readDirectMemberCall(directStatementExpression(clickStatement), "click");
  const urlSymbol = scopes.symbolFor(url.id);
  const anchorSymbol = scopes.symbolFor(anchor.id);
  if (
    !urlSymbol ||
    !anchorSymbol ||
    !href ||
    !isNodeOfType(href.value, "Identifier") ||
    scopes.symbolFor(href.value) !== urlSymbol ||
    (hasDownload &&
      (!download ||
        !isNodeOfType(download.value, "Literal") ||
        typeof download.value.value !== "string")) ||
    !isNodeOfType(handler, "FunctionDeclaration") ||
    !handler.id ||
    handler.async ||
    handler.generator ||
    handler.params.length !== 0 ||
    handler.body.body.length !== 1 ||
    directStatementExpression(handler.body.body[0]) !== schedulerCall ||
    schedulerCall.optional ||
    !isNodeOfType(schedulerCall.callee, "Identifier") ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      schedulerCall.callee,
      "setTimeout",
      scopes,
      undefined,
      true,
    ) ||
    schedulerCall.arguments.length !== 2 ||
    !isNodeOfType(schedulerCall.arguments[1], "Literal") ||
    typeof schedulerCall.arguments[1].value !== "number" ||
    !Number.isFinite(schedulerCall.arguments[1].value) ||
    !add ||
    !click ||
    click.call.arguments.length !== 0
  ) {
    return null;
  }

  const timer = schedulerCall.arguments[0];
  const addedListener = readClickListener(add.call);
  const handlerSymbol = scopes.symbolFor(handler.id);
  if (
    !addedListener ||
    !handlerSymbol ||
    scopes.symbolFor(addedListener) !== handlerSymbol ||
    !isNodeOfType(timer, "ArrowFunctionExpression") ||
    timer.async ||
    timer.params.length !== 0 ||
    !isNodeOfType(timer.body, "BlockStatement") ||
    timer.body.body.length > 2 ||
    directStatementExpression(timer.body.body[0]) !== revokeCall ||
    revokeCall.optional ||
    !isNodeOfType(revokeCall.arguments[0], "Identifier") ||
    revokeCall.arguments.length !== 1 ||
    scopes.symbolFor(revokeCall.arguments[0]) !== urlSymbol
  ) {
    return null;
  }
  const receiverReads = new Set<EsTreeNode>([href.receiver, add.receiver, click.receiver]);
  const listenerReads = new Set<EsTreeNode>([addedListener]);
  const removalStatement = timer.body.body[1];
  if (removalStatement) {
    const remove = readDirectMemberCall(
      directStatementExpression(removalStatement),
      "removeEventListener",
    );
    const removedListener = remove ? readClickListener(remove.call) : null;
    if (!remove || !removedListener || scopes.symbolFor(removedListener) !== handlerSymbol) {
      return null;
    }
    receiverReads.add(remove.receiver);
    listenerReads.add(removedListener);
  }
  if (download) receiverReads.add(download.receiver);
  if (
    [...receiverReads].some((identifier) => scopes.symbolFor(identifier) !== anchorSymbol) ||
    !hasOnlyExpectedReads(anchorSymbol, receiverReads, scopes) ||
    !hasOnlyExpectedReads(urlSymbol, new Set([href.value, revokeCall.arguments[0]]), scopes) ||
    !hasOnlyExpectedReads(handlerSymbol, listenerReads, scopes)
  ) {
    return null;
  }
  return click.call;
};
