import { isPrivateStorageInitializationWrite } from "./utils/is-private-storage-initialization-write.js";
import { isOwnedControllerRecordReset } from "./utils/is-owned-controller-record-reset.js";
import { isPrivateInitializationLatchWrite } from "./utils/is-private-initialization-latch-write.js";
import { EFFECT_HOOK_NAMES } from "../../constants/react.js";
import { hasRootKeyedEffectDependency } from "./utils/has-root-keyed-effect-dependency.js";
import { isDirectLiteralStateReset } from "./utils/is-direct-literal-state-reset.js";
import type { SymbolDescriptor } from "../../semantic/scope-analysis.js";
import { isClosedDomQueryAccumulatorWrite } from "./utils/is-closed-dom-query-accumulator-write.js";
import { isOwnedRequestMapReset } from "./utils/is-owned-request-map-reset.js";
import { isReleasedObjectUrlStateWrite } from "./utils/is-released-object-url-state-write.js";
import { isOnlyCalledInEffect } from "./utils/is-only-called-in-effect.js";
import { isStableEffectCallbackDependency } from "./utils/is-stable-effect-callback-dependency.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";
import {
  collectEffectStateWriteFacts,
  type EffectStateWriteFact,
} from "./utils/collect-effect-state-write-facts.js";
import { getRef, getUpstreamRefs } from "./utils/effect/ast.js";
import { getProgramAnalysis } from "./utils/effect/get-program-analysis.js";
import type { ProgramAnalysis } from "./utils/effect/get-program-analysis.js";
import { getEffectDepsRefs, hasCleanup, isProp, isState } from "./utils/effect/react.js";
import { hasDeferredOrExternalEffectWork } from "./utils/has-deferred-or-external-effect-work.js";
import { hasResourceLifecycleSetterWriter } from "./utils/has-resource-lifecycle-setter-writer.js";

import { isLiveComputedStyleStateChoice } from "./utils/is-live-computed-style-state-choice.js";
import { createNativeMeasurementAdjustmentCheck } from "./utils/create-native-measurement-adjustment-check.js";
import { isPortalMountStateWrite } from "./utils/is-portal-mount-state-write.js";
import { isPrivateInitializationFlagWrite } from "./utils/is-private-initialization-flag-write.js";
import { isStateSnapshotWithDeferredReset } from "./utils/is-state-snapshot-with-deferred-reset.js";
import { isReturnedSubscriptionStateReset } from "./utils/is-returned-subscription-state-reset.js";

const writesPropDerivedValue = (analysis: ProgramAnalysis, fact: EffectStateWriteFact): boolean => {
  if (fact.writesPropDerivedMemberValue) return true;
  if (
    fact.sourceReferences.some((reference) =>
      getUpstreamRefs(analysis, reference).some((upstreamReference) =>
        isProp(analysis, upstreamReference),
      ),
    )
  ) {
    return true;
  }
  const writtenValue = fact.writeSite.value;
  if (!writtenValue) return false;
  let currentExpression = stripParenExpression(writtenValue as EsTreeNode);
  if (isFunctionLike(currentExpression) && "body" in currentExpression) {
    const functionBody: EsTreeNode = currentExpression.body;
    let readsPropDerivedValue = false;
    walkAst(functionBody, (child): boolean | void => {
      if (readsPropDerivedValue) return false;
      if (child !== functionBody && isFunctionLike(child)) return false;
      if (!isNodeOfType(child, "Identifier")) return;
      const reference = getRef(analysis, child);
      if (
        reference &&
        getUpstreamRefs(analysis, reference).some((upstreamReference) =>
          isProp(analysis, upstreamReference),
        )
      ) {
        readsPropDerivedValue = true;
        return false;
      }
    });
    return readsPropDerivedValue;
  }
  if (currentExpression.type !== "MemberExpression") return false;
  while (currentExpression.type === "MemberExpression") {
    currentExpression = stripParenExpression(currentExpression.object as EsTreeNode);
  }
  if (currentExpression.type !== "Identifier") return false;
  const reference = getRef(analysis, currentExpression);
  return Boolean(
    reference &&
    getUpstreamRefs(analysis, reference).some((upstreamReference) =>
      isProp(analysis, upstreamReference),
    ),
  );
};

export const noAdjustStateOnPropChange = defineRule({
  id: "no-adjust-state-on-prop-change",
  title: "State adjusted after a prop changes",
  severity: "warn",
  tags: ["test-noise"],
  recommendation:
    "Refactor the state adjustment by deriving values during render, resetting the component with a key, or updating related state in the event that changes the prop. Preserve any necessary effect work, such as canceling pending requests or ignoring stale responses. Avoid tracking the previous prop in more state, which preserves the duplication. See https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes",
  create: (context: RuleContext) => {
    const measurementAdjustment = createNativeMeasurementAdjustmentCheck(context);
    const mediaReceiverCache = new WeakMap<SymbolDescriptor, boolean>();
    return {
      CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
        if (!isReactHookCall(node, EFFECT_HOOK_NAMES, context.scopes)) return;
        const analysis = getProgramAnalysis(node);
        if (!analysis) return;
        const dependencyReferences = getEffectDepsRefs(analysis, node);
        if (!dependencyReferences) return;
        const hasPropDependency = dependencyReferences
          .flatMap((reference) =>
            isState(analysis, reference) ||
            isStableEffectCallbackDependency(reference.identifier, node, context.scopes)
              ? []
              : getUpstreamRefs(analysis, reference),
          )
          .some(
            (reference) =>
              isProp(analysis, reference) && !isOnlyCalledInEffect(reference, node, analysis),
          );
        if (!hasPropDependency) return;
        const facts = collectEffectStateWriteFacts(analysis, context, node, context.filename, {
          evaluatesForwardedWritesAtCallSite: true,
        });
        if (hasCleanup(analysis, node)) return;
        if (
          facts.length > 0 &&
          facts.every(
            (fact) =>
              !fact.isForwardedWrite &&
              isDirectLiteralStateReset(fact.stateDeclarator, fact.writeSite.value),
          ) &&
          hasRootKeyedEffectDependency(node, context.scopes)
        )
          return;
        for (const fact of facts) {
          if (
            fact.isDeferred ||
            (!fact.isForwardedWrite &&
              (isPrivateInitializationLatchWrite(fact.callExpression, context) ||
                isOwnedControllerRecordReset(fact.callExpression, context))) ||
            isPrivateStorageInitializationWrite(fact.writeSite, context) ||
            isOwnedRequestMapReset(fact.writeSite, context) ||
            isClosedDomQueryAccumulatorWrite(node.arguments[0], fact.writeSite, context.scopes) ||
            isPortalMountStateWrite(fact.writeSite, context) ||
            (!fact.isForwardedWrite &&
              isPrivateInitializationFlagWrite(fact.writeSite, node, context)) ||
            isReleasedObjectUrlStateWrite(fact.writeSite, context) ||
            isStateSnapshotWithDeferredReset(fact.writeSite, context) ||
            hasDeferredOrExternalEffectWork(analysis, node, context, fact.writeSite)
          ) {
            continue;
          }
          if (
            hasResourceLifecycleSetterWriter(
              analysis,
              context,
              fact.setterReference,
              node,
              dependencyReferences,
              fact.matchesStateInitializer,
              mediaReceiverCache,
              fact.isForwardedWrite ? fact.writeSite : undefined,
            )
          ) {
            continue;
          }
          if (measurementAdjustment(node, fact.callExpression)) continue;
          const isEventOwnedPropDerivedAdjustment =
            fact.hasIndependentWriter &&
            fact.readsWrittenState &&
            writesPropDerivedValue(analysis, fact);
          if (
            (!fact.isSynchronousRenderValue && !isEventOwnedPropDerivedAdjustment) ||
            fact.resetsSourceState
          ) {
            continue;
          }
          const writtenValueHasPropSource = fact.sourceReferences
            .flatMap((reference) => getUpstreamRefs(analysis, reference))
            .some((reference) => isProp(analysis, reference));
          if (writtenValueHasPropSource && !isEventOwnedPropDerivedAdjustment) {
            continue;
          }
          if (isLiveComputedStyleStateChoice(analysis, context, fact)) continue;
          if (isReturnedSubscriptionStateReset(analysis, context, node, fact)) continue;
          context.report({
            node: fact.writeSite.node,
            message:
              "Adjusting state in an effect after a prop changes can trigger another render.",
          });
        }
      },
    };
  },
});
