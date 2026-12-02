import { analyzeScopes } from "../semantic/scope-analysis.js";
import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { parseSourceFile } from "./parse-source-file.js";
import { resolveImportedApiReference } from "./resolve-imported-api-reference.js";
import { resolveDeclaredNodeTypescriptProvider } from "./resolve-declared-node-typescript-provider.js";
import { resolveUnambiguousRelativeImportPath } from "./resolve-relative-import-path.js";
import { walkAst } from "./walk-ast.js";

interface ImportedHostYieldInput {
  readonly awaitNode: EsTreeNode;
  readonly filename: string | undefined;
  readonly scopes: ScopeAnalysis;
}

const schedulerGlobalNames = new Set(["Promise", "setTimeout"]);
const nodeSchedulerGlobalNames = new Set([...schedulerGlobalNames, "setImmediate", "Array"]);
const closedNodeBuiltinSources = new Set(["node:fs", "node:fs/promises", "node:os", "node:path"]);
const globalObjectNames = new Set(["globalThis", "window", "self", "global", "document"]);
const opaqueGatewayNames = new Set([
  "eval",
  "Function",
  "Reflect",
  "top",
  "parent",
  "opener",
  "frames",
]);
const prototypeCapabilityNames = new Set([
  "constructor",
  "__proto__",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "getPrototypeOf",
  "setPrototypeOf",
  "defaultView",
  "parentWindow",
]);
const unsafeSchedulerUseByScopes = new WeakMap<ScopeAnalysis, boolean>();
const unsafeNodeSchedulerUseByScopes = new WeakMap<ScopeAnalysis, boolean>();
const hostYieldProofByProgram = new WeakMap<EsTreeNode, Map<string, boolean>>();

const isPassivePromiseStaticCall = (reference: EsTreeNode): boolean => {
  const member = reference.parent;
  const call = member?.parent;
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.object !== reference ||
    member.optional ||
    member.computed ||
    !isNodeOfType(call, "CallExpression") ||
    call.callee !== member ||
    call.optional
  ) {
    return false;
  }
  const isPrimitive = (node: EsTreeNode | null): boolean =>
    isNodeOfType(node, "Literal") && !("regex" in node) && !("bigint" in node);
  const argument = call.arguments[0];
  const property = getStaticPropertyName(member);
  if (property === "resolve") {
    return call.arguments.length === 0 || (call.arguments.length === 1 && isPrimitive(argument));
  }
  return (
    property === "all" &&
    call.arguments.length === 1 &&
    isNodeOfType(argument, "ArrayExpression") &&
    argument.elements.every(isPrimitive)
  );
};

const hasUnsafeSchedulerUse = (scopes: ScopeAnalysis, nodeExecution = false): boolean => {
  const names = nodeExecution ? nodeSchedulerGlobalNames : schedulerGlobalNames;
  const cache = nodeExecution ? unsafeNodeSchedulerUseByScopes : unsafeSchedulerUseByScopes;
  const cached = cache.get(scopes);
  if (cached !== undefined) return cached;
  let unsafe = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (unsafe) return false;
    if (
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "MemberExpression") &&
        prototypeCapabilityNames.has(getStaticPropertyName(node) ?? "")) ||
      (isNodeOfType(node, "ObjectPattern") &&
        node.properties.some((property) => {
          if (!isNodeOfType(property, "Property")) return false;
          const key = getStaticPropertyKeyName(property, { allowComputedString: true });
          return (property.computed && !key) || prototypeCapabilityNames.has(key ?? "");
        }))
    ) {
      unsafe = true;
      return false;
    }
    if (!isNodeOfType(node, "Identifier") || !scopes.isGlobalReference(node)) return;
    const parent = node.parent;
    if (opaqueGatewayNames.has(node.name)) unsafe = true;
    if (names.has(node.name)) {
      unsafe =
        isWithinAssignmentTarget(node) ||
        !(
          (node.name === "Promise" &&
            isNodeOfType(parent, "NewExpression") &&
            parent.callee === node) ||
          (node.name === "setTimeout" &&
            isNodeOfType(parent, "CallExpression") &&
            parent.callee === node) ||
          (nodeExecution &&
            ((node.name === "Promise" && isPassivePromiseStaticCall(node)) ||
              (node.name === "setImmediate" &&
                isNodeOfType(parent, "CallExpression") &&
                parent.callee === node)))
        );
    }
    if (globalObjectNames.has(node.name)) {
      const property =
        isNodeOfType(parent, "MemberExpression") && parent.object === node
          ? getStaticPropertyName(parent)
          : null;
      unsafe = property === null || names.has(property) || opaqueGatewayNames.has(property);
    }
  });
  cache.set(scopes, unsafe);
  return unsafe;
};

const provesTimerYieldExport = (program: EsTreeNode, exportedName: string): boolean => {
  if (!isNodeOfType(program, "Program")) return false;
  const exported = program.body.find(
    (statement) =>
      isNodeOfType(statement, "ExportNamedDeclaration") &&
      isNodeOfType(statement.declaration, "FunctionDeclaration") &&
      statement.declaration.id?.name === exportedName,
  );
  if (!isNodeOfType(exported, "ExportNamedDeclaration")) return false;
  const helper = exported.declaration;
  if (!isNodeOfType(helper, "FunctionDeclaration") || !helper.async || helper.generator)
    return false;
  const delay = helper.params[0];
  if (
    helper.params.length !== 1 ||
    !isNodeOfType(delay, "AssignmentPattern") ||
    !isNodeOfType(delay.left, "Identifier") ||
    !isNodeOfType(delay.right, "Literal") ||
    delay.right.value !== 0 ||
    !isNodeOfType(helper.body, "BlockStatement") ||
    helper.body.body.length !== 1
  ) {
    return false;
  }
  const statement = helper.body.body[0];
  if (
    !isNodeOfType(statement, "ExpressionStatement") ||
    !isNodeOfType(statement.expression, "AwaitExpression")
  ) {
    return false;
  }
  const promise = statement.expression.argument;
  if (
    !isNodeOfType(promise, "NewExpression") ||
    !isNodeOfType(promise.callee, "Identifier") ||
    promise.callee.name !== "Promise" ||
    promise.arguments.length !== 1
  ) {
    return false;
  }
  const executor = promise.arguments[0];
  if (
    !isNodeOfType(executor, "ArrowFunctionExpression") ||
    executor.async ||
    executor.params.length !== 1 ||
    !isNodeOfType(executor.params[0], "Identifier") ||
    !isNodeOfType(executor.body, "BlockStatement") ||
    executor.body.body.length !== 1
  ) {
    return false;
  }
  const schedulerStatement = executor.body.body[0];
  if (!isNodeOfType(schedulerStatement, "ExpressionStatement")) return false;
  const scheduler = schedulerStatement.expression;
  if (
    !isNodeOfType(scheduler, "CallExpression") ||
    scheduler.optional ||
    !isNodeOfType(scheduler.callee, "Identifier") ||
    scheduler.callee.name !== "setTimeout" ||
    scheduler.arguments.length !== 2 ||
    !isNodeOfType(scheduler.arguments[1], "Identifier")
  ) {
    return false;
  }
  const callback = scheduler.arguments[0];
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "CallExpression") ||
    callback.body.optional ||
    callback.body.arguments.length !== 0 ||
    !isNodeOfType(callback.body.callee, "Identifier")
  ) {
    return false;
  }
  const scopes = analyzeScopes(program);
  const helperSymbol = helper.id && scopes.symbolFor(helper.id);
  const delaySymbol = scopes.symbolFor(delay.left);
  const resolveSymbol = scopes.symbolFor(executor.params[0]);
  return Boolean(
    helperSymbol &&
    helperSymbol.references.length === 0 &&
    scopes.isGlobalReference(promise.callee) &&
    scopes.isGlobalReference(scheduler.callee) &&
    delaySymbol &&
    scopes.symbolFor(scheduler.arguments[1]) === delaySymbol &&
    resolveSymbol &&
    scopes.symbolFor(callback.body.callee) === resolveSymbol &&
    !hasUnsafeSchedulerUse(scopes),
  );
};

const provesImmediateYieldExport = (program: EsTreeNode, exportedName: string): boolean => {
  if (!isNodeOfType(program, "Program") || program.body.length !== 1) return false;
  const [statement] = program.body;
  if (!isNodeOfType(statement, "ExportNamedDeclaration")) return false;
  const declaration = statement.declaration;
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1
  ) {
    return false;
  }
  const [binding] = declaration.declarations;
  const helper = binding.init;
  if (
    !isNodeOfType(binding.id, "Identifier") ||
    binding.id.name !== exportedName ||
    !isNodeOfType(helper, "ArrowFunctionExpression") ||
    helper.async ||
    helper.params.length !== 0 ||
    !isNodeOfType(helper.body, "NewExpression") ||
    !isNodeOfType(helper.body.callee, "Identifier") ||
    helper.body.callee.name !== "Promise" ||
    helper.body.arguments.length !== 1
  ) {
    return false;
  }
  const [executor] = helper.body.arguments;
  if (
    !isNodeOfType(executor, "ArrowFunctionExpression") ||
    executor.async ||
    executor.params.length !== 1 ||
    !isNodeOfType(executor.params[0], "Identifier") ||
    !isNodeOfType(executor.body, "BlockStatement") ||
    executor.body.body.length !== 1
  ) {
    return false;
  }
  const [schedulerStatement] = executor.body.body;
  if (!isNodeOfType(schedulerStatement, "ExpressionStatement")) return false;
  const scheduler = schedulerStatement.expression;
  if (
    !isNodeOfType(scheduler, "CallExpression") ||
    scheduler.optional ||
    !isNodeOfType(scheduler.callee, "Identifier") ||
    scheduler.callee.name !== "setImmediate" ||
    scheduler.arguments.length !== 1 ||
    !isNodeOfType(scheduler.arguments[0], "Identifier")
  ) {
    return false;
  }
  const scopes = analyzeScopes(program);
  const resolver = scopes.symbolFor(executor.params[0]);
  return Boolean(
    resolver &&
    scopes.symbolFor(scheduler.arguments[0]) === resolver &&
    scopes.isGlobalReference(helper.body.callee) &&
    scopes.isGlobalReference(scheduler.callee),
  );
};

const hasOpenNodeRuntimeImport = (program: EsTreeNode, specifier: string): boolean => {
  if (!isNodeOfType(program, "Program")) return true;
  let hasNodeBuiltin = false;
  for (const statement of program.body) {
    if (isNodeOfType(statement, "ImportDeclaration") && statement.importKind !== "type") {
      const source = statement.source.value;
      if (source === specifier) continue;
      if (typeof source !== "string" || !closedNodeBuiltinSources.has(source)) return true;
      hasNodeBuiltin = true;
    }
    if (
      isNodeOfType(statement, "TSImportEqualsDeclaration") ||
      (isNodeOfType(statement, "ExportNamedDeclaration") && statement.source) ||
      isNodeOfType(statement, "ExportAllDeclaration")
    ) {
      return true;
    }
  }
  let hasDynamicImport = false;
  walkAst(program, (node) => {
    if (isNodeOfType(node, "ImportExpression")) hasDynamicImport = true;
    if (hasDynamicImport) return false;
  });
  return !hasNodeBuiltin || hasDynamicImport;
};

export const isAwaitingImportedHostYield = ({
  awaitNode,
  filename,
  scopes,
}: ImportedHostYieldInput): boolean => {
  if (!filename || !isNodeOfType(awaitNode, "AwaitExpression")) return false;
  const call = awaitNode.argument;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    call.arguments.length !== 0 ||
    !isNodeOfType(call.callee, "Identifier")
  ) {
    return false;
  }
  const symbol = scopes.symbolFor(call.callee);
  if (
    !symbol ||
    symbol.kind !== "import" ||
    !isNodeOfType(symbol.declarationNode, "ImportSpecifier")
  ) {
    return false;
  }
  const imported = resolveImportedApiReference(call.callee, scopes);
  if (
    !imported?.importedName ||
    !symbol.references.every(({ identifier, flag }) => {
      const parent = identifier.parent;
      return (
        flag === "read" &&
        isNodeOfType(parent, "CallExpression") &&
        parent.callee === identifier &&
        !parent.optional &&
        parent.arguments.length === 0 &&
        isNodeOfType(parent.parent, "AwaitExpression") &&
        parent.parent.argument === parent
      );
    })
  ) {
    return false;
  }
  const usesDeclaredNodeBuild = imported.source.endsWith(".js");
  if (
    hasUnsafeSchedulerUse(scopes, usesDeclaredNodeBuild) ||
    (usesDeclaredNodeBuild && hasOpenNodeRuntimeImport(scopes.rootScope.node, imported.source))
  ) {
    return false;
  }
  const provider = usesDeclaredNodeBuild
    ? resolveDeclaredNodeTypescriptProvider(filename, imported.source)
    : resolveUnambiguousRelativeImportPath(filename, imported.source);
  if (!provider || provider === filename) return false;
  const program = parseSourceFile(provider);
  if (!program) return false;
  const proofs = hostYieldProofByProgram.get(program) ?? new Map<string, boolean>();
  const proofKey = `${usesDeclaredNodeBuild ? "immediate" : "timer"}:${imported.importedName}`;
  const cached = proofs.get(proofKey);
  if (cached !== undefined) return cached;
  const proved = usesDeclaredNodeBuild
    ? provesImmediateYieldExport(program, imported.importedName)
    : provesTimerYieldExport(program, imported.importedName);
  proofs.set(proofKey, proved);
  hostYieldProofByProgram.set(program, proofs);
  return proved;
};
