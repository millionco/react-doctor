import { EFFECT_HOOK_NAMES } from "../../constants/react.js";
import { defineRule } from "../../utils/define-rule.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { collectEffectStateWriteFacts } from "./utils/collect-effect-state-write-facts.js";
import { hasAdjacentImperativeRefCommand } from "./utils/has-adjacent-imperative-ref-command.js";
import { getProgramAnalysis } from "./utils/effect/get-program-analysis.js";
import { isDirectNumericStateAccumulation } from "./utils/is-direct-numeric-state-accumulation.js";
import { isCachedAsyncResultIdentityStamp } from "./utils/is-cached-async-result-identity-stamp.js";
import { hasNativeResizeStateWriter } from "./utils/has-native-resize-state-writer.js";
import { isHistoryDependentStateWrite } from "./utils/is-history-dependent-state-write.js";
import { isObservedCommittedStateSnapshot } from "./utils/is-observed-committed-state-snapshot.js";
import { isRenderKnownSelectionRepair } from "./utils/is-render-known-selection-repair.js";
import { hasUserInputSetterWriter } from "./utils/has-user-input-setter-writer.js";
import { isMatchedSdkStateSnapshot } from "./utils/is-matched-sdk-state-snapshot.js";
import { isStateHistoryAccumulation } from "./utils/is-state-history-accumulation.js";

export const noDerivedStateEffect = defineRule({
  id: "no-derived-state-effect",
  title: "Derived state stored in an effect",
  severity: "warn",
  tags: ["test-noise"],
  recommendation:
    "Work out derived values while rendering: `const x = fn(dep)`. To reset a component's state when a prop changes, give it a key prop: `<Component key={prop} />`. See https://react.dev/learn/you-might-not-need-an-effect",
  create: (context: RuleContext) => ({
    CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
      if (!isReactHookCall(node, EFFECT_HOOK_NAMES, context.scopes)) return;
      const analysis = getProgramAnalysis(node);
      if (!analysis) return;
      const derivedWrite = collectEffectStateWriteFacts(analysis, context, node, context.filename, {
        includeConsumedStateAccumulator: true,
      }).find(
        (fact) =>
          ((fact.isRenderKnownCopy &&
            !fact.resetsSourceState &&
            !fact.hasConsumedStateAccumulator &&
            !isDirectNumericStateAccumulation(context, node, fact) &&
            !isStateHistoryAccumulation(context, node, fact)) ||
            isRenderKnownSelectionRepair(analysis, node, fact)) &&
          !hasAdjacentImperativeRefCommand(analysis, context, node, fact.callExpression) &&
          !isCachedAsyncResultIdentityStamp(
            node,
            fact.stateDeclarator,
            fact.callExpression,
            context,
          ) &&
          !hasUserInputSetterWriter(analysis, context, fact.setterReference, node, false, {
            nativeEventWitnessOnly: true,
          }) &&
          !hasNativeResizeStateWriter(fact.stateDeclarator, node, fact.callExpression, context) &&
          !isMatchedSdkStateSnapshot({ context, effectCall: node, fact }) &&
          !isHistoryDependentStateWrite(node, fact.callExpression, context.scopes) &&
          !isObservedCommittedStateSnapshot(node, fact.callExpression, context.scopes),
      );
      if (!derivedWrite) return;
      context.report({
        node,
        message: "You pay an extra render for state you can derive from other values.",
      });
    },
  }),
});
