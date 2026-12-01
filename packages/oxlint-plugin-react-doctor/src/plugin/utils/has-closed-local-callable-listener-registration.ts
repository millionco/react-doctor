import { collectFunctionReturnStatements } from "./collect-function-return-statements.js";
import { EFFECT_HOOK_NAMES } from "../constants/react.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { functionReturnsMatchingExpression } from "./function-returns-matching-expression.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getDirectUnreassignedInitializer } from "./get-direct-unreassigned-initializer.js";
import { getResolvedStaticPropertyName } from "./get-resolved-static-property-name.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { hasUnsupportedLexicalRuntime } from "./has-unsupported-lexical-runtime.js";
import { isFunctionLike } from "./is-function-like.js";
import { isProvenGlobalObjectReference } from "./is-proven-global-namespace-reference.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "./is-proven-unmodified-global-namespace-reference.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { isKeyedDraftTypeReference } from "./is-keyed-draft-type-reference.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isReactApiCall } from "./is-react-api-call.js";
import { resolveExactLocalFunction } from "./resolve-exact-local-function.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { stripThisParameter } from "./strip-this-parameter.js";
import { walkAst } from "./walk-ast.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import type { RuleContext } from "./rule-context.js";

const privateSetConstructionsByAnalysis = new WeakMap<ScopeAnalysis, boolean>();

const hasImplicitReceiver = (functionNode: EsTreeNode): boolean => {
  let hasReceiver = false;
  walkAst(functionNode, (child) => {
    if (hasReceiver || isKeyedDraftTypeReference(child)) return false;
    if (isNodeOfType(child, "ThisExpression") || isNodeOfType(child, "Super")) hasReceiver = true;
  });
  return hasReceiver;
};

const resolveClosedLocalFunction = (
  expression: EsTreeNode,
  context: RuleContext,
): EsTreeNode | null => {
  const value = stripParenExpression(expression);
  if (isFunctionLike(value)) return value;
  if (!isNodeOfType(value, "Identifier")) return null;
  const symbol = context.scopes.symbolFor(value);
  const initializer = symbol?.initializer ? stripParenExpression(symbol.initializer) : null;
  if (
    !symbol ||
    (symbol.kind !== "function" && symbol.kind !== "const") ||
    !isFunctionLike(initializer) ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes) ||
    !symbol.references.every((reference) => {
      if (reference.flag !== "read") return false;
      if (reference.identifier === value || isKeyedDraftTypeReference(reference.identifier))
        return true;
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const parent = referenceRoot.parent;
      return (
        isNodeOfType(parent, "CallExpression") &&
        parent.callee === referenceRoot &&
        !parent.optional &&
        parent.arguments.length === 0
      );
    })
  )
    return null;
  return resolveExactLocalFunction(value, context.scopes);
};

const isClosedCallableReturnExpression = (
  expression: EsTreeNode,
  context: RuleContext,
  visitedFunctions: ReadonlySet<EsTreeNode> = new Set(),
): boolean => {
  const value = stripParenExpression(expression);
  if (isFunctionLike(value)) return true;
  if (
    isNodeOfType(value, "CallExpression") &&
    !value.optional &&
    value.arguments.length === 0 &&
    isNodeOfType(stripParenExpression(value.callee), "Identifier")
  ) {
    const factory = resolveClosedLocalFunction(value.callee, context);
    if (
      !factory ||
      !isFunctionLike(factory) ||
      factory.async ||
      factory.generator ||
      factory.params.length !== 0 ||
      visitedFunctions.has(factory) ||
      hasImplicitReceiver(factory)
    )
      return false;
    const nextVisitedFunctions = new Set(visitedFunctions);
    nextVisitedFunctions.add(factory);
    return hasClosedCallableReturns(factory, context, nextVisitedFunctions);
  }
  if (isNodeOfType(value, "ConditionalExpression")) {
    return (
      isClosedCallableReturnExpression(value.consequent, context, visitedFunctions) &&
      isClosedCallableReturnExpression(value.alternate, context, visitedFunctions)
    );
  }
  return (
    isNodeOfType(value, "LogicalExpression") &&
    isClosedCallableReturnExpression(value.left, context, visitedFunctions) &&
    isClosedCallableReturnExpression(value.right, context, visitedFunctions)
  );
};

const hasClosedCallableReturns = (
  functionNode: EsTreeNode,
  context: RuleContext,
  visitedFunctions: ReadonlySet<EsTreeNode> = new Set(),
): boolean => {
  if (!isFunctionLike(functionNode)) return false;
  const returnedExpressions = isNodeOfType(functionNode.body, "BlockStatement")
    ? collectFunctionReturnStatements(functionNode).flatMap((statement) =>
        statement.argument ? [statement.argument] : [],
      )
    : [functionNode.body];
  return (
    returnedExpressions.every((returnedExpression) =>
      isClosedCallableReturnExpression(returnedExpression, context, visitedFunctions),
    ) &&
    functionReturnsMatchingExpression(
      functionNode,
      context.scopes,
      isFunctionLike,
      context.cfg,
      "every",
    )
  );
};

const isPrivateSetConstruction = (construction: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const expression = findTransparentExpressionRoot(construction);
  const consumer = expression.parent;
  if (isNodeOfType(consumer, "ExpressionStatement")) return true;
  if (
    !isNodeOfType(consumer, "VariableDeclarator") ||
    consumer.init !== expression ||
    !isNodeOfType(consumer.id, "Identifier") ||
    isNodeOfType(consumer.parent?.parent, "ExportNamedDeclaration")
  ) {
    return false;
  }
  const binding = scopes.symbolFor(consumer.id);
  return Boolean(
    binding &&
    getDirectConstInitializer(binding) === expression &&
    hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes) &&
    binding.references.every((reference) => {
      if (isKeyedDraftTypeReference(reference.identifier)) return true;
      if (reference.flag !== "read") return false;
      const receiver = findTransparentExpressionRoot(reference.identifier);
      const member = receiver.parent;
      if (isNodeOfType(member, "SpreadElement") && isNodeOfType(member.parent, "ArrayExpression")) {
        return member.argument === receiver;
      }
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== receiver ||
        member.computed ||
        member.optional ||
        !isNodeOfType(member.property, "Identifier")
      ) {
        return false;
      }
      if (member.property.name === "size") return !isWithinAssignmentTarget(member);
      const callee = findTransparentExpressionRoot(member);
      const call = callee.parent;
      if (!isNodeOfType(call, "CallExpression") || call.callee !== callee || call.optional) {
        return false;
      }
      const method = member.property.name;
      return (
        method === "delete" ||
        method === "has" ||
        (method === "add" &&
          isNodeOfType(findTransparentExpressionRoot(call).parent, "ExpressionStatement"))
      );
    }),
  );
};

const hasOnlyPrivateSetConstructions = (scopes: ScopeAnalysis): boolean => {
  const cached = privateSetConstructionsByAnalysis.get(scopes);
  if (cached !== undefined) return cached;
  let onlyPrivateConstructions = true;
  walkAst(scopes.rootScope.node, (node) => {
    if (!onlyPrivateConstructions || isKeyedDraftTypeReference(node)) return false;
    const pattern = isNodeOfType(node, "VariableDeclarator")
      ? node.id
      : isNodeOfType(node, "AssignmentExpression")
        ? node.left
        : null;
    if (isNodeOfType(pattern, "ObjectPattern")) {
      const source = isNodeOfType(node, "VariableDeclarator")
        ? node.init
        : isNodeOfType(node, "AssignmentExpression")
          ? node.right
          : null;
      const sourceIsGlobal = source && isProvenGlobalObjectReference(source, scopes);
      onlyPrivateConstructions = pattern.properties.every((property) => {
        const name = getResolvedStaticPropertyName(property, scopes);
        return name !== "Set" && (name !== null || !sourceIsGlobal);
      });
      return;
    }
    if (isNodeOfType(node, "MemberExpression")) {
      const name = getResolvedStaticPropertyName(node, scopes);
      if (name !== "Set" && name !== null) return;
      const isGlobalOwner = isProvenGlobalObjectReference(node.object, scopes);
      if (name === null) {
        onlyPrivateConstructions = !isGlobalOwner;
        return;
      }
      if (!isGlobalOwner) {
        onlyPrivateConstructions = false;
        return;
      }
    } else if (
      !isNodeOfType(node, "Identifier") ||
      node.name !== "Set" ||
      !scopes.isGlobalReference(node)
    ) {
      return;
    }
    const expression = findTransparentExpressionRoot(node);
    const consumer = expression.parent;
    onlyPrivateConstructions =
      isNodeOfType(consumer, "NewExpression") &&
      consumer.callee === expression &&
      isPrivateSetConstruction(consumer, scopes);
  });
  privateSetConstructionsByAnalysis.set(scopes, onlyPrivateConstructions);
  return onlyPrivateConstructions;
};

const getSetOperationReceiver = (
  expression: EsTreeNode,
  operation: "add" | "delete",
  listenerSymbol: SymbolDescriptor,
  context: RuleContext,
): EsTreeNodeOfType<"Identifier"> | null => {
  const call = stripParenExpression(expression);
  if (!isNodeOfType(call, "CallExpression") || call.optional || call.arguments.length !== 1)
    return null;
  const callee = stripParenExpression(call.callee);
  const listener = stripParenExpression(call.arguments[0]);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional ||
    callee.computed ||
    !isNodeOfType(callee.property, "Identifier") ||
    callee.property.name !== operation ||
    !isNodeOfType(listener, "Identifier") ||
    context.scopes.symbolFor(listener) !== listenerSymbol
  )
    return null;
  const receiver = stripParenExpression(callee.object);
  return isNodeOfType(receiver, "Identifier") ? receiver : null;
};

const isPrivateSetObservation = (identifier: EsTreeNode): boolean => {
  const receiver = findTransparentExpressionRoot(identifier);
  const parent = receiver.parent;
  return (
    (isNodeOfType(parent, "SpreadElement") &&
      parent.argument === receiver &&
      isNodeOfType(parent.parent, "ArrayExpression")) ||
    (isNodeOfType(parent, "MemberExpression") &&
      parent.object === receiver &&
      !parent.optional &&
      !parent.computed &&
      isNodeOfType(parent.property, "Identifier") &&
      parent.property.name === "size" &&
      !isWithinAssignmentTarget(parent))
  );
};

const hasOwnedSetRegistry = (
  addReceiver: EsTreeNodeOfType<"Identifier">,
  deleteReceiver: EsTreeNodeOfType<"Identifier">,
  ownerFunction: EsTreeNode | null,
  context: RuleContext,
  allowObservations = false,
): boolean => {
  const registry = context.scopes.symbolFor(addReceiver);
  if (
    !registry ||
    context.scopes.symbolFor(deleteReceiver) !== registry ||
    findEnclosingFunction(registry.declarationNode) !== ownerFunction ||
    !hasCompleteSymbolReferences(registry, context.scopes.rootScope.node, context.scopes) ||
    !registry.references.every(
      (reference) =>
        reference.flag === "read" &&
        (reference.identifier === addReceiver ||
          reference.identifier === deleteReceiver ||
          (allowObservations && isPrivateSetObservation(reference.identifier))),
    )
  )
    return false;
  const initializer = getDirectConstInitializer(registry);
  const value = initializer ? stripParenExpression(initializer) : null;
  if (!isNodeOfType(value, "NewExpression") || value.arguments.length !== 0) return false;
  const constructor = stripParenExpression(value.callee);
  return (
    isNodeOfType(constructor, "Identifier") &&
    constructor.name === "Set" &&
    hasOnlyPrivateSetConstructions(context.scopes) &&
    isProvenUnmodifiedGlobalNamespaceReference(constructor, "Set", context.scopes, undefined, true)
  );
};

const hasOwnedUnarySetDisposer = (
  registration: EsTreeNode,
  effectFunction: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (!isFunctionLike(registration)) return false;
  const [listener] = registration.params;
  if (
    registration.params.length !== 1 ||
    !isNodeOfType(listener, "Identifier") ||
    !isNodeOfType(registration.body, "BlockStatement") ||
    registration.body.body.length !== 2 ||
    findEnclosingFunction(registration) !== effectFunction
  )
    return false;
  const listenerSymbol = context.scopes.symbolFor(listener);
  const [addStatement, returnStatement] = registration.body.body;
  if (
    !listenerSymbol ||
    !isNodeOfType(addStatement, "ExpressionStatement") ||
    !isNodeOfType(returnStatement, "ReturnStatement") ||
    !returnStatement.argument
  )
    return false;
  const disposer = stripParenExpression(returnStatement.argument);
  if (!isFunctionLike(disposer) || disposer.async || disposer.generator || disposer.params.length)
    return false;
  let deleteExpression = disposer.body;
  if (isNodeOfType(deleteExpression, "BlockStatement")) {
    const [deleteStatement] = deleteExpression.body;
    if (deleteExpression.body.length !== 1 || !isNodeOfType(deleteStatement, "ExpressionStatement"))
      return false;
    deleteExpression = deleteStatement.expression;
  }
  const addReceiver = getSetOperationReceiver(
    addStatement.expression,
    "add",
    listenerSymbol,
    context,
  );
  const deleteReceiver = getSetOperationReceiver(
    deleteExpression,
    "delete",
    listenerSymbol,
    context,
  );
  if (!addReceiver || !deleteReceiver) return false;
  return hasOwnedSetRegistry(addReceiver, deleteReceiver, effectFunction, context);
};

export const hasClosedPairOfSetListenerMethods = (
  receiverSymbol: SymbolDescriptor,
  ownerFunction: EsTreeNode,
  context: RuleContext,
  listenerIndex: 0 | 1 = 0,
): boolean => {
  const value = getDirectConstInitializer(receiverSymbol);
  const literal = value ? stripParenExpression(value) : null;
  if (
    !isNodeOfType(literal, "ObjectExpression") ||
    literal.properties.length !== 2 ||
    hasUnsupportedLexicalRuntime(context.scopes)
  )
    return false;
  const findRegistryReference = (methodName: string, operation: "add" | "delete") => {
    const property = literal.properties.find(
      (entry) =>
        isNodeOfType(entry, "Property") &&
        entry.kind === "init" &&
        !entry.computed &&
        getStaticPropertyKeyName(entry) === methodName,
    );
    if (!isNodeOfType(property, "Property")) return null;
    const method = stripParenExpression(property.value);
    if (!isFunctionLike(method) || method.async || method.generator) return null;
    const parameters = stripThisParameter(method.params);
    if (
      parameters.length !== listenerIndex + 1 ||
      parameters.some((parameter) => !isNodeOfType(parameter, "Identifier"))
    ) {
      return null;
    }
    const parameter = parameters[listenerIndex];
    const binding = isNodeOfType(parameter, "Identifier")
      ? context.scopes.symbolFor(parameter)
      : null;
    if (!binding) return null;
    let expression = method.body;
    if (isNodeOfType(method.body, "BlockStatement")) {
      const [statement, ...otherStatements] = method.body.body;
      if (otherStatements.length || !isNodeOfType(statement, "ExpressionStatement")) return null;
      expression = statement.expression;
    } else if (operation === "add") {
      return null;
    }
    return getSetOperationReceiver(expression, operation, binding, context);
  };
  const addReference = findRegistryReference("on", "add");
  const deleteReference = findRegistryReference("off", "delete");
  if (!addReference || !deleteReference) return false;
  return hasOwnedSetRegistry(addReference, deleteReference, ownerFunction, context);
};

export const hasClosedReturnedSetDisposer = (method: EsTreeNode, context: RuleContext): boolean => {
  if (
    !isFunctionLike(method) ||
    method.async ||
    method.generator ||
    method.params.length !== 1 ||
    !isNodeOfType(method.params[0], "Identifier") ||
    !isNodeOfType(method.body, "BlockStatement") ||
    (method.body.body.length !== 2 && method.body.body.length !== 3)
  ) {
    return false;
  }
  const [added, afterAdd, terminalReturn] = method.body.body;
  const returned = terminalReturn ?? afterAdd;
  if (
    !isNodeOfType(added, "ExpressionStatement") ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  ) {
    return false;
  }
  const value = stripParenExpression(returned.argument);
  if (!isNodeOfType(value, "ObjectExpression") || value.properties.length !== 1) return false;
  const [property] = value.properties;
  if (
    !isNodeOfType(property, "Property") ||
    property.kind !== "init" ||
    property.computed ||
    getStaticPropertyKeyName(property) !== "unsubscribe"
  ) {
    return false;
  }
  let disposer = stripParenExpression(property.value);
  if (terminalReturn) {
    if (
      !isNodeOfType(afterAdd, "VariableDeclaration") ||
      afterAdd.kind !== "const" ||
      afterAdd.declarations.length !== 1 ||
      !isNodeOfType(disposer, "Identifier")
    ) {
      return false;
    }
    const { scopes } = context;
    const binding = scopes.symbolFor(disposer);
    const initializer = binding && getDirectConstInitializer(binding);
    const shorthandKey = property.shorthand ? property.key : null;
    if (
      !binding ||
      binding.declarationNode !== afterAdd.declarations[0] ||
      !initializer ||
      scopes.referenceFor(disposer)?.flag !== "read" ||
      binding.references.some(
        ({ identifier, flag }) =>
          flag !== "read" || (identifier !== disposer && identifier !== shorthandKey),
      ) ||
      !hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes)
    ) {
      return false;
    }
    disposer = stripParenExpression(initializer);
  }
  if (
    !isNodeOfType(disposer, "ArrowFunctionExpression") ||
    disposer.async ||
    disposer.params.length
  ) {
    return false;
  }
  let released = disposer.body;
  if (isNodeOfType(released, "BlockStatement")) {
    const [statement] = released.body;
    if (released.body.length !== 1 || !isNodeOfType(statement, "ExpressionStatement")) return false;
    released = statement.expression;
  }
  const listener = context.scopes.symbolFor(method.params[0]);
  if (!listener) return false;
  const addReference = getSetOperationReceiver(added.expression, "add", listener, context);
  const deleteReference = getSetOperationReceiver(released, "delete", listener, context);
  return Boolean(
    addReference &&
    deleteReference &&
    hasOwnedSetRegistry(addReference, deleteReference, null, context, true),
  );
};

export const hasClosedLocalCallableListenerRegistration = (
  node: EsTreeNode,
  context: RuleContext,
  methodName = "addListener",
  matchesRegistration?: (registration: EsTreeNode) => boolean,
): boolean => {
  if (!isNodeOfType(node, "CallExpression") || node.optional) return false;
  const callee = stripParenExpression(node.callee);
  if (
    !isNodeOfType(callee, "MemberExpression") ||
    callee.computed ||
    callee.optional ||
    !isNodeOfType(callee.property, "Identifier") ||
    callee.property.name !== methodName
  )
    return false;
  const receiver = stripParenExpression(callee.object);
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(receiver);
  const initializer = symbol?.kind === "const" ? getDirectUnreassignedInitializer(symbol) : null;
  const object = initializer ? stripParenExpression(initializer) : null;
  if (!symbol || !isNodeOfType(object, "ObjectExpression")) return false;
  let hasRegistrationProperty = false;
  let registrationFunction: EsTreeNode | null = null;
  for (const property of object.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.computed)
      return false;
    const propertyName = getStaticPropertyKeyName(property);
    if (propertyName === null) return false;
    if (propertyName === methodName) {
      if (hasRegistrationProperty) return false;
      hasRegistrationProperty = true;
      registrationFunction = stripParenExpression(property.value);
    }
  }
  if (
    !hasRegistrationProperty ||
    hasUnsupportedLexicalRuntime(context.scopes) ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
  )
    return false;
  let effectFunction = findEnclosingFunction(node);
  let effectCall = effectFunction ? findTransparentExpressionRoot(effectFunction).parent : null;
  while (
    effectFunction &&
    (!isNodeOfType(effectCall, "CallExpression") ||
      !effectCall.arguments[0] ||
      stripParenExpression(effectCall.arguments[0]) !== effectFunction ||
      (!isReactApiCall(effectCall, EFFECT_HOOK_NAMES, context.scopes) &&
        !isReactApiCall(effectCall, "useInsertionEffect", context.scopes)))
  ) {
    effectFunction = findEnclosingFunction(effectFunction);
    effectCall = effectFunction ? findTransparentExpressionRoot(effectFunction).parent : null;
  }
  if (
    !effectFunction ||
    !isNodeOfType(effectCall, "CallExpression") ||
    effectCall.optional ||
    !effectCall.arguments[0] ||
    stripParenExpression(effectCall.arguments[0]) !== effectFunction ||
    (!isReactApiCall(effectCall, EFFECT_HOOK_NAMES, context.scopes) &&
      !isReactApiCall(effectCall, "useInsertionEffect", context.scopes))
  )
    return false;
  const dependencies = effectCall.arguments[1]
    ? stripParenExpression(effectCall.arguments[1])
    : null;
  if (
    !symbol.references.every((reference) => {
      if (isKeyedDraftTypeReference(reference.identifier)) return true;
      if (reference.flag !== "read") return false;
      const referenceRoot = findTransparentExpressionRoot(reference.identifier);
      const parent = referenceRoot.parent;
      if (
        isNodeOfType(parent, "ArrayExpression") &&
        parent === dependencies &&
        parent.elements.some((element) => element === referenceRoot)
      )
        return true;
      if (
        !isNodeOfType(parent, "MemberExpression") ||
        parent.object !== referenceRoot ||
        parent.computed ||
        parent.optional ||
        !isNodeOfType(parent.property, "Identifier") ||
        parent.property.name !== methodName
      )
        return false;
      const memberRoot = findTransparentExpressionRoot(parent);
      const invocation = memberRoot.parent;
      return (
        isNodeOfType(invocation, "CallExpression") &&
        !invocation.optional &&
        invocation.callee === memberRoot
      );
    })
  )
    return false;
  const registration = registrationFunction
    ? resolveClosedLocalFunction(registrationFunction, context)
    : null;
  if (
    !registration ||
    !isFunctionLike(registration) ||
    registration.async ||
    registration.generator
  )
    return false;
  if (node.arguments.length === 1 && !matchesRegistration) {
    return (
      findEnclosingFunction(node) === effectFunction &&
      findEnclosingFunction(symbol.declarationNode) === effectFunction &&
      symbol.references.every((reference) => reference.identifier === receiver) &&
      hasOwnedUnarySetDisposer(registration, effectFunction, context)
    );
  }
  return (
    !hasImplicitReceiver(registration) &&
    hasClosedCallableReturns(registration, context) &&
    (matchesRegistration?.(registration) ?? true)
  );
};
