import { HOOKS_WITH_DEPS } from "../../constants/react.js";
import type { ScopeDescriptor, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import type { ComponentBindingStackTrackerCallbacks } from "../../utils/component-binding-stack-tracker-callbacks.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findValueBinding } from "../../utils/find-value-binding.js";
import { isComponentAssignment } from "../../utils/is-component-assignment.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import { isNonReactEffectEventCallee } from "../../utils/is-non-react-effect-event-callee.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isUppercaseName } from "../../utils/is-uppercase-name.js";
import type { RuleContext } from "../../utils/rule-context.js";
import type { RuleVisitors } from "../../utils/rule-visitors.js";

interface ComponentBindingStackTracker {
  isInsideComponent: () => boolean;
  hasBinding: (binding: SymbolDescriptor) => boolean;
  addBindingToCurrentFrame: (binding: SymbolDescriptor) => void;
  visitors: RuleVisitors;
}

const createComponentBindingStackTracker = (
  callbacks?: ComponentBindingStackTrackerCallbacks,
): ComponentBindingStackTracker => {
  const componentBindingStack: Array<Map<ScopeDescriptor, Set<string>>> = [];

  const isInsideComponent = (): boolean => componentBindingStack.length > 0;

  const hasBinding = (binding: SymbolDescriptor): boolean =>
    componentBindingStack.some((frame) => frame.get(binding.scope)?.has(binding.name));

  const addBindingToCurrentFrame = (binding: SymbolDescriptor): void => {
    const frame = componentBindingStack.at(-1);
    if (!frame) return;
    const names = frame.get(binding.scope) ?? new Set<string>();
    names.add(binding.name);
    frame.set(binding.scope, names);
  };

  const visitors: RuleVisitors = {
    FunctionDeclaration(node: EsTreeNode) {
      if (!isNodeOfType(node, "FunctionDeclaration")) return;
      if (!node.id || !isUppercaseName(node.id.name)) return;
      componentBindingStack.push(new Map());
    },
    "FunctionDeclaration:exit"(node: EsTreeNode) {
      if (!isNodeOfType(node, "FunctionDeclaration")) return;
      if (!node.id || !isUppercaseName(node.id.name)) return;
      componentBindingStack.pop();
    },
    VariableDeclarator(node: EsTreeNode) {
      if (isComponentAssignment(node)) {
        componentBindingStack.push(new Map());
        return;
      }
      callbacks?.onVariableDeclarator?.(node);
    },
    "VariableDeclarator:exit"(node: EsTreeNode) {
      if (isComponentAssignment(node)) componentBindingStack.pop();
    },
  };

  return { isInsideComponent, hasBinding, addBindingToCurrentFrame, visitors };
};

// HACK: useEffectEvent's identity is intentionally unstable — it captures
// the latest props/state on each call. Listing it in a useEffect/useMemo/
// useCallback dep array fundamentally misuses the API and would cause the
// effect to re-run constantly. The recommended pattern is to call the
// effect-event from inside the effect body without listing it as a dep.
//
export const noEffectEventInDeps = defineRule({
  id: "no-effect-event-in-deps",
  title: "Effect Event listed in effect deps",
  tags: ["test-noise"],
  severity: "error",
  recommendation:
    "Call the useEffectEvent function inside the effect body and don't list it in the deps. It's non-reactive on purpose, so it must be omitted.",
  create: (context: RuleContext) => {
    const componentBindings = createComponentBindingStackTracker({
      onVariableDeclarator: (declaratorNode: EsTreeNode) => {
        if (!isNodeOfType(declaratorNode, "VariableDeclarator")) return;
        if (!isNodeOfType(declaratorNode.id, "Identifier")) return;
        const initializer = declaratorNode.init;
        if (!initializer || !isNodeOfType(initializer, "CallExpression")) return;
        if (!isReactHookCall(initializer, "useEffectEvent", context.scopes)) return;
        // A same-named `useEffectEvent` imported from a non-React package OR
        // defined in this module (userland polyfill) returns a STABLE
        // callback — listing it in deps is fine, so it must not taint the
        // binding set. Only React's export / a bare global carries the
        // unstable-identity semantics.
        if (isNonReactEffectEventCallee(initializer.callee, declaratorNode, context.scopes)) {
          return;
        }
        const binding = context.scopes.symbolFor(declaratorNode.id);
        if (binding) componentBindings.addBindingToCurrentFrame(binding);
      },
    });

    return {
      ...componentBindings.visitors,
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (!isReactHookCall(node, HOOKS_WITH_DEPS, context.scopes) || node.arguments.length < 2) {
          return;
        }
        if (!componentBindings.isInsideComponent()) return;
        const depsNode = node.arguments[1];
        if (!isNodeOfType(depsNode, "ArrayExpression")) return;

        for (const element of depsNode.elements ?? []) {
          if (!isNodeOfType(element, "Identifier")) continue;
          const symbol = context.scopes.symbolFor(element);
          const binding = symbol && findValueBinding(symbol);
          if (binding && componentBindings.hasBinding(binding)) {
            context.report({
              node: element,
              message: `Listing "${element.name}" in the deps defeats useEffectEvent — Effect Events are non-reactive and must be omitted from deps.`,
            });
          }
        }
      },
    };
  },
});
