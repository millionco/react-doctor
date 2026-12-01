import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const hasDynamicScopeByAnalysis = new WeakMap<ScopeAnalysis, boolean>();

export const hasDynamicScope = (scopes: ScopeAnalysis): boolean => {
  const cached = hasDynamicScopeByAnalysis.get(scopes);
  if (cached !== undefined) return cached;
  let hasDynamicAccess = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (hasDynamicAccess) return false;
    if (isNodeOfType(node, "WithStatement")) {
      hasDynamicAccess = true;
    } else if (isNodeOfType(node, "CallExpression")) {
      const callee = stripParenExpression(node.callee);
      hasDynamicAccess = isNodeOfType(callee, "Identifier") && callee.name === "eval";
    }
  });
  hasDynamicScopeByAnalysis.set(scopes, hasDynamicAccess);
  return hasDynamicAccess;
};
