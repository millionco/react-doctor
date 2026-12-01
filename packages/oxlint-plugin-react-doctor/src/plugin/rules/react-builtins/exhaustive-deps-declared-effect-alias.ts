import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../utils/is-symbol-read-only.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { resolveImportedApiReference } from "../../utils/resolve-imported-api-reference.js";
import { walkAst } from "../../utils/walk-ast.js";
import { unwrapExpression } from "./exhaustive-deps-low-level.js";

const directEvalByFunction = new WeakMap<EsTreeNode, boolean>();

const containsDirectEval = (owner: EsTreeNode): boolean => {
  const cached = directEvalByFunction.get(owner);
  if (cached !== undefined) return cached;
  let containsEval = false;
  walkAst(owner, (node) => {
    if (containsEval) return false;
    if (!isNodeOfType(node, "CallExpression")) return;
    const callee = unwrapExpression(node.callee);
    if (isNodeOfType(callee, "Identifier") && callee.name === "eval") containsEval = true;
  });
  directEvalByFunction.set(owner, containsEval);
  return containsEval;
};

export const resolveDeclaredEffectAliasSource = (
  alias: SymbolDescriptor,
  callback: EsTreeNode,
  hookCall: EsTreeNode,
  declaredSymbols: ReadonlySet<SymbolDescriptor>,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  const initializer = getDirectConstInitializer(alias);
  if (!initializer || !isNodeOfType(hookCall, "CallExpression") || hookCall.optional) return null;
  const value = unwrapExpression(initializer);
  if (!isNodeOfType(value, "Identifier") || !isSymbolReadOnly(alias)) return null;

  const source = scopes.symbolFor(value);
  const owner = findEnclosingFunction(hookCall);
  const declaration = alias.declarationNode.parent;
  const ownerBody = declaration?.parent;
  const callbackRoot = findTransparentExpressionRoot(callback);
  if (
    !source ||
    source === alias ||
    !declaredSymbols.has(source) ||
    (source.kind !== "const" && source.kind !== "parameter") ||
    !isSymbolReadOnly(source) ||
    source.references.some(({ identifier }) => isWithinAssignmentTarget(identifier)) ||
    !owner ||
    findEnclosingFunction(source.bindingIdentifier) !== owner ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    !isNodeOfType(ownerBody, "BlockStatement") ||
    ownerBody.parent !== owner ||
    alias.declarationNode.range[1] >= hookCall.range[0] ||
    callbackRoot !== hookCall.arguments[0] ||
    callbackRoot.parent !== hookCall
  ) {
    return null;
  }

  const callee = hookCall.callee;
  const calleeSymbol = isNodeOfType(callee, "Identifier") ? scopes.symbolFor(callee) : null;
  const hook =
    calleeSymbol && isNodeOfType(calleeSymbol.declarationNode, "ImportSpecifier")
      ? resolveImportedApiReference(callee, scopes)
      : null;
  const program = scopes.rootScope.node;
  if (
    hook?.source !== "react" ||
    hook.importedName !== "useEffect" ||
    !isNodeOfType(program, "Program") ||
    program.sourceType !== "module" ||
    containsDirectEval(owner) ||
    !hasCompleteSymbolReferences(source, program, scopes)
  ) {
    return null;
  }

  // Both dependencies are the same value for this render, even when the
  // effect reads a member through the alias later.
  return source;
};
