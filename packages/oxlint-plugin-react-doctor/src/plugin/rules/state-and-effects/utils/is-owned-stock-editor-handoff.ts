import path from "node:path";
import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { collectFunctionReturnStatements } from "../../../utils/collect-function-return-statements.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getStaticPropertyName } from "../../../utils/get-static-property-name.js";
import { hasConfiguredReactImportOverride } from "../../../utils/has-configured-react-import-override.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isReactApiCall } from "../../../utils/is-react-api-call.js";
import { isReactHookCall } from "../../../utils/is-react-hook-call.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { isTypeScriptTypePosition } from "../../../utils/is-typescript-type-position.js";
import { findNearestPackageDirectory } from "../../../utils/read-nearest-package-manifest.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { resolveReactRefObjectSymbol } from "../../../utils/react-ref-origin.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import {
  resolveStockPhysicalEntry,
  type StockPackageContract,
} from "../../../utils/stock-vite-providers/resolve-stock-physical-entry.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";
import { getCallExpr } from "./effect/ast.js";
import { getProgramAnalysis } from "./effect/get-program-analysis.js";
import { getEffectFnRefs } from "./effect/react.js";

const EASY_MDE = {
  packageName: "easymde",
  version: "2.18.0",
  files: {
    "package.json": "d5dd25af935ea43cf7d62994e017a2afb00de990ac363cad941efbd65b7fdaf9",
    "src/js/easymde.js": "26220d7b4bcd4feb78bbdac74e6abe5736ce720d7f3dba55f1c0a9231093b2aa",
  },
} satisfies StockPackageContract;

const CODE_MIRROR = {
  packageName: "codemirror",
  version: "5.65.9",
  files: {
    "package.json": "2c32e4442149592ef4753fa8ecf858476adc449008a12587fb5a56b64f38cf21",
    "lib/codemirror.js": "d2c2f7a5af48da0383e7d396940aca7bba20be0f6d2f11382bf49fa6eea0239d",
  },
} satisfies StockPackageContract;

export const mayUseOwnedStockEditorHandoff = (source: string): boolean =>
  source.includes("new") && (source.includes("easymde") || source.includes("\\"));

const hasSelectedStockEditor = (filename: string | undefined): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  const projectRoot = findNearestPackageDirectory(filename, { fresh: true });
  if (
    !projectRoot ||
    ["react", "easymde", "codemirror"].some((request) =>
      hasConfiguredReactImportOverride(filename, request),
    )
  ) {
    return false;
  }
  const request = {
    projectRoot,
    importerDirectory: path.dirname(filename),
    specifier: "easymde",
    contract: EASY_MDE,
  } as const;
  const editor = resolveStockPhysicalEntry({ ...request, profile: "node-import" });
  const requiredEditor = resolveStockPhysicalEntry({ ...request, profile: "node-require" });
  return (
    editor !== null &&
    editor.entry === requiredEditor?.entry &&
    resolveStockPhysicalEntry({
      projectRoot,
      importerDirectory: path.dirname(editor.entry),
      specifier: "codemirror",
      profile: "node-require",
      contract: CODE_MIRROR,
    }) !== null
  );
};

const runtimeRefs = (symbol: SymbolDescriptor) =>
  symbol.references.filter(({ identifier }) => !isTypeScriptTypePosition(identifier));

const readTextAreaAllocation = (
  expression: EsTreeNode,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  const value = stripParenExpression(expression);
  const instance = isNodeOfType(value, "Identifier") ? scopes.symbolFor(value) : null;
  if (!instance || !isSymbolReadOnly(instance)) return null;
  const allocation = getDirectConstInitializer(instance);
  if (!isNodeOfType(allocation, "NewExpression") || allocation.arguments.length !== 1) return null;
  const callee = stripParenExpression(allocation.callee);
  if (!isNodeOfType(callee, "Identifier")) return null;
  const provider = resolveImportedApiReference(callee, scopes);
  if (provider?.source !== "easymde" || provider.importedName !== "default") return null;
  const options = stripParenExpression(allocation.arguments[0]);
  if (!isNodeOfType(options, "ObjectExpression") || options.properties.length !== 1) return null;
  const [property] = options.properties;
  if (
    !isNodeOfType(property, "Property") ||
    property.computed ||
    property.method ||
    property.kind !== "init" ||
    !isNodeOfType(property.key, "Identifier") ||
    property.key.name !== "element"
  ) {
    return null;
  }
  const element = stripParenExpression(property.value);
  if (
    !isNodeOfType(element, "MemberExpression") ||
    element.computed ||
    getStaticPropertyName(element) !== "current"
  )
    return null;
  const identifier = stripParenExpression(element.object);
  if (!isNodeOfType(identifier, "Identifier")) return null;
  const ref = resolveReactRefObjectSymbol(identifier, scopes);
  if (!ref || scopes.symbolFor(identifier) !== ref || !isSymbolReadOnly(ref)) return null;
  const refs = runtimeRefs(ref);
  let renderedTextArea = false;
  for (const { identifier: use } of refs) {
    const expression = findTransparentExpressionRoot(use);
    const parent = expression.parent;
    if (
      isNodeOfType(parent, "MemberExpression") &&
      !parent.computed &&
      getStaticPropertyName(parent) === "current"
    ) {
      if (parent !== element && !isNodeOfType(parent.parent, "UnaryExpression")) return null;
      continue;
    }
    const property = parent?.parent;
    const opening = property?.parent;
    if (
      !isNodeOfType(parent, "JSXExpressionContainer") ||
      !isNodeOfType(property, "JSXAttribute") ||
      !isNodeOfType(property.name, "JSXIdentifier") ||
      property.name.name !== "ref" ||
      !isNodeOfType(opening, "JSXOpeningElement") ||
      !isNodeOfType(opening.name, "JSXIdentifier") ||
      opening.name.name !== "textarea"
    )
      return null;
    renderedTextArea = true;
  }
  return renderedTextArea ? instance : null;
};

const hasOwnedEditorState = (
  symbol: SymbolDescriptor,
  owner: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const state = symbol.declarationNode;
  if (
    !isNodeOfType(state, "VariableDeclarator") ||
    !isNodeOfType(state.id, "ArrayPattern") ||
    state.id.elements.length !== 2 ||
    state.id.elements[0] !== symbol.bindingIdentifier ||
    findEnclosingFunction(state) !== owner ||
    !isNodeOfType(state.init, "CallExpression") ||
    !isReactApiCall(state.init, "useState", scopes)
  ) {
    return false;
  }
  const [initial] = state.init.arguments;
  if (
    state.init.arguments.length > 1 ||
    (initial && (!isNodeOfType(initial, "Literal") || initial.value !== null))
  ) {
    return false;
  }
  const setterBinding = state.id.elements[1];
  const setter = isNodeOfType(setterBinding, "Identifier") ? scopes.symbolFor(setterBinding) : null;
  if (!setter || !isSymbolReadOnly(setter)) return false;
  const refs = runtimeRefs(setter);
  if (refs.length !== 1) return false;
  const callee = findTransparentExpressionRoot(refs[0].identifier);
  const install = callee.parent;
  if (
    !isNodeOfType(install, "CallExpression") ||
    install.optional ||
    install.callee !== callee ||
    install.arguments.length !== 1 ||
    !isNodeOfType(install.parent, "ExpressionStatement")
  ) {
    return false;
  }
  const instance = readTextAreaAllocation(install.arguments[0], scopes);
  const lifetime = findEnclosingFunction(install);
  if (
    !instance ||
    !isFunctionLike(lifetime) ||
    findEnclosingFunction(instance.declarationNode) !== lifetime
  )
    return false;
  const effectFunction = findTransparentExpressionRoot(lifetime);
  const effect = effectFunction.parent;
  if (
    !isNodeOfType(effect, "CallExpression") ||
    effect.arguments[0] !== effectFunction ||
    !isReactApiCall(effect, "useEffect", scopes) ||
    findEnclosingFunction(effect) !== owner ||
    !isNodeOfType(effect.parent, "ExpressionStatement") ||
    effect.parent.parent !== (isFunctionLike(owner) ? owner.body : null)
  ) {
    return false;
  }
  const installStatement = install.parent;
  const block = installStatement.parent;
  if (
    !isNodeOfType(block, "BlockStatement") ||
    instance.declarationNode.parent?.parent !== block ||
    instance.declarationNode.range[1] >= installStatement.range[0]
  ) {
    return false;
  }
  if (lifetime.body !== block) return false;
  const terminal = block.body.at(-1);
  if (!isNodeOfType(terminal, "ReturnStatement") || !terminal.argument) return false;
  const returns = collectFunctionReturnStatements(lifetime);
  if (
    returns.some(
      (exit) =>
        exit !== terminal &&
        (exit.range[0] >= instance.declarationNode.range[0] || exit.argument !== null),
    )
  )
    return false;
  const cleanup = stripParenExpression(terminal.argument);
  if (!isFunctionLike(cleanup) || cleanup.async || cleanup.generator) return false;
  const cleanupBody = cleanup.body;
  const expressions = isNodeOfType(cleanupBody, "BlockStatement")
    ? cleanupBody.body.flatMap((statement) =>
        isNodeOfType(statement, "ExpressionStatement") ? [statement.expression] : [],
      )
    : [cleanupBody];
  if (
    expressions.length === 0 ||
    expressions.length > 2 ||
    (isNodeOfType(cleanupBody, "BlockStatement") && expressions.length !== cleanupBody.body.length)
  ) {
    return false;
  }
  const references = new Set<EsTreeNode>([stripParenExpression(install.arguments[0])]);
  const cleanupMethods = new Set<string>();
  for (const expression of expressions) {
    const call = stripParenExpression(expression);
    if (!isNodeOfType(call, "CallExpression") || call.arguments.length !== 0) return false;
    const method = stripParenExpression(call.callee);
    const name =
      isNodeOfType(method, "MemberExpression") && !method.computed && getStaticPropertyName(method);
    if (!isNodeOfType(method, "MemberExpression") || (name !== "toTextArea" && name !== "cleanup"))
      return false;
    const receiver = stripParenExpression(method.object);
    if (scopes.symbolFor(receiver) !== instance || cleanupMethods.has(name)) return false;
    cleanupMethods.add(name);
    references.add(receiver);
  }
  return (
    cleanupMethods.has("toTextArea") &&
    runtimeRefs(instance).every(({ identifier }) => references.has(identifier))
  );
};

const hasOwnedEditorHandoffShape = (
  argument: EsTreeNode,
  effect: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const payload = stripParenExpression(argument);
  if (!isNodeOfType(payload, "Identifier")) return false;
  const symbol = scopes.symbolFor(payload);
  const owner = findEnclosingFunction(effect);
  if (!symbol || !owner || !isSymbolReadOnly(symbol)) return false;
  const initializer = getDirectConstInitializer(symbol);
  if (
    !isNodeOfType(initializer, "CallExpression") ||
    !isReactApiCall(initializer, "useMemo", scopes) ||
    initializer.arguments.length !== 2 ||
    findEnclosingFunction(initializer) !== owner
  ) {
    return false;
  }
  const [callback, deps] = initializer.arguments;
  if (
    !isFunctionLike(callback) ||
    callback.params.length !== 0 ||
    callback.async ||
    callback.generator
  )
    return false;
  const returns = collectFunctionReturnStatements(callback);
  const selected = isNodeOfType(callback.body, "BlockStatement")
    ? returns.length === 1 && callback.body.body.length === 1 && returns[0].argument
    : callback.body;
  const projection = selected && stripParenExpression(selected);
  if (
    !isNodeOfType(projection, "MemberExpression") ||
    projection.computed ||
    getStaticPropertyName(projection) !== "codemirror" ||
    !isNodeOfType(deps, "ArrayExpression") ||
    deps.elements.length !== 1
  ) {
    return false;
  }
  const rawDependency = deps.elements[0];
  if (!rawDependency) return false;
  const dependency = stripParenExpression(rawDependency);
  const receiver = stripParenExpression(projection.object);
  const state = isNodeOfType(receiver, "Identifier") ? scopes.symbolFor(receiver) : null;
  const depReceiver =
    isNodeOfType(dependency, "MemberExpression") &&
    !dependency.computed &&
    getStaticPropertyName(dependency) === "codemirror"
      ? stripParenExpression(dependency.object)
      : dependency;
  if (
    !state ||
    !isSymbolReadOnly(state) ||
    !isNodeOfType(depReceiver, "Identifier") ||
    scopes.symbolFor(depReceiver) !== state ||
    !runtimeRefs(state).every(
      ({ identifier }) => identifier === receiver || identifier === depReceiver,
    )
  ) {
    return false;
  }
  return hasOwnedEditorState(state, owner, scopes);
};

export const isOwnedStockEditorHandoff = (
  argument: EsTreeNode,
  effect: EsTreeNode,
  context: RuleContext,
): boolean =>
  hasOwnedEditorHandoffShape(argument, effect, context.scopes) &&
  hasSelectedStockEditor(context.filename);

export const hasPotentialOwnedStockEditorHandoff = (
  program: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  let found = false;
  walkAst(program, (node) => {
    if (found) return false;
    if (!isNodeOfType(node, "CallExpression") || !isReactHookCall(node, "useEffect", scopes)) {
      return;
    }
    const analysis = getProgramAnalysis(node);
    if (!analysis) return;
    // Match the rule's effect-reference traversal so named callbacks are
    // included. Parent provenance can narrow this further in the rule.
    const references = getEffectFnRefs(analysis, node);
    found =
      references?.some((reference) => {
        const call = getCallExpr(reference);
        return (
          isNodeOfType(call, "CallExpression") &&
          call.arguments.length === 1 &&
          hasOwnedEditorHandoffShape(call.arguments[0], node, scopes)
        );
      }) ?? false;
  });
  return found;
};
