import { MUTATING_ARRAY_METHODS, MUTATING_COLLECTION_METHODS } from "../../constants/js.js";
import { BUILTIN_HOOK_NAMES, REACT_RUNTIME_MODULE_SOURCES } from "../../constants/react.js";
import { containsNativeRefInitializer } from "../../utils/contains-native-ref-initializer.js";
import { containsImportedValueCall } from "../../utils/contains-imported-value-call.js";
import { defineRule } from "../../utils/define-rule.js";
import { enclosingComponentOrHookScope } from "../../utils/enclosing-component-or-hook-scope.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { getStaticPropertyName } from "../../utils/get-static-property-name.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isProvenGlobalNamespaceReference } from "../../utils/is-proven-global-namespace-reference.js";
import { isProvenNodeCryptoNamespaceReference } from "../../utils/is-proven-node-crypto-namespace-reference.js";
import { resolveImportedApiReference } from "../../utils/resolve-imported-api-reference.js";
import {
  stripParenExpression,
  TRANSPARENT_EXPRESSION_WRAPPER_TYPES,
} from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";
import type { RuleContext } from "../../utils/rule-context.js";
import {
  isDescendantScope,
  type ScopeAnalysis,
  type ScopeDescriptor,
} from "../../semantic/scope-analysis.js";

// Receiver-mutating method names. Calling any of these on the binding
// (`OPTS.push(...)`, `byId.set(...)`) mutates the underlying value;
// hoisting the binding to module scope would silently break code that
// relies on per-render reinitialisation OR — for module-level mutation —
// turn the const into a shared global mutable singleton.
//
// Read-only methods (`.includes`, `.indexOf`, `.find`, `.filter`,
// `.map`, `.some`, `.every`, `.reduce`, `.slice`, `.concat`, `.join`,
// the ES2023 `.toSorted` / `.toReversed` / `.toSpliced` / `.with`,
// etc.) are intentionally NOT in this list because they return a new
// value without mutating the receiver — hoisting is safe for them.
const MUTATING_RECEIVER_METHOD_NAMES = new Set([
  ...MUTATING_ARRAY_METHODS,
  ...MUTATING_COLLECTION_METHODS,
]);

// True when an identifier `reference` to the const binding sits in a
// position that mutates the bound value. Covers four shapes:
//
//   1. LHS of assignment: `OPTS = ...` / `OPTS.foo = ...` / `OPTS[0] = ...`
//   2. `delete OPTS.foo` / `delete OPTS[0]`
//   3. UpdateExpression `OPTS.count++` — only when the OPTS reference
//      is the receiver of the MemberExpression, not the entire target
//      (so `++localCounter` on a primitive binding is also caught for
//      completeness).
//   4. Mutating method call: `OPTS.push(...)` / `byId.set(...)`.
const isMutationContext = (referenceIdentifier: EsTreeNode): boolean => {
  let mutationTarget = referenceIdentifier;
  let receiverMethodName: string | null = null;

  while (mutationTarget.parent) {
    const parent = mutationTarget.parent;

    if (
      TRANSPARENT_EXPRESSION_WRAPPER_TYPES.has(parent.type) &&
      "expression" in parent &&
      parent.expression === mutationTarget
    ) {
      mutationTarget = parent;
      continue;
    }

    if (isNodeOfType(parent, "MemberExpression") && parent.object === mutationTarget) {
      receiverMethodName = getStaticPropertyName(parent);
      mutationTarget = parent;
      continue;
    }

    if (isNodeOfType(parent, "AssignmentExpression") && parent.left === mutationTarget) {
      return true;
    }

    if (isNodeOfType(parent, "UpdateExpression") && parent.argument === mutationTarget) {
      return true;
    }

    if (
      isNodeOfType(parent, "UnaryExpression") &&
      parent.operator === "delete" &&
      parent.argument === mutationTarget
    ) {
      return true;
    }

    return Boolean(
      isNodeOfType(parent, "CallExpression") &&
      parent.callee === mutationTarget &&
      MUTATING_RECEIVER_METHOD_NAMES.has(receiverMethodName ?? ""),
    );
  }

  return false;
};

// Returns true when ANY reference to the binding (excluding the
// declarator itself) sits in a mutating position somewhere inside
// `bodyScope`. Bindings that are read-only after init are safe to
// hoist; mutated bindings are not.
const isBindingMutatedAfterInit = (
  declaratorNode: EsTreeNodeOfType<"VariableDeclarator">,
  bodyScope: ScopeDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(declaratorNode.id, "Identifier")) return false;
  const symbol = scopes.symbolFor(declaratorNode.id);
  if (!symbol) return false;
  for (const reference of symbol.references) {
    if (reference.identifier === declaratorNode.id) continue;
    if (reference.identifier === declaratorNode.init) continue;
    // Only consider references that live INSIDE the component body —
    // a reference in an unrelated scope can't apply here, and the
    // binding's scope is itself a descendant of bodyScope.
    if (!isDescendantScope(reference.scope, bodyScope) && reference.scope !== bodyScope) {
      continue;
    }
    if (isMutationContext(reference.identifier)) return true;
  }
  return false;
};

// Read-only scalar-lookup method names. When EVERY reference to the
// binding is the receiver of one of these calls (`KEYS.includes(k)`,
// `IDS.indexOf(id)`, …) the produced value is a scalar answer, never
// the array/object itself — so the allocation can't escape into JSX,
// props, or hook dependency arrays and referential identity is
// irrelevant. Deliberately EXCLUDES `.map` / `.filter` / `.join` /
// property reads: those results can feed JSX or memoized consumers,
// where per-render identity still matters.
const READ_ONLY_SCALAR_LOOKUP_METHOD_NAMES = new Set([
  "includes",
  "indexOf",
  "lastIndexOf",
  "has",
  "some",
  "every",
  "find",
  "findIndex",
]);

const isScalarLookupReceiverContext = (referenceIdentifier: EsTreeNode): boolean => {
  const parent = referenceIdentifier.parent;
  if (!parent) return false;
  if (!isNodeOfType(parent, "MemberExpression") || parent.object !== referenceIdentifier) {
    return false;
  }
  if (parent.computed || !isNodeOfType(parent.property, "Identifier")) return false;
  if (!READ_ONLY_SCALAR_LOOKUP_METHOD_NAMES.has(parent.property.name)) return false;
  const grandparent = parent.parent;
  return Boolean(
    grandparent && isNodeOfType(grandparent, "CallExpression") && grandparent.callee === parent,
  );
};

const isBindingOnlyUsedForScalarLookups = (
  declaratorNode: EsTreeNodeOfType<"VariableDeclarator">,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(declaratorNode.id, "Identifier")) return false;
  const symbol = scopes.symbolFor(declaratorNode.id);
  if (!symbol) return false;
  let lookupReferenceCount = 0;
  for (const reference of symbol.references) {
    if (reference.identifier === declaratorNode.id) continue;
    if (!isScalarLookupReceiverContext(reference.identifier)) return false;
    lookupReferenceCount += 1;
  }
  return lookupReferenceCount > 0;
};

// Walks the expression and collects every referenced identifier whose
// binding lives INSIDE the component scope. Used to decide whether the
// value is hoistable.
const hasComponentLocalReferences = (
  expression: EsTreeNode,
  bodyScope: ScopeDescriptor,
  scopes: ScopeAnalysis,
): boolean => {
  let foundLocal = false;

  walkAst(expression, (node) => {
    if (foundLocal) return false;
    // Don't recurse into inner functions: they don't run during the
    // value's allocation, they only define their own scope. (We're
    // looking at top-level "what does this allocation refer to".)
    // Note: inner functions ARE captures themselves, but we already
    // handle "all-literal" via the recursive shape — and a function
    // expression nested inside the value is itself a closure that
    // breaks the "hoistable" property regardless.
    if (isNodeOfType(node, "ArrowFunctionExpression") || isNodeOfType(node, "FunctionExpression")) {
      foundLocal = true;
      return false;
    }
    const reference = scopes.referenceFor(node);
    if (reference?.resolvedSymbol && isDescendantScope(reference.resolvedSymbol.scope, bodyScope)) {
      foundLocal = true;
      return false;
    }
    return undefined;
  });

  return foundLocal;
};

const isHoistableValueExpression = (expression: EsTreeNode): boolean => {
  const stripped = stripParenExpression(expression);
  return isNodeOfType(stripped, "ArrayExpression") || isNodeOfType(stripped, "ObjectExpression");
};

// Known-impure global namespaces whose calls produce a fresh value every
// render (`Date.now()`, `Math.random()`, `performance.now()`,
// `crypto.randomUUID()`, …). Hoisting an initializer that calls one of
// these to module scope freezes it to a single module-load evaluation,
// changing observable behavior — so such initializers are NOT hoistable.
const IMPURE_MEMBER_RECEIVERS = new Map<string, ReadonlySet<string>>([
  ["Math", new Set(["random"])],
  ["Date", new Set(["now"])],
  ["performance", new Set(["now"])],
  ["crypto", new Set(["randomUUID", "getRandomValues", "randomBytes"])],
]);

// Bare-function ID / random generators (`nanoid()`, `uuid()`, `v4()`,
// `randomUUID()`). Like the member-call generators above, each produces a
// fresh value every render, so hoisting freezes/shares it — abstain.
// Only applies when the callee is an unresolved global or an import:
// a LOCAL binding that merely collides with one of these names is
// user-owned code and presumed pure (deterministic helpers named
// `random` / `generateId` are common).
const IMPURE_BARE_CALL_NAMES = new Set([
  "nanoid",
  "uuid",
  "v4",
  "cuid",
  "ulid",
  "createId",
  "randomUUID",
  "generateId",
  "random",
]);

const isImpureBareCallee = (
  callee: EsTreeNodeOfType<"Identifier">,
  scopes: ScopeAnalysis,
): boolean => {
  if (!IMPURE_BARE_CALL_NAMES.has(callee.name)) return false;
  const resolvedSymbol = scopes.referenceFor(callee)?.resolvedSymbol;
  if (!resolvedSymbol) return true;
  return resolvedSymbol.kind === "import";
};

const isRenderBoundCall = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (isNodeOfType(node, "NewExpression")) {
    return isNodeOfType(node.callee, "Identifier") && node.callee.name === "Date";
  }
  if (!isNodeOfType(node, "CallExpression")) return false;
  const callee = node.callee;
  const importedApi = resolveImportedApiReference(callee, scopes);
  if (
    importedApi?.importedName &&
    REACT_RUNTIME_MODULE_SOURCES.has(importedApi.source) &&
    BUILTIN_HOOK_NAMES.has(importedApi.importedName)
  ) {
    return true;
  }
  if (isNodeOfType(callee, "Identifier")) return isImpureBareCallee(callee, scopes);
  if (!isNodeOfType(callee, "MemberExpression") || callee.computed) return false;
  if (!isNodeOfType(callee.property, "Identifier")) return false;
  for (const [receiverName, receiverMethodNames] of IMPURE_MEMBER_RECEIVERS) {
    if (
      receiverMethodNames.has(callee.property.name) &&
      (isProvenGlobalNamespaceReference(callee.object, receiverName, scopes) ||
        (receiverName === "crypto" && isProvenNodeCryptoNamespaceReference(callee.object, scopes)))
    ) {
      return true;
    }
  }
  return false;
};

// A Hook must run during render. Known impure calls also need to stay
// in render so their results are computed there, even with constant arguments.
const containsRenderBoundExpression = (expression: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  let foundRenderBoundCall = false;
  walkAst(expression, (node) => {
    if (foundRenderBoundCall) return false;
    if (isRenderBoundCall(node, scopes)) {
      foundRenderBoundCall = true;
      return false;
    }
    return undefined;
  });
  return foundRenderBoundCall;
};

// Detects array / object literals defined inside a component or hook
// whose contents reference NO local state. Such allocations are
// per-render waste and (more importantly) break referential equality
// for any memoised consumer that receives them.
//
// Source material:
//
//   "Declare static values outside the component so they're not
//    reallocated on every render."
//     — coryhouse/reactjsconsulting#77
//
// Scope (v1):
//   - Only flags `ArrayExpression` / `ObjectExpression` initializers
//     on a `const`/`let`/`var` binding. Bare `const X = "literal"`
//     primitives are intentionally NOT flagged — the per-render
//     "allocation" is free for primitives.
//   - The binding must live inside the component's body, not inside
//     a nested function. `enclosingComponentOrHookScope` stops at the
//     first function boundary, so a value declared in a `useMemo` /
//     `useCallback` callback or an event handler is naturally skipped
//     (the nearest enclosing function isn't the component/hook).
//   - Uses scope analysis to verify the initializer has no references
//     to bindings inside the component's body scope. Module-scope
//     imports and globals are fine to capture from module scope too.
//   - Also treats inner function expressions as "uses local state" —
//     a function inside the value is itself a closure, and hoisting
//     would change its semantics.
export const preferModuleScopeStaticValue = defineRule({
  id: "prefer-module-scope-static-value",
  defaultEnabled: false,
  title: "Static value rebuilt every render",
  tags: ["test-noise"],
  severity: "warn",
  category: "Architecture",
  // React Compiler hoists/caches these per-render allocations itself, so
  // both halves of the recommendation (avoid the re-allocation, preserve
  // referential equality for memoized children) are already handled — the
  // warning is pure noise on a compiler-enabled codebase. Mirrors the
  // `jsx-no-new-*-as-prop` rules, which gate on the same capability for
  // the same referential-equality reason.
  disabledWhen: ["react-compiler"],
  recommendation:
    "Move the value above the component, at the top of the file. It doesn't use local state, so rebuilding it each update is wasted and makes it look new every time.",
  create: (context: RuleContext) => ({
    VariableDeclarator(node: EsTreeNodeOfType<"VariableDeclarator">) {
      if (!isNodeOfType(node.id, "Identifier")) return;
      const initializer = node.init;
      if (!initializer) return;
      if (!isHoistableValueExpression(initializer)) return;
      const component = enclosingComponentOrHookScope(node, context.scopes.ownScopeFor);
      if (!component) return;
      if (hasComponentLocalReferences(initializer, component.bodyScope, context.scopes)) {
        return;
      }
      if (
        containsRenderBoundExpression(initializer, context.scopes) ||
        containsNativeRefInitializer(initializer, context.scopes) ||
        containsImportedValueCall(initializer, context.scopes)
      )
        return;
      // A binding consumed ONLY as the receiver of scalar lookups
      // (`KEYS.includes(k)`) never escapes as a value — identity can't
      // break memoized children, so the hoist advice is pure noise.
      if (isBindingOnlyUsedForScalarLookups(node, context.scopes)) return;
      // Hoisting a mutated binding to module scope would either
      // silently lose the per-render reinitialisation OR turn the
      // const into a shared mutable singleton. Either way the rule's
      // recommendation would break code that mutates after init.
      // Read-only methods (.includes/.find/.map/.filter/etc.) DON'T
      // count as mutations and are unaffected by this guard.
      if (isBindingMutatedAfterInit(node, component.bodyScope, context.scopes)) return;
      const bindingName = node.id.name;
      context.report({
        node,
        message: `\`${bindingName}\` inside \`${component.displayName}\` uses no local state but is rebuilt every render, so it looks new each time & breaks memoized children. Move it to the top of the file, outside the component.`,
      });
    },
  }),
});
