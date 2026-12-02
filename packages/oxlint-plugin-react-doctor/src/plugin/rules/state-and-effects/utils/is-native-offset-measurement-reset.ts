import type { SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getAuthoritativeJsxAttribute } from "../../../utils/get-authoritative-jsx-attribute.js";
import { getRuntimeSymbolReferences } from "../../../utils/get-runtime-symbol-references.js";
import { getStaticKeyName } from "../../../utils/get-static-key-name.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasAlternateReactHookProvider } from "../../../utils/has-alternate-installed-react-provider.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasConfiguredReactJsxOverride } from "../../../utils/has-configured-react-import-override.js";
import { isMemberMutationTarget } from "../../../utils/is-member-mutation-target.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { isValueRenderedInSameRender } from "../../react-builtins/is-value-rendered-in-same-render.js";
import { hasRefNotificationReactCall } from "./has-ref-notification-react-call.js";
import { isRefNotificationNativeElement } from "./is-ref-notification-native-element.js";

export const mayUseNativeOffsetMeasurementReset = (source: string): boolean =>
  source.includes("offsetParent") && source.includes("useCallback");

const isNull = (node: EsTreeNode | null | undefined): boolean =>
  isNodeOfType(node, "Literal") && node.value === null;

const getSoleRead = (symbol: SymbolDescriptor | null, context: RuleContext) => {
  if (
    !symbol ||
    !hasCompleteSymbolReferences(symbol, context.scopes.rootScope.node, context.scopes)
  )
    return null;
  const [onlyRead, ...otherReferences] = getRuntimeSymbolReferences(symbol);
  return onlyRead?.flag === "read" && !otherReferences.length ? onlyRead.identifier : null;
};

const hasNativeCallbackRefSource = (
  node: SymbolDescriptor,
  effect: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const owner = findEnclosingFunction(effect);
  const declaration = node.declarationNode;
  if (
    node.kind !== "const" ||
    !owner ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.id, "ArrayPattern") ||
    declaration.id.elements.length !== 2 ||
    declaration.id.elements[0] !== node.bindingIdentifier ||
    findEnclosingFunction(declaration) !== owner ||
    !isNodeOfType(declaration.init, "CallExpression") ||
    declaration.init.arguments.length !== 1 ||
    !isNull(declaration.init.arguments[0])
  )
    return false;
  const setterBinding = declaration.id.elements[1];
  const setter = setterBinding && getSoleRead(scopes.symbolFor(setterBinding), context);
  if (!setter || !isNodeOfType(setter.parent, "CallExpression")) return false;
  const invocation = setter.parent;
  const callback = findEnclosingFunction(invocation);
  if (
    invocation.callee !== setter ||
    invocation.optional ||
    invocation.arguments.length !== 1 ||
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 1 ||
    !isNodeOfType(callback.params[0], "Identifier") ||
    getSoleRead(scopes.symbolFor(callback.params[0]), context) !== invocation.arguments[0]
  )
    return false;
  const statement = invocation.parent;
  if (
    callback.body !== invocation &&
    (!isNodeOfType(callback.body, "BlockStatement") ||
      callback.body.body.length !== 1 ||
      callback.body.body[0] !== statement ||
      !isNodeOfType(statement, "ExpressionStatement"))
  )
    return false;
  const memo = callback.parent;
  if (
    !isNodeOfType(memo, "CallExpression") ||
    memo.arguments[0] !== callback ||
    memo.arguments.length !== 2 ||
    !isNodeOfType(memo.arguments[1], "ArrayExpression") ||
    memo.arguments[1].elements.length !== 0 ||
    !isNodeOfType(memo.parent, "VariableDeclarator") ||
    memo.parent.init !== memo ||
    !isNodeOfType(memo.parent.id, "Identifier") ||
    findEnclosingFunction(memo) !== owner
  )
    return false;
  const binding = scopes.symbolFor(memo.parent.id);
  const use = binding?.kind === "const" && getSoleRead(binding, context);
  if (!use) return false;
  const reference = use.parent;
  const expression =
    isNodeOfType(reference, "ConditionalExpression") &&
    reference.consequent === use &&
    isNull(reference.alternate)
      ? reference
      : use;
  const container = expression.parent;
  const attribute = container?.parent;
  const opening = attribute?.parent;
  return (
    isNodeOfType(container, "JSXExpressionContainer") &&
    container.expression === expression &&
    isNodeOfType(opening, "JSXOpeningElement") &&
    getAuthoritativeJsxAttribute(opening.attributes, "ref") === attribute &&
    !opening.attributes.some(
      (prop) =>
        isNodeOfType(prop, "JSXAttribute") &&
        isNodeOfType(prop.name, "JSXIdentifier") &&
        (prop.name.name === "is" || prop.name.name.startsWith("on")),
    ) &&
    isNodeOfType(opening.parent, "JSXElement") &&
    isValueRenderedInSameRender(opening.parent, scopes) &&
    isRefNotificationNativeElement(opening.parent, scopes, false) &&
    hasRefNotificationReactCall(declaration.init, "useState", context) &&
    hasRefNotificationReactCall(memo, "useCallback", context) &&
    hasAlternateReactHookProvider(context.filename) === false &&
    hasConfiguredReactJsxOverride(context.filename) === false
  );
};

const isOffsetRead = (
  value: EsTreeNode,
  node: SymbolDescriptor,
  branch: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  const current = stripParenExpression(value);
  if (isNodeOfType(current, "MemberExpression")) {
    return (
      !current.computed &&
      !current.optional &&
      ["offsetLeft", "offsetTop"].includes(getStaticPropertyName(current) ?? "") &&
      scopes.symbolFor(current.object) === node
    );
  }
  if (!isNodeOfType(current, "Identifier")) return false;
  const binding = scopes.symbolFor(current);
  const property = binding?.bindingIdentifier.parent;
  const declaration = binding?.declarationNode;
  return Boolean(
    binding?.kind === "const" &&
    binding.references.every(({ flag }) => flag === "read") &&
    isNodeOfType(property, "Property") &&
    !property.computed &&
    ["offsetLeft", "offsetTop"].includes(getStaticKeyName(property.key) ?? "") &&
    isNodeOfType(declaration, "VariableDeclarator") &&
    isNodeOfType(declaration.id, "ObjectPattern") &&
    property.parent === declaration.id &&
    declaration.parent?.parent === branch &&
    declaration.range[1] < value.range[0] &&
    declaration.init &&
    scopes.symbolFor(declaration.init) === node,
  );
};

export const isNativeOffsetMeasurementReset = (
  effect: EsTreeNode,
  write: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(write, "CallExpression") ||
    write.optional ||
    write.arguments.length !== 1 ||
    !isNull(write.arguments[0]) ||
    !isNodeOfType(write.callee, "Identifier") ||
    !isNodeOfType(write.parent, "ExpressionStatement") ||
    !isNodeOfType(write.parent.parent, "BlockStatement") ||
    !isNodeOfType(effect, "CallExpression")
  )
    return false;
  const alternate = write.parent.parent;
  const branch = alternate.parent;
  const callback = effect.arguments[0];
  const test = isNodeOfType(branch, "IfStatement") ? stripParenExpression(branch.test) : null;
  if (
    !isNodeOfType(branch, "IfStatement") ||
    branch.alternate !== alternate ||
    !isNodeOfType(branch.consequent, "BlockStatement") ||
    !isNodeOfType(test, "MemberExpression") ||
    test.computed ||
    !test.optional ||
    getStaticPropertyName(test) !== "offsetParent" ||
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 1 ||
    callback.body.body[0] !== branch
  )
    return false;
  const { scopes } = context;
  const node = scopes.symbolFor(test.object);
  const deps = effect.arguments[1];
  const consequent = branch.consequent;
  if (
    !node ||
    !isNodeOfType(deps, "ArrayExpression") ||
    !hasCompleteSymbolReferences(node, scopes.rootScope.node, scopes) ||
    !getRuntimeSymbolReferences(node).every(({ flag, identifier }) => {
      const parent = identifier.parent;
      if (flag !== "read") return false;
      if (parent === test || parent === deps) return true;
      return (
        (isNodeOfType(parent, "VariableDeclarator") &&
          parent.init === identifier &&
          parent.parent?.parent === consequent &&
          isNodeOfType(parent.id, "ObjectPattern") &&
          parent.id.properties.every(
            (property) =>
              isNodeOfType(property, "Property") &&
              !property.computed &&
              ["offsetLeft", "offsetTop"].includes(getStaticKeyName(property.key) ?? ""),
          )) ||
        (isNodeOfType(parent, "MemberExpression") &&
          parent.object === identifier &&
          !parent.computed &&
          !parent.optional &&
          ["offsetLeft", "offsetTop"].includes(getStaticPropertyName(parent) ?? "") &&
          findEnclosingFunction(parent) === callback &&
          !isMemberMutationTarget(parent))
      );
    })
  )
    return false;
  const pair = resolveReactUseStatePair(write.callee, scopes);
  const stateHook = pair?.declarator.init;
  if (
    !pair ||
    !isNodeOfType(stateHook, "CallExpression") ||
    pair.setterSymbol !== scopes.symbolFor(write.callee)
  )
    return false;
  const measured = consequent.body.filter((statement) => {
    if (!isNodeOfType(statement, "ExpressionStatement")) return false;
    const call = statement.expression;
    if (
      !isNodeOfType(call, "CallExpression") ||
      call.optional ||
      call.arguments.length !== 1 ||
      scopes.symbolFor(call.callee) !== pair.setterSymbol
    )
      return false;
    const value = stripParenExpression(call.arguments[0]);
    return (
      isOffsetRead(value, node, consequent, context) ||
      (isNodeOfType(value, "BinaryExpression") &&
        value.operator === "+" &&
        isOffsetRead(value.left, node, consequent, context))
    );
  });
  return (
    measured.length === 1 &&
    hasRefNotificationReactCall(effect, "useEffect", context) &&
    hasRefNotificationReactCall(stateHook, "useState", context) &&
    hasNativeCallbackRefSource(node, effect, context)
  );
};
