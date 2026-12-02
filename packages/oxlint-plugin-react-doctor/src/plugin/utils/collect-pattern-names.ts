import type { EsTreeNode } from "./es-tree-node.js";
import { isNodeOfType } from "./is-node-of-type.js";

// HACK: collects every locally-bound name introduced by a parameter list,
// recursing into nested object/array patterns. We need every binding so
// `noDerivedUseState` can detect e.g. `function Foo({ user: { name } })` ->
// `useState(name)` (false negative if we only added "user").
export const collectPatternNames = (
  rawPattern: EsTreeNode | null,
  into: Set<string>,
  unwrap?: (pattern: EsTreeNode) => EsTreeNode,
): void => {
  if (!rawPattern) return;
  const pattern = unwrap?.(rawPattern) ?? rawPattern;

  if (isNodeOfType(pattern, "Identifier")) {
    into.add(pattern.name);
    return;
  }

  if (isNodeOfType(pattern, "AssignmentPattern")) {
    collectPatternNames(pattern.left, into, unwrap);
    return;
  }

  if (isNodeOfType(pattern, "RestElement")) {
    collectPatternNames(pattern.argument, into, unwrap);
    return;
  }

  if (isNodeOfType(pattern, "ArrayPattern")) {
    for (const element of pattern.elements ?? []) {
      collectPatternNames(element, into, unwrap);
    }
    return;
  }

  if (isNodeOfType(pattern, "ObjectPattern")) {
    for (const property of pattern.properties ?? []) {
      if (isNodeOfType(property, "RestElement")) {
        collectPatternNames(property.argument, into, unwrap);
        continue;
      }
      if (isNodeOfType(property, "Property")) {
        // The bound name lives in `property.value` (which may itself be
        // a nested pattern). The `property.key` is the source-side name
        // and only matters when it equals `property.value` (shorthand).
        collectPatternNames(property.value, into, unwrap);
      }
    }
  }
};
