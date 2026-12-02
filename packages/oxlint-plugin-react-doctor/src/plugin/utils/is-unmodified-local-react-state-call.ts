import { isFiniteCharacterMapLookup } from "./is-finite-character-map-lookup.js";
import { CANONICAL_REACT_REQUIRE_ARGUMENT_COUNT } from "../constants/react.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getEquivalentSymbols } from "./get-equivalent-symbols.js";
import { getGlobalRequireModuleSource } from "./get-global-require-module-source.js";
import { getImportDeclarationForSymbol } from "./get-import-declaration-for-symbol.js";
import { getRuntimeStaticDependencySource } from "./get-runtime-static-dependency-source.js";
import {
  isProvenGlobalNamespaceReference,
  isProvenGlobalObjectReference,
} from "./is-proven-global-namespace-reference.js";
import { getResolvedStaticPropertyName } from "./get-resolved-static-property-name.js";
import { getRootIdentifier } from "./get-root-identifier.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { hasReactDefaultProviderMutation } from "./has-react-default-provider-mutation.js";
import { hasPossibleStaticPropertyMutationOrEscape } from "./has-static-property-write-before.js";
import { isClosedLiteralObjectFreezeReference } from "./is-closed-literal-object-freeze-reference.js";
import { isBindingAssignmentTarget } from "./is-binding-assignment-target.js";
import { hasRuntimeValueBinding } from "./has-runtime-value-binding.js";
import { isErasedTypeScriptBinding } from "./is-erased-typescript-binding.js";
import { isNumericDataMemberAccess } from "./is-numeric-data-member-access.js";
import { isMemberMutationTarget } from "./is-member-mutation-target.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isNonEscapingReactApiReference } from "./is-non-escaping-react-api-reference.js";
import { isReactApiCall } from "./is-react-api-call.js";
import { isProvenUnmodifiedReactApiCall } from "./is-proven-unmodified-react-api-call.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { resolveConstIdentifierAlias } from "./resolve-const-identifier-alias.js";
import { walkAst } from "./walk-ast.js";

const PROVIDER_GLOBAL_NAMES = new Set([
  "require",
  "module",
  "process",
  "Function",
  "eval",
  "Object",
  "Reflect",
  "globalThis",
  "global",
  "window",
  "self",
]);

interface LocalReactStateCallOptions {
  readonly hookName?: "useState" | "useReducer";
  readonly allowNumericDataAccess?: boolean;
  readonly allowDataOperations?: boolean;
  readonly readonlyStateIndexAccess?: EsTreeNode | null;
  readonly allowFiniteCharacterMapLookup?: boolean;
  readonly propTypesObjectValidator?: (node: EsTreeNode) => boolean;
  readonly propTypesObjectValidatorGeneration?: number;
}

interface LocalReactStateProviderHazard {
  readonly generation?: number;
  readonly hasHazard: boolean;
}

interface LocalReactStateProgramFacts {
  providerCalls: Map<SymbolDescriptor, boolean>;
  hasProviderMutation: boolean | null;
  providerSymbolIds: Set<number> | null;
  dataOperationProviderHazards: LocalReactStateProgramFacts["providerHazards"];
  providerHazards: Map<
    EsTreeNode | null,
    Map<
      boolean,
      Map<
        boolean,
        Map<LocalReactStateCallOptions["propTypesObjectValidator"], LocalReactStateProviderHazard>
      >
    >
  >;
}

const stateProgramFacts = new WeakMap<
  ScopeAnalysis,
  WeakMap<EsTreeNode, LocalReactStateProgramFacts>
>();
const reducerProgramFacts = new WeakMap<
  ScopeAnalysis,
  WeakMap<EsTreeNode, LocalReactStateProgramFacts>
>();

export const isUnmodifiedLocalReactStateCall = (
  call: EsTreeNode,
  scopes: ScopeAnalysis,
  options: LocalReactStateCallOptions = {},
): boolean => {
  const hookName = options.hookName ?? "useState";
  if (!isNodeOfType(call, "CallExpression")) return false;
  const callee = stripParenExpression(call.callee);
  const receiver = getRootIdentifier(callee);
  const symbol = receiver ? scopes.symbolFor(receiver) : null;
  if (!receiver || !symbol) return false;
  const programFacts = hookName === "useReducer" ? reducerProgramFacts : stateProgramFacts;
  let scopeFacts = programFacts.get(scopes);
  if (!scopeFacts) {
    scopeFacts = new WeakMap();
    programFacts.set(scopes, scopeFacts);
  }
  const program = scopes.rootScope.node;
  let facts = scopeFacts.get(program);
  if (!facts) {
    facts = {
      providerCalls: new Map(),
      hasProviderMutation: null,
      providerSymbolIds: null,
      providerHazards: new Map(),
      dataOperationProviderHazards: new Map(),
    };
    scopeFacts.set(program, facts);
  }
  const importDeclaration = getImportDeclarationForSymbol(symbol);
  let allowedRequire: EsTreeNode | null = null;
  if (importDeclaration) {
    if (
      importDeclaration.importKind === "type" ||
      (isNodeOfType(symbol.declarationNode, "ImportSpecifier") &&
        symbol.declarationNode.importKind === "type") ||
      !isReactApiCall(call, hookName, scopes)
    ) {
      return false;
    }
    let validProvider = facts.providerCalls.get(symbol);
    if (validProvider === undefined) {
      validProvider = isProvenUnmodifiedReactApiCall(call, hookName, scopes);
      facts.providerCalls.set(symbol, validProvider);
    }
    if (!validProvider) return false;
  } else {
    const declaration = symbol.declarationNode;
    const initializer = symbol.initializer ? stripParenExpression(symbol.initializer) : null;
    if (
      !isNodeOfType(callee, "MemberExpression") ||
      stripParenExpression(callee.object) !== receiver ||
      getStaticPropertyName(callee) !== hookName ||
      symbol.kind !== "const" ||
      !isNodeOfType(declaration, "VariableDeclarator") ||
      declaration.id !== symbol.bindingIdentifier ||
      !isNodeOfType(initializer, "CallExpression") ||
      initializer.arguments.length !== CANONICAL_REACT_REQUIRE_ARGUMENT_COUNT ||
      initializer.optional ||
      initializer.range[1] > call.range[0] ||
      getGlobalRequireModuleSource(initializer, scopes) !== "react"
    ) {
      return false;
    }
    let validProvider = facts.providerCalls.get(symbol);
    if (validProvider === undefined) {
      validProvider = !(
        symbol.references.some((reference) => {
          if (reference.flag !== "read" || isBindingAssignmentTarget(reference.identifier)) {
            return true;
          }
          const referenceRoot = findTransparentExpressionRoot(reference.identifier);
          const member = referenceRoot.parent;
          if (!isNodeOfType(member, "MemberExpression") || member.object !== referenceRoot) {
            return true;
          }
          const propertyName = getStaticPropertyName(member);
          return (
            propertyName === null ||
            propertyName === "default" ||
            (propertyName === hookName && !isNonEscapingReactApiReference(member))
          );
        }) || hasPossibleStaticPropertyMutationOrEscape(receiver, hookName, scopes)
      );
      facts.providerCalls.set(symbol, validProvider);
    }
    if (!validProvider) return false;
    allowedRequire = initializer;
  }
  if (facts.hasProviderMutation === null) {
    facts.hasProviderMutation = hasReactDefaultProviderMutation(hookName, scopes);
  }
  if (facts.hasProviderMutation) return false;
  if (!facts.providerSymbolIds) {
    facts.providerSymbolIds = new Set();
    for (const provider of scopes.rootScope.symbols) {
      const declaration = getImportDeclarationForSymbol(provider);
      if (declaration?.source.value !== "react") continue;
      for (const equivalent of getEquivalentSymbols(provider.bindingIdentifier, scopes)) {
        facts.providerSymbolIds.add(equivalent.id);
      }
    }
  }
  const hazardsByRequire = options.allowDataOperations
    ? facts.dataOperationProviderHazards
    : facts.providerHazards;
  let providerHazards = hazardsByRequire.get(allowedRequire);
  if (!providerHazards) {
    providerHazards = new Map();
    hazardsByRequire.set(allowedRequire, providerHazards);
  }
  const allowNumericDataAccess = Boolean(options.allowNumericDataAccess);
  let finiteCharacterMapHazards = providerHazards.get(allowNumericDataAccess);
  if (!finiteCharacterMapHazards) {
    finiteCharacterMapHazards = new Map();
    providerHazards.set(allowNumericDataAccess, finiteCharacterMapHazards);
  }
  const allowFiniteCharacterMapLookup = Boolean(options.allowFiniteCharacterMapLookup);
  let hazardsByValidator = finiteCharacterMapHazards.get(allowFiniteCharacterMapLookup);
  if (!hazardsByValidator) {
    hazardsByValidator = new Map();
    finiteCharacterMapHazards.set(allowFiniteCharacterMapLookup, hazardsByValidator);
  }
  const shouldCacheProviderHazard =
    !options.readonlyStateIndexAccess &&
    (!options.propTypesObjectValidator || options.propTypesObjectValidatorGeneration !== undefined);
  const cachedHazard = shouldCacheProviderHazard
    ? hazardsByValidator.get(options.propTypesObjectValidator)
    : undefined;
  if (cachedHazard && cachedHazard.generation === options.propTypesObjectValidatorGeneration)
    return !cachedHazard.hasHazard;
  const providerSymbolIds = new Set(facts.providerSymbolIds);
  if (allowedRequire) providerSymbolIds.add(symbol.id);
  let hasProviderHazard = false;
  let hasOrdinaryDataOperation = false;
  walkAst(scopes.rootScope.node, (child) => {
    if (hasProviderHazard) return false;
    const objectReference =
      options.allowDataOperations && isNodeOfType(child, "Identifier") && child.name === "Object"
        ? findTransparentExpressionRoot(child)
        : null;
    const member = objectReference?.parent;
    const memberRoot = isNodeOfType(member, "MemberExpression")
      ? findTransparentExpressionRoot(member)
      : null;
    const invocation = memberRoot?.parent;
    const isObjectDataCall = Boolean(
      options.allowDataOperations &&
      isNodeOfType(child, "Identifier") &&
      child.name === "Object" &&
      isNodeOfType(member, "MemberExpression") &&
      member.object === objectReference &&
      !member.optional &&
      (getStaticPropertyName(member) === "keys" ||
        getStaticPropertyName(member) === "values" ||
        getStaticPropertyName(member) === "entries") &&
      isNodeOfType(invocation, "CallExpression") &&
      invocation.callee === memberRoot &&
      !invocation.optional,
    );
    const dataPattern =
      isNodeOfType(child, "Property") && isNodeOfType(child.parent, "ObjectPattern")
        ? child.parent
        : null;
    const dataDeclaration = dataPattern?.parent;
    const dataSource =
      isNodeOfType(child, "MemberExpression") && child.computed && !isMemberMutationTarget(child)
        ? child.object
        : isNodeOfType(child, "Property") &&
            child.computed &&
            dataPattern &&
            isNodeOfType(dataDeclaration, "VariableDeclarator") &&
            dataDeclaration.id === dataPattern
          ? dataDeclaration.init
          : null;
    const dataReceiver = options.allowDataOperations ? getRootIdentifier(dataSource) : null;
    const dataBinding = dataReceiver
      ? resolveConstIdentifierAlias(dataReceiver, scopes, true)
      : null;
    const dataKey = isNodeOfType(child, "MemberExpression")
      ? child.property
      : isNodeOfType(child, "Property")
        ? child.key
        : null;
    const isLocalDataAccess =
      dataBinding?.kind === "parameter" &&
      !providerSymbolIds.has(dataBinding.id) &&
      isNodeOfType(dataKey, "Identifier") &&
      scopes.symbolFor(dataKey)?.kind === "parameter";
    if (isObjectDataCall || isLocalDataAccess) hasOrdinaryDataOperation = true;
    if (isNodeOfType(child, "Identifier") && PROVIDER_GLOBAL_NAMES.has(child.name)) {
      const binding = scopes.symbolFor(child);
      if (
        binding &&
        scopes.referenceFor(child) &&
        isErasedTypeScriptBinding(binding) &&
        !hasRuntimeValueBinding(binding)
      ) {
        hasProviderHazard = true;
        return false;
      }
    }
    const dependency =
      getRuntimeStaticDependencySource(child) ?? getGlobalRequireModuleSource(child, scopes);
    if (
      dependency === "module" ||
      dependency === "node:module" ||
      isProvenGlobalNamespaceReference(child, "module", scopes)
    ) {
      hasProviderHazard = true;
    }
    if (isProvenGlobalNamespaceReference(child, "process", scopes)) {
      const referenceRoot = findTransparentExpressionRoot(child);
      const member = referenceRoot.parent;
      if (
        !isNodeOfType(member, "MemberExpression") ||
        member.object !== referenceRoot ||
        getStaticPropertyName(member) !== "env" ||
        isMemberMutationTarget(member)
      ) {
        hasProviderHazard = true;
      }
    }
    if (
      isNodeOfType(child, "WithStatement") ||
      isNodeOfType(child, "ImportExpression") ||
      isProvenGlobalNamespaceReference(child, "Function", scopes) ||
      isProvenGlobalNamespaceReference(child, "eval", scopes) ||
      (isProvenGlobalNamespaceReference(child, "Object", scopes) &&
        !isClosedLiteralObjectFreezeReference(child, scopes) &&
        !options.propTypesObjectValidator?.(child) &&
        !isObjectDataCall) ||
      isProvenGlobalNamespaceReference(child, "Reflect", scopes)
    ) {
      hasProviderHazard = true;
    }
    if (isProvenGlobalObjectReference(child, scopes)) {
      const referenceRoot = findTransparentExpressionRoot(child);
      const member = referenceRoot.parent;
      const propertyName = isNodeOfType(member, "MemberExpression")
        ? getResolvedStaticPropertyName(member, scopes)
        : null;
      if (
        propertyName === null ||
        propertyName === "Function" ||
        propertyName === "eval" ||
        propertyName === "Object" ||
        propertyName === "Reflect" ||
        propertyName === "module" ||
        propertyName === "process" ||
        propertyName === "require"
      ) {
        hasProviderHazard = true;
      }
    }
    if (
      (isNodeOfType(child, "MemberExpression") ||
        (isNodeOfType(child, "Property") && isNodeOfType(child.parent, "ObjectPattern"))) &&
      child.computed &&
      getResolvedStaticPropertyName(child, scopes, {
        allowConstNumericLiteral: true,
        allowConstTemplateLiteral: true,
        stringifyNonStringLiterals: true,
      }) === null &&
      child !== options.readonlyStateIndexAccess &&
      !(options.allowNumericDataAccess && isNumericDataMemberAccess(child, scopes)) &&
      !isLocalDataAccess &&
      !(options.allowFiniteCharacterMapLookup && isFiniteCharacterMapLookup(child, scopes))
    ) {
      hasProviderHazard = true;
    }
    if (
      (isNodeOfType(child, "MemberExpression") ||
        (isNodeOfType(child, "Property") && isNodeOfType(child.parent, "ObjectPattern"))) &&
      getResolvedStaticPropertyName(child, scopes) === "constructor"
    ) {
      const constructorRoot = findTransparentExpressionRoot(child);
      const metadata = constructorRoot.parent;
      const metadataRoot = isNodeOfType(metadata, "MemberExpression")
        ? findTransparentExpressionRoot(metadata)
        : null;
      const consumer = metadataRoot?.parent;
      if (
        !isNodeOfType(child, "MemberExpression") ||
        !isNodeOfType(metadata, "MemberExpression") ||
        metadata.object !== constructorRoot ||
        (getStaticPropertyName(metadata) !== "name" &&
          getStaticPropertyName(metadata) !== "length") ||
        isMemberMutationTarget(metadata) ||
        (isNodeOfType(consumer, "CallExpression") && consumer.callee === metadataRoot)
      ) {
        hasProviderHazard = true;
      }
    }
    if (isNodeOfType(child, "Identifier") && scopes.isGlobalReference(child)) {
      if (child.name === "require") {
        const referenceRoot = findTransparentExpressionRoot(child);
        const invocation = referenceRoot.parent;
        if (
          !isNodeOfType(invocation, "CallExpression") ||
          invocation.callee !== referenceRoot ||
          invocation.optional ||
          invocation.arguments.length !== CANONICAL_REACT_REQUIRE_ARGUMENT_COUNT ||
          !isNodeOfType(invocation.arguments[0], "Literal") ||
          typeof invocation.arguments[0].value !== "string"
        ) {
          hasProviderHazard = true;
        }
      }
    }
    if (
      isNodeOfType(child, "CallExpression") &&
      child !== allowedRequire &&
      getGlobalRequireModuleSource(child, scopes) === "react"
    ) {
      hasProviderHazard = true;
    }
    if (!isNodeOfType(child, "MemberExpression") || !isMemberMutationTarget(child)) return;
    const identifier = getRootIdentifier(child.object);
    const provider = identifier ? scopes.symbolFor(identifier) : null;
    const propertyName = getStaticPropertyName(child);
    if (
      provider &&
      providerSymbolIds.has(provider.id) &&
      (propertyName === null || propertyName === hookName)
    ) {
      hasProviderHazard = true;
    }
  });
  if (options.allowDataOperations && !hasOrdinaryDataOperation) hasProviderHazard = true;
  if (shouldCacheProviderHazard)
    hazardsByValidator.set(options.propTypesObjectValidator, {
      generation: options.propTypesObjectValidatorGeneration,
      hasHazard: hasProviderHazard,
    });
  return !hasProviderHazard;
};
