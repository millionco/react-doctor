import { FUNCTION_RESOLUTION_MAX_DEPTH } from "../constants/thresholds.js";
import { analyzeScopes, type ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { getDirectConstInitializer } from "./get-direct-const-initializer.js";
import { getGlobalRequireModuleSource } from "./get-global-require-module-source.js";
import { getSingleReturnExpression } from "./get-single-return-expression.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isReactHookName } from "./is-react-hook-name.js";
import { parseSourceFile } from "./parse-source-file.js";
import { resolveRelativeCommonJsFile } from "./resolve-relative-common-js-file.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const protectedGlobals = new Set([
  "Array",
  "Function",
  "Reflect",
  "String",
  "arguments",
  "eval",
  "global",
  "globalThis",
  "window",
]);

const passiveRequiredModules = new Set(["node:path", "node:util", "path", "util"]);
const prototypePropertyNames = new Set(["__proto__", "constructor", "prototype"]);

const isGlobal = (node: EsTreeNode, name: string, scopes: ScopeAnalysis): boolean =>
  isNodeOfType(node, "Identifier") && node.name === name && scopes.isGlobalReference(node);

const getPriorConst = (node: EsTreeNode, scopes: ScopeAnalysis): EsTreeNode | null => {
  if (!isNodeOfType(node, "Identifier")) return null;
  const symbol = scopes.symbolFor(node);
  if (
    !symbol ||
    symbol.declarationNode.range[0] >= node.range[0] ||
    symbol.references.some((reference) => reference.flag !== "read")
  ) {
    return null;
  }
  return getDirectConstInitializer(symbol);
};

const getPrimitiveKind = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  depth = 0,
): "string" | "other" | null => {
  if (depth >= FUNCTION_RESOLUTION_MAX_DEPTH) return null;
  const expression = stripParenExpression(node);
  if (isNodeOfType(expression, "Literal")) {
    if ("regex" in expression) return null;
    const { value } = expression;
    if (typeof value === "string") return "string";
    return value === null || typeof value !== "object" ? "other" : null;
  }
  if (isNodeOfType(expression, "TemplateLiteral")) {
    return expression.expressions.every(
      (value) => getPrimitiveKind(value, scopes, depth + 1) !== null,
    )
      ? "string"
      : null;
  }
  if (isNodeOfType(expression, "BinaryExpression") && expression.operator === "+") {
    const left = getPrimitiveKind(expression.left, scopes, depth + 1);
    const right = getPrimitiveKind(expression.right, scopes, depth + 1);
    if (left === null || right === null) return null;
    return left === "string" || right === "string" ? "string" : "other";
  }
  const initializer = getPriorConst(expression, scopes);
  return initializer ? getPrimitiveKind(initializer, scopes, depth + 1) : null;
};

const getNamedFunction = (node: EsTreeNode, scopes: ScopeAnalysis) => {
  if (!isNodeOfType(node, "Identifier")) return null;
  const symbol = scopes.symbolFor(node);
  if (!symbol || symbol.references.some((reference) => reference.flag !== "read")) return null;
  const candidate =
    symbol.kind === "function" ? symbol.declarationNode : getPriorConst(node, scopes);
  return isFunctionLike(candidate) && !candidate.async && !candidate.generator ? candidate : null;
};

const isPlainMember = (
  node: EsTreeNode,
  name: string,
): node is EsTreeNodeOfType<"MemberExpression"> =>
  isNodeOfType(node, "MemberExpression") &&
  !node.optional &&
  !node.computed &&
  getStaticPropertyKeyName(node) === name;

const getNamedMemberCall = (
  node: EsTreeNode,
  name: string,
): EsTreeNodeOfType<"MemberExpression"> | null =>
  isNodeOfType(node, "CallExpression") && !node.optional && isPlainMember(node.callee, name)
    ? node.callee
    : null;

const isLiteralStringArgument = (
  node: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  if (node.arguments.length !== 1 || isNodeOfType(node.arguments[0], "SpreadElement")) return false;
  const argument = stripParenExpression(node.arguments[0]);
  const literal = getPriorConst(argument, scopes) ?? argument;
  return isNodeOfType(literal, "Literal") && typeof literal.value === "string";
};

const isStringUtility = (
  node: EsTreeNode,
  scopes: ScopeAnalysis,
  dispatchesOnProvenString: boolean,
): boolean => {
  const operation = getNamedFunction(node, scopes);
  if (
    !operation ||
    operation.params.length !== 1 ||
    !isNodeOfType(operation.params[0], "Identifier")
  ) {
    return false;
  }
  const parameter = scopes.symbolFor(operation.params[0]);
  const returned = getSingleReturnExpression(operation);
  if (!parameter || !returned) return false;
  const result = stripParenExpression(returned);
  if (isNodeOfType(result, "Identifier")) return scopes.symbolFor(result) === parameter;
  if (
    !dispatchesOnProvenString ||
    !isNodeOfType(result, "CallExpression") ||
    !isLiteralStringArgument(result, scopes)
  ) {
    return false;
  }
  const join = getNamedMemberCall(result, "join");
  if (!join) return false;
  const splitCall = stripParenExpression(join.object);
  if (!isNodeOfType(splitCall, "CallExpression") || !isLiteralStringArgument(splitCall, scopes)) {
    return false;
  }
  const split = getNamedMemberCall(splitCall, "split");
  return (
    split !== null &&
    isNodeOfType(split.object, "Identifier") &&
    scopes.symbolFor(split.object) === parameter
  );
};

const isSelectorTest = (node: EsTreeNode, scopes: ScopeAnalysis, depth = 0): boolean => {
  if (depth >= FUNCTION_RESOLUTION_MAX_DEPTH) return false;
  const test = stripParenExpression(node);
  if (isNodeOfType(test, "Literal")) return true;
  const initializer = getPriorConst(test, scopes);
  if (initializer) return isSelectorTest(initializer, scopes, depth + 1);
  if (isNodeOfType(test, "UnaryExpression") && test.operator === "!") {
    return isSelectorTest(test.argument, scopes, depth + 1);
  }
  if (
    isNodeOfType(test, "LogicalExpression") ||
    (isNodeOfType(test, "BinaryExpression") && (test.operator === "===" || test.operator === "!=="))
  ) {
    return (
      isSelectorTest(test.left, scopes, depth + 1) && isSelectorTest(test.right, scopes, depth + 1)
    );
  }
  if (isNodeOfType(test, "MemberExpression") && !test.optional) {
    return (
      (isPlainMember(test, "platform") && isGlobal(test.object, "process", scopes)) ||
      (getStaticPropertyKeyName(test, { allowComputedString: true }) !== null &&
        isPlainMember(test.object, "env") &&
        isGlobal(test.object.object, "process", scopes))
    );
  }
  if (!isNodeOfType(test, "CallExpression") || test.optional || test.arguments.length !== 0) {
    return false;
  }
  const predicate = getNamedFunction(test.callee, scopes);
  const returned = predicate?.params.length === 0 && getSingleReturnExpression(predicate);
  return Boolean(returned && isSelectorTest(returned, scopes, depth + 1));
};

const getOwnProperties = (node: EsTreeNode): Map<string, EsTreeNode> | null => {
  if (!isNodeOfType(node, "ObjectExpression")) return null;
  const properties = new Map<string, EsTreeNode>();
  for (const property of node.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.computed) {
      return null;
    }
    const name = getStaticPropertyKeyName(property);
    if (!name || name === "__proto__" || properties.has(name)) return null;
    properties.set(name, property.value);
  }
  return properties;
};

const getUtilityTarget = (node: EsTreeNode, scopes: ScopeAnalysis): EsTreeNode | null => {
  if (!isNodeOfType(node, "CallExpression") || node.arguments.length !== 2) return null;
  const assign = getNamedMemberCall(node, "assign");
  if (!assign || !isGlobal(assign.object, "Object", scopes)) return null;
  const [target, modifiers] = node.arguments;
  const properties = getOwnProperties(modifiers);
  if (
    !isNodeOfType(target, "Identifier") ||
    !properties ||
    [...properties.values()].some((value) => !getNamedFunction(value, scopes))
  ) {
    return null;
  }
  return target;
};

const getModulePublication = (program: EsTreeNodeOfType<"Program">, scopes: ScopeAnalysis) => {
  const last = program.body.at(-1);
  if (!isNodeOfType(last, "ExpressionStatement")) return null;
  const publication = last.expression;
  return isNodeOfType(publication, "AssignmentExpression") &&
    publication.operator === "=" &&
    isPlainMember(publication.left, "exports") &&
    isNodeOfType(publication.left.object, "Identifier") &&
    isGlobal(publication.left.object, "module", scopes)
    ? { publication, owner: publication.left.object }
    : null;
};

const hasOrdinaryBindings = (
  program: EsTreeNodeOfType<"Program">,
  scopes: ScopeAnalysis,
  capturedRequire: EsTreeNode | null,
): boolean => {
  const provider = capturedRequire === null;
  const modulePublication = getModulePublication(program, scopes);
  if (!modulePublication) return false;
  let supported = true;
  walkAst(program, (node) => {
    if (!supported) return false;
    if (
      node.type.startsWith("Export") ||
      node.type.startsWith("JSX") ||
      node.type.startsWith("TS") ||
      isNodeOfType(node, "ImportDeclaration") ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "MetaProperty") ||
      (isNodeOfType(node, "AwaitExpression") && !findEnclosingFunction(node)) ||
      isNodeOfType(node, "WithStatement")
    ) {
      supported = false;
    }
    if (
      (isNodeOfType(node, "AssignmentExpression") && node !== modulePublication.publication) ||
      isNodeOfType(node, "UpdateExpression") ||
      ((isNodeOfType(node, "ForInStatement") || isNodeOfType(node, "ForOfStatement")) &&
        !isNodeOfType(node.left, "VariableDeclaration")) ||
      (isNodeOfType(node, "UnaryExpression") && node.operator === "delete")
    ) {
      supported = false;
    }
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const name = getStaticPropertyKeyName(node, { allowComputedString: true });
      if (name === null || prototypePropertyNames.has(name)) supported = false;
    }
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    if (node.name === "Object" && provider) {
      const member = node.parent;
      const call = member?.parent;
      supported = Boolean(isNodeOfType(call, "CallExpression") && getUtilityTarget(call, scopes));
    } else if (node.name === "require" && !provider) {
      const call = node.parent;
      const source =
        isNodeOfType(call, "CallExpression") && call.callee === node && !call.optional
          ? getGlobalRequireModuleSource(call, scopes)
          : null;
      supported =
        call === capturedRequire ||
        (source !== null &&
          passiveRequiredModules.has(source) &&
          isNodeOfType(call, "CallExpression") &&
          call.arguments.length === 1);
    } else if (node.name === "module") {
      supported = node === modulePublication.owner;
    } else if (node.name === "process" && !provider) {
      supported = false;
    } else if (
      protectedGlobals.has(node.name) ||
      node.name === "exports" ||
      node.name === "require" ||
      node.name === "Object"
    ) {
      supported = false;
    }
  });
  return supported;
};

const isPassiveInitializer = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const value = stripParenExpression(node);
  if (isNodeOfType(value, "Literal") || isFunctionLike(value)) return true;
  if (
    isNodeOfType(value, "TemplateLiteral") ||
    (isNodeOfType(value, "BinaryExpression") && value.operator === "+")
  ) {
    return getPrimitiveKind(value, scopes) !== null;
  }
  return (
    isNodeOfType(value, "ConditionalExpression") &&
    isSelectorTest(value.test, scopes) &&
    getNamedFunction(value.consequent, scopes) !== null &&
    getNamedFunction(value.alternate, scopes) !== null
  );
};

const hasPassivePrefix = (
  program: EsTreeNodeOfType<"Program">,
  binding: EsTreeNodeOfType<"VariableDeclarator">,
  scopes: ScopeAnalysis,
): boolean =>
  program.body.some(
    (statement) =>
      statement === binding.parent &&
      isNodeOfType(statement, "VariableDeclaration") &&
      statement.declarations.length === 1,
  ) &&
  program.body
    .slice(
      0,
      program.body.findIndex((statement) => statement === binding.parent),
    )
    .every(
      (statement) =>
        isNodeOfType(statement, "FunctionDeclaration") ||
        (isNodeOfType(statement, "ExpressionStatement") &&
          isNodeOfType(statement.expression, "Literal") &&
          typeof statement.expression.value === "string") ||
        (isNodeOfType(statement, "VariableDeclaration") &&
          statement.kind === "const" &&
          statement.declarations.every((declaration) => {
            if (!declaration.init) return false;
            const initializer = stripParenExpression(declaration.init);
            const source = getGlobalRequireModuleSource(initializer, scopes);
            return (
              (isNodeOfType(initializer, "CallExpression") &&
                isGlobal(initializer.callee, "require", scopes) &&
                !initializer.optional &&
                initializer.arguments.length === 1 &&
                source !== null &&
                passiveRequiredModules.has(source)) ||
              (isNodeOfType(declaration.id, "Identifier") &&
                isPassiveInitializer(initializer, scopes))
            );
          })),
    );

const isProvenProviderUtility = (
  program: EsTreeNodeOfType<"Program">,
  name: string,
  dispatchesOnProvenString: boolean,
): boolean => {
  const scopes = analyzeScopes(program);
  const publication = getModulePublication(program, scopes);
  if (!publication || !hasOrdinaryBindings(program, scopes, null)) return false;
  const precedingStatements = program.body.slice(0, -1);
  if (
    !precedingStatements.every(
      (statement) =>
        isNodeOfType(statement, "FunctionDeclaration") ||
        (isNodeOfType(statement, "ExpressionStatement") &&
          isNodeOfType(statement.expression, "Literal") &&
          typeof statement.expression.value === "string") ||
        (isNodeOfType(statement, "VariableDeclaration") &&
          statement.kind === "const" &&
          statement.declarations.every(
            (declaration) =>
              isNodeOfType(declaration.id, "Identifier") &&
              declaration.init !== null &&
              isPassiveInitializer(declaration.init, scopes),
          )),
    )
  ) {
    return false;
  }
  const ownProperties = getOwnProperties(publication.publication.right);
  const utility = ownProperties?.get(name);
  if (
    !ownProperties ||
    !utility ||
    [...ownProperties.values()].some(
      (value) => !getNamedFunction(value, scopes) && !getUtilityTarget(value, scopes),
    )
  ) {
    return false;
  }
  const target = getUtilityTarget(utility, scopes);
  const selected = target ? getPriorConst(target, scopes) : null;
  return (
    isNodeOfType(selected, "ConditionalExpression") &&
    isStringUtility(selected.consequent, scopes, dispatchesOnProvenString) &&
    isStringUtility(selected.alternate, scopes, dispatchesOnProvenString)
  );
};

export const isCommonJsStringUtilityCall = (
  filename: string | undefined,
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
  markUncacheable?: () => void,
): boolean => {
  const { callee, arguments: args } = call;
  if (
    !filename ||
    !/\.(?:cjs|js)$/.test(filename) ||
    call.optional ||
    !isNodeOfType(callee, "Identifier") ||
    !isReactHookName(callee.name) ||
    args.length !== 1 ||
    isNodeOfType(args[0], "SpreadElement")
  ) {
    return false;
  }
  const binding = scopes.symbolFor(callee);
  if (
    !binding ||
    binding.kind !== "const" ||
    binding.scope !== scopes.rootScope ||
    binding.declarationNode.range[0] >= call.range[0] ||
    binding.references.some((reference) => reference.flag !== "read")
  ) {
    return false;
  }
  const identifier = binding.bindingIdentifier;
  const property = identifier?.parent;
  const pattern = property?.parent;
  const declaration = pattern?.parent;
  if (
    !isNodeOfType(property, "Property") ||
    property.computed ||
    property.kind !== "init" ||
    property.value !== identifier ||
    !isNodeOfType(pattern, "ObjectPattern") ||
    pattern.properties.length !== 1 ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    declaration.id !== pattern ||
    !isNodeOfType(declaration.init, "CallExpression") ||
    declaration.init.optional ||
    declaration.init.arguments.length !== 1 ||
    !isGlobal(declaration.init.callee, "require", scopes)
  ) {
    return false;
  }
  const name = getStaticPropertyKeyName(property);
  const source = getGlobalRequireModuleSource(declaration.init, scopes);
  const program = scopes.rootScope.node;
  if (
    !name ||
    !source?.startsWith(".") ||
    !isNodeOfType(program, "Program") ||
    !hasOrdinaryBindings(program, scopes, declaration.init) ||
    !hasPassivePrefix(program, declaration, scopes)
  ) {
    return false;
  }
  if (markUncacheable) {
    markUncacheable();
    return false;
  }
  const resolverPath = resolveRelativeCommonJsFile(filename, source);
  if (!resolverPath) return false;
  const provider = parseSourceFile(resolverPath, undefined, true);
  return (
    isNodeOfType(provider, "Program") &&
    isProvenProviderUtility(provider, name, getPrimitiveKind(args[0], scopes) === "string")
  );
};
