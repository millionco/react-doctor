import { MUTABLE_GLOBAL_ROOTS } from "../../constants/dom.js";
import { HOOKS_WITH_DEPS } from "../../constants/react.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import { defineRule } from "../../utils/define-rule.js";
import { getRootIdentifier } from "../../utils/get-root-identifier.js";
import { isComponentAssignment } from "../../utils/is-component-assignment.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import { isUppercaseName } from "../../utils/is-uppercase-name.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { RuleContext } from "../../utils/rule-context.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";

// HACK: "Lifecycle of Reactive Effects" — Can global or mutable
// values be dependencies? — calls out that `location.pathname`,
// `ref.current`, and other mutable values can't be deps:
//
//   "Mutable values aren't reactive. Changing it wouldn't trigger
//    a re-render, so even if you specified it in the dependencies,
//    React wouldn't know to re-synchronize the Effect."
//
// We flag two shapes:
//   (1) MemberExpression rooted in a known mutable global
//       (location, window, document, navigator, history, ...) —
//       e.g. `location.pathname`, `window.innerWidth`, `document.title`
//   (2) MemberExpression `<x>.current` where `x` is a `useRef`
//       binding declared in the same component
//
// Bare `location` / bare `useRef`-returned identifiers are NOT
// flagged — those are themselves stable references; only their
// mutable property reads are the bug.
const collectUseRefBindings = (
  componentBody: EsTreeNode,
  scopes: ScopeAnalysis,
): Set<SymbolDescriptor> => {
  const useRefBindings = new Set<SymbolDescriptor>();
  if (!isNodeOfType(componentBody, "BlockStatement")) return useRefBindings;
  for (const statement of componentBody.body ?? []) {
    if (!isNodeOfType(statement, "VariableDeclaration")) continue;
    for (const declarator of statement.declarations ?? []) {
      if (!isNodeOfType(declarator.id, "Identifier")) continue;
      if (!isNodeOfType(declarator.init, "CallExpression")) continue;
      if (!isReactHookCall(declarator.init, "useRef", scopes)) continue;
      const binding = scopes.symbolFor(declarator.id);
      if (binding) useRefBindings.add(binding);
    }
  }
  return useRefBindings;
};

const isTypeOnlyBinding = (binding: SymbolDescriptor): boolean =>
  binding.kind === "ts-type-alias" || binding.kind === "ts-interface";

const findValueBinding = (binding: SymbolDescriptor): SymbolDescriptor | null => {
  if (!isTypeOnlyBinding(binding)) return binding;
  let scope: SymbolDescriptor["scope"] | null = binding.scope;
  while (scope) {
    const valueBinding = scope.symbols.find(
      (candidate) => candidate.name === binding.name && !isTypeOnlyBinding(candidate),
    );
    if (valueBinding) return valueBinding;
    scope = scope.parent;
  }
  return null;
};

const findMutableDepIssue = (
  depElement: EsTreeNode,
  useRefBindings: ReadonlySet<SymbolDescriptor>,
  scopes: ScopeAnalysis,
): { kind: "global" | "ref-current"; rootName: string } | null => {
  if (!isNodeOfType(depElement, "MemberExpression")) return null;

  if (
    isNodeOfType(depElement.property, "Identifier") &&
    depElement.property.name === "current" &&
    !depElement.computed &&
    isNodeOfType(depElement.object, "Identifier")
  ) {
    const binding = scopes.symbolFor(depElement.object);
    const valueBinding = binding && findValueBinding(binding);
    if (valueBinding && useRefBindings.has(valueBinding)) {
      return { kind: "ref-current", rootName: depElement.object.name };
    }
  }

  const root = getRootIdentifier(depElement);
  if (!root || !MUTABLE_GLOBAL_ROOTS.has(root.name)) return null;
  const reference = scopes.referenceFor(root);
  if (!reference) return null;
  const valueBinding = reference.resolvedSymbol && findValueBinding(reference.resolvedSymbol);
  if (!valueBinding) return { kind: "global", rootName: root.name };
  const declaration = valueBinding.declarationNode;
  if (
    isNodeOfType(declaration, "VariableDeclarator") &&
    isNodeOfType(declaration.parent, "VariableDeclaration") &&
    declaration.parent.declare === true
  ) {
    return { kind: "global", rootName: root.name };
  }
  return null;
};

export const noMutableInDeps = defineRule({
  id: "no-mutable-in-deps",
  title: "Mutable value in effect dependencies",
  severity: "error",
  recommendation:
    "Read mutable values like `location.pathname` or `ref.current` inside the effect body, or subscribe with `useSyncExternalStore`. Changing them doesn't redraw the screen, so listing them in deps won't make the effect run again.",
  create: (context: RuleContext) => {
    const reportedDependencies = new WeakSet<EsTreeNode>();
    const checkComponent = (componentBody: EsTreeNode | null | undefined): void => {
      if (!componentBody || !isNodeOfType(componentBody, "BlockStatement")) return;
      const mutableDependencyCandidates: EsTreeNode[] = [];
      walkAst(componentBody, (child: EsTreeNode) => {
        if (!isNodeOfType(child, "CallExpression")) return;
        if (!isReactHookCall(child, HOOKS_WITH_DEPS, context.scopes)) return;
        const depsNode = child.arguments[1];
        if (!isNodeOfType(depsNode, "ArrayExpression")) return;
        for (const element of depsNode.elements) {
          if (isNodeOfType(element, "MemberExpression")) {
            mutableDependencyCandidates.push(element);
          }
        }
      });
      if (mutableDependencyCandidates.length === 0) return;

      const useRefBindings = collectUseRefBindings(componentBody, context.scopes);

      for (const element of mutableDependencyCandidates) {
        if (reportedDependencies.has(element)) continue;
        const issue = findMutableDepIssue(element, useRefBindings, context.scopes);
        if (!issue) continue;
        reportedDependencies.add(element);
        if (issue.kind === "ref-current") {
          context.report({
            node: element,
            message: `Changing "${issue.rootName}.current" does not re-render the component, so this dependency will not make the effect run again.`,
          });
        } else {
          context.report({
            node: element,
            message: `Values like "${issue.rootName}.*" can change without re-rendering the component, so this dependency will not make the effect run again.`,
          });
        }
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
