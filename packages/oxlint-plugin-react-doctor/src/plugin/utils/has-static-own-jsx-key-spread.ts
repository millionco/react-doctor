import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { getStaticObjectPropertyValue } from "./get-static-object-property-value.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { getStaticTemplateLiteralValue } from "./get-static-template-literal-value.js";
import { hasJsxRuntimePragma } from "./has-jsx-runtime-pragma.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPrimitiveLiteral } from "./is-primitive-literal.js";
import {
  getStockReactStateJsxDialect,
  mayUseStaticOwnJsxKeySpread,
} from "./react-state-provider-snapshot.js";
import type { RuleContext } from "./rule-context.js";
import { stripParenExpression } from "./strip-paren-expression.js";

// A single literal spread can carry a React key without an explicit JSX
// attribute. An opaque or later spread can overwrite it with undefined.
const hasStaticOwnJsxKey = (openingElement: EsTreeNodeOfType<"JSXOpeningElement">): boolean => {
  const [spread, ...otherSpreads] = openingElement.attributes.filter((attribute) =>
    isNodeOfType(attribute, "JSXSpreadAttribute"),
  );
  if (!spread || otherSpreads.length !== 0) return false;

  const argument = stripParenExpression(spread.argument);
  if (!isNodeOfType(argument, "ObjectExpression")) return false;
  for (const property of argument.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.method) {
      return false;
    }
    const name = getStaticPropertyKeyName(property, { allowComputedString: true });
    if (name === null || name === "__proto__") return false;
    const value = stripParenExpression(property.value);
    if (
      !isPrimitiveLiteral(value) &&
      !(isNodeOfType(value, "TemplateLiteral") && getStaticTemplateLiteralValue(value) !== null)
    )
      return false;
  }

  const key = getStaticObjectPropertyValue(argument, "key");
  if (!key) return false;
  const value = stripParenExpression(key);
  return (
    (isNodeOfType(value, "Literal") &&
      (typeof value.value === "string" || typeof value.value === "number")) ||
    (isNodeOfType(value, "TemplateLiteral") && getStaticTemplateLiteralValue(value) !== null)
  );
};

export const hasStaticOwnJsxKeySpread = (
  openingElement: EsTreeNodeOfType<"JSXOpeningElement">,
  context: RuleContext,
): boolean => {
  if (!hasStaticOwnJsxKey(openingElement) || !context.filename) return false;
  const sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  return (
    Boolean(
      sourceText &&
      mayUseStaticOwnJsxKeySpread(sourceText) &&
      !hasJsxRuntimePragma({
        program: context.scopes.rootScope.node,
        filename: context.filename,
        sourceText,
      }),
    ) && getStockReactStateJsxDialect(context) === "automatic"
  );
};
