import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { defineRule } from "../../utils/define-rule.js";
import { getParentComponent } from "../../utils/get-parent-component.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";

import type { EsTreeNode } from "../../utils/es-tree-node.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { getStaticObjectProperty } from "../../utils/get-static-object-property.js";
import { getStaticObjectPropertyValue } from "../../utils/get-static-object-property-value.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { hasDynamicScope } from "../../utils/has-dynamic-scope.js";
import { isPrimitiveLiteral } from "../../utils/is-primitive-literal.js";

const getSelectedRecordReceiver = (
  record: EsTreeNodeOfType<"ObjectExpression">,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const receiver = findTransparentExpressionRoot(record);
  const declarator = receiver.parent;
  if (!isNodeOfType(declarator, "VariableDeclarator")) return receiver;
  const declaration = declarator.parent;
  if (
    declarator.init !== receiver ||
    !isNodeOfType(declarator.id, "Identifier") ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    !isNodeOfType(declaration.parent, "BlockStatement")
  )
    return null;
  const binding = scopes.symbolFor(declarator.id);
  if (
    !binding ||
    getDirectConstInitializer(binding) !== receiver ||
    binding.references.length !== 1 ||
    hasDynamicScope(scopes)
  )
    return null;
  const reference = binding.references[0];
  return reference?.flag === "read" ? findTransparentExpressionRoot(reference.identifier) : null;
};

const hasOwnRecordIsMountedReceiver = (
  node: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  // Argument evaluation can re-enter this method with a different receiver.
  if (!node.arguments.every((argument) => isPrimitiveLiteral(stripParenExpression(argument))))
    return false;
  const returned = findTransparentExpressionRoot(node);
  const statement = returned.parent;
  if (!isNodeOfType(statement, "ReturnStatement") || statement.argument !== returned) return false;
  const body = statement.parent;
  const method = body?.parent;
  if (
    !isNodeOfType(method, "FunctionExpression") ||
    method.params.length !== 0 ||
    method.async ||
    method.generator ||
    getSingleReturnExpression(method) !== returned
  )
    return false;
  const property = method.parent;
  if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.value !== method)
    return false;
  const record = property.parent;
  const name = getStaticPropertyKeyName(property);
  if (
    !isNodeOfType(record, "ObjectExpression") ||
    name === null ||
    name === "isMounted" ||
    name === "__proto__" ||
    getStaticObjectProperty(record, name) !== property
  )
    return false;
  const receiver = getSelectedRecordReceiver(record, scopes);
  const member = receiver?.parent;
  if (
    !isNodeOfType(member, "MemberExpression") ||
    member.object !== receiver ||
    member.optional ||
    getStaticPropertyName(member) !== name
  )
    return false;
  const callee = findTransparentExpressionRoot(member);
  const call = callee.parent;
  if (!isNodeOfType(call, "CallExpression") || call.callee !== callee || call.optional)
    return false;
  const implementation = getStaticObjectPropertyValue(record, "isMounted");
  const mounted = implementation && stripParenExpression(implementation);
  if (
    (!isNodeOfType(mounted, "FunctionExpression") &&
      !isNodeOfType(mounted, "ArrowFunctionExpression")) ||
    mounted.params.length !== 0 ||
    mounted.async ||
    mounted.generator
  )
    return false;
  const value = getSingleReturnExpression(mounted);
  if (!value) return false;
  const expression = stripParenExpression(value);
  if (isPrimitiveLiteral(expression)) return true;
  if (
    !isNodeOfType(mounted, "FunctionExpression") ||
    !isNodeOfType(expression, "MemberExpression") ||
    expression.optional ||
    !isNodeOfType(stripParenExpression(expression.object), "ThisExpression")
  )
    return false;
  const key = getStaticPropertyName(expression);
  if (key === null || key === "__proto__") return false;
  const data = getStaticObjectPropertyValue(record, key);
  return Boolean(data && isPrimitiveLiteral(stripParenExpression(data)));
};

// Port of `oxc_linter::rules::react::no_is_mounted`. Flags a
// `this.isMounted()` call only when it sits inside an actual React
// component (an es5 `createReactClass` factory or an es6 `class extends
// Component`). A plain class that happens to expose an `isMounted`
// method — e.g. a connection pool — is not a React component and is
// left alone.
export const noIsMounted = defineRule({
  id: "no-is-mounted",
  title: "isMounted lets async callbacks update after unmount",
  severity: "warn",
  recommendation:
    "`isMounted` doesn't work in modern React. Track mount state with a ref, or cancel the async work instead.",
  create: (context) => ({
    CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
      if (!isNodeOfType(node.callee, "MemberExpression")) return;
      if (!isNodeOfType(stripParenExpression(node.callee.object), "ThisExpression")) return;
      if (
        !isNodeOfType(node.callee.property, "Identifier") ||
        node.callee.property.name !== "isMounted"
      ) {
        return;
      }
      if (!getParentComponent(node)) return;
      // A directly invoked ordinary object method gets its own receiver.
      if (!node.callee.computed && hasOwnRecordIsMountedReceiver(node, context.scopes)) return;
      context.report({
        node,
        message:
          "`isMounted` is unreliable in modern React, so async callbacks can update state after unmount.",
      });
    },
  }),
});
