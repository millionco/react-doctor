import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { LOOP_TYPES } from "../../constants/js.js";
import { JSX_DESCENDANT_SCAN_NODE_BUDGET } from "../../constants/thresholds.js";
import { areNodesOnExclusiveConditionalBranches } from "../../utils/are-nodes-on-exclusive-conditional-branches.js";
import { isJsxAttributeOnIntrinsicHtmlElement } from "../../utils/is-on-intrinsic-html-element.js";
import { defineRule } from "../../utils/define-rule.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getClosedIntrinsicJsxTreeProof } from "../../utils/get-closed-intrinsic-jsx-tree-proof.js";
import { getFunctionBindingSymbols } from "../../utils/get-function-binding-symbols.js";
import { getSingleReturnExpression } from "../../utils/get-single-return-expression.js";
import { hasClosedStockReactObjectReferences } from "../../utils/has-closed-stock-react-object-references.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { hasUnsafeArrayIterationIntrinsics } from "../../utils/has-unsafe-array-iteration-intrinsics.js";
import { hasDynamicScope } from "../../utils/has-dynamic-scope.js";
import { hasStockJsxRuntime } from "../../utils/has-configured-jsx-runtime.js";
import { isPrimitiveLiteral } from "../../utils/is-primitive-literal.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { isSetterCall } from "../../utils/is-setter-call.js";
import { isUseStateSetterInScope } from "../../utils/is-use-state-setter-in-scope.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { isReadonlyRenderInput } from "../../utils/is-readonly-render-input.js";
import { resolveReactUseStatePair } from "../../utils/resolve-react-use-state-pair.js";
import { hasOnlyExclusiveConstantSetterSiblings } from "../../utils/has-only-exclusive-constant-setter-siblings.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { isDirectNamedReactHookCall } from "../../utils/is-direct-named-react-hook-call.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isUppercaseName } from "../../utils/is-uppercase-name.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { hasOrdinaryNativeEventWriterRuntime } from "./utils/has-ordinary-native-event-writer-runtime.js";

const STATE_ARITHMETIC_OPERATORS = new Set(["+", "-", "*", "/", "%", "**"]);

// HACK: derive the state variable name from the setter name. `setCount` →
// `count`. We only flag arithmetic when one operand actually matches that
// derived name; otherwise `setCount(1 + computedValue)` would false-positive
// against any incidental Identifier on either side.
const deriveStateVariableName = (setterName: string): string | null => {
  if (!setterName.startsWith("set") || setterName.length < 4) return null;
  return setterName.charAt(3).toLowerCase() + setterName.slice(4);
};

// Callees that defer execution past the current render — setTimeout-style
// timers, Promise chains, event subscriptions, useEffect bodies. State
// captured by a closure inside one of these CAN go stale because the
// callback runs after subsequent renders. Synchronous handlers like
// `onClick={() => setX({...x, …})}` are NOT subject to stale-closure
// bugs: the arrow is recreated every render and closes over fresh `x`.
//
// NOTE: `useCallback` and `useMemo` are deliberately NOT here. A
// memoized `onClick={useCallback(() => setX({...x, …}), [x])}` still
// runs synchronously when the button is clicked; the memo identity is
// stable but the closed-over state is fresh on every dep-driven recreation.
// Treating them as deferred caused false positives on memoized sync
// handlers. The actual deferred wrappers (useEffect / useLayoutEffect /
// useInsertionEffect / setTimeout / .then(...) / addEventListener /
// debounce / throttle / …) remain in the list. `debounce`/`throttle`
// wrappers (lodash-style) run the closure after a delay, past later
// renders, so their captured state goes stale exactly like setTimeout.
const DEFERRED_EXECUTION_CALLEE_NAMES: ReadonlySet<string> = new Set([
  "setTimeout",
  "setInterval",
  "setImmediate",
  "debounce",
  "throttle",
  "queueMicrotask",
  "requestAnimationFrame",
  "requestIdleCallback",
  "then",
  "catch",
  "finally",
  "subscribe",
  "addEventListener",
  "addListener",
  "on",
  "once",
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

const EFFECT_HOOK_CALLEE_NAMES: ReadonlySet<string> = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

// A mount-only effect (`useEffect(fn, [])`) runs exactly once, right after
// the first render — the captured state is still current when the closure
// executes, so it cannot go stale. A setTimeout/subscription nested INSIDE
// such an effect is still deferred (the walk hits that boundary first).
const isMountOnlyEffectCall = (
  callNode: EsTreeNodeOfType<"CallExpression">,
  calleeName: string,
): boolean => {
  if (!EFFECT_HOOK_CALLEE_NAMES.has(calleeName)) return false;
  const dependenciesArgument = callNode.arguments?.[1];
  return (
    isNodeOfType(dependenciesArgument, "ArrayExpression") &&
    (dependenciesArgument.elements ?? []).length === 0
  );
};

// True if the enclosing function-like ancestor is an argument to a
// deferred-execution call. Walks outward stopping at the first
// function/arrow boundary; if that boundary's parent is a CallExpression
// whose callee resolves to a deferred name, we're inside a deferred
// callback.
const isInsideDeferredCallback = (
  node: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  let current: EsTreeNode | null | undefined = node;
  while (current) {
    const parent: EsTreeNode | null | undefined = current.parent;
    if (!parent) return false;
    if (isFunctionLike(current) && isNodeOfType(parent, "CallExpression")) {
      const callee = parent.callee;
      let calleeName: string | null = null;
      if (isNodeOfType(callee, "Identifier")) {
        calleeName = callee.name;
      } else if (
        isNodeOfType(callee, "MemberExpression") &&
        isNodeOfType(callee.property, "Identifier")
      ) {
        calleeName = callee.property.name;
      }
      if (
        calleeName &&
        DEFERRED_EXECUTION_CALLEE_NAMES.has(calleeName) &&
        !isMountOnlyEffectCall(parent, calleeName) &&
        !isOneSynchronousClickUpdate(node, current, parent, context)
      ) {
        return true;
      }
      // Keep walking — we might be inside a nested fn whose own enclosing
      // call IS deferred.
    }
    current = parent;
  }
  return false;
};

const isInlineIntrinsicClickHandler = (handler: EsTreeNode): boolean => {
  if (!isNodeOfType(handler, "ArrowFunctionExpression") || handler.async) return false;
  const expression = handler.parent;
  const attribute = expression?.parent;
  return (
    isNodeOfType(expression, "JSXExpressionContainer") &&
    isNodeOfType(attribute, "JSXAttribute") &&
    isNodeOfType(attribute.name, "JSXIdentifier") &&
    attribute.name.name === "onClick" &&
    isJsxAttributeOnIntrinsicHtmlElement(attribute)
  );
};

const getSingleSynchronousExpression = (callback: EsTreeNode): EsTreeNode | null => {
  if (!isFunctionLike(callback) || callback.async || callback.generator) return null;
  const returned = getSingleReturnExpression(callback);
  if (returned) return stripParenExpression(returned);
  if (!isNodeOfType(callback.body, "BlockStatement") || callback.body.body.length !== 1) {
    return null;
  }
  const statement = callback.body.body[0];
  return isNodeOfType(statement, "ExpressionStatement")
    ? stripParenExpression(statement.expression)
    : null;
};

const safeStateTupleProviders = new WeakMap<ScopeAnalysis, boolean>();

const hasSafeStateTupleProvider = (scopes: ScopeAnalysis): boolean => {
  const cached = safeStateTupleProviders.get(scopes);
  if (cached !== undefined) return cached;
  const program = scopes.rootScope.node;
  const safe =
    !hasUnsafeArrayIterationIntrinsics(program, scopes) &&
    hasClosedStockReactObjectReferences(program, scopes);
  safeStateTupleProviders.set(scopes, safe);
  return safe;
};

const isDirectlyReturnedIntrinsicClick = (
  handler: EsTreeNode,
  render: EsTreeNode,
  stateName: string,
  context: RuleContext,
): boolean => {
  const expression = handler.parent;
  const attribute = expression?.parent;
  const opening = attribute?.parent;
  const element = opening?.parent;
  if (
    !isNodeOfType(expression, "JSXExpressionContainer") ||
    expression.expression !== handler ||
    !isNodeOfType(attribute, "JSXAttribute") ||
    attribute.value !== expression ||
    !isNodeOfType(opening, "JSXOpeningElement") ||
    !isNodeOfType(element, "JSXElement") ||
    element.openingElement !== opening
  ) {
    return false;
  }
  let tree = element;
  let parent = tree.parent;
  let remainingAncestors = JSX_DESCENDANT_SCAN_NODE_BUDGET;
  while (isNodeOfType(parent, "JSXElement") && parent.children.some((child) => child === tree)) {
    if (remainingAncestors-- <= 0) return false;
    tree = parent;
    parent = tree.parent;
  }
  const returned = findTransparentExpressionRoot(tree);
  const statement = returned.parent;
  if (
    !isNodeOfType(statement, "ReturnStatement") ||
    statement.argument !== returned ||
    findEnclosingFunction(statement) !== render ||
    !isFunctionLike(render) ||
    render.async ||
    render.generator
  ) {
    return false;
  }
  if (!isNodeOfType(render, "FunctionDeclaration")) {
    const declarator = render.parent;
    if (
      !isNodeOfType(render, "ArrowFunctionExpression") ||
      !isNodeOfType(declarator, "VariableDeclarator") ||
      declarator.init !== render ||
      !isNodeOfType(declarator.parent, "VariableDeclaration") ||
      declarator.parent.kind !== "const"
    ) {
      return false;
    }
  }
  const { scopes } = context;
  const program = scopes.rootScope.node;
  const [binding, duplicate] = getFunctionBindingSymbols(render, scopes);
  return Boolean(
    binding &&
    !duplicate &&
    isUppercaseName(binding.name) &&
    // A local reference can obtain the element through the component function.
    binding.references.length === 0 &&
    hasCompleteSymbolReferences(binding, program, scopes) &&
    hasStockJsxRuntime(context) &&
    hasOrdinaryNativeEventWriterRuntime(render, context) &&
    getClosedIntrinsicJsxTreeProof(
      tree,
      { remainingNodes: JSX_DESCENDANT_SCAN_NODE_BUDGET },
      { childName: stateName, allowedOnClickAttribute: attribute },
    ),
  );
};

const isClosedPrimitiveArithmeticUpdate = (
  setter: EsTreeNodeOfType<"CallExpression">,
  handler: EsTreeNode,
  render: EsTreeNode,
  context: RuleContext,
): boolean => {
  const { scopes } = context;
  if (
    setter.optional ||
    !isNodeOfType(setter.callee, "Identifier") ||
    setter.arguments.length !== 1
  ) {
    return false;
  }
  const argument = stripParenExpression(setter.arguments[0]);
  if (
    !isNodeOfType(argument, "BinaryExpression") ||
    !STATE_ARITHMETIC_OPERATORS.has(argument.operator)
  ) {
    return false;
  }
  const pair = resolveReactUseStatePair(setter.callee, scopes);
  const state = pair?.stateSymbol;
  const hook = pair?.declarator.init;
  if (
    !pair ||
    state?.kind !== "const" ||
    pair.setterSymbol.kind !== "const" ||
    findEnclosingFunction(pair.declarator) !== render ||
    !isNodeOfType(hook, "CallExpression") ||
    !isDirectNamedReactHookCall(hook, "useState", scopes) ||
    hook.arguments.length !== 1 ||
    !isPrimitiveLiteral(stripParenExpression(hook.arguments[0])) ||
    pair.setterSymbol.references.length !== 1 ||
    pair.setterSymbol.references[0].identifier !== setter.callee ||
    !hasCompleteSymbolReferences(pair.setterSymbol, scopes.rootScope.node, scopes) ||
    !hasSafeStateTupleProvider(scopes) ||
    !isDirectlyReturnedIntrinsicClick(handler, render, state.name, context)
  ) {
    return false;
  }
  // Initialization and the only possible write both keep this state primitive.
  const left = stripParenExpression(argument.left);
  const right = stripParenExpression(argument.right);
  return (
    (isNodeOfType(left, "Identifier") &&
      scopes.symbolFor(left) === state &&
      isPrimitiveLiteral(right)) ||
    (isNodeOfType(right, "Identifier") &&
      scopes.symbolFor(right) === state &&
      isPrimitiveLiteral(left))
  );
};

const isOneSynchronousClickUpdate = (
  setter: EsTreeNodeOfType<"CallExpression">,
  passedCallback: EsTreeNode,
  wrapperCall: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  if (
    wrapperCall.optional ||
    !isNodeOfType(wrapperCall.callee, "Identifier") ||
    wrapperCall.arguments.length !== 1 ||
    wrapperCall.arguments[0] !== passedCallback ||
    !isFunctionLike(passedCallback) ||
    passedCallback.params.length !== 0 ||
    getSingleSynchronousExpression(passedCallback) !== setter
  ) {
    return false;
  }
  const handler = findEnclosingFunction(wrapperCall);
  if (
    !handler ||
    !isInlineIntrinsicClickHandler(handler) ||
    !isFunctionLike(handler) ||
    !handler.params.every((parameter) => isNodeOfType(parameter, "Identifier")) ||
    getSingleSynchronousExpression(handler) !== wrapperCall
  ) {
    return false;
  }
  const render = findEnclosingFunction(handler);
  const binding = context.scopes.symbolFor(wrapperCall.callee);
  const initializer = binding ? getDirectConstInitializer(binding) : null;
  if (
    !render ||
    !binding ||
    !initializer ||
    findEnclosingFunction(binding.declarationNode) !== render ||
    !isNodeOfType(binding.declarationNode.parent?.parent, "BlockStatement")
  ) {
    return false;
  }
  const wrapper = stripParenExpression(initializer);
  if (!isFunctionLike(wrapper) || wrapper.params.length !== 1) return false;
  const parameter = wrapper.params[0];
  const invocation = getSingleSynchronousExpression(wrapper);
  if (
    !isNodeOfType(parameter, "Identifier") ||
    !isNodeOfType(invocation, "CallExpression") ||
    invocation.optional ||
    invocation.arguments.length !== 0 ||
    !isNodeOfType(invocation.callee, "Identifier")
  ) {
    return false;
  }
  const callbackBinding = context.scopes.symbolFor(parameter);
  return Boolean(
    callbackBinding &&
    context.scopes.symbolFor(invocation.callee) === callbackBinding &&
    !hasDynamicScope(context.scopes) &&
    isClosedPrimitiveArithmeticUpdate(setter, handler, render, context),
  );
};

const isRepeatedWithinHandler = (call: EsTreeNode, handler: EsTreeNode): boolean => {
  let ancestor = call.parent;
  while (ancestor && ancestor !== handler) {
    if (LOOP_TYPES.some((loopType) => loopType === ancestor?.type)) return true;
    ancestor = ancestor.parent;
  }
  return false;
};

// A synchronous click handler can use a fresh state snapshot for a single
// update. Two setters on alternative branches are one update per click,
// unless a loop can revisit either call before React renders.
const hasAnotherSetterCallOnSamePath = (
  setterCallNode: EsTreeNodeOfType<"CallExpression">,
  setterName: string,
  context: RuleContext,
): boolean => {
  const setterBinding = context.scopes.symbolFor(setterCallNode.callee);
  const enclosingFunction = findEnclosingFunction(setterCallNode);
  if (!enclosingFunction) return false;
  const canProveExclusiveCalls =
    isInlineIntrinsicClickHandler(enclosingFunction) &&
    !isRepeatedWithinHandler(setterCallNode, enclosingFunction);

  let hasAnotherCall = false;
  walkAst(enclosingFunction, (child) => {
    if (hasAnotherCall) return false;
    if (
      child === setterCallNode ||
      !isNodeOfType(child, "CallExpression") ||
      !isNodeOfType(child.callee, "Identifier") ||
      child.callee.name !== setterName
    ) {
      return;
    }
    if (
      canProveExclusiveCalls &&
      areNodesOnExclusiveConditionalBranches(setterCallNode, child, enclosingFunction) &&
      !isRepeatedWithinHandler(child, enclosingFunction)
    ) {
      return;
    }
    const otherSetterBinding = context.scopes.symbolFor(child.callee);
    if (
      setterBinding?.kind === "const" &&
      otherSetterBinding?.kind === "const" &&
      setterBinding !== otherSetterBinding
    ) {
      const pair = resolveReactUseStatePair(setterCallNode.callee, context.scopes);
      const otherPair = resolveReactUseStatePair(child.callee, context.scopes);
      if (
        pair?.setterSymbol === setterBinding &&
        otherPair?.setterSymbol === otherSetterBinding &&
        isDirectNamedReactHookCall(pair.declarator.init, "useState", context.scopes) &&
        isDirectNamedReactHookCall(otherPair.declarator.init, "useState", context.scopes)
      ) {
        return;
      }
    }
    hasAnotherCall = true;
    return false;
  });
  return hasAnotherCall;
};

export const rerenderFunctionalSetstate = defineRule({
  id: "rerender-functional-setstate",
  title: "setState reads a stale value",
  severity: "warn",
  tags: ["test-noise"],
  category: "Performance",
  recommendation:
    "Use the callback form: `setState(prev => prev + 1)` to always read the latest value",
  create: (context: RuleContext) => ({
    CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
      if (!isSetterCall(node)) return;
      if (!node.arguments?.length) return;
      if (!isNodeOfType(node.callee, "Identifier")) return;
      if (!isUseStateSetterInScope(node, node.callee.name)) return;

      const calleeName = node.callee.name;
      const argument = node.arguments[0];
      const expectedStateName = deriveStateVariableName(calleeName);
      const statePair = resolveReactUseStatePair(node.callee, context.scopes);
      const stateSymbol = statePair?.stateSymbol;
      const renderFunction = statePair ? findEnclosingFunction(statePair.declarator) : null;
      const matchesExpectedStateBinding = (operand: EsTreeNode | null | undefined): boolean => {
        if (!isNodeOfType(operand, "Identifier") || operand.name !== expectedStateName)
          return false;
        const operandSymbol = context.scopes.symbolFor(operand);
        return (
          !stateSymbol ||
          !operandSymbol ||
          operandSymbol.id === stateSymbol.id ||
          !renderFunction ||
          !isReadonlyRenderInput(operandSymbol, renderFunction, context.scopes)
        );
      };

      // The arithmetic / update shapes are hazardous when the closure runs
      // past later renders (deferred execution) or when one stale value can
      // feed two updates before a render (a second call to the same setter
      // in the same handler). A lone `setPage(page - 1)` in a plain sync
      // handler re-reads fresh state every discrete event and cannot lose
      // an update.
      const canSyncArithmeticGoStale = (): boolean =>
        isInsideDeferredCallback(node, context) ||
        (hasAnotherSetterCallOnSamePath(node, calleeName, context) &&
          !hasOnlyExclusiveConstantSetterSiblings(node, context.scopes));

      if (
        isNodeOfType(argument, "BinaryExpression") &&
        STATE_ARITHMETIC_OPERATORS.has(argument.operator) &&
        expectedStateName &&
        canSyncArithmeticGoStale()
      ) {
        const stateIdentifier = matchesExpectedStateBinding(argument.left)
          ? argument.left
          : matchesExpectedStateBinding(argument.right)
            ? argument.right
            : null;

        if (isNodeOfType(stateIdentifier, "Identifier")) {
          context.report({
            node,
            message: `You can lose this update because ${calleeName}(${stateIdentifier.name} ${argument.operator} ...) reads a stale value.`,
          });
          return;
        }
      }

      if (
        isNodeOfType(argument, "UpdateExpression") &&
        (argument.operator === "++" || argument.operator === "--") &&
        isNodeOfType(argument.argument, "Identifier") &&
        matchesExpectedStateBinding(argument.argument) &&
        canSyncArithmeticGoStale()
      ) {
        const display = argument.prefix
          ? `${argument.operator}${argument.argument.name}`
          : `${argument.argument.name}${argument.operator}`;
        context.report({
          node,
          message: `You can lose this update because ${calleeName}(${display}) reads a stale value & ++ grabs the wrong one.`,
        });
        return;
      }

      // HACK: 'Removing Effect Dependencies' §"Are you reading some
      // state to calculate the next state?" — the array/object spread
      // shape is the most common stale-closure trap in
      // subscription-handler / setInterval callbacks:
      //
      //   setMessages([...messages, receivedMessage]);   // stale
      //   setMessages(msgs => [...msgs, receivedMessage]); // ok
      //
      // Detect when one of the spread sources structurally references
      // the derived state variable: `setX([...x, ...])` or
      // `setX({ ...x, key: value })`.
      //
      // GATE (spread shapes): a spread merge is flagged only when the
      // call site is inside a deferred-execution context (setTimeout,
      // .then(), addEventListener, useEffect, debounce, …) where the
      // closure survives past later renders and the captured state goes
      // stale. Synchronous render-path handlers (`onClick={() =>
      // setX({...x, …})}`) close over fresh state every render. The
      // arithmetic / update shapes above additionally fire in a sync
      // handler that calls the same setter twice — that's the batching
      // case where one stale read feeds two updates before a render.
      if (!isInsideDeferredCallback(node, context)) return;
      if (expectedStateName && isNodeOfType(argument, "ArrayExpression")) {
        const spreadsState = (argument.elements ?? []).some(
          (element: EsTreeNode | null) =>
            isNodeOfType(element, "SpreadElement") && matchesExpectedStateBinding(element.argument),
        );
        if (spreadsState) {
          context.report({
            node,
            message: `You can lose this update because ${calleeName}([...${expectedStateName}, ...]) reads a stale value.`,
          });
          return;
        }
      }

      if (expectedStateName && isNodeOfType(argument, "ObjectExpression")) {
        const spreadsState = (argument.properties ?? []).some(
          (property: EsTreeNode | null) =>
            isNodeOfType(property, "SpreadElement") &&
            matchesExpectedStateBinding(property.argument),
        );
        if (spreadsState) {
          context.report({
            node,
            message: `You can lose this update because ${calleeName}({ ...${expectedStateName}, ... }) reads a stale value.`,
          });
          return;
        }
      }
    },
  }),
});
