import type { SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { hasClosedPairOfSetListenerMethods } from "../../../utils/has-closed-local-callable-listener-registration.js";
import { getClassBindingSymbol } from "../../../utils/get-class-binding-symbol.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasClosedReactValueImports } from "../../../utils/has-closed-react-value-imports.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasConfiguredReactHookOverride } from "../../../utils/has-configured-react-import-override.js";
import { isDirectNamedReactApiCall } from "../../../utils/is-direct-named-react-api-call.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isKeyedDraftTypeReference } from "../../../utils/is-keyed-draft-type-reference.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { someAst } from "../../../utils/some-ast.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { stripThisParameter } from "../../../utils/strip-this-parameter.js";

const REACT_CLEANUP_EFFECTS = new Set(["useEffect", "useLayoutEffect"]);
const UNSAFE_MEMBER_NAMES = new Set(["constructor", "__proto__", "prototype"]);

const readOwnerInitializer = (
  declarator: EsTreeNodeOfType<"VariableDeclarator">,
  binding: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const initializer = declarator.init && stripParenExpression(declarator.init);
  if (!initializer) return null;
  if (declarator.id === binding) return initializer;
  if (
    !isNodeOfType(declarator.id, "ArrayPattern") ||
    declarator.id.elements.length !== 1 ||
    declarator.id.elements[0] !== binding ||
    !isNodeOfType(initializer, "CallExpression") ||
    initializer.optional ||
    initializer.arguments.length !== 1 ||
    !isDirectNamedReactApiCall(initializer, "useState", context.scopes)
  ) {
    return null;
  }
  const factory = stripParenExpression(initializer.arguments[0]);
  if (!isFunctionLike(factory) || factory.async || factory.generator || factory.params.length) {
    return null;
  }
  const result = getSingleReturnExpression(factory);
  return result ? stripParenExpression(result) : null;
};

const isPassiveConstructorValue = (value: EsTreeNode, context: RuleContext): boolean => {
  const expression = stripParenExpression(value);
  if (isNodeOfType(expression, "Literal")) return true;
  if (isNodeOfType(expression, "Identifier")) {
    return context.scopes.symbolFor(expression)?.kind === "parameter";
  }
  return (
    isNodeOfType(expression, "ObjectExpression") &&
    expression.properties.every(
      (property) =>
        isNodeOfType(property, "Property") &&
        property.kind === "init" &&
        !property.computed &&
        getStaticPropertyKeyName(property) !== "__proto__" &&
        isPassiveConstructorValue(property.value, context),
    )
  );
};

const isOwnFieldInitialization = (
  statement: EsTreeNode,
  fields: ReadonlySet<string>,
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return false;
  const assignment = statement.expression;
  if (!isNodeOfType(assignment, "AssignmentExpression") || assignment.operator !== "=") {
    return false;
  }
  const member = assignment.left;
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.computed ||
    !isNodeOfType(member.object, "ThisExpression")
  ) {
    return false;
  }
  const name = getStaticPropertyKeyName(member);
  return name !== null && fields.has(name) && isPassiveConstructorValue(assignment.right, context);
};

const readOwnField = (expression: EsTreeNode): string | null => {
  const member = stripParenExpression(expression);
  return isNodeOfType(member, "MemberExpression") &&
    !member.computed &&
    !member.optional &&
    isNodeOfType(member.object, "ThisExpression")
    ? getStaticPropertyKeyName(member)
    : null;
};

const readListenerPair = (
  statement: EsTreeNode,
  verb: "on" | "off",
  receiver: SymbolDescriptor,
  handlers: ReadonlySet<SymbolDescriptor>,
  context: RuleContext,
): string | null => {
  const call = isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : statement;
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 2) {
    return null;
  }
  const [event, listener] = call.arguments;
  const method = stripParenExpression(call.callee);
  if (
    !isNodeOfType(method, "MemberExpression") ||
    method.optional ||
    method.computed ||
    getStaticPropertyKeyName(method) !== verb ||
    context.scopes.symbolFor(method.object) !== receiver ||
    !isNodeOfType(event, "Literal") ||
    typeof event.value !== "string" ||
    !isNodeOfType(listener, "Identifier")
  ) {
    return null;
  }
  const handler = context.scopes.symbolFor(listener);
  return handler && handlers.has(handler) ? JSON.stringify([event.value, handler.id]) : null;
};

const methodReturnsExactListenerDisposer = (
  method: EsTreeNodeOfType<"FunctionExpression">,
  fields: ReadonlySet<string>,
  context: RuleContext,
): boolean => {
  const parameters = stripThisParameter(method.params);
  const [parameter] = parameters;
  const [store, guard, emptyReturn] = method.body.body;
  if (
    parameters.length !== 1 ||
    !isNodeOfType(parameter, "Identifier") ||
    method.body.body.length !== 3 ||
    !isNodeOfType(store, "ExpressionStatement") ||
    !isNodeOfType(store.expression, "AssignmentExpression") ||
    store.expression.operator !== "=" ||
    !isNodeOfType(store.expression.right, "Identifier") ||
    context.scopes.symbolFor(store.expression.right) !== context.scopes.symbolFor(parameter) ||
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate ||
    !isNodeOfType(guard.consequent, "BlockStatement") ||
    !isNodeOfType(emptyReturn, "ReturnStatement")
  ) {
    return false;
  }
  const emptyValue = emptyReturn.argument;
  if (
    emptyValue &&
    (!isNodeOfType(emptyValue, "Identifier") ||
      emptyValue.name !== "undefined" ||
      !context.scopes.isGlobalReference(emptyValue))
  ) {
    return false;
  }
  const field = readOwnField(store.expression.left);
  if (!field || !fields.has(field) || readOwnField(guard.test) !== field) return false;
  const block = guard.consequent;
  const [capture] = block.body;
  const returned = block.body.at(-1);
  if (
    !isNodeOfType(capture, "VariableDeclaration") ||
    capture.kind !== "const" ||
    capture.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  ) {
    return false;
  }
  const [alias] = capture.declarations;
  if (!isNodeOfType(alias.id, "Identifier") || !alias.init || readOwnField(alias.init) !== field) {
    return false;
  }
  const receiver = context.scopes.symbolFor(alias.id);
  const disposer = stripParenExpression(returned.argument);
  if (
    !receiver ||
    !isFunctionLike(disposer) ||
    disposer.async ||
    disposer.generator ||
    disposer.params.length
  ) {
    return false;
  }
  const handlers = new Set<SymbolDescriptor>();
  let bodyIndex = 1;
  while (bodyIndex < block.body.length - 1) {
    const statement = block.body[bodyIndex];
    if (!isNodeOfType(statement, "VariableDeclaration")) break;
    if (statement.declarations.length !== 1) return false;
    const [declaration] = statement.declarations;
    if (!isNodeOfType(declaration.id, "Identifier")) return false;
    if (statement.kind === "const" && declaration.init && isFunctionLike(declaration.init)) {
      const handler = context.scopes.symbolFor(declaration.id);
      if (!handler) return false;
      handlers.add(handler);
    } else if (statement.kind !== "let" || declaration.init) {
      return false;
    }
    bodyIndex++;
  }
  const registrations = block.body.slice(bodyIndex, -1);
  const releases = isNodeOfType(disposer.body, "BlockStatement")
    ? disposer.body.body
    : [disposer.body];
  if (registrations.length === 0 || registrations.length !== releases.length) return false;
  const pending = new Map<string, number>();
  for (const registration of registrations) {
    const pair = readListenerPair(registration, "on", receiver, handlers, context);
    if (!pair) return false;
    pending.set(pair, (pending.get(pair) ?? 0) + 1);
  }
  for (const release of releases) {
    const pair = readListenerPair(release, "off", receiver, handlers, context);
    const count = pair ? pending.get(pair) : undefined;
    if (!pair || count === undefined) return false;
    if (count === 1) pending.delete(pair);
    else pending.set(pair, count - 1);
  }
  return pending.size === 0;
};

const hasClosedWatchRuntime = (context: RuleContext): boolean => {
  const { scopes } = context;
  if (!hasClosedReactValueImports(scopes)) return false;
  return !someAst(scopes.rootScope.node, (node) => {
    if (isKeyedDraftTypeReference(node)) return false;
    if (isNodeOfType(node, "TSDeclareFunction")) return true;
    if (
      (isNodeOfType(node, "VariableDeclaration") ||
        isNodeOfType(node, "ClassDeclaration") ||
        isNodeOfType(node, "TSEnumDeclaration") ||
        isNodeOfType(node, "TSModuleDeclaration")) &&
      node.declare
    ) {
      return true;
    }
    if (isNodeOfType(node, "Identifier") && scopes.isGlobalReference(node)) {
      if (node.name === "Set" || node.name === "undefined") return false;
      const parent = node.parent;
      return !(
        node.name === "window" &&
        isNodeOfType(parent, "UnaryExpression") &&
        parent.operator === "typeof" &&
        parent.argument === node
      );
    }
    if (!isNodeOfType(node, "Property") && !isNodeOfType(node, "MemberExpression")) return false;
    const key = getStaticPropertyKeyName(node, {
      allowComputedString: true,
      stringifyNonStringLiterals: true,
    });
    return (
      (node.computed && key === null) ||
      (key !== null && UNSAFE_MEMBER_NAMES.has(key)) ||
      key === "__lookupGetter__" ||
      key === "__lookupSetter__"
    );
  });
};

export const resolveClosedLocalWatchMethod = (
  callback: EsTreeNode,
  watchCall: EsTreeNode,
  context: RuleContext,
): EsTreeNodeOfType<"FunctionExpression"> | null => {
  const returned = getSingleReturnExpression(callback);
  if (
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    callback.params.length ||
    !returned ||
    stripParenExpression(returned) !== watchCall ||
    !isNodeOfType(watchCall, "CallExpression") ||
    watchCall.optional ||
    watchCall.arguments.length !== 1 ||
    !isNodeOfType(watchCall.arguments[0], "Identifier") ||
    !isNodeOfType(watchCall.callee, "MemberExpression") ||
    watchCall.callee.computed ||
    watchCall.callee.optional ||
    getStaticPropertyKeyName(watchCall.callee) !== "watch" ||
    !isNodeOfType(watchCall.callee.object, "Identifier") ||
    !context.filename
  ) {
    return null;
  }
  const { scopes } = context;
  const ownerReference = watchCall.callee.object;
  const sourceReference = watchCall.arguments[0];
  const owner = scopes.symbolFor(ownerReference);
  if (
    !owner ||
    owner.kind !== "const" ||
    !isNodeOfType(owner.declarationNode, "VariableDeclarator") ||
    !hasCompleteSymbolReferences(owner, scopes.rootScope.node, scopes)
  ) {
    return null;
  }
  const effect = callback.parent;
  if (
    !isNodeOfType(effect, "CallExpression") ||
    effect.optional ||
    effect.arguments[0] !== callback ||
    !isReactApiCall(effect, REACT_CLEANUP_EFFECTS, scopes, {
      resolveConditionalAliases: true,
      resolveNamedAliases: true,
    })
  ) {
    return null;
  }
  const dependencies = effect.arguments[1];
  const source = scopes.symbolFor(sourceReference);
  const containingFunction = findEnclosingFunction(callback);
  const isDependencyRead = (read: EsTreeNode): boolean =>
    isNodeOfType(dependencies, "ArrayExpression") &&
    dependencies.elements.some((element) => element === read);
  if (
    !source ||
    !containingFunction ||
    source.kind !== "const" ||
    !hasCompleteSymbolReferences(source, scopes.rootScope.node, scopes) ||
    !source.references.every(
      ({ identifier, flag }) =>
        flag === "read" && (identifier === sourceReference || isDependencyRead(identifier)),
    ) ||
    !hasClosedPairOfSetListenerMethods(source, containingFunction, context, 1) ||
    !owner.references.every(
      ({ identifier, flag }) =>
        flag === "read" && (identifier === ownerReference || isDependencyRead(identifier)),
    )
  ) {
    return null;
  }
  const initialized = readOwnerInitializer(owner.declarationNode, owner.bindingIdentifier, context);
  if (
    !isNodeOfType(initialized, "NewExpression") ||
    !isNodeOfType(initialized.callee, "Identifier") ||
    !initialized.arguments.every((argument) => isPassiveConstructorValue(argument, context))
  ) {
    return null;
  }
  const classBinding = scopes.symbolFor(initialized.callee);
  const classNode = classBinding?.declarationNode;
  if (
    !isNodeOfType(classNode, "ClassDeclaration") ||
    classNode.superClass ||
    classNode.decorators?.length ||
    !isNodeOfType(classNode.parent, "Program") ||
    getClassBindingSymbol(classNode, scopes) !== classBinding ||
    !classBinding ||
    !hasCompleteSymbolReferences(classBinding, scopes.rootScope.node, scopes) ||
    !classBinding.references.every(
      ({ identifier, flag }) => flag === "read" && identifier === initialized.callee,
    )
  ) {
    return null;
  }
  const fields = new Set<string>();
  for (const member of classNode.body.body) {
    if (!isNodeOfType(member, "PropertyDefinition")) continue;
    const name = getStaticPropertyKeyName(member);
    if (
      !name ||
      member.declare ||
      member.computed ||
      member.static ||
      fields.has(name) ||
      !member.value ||
      !isPassiveConstructorValue(member.value, context)
    )
      return null;
    fields.add(name);
  }
  let watchMethod: EsTreeNodeOfType<"FunctionExpression"> | null = null;
  for (const member of classNode.body.body) {
    if (
      (!isNodeOfType(member, "PropertyDefinition") && !isNodeOfType(member, "MethodDefinition")) ||
      member.static ||
      member.computed ||
      member.decorators?.length
    ) {
      return null;
    }
    const propertyName = getStaticPropertyKeyName(member);
    if (isNodeOfType(member, "PropertyDefinition")) {
      if (!propertyName || propertyName === "watch" || UNSAFE_MEMBER_NAMES.has(propertyName)) {
        return null;
      }
      continue;
    }
    const method = member.value;
    if (!isNodeOfType(method, "FunctionExpression")) continue;
    if (member.kind === "constructor") {
      if (
        method.params.some(
          (parameter) => !isNodeOfType(parameter, "Identifier") || parameter.name === "this",
        ) ||
        method.body.body.some((statement) => !isOwnFieldInitialization(statement, fields, context))
      ) {
        return null;
      }
    } else if (member.kind !== "method" || !propertyName || UNSAFE_MEMBER_NAMES.has(propertyName)) {
      return null;
    } else if (propertyName === "watch") {
      if (watchMethod || method.async || method.generator) return null;
      watchMethod = method;
    }
  }
  if (
    !watchMethod ||
    !methodReturnsExactListenerDisposer(watchMethod, fields, context) ||
    someAst(classNode, (node) => {
      if (!isNodeOfType(node, "ThisExpression")) return false;
      const member = node.parent;
      if (!isNodeOfType(member, "MemberExpression") || member.object !== node || member.computed) {
        return true;
      }
      const propertyName = getStaticPropertyKeyName(member);
      return (
        propertyName === null || UNSAFE_MEMBER_NAMES.has(propertyName) || propertyName === "watch"
      );
    }) ||
    !hasClosedWatchRuntime(context) ||
    hasConfiguredReactHookOverride(context.filename)
  ) {
    return null;
  }
  return watchMethod;
};
