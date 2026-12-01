import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import { getValueImportDeclaration } from "../../utils/get-value-import-declaration.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";

const MESSAGE =
  "`React` may be needed for classic JSX output; automatic runtimes and build-injected factories can make an application import unnecessary.";

const isValueBinding = (symbol: SymbolDescriptor): boolean => {
  if (symbol.kind === "import") return getValueImportDeclaration(symbol) !== null;
  if (isNodeOfType(symbol.declarationNode, "TSImportEqualsDeclaration")) {
    return symbol.declarationNode.importKind !== "type";
  }
  return symbol.kind !== "ts-type-alias" && symbol.kind !== "ts-interface";
};

const hasReactBinding = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  for (
    let scope: ScopeAnalysis["rootScope"] | null = scopes.scopeFor(node);
    scope;
    scope = scope.parent
  ) {
    const react = scope.symbolsByName.get("React");
    if (!react) continue;
    if (isValueBinding(react)) return true;
    // TypeScript can declare a type and a value with the same name in one scope.
    if (scope.symbols.some((symbol) => symbol.name === "React" && isValueBinding(symbol)))
      return true;
  }
  return false;
};

// Port of `oxc_linter::rules::react::react_in_jsx_scope`. Only relevant
// for the legacy classic JSX runtime; tsconfig `jsx: "react-jsx"` (or
// Babel's automatic runtime) makes this unnecessary. Rule fires per
// JSX site when `React` isn't visible from that site's scope chain.
export const reactInJsxScope = defineRule({
  id: "react-in-jsx-scope",
  title: "JSX may need a React binding",
  severity: "warn",
  // Default off because the rule is obsolete for any project on React 17+
  // with the automatic JSX runtime (`jsx: "react-jsx"` in tsconfig, or
  // `runtime: "automatic"` in Babel/SWC) — which is the configuration
  // every modern React tool ships out of the box. Opt in via config if
  // you're stuck on the classic transform.
  defaultEnabled: false,
  recommendation:
    "Check your JSX transform and direct `React` references before adding an import. Leave this rule disabled when your build already handles them.",
  create: (context) => ({
    JSXOpeningElement(node: EsTreeNodeOfType<"JSXOpeningElement">) {
      if (hasReactBinding(node, context.scopes)) return;
      context.report({ node: node.name, message: MESSAGE });
    },
    JSXFragment(node: EsTreeNodeOfType<"JSXFragment">) {
      if (hasReactBinding(node, context.scopes)) return;
      context.report({ node: node.openingFragment, message: MESSAGE });
    },
  }),
});
