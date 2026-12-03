import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";

const buildSpreadOverrideMessage = (name: string): string =>
  `The later spread of \`${name}\` silently overrides the earlier one.`;

const readMemberExpressionPath = (node: EsTreeNode): string[] | null => {
  // Peel parens / TS wrappers at every recursion step so that
  // `(props.foo).baz` and `(props.foo.baz)` flatten to the same
  // canonical name.
  const stripped = stripParenExpression(node);
  if (isNodeOfType(stripped, "Identifier")) return [stripped.name];
  if (isNodeOfType(stripped, "ThisExpression")) return ["this"];
  if (isNodeOfType(stripped, "MemberExpression")) {
    const objectPath = readMemberExpressionPath(stripped.object);
    if (!objectPath) return null;
    if (isNodeOfType(stripped.property, "Identifier") && !stripped.computed) {
      objectPath.push(stripped.property.name);
      return objectPath;
    }
    if (isNodeOfType(stripped.property, "Literal") && typeof stripped.property.value === "string") {
      objectPath.push(stripped.property.value);
      return objectPath;
    }
  }
  return null;
};

// Port of `oxc_linter::rules::react::jsx_props_no_spread_multi`. Reports
// when the same identifier or member expression is spread more than once
// in a single JSX element (`<C {...props} {...props} />` or
// `<C {...this.props} {...this.props} />`).
export const jsxPropsNoSpreadMulti = defineRule({
  id: "jsx-props-no-spread-multi",
  title: "Same prop spread multiple times",
  severity: "warn",
  recommendation:
    "Spread each value at most once so later props cannot silently override earlier props from the same object.",
  create: (context) => ({
    JSXOpeningElement(node: EsTreeNodeOfType<"JSXOpeningElement">) {
      const seenPaths = new Set<string>();
      const reportedPaths = new Set<string>();
      for (const attribute of node.attributes) {
        if (!isNodeOfType(attribute, "JSXSpreadAttribute")) continue;
        const path = readMemberExpressionPath(attribute.argument);
        if (!path) continue;
        const key = JSON.stringify(path);
        if (seenPaths.has(key)) {
          if (!reportedPaths.has(key)) {
            context.report({
              node: attribute,
              message: buildSpreadOverrideMessage(path.join(".")),
            });
            reportedPaths.add(key);
          }
        } else {
          seenPaths.add(key);
        }
      }
    },
  }),
});
