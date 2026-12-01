import { isCallReceiverOrCalleeRead } from "../../utils/is-call-receiver-or-callee-read.js";
import { createReachableNodeChecker } from "../../utils/create-reachable-node-checker.js";
import {
  BUILTIN_HOOK_NAMES,
  EFFECT_HOOK_NAMES,
  UNARY_PAYLOAD_CALLBACK_ARGUMENT_COUNT,
} from "../../constants/react.js";
import type { SymbolDescriptor } from "../../semantic/scope-analysis.js";
import { collectSynchronouslyInvokedLocalFunctions } from "../../utils/collect-effect-invoked-functions.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { isBindingAssignmentTarget } from "../../utils/is-binding-assignment-target.js";
import { defineRule } from "../../utils/define-rule.js";
import { getNodeStartIndex } from "../../utils/get-node-start-index.js";

import { getRootIdentifier } from "../../utils/get-root-identifier.js";
import { isNodeReachableWithinFunction } from "../../utils/is-node-reachable-within-function.js";
import { isComponentAssignment } from "../../utils/is-component-assignment.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import { isReactHookName } from "../../utils/is-react-hook-name.js";
import { isUppercaseName } from "../../utils/is-uppercase-name.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { getEffectLocalPayloadSourceSymbol } from "./utils/get-effect-local-payload-source-symbol.js";
import { collectUseStateBindings } from "./utils/collect-use-state-bindings.js";
import { collectRenderReachableExpressions } from "./utils/collect-render-reachable-expressions.js";
import { expandTransitiveDependencies } from "./utils/expand-transitive-dependencies.js";
import { isSetterCalledDuringRender } from "./utils/is-setter-called-during-render.js";
import { createExternalLocationInvalidationChecker } from "./utils/create-external-location-invalidation-checker.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { hasPairedRenderRefNotification } from "./utils/has-paired-render-ref-notification.js";
import { getComponentRenderDependencyAnalysis } from "./utils/get-component-render-dependency-analysis.js";

interface EffectDependencyInfo {
  dependencyNames: Set<string>;
  dependencySymbols: Set<SymbolDescriptor>;
  payloadReadSymbols: Set<SymbolDescriptor>;
  synchronouslyCalledFunctionNames: Set<string>;
  synchronouslyCalledFunctionSymbols: Set<SymbolDescriptor>;
  payloadReadNames: Set<string>;
  nestedCallbackCalledFunctionNames: Set<string>;
}

interface ComponentStateUsageInfo {
  calledSetterNames: Set<string>;
  customHookArgumentNames: Set<string>;
  effectInfos: EffectDependencyInfo[];
}

// A read whose enclosing expression is the TEST of a conditional — the
// `currentPage < visibleRange.start` in `if (currentPage < visibleRange.start)`
// — feeds control flow, not a value that leaves the effect. Member reads
// inside a guard are still guard reads (lumina PDFThumbnails, delta audit).
const isInsideConditionTest = (identifier: EsTreeNode, stopAt: EsTreeNode): boolean => {
  let current: EsTreeNode | null | undefined = identifier;
  let parent = current.parent;
  while (parent && current !== stopAt) {
    if (
      (isNodeOfType(parent, "IfStatement") ||
        isNodeOfType(parent, "ConditionalExpression") ||
        isNodeOfType(parent, "WhileStatement") ||
        isNodeOfType(parent, "DoWhileStatement")) &&
      (parent as { test?: EsTreeNode }).test === current
    ) {
      return true;
    }
    current = parent;
    parent = current.parent;
  }
  return false;
};

// One entry per effect hook call: the root names listed in its dependency
// array, the functions its callback invokes SYNCHRONOUSLY (nested
// callbacks like `.then(...)` or timers are excluded — a setter called there
// is an async trigger for the next re-run, not a same-pass echo), the
// names whose VALUE the callback actually consumes (member access or a call
// argument outside guard tests), and the functions invoked from NESTED
// callbacks (promise continuations, timers) — a setter called there
// re-triggers the effect later, so the state drives an async loop.
// A guard-only read (`if (closing && ...)`) is not a payload read.
const collectComponentStateUsageInfo = (
  componentBody: EsTreeNode,
  setterNames: ReadonlySet<string>,
  context: RuleContext,
  isReachableNode: (node: EsTreeNode) => boolean,
): ComponentStateUsageInfo => {
  const { scopes } = context;
  const componentFunction = context.cfg.enclosingFunction(componentBody);
  const callbackParameterSymbols = new Set<SymbolDescriptor>();
  if (isFunctionLike(componentFunction)) {
    const [componentParameter] = componentFunction.params;
    if (isNodeOfType(componentParameter, "ObjectPattern")) {
      for (const property of componentParameter.properties) {
        if (
          !isNodeOfType(property, "Property") ||
          property.computed ||
          !isNodeOfType(property.value, "Identifier")
        )
          continue;
        const parameterSymbol = scopes.symbolFor(property.value);
        if (
          parameterSymbol?.kind === "parameter" &&
          parameterSymbol.scope.node === componentFunction &&
          parameterSymbol.declarationNode === componentParameter &&
          parameterSymbol.bindingIdentifier === property.value &&
          parameterSymbol.references.every(
            (reference) =>
              reference.flag === "read" && !isBindingAssignmentTarget(reference.identifier),
          )
        ) {
          callbackParameterSymbols.add(parameterSymbol);
        }
      }
    }
  }
  const calledSetterNames = new Set<string>();
  const customHookArgumentNames = new Set<string>();
  const effectInfos: EffectDependencyInfo[] = [];
  walkAst(componentBody, (child: EsTreeNode) => {
    if (!isNodeOfType(child, "CallExpression")) return;
    const directCalleeName = isNodeOfType(child.callee, "Identifier") ? child.callee.name : null;
    if (directCalleeName !== null && setterNames.has(directCalleeName)) {
      calledSetterNames.add(directCalleeName);
    }
    const customHookCalleeName =
      directCalleeName ??
      (isNodeOfType(child.callee, "MemberExpression") &&
      !child.callee.computed &&
      isNodeOfType(child.callee.property, "Identifier")
        ? child.callee.property.name
        : null);
    if (customHookCalleeName !== null) {
      if (
        isReactHookName(customHookCalleeName) &&
        !isReactHookCall(child, BUILTIN_HOOK_NAMES, scopes) &&
        !BUILTIN_HOOK_NAMES.has(customHookCalleeName) &&
        !EFFECT_HOOK_NAMES.has(customHookCalleeName)
      ) {
        for (const argument of child.arguments ?? []) {
          walkAst(argument as EsTreeNode, (argumentNode: EsTreeNode) => {
            if (isNodeOfType(argumentNode, "Identifier")) {
              customHookArgumentNames.add(argumentNode.name);
            }
          });
        }
      }
    }
    if (!isReactHookCall(child, EFFECT_HOOK_NAMES, scopes)) return;
    const dependencyNames = new Set<string>();
    const dependencySymbols = new Set<SymbolDescriptor>();
    const payloadReadSymbols = new Set<SymbolDescriptor>();
    const sourceSymbolsByPayloadAlias = new Map<SymbolDescriptor, SymbolDescriptor | null>();
    for (const argument of child.arguments ?? []) {
      if (!isNodeOfType(argument, "ArrayExpression")) continue;
      for (const element of argument.elements ?? []) {
        if (!element) continue;
        const rootIdentifier = getRootIdentifier(element);
        if (!rootIdentifier) continue;
        dependencyNames.add(rootIdentifier.name);
        const dependencySymbol = scopes.symbolFor(rootIdentifier);
        if (dependencySymbol) dependencySymbols.add(dependencySymbol);
      }
    }
    const synchronouslyCalledFunctionNames = new Set<string>();
    const synchronouslyCalledFunctionSymbols = new Set<SymbolDescriptor>();
    const payloadReadNames = new Set<string>();
    const nestedCallbackCalledFunctionNames = new Set<string>();
    const effectCallback = child.arguments?.[0];
    if (
      isNodeOfType(effectCallback, "ArrowFunctionExpression") ||
      isNodeOfType(effectCallback, "FunctionExpression")
    ) {
      const hasSupportedPayloadConsumer =
        !effectCallback.async &&
        !effectCallback.generator &&
        effectCallback.params.length === 0 &&
        context.cfg.enclosingFunction(child) === componentFunction &&
        isNodeReachableWithinFunction(child, context, { evaluatePrimitiveLiteralTruthiness: true });
      let hasOpaqueCallbackInputs = false;
      walkAst(effectCallback.body, (bodyNode: EsTreeNode): void => {
        if (
          isNodeOfType(bodyNode, "ThisExpression") ||
          (isNodeOfType(bodyNode, "Identifier") && bodyNode.name === "arguments")
        ) {
          hasOpaqueCallbackInputs = true;
        }
        if (
          isNodeOfType(bodyNode, "CallExpression") &&
          isNodeOfType(bodyNode.callee, "Identifier")
        ) {
          let isNestedCallbackCall = false;
          let ancestor: EsTreeNode | null | undefined = bodyNode.parent;
          while (ancestor && ancestor !== effectCallback.body) {
            if (isFunctionLike(ancestor)) {
              isNestedCallbackCall = true;
              break;
            }
            ancestor = ancestor.parent;
          }
          if (bodyNode === effectCallback.body || !isNestedCallbackCall) {
            synchronouslyCalledFunctionNames.add(bodyNode.callee.name);
            const calleeSymbol = scopes.symbolFor(bodyNode.callee);
            if (calleeSymbol && isReachableNode(bodyNode)) {
              synchronouslyCalledFunctionSymbols.add(calleeSymbol);
            }
          }
          if (isNestedCallbackCall) {
            nestedCallbackCalledFunctionNames.add(bodyNode.callee.name);
          }
        }
        if (!isNodeOfType(bodyNode, "Identifier")) return;
        const parent = bodyNode.parent;
        if (!parent) return;
        if (isNodeOfType(parent, "MemberExpression") && parent.object === bodyNode) {
          if (isInsideConditionTest(bodyNode, effectCallback.body)) return;
          payloadReadNames.add(bodyNode.name);
        } else if (
          isNodeOfType(parent, "CallExpression") &&
          (parent.arguments ?? []).some((argument) => argument === bodyNode)
        ) {
          // An argument of the state's own setter (`setX(x + 1)`) writes,
          // it doesn't consume.
          const calleeName = isNodeOfType(parent.callee, "Identifier") ? parent.callee.name : null;
          if (calleeName !== null && setterNames.has(calleeName)) return;
          payloadReadNames.add(bodyNode.name);
        } else {
          return;
        }
        if (
          !hasSupportedPayloadConsumer ||
          isInsideConditionTest(bodyNode, effectCallback.body) ||
          context.cfg.enclosingFunction(bodyNode) !== effectCallback ||
          !isNodeReachableWithinFunction(bodyNode, context, {
            evaluatePrimitiveLiteralTruthiness: true,
          })
        ) {
          return;
        }
        const payloadSymbol = scopes.symbolFor(bodyNode);
        if (!payloadSymbol) return;
        payloadReadSymbols.add(payloadSymbol);
        if (
          !isNodeOfType(parent, "CallExpression") ||
          parent.optional ||
          parent.arguments.length !== UNARY_PAYLOAD_CALLBACK_ARGUMENT_COUNT ||
          !isNodeOfType(parent.callee, "Identifier")
        )
          return;
        const callbackSymbol = scopes.symbolFor(parent.callee);
        const statement = parent.parent;
        if (
          !callbackSymbol ||
          !callbackParameterSymbols.has(callbackSymbol) ||
          !isNodeOfType(statement, "ExpressionStatement") ||
          statement.expression !== parent ||
          statement.parent !== effectCallback.body
        )
          return;
        if (!sourceSymbolsByPayloadAlias.has(payloadSymbol)) {
          sourceSymbolsByPayloadAlias.set(
            payloadSymbol,
            getEffectLocalPayloadSourceSymbol({ payloadSymbol, effectCallback, context }),
          );
        }
        const sourceSymbol = sourceSymbolsByPayloadAlias.get(payloadSymbol);
        if (sourceSymbol) payloadReadSymbols.add(sourceSymbol);
      });
      if (hasOpaqueCallbackInputs) payloadReadSymbols.clear();
    }
    effectInfos.push({
      dependencyNames,
      dependencySymbols,
      payloadReadSymbols,
      synchronouslyCalledFunctionNames,
      synchronouslyCalledFunctionSymbols,
      payloadReadNames,
      nestedCallbackCalledFunctionNames,
    });
  });
  return { calledSetterNames, customHookArgumentNames, effectInfos };
};

const collectTopLevelVoidMarkedNames = (
  componentBody: EsTreeNodeOfType<"BlockStatement">,
): Set<string> => {
  const voidMarkedNames = new Set<string>();
  for (const statement of componentBody.body ?? []) {
    if (!isNodeOfType(statement, "ExpressionStatement")) continue;
    const expression = statement.expression;
    if (!isNodeOfType(expression, "UnaryExpression") || expression.operator !== "void") continue;
    if (isNodeOfType(expression.argument, "Identifier")) {
      voidMarkedNames.add(expression.argument.name);
    }
  }
  return voidMarkedNames;
};

// A render-phase call to anything but a hook (`buildSegments(now())`,
// `computeAnchoredPanelStyle(anchorEl)`) can produce different output on
// every render, so a forced re-render actually refreshes the screen.
const hasRenderPhaseNonHookCall = (componentBody: EsTreeNode): boolean => {
  let didFindRenderPhaseCall = false;
  walkAst(componentBody, (child: EsTreeNode): boolean | void => {
    if (didFindRenderPhaseCall) return false;
    if (child !== componentBody && isFunctionLike(child)) return false;
    if (!isNodeOfType(child, "CallExpression")) return;
    const calleeName = isNodeOfType(child.callee, "Identifier")
      ? child.callee.name
      : isNodeOfType(child.callee, "MemberExpression") &&
          isNodeOfType(child.callee.property, "Identifier")
        ? child.callee.property.name
        : null;
    if (calleeName !== null && isReactHookName(calleeName)) return;
    didFindRenderPhaseCall = true;
  });
  return didFindRenderPhaseCall;
};

export const rerenderStateOnlyInHandlers = defineRule({
  id: "rerender-state-only-in-handlers",
  title: "State only used in handlers",
  severity: "warn",
  tags: ["test-noise"],
  category: "Performance",
  recommendation:
    "Use useRef instead of useState when the value is only set and never shown on screen. `ref.current = ...` updates it without redrawing the component.",
  create: (context: RuleContext) => {
    const checkComponent = (componentBody: EsTreeNode | null | undefined): void => {
      if (!componentBody || !isNodeOfType(componentBody, "BlockStatement")) return;
      const firstRenderExit = componentBody.body.find(
        (statement) =>
          isNodeOfType(statement, "ReturnStatement") || isNodeOfType(statement, "ThrowStatement"),
      );
      const bindings = collectUseStateBindings(componentBody, context.scopes).filter(
        (binding) =>
          !firstRenderExit ||
          getNodeStartIndex(binding.declarator) < getNodeStartIndex(firstRenderExit),
      );
      if (bindings.length === 0) return;
      const {
        dependencyGraph,
        directRenderNames: cachedDirectRenderNames,
        renderReachableNames: cachedRenderReachableNames,
      } = getComponentRenderDependencyAnalysis(componentBody, context.scopes);
      if (bindings.every((binding) => cachedRenderReachableNames.has(binding.valueName))) return;

      const renderReachableExpressions = collectRenderReachableExpressions(componentBody);
      if (renderReachableExpressions.length === 0) return;

      const directRenderNames = new Set(cachedDirectRenderNames);
      const renderReachableNames = new Set(cachedRenderReachableNames);
      // A top-level `void someState;` is the deliberate "re-render to
      // refresh render output" marker (WaterfallHUD's `void now` next to
      // `buildSegments(performance.now())`) — but only when the render
      // body computes something call-based that can change between
      // renders. With static-only output the statement is just
      // unused-variable hygiene and the state-triggered re-render really
      // is wasted, so the marker must not suppress the diagnostic.
      if (hasRenderPhaseNonHookCall(componentBody)) {
        const additionalRenderNames = new Set<string>();
        for (const voidMarkedName of collectTopLevelVoidMarkedNames(componentBody)) {
          directRenderNames.add(voidMarkedName);
          additionalRenderNames.add(voidMarkedName);
        }
        for (const reachableName of expandTransitiveDependencies(
          additionalRenderNames,
          dependencyGraph,
        )) {
          renderReachableNames.add(reachableName);
        }
      }
      const setterNames = new Set(bindings.map((binding) => binding.setterName));
      // A state name in an effect's dependency array marks the state as
      // reactively consumed: the effect must re-run when it changes, and a
      // `useRef` swap would silently stop those re-runs, so the re-render is
      // load-bearing rather than wasted. The one shape that stays flagged is
      // the self-echo loop — a dep-listing effect that reads the state only
      // as a guard and calls its setter synchronously
      // (`useEffect(() => { if (x) { fire(); setX(false); } }, [x])`): the
      // state never leaves the effect as a value, so a ref (or no state at
      // all) would work. An effect that consumes the PAYLOAD (member reads,
      // call arguments) before clearing is a handoff, not an echo.
      const { calledSetterNames, customHookArgumentNames, effectInfos } =
        collectComponentStateUsageInfo(
          componentBody,
          setterNames,
          context,
          createReachableNodeChecker(context.cfg),
        );
      const selfEchoValueNames = new Set<string>();
      for (const binding of bindings) {
        // A setter also invoked from a NESTED callback of the same effect
        // (`.finally(() => setRunningQueueId(null))`, a retry timer) clears
        // the slot later and re-triggers the effect — the state drives an
        // async dequeue loop, so the re-render is load-bearing, not an echo
        // (portos VideoGen, delta audit).
        const hasGuardOnlySynchronousSelfWrite = effectInfos.some(
          (effectInfo) =>
            effectInfo.dependencyNames.has(binding.valueName) &&
            effectInfo.synchronouslyCalledFunctionNames.has(binding.setterName) &&
            !effectInfo.payloadReadNames.has(binding.valueName) &&
            !effectInfo.nestedCallbackCalledFunctionNames.has(binding.setterName),
        );
        if (hasGuardOnlySynchronousSelfWrite) selfEchoValueNames.add(binding.valueName);
      }
      const renderedStateSetterSymbols = new Set<SymbolDescriptor>();
      const stateValueSymbolsByName = new Map<string, SymbolDescriptor>();
      for (const binding of bindings) {
        const valueIdentifier = isNodeOfType(binding.declarator.id, "ArrayPattern")
          ? binding.declarator.id.elements[0]
          : null;
        const valueSymbol = valueIdentifier ? context.scopes.symbolFor(valueIdentifier) : null;
        if (valueSymbol) stateValueSymbolsByName.set(binding.valueName, valueSymbol);
        if (!renderReachableNames.has(binding.valueName)) continue;
        const setterIdentifier = isNodeOfType(binding.declarator.id, "ArrayPattern")
          ? binding.declarator.id.elements[1]
          : null;
        const setterSymbol = setterIdentifier ? context.scopes.symbolFor(setterIdentifier) : null;
        if (
          setterSymbol &&
          !setterSymbol.references.some(
            (reference) =>
              reference.flag !== "read" || isBindingAssignmentTarget(reference.identifier),
          )
        ) {
          renderedStateSetterSymbols.add(setterSymbol);
        }
      }
      const payloadStateValueSymbolsByName = new Map<string, SymbolDescriptor>();
      for (const binding of bindings) {
        if (!selfEchoValueNames.has(binding.valueName)) continue;
        if (!isNodeOfType(binding.declarator.id, "ArrayPattern")) continue;
        const [valueIdentifier, setterIdentifier] = binding.declarator.id.elements;
        const valueSymbol = valueIdentifier ? context.scopes.symbolFor(valueIdentifier) : null;
        const setterSymbol = setterIdentifier ? context.scopes.symbolFor(setterIdentifier) : null;
        if (
          !valueSymbol ||
          !setterSymbol ||
          valueSymbol.kind !== "const" ||
          setterSymbol.kind !== "const" ||
          [valueSymbol, setterSymbol].some((symbol) =>
            symbol.references.some(
              (reference) =>
                reference.flag !== "read" || isBindingAssignmentTarget(reference.identifier),
            ),
          )
        ) {
          continue;
        }
        payloadStateValueSymbolsByName.set(binding.valueName, valueSymbol);
      }
      const effectConsumedNames = new Set<string>();
      for (const effectInfo of effectInfos) {
        const writesRenderedState = Array.from(effectInfo.synchronouslyCalledFunctionSymbols).some(
          (calleeSymbol) => renderedStateSetterSymbols.has(calleeSymbol),
        );
        for (const dependencyName of effectInfo.dependencyNames) {
          const valueSymbol = stateValueSymbolsByName.get(dependencyName);
          const publishesRenderedState =
            writesRenderedState &&
            Boolean(valueSymbol && effectInfo.dependencySymbols.has(valueSymbol));
          const payloadValueSymbol = payloadStateValueSymbolsByName.get(dependencyName);
          const consumesStatePayload =
            payloadValueSymbol &&
            effectInfo.dependencySymbols.has(payloadValueSymbol) &&
            effectInfo.payloadReadSymbols.has(payloadValueSymbol);
          if (
            !selfEchoValueNames.has(dependencyName) ||
            publishesRenderedState ||
            consumesStatePayload
          ) {
            effectConsumedNames.add(dependencyName);
          }
        }
      }
      for (const hookArgumentName of customHookArgumentNames) {
        effectConsumedNames.add(hookArgumentName);
      }
      for (const reachableName of expandTransitiveDependencies(
        effectConsumedNames,
        dependencyGraph,
      )) {
        renderReachableNames.add(reachableName);
      }
      const componentFunction = context.cfg.enclosingFunction(componentBody);
      const doesSetterInvalidateExternalLocation = isFunctionLike(componentFunction)
        ? createExternalLocationInvalidationChecker({
            componentBody,
            componentFunction,
            context,
            directRenderNames,
            renderReachableExpressions,
          })
        : () => false;
      const isReachableNode = createReachableNodeChecker(context.cfg);
      const renderInvokedFunctions = collectSynchronouslyInvokedLocalFunctions(
        componentBody,
        context.scopes,
        isReachableNode,
        (functionNode) => {
          if (!isNodeOfType(functionNode, "FunctionDeclaration") || !functionNode.id) return true;
          let declarationScope = context.scopes.scopeFor(functionNode);
          while (true) {
            const functionSymbol = declarationScope.symbolsByName.get(functionNode.id.name);
            if (functionSymbol?.declarationNode === functionNode) {
              return !functionSymbol.references.some(
                (reference) =>
                  reference.flag !== "read" || isBindingAssignmentTarget(reference.identifier),
              );
            }
            if (!declarationScope.parent) return false;
            declarationScope = declarationScope.parent;
          }
        },
      );
      for (const binding of bindings) {
        if (renderReachableNames.has(binding.valueName)) continue;
        const valueBindingIdentifier = isNodeOfType(binding.declarator.id, "ArrayPattern")
          ? binding.declarator.id.elements[0]
          : null;
        const valueSymbol = valueBindingIdentifier
          ? context.scopes.symbolFor(valueBindingIdentifier)
          : null;
        if (
          valueSymbol?.references.some((reference) => {
            if (
              reference.flag === "write" ||
              !isReachableNode(reference.identifier) ||
              !isCallReceiverOrCalleeRead(reference.identifier)
            ) {
              return false;
            }
            const enclosingFunction = findEnclosingFunction(reference.identifier);
            return Boolean(enclosingFunction && renderInvokedFunctions.has(enclosingFunction));
          })
        ) {
          continue;
        }
        const setterBindingIdentifier = isNodeOfType(binding.declarator.id, "ArrayPattern")
          ? binding.declarator.id.elements?.[1]
          : null;
        if (
          setterBindingIdentifier &&
          doesSetterInvalidateExternalLocation(setterBindingIdentifier)
        ) {
          continue;
        }
        // Underscore-only or underscore-prefixed value names signal
        // the user is intentionally using useState to FORCE a re-
        // render and doesn't care about the value (`const [_, force]
        // = useState(0)`, `const [_force, setForce] = useState(false)`).
        // This is the canonical "trigger a re-render imperatively"
        // pattern — useRef wouldn't work because ref updates don't
        // re-render. Skip.
        if (binding.valueName === "_" || binding.valueName.startsWith("_")) continue;
        // Setter names that match force-rerender conventions
        // (`triggerRender`, `forceUpdate`, `rerender`, `forceRender`,
        // `tick`, `bump`, `bumpVersion`) — these names literally
        // declare the user's intent: re-render on demand. Skip.
        const setterSuffix = binding.setterName.slice(3); // 'set' + suffix
        if (
          /^(TriggerRender|ForceUpdate|Rerender|ForceRender|Tick|Bump|BumpVersion|InvalidateRender|Refresh|Repaint)$/i.test(
            setterSuffix,
          )
        ) {
          continue;
        }

        if (!calledSetterNames.has(binding.setterName)) continue;

        // The "store information from previous renders" pattern reads the
        // value in a render-phase guard (`if (value !== prevValue)`) and
        // re-syncs it by calling the setter during render. Such a value
        // shapes render-phase control flow, so it is NOT write-only and a
        // `useRef` swap would break the adjustment. Skip it.
        if (isSetterCalledDuringRender(componentBody, binding.setterName)) continue;
        if (hasPairedRenderRefNotification(binding, componentBody, context)) continue;

        context.report({
          node: binding.declarator,
          message: `Each update to "${binding.valueName}" redraws your component for nothing because this useState is set but never shown on screen.`,
        });
      }
    };

    return {
      FunctionDeclaration(node: EsTreeNodeOfType<"FunctionDeclaration">) {
        if (!node.id?.name || !isUppercaseName(node.id.name)) return;
        checkComponent(node.body);
      },
      VariableDeclarator(node: EsTreeNodeOfType<"VariableDeclarator">) {
        if (!isComponentAssignment(node)) return;
        if (
          !isNodeOfType(node.init, "ArrowFunctionExpression") &&
          !isNodeOfType(node.init, "FunctionExpression")
        )
          return;
        checkComponent(node.init.body);
      },
    };
  },
});
