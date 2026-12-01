import { HTML_TAGS } from "../constants/html-tags.js";
import { SVG_TAGS } from "../constants/svg-tags.js";
import { STENCIL_CORE_PACKAGE } from "../constants/stencil.js";
import {
  analyzeScopes,
  type ScopeAnalysis,
  type SymbolDescriptor,
} from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { findEnclosingClass } from "./find-enclosing-class.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findProgramRoot } from "./find-program-root.js";
import { getImportedName } from "./get-imported-name.js";
import { getNodeStartIndex } from "./get-node-start-index.js";
import { getValueImportSource } from "./get-value-import-declaration.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { collectJsxRuntimeImports } from "./non-react-jsx-dialect.js";
import { parseSourceText } from "./parse-source-file.js";
import { resolveJsxElementType } from "./resolve-jsx-element-type.js";
import type { RuleContext } from "./rule-context.js";
import { walkAst } from "./walk-ast.js";

type StencilJsxSourceContext = Pick<RuleContext, "scopes" | "getSourceText" | "sourceCode">;

const stencilSourceSupport = new WeakMap<StencilJsxSourceContext, boolean>();

const sourceSupportsStencilJsx = (node: EsTreeNode, context: StencilJsxSourceContext): boolean => {
  const cached = stencilSourceSupport.get(context);
  if (cached !== undefined) return cached;
  const sourceText = context.getSourceText?.() ?? context.sourceCode?.getText?.();
  const program = findProgramRoot(node);
  const supported = Boolean(
    sourceText?.includes(STENCIL_CORE_PACKAGE) &&
    !sourceText.includes("@jsx") &&
    isNodeOfType(program, "Program") &&
    !collectJsxRuntimeImports(program).hasReactRuntime,
  );
  stencilSourceSupport.set(context, supported);
  return supported;
};

const isStencilImport = (symbol: SymbolDescriptor | undefined | null, name: string): boolean =>
  Boolean(
    symbol &&
    getValueImportSource(symbol) === STENCIL_CORE_PACKAGE &&
    getImportedName(symbol.declarationNode) === name,
  );

export const isStencilComponentJsx = (
  node: EsTreeNode,
  context: StencilJsxSourceContext,
): boolean => {
  if (!sourceSupportsStencilJsx(node, context)) return false;
  const { scopes } = context;
  if (!isStencilImport(scopes.rootScope.symbolsByName.get("h"), "h")) return false;
  const enclosingClass = findEnclosingClass(node);
  if (
    !enclosingClass?.decorators?.some(
      ({ expression }) =>
        isNodeOfType(expression, "CallExpression") &&
        isNodeOfType(expression.callee, "Identifier") &&
        expression.callee.name === "Component" &&
        isStencilImport(scopes.symbolFor(expression.callee), "Component"),
    )
  ) {
    return false;
  }
  const ownerMethod = findEnclosingFunction(node)?.parent;
  if (
    !isNodeOfType(ownerMethod, "MethodDefinition") ||
    ownerMethod.static ||
    ownerMethod.kind !== "method"
  ) {
    return false;
  }
  let scope: ScopeAnalysis["rootScope"] | null = scopes.scopeFor(node);
  while (scope) {
    const factory = scope.symbolsByName.get("h");
    if (factory) {
      if (!isStencilImport(factory, "h")) return false;
      break;
    }
    scope = scope.parent;
  }
  return scope !== null;
};

// The rule reports on the attribute-name span. Reuse its lexical Stencil
// ownership check and native DOM-host boundary when attributing baseline rows.
export const collectStencilClassAttributeByteOffsets = (
  filename: string,
  sourceText: string,
): ReadonlySet<number> => {
  const offsets = new Set<number>();
  if (!sourceText.includes(STENCIL_CORE_PACKAGE)) return offsets;
  const program = parseSourceText({ filename, sourceText });
  if (!program) return offsets;
  const context = { scopes: analyzeScopes(program), getSourceText: () => sourceText };
  const sourceOffsets: number[] = [];
  walkAst(program, (opening) => {
    if (!isNodeOfType(opening, "JSXOpeningElement") || !isNodeOfType(opening.name, "JSXIdentifier"))
      return;
    const tag = resolveJsxElementType(opening);
    if (!HTML_TAGS.has(tag) && !SVG_TAGS.has(tag)) return;
    const names = opening.attributes.flatMap((attribute) =>
      isNodeOfType(attribute, "JSXAttribute") && isNodeOfType(attribute.name, "JSXIdentifier")
        ? [attribute.name]
        : [],
    );
    if (names.some((name) => name.name === "is")) return;
    const classes = names.filter((name) => name.name === "class");
    if (!classes.length || !isStencilComponentJsx(opening, context)) return;
    for (const name of classes) {
      const start = getNodeStartIndex(name);
      if (start >= 0 && sourceText.slice(start, start + "class".length) === "class") {
        sourceOffsets.push(start);
      }
    }
  });
  let previous = 0;
  let utf8Offset = 0;
  for (const start of sourceOffsets.sort((left, right) => left - right)) {
    utf8Offset += Buffer.byteLength(sourceText.slice(previous, start));
    offsets.add(utf8Offset);
    previous = start;
  }
  return offsets;
};
