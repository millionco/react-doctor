import { collectPatternNames } from "../../../utils/collect-pattern-names.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getImportDeclarationForSymbol } from "../../../utils/get-import-declaration-for-symbol.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { hasConfiguredReactImportOverride } from "../../../utils/has-configured-react-import-override.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { walkAst } from "../../../utils/walk-ast.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { resolveEventListenerCapture } from "./resolve-event-listener-capture.js";

const DYNAMIC_DOCUMENT_REFERENCE_NAMES = new Set([
  "Document",
  "EventTarget",
  "Function",
  "HTMLDocument",
  "Node",
  "Window",
  "XMLDocument",
  "eval",
  "event",
  "global",
  "globalThis",
  "self",
  "window",
]);

const DOCUMENT_ACCESSOR_NAMES = new Set(["contentDocument", "defaultView", "ownerDocument"]);

const readStatementCall = (statement: EsTreeNode | null | undefined) => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const expression = stripParenExpression(statement.expression);
  return isNodeOfType(expression, "CallExpression") && !expression.optional ? expression : null;
};

const isDirectEffectDeclaration = (
  declaration: EsTreeNode,
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  before: EsTreeNode,
): boolean =>
  isNodeOfType(declaration, "VariableDeclarator") &&
  isNodeOfType(declaration.parent, "VariableDeclaration") &&
  declaration.parent.parent === effectBody &&
  declaration.range[0] < before.range[0];

const readStaticListenerCapture = (
  call: EsTreeNodeOfType<"CallExpression">,
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  scheduler: EsTreeNode,
  context: RuleContext,
): boolean | null => {
  if (call.arguments.length < 2 || call.arguments.length > 3) return null;
  const options = call.arguments[2];
  if (!options) return resolveEventListenerCapture(options);
  const value = stripParenExpression(options);
  if (isNodeOfType(value, "Literal")) return resolveEventListenerCapture(value);
  if (!isNodeOfType(value, "Identifier")) return null;

  const symbol = context.scopes.symbolFor(value);
  const initializer = symbol && getDirectConstInitializer(symbol);
  if (
    !symbol ||
    !initializer ||
    !isDirectEffectDeclaration(symbol.declarationNode, effectBody, scheduler) ||
    !symbol.references.every(({ flag }) => flag === "read")
  ) {
    return null;
  }
  const literal = stripParenExpression(initializer);
  return isNodeOfType(literal, "Literal") ? resolveEventListenerCapture(literal) : null;
};

const isNativeGlobalIdentifier = (
  expression: EsTreeNode,
  name: string,
  context: RuleContext,
): boolean =>
  isNodeOfType(expression, "Identifier") &&
  expression.name === name &&
  context.scopes.isGlobalReference(expression) &&
  isProvenUnmodifiedGlobalNamespaceReference(expression, name, context.scopes, undefined, true);

const hasGlobalTimerPatternWrite = (node: EsTreeNode, context: RuleContext): boolean => {
  if (
    !isNodeOfType(node, "AssignmentExpression") &&
    !isNodeOfType(node, "ForOfStatement") &&
    !isNodeOfType(node, "ForInStatement")
  )
    return false;
  const target = stripParenExpression(node.left);
  if (
    !isNodeOfType(target, "Identifier") &&
    !isNodeOfType(target, "ArrayPattern") &&
    !isNodeOfType(target, "ObjectPattern")
  )
    return false;
  const names = new Set<string>();
  collectPatternNames(target, names, stripParenExpression);
  let scope = context.scopes.scopeFor(target);
  while (names.has("setTimeout") || names.has("clearTimeout")) {
    if (scope.symbolsByName.has("setTimeout")) names.delete("setTimeout");
    if (scope.symbolsByName.has("clearTimeout")) names.delete("clearTimeout");
    if (!scope.parent) return names.has("setTimeout") || names.has("clearTimeout");
    scope = scope.parent;
  }
  return false;
};

const hasClosedDocumentReferences = (
  documentReferences: readonly EsTreeNode[],
  context: RuleContext,
): boolean => {
  let isClosed = true;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (!isClosed) return false;
    if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
      const keyName = getStaticPropertyKeyName(node, { allowComputedString: true });
      if (keyName === null || DOCUMENT_ACCESSOR_NAMES.has(keyName)) {
        isClosed = false;
        return false;
      }
    }
    if (
      isNodeOfType(node, "ThisExpression") ||
      isNodeOfType(node, "WithStatement") ||
      hasGlobalTimerPatternWrite(node, context) ||
      (isNodeOfType(node, "MemberExpression") &&
        DOCUMENT_ACCESSOR_NAMES.has(getStaticPropertyName(node) ?? "")) ||
      (isNodeOfType(node, "Identifier") &&
        context.scopes.isGlobalReference(node) &&
        (DYNAMIC_DOCUMENT_REFERENCE_NAMES.has(node.name) ||
          (node.name === "document" && !documentReferences.includes(node))))
    ) {
      isClosed = false;
      return false;
    }
  });
  return isClosed;
};

const isPairedNativeReceiver = (
  target: EsTreeNode,
  releaseTarget: EsTreeNode,
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  scheduler: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (isNativeGlobalIdentifier(target, "document", context)) {
    return (
      isNativeGlobalIdentifier(releaseTarget, "document", context) &&
      hasClosedDocumentReferences([target, releaseTarget], context)
    );
  }
  if (!isNodeOfType(target, "Identifier") || !isNodeOfType(releaseTarget, "Identifier")) {
    return false;
  }
  const symbol = context.scopes.symbolFor(target);
  if (
    !symbol ||
    context.scopes.symbolFor(releaseTarget) !== symbol ||
    !isDirectEffectDeclaration(symbol.declarationNode, effectBody, scheduler)
  ) {
    return false;
  }
  const initializer = getDirectConstInitializer(symbol);
  if (!initializer) return false;
  const document = stripParenExpression(initializer);
  return (
    isNativeGlobalIdentifier(document, "document", context) &&
    symbol.references.length === 2 &&
    symbol.references.every(
      ({ identifier, flag }) =>
        flag === "read" && (identifier === target || identifier === releaseTarget),
    ) &&
    hasClosedDocumentReferences([document], context)
  );
};

const readGuardedListenerRelease = (
  releaseGuard: EsTreeNode,
  activationStatement: EsTreeNode,
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  scheduler: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
) => {
  if (!isNodeOfType(releaseGuard, "IfStatement") || releaseGuard.alternate) return null;
  const activation = isNodeOfType(activationStatement, "ExpressionStatement")
    ? stripParenExpression(activationStatement.expression)
    : null;
  const guard = stripParenExpression(releaseGuard.test);
  if (
    !isNodeOfType(activation, "AssignmentExpression") ||
    activation.operator !== "=" ||
    !isNodeOfType(activation.left, "Identifier") ||
    !isNodeOfType(activation.right, "Literal") ||
    activation.right.value !== true ||
    !isNodeOfType(guard, "Identifier")
  ) {
    return null;
  }
  const flag = context.scopes.symbolFor(guard);
  if (
    flag?.kind !== "let" ||
    context.scopes.symbolFor(activation.left) !== flag ||
    !isDirectEffectDeclaration(flag.declarationNode, effectBody, scheduler) ||
    !isNodeOfType(flag.initializer, "Literal") ||
    flag.initializer.value !== false ||
    flag.references.length !== 2 ||
    !flag.references.some(
      ({ identifier, flag }) => identifier === activation.left && flag === "write",
    ) ||
    !flag.references.some(({ identifier, flag }) => identifier === guard && flag === "read")
  ) {
    return null;
  }
  const releaseBranch = releaseGuard.consequent;
  return readStatementCall(
    isNodeOfType(releaseBranch, "BlockStatement") && releaseBranch.body.length === 1
      ? releaseBranch.body[0]
      : releaseBranch,
  );
};

const hasResourceDisposalBefore = (
  block: EsTreeNodeOfType<"BlockStatement">,
  before: EsTreeNode,
  context: RuleContext,
): boolean =>
  block.body.some((statement) => {
    if (statement.range[0] >= before.range[0] || !isNodeOfType(statement, "VariableDeclaration"))
      return false;
    if (statement.kind === "await using") return true;
    if (statement.kind !== "using") return false;
    return statement.declarations.some(({ init }) => {
      const value = init ? stripParenExpression(init) : null;
      return !(
        (isNodeOfType(value, "Literal") && value.raw === "null") ||
        (isNodeOfType(value, "Identifier") &&
          value.name === "undefined" &&
          context.scopes.isGlobalReference(value)) ||
        (isNodeOfType(value, "UnaryExpression") && value.operator === "void")
      );
    });
  });

const isNamedReactEffect = (
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  context: RuleContext,
): boolean => {
  const callback = findEnclosingFunction(effectBody);
  if (!callback) return false;
  const expression = findTransparentExpressionRoot(callback);
  const call = expression.parent;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments[0] !== expression ||
    !isNodeOfType(call.callee, "Identifier")
  )
    return false;
  const binding = context.scopes.symbolFor(call.callee);
  const specifier = binding?.declarationNode;
  if (!binding || !isNodeOfType(specifier, "ImportSpecifier") || specifier.importKind === "type")
    return false;
  const imported = getImportDeclarationForSymbol(binding);
  const name = getImportedName(specifier);
  return (
    imported?.source.value === "react" &&
    imported.importKind !== "type" &&
    (name === "useEffect" || name === "useLayoutEffect" || name === "useInsertionEffect") &&
    !hasConfiguredReactImportOverride(context.filename, "react")
  );
};

export const hasCleanedUpTimeoutListener = (
  effectBody: EsTreeNodeOfType<"BlockStatement">,
  registration: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const registrationCallee = stripParenExpression(registration.callee);
  const registrationExpression = findTransparentExpressionRoot(registration);
  const timerCallback = findEnclosingFunction(registration);
  if (
    registration.optional ||
    !isNodeOfType(registrationCallee, "MemberExpression") ||
    registrationCallee.optional ||
    getStaticPropertyName(registrationCallee) !== "addEventListener" ||
    !isFunctionLike(timerCallback) ||
    timerCallback.async ||
    timerCallback.generator ||
    timerCallback.params.length !== 0
  ) {
    return false;
  }
  const timerBody = timerCallback.body;
  let activationStatement: EsTreeNode | null = null;
  if (isNodeOfType(timerBody, "BlockStatement")) {
    const statements = timerBody.body;
    if (
      (statements.length !== 1 && statements.length !== 2) ||
      readStatementCall(statements.at(-1)) !== registration
    ) {
      return false;
    }
    if (statements.length === 2) activationStatement = statements[0];
  } else if (timerBody !== registrationExpression) {
    return false;
  }

  const timerExpression = findTransparentExpressionRoot(timerCallback);
  const scheduler = timerExpression.parent;
  if (
    !isNodeOfType(scheduler, "CallExpression") ||
    scheduler.optional ||
    scheduler.arguments.length !== 2 ||
    scheduler.arguments[0] !== timerExpression ||
    !isNativeGlobalIdentifier(stripParenExpression(scheduler.callee), "setTimeout", context) ||
    !isNodeOfType(scheduler.arguments[1], "Literal") ||
    typeof scheduler.arguments[1].value !== "number"
  ) {
    return false;
  }
  const timerDeclarator = findTransparentExpressionRoot(scheduler).parent;
  const timerDeclaration = timerDeclarator?.parent;
  if (
    !isNodeOfType(timerDeclarator, "VariableDeclarator") ||
    !isNodeOfType(timerDeclarator.id, "Identifier") ||
    !isNodeOfType(timerDeclaration, "VariableDeclaration") ||
    timerDeclaration.kind !== "const" ||
    timerDeclaration.declarations.length !== 1 ||
    !isNodeOfType(timerDeclaration.parent, "BlockStatement")
  ) {
    return false;
  }
  const setupBlock = timerDeclaration.parent;
  const branch = setupBlock === effectBody ? null : setupBlock.parent;
  if (setupBlock !== effectBody) {
    if (
      !isNodeOfType(branch, "IfStatement") ||
      branch.parent !== effectBody ||
      branch.consequent !== setupBlock ||
      branch.alternate
    )
      return false;
    const condition = stripParenExpression(branch.test);
    if (
      !isNodeOfType(condition, "Identifier") ||
      !context.scopes.symbolFor(condition) ||
      hasResourceDisposalBefore(effectBody, branch, context) ||
      !isNamedReactEffect(effectBody, context)
    )
      return false;
  }
  if (hasResourceDisposalBefore(setupBlock, timerDeclaration, context)) return false;
  const declarationIndex = setupBlock.body.findIndex((statement) => statement === timerDeclaration);
  if (declarationIndex < 0) return false;
  const cleanupReturn = setupBlock.body[declarationIndex + 1];
  const capture = readStaticListenerCapture(registration, setupBlock, scheduler, context);
  if (capture === null) return false;
  const cleanup =
    isNodeOfType(cleanupReturn, "ReturnStatement") && cleanupReturn.argument
      ? stripParenExpression(cleanupReturn.argument)
      : null;
  if (
    !isFunctionLike(cleanup) ||
    cleanup.async ||
    cleanup.generator ||
    cleanup.params.length !== 0 ||
    !isNodeOfType(cleanup.body, "BlockStatement") ||
    cleanup.body.body.length !== 2
  ) {
    return false;
  }
  const [cancelStatement, releaseStatement] = cleanup.body.body;
  const cancel = readStatementCall(cancelStatement);
  const timerSymbol = context.scopes.symbolFor(timerDeclarator.id);
  if (
    !cancel ||
    cancel.arguments.length !== 1 ||
    !isNativeGlobalIdentifier(stripParenExpression(cancel.callee), "clearTimeout", context) ||
    !timerSymbol ||
    context.scopes.symbolFor(stripParenExpression(cancel.arguments[0])) !== timerSymbol ||
    timerSymbol.references.length !== 1 ||
    timerSymbol.references[0].flag !== "read"
  ) {
    return false;
  }
  const release = activationStatement
    ? readGuardedListenerRelease(
        releaseStatement,
        activationStatement,
        setupBlock,
        scheduler,
        context,
      )
    : readStatementCall(releaseStatement);
  const releaseCallee = release ? stripParenExpression(release.callee) : null;
  if (
    !release ||
    readStaticListenerCapture(release, setupBlock, scheduler, context) !== capture ||
    !isNodeOfType(releaseCallee, "MemberExpression") ||
    releaseCallee.optional ||
    getStaticPropertyName(releaseCallee) !== "removeEventListener"
  ) {
    return false;
  }
  const event = stripParenExpression(registration.arguments[0]);
  const releasedEvent = stripParenExpression(release.arguments[0]);
  const handler = stripParenExpression(registration.arguments[1]);
  const releasedHandler = stripParenExpression(release.arguments[1]);
  if (
    !isNodeOfType(event, "Literal") ||
    typeof event.value !== "string" ||
    !isNodeOfType(releasedEvent, "Literal") ||
    releasedEvent.value !== event.value ||
    !isNodeOfType(handler, "Identifier") ||
    !isNodeOfType(releasedHandler, "Identifier")
  ) {
    return false;
  }
  const handlerSymbol = context.scopes.symbolFor(handler);
  const handlerInitializer = handlerSymbol && getDirectConstInitializer(handlerSymbol);
  return Boolean(
    handlerSymbol &&
    context.scopes.symbolFor(releasedHandler) === handlerSymbol &&
    isDirectEffectDeclaration(handlerSymbol.declarationNode, setupBlock, scheduler) &&
    isNodeOfType(handlerInitializer, "ArrowFunctionExpression") &&
    handlerInitializer.params.length === 0 &&
    handlerSymbol.references.length === 2 &&
    handlerSymbol.references.every(
      ({ identifier, flag }) =>
        flag === "read" && (identifier === handler || identifier === releasedHandler),
    ) &&
    isPairedNativeReceiver(
      stripParenExpression(registrationCallee.object),
      stripParenExpression(releaseCallee.object),
      setupBlock,
      scheduler,
      context,
    ),
  );
};
