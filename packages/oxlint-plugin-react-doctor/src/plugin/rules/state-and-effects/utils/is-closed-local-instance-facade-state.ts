import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { containsPotentialDirectEval } from "../../../utils/contains-potential-direct-eval.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getEquivalentSymbols } from "../../../utils/get-equivalent-symbols.js";
import { getImportDeclarationForSymbol } from "../../../utils/get-import-declaration-for-symbol.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getResolvedStaticPropertyName } from "../../../utils/get-resolved-static-property-name.js";
import { getSingleReturnExpression } from "../../../utils/get-single-return-expression.js";
import { getStaticObjectPropertyValue } from "../../../utils/get-static-object-property-value.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { resolveConstIdentifierAlias } from "../../../utils/resolve-const-identifier-alias.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";

const PROTOTYPE_ACCESS_NAMES = new Set([
  "prototype",
  "__proto__",
  "constructor",
  "getPrototypeOf",
  "setPrototypeOf",
]);
// TypeScript can lower private storage to these lexical helpers. A second
// React module entry can also expose the object used by a lowered named import.
const PRIVATE_RUNTIME_NAMES = new Set([
  "Object",
  "Reflect",
  "WeakMap",
  "WeakSet",
  "require",
  "module",
  "createRequire",
  "__classPrivateFieldGet",
  "__classPrivateFieldSet",
]);
const possibleRuntimeAccessByScope = new WeakMap<ScopeAnalysis, boolean>();

const hasPossibleRuntimeAccess = (scopes: ScopeAnalysis): boolean => {
  const cached = possibleRuntimeAccessByScope.get(scopes);
  if (cached !== undefined) return cached;
  let found = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (found) return false;
    if (isNodeOfType(node, "ImportDeclaration") && node.importKind !== "type") {
      // A second specifier can resolve to the same CommonJS React object.
      // Inline type specifiers can still emit an empty runtime import.
      found =
        node.source.value !== "react" ||
        node.specifiers.length === 0 ||
        node.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") ||
            (specifier.importKind !== "type" && getImportedName(specifier) === "default"),
        );
    } else if (
      isNodeOfType(node, "ExportNamedDeclaration") ||
      isNodeOfType(node, "ExportAllDeclaration")
    ) {
      found = Boolean(node.source) && node.exportKind !== "type";
    } else if (
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration")
    ) {
      found = true;
    } else if (isNodeOfType(node, "Identifier")) {
      found = PRIVATE_RUNTIME_NAMES.has(node.name);
    } else if (isNodeOfType(node, "MemberExpression")) {
      const key = getResolvedStaticPropertyName(node, scopes);
      found =
        key === null
          ? node.computed
          : PROTOTYPE_ACCESS_NAMES.has(key) || PRIVATE_RUNTIME_NAMES.has(key);
    } else if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
      const key = getStaticPropertyKeyName(node, { allowComputedString: true });
      found = key === null || PROTOTYPE_ACCESS_NAMES.has(key) || PRIVATE_RUNTIME_NAMES.has(key);
    }
  });
  possibleRuntimeAccessByScope.set(scopes, found);
  return found;
};

const getSetterDataTarget = (member: EsTreeNodeOfType<"MethodDefinition">): string | null => {
  const setter = member.value;
  const [parameter] = setter.params;
  if (!isNodeOfType(parameter, "Identifier") || !isNodeOfType(setter.body, "BlockStatement")) {
    return null;
  }
  const [statement] = setter.body.body;
  if (setter.body.body.length !== 1 || !isNodeOfType(statement, "ExpressionStatement")) {
    return null;
  }
  const assignment = stripParenExpression(statement.expression);
  if (!isNodeOfType(assignment, "AssignmentExpression") || assignment.operator !== "=") {
    return null;
  }
  const target = stripParenExpression(assignment.left);
  if (!isNodeOfType(target, "MemberExpression") || !isNodeOfType(target.object, "ThisExpression")) {
    return null;
  }
  // Reading the argument, testing its truthiness, and choosing a literal do
  // not hand the receiver to user code or invoke an implicit conversion.
  const value = stripParenExpression(assignment.right);
  if (!isNodeOfType(value, "Literal")) {
    if (isNodeOfType(value, "Identifier")) {
      if (value.name !== parameter.name) return null;
    } else if (isNodeOfType(value, "ConditionalExpression")) {
      const condition = stripParenExpression(value.test);
      if (
        !isNodeOfType(condition, "Identifier") ||
        condition.name !== parameter.name ||
        !isNodeOfType(stripParenExpression(value.consequent), "Literal") ||
        !isNodeOfType(stripParenExpression(value.alternate), "Literal")
      ) {
        return null;
      }
    } else {
      return null;
    }
  }
  return isNodeOfType(target.property, "PrivateIdentifier") ? target.property.name : null;
};

const getClosedSetterNames = (
  declaration: EsTreeNodeOfType<"ClassDeclaration">,
): ReadonlySet<string> | null => {
  const names = new Set<string>();
  const dataFields = new Set<string>();
  const targets = new Map<string, string>();
  for (const member of declaration.body.body) {
    if (
      (!isNodeOfType(member, "MethodDefinition") && !isNodeOfType(member, "PropertyDefinition")) ||
      member.static ||
      member.decorators?.length
    ) {
      return null;
    }
    if (isNodeOfType(member, "PropertyDefinition")) {
      // An initialized public field can also invoke an inherited setter when
      // lowered to an assignment. A native private slot has no such lookup.
      if (
        !isNodeOfType(member.key, "PrivateIdentifier") ||
        (member.value && !isNodeOfType(stripParenExpression(member.value), "Literal"))
      ) {
        return null;
      }
      dataFields.add(member.key.name);
      continue;
    }
    if (isNodeOfType(member.key, "PrivateIdentifier")) continue;
    const name = getStaticPropertyKeyName(member, { allowComputedString: true });
    if (name === null || names.has(name) || PROTOTYPE_ACCESS_NAMES.has(name)) return null;
    names.add(name);
    if (member.kind === "set") {
      const target = getSetterDataTarget(member);
      if (target !== null) targets.set(name, target);
    }
  }
  const safeSetters = new Set<string>();
  for (const [name, target] of targets) {
    if (dataFields.has(target)) safeSetters.add(name);
  }
  return safeSetters;
};

export const isClosedLocalInstanceFacadeState = (
  stateCall: EsTreeNodeOfType<"CallExpression">,
  stateTuple: EsTreeNodeOfType<"ArrayPattern">,
  scopes: ScopeAnalysis,
): boolean => {
  const hook = resolveConstIdentifierAlias(stripParenExpression(stateCall.callee), scopes);
  const imported = hook && getImportDeclarationForSymbol(hook);
  if (
    !isNodeOfType(hook?.declarationNode, "ImportSpecifier") ||
    hook.declarationNode.importKind === "type" ||
    !imported ||
    imported.importKind === "type" ||
    imported.source.value !== "react" ||
    getImportedName(hook.declarationNode) !== "useState"
  ) {
    return false;
  }
  const rawInitializer = stateCall.arguments[0];
  if (!rawInitializer) return false;
  const initializer = stripParenExpression(rawInitializer);
  const returned =
    isFunctionLike(initializer) && !initializer.async && !initializer.generator
      ? getSingleReturnExpression(initializer)
      : initializer;
  const factoryCall = returned && stripParenExpression(returned);
  if (
    !isNodeOfType(factoryCall, "CallExpression") ||
    factoryCall.optional ||
    factoryCall.arguments.length > 0
  )
    return false;
  const callee = stripParenExpression(factoryCall.callee);
  if (!isNodeOfType(callee, "MemberExpression") || callee.optional) return false;
  const receiver = stripParenExpression(callee.object);
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const name = getResolvedStaticPropertyName(callee, scopes, { allowConstTemplateLiteral: true });
  if (name === null || name === "__proto__") return false;

  const receiverSymbol = resolveConstIdentifierAlias(receiver, scopes);
  const object = receiverSymbol && getDirectConstInitializer(receiverSymbol);
  const method = object && getStaticObjectPropertyValue(object, name);
  if (!isFunctionLike(method) || method.async || method.generator || method.params.length > 0)
    return false;
  const instanceExpression = getSingleReturnExpression(method);
  const instance = instanceExpression && stripParenExpression(instanceExpression);
  if (!isNodeOfType(instance, "NewExpression") || instance.arguments.length > 0) return false;
  const constructor = stripParenExpression(instance.callee);
  if (!isNodeOfType(constructor, "Identifier")) return false;
  const classSymbol = scopes.symbolFor(constructor);
  const declaration = classSymbol?.declarationNode;
  const program = scopes.rootScope.node;
  if (
    !classSymbol ||
    !isNodeOfType(declaration, "ClassDeclaration") ||
    declaration.superClass ||
    declaration.decorators?.length ||
    isNodeOfType(declaration.parent, "ExportNamedDeclaration") ||
    isNodeOfType(declaration.parent, "ExportDefaultDeclaration") ||
    classSymbol.references.length !== 1 ||
    classSymbol.references[0].identifier !== constructor ||
    classSymbol.references[0].flag !== "read" ||
    !hasCompleteSymbolReferences(classSymbol, program, scopes)
  ) {
    return false;
  }

  const [state, setter] = stateTuple.elements;
  const stateSymbol = state && scopes.symbolFor(state);
  const setterSymbol = setter && scopes.symbolFor(setter);
  if (
    !stateSymbol?.references.length ||
    !setterSymbol ||
    setterSymbol.references.length > 0 ||
    !hasCompleteSymbolReferences(stateSymbol, program, scopes) ||
    !hasCompleteSymbolReferences(setterSymbol, program, scopes)
  ) {
    return false;
  }
  const safeSetters = getClosedSetterNames(declaration);
  if (!safeSetters?.size || hasPossibleRuntimeAccess(scopes)) return false;
  if (
    !stateSymbol.references.every((reference) => {
      const root = findTransparentExpressionRoot(reference.identifier);
      const member = root.parent;
      if (
        reference.flag !== "read" ||
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== root
      ) {
        return false;
      }
      const property = getStaticPropertyName(member);
      const assignment = findTransparentExpressionRoot(member).parent;
      return (
        property !== null &&
        safeSetters.has(property) &&
        isNodeOfType(assignment, "AssignmentExpression") &&
        assignment.operator === "=" &&
        stripParenExpression(assignment.left) === member
      );
    })
  )
    return false;

  if (containsPotentialDirectEval(program)) return false;
  const aliases = getEquivalentSymbols(receiver, scopes);
  const aliasDeclarations = new Set(aliases.map((alias) => alias.declarationNode));
  return (
    aliases.length > 0 &&
    aliases.every(
      (alias) =>
        getDirectConstInitializer(alias) !== null &&
        !isNodeOfType(alias.declarationNode.parent?.parent, "ExportNamedDeclaration") &&
        hasCompleteSymbolReferences(alias, program, scopes) &&
        alias.references.every((reference) => {
          if (reference.flag !== "read") return false;
          if (reference.identifier === receiver) return true;
          const use = findTransparentExpressionRoot(reference.identifier);
          const target = use.parent;
          return (
            isNodeOfType(target, "VariableDeclarator") &&
            aliasDeclarations.has(target) &&
            target.init === use
          );
        }),
    )
  );
};
