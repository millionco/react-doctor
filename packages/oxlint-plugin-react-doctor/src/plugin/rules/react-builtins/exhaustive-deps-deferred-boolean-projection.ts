import * as fs from "node:fs";
import * as path from "node:path";
import { closureCaptures } from "../../semantic/closure-captures.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { recordExistenceProbe } from "../../utils/cross-file-probe-recorder.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getImportDeclarationForSymbol } from "../../utils/get-import-declaration-for-symbol.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { readNearestPackageManifest } from "../../utils/read-nearest-package-manifest.js";
import { parseSourceFile } from "../../utils/parse-source-file.js";
import { resolveModulePath } from "../../utils/resolve-module-path.js";
import { resolveTsconfigAliasPath } from "../../utils/resolve-tsconfig-alias.js";
import { resolveUniqueRelativeFileImportPath } from "../../utils/resolve-relative-import-path.js";
import { someAst } from "../../utils/some-ast.js";
import { unwrapExpression } from "./exhaustive-deps-low-level.js";

const isFunctionExpression = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "ArrowFunctionExpression") || isNodeOfType(node, "FunctionExpression");

const isNamedValueImport = (specifier: EsTreeNode): boolean =>
  isNodeOfType(specifier, "ImportSpecifier") && specifier.importKind !== "type";

const resolvesInContainingDirectory = (filename: string): boolean => {
  recordExistenceProbe(filename);
  try {
    return path.dirname(fs.realpathSync(filename)) === fs.realpathSync(path.dirname(filename));
  } catch {
    return false;
  }
};

const isDeferredFactory = (
  call: EsTreeNodeOfType<"CallExpression">,
  filename: string,
  scopes: ScopeAnalysis,
): boolean => {
  const callee = unwrapExpression(call.callee);
  const [argument] = call.arguments;
  if (
    call.optional ||
    call.arguments.length !== 1 ||
    !argument ||
    !isFunctionExpression(unwrapExpression(argument)) ||
    !isNodeOfType(callee, "Identifier")
  ) {
    return false;
  }
  const binding = scopes.symbolFor(callee);
  const declaration = binding && getImportDeclarationForSymbol(binding);
  const source = declaration?.source.value;
  if (
    !binding ||
    declaration?.importKind === "type" ||
    !isNamedValueImport(binding.declarationNode) ||
    typeof source !== "string" ||
    !source.startsWith("./") ||
    source.split("/").includes("..") ||
    /[%?#\\]/u.test(source)
  ) {
    return false;
  }
  const callerManifest = readNearestPackageManifest(filename);
  const target = resolveUniqueRelativeFileImportPath(filename, source, true);
  if (
    !target ||
    !resolvesInContainingDirectory(filename) ||
    !resolvesInContainingDirectory(target) ||
    resolveModulePath(filename, source) !== target ||
    resolveTsconfigAliasPath(filename, "react") !== null
  ) {
    return false;
  }
  const targetManifest = readNearestPackageManifest(target);
  const hasResolverMapping = (manifest: object | null): boolean =>
    Boolean(manifest && (Reflect.get(manifest, "browser") || Reflect.get(manifest, "alias")));
  if (hasResolverMapping(callerManifest) || hasResolverMapping(targetManifest)) return false;
  const program = parseSourceFile(target);
  if (!isNodeOfType(program, "Program") || program.body.length !== 1) return false;
  const [exported] = program.body;
  const factory = isNodeOfType(exported, "ExportNamedDeclaration") ? exported.declaration : null;
  if (
    !isNodeOfType(factory, "FunctionDeclaration") ||
    factory.id?.name !== getImportedName(binding.declarationNode) ||
    factory.async ||
    factory.generator ||
    !isNodeOfType(factory.params[0], "Identifier") ||
    !factory.params.every(
      (parameter) =>
        isNodeOfType(parameter, "Identifier") ||
        (isNodeOfType(parameter, "AssignmentPattern") &&
          isNodeOfType(parameter.left, "Identifier") &&
          isNodeOfType(unwrapExpression(parameter.right), "Literal")),
    )
  ) {
    return false;
  }
  // An exported declaration can be reassigned even inside the returned callback.
  if (
    someAst(
      factory.body,
      (node) =>
        isNodeOfType(node, "Identifier") &&
        (node.name === factory.id?.name || node.name === "eval"),
    )
  ) {
    return false;
  }
  const statements = factory.body.body;
  const result = statements.at(-1);
  return (
    isNodeOfType(result, "ReturnStatement") &&
    Boolean(result.argument && isFunctionExpression(unwrapExpression(result.argument))) &&
    statements
      .slice(0, -1)
      .every(
        (statement) =>
          isNodeOfType(statement, "VariableDeclaration") &&
          (statement.kind === "let" || statement.kind === "var") &&
          statement.declarations.every(
            (local) => isNodeOfType(local.id, "Identifier") && !local.init,
          ),
      )
  );
};

export const findDeferredBooleanMemoGuard = (
  call: EsTreeNodeOfType<"CallExpression">,
  filename: string | undefined,
  scopes: ScopeAnalysis,
): EsTreeNode | undefined => {
  if (!filename || call.optional || call.arguments.length !== 2) return undefined;
  const callback = unwrapExpression(call.arguments[0]!);
  const deps = unwrapExpression(call.arguments[1]!);
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 0 ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2 ||
    !isNodeOfType(deps, "ArrayExpression") ||
    deps.elements.length !== 1
  ) {
    return undefined;
  }
  const [dependency] = deps.elements;
  const projection = dependency && unwrapExpression(dependency);
  if (
    !isNodeOfType(projection, "ConditionalExpression") ||
    !isNodeOfType(projection.consequent, "Literal") ||
    projection.consequent.value !== true ||
    !isNodeOfType(projection.alternate, "Literal") ||
    projection.alternate.value !== false
  ) {
    return undefined;
  }

  const callee = unwrapExpression(call.callee);
  const memo = isNodeOfType(callee, "Identifier") ? scopes.symbolFor(callee) : null;
  const memoImport = memo && getImportDeclarationForSymbol(memo);
  if (
    !memo ||
    memoImport?.source.value !== "react" ||
    memoImport.importKind === "type" ||
    !isNamedValueImport(memo.declarationNode) ||
    getImportedName(memo.declarationNode) !== "useMemo"
  ) {
    return undefined;
  }

  const [guard, result] = callback.body.body;
  if (
    !isNodeOfType(guard, "IfStatement") ||
    guard.alternate ||
    !isNodeOfType(result, "ReturnStatement") ||
    !result.argument
  ) {
    return undefined;
  }
  const test = unwrapExpression(guard.test);
  const returned = unwrapExpression(result.argument);
  if (
    !isNodeOfType(test, "UnaryExpression") ||
    test.operator !== "!" ||
    !isNodeOfType(returned, "CallExpression")
  ) {
    return undefined;
  }
  const guarded = unwrapExpression(test.argument);
  const projected = unwrapExpression(projection.test);
  const value = isNodeOfType(guarded, "Identifier") ? scopes.symbolFor(guarded) : null;
  const skipped = guard.consequent;
  if (
    !value ||
    !isNodeOfType(projected, "Identifier") ||
    scopes.symbolFor(projected) !== value ||
    (value.kind !== "const" &&
      !(value.kind === "parameter" && isNodeOfType(value.declarationNode, "ObjectPattern"))) ||
    value.references.some((reference) => reference.flag !== "read") ||
    !isNodeOfType(skipped, "ReturnStatement") ||
    (skipped.argument !== null &&
      (!isNodeOfType(skipped.argument, "Identifier") ||
        skipped.argument.name !== "undefined" ||
        !scopes.isGlobalReference(skipped.argument)))
  ) {
    return undefined;
  }

  const memoValue = findTransparentExpressionRoot(call);
  const declarator = memoValue.parent;
  const binding =
    isNodeOfType(declarator, "VariableDeclarator") &&
    declarator.init === memoValue &&
    isNodeOfType(declarator.id, "Identifier")
      ? scopes.symbolFor(declarator.id)
      : null;
  const program = scopes.rootScope.node;
  if (
    binding?.kind !== "const" ||
    binding.references.length !== 0 ||
    !findEnclosingFunction(call) ||
    !hasCompleteSymbolReferences(binding, program, scopes) ||
    !hasCompleteSymbolReferences(value, program, scopes) ||
    closureCaptures(callback, scopes).some(
      (reference) => reference.resolvedSymbol === value && reference.identifier !== guarded,
    ) ||
    someAst(program, (node) => {
      if (isNodeOfType(node, "Identifier")) {
        return (
          (node.name === "eval" || node.name === "require" || node.name === "module") &&
          scopes.isGlobalReference(node)
        );
      }
      if (
        isNodeOfType(node, "ImportExpression") ||
        isNodeOfType(node, "TSImportEqualsDeclaration")
      ) {
        return true;
      }
      if (!isNodeOfType(node, "ImportDeclaration") || node.importKind === "type") return false;
      return (
        node.source.value === "module" ||
        node.source.value === "node:module" ||
        (node.source.value === "react" &&
          node.specifiers.some(
            (specifier) =>
              !isNodeOfType(specifier, "ImportSpecifier") ||
              getImportedName(specifier) === "default",
          ))
      );
    })
  ) {
    return undefined;
  }

  return isDeferredFactory(returned, filename, scopes) ? guarded : undefined;
};
