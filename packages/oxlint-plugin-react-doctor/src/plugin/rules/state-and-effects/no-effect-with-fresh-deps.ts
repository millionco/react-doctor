import { HOOKS_WITH_DEPS } from "../../constants/react.js";
import type { ScopeAnalysis, SymbolDescriptor } from "../../semantic/scope-analysis.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findVariableInitializer } from "../../utils/find-variable-initializer.js";
import { findTransparentExpressionRoot } from "../../utils/find-transparent-expression-root.js";
import { getAssignedExpressionForWrite } from "../../utils/get-assigned-expression-for-write.js";
import { getDirectConstInitializer } from "../../utils/get-direct-const-initializer.js";
import { hasDynamicScope } from "../../utils/has-dynamic-scope.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isReactHookCall } from "../../utils/is-react-hook-call.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import { isWithinAssignmentTarget } from "../../utils/is-within-assignment-target.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import type { RuleContext } from "../../utils/rule-context.js";

type FreshDepKind = "object" | "array" | "function" | "JSX" | "instance";

const getModuleConstantInitializer = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNode | null => {
  const value = stripParenExpression(expression);
  if (!isNodeOfType(value, "Identifier")) return null;
  const binding = scopes.symbolFor(value);
  return binding?.scope === scopes.rootScope ? getDirectConstInitializer(binding) : null;
};

const isBindingWrite = (reference: SymbolDescriptor["references"][number]): boolean =>
  reference.flag !== "read" || isWithinAssignmentTarget(reference.identifier);

const hasSingleDeclaration = (binding: SymbolDescriptor): boolean =>
  !binding.scope.symbols.some(
    (candidate) => candidate !== binding && candidate.name === binding.name,
  );

const getFixedConstructor = (callee: EsTreeNode, scopes: ScopeAnalysis): EsTreeNode | null => {
  const target = stripParenExpression(callee);
  if (isNodeOfType(target, "FunctionExpression") || isNodeOfType(target, "ClassExpression")) {
    return target;
  }
  if (!isNodeOfType(target, "Identifier")) return null;
  const binding = scopes.symbolFor(target);
  if (!binding || !hasSingleDeclaration(binding) || binding.references.some(isBindingWrite)) {
    return null;
  }
  // The scope analysis puts parameter defaults and body declarations in
  // one scope, but defaults cannot see a constructor declared in the body.
  const scopeOwner = binding.scope.node;
  if (
    isFunctionLike(scopeOwner) &&
    (target.range[0] < scopeOwner.body.range[0] || target.range[1] > scopeOwner.body.range[1])
  ) {
    return null;
  }
  if (binding.kind !== "function" && binding.kind !== "class") {
    return getDirectConstInitializer(binding);
  }
  const declaration = binding.declarationNode;
  if (
    !isNodeOfType(declaration, "FunctionDeclaration") &&
    !isNodeOfType(declaration, "ClassDeclaration")
  ) {
    return null;
  }
  const parent = declaration.parent;
  const owner =
    isNodeOfType(parent, "ExportNamedDeclaration") ||
    isNodeOfType(parent, "ExportDefaultDeclaration")
      ? parent.parent
      : parent;
  if (binding.scope === scopes.rootScope) {
    const program = scopes.rootScope.node;
    if (
      !isNodeOfType(program, "Program") ||
      owner !== program ||
      !program.body.some(
        (statement) =>
          isNodeOfType(statement, "ImportDeclaration") &&
          statement.importKind !== "type" &&
          (statement.specifiers.length === 0 ||
            statement.specifiers.some(
              (specifier) =>
                !isNodeOfType(specifier, "ImportSpecifier") || specifier.importKind !== "type",
            )),
      )
    ) {
      return null;
    }
  } else if (
    !isNodeOfType(owner, "BlockStatement") ||
    !isFunctionLike(scopeOwner) ||
    scopeOwner.body !== owner
  ) {
    return null;
  }
  return declaration;
};

const getSimpleClassConstructor = (
  definition: EsTreeNodeOfType<"ClassDeclaration" | "ClassExpression">,
): EsTreeNode | null => {
  if (
    definition.superClass ||
    definition.decorators?.length ||
    ("declare" in definition && definition.declare) ||
    ("abstract" in definition && definition.abstract) ||
    definition.body.body.length !== 1
  ) {
    return null;
  }
  const member = definition.body.body[0];
  return isNodeOfType(member, "MethodDefinition") &&
    member.kind === "constructor" &&
    !member.computed &&
    !member.static &&
    !member.decorators?.length
    ? member.value
    : null;
};

const returnsSharedObject = (
  expression: EsTreeNodeOfType<"NewExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const initializer = getFixedConstructor(expression.callee, scopes);
  const definition = initializer && stripParenExpression(initializer);
  const constructor =
    isNodeOfType(definition, "ClassDeclaration") || isNodeOfType(definition, "ClassExpression")
      ? getSimpleClassConstructor(definition)
      : definition;
  if (
    (!isNodeOfType(constructor, "FunctionDeclaration") &&
      !isNodeOfType(constructor, "FunctionExpression")) ||
    constructor.async ||
    constructor.generator ||
    constructor.params.length !== 0 ||
    !isNodeOfType(constructor.body, "BlockStatement") ||
    constructor.body.body.length !== 1
  ) {
    return false;
  }
  const statement = constructor.body.body[0];
  if (!isNodeOfType(statement, "ReturnStatement") || !statement.argument) return false;
  const shared = getModuleConstantInitializer(statement.argument, scopes);
  const value = shared && stripParenExpression(shared);
  return (
    (isNodeOfType(value, "ObjectExpression") ||
      isNodeOfType(value, "ArrayExpression") ||
      isNodeOfType(value, "NewExpression") ||
      isNodeOfType(value, "FunctionExpression") ||
      isNodeOfType(value, "ArrowFunctionExpression") ||
      isNodeOfType(value, "ClassExpression")) &&
    !hasDynamicScope(scopes)
  );
};

const getDirectHookStatement = (call: EsTreeNodeOfType<"CallExpression">): EsTreeNode | null => {
  const expression = findTransparentExpressionRoot(call);
  const parent = expression.parent;
  if (isNodeOfType(parent, "ExpressionStatement")) return parent;
  if (isNodeOfType(parent, "VariableDeclarator") && parent.init === expression) {
    return parent.parent ?? null;
  }
  return null;
};

const hasStableReplacement = (
  dependency: EsTreeNodeOfType<"Identifier">,
  declarator: EsTreeNodeOfType<"VariableDeclarator">,
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): boolean => {
  const binding = scopes.symbolFor(dependency);
  if (binding?.kind !== "let" || binding.declarationNode !== declarator) return false;
  const block = declarator.parent?.parent;
  const hook = getDirectHookStatement(call);
  if (!isNodeOfType(block, "BlockStatement") || hook?.parent !== block) return false;
  const writes = binding.references.filter(isBindingWrite);
  if (writes.length !== 1) return false;
  const reference = writes[0].identifier;
  const assignment = findTransparentExpressionRoot(reference).parent;
  const value = getAssignedExpressionForWrite(reference);
  if (!isNodeOfType(assignment, "AssignmentExpression") || !value) return false;
  const statement = findTransparentExpressionRoot(assignment).parent;
  if (
    !isNodeOfType(statement, "ExpressionStatement") ||
    statement.parent !== block ||
    statement.range[0] <= declarator.range[1] ||
    statement.range[1] > hook.range[0]
  ) {
    return false;
  }
  const source = stripParenExpression(value);
  return (
    ((isNodeOfType(source, "Literal") && !("regex" in source)) ||
      getModuleConstantInitializer(source, scopes) !== null ||
      (isNodeOfType(source, "NewExpression") && returnsSharedObject(source, scopes))) &&
    !hasDynamicScope(scopes)
  );
};

const classifyFreshDependency = (expression: EsTreeNode): FreshDepKind | null => {
  const stripped = stripParenExpression(expression);
  if (isNodeOfType(stripped, "ObjectExpression")) return "object";
  if (isNodeOfType(stripped, "ArrayExpression")) return "array";
  if (
    isNodeOfType(stripped, "ArrowFunctionExpression") ||
    isNodeOfType(stripped, "FunctionExpression")
  ) {
    return "function";
  }
  if (isNodeOfType(stripped, "JSXElement") || isNodeOfType(stripped, "JSXFragment")) {
    return "JSX";
  }
  if (isNodeOfType(stripped, "NewExpression")) return "instance";
  return null;
};

// Returns the "fresh allocation" kind for `dep`, or null if the dep
// is referentially stable enough that flagging would produce a false
// positive. Distinguishes three cases:
//
//   1. The dep is itself a syntactically constructed value
//      (ObjectExpression, ArrayExpression, etc.) — handled by the
//      classifier above and reported with `node: dep`.
//   2. The dep is an Identifier whose binding's initializer is
//      ALSO a constructed value — render-local allocation captured
//      through a name. Reported with `node: dep` so the diagnostic
//      points at the dep array, and the message mentions both the
//      name and the underlying allocation kind.
//   3. The dep is anything else (a member access, a function call,
//      a TS as-expression, a primitive literal, …) — treated as
//      opaque / stable enough; no diagnostic.
interface ResolvedFreshness {
  readonly kind: FreshDepKind;
  // Set when the freshness was discovered through a name binding
  // rather than at the dep site. Drives the diagnostic wording.
  readonly viaBindingName: string | null;
}

const resolveDependencyFreshness = (
  dep: EsTreeNode,
  call: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): ResolvedFreshness | null => {
  const stripped = stripParenExpression(dep);
  const directKind = classifyFreshDependency(stripped);
  if (directKind) {
    if (isNodeOfType(stripped, "NewExpression") && returnsSharedObject(stripped, scopes)) {
      return null;
    }
    return { kind: directKind, viaBindingName: null };
  }
  if (!isNodeOfType(stripped, "Identifier")) return null;
  const binding = findVariableInitializer(stripped, stripped.name);
  if (!binding || !binding.initializer) return null;
  // Bindings declared at module scope (Program) are allocated once;
  // they're safe to use as deps regardless of shape.
  if (binding.scopeOwner.type === "Program") return null;
  // Only an UNCONDITIONAL direct `const/let/var name = <literal>` is a
  // render-local allocation the component owns. A parameter or
  // destructuring DEFAULT (`function List({ items = [] })`,
  // `const { config = {} } = props`) records its default as the
  // initializer, but that value only allocates when the source is
  // undefined — so flagging it (with a "hoist to module scope" fix
  // that can't apply to a prop) is a false positive. Require the
  // binding to be a direct VariableDeclarator initializer.
  const declarator = binding.bindingIdentifier.parent;
  if (
    !declarator ||
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== binding.initializer
  ) {
    return null;
  }
  // Initializers that are themselves a CallExpression (any function
  // call — including `useMemo(...)`, `useCallback(...)`, `useRef(...)`,
  // and ANY user-defined hook) are treated as opaque: their return
  // value's referential stability depends on the called function's
  // implementation, which we can't see. `classifyFreshDependency`
  // returns null for CallExpression nodes, so the call below naturally
  // bails out without us needing an explicit hook allowlist.
  const initializer = stripParenExpression(binding.initializer);
  const indirectKind = classifyFreshDependency(initializer);
  if (!indirectKind) return null;
  if (hasStableReplacement(stripped, declarator, call, scopes)) return null;
  if (isNodeOfType(initializer, "NewExpression")) {
    const symbol = scopes.symbolFor(stripped);
    if (
      symbol?.declarationNode === declarator &&
      hasSingleDeclaration(symbol) &&
      !symbol.references.some(isBindingWrite) &&
      returnsSharedObject(initializer, scopes)
    ) {
      return null;
    }
  }
  return { kind: indirectKind, viaBindingName: stripped.name };
};

// Hooks whose dependency arrays are compared element-wise with `===`
// (Object.is). When an element of the dep array is constructed during
// render — a fresh `{...}` / `[...]` / `() => ...` / JSX / `new Foo()`
// — the comparison always fails and the effect fires on every render.
//
// This is the most common cause of "my useEffect runs forever" bugs.
//
// Detection covers TWO shapes:
//
//   1. Inline allocation at the dep site:
//        useEffect(fn, [{ a, b }, [x], () => z]);
//
//   2. Allocation captured through an in-scope Identifier:
//        const config = { a, b };
//        useEffect(fn, [config]);     // ← also flagged
//
//      The Identifier is resolved via `findVariableInitializer`.
//      Bindings at module scope (allocated once) and bindings whose
//      initializer comes from a known stable hook (useRef / useState /
//      useMemo / useCallback / useReducer / useEffectEvent / useId)
//      are exempt.
//
// Companion to `exhaustive-deps`, which catches missing deps. This
// rule catches dep array elements that exist but break the comparison
// invariant.
//
// LIMITATIONS:
//   - Spread elements (`[...someArray]`) are ignored — too uncommon
//     to handle cleanly here, and `exhaustive-deps` doesn't model
//     them either.
//   - Only one level of indirection: `const a = { x }; const b = a;`
//     followed by `[b]` is not flagged. The common shape in real
//     code is direct, and chained re-assignments are rare.
//   - Custom user hooks (`useMyThing(...)`) returning fresh objects
//     are treated as opaque to avoid flagging genuinely-stable
//     custom-hook results.
export const noEffectWithFreshDeps = defineRule({
  id: "no-effect-with-fresh-deps",
  title: "Effect dependency recreated every render",
  severity: "error",
  category: "State & Effects",
  // React Compiler memoizes values built during a compiled hook's render,
  // so a forwarded dependency keeps its identity and the effect no longer
  // re-runs every render. Mirrors the `jsx-no-new-*-as-prop` gates.
  disabledWhen: ["react-compiler"],
  recommendation:
    "Move the value inside the hook body and depend on its simple inputs instead, or wrap it in useMemo / useCallback so it stays the same between renders.",
  create: (context: RuleContext) => ({
    CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
      if (!isReactHookCall(node, HOOKS_WITH_DEPS, context.scopes)) return;
      const args = node.arguments ?? [];
      if (args.length < 2) return;

      const depsNode = args[1];
      if (!depsNode) return;
      const stripped = stripParenExpression(depsNode);
      if (!isNodeOfType(stripped, "ArrayExpression")) return;

      const calleeNode = node.callee;
      let hookName: string;
      if (isNodeOfType(calleeNode, "Identifier")) {
        hookName = calleeNode.name;
      } else if (
        isNodeOfType(calleeNode, "MemberExpression") &&
        isNodeOfType(calleeNode.property, "Identifier")
      ) {
        hookName = calleeNode.property.name;
      } else {
        hookName = "hook";
      }

      const elements = stripped.elements ?? [];
      for (const element of elements) {
        if (!element) continue;
        // Spread elements have a `type: "SpreadElement"` shape — we skip
        // them rather than try to model their referents.
        if (isNodeOfType(element, "SpreadElement")) continue;
        const freshness = resolveDependencyFreshness(element, node, context.scopes);
        if (!freshness) continue;
        const message = freshness.viaBindingName
          ? `Your ${hookName} runs every render because dep \`${freshness.viaBindingName}\` is a new ${freshness.kind} built fresh each time, so \`===\` always fails.`
          : `Your ${hookName} runs every render because its deps include a new ${freshness.kind} built fresh each time, so \`===\` always fails.`;
        context.report({ node: element, message });
      }
    },
  }),
});
