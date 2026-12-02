import type { SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { getClassBindingSymbol } from "./get-class-binding-symbol.js";
import { getSingleInlineArrowExpression } from "./get-single-inline-arrow-expression.js";
import { hasClosedReactCollectionRuntime } from "./has-closed-react-set-runtime.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isDirectNamedReactApiCall } from "./is-direct-named-react-api-call.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "./is-proven-unmodified-global-namespace-reference.js";
import { readMemberCall } from "./read-private-fluent-event-provider.js";
import { hasStockFluentClassReactProvider } from "./react-state-provider-snapshot.js";
import type { RuleContext } from "./rule-context.js";
import { stripParenExpression } from "./strip-paren-expression.js";

type ClassNode = EsTreeNodeOfType<"ClassDeclaration">;
type Method = EsTreeNodeOfType<"FunctionExpression">;
type Call = EsTreeNodeOfType<"CallExpression">;
const NON_STORAGE_NAMES = new Set(["on", "destroy", "__proto__", "constructor"]);

const hasOnlyRead = (
  binding: SymbolDescriptor,
  identifier: EsTreeNode,
  { scopes }: RuleContext,
): boolean =>
  binding.references.length === 1 &&
  binding.references[0].identifier === identifier &&
  binding.references[0].flag === "read" &&
  hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes);

const readPrivateClass = (reference: EsTreeNode, context: RuleContext): ClassNode | null => {
  if (!isNodeOfType(reference, "Identifier")) return null;
  const binding = context.scopes.symbolFor(reference);
  const owner = binding?.declarationNode;
  return binding?.kind === "class" &&
    isNodeOfType(owner, "ClassDeclaration") &&
    isNodeOfType(owner.parent, "Program") &&
    !owner.declare &&
    !owner.decorators?.length &&
    getClassBindingSymbol(owner, context.scopes) === binding &&
    hasOnlyRead(binding, reference, context)
    ? owner
    : null;
};

const readMethod = (owner: ClassNode, name: string, parameterCount: number): Method | null => {
  const matches = owner.body.body.filter(
    (member) =>
      isNodeOfType(member, "MethodDefinition") &&
      isNodeOfType(member.key, "Identifier") &&
      member.key.name === name,
  );
  if (matches.length !== 1) return null;
  const [definition] = matches;
  if (
    !isNodeOfType(definition, "MethodDefinition") ||
    definition.kind !== "method" ||
    definition.static ||
    definition.computed ||
    definition.decorators?.length ||
    !isNodeOfType(definition.value, "FunctionExpression") ||
    definition.value.async ||
    definition.value.generator ||
    definition.value.params.length !== parameterCount
  ) {
    return null;
  }
  return definition.value;
};

const readOnlyExpression = (method: Method): EsTreeNode | null => {
  const [statement] = method.body.body;
  return method.body.body.length === 1 && isNodeOfType(statement, "ExpressionStatement")
    ? statement.expression
    : null;
};

const isOwnField = (node: EsTreeNode, name: string): boolean => {
  const member = stripParenExpression(node);
  return (
    isNodeOfType(member, "MemberExpression") &&
    !member.computed &&
    !member.optional &&
    isNodeOfType(stripParenExpression(member.object), "ThisExpression") &&
    isNodeOfType(member.property, "Identifier") &&
    member.property.name === name
  );
};

const classOwnsReleasedMap = (
  owner: ClassNode,
  releaseName: string,
  context: RuleContext,
): boolean => {
  if (owner.superClass || owner.body.body.length !== 3 || releaseName === "on") return false;
  const field = owner.body.body.find((member) => isNodeOfType(member, "PropertyDefinition"));
  if (
    !isNodeOfType(field, "PropertyDefinition") ||
    field.declare ||
    field.static ||
    field.computed ||
    field.decorators?.length ||
    !isNodeOfType(field.key, "Identifier") ||
    // Own fields also take precedence over methods on the subclass prototype.
    NON_STORAGE_NAMES.has(field.key.name) ||
    field.key.name === releaseName ||
    !field.value
  ) {
    return false;
  }
  const storage = stripParenExpression(field.value);
  if (
    !isNodeOfType(storage, "NewExpression") ||
    storage.arguments.length !== 0 ||
    !isProvenUnmodifiedGlobalNamespaceReference(
      storage.callee,
      "Map",
      context.scopes,
      undefined,
      true,
    )
  ) {
    return false;
  }
  const registration = readMethod(owner, "on", 2);
  const release = readMethod(owner, releaseName, 0);
  if (!registration || !release || registration.body.body.length !== 2) return false;
  const [operation, returned] = registration.body.body;
  if (
    !isNodeOfType(operation, "ExpressionStatement") ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument ||
    !isNodeOfType(stripParenExpression(returned.argument), "ThisExpression")
  ) {
    return false;
  }
  const set = readMemberCall(operation.expression, "set", 2);
  const clear = readMemberCall(readOnlyExpression(release), "clear", 0);
  const fieldName = field.key.name;
  return (
    set !== null &&
    clear !== null &&
    isOwnField(set.receiver, fieldName) &&
    isOwnField(clear.receiver, fieldName) &&
    registration.params.every((parameter, index) => {
      const argument = stripParenExpression(set.arguments[index]);
      const binding = isNodeOfType(parameter, "Identifier") && context.scopes.symbolFor(parameter);
      return (
        binding &&
        isNodeOfType(argument, "Identifier") &&
        context.scopes.symbolFor(argument) === binding &&
        hasOnlyRead(binding, argument, context)
      );
    })
  );
};

const hasClosedRelease = (owner: ClassNode, context: RuleContext): boolean => {
  if (!owner.superClass) return classOwnsReleasedMap(owner, "destroy", context);
  if (owner.body.body.length !== 1) return false;
  const destroy = readMethod(owner, "destroy", 0);
  if (!destroy) return false;
  const statement = readOnlyExpression(destroy);
  if (!statement) return false;
  const wrapper = stripParenExpression(statement);
  if (
    !isNodeOfType(wrapper, "CallExpression") ||
    !isNodeOfType(wrapper.callee, "MemberExpression") ||
    !isNodeOfType(wrapper.callee.property, "Identifier")
  ) {
    return false;
  }
  const delegate = readMemberCall(wrapper, wrapper.callee.property.name, 0);
  if (!delegate || !isNodeOfType(delegate.receiver, "Super")) return false;
  const parent = readPrivateClass(owner.superClass, context);
  // Implicit constructors and one exact super dispatch keep the same receiver.
  return parent !== null && classOwnsReleasedMap(parent, wrapper.callee.property.name, context);
};

const hasIsolatedEffectActivation = (
  effect: Call,
  callback: EsTreeNode,
  context: RuleContext,
): boolean => {
  const [setup, deps] = effect.arguments;
  const owner = findEnclosingFunction(effect);
  if (
    !isFunctionLike(owner) ||
    owner.async ||
    owner.generator ||
    owner.params.length !== 0 ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    !isNodeOfType(effect.parent, "ExpressionStatement")
  ) {
    return false;
  }
  const [statement, returned] = owner.body.body;
  const hasPassiveTail =
    owner.body.body.length === 1 ||
    (owner.body.body.length === 2 &&
      isNodeOfType(returned, "ReturnStatement") &&
      isNodeOfType(returned.argument, "Literal") &&
      returned.argument.value === null);
  return (
    isDirectNamedReactApiCall(effect, "useEffect", context.scopes) &&
    effect.arguments.length === 2 &&
    stripParenExpression(setup) === callback &&
    isNodeOfType(deps, "ArrayExpression") &&
    deps.elements.length === 0 &&
    statement === effect.parent &&
    hasPassiveTail
  );
};

export const readClosedFluentClassRegistrations = (
  effect: Call,
  callback: EsTreeNode,
  context: RuleContext,
): ReadonlyArray<Call> => {
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2
  ) {
    return [];
  }
  const [setup, returned] = callback.body.body;
  if (
    !isNodeOfType(setup, "VariableDeclaration") ||
    setup.kind !== "const" ||
    setup.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !isNodeOfType(returned.argument, "ArrowFunctionExpression") ||
    returned.argument.params.length !== 0
  ) {
    return [];
  }
  const [declaration] = setup.declarations;
  if (!declaration.init || !isNodeOfType(declaration.id, "Identifier")) return [];
  const cleanup = getSingleInlineArrowExpression(returned.argument);
  const dispose = readMemberCall(cleanup, "destroy", 0);
  const receiver = dispose && stripParenExpression(dispose.receiver);
  const instance = context.scopes.symbolFor(declaration.id);
  if (
    !instance ||
    !isNodeOfType(receiver, "Identifier") ||
    context.scopes.symbolFor(receiver) !== instance ||
    !hasOnlyRead(instance, receiver, context)
  ) {
    return [];
  }
  const calls: Call[] = [];
  let constructor = stripParenExpression(declaration.init);
  for (;;) {
    const registration = readMemberCall(constructor, "on", 2);
    if (!registration) break;
    const [key, listener] = registration.arguments;
    if (
      !isNodeOfType(key, "Literal") ||
      typeof key.value !== "string" ||
      (!isNodeOfType(listener, "ArrowFunctionExpression") &&
        !isNodeOfType(listener, "FunctionExpression"))
    ) {
      return [];
    }
    calls.push(registration.node);
    constructor = stripParenExpression(registration.receiver);
  }
  if (
    calls.length < 2 ||
    !isNodeOfType(constructor, "NewExpression") ||
    constructor.arguments.length !== 0 ||
    !hasIsolatedEffectActivation(effect, callback, context)
  ) {
    return [];
  }
  const owner = readPrivateClass(constructor.callee, context);
  return owner &&
    hasClosedRelease(owner, context) &&
    hasClosedReactCollectionRuntime(context, "Map") &&
    hasStockFluentClassReactProvider(context)
    ? calls
    : [];
};
