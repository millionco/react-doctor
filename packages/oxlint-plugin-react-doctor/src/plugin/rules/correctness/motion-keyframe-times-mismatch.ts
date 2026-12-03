import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { getStaticArrayExpressionLength } from "../../utils/get-static-array-expression-length.js";
import { getStaticMotionPropObject } from "../../utils/get-static-motion-prop-object.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { getEffectiveStyleProperty } from "../design/utils/get-effective-style-property.js";

const getKeyframeTimings = (
  animationObject: EsTreeNodeOfType<"ObjectExpression">,
): ReadonlyMap<string, number | null> | null => {
  const keyframes = new Map<string, number | null>();
  for (const property of animationObject.properties) {
    if (!isNodeOfType(property, "Property")) return null;
    const propertyName = getStaticPropertyKeyName(property, { allowComputedString: true });
    if (!propertyName) return null;
    if (propertyName === "transition") continue;
    keyframes.set(propertyName, getStaticArrayExpressionLength(property.value));
  }
  return keyframes;
};

const isClosedObjectLiteral = (transition: EsTreeNodeOfType<"ObjectExpression">): boolean =>
  transition.properties.every((property) => {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.method) {
      return false;
    }
    const name = getStaticPropertyKeyName(property, { allowComputedString: true });
    return name !== null && name !== "__proto__";
  });

const hasNoInheritance = (transition: EsTreeNodeOfType<"ObjectExpression">): boolean => {
  const inherit = getEffectiveStyleProperty(transition.properties, "inherit");
  return !inherit || (isNodeOfType(inherit.value, "Literal") && inherit.value.value === false);
};

const hasProvenMatchingOverride = (
  transition: EsTreeNodeOfType<"ObjectExpression">,
  propertyName: string,
  length: number,
): boolean => {
  const directOverride = getEffectiveStyleProperty(transition.properties, propertyName);
  // A parent transition can supply a more specific property than this default.
  const canUseDefault =
    !directOverride &&
    hasNoInheritance(transition) &&
    !Object.hasOwn(Object.prototype, propertyName);
  const override =
    directOverride ??
    (canUseDefault ? getEffectiveStyleProperty(transition.properties, "default") : null);
  if (!override || !isNodeOfType(override.value, "ObjectExpression")) return false;
  const options = override.value;
  if (
    !isClosedObjectLiteral(options) ||
    getEffectiveStyleProperty(options.properties, propertyName) ||
    getEffectiveStyleProperty(options.properties, "default")
  ) {
    return false;
  }
  const times = getEffectiveStyleProperty(options.properties, "times");
  if (times) return getStaticArrayExpressionLength(times.value) === length;
  // Older Motion drops the root options here. Newer Motion can opt into inheriting them.
  return hasNoInheritance(options);
};

export const motionKeyframeTimesMismatch = defineRule({
  id: "motion-keyframe-times-mismatch",
  title: "Motion keyframes and times have different lengths",
  severity: "error",
  category: "Correctness",
  recommendation:
    "Provide one transition time for each keyframe so Motion can place every value on the animation timeline.",
  create: (context: RuleContext) => ({
    JSXOpeningElement(node: EsTreeNodeOfType<"JSXOpeningElement">) {
      const animationObject = getStaticMotionPropObject(node, "animate", context.scopes);
      if (!animationObject) return;
      const keyframes = getKeyframeTimings(animationObject);
      if (!keyframes?.size) return;
      const nested = getEffectiveStyleProperty(animationObject.properties, "transition");
      const nestedTransition =
        nested && isNodeOfType(nested.value, "ObjectExpression") ? nested.value : null;
      const directTransition = getStaticMotionPropObject(node, "transition", context.scopes);
      const transitionObject = nestedTransition ?? directTransition;
      if (!transitionObject) return;
      const timesProperty = getEffectiveStyleProperty(transitionObject.properties, "times");
      if (!timesProperty) return;
      const timesLength = getStaticArrayExpressionLength(timesProperty.value);
      if (timesLength === null) return;
      const canProveOverrides =
        (!nested || nestedTransition !== null) &&
        isClosedObjectLiteral(animationObject) &&
        isClosedObjectLiteral(transitionObject);
      const unmatchedLength = [...keyframes].find(
        ([propertyName, length]) =>
          length !== null &&
          length !== timesLength &&
          !(canProveOverrides && hasProvenMatchingOverride(transitionObject, propertyName, length)),
      )?.[1];
      if (unmatchedLength == null) return;
      context.report({
        node: timesProperty,
        message: `This transition has ${timesLength} time stops for ${unmatchedLength} keyframes. The times array must match the keyframe count.`,
      });
    },
  }),
});
