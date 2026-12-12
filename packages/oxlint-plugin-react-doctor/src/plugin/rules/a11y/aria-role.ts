import { VALID_ARIA_ROLES } from "../../constants/aria-roles.js";
import { HTML_TAGS } from "../../constants/html-tags.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { containsPotentialDirectEval } from "../../utils/contains-potential-direct-eval.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { getAuthoritativeJsxAttribute } from "../../utils/get-authoritative-jsx-attribute.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { getElementType } from "../../utils/get-element-type.js";
import { getJsxPropStaticStringValues } from "../../utils/get-jsx-prop-static-string-values.js";
import { getStaticPropertyKeyName } from "../../utils/get-static-property-key-name.js";
import { hasClosedReactValueImports } from "../../utils/has-closed-react-value-imports.js";
import { hasCompleteSymbolReferences } from "../../utils/has-complete-symbol-references.js";
import { hasJsxRuntimePragma } from "../../utils/has-jsx-runtime-pragma.js";
import { shouldUseCuratedPortBehavior } from "../../utils/should-use-curated-port-behavior.js";
import { hasJsxPropIgnoreCase } from "../../utils/has-jsx-prop-ignore-case.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { hasStockIntrinsicRoleJsxBuild } from "../../utils/react-state-provider-snapshot.js";
import type { RuleContext } from "../../utils/rule-context.js";

const hasStockAutomaticJsxRuntime = (context: RuleContext): boolean => {
  const filename = context.filename;
  const sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  const program = context.scopes.rootScope.node;
  return Boolean(
    filename &&
    sourceText &&
    !hasJsxRuntimePragma({ program, filename, sourceText }) &&
    hasClosedReactValueImports(context.scopes) &&
    hasStockIntrinsicRoleJsxBuild(context),
  );
};

const couldSpreadChangeNativeRole = (
  source: EsTreeNode,
  scopes: ScopeAnalysis,
  seen = new Set<number>(),
): boolean => {
  const value = stripParenExpression(source);
  if (isNodeOfType(value, "Identifier")) {
    const symbol = scopes.symbolFor(value);
    const initializer = symbol && getDirectConstInitializer(symbol);
    const program = scopes.rootScope.node;
    if (
      !symbol ||
      !initializer ||
      seen.has(symbol.id) ||
      !isNodeOfType(program, "Program") ||
      program.sourceType !== "module" ||
      containsPotentialDirectEval(program) ||
      isNodeOfType(symbol.declarationNode.parent?.parent, "ExportNamedDeclaration") ||
      !hasCompleteSymbolReferences(symbol, program, scopes) ||
      symbol.references.some(({ identifier, flag }) => {
        const consumer = identifier.parent;
        if (flag !== "read") return true;
        if (isNodeOfType(consumer, "JSXSpreadAttribute")) return consumer.argument !== identifier;
        return (
          !isNodeOfType(consumer, "SpreadElement") ||
          consumer.argument !== identifier ||
          !isNodeOfType(consumer.parent, "ObjectExpression")
        );
      })
    ) {
      return true;
    }
    return couldSpreadChangeNativeRole(initializer, scopes, new Set([...seen, symbol.id]));
  }
  if (!isNodeOfType(value, "ObjectExpression")) return true;
  return value.properties.some((property) => {
    if (isNodeOfType(property, "SpreadElement")) {
      return couldSpreadChangeNativeRole(property.argument, scopes, seen);
    }
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.method) {
      return true;
    }
    const name = getStaticPropertyKeyName(property, { allowComputedString: true });
    const lowercaseName = name?.toLowerCase();
    return !name || lowercaseName === "is" || (name !== "role" && lowercaseName === "role");
  });
};

const buildBaseMessage = (suffix: string): string =>
  `This \`role\` is not a valid ARIA role, so assistive tech cannot expose it correctly. Use a real, non-abstract role.${suffix}`;

interface AriaRoleSettings {
  allowedInvalidRoles?: ReadonlyArray<string>;
  ignoreNonDOM?: boolean;
}

const resolveSettings = (
  settings: Readonly<Record<string, unknown>> | undefined,
): Required<AriaRoleSettings> => {
  const reactDoctor = settings?.["react-doctor"];
  const ruleSettings =
    typeof reactDoctor === "object" && reactDoctor !== null
      ? ((reactDoctor as { ariaRole?: AriaRoleSettings }).ariaRole ?? {})
      : {};
  // Default to `true`: a `role` prop on a CUSTOM component is very
  // often a domain prop (chat message role, workspace member role,
  // hook option), not the DOM ARIA attribute — and `role={undefined}`
  // on MUI wrappers is the documented pattern for clearing a default
  // role. When the component does forward `role` to a DOM element,
  // the rule still fires at that element inside the component. In the
  // verify corpus every custom-component hit was a false positive.
  return {
    allowedInvalidRoles: ruleSettings.allowedInvalidRoles ?? [],
    ignoreNonDOM: ruleSettings.ignoreNonDOM ?? shouldUseCuratedPortBehavior(settings),
  };
};

// Port of `oxc_linter::rules::jsx_a11y::aria_role`.
export const ariaRole = defineRule({
  id: "aria-role",
  title: "Invalid ARIA role",
  tags: ["react-jsx-only"],
  severity: "error",
  recommendation:
    "Use a real, non-abstract ARIA role so assistive tech can expose the element correctly.",
  category: "Accessibility",
  create: (context) => {
    const settings = resolveSettings(context.settings);
    const isCurated = shouldUseCuratedPortBehavior(context.settings);
    let stockAutomaticRuntime: boolean | undefined;
    return {
      JSXOpeningElement(node: EsTreeNodeOfType<"JSXOpeningElement">) {
        const roleAttribute = hasJsxPropIgnoreCase(node.attributes, "role");
        if (!roleAttribute) return;
        const elementType = getElementType(node, context.settings);
        if (settings.ignoreNonDOM && !HTML_TAGS.has(elementType)) return;

        // Reports the first invalid candidate and stops: for a ternary,
        // each branch is independently a bug when taken, so ANY invalid
        // candidate is worth reporting.
        const reportFirstInvalidCandidate = (candidates: ReadonlyArray<string>): void => {
          for (const candidate of candidates) {
            if (candidate.trim().length === 0) {
              context.report({ node: roleAttribute, message: buildBaseMessage("") });
              return;
            }
            const tokens = candidate.split(/\s+/).filter((token) => token.length > 0);
            for (const token of tokens) {
              if (!VALID_ARIA_ROLES.has(token) && !settings.allowedInvalidRoles.includes(token)) {
                context.report({
                  node: roleAttribute,
                  message: buildBaseMessage(` \`${token}\` is not one.`),
                });
                return;
              }
            }
          }
        };

        const value = roleAttribute.value as EsTreeNode | null;
        if (!value) {
          context.report({ node: roleAttribute, message: buildBaseMessage("") });
          return;
        }
        if (isNodeOfType(value, "Literal")) {
          if (typeof value.value !== "string") {
            context.report({ node: roleAttribute, message: buildBaseMessage("") });
            return;
          }
          reportFirstInvalidCandidate([value.value]);
          return;
        }
        if (isNodeOfType(value, "JSXExpressionContainer")) {
          const expression = value.expression;
          if (isNodeOfType(expression as EsTreeNode, "Literal")) {
            const literalValue = (expression as EsTreeNodeOfType<"Literal">).value;
            if (literalValue === null) {
              context.report({ node: roleAttribute, message: buildBaseMessage("") });
              return;
            }
          }
          if (
            isNodeOfType(expression as EsTreeNode, "Identifier") &&
            (expression as EsTreeNodeOfType<"Identifier">).name === "undefined"
          ) {
            if (
              isCurated &&
              isNodeOfType(node.name, "JSXIdentifier") &&
              HTML_TAGS.has(node.name.name) &&
              isNodeOfType(roleAttribute.name, "JSXIdentifier") &&
              roleAttribute.name.name === "role" &&
              context.scopes.isGlobalReference(expression as EsTreeNode) &&
              getAuthoritativeJsxAttribute(node.attributes, "role", false) === roleAttribute &&
              !hasJsxPropIgnoreCase(node.attributes, "is") &&
              !node.attributes.some(
                (attribute) =>
                  isNodeOfType(attribute, "JSXSpreadAttribute") &&
                  couldSpreadChangeNativeRole(attribute.argument, context.scopes),
              ) &&
              (stockAutomaticRuntime ??= hasStockAutomaticJsxRuntime(context))
            ) {
              return;
            }
            context.report({ node: roleAttribute, message: buildBaseMessage("") });
            return;
          }
          const resolvedCandidates = getJsxPropStaticStringValues(roleAttribute, context.scopes);
          if (resolvedCandidates !== null) {
            reportFirstInvalidCandidate(resolvedCandidates);
            return;
          }
          // Dynamic expression — assumed valid.
          return;
        }
        context.report({ node: roleAttribute, message: buildBaseMessage("") });
      },
    };
  },
});
