import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import { collectFunctionReturnStatements } from "../../../utils/collect-function-return-statements.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getImportedName } from "../../../utils/get-imported-name.js";
import { getResolvedStaticPropertyName } from "../../../utils/get-resolved-static-property-name.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { hasStockReactHookFormProvider } from "../../../utils/has-alternate-installed-react-provider.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasUnsupportedLexicalRuntime } from "../../../utils/has-unsupported-lexical-runtime.js";
import { hasJsxRuntimePragma } from "../../../utils/has-jsx-runtime-pragma.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isPrimitiveLiteral } from "../../../utils/is-primitive-literal.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";

const providersByScope = new WeakMap<ScopeAnalysis, boolean>();
const prototypeMembers = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "getPrototypeOf",
  "setPrototypeOf",
  "defineProperty",
  "defineProperties",
  "getOwnPropertyDescriptor",
  "getOwnPropertyDescriptors",
]);
const openGlobals = new Set([
  "Object",
  "Reflect",
  "Proxy",
  "Function",
  "globalThis",
  "global",
  "window",
  "self",
]);
const dependenceHooks = [
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
  "useCallback",
] as const;

const passiveReactExports: ReadonlySet<string> = new Set([
  ...dependenceHooks,
  "Fragment",
  "createElement",
  "use",
  "useContext",
  "useDebugValue",
  "useDeferredValue",
  "useId",
  "useImperativeHandle",
  "useMemo",
  "useReducer",
  "useRef",
  "useState",
  "useSyncExternalStore",
  "useTransition",
]);

const isClosedProviderImport = (
  declaration: EsTreeNodeOfType<"ImportDeclaration">,
  scopes: ScopeAnalysis,
): boolean => {
  if (declaration.importKind === "type") return true;
  const provider = declaration.source.value;
  if (provider !== "react" && provider !== "react-hook-form") return false;
  return declaration.specifiers.every((specifier) => {
    if (isNodeOfType(specifier, "ImportSpecifier") && specifier.importKind === "type") return true;
    const symbol = scopes.symbolFor(specifier.local);
    if (!symbol || !hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes))
      return false;
    const name = getImportedName(specifier);
    if (name) {
      const stockExport = provider === "react" ? passiveReactExports.has(name) : name === "useForm";
      return stockExport && symbol.references.every(({ flag }) => flag === "read");
    }
    if (provider !== "react") return false;
    return symbol.references.every(({ identifier, flag }) => {
      const member = identifier.parent;
      const call = member?.parent;
      return (
        flag === "read" &&
        isNodeOfType(member, "MemberExpression") &&
        member.object === identifier &&
        !member.optional &&
        !member.computed &&
        isNodeOfType(member.property, "Identifier") &&
        passiveReactExports.has(member.property.name) &&
        isNodeOfType(call, "CallExpression") &&
        call.callee === member &&
        !call.optional
      );
    });
  });
};

const hasClosedWatchModule = (scopes: ScopeAnalysis): boolean => {
  if (hasUnsupportedLexicalRuntime(scopes)) return false;
  let open = false;
  walkAst(scopes.rootScope.node, (node) => {
    if (open) return false;
    if (
      (isNodeOfType(node, "ImportDeclaration") && !isClosedProviderImport(node, scopes)) ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      isNodeOfType(node, "ExportAllDeclaration") ||
      (isNodeOfType(node, "ExportNamedDeclaration") && node.source) ||
      (isNodeOfType(node, "Identifier") &&
        openGlobals.has(node.name) &&
        scopes.isGlobalReference(node)) ||
      (isNodeOfType(node, "Literal") &&
        typeof node.value === "string" &&
        prototypeMembers.has(node.value)) ||
      (isNodeOfType(node, "MemberExpression") &&
        prototypeMembers.has(getResolvedStaticPropertyName(node, scopes) ?? "")) ||
      (isNodeOfType(node, "ObjectPattern") &&
        node.properties.some(
          (property) =>
            isNodeOfType(property, "Property") &&
            (property.computed || prototypeMembers.has(getStaticPropertyKeyName(property) ?? "")),
        ))
    ) {
      open = true;
      return false;
    }
  });
  return !open;
};

const isPassiveFormOptions = (expression: EsTreeNode): boolean => {
  const node = stripParenExpression(expression);
  return (
    isNodeOfType(node, "ObjectExpression") &&
    node.properties.every((property) => {
      if (
        !isNodeOfType(property, "Property") ||
        property.computed ||
        property.method ||
        property.kind !== "init"
      )
        return false;
      const name = getStaticPropertyKeyName(property);
      if (!name || name === "__proto__" || name === "formControl") return false;
      const value = stripParenExpression(property.value);
      return name === "defaultValues" ? isPassiveFormOptions(value) : isPrimitiveLiteral(value);
    })
  );
};

const isDirectWatchRead = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const parent = node.parent;
  if (isNodeOfType(parent, "ArrayExpression")) {
    const outer = parent.parent;
    return (
      isNodeOfType(outer, "CallExpression") &&
      outer.arguments[1] === parent &&
      dependenceHooks.some((name) => isReactApiCall(outer, name, scopes))
    );
  }
  return (
    isNodeOfType(parent, "MemberExpression") &&
    parent.object === node &&
    !parent.optional &&
    !parent.computed &&
    isNodeOfType(parent.property, "Identifier") &&
    parent.property.name === "watch" &&
    isNodeOfType(parent.parent, "CallExpression") &&
    parent.parent.callee === parent &&
    !parent.parent.optional
  );
};

const isDiscardedObservation = (node: EsTreeNode): boolean => {
  const expression = findTransparentExpressionRoot(node);
  const consumer = expression.parent;
  return (
    isNodeOfType(consumer, "ExpressionStatement") ||
    (isNodeOfType(consumer, "CallExpression") &&
      !consumer.optional &&
      consumer.arguments.some((argument) => Object.is(argument, expression)) &&
      isNodeOfType(findTransparentExpressionRoot(consumer).parent, "ExpressionStatement"))
  );
};

const isConsumedWatchResult = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (isDiscardedObservation(node)) return true;
  const declaration = findTransparentExpressionRoot(node).parent;
  if (
    !isNodeOfType(declaration, "VariableDeclarator") ||
    !isNodeOfType(declaration.id, "Identifier")
  )
    return false;
  const result = scopes.symbolFor(declaration.id);
  const initializer = result && getDirectConstInitializer(result);
  const owner = findEnclosingFunction(declaration);
  return Boolean(
    owner &&
    result &&
    initializer &&
    stripParenExpression(initializer) === node &&
    hasCompleteSymbolReferences(result, scopes.rootScope.node, scopes) &&
    result.references.every(
      ({ identifier, flag }) =>
        flag === "read" &&
        findEnclosingFunction(identifier) === owner &&
        isDiscardedObservation(identifier),
    ),
  );
};

const hasIndependentCleanupReturn = (callback: EsTreeNode): boolean =>
  isFunctionLike(callback) &&
  !callback.async &&
  !callback.generator &&
  isNodeOfType(callback.body, "BlockStatement") &&
  collectFunctionReturnStatements(callback).every(({ argument }) => {
    if (!argument) return true;
    const cleanup = stripParenExpression(argument);
    return isFunctionLike(cleanup) && !cleanup.async && !cleanup.generator;
  });

export const isStockFormWatchSelector = (
  node: EsTreeNode,
  context: RuleContext,
  callback?: EsTreeNode,
): boolean => {
  if (!isNodeOfType(node, "CallExpression") || node.optional || node.arguments.length !== 1)
    return false;
  const [selector] = node.arguments;
  if (!isNodeOfType(selector, "Literal") || typeof selector.value !== "string") return false;
  const callee = node.callee;
  if (!isNodeOfType(callee, "MemberExpression") || !isNodeOfType(callee.object, "Identifier"))
    return false;
  const { scopes } = context;
  // A consumer can retain the value and feed it back into an effect's cleanup return.
  if (
    !isConsumedWatchResult(node, scopes) ||
    (callback !== undefined && !hasIndependentCleanupReturn(callback))
  )
    return false;
  const receiver = scopes.symbolFor(callee.object);
  const initializer = receiver && getDirectConstInitializer(receiver);
  const hook = initializer && stripParenExpression(initializer);
  if (
    !receiver ||
    !isNodeOfType(hook, "CallExpression") ||
    hook.optional ||
    hook.arguments.length > 1
  )
    return false;
  const [options] = hook.arguments;
  if (options && !isPassiveFormOptions(options)) return false;
  const hookCallee = stripParenExpression(hook.callee);
  if (!isNodeOfType(hookCallee, "Identifier") || scopes.symbolFor(hookCallee)?.kind !== "import")
    return false;
  const imported = resolveImportedApiReference(hookCallee, scopes);
  if (imported?.source !== "react-hook-form" || imported.importedName !== "useForm") return false;
  if (
    !hasCompleteSymbolReferences(receiver, scopes.rootScope.node, scopes) ||
    !receiver.references.every(
      ({ identifier, flag }) => flag === "read" && isDirectWatchRead(identifier, scopes),
    )
  )
    return false;
  let stock = providersByScope.get(scopes);
  if (stock === undefined) {
    const sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
    stock =
      sourceText !== undefined &&
      !hasJsxRuntimePragma({
        program: scopes.rootScope.node,
        filename: context.filename ?? "",
        sourceText,
      }) &&
      hasClosedWatchModule(scopes) &&
      hasStockReactHookFormProvider(context.filename);
    providersByScope.set(scopes, stock);
  }
  return stock;
};
