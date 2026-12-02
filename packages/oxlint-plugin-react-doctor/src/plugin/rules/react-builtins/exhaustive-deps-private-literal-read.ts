import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { getStaticKeyName } from "../../utils/get-static-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { getRuntimeStaticDependencySource } from "../../utils/get-runtime-static-dependency-source.js";
import { resolveImportedApiReference } from "../../utils/resolve-imported-api-reference.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { walkAst } from "../../utils/walk-ast.js";
import { unwrapExpression } from "./exhaustive-deps-low-level.js";

const opaqueModuleAccessByProgram = new WeakMap<EsTreeNode, boolean>();

const hasOpaqueModuleAccess = (program: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const cached = opaqueModuleAccessByProgram.get(program);
  if (cached !== undefined) return cached;
  let hasOpaqueAccess = false;
  walkAst(program, (node) => {
    if (hasOpaqueAccess) return false;
    if (
      (isNodeOfType(node, "ImportDeclaration") &&
        getRuntimeStaticDependencySource(node) === "react" &&
        node.specifiers.some(
          (specifier) =>
            !isNodeOfType(specifier, "ImportSpecifier") || getImportedName(specifier) === "default",
        )) ||
      isNodeOfType(node, "ImportExpression") ||
      (isNodeOfType(node, "TSImportEqualsDeclaration") && node.importKind !== "type") ||
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "Identifier") &&
        (node.name === "require" || node.name === "module") &&
        scopes.isGlobalReference(node))
    ) {
      hasOpaqueAccess = true;
    }
    if (isNodeOfType(node, "CallExpression")) {
      const callee = unwrapExpression(node.callee);
      if (isNodeOfType(callee, "Identifier") && callee.name === "eval") hasOpaqueAccess = true;
    }
  });
  opaqueModuleAccessByProgram.set(program, hasOpaqueAccess);
  return hasOpaqueAccess;
};

const isPrimitiveLiteral = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "Literal") &&
  !("regex" in node) &&
  (node.value === null ||
    typeof node.value === "number" ||
    typeof node.value === "string" ||
    typeof node.value === "boolean" ||
    typeof node.value === "bigint");

const getMemoResult = (callback: EsTreeNode): EsTreeNode | null => {
  if (
    (!isNodeOfType(callback, "ArrowFunctionExpression") &&
      !isNodeOfType(callback, "FunctionExpression")) ||
    callback.params.length !== 0 ||
    callback.async ||
    callback.generator
  ) {
    return null;
  }
  const body = callback.body;
  if (!isNodeOfType(body, "BlockStatement")) return unwrapExpression(body);
  const statement = body.body[0];
  return body.body.length === 1 && isNodeOfType(statement, "ReturnStatement") && statement.argument
    ? unwrapExpression(statement.argument)
    : null;
};

export const resolvePrivateLiteralReadSourceKeys = (
  symbol: SymbolDescriptor,
  callback: EsTreeNode,
  hookCall: EsTreeNode,
  declaredSymbols: ReadonlySet<SymbolDescriptor>,
  scopes: ScopeAnalysis,
): ReadonlySet<string> | null => {
  if (!isNodeOfType(hookCall, "CallExpression") || hookCall.optional) return null;
  const callee = unwrapExpression(hookCall.callee);
  if (!isNodeOfType(callee, "Identifier")) return null;
  const hookSymbol = scopes.symbolFor(callee);
  if (!isNodeOfType(hookSymbol?.declarationNode, "ImportSpecifier")) return null;
  const hook = resolveImportedApiReference(callee, scopes);
  if (hook?.source !== "react" || hook.importedName !== "useMemo") return null;
  const initializer = getDirectConstInitializer(symbol);
  if (!initializer) return null;
  const conditional = unwrapExpression(initializer);
  if (!isNodeOfType(conditional, "ConditionalExpression")) return null;
  const owner = findEnclosingFunction(symbol.bindingIdentifier);
  const declaration = symbol.declarationNode.parent;
  const ownerBody = declaration?.parent;
  if (
    !owner ||
    !isNodeOfType(ownerBody, "BlockStatement") ||
    ownerBody.parent !== owner ||
    findEnclosingFunction(hookCall) !== owner ||
    findTransparentExpressionRoot(callback).parent !== hookCall ||
    symbol.declarationNode.range[1] >= hookCall.range[0]
  ) {
    return null;
  }
  const program = scopes.rootScope.node;
  if (
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module" ||
    !program.body.some((node) => isNodeOfType(node, "ImportDeclaration")) ||
    hasOpaqueModuleAccess(program, scopes)
  ) {
    return null;
  }
  const consequent = unwrapExpression(conditional.consequent);
  const alternate = unwrapExpression(conditional.alternate);
  const hasArrayBranches =
    isNodeOfType(consequent, "ArrayExpression") && isNodeOfType(alternate, "ArrayExpression");
  const hasRecordBranches =
    isNodeOfType(consequent, "ObjectExpression") && isNodeOfType(alternate, "ObjectExpression");
  if (!hasArrayBranches && !hasRecordBranches) return null;
  const result = getMemoResult(callback);
  if (!result) return null;
  const packed = isNodeOfType(result, "ArrayExpression") ? result : null;
  const observedIndices = new Set<number>();
  const observedProperties = new Set<string>();
  const ownReadIdentifiers = new Set<EsTreeNode>();
  for (const element of packed?.elements ?? [result]) {
    if (!element) return null;
    const read = unwrapExpression(element);
    if (packed && isPrimitiveLiteral(read)) continue;
    if (!isNodeOfType(read, "MemberExpression") || read.optional) return null;
    const receiver = unwrapExpression(read.object);
    if (!isNodeOfType(receiver, "Identifier") || scopes.symbolFor(receiver) !== symbol) return null;
    ownReadIdentifiers.add(receiver);
    if (hasRecordBranches) {
      if (read.computed && !isNodeOfType(read.property, "Literal")) return null;
      const propertyName = getStaticPropertyName(read);
      if (propertyName === null || propertyName === "__proto__") return null;
      observedProperties.add(propertyName);
      continue;
    }
    if (!hasArrayBranches) return null;
    if (
      !read.computed &&
      isNodeOfType(read.property, "Identifier") &&
      read.property.name === "length"
    ) {
      continue;
    }
    const index = unwrapExpression(read.property);
    if (
      !read.computed ||
      !isNodeOfType(index, "Literal") ||
      typeof index.value !== "number" ||
      !Number.isInteger(index.value) ||
      index.value < 0 ||
      index.value >= consequent.elements.length ||
      index.value >= alternate.elements.length
    ) {
      return null;
    }
    observedIndices.add(index.value);
  }
  if (
    ownReadIdentifiers.size === 0 ||
    ownReadIdentifiers.size !== symbol.references.length ||
    symbol.references.some(
      (reference) => reference.flag !== "read" || !ownReadIdentifiers.has(reference.identifier),
    )
  ) {
    return null;
  }
  const sourceKeys = new Set<string>();
  const checkedSources = new Set<SymbolDescriptor>();
  const checkSource = (expression: EsTreeNode, isObserved: boolean): boolean => {
    const source = unwrapExpression(expression);
    if (isPrimitiveLiteral(source)) return true;
    if (!isNodeOfType(source, "Identifier")) return false;
    const sourceSymbol = scopes.symbolFor(source);
    if (
      !sourceSymbol ||
      (sourceSymbol.kind !== "parameter" && sourceSymbol.kind !== "const") ||
      (isObserved && !declaredSymbols.has(sourceSymbol))
    ) {
      return false;
    }
    if (!checkedSources.has(sourceSymbol)) {
      if (
        findEnclosingFunction(sourceSymbol.bindingIdentifier) !== owner ||
        sourceSymbol.references.some((reference) => reference.flag !== "read")
      ) {
        return false;
      }
      checkedSources.add(sourceSymbol);
    }
    if (isObserved) sourceKeys.add(sourceSymbol.name);
    return true;
  };
  if (!checkSource(conditional.test, true)) return null;
  if (hasArrayBranches) {
    for (const branch of [consequent, alternate]) {
      for (const [index, element] of branch.elements.entries()) {
        if (!element || !checkSource(element, observedIndices.has(index))) return null;
      }
    }
  } else if (hasRecordBranches) {
    for (const branch of [consequent, alternate]) {
      const ownFields = new Set<string>();
      for (const property of branch.properties) {
        if (
          !isNodeOfType(property, "Property") ||
          property.computed ||
          property.method ||
          property.kind !== "init"
        ) {
          return null;
        }
        const name = getStaticKeyName(property.key);
        if (
          name === null ||
          name === "__proto__" ||
          ownFields.has(name) ||
          !checkSource(property.value, observedProperties.has(name))
        ) {
          return null;
        }
        ownFields.add(name);
      }
      if ([...observedProperties].some((name) => !ownFields.has(name))) return null;
    }
  }
  return sourceKeys;
};
