import type { ScopeAnalysis } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findProgramRoot } from "../../../utils/find-program-root.js";
import { findTransparentExpressionRoot } from "../../../utils/find-transparent-expression-root.js";
import { getStaticPropertyKeyName } from "../../../utils/get-static-property-key-name.js";
import { getSymbolMutationInspector } from "../../../utils/get-symbol-mutation-inspector.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isWithinAssignmentTarget } from "../../../utils/is-within-assignment-target.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import { walkAst } from "../../../utils/walk-ast.js";

interface PlainRecord {
  readonly fields: ReadonlyMap<string, PlainRecord | null>;
}

const AMBIENT_RUNTIME_ACCESS_NAMES = new Set([
  "Array",
  "Function",
  "Object",
  "Reflect",
  "Symbol",
  "document",
  "eval",
  "frames",
  "global",
  "globalThis",
  "module",
  "parent",
  "process",
  "require",
  "self",
  "setInterval",
  "setTimeout",
  "top",
  "window",
]);
const REFLECTIVE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const closedRuntimeByProgram = new WeakMap<EsTreeNode, boolean>();

const isStockCloneCallee = (node: EsTreeNode): boolean => {
  const root = findTransparentExpressionRoot(node);
  const parent = root.parent;
  return isNodeOfType(parent, "CallExpression") && parent.callee === root && !parent.optional;
};

const hasClosedCloneRuntime = (reference: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const program = findProgramRoot(reference);
  if (!isNodeOfType(program, "Program") || program.sourceType !== "module") return false;
  const cached = closedRuntimeByProgram.get(program);
  if (cached !== undefined) return cached;
  let closed = true;
  walkAst(program, (node) => {
    if (!closed) return false;
    if (
      (isNodeOfType(node, "ImportDeclaration") &&
        node.importKind !== "type" &&
        (node.source.value !== "react" ||
          node.specifiers.some((specifier) => !isNodeOfType(specifier, "ImportSpecifier")))) ||
      ((isNodeOfType(node, "ExportNamedDeclaration") ||
        isNodeOfType(node, "ExportAllDeclaration")) &&
        node.source &&
        node.exportKind !== "type") ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ThisExpression") ||
      (isNodeOfType(node, "Identifier") &&
        scopes.isGlobalReference(node) &&
        (AMBIENT_RUNTIME_ACCESS_NAMES.has(node.name) ||
          (node.name === "structuredClone" && !isStockCloneCallee(node))))
    ) {
      closed = false;
      return false;
    }
    if (
      isNodeOfType(node, "MemberExpression") ||
      (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern"))
    ) {
      const key = getStaticPropertyKeyName(node, {
        allowComputedString: true,
        stringifyNonStringLiterals: true,
      });
      if (key === null || REFLECTIVE_KEYS.has(key)) {
        closed = false;
        return false;
      }
    }
  });
  closedRuntimeByProgram.set(program, closed);
  return closed;
};

const isScalarLiteral = (node: EsTreeNode): boolean => {
  const value = stripParenExpression(node);
  return (
    isNodeOfType(value, "Literal") &&
    !("regex" in value) &&
    (value.value === null ||
      typeof value.value === "boolean" ||
      typeof value.value === "number" ||
      typeof value.value === "string" ||
      typeof value.value === "bigint")
  );
};

const readPlainRecord = (expression: EsTreeNode): PlainRecord | null => {
  const node = stripParenExpression(expression);
  if (!isNodeOfType(node, "ObjectExpression")) return null;
  const fields = new Map<string, PlainRecord | null>();
  for (const property of node.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.method) {
      return null;
    }
    const key = getStaticPropertyKeyName(property, { allowComputedString: true });
    if (key === null || key === "__proto__" || fields.has(key)) return null;
    if (isScalarLiteral(property.value)) {
      fields.set(key, null);
      continue;
    }
    const record = readPlainRecord(property.value);
    if (!record) return null;
    fields.set(key, record);
  }
  return { fields };
};

const getOwnScalarBase = (access: EsTreeNode, initial: PlainRecord): EsTreeNode | null => {
  const keys: string[] = [];
  let receiver = stripParenExpression(access);
  while (isNodeOfType(receiver, "MemberExpression")) {
    const key = getStaticPropertyKeyName(receiver, { allowComputedString: true });
    if (key === null || receiver.optional) return null;
    keys.push(key);
    receiver = stripParenExpression(receiver.object);
  }
  if (!isNodeOfType(receiver, "Identifier") || keys.length === 0) return null;
  let value: PlainRecord | null | undefined = initial;
  for (const key of keys.reverse()) {
    value = value?.fields.get(key);
  }
  return value === null ? receiver : null;
};

const getClosedStateShape = (
  setterCall: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): PlainRecord | null => {
  const setter = stripParenExpression(setterCall.callee);
  const pair = resolveReactUseStatePair(setter, scopes);
  const init = pair?.declarator.init;
  if (
    !pair ||
    pair.setterSymbol.kind !== "const" ||
    pair.setterSymbol.references.length !== 1 ||
    pair.setterSymbol.references[0].identifier !== setter ||
    !hasCompleteSymbolReferences(pair.setterSymbol, scopes.rootScope.node, scopes) ||
    !isNodeOfType(pair.declarator.id, "ArrayPattern") ||
    !isNodeOfType(init, "CallExpression") ||
    init.optional ||
    init.arguments.length !== 1
  ) {
    return null;
  }
  const hook = stripParenExpression(init.callee);
  const reactImport = resolveImportedApiReference(hook, scopes);
  if (
    !isNodeOfType(hook, "Identifier") ||
    scopes.symbolFor(hook)?.kind !== "import" ||
    reactImport?.source !== "react" ||
    reactImport.importedName !== "useState"
  ) {
    return null;
  }
  const record = readPlainRecord(init.arguments[0]);
  if (!record) return null;
  const stateBinding = pair.declarator.id.elements[0];
  if (!stateBinding) return record;
  const { stateSymbol } = pair;
  if (
    !isNodeOfType(stateBinding, "Identifier") ||
    stateSymbol?.kind !== "const" ||
    !hasCompleteSymbolReferences(stateSymbol, scopes.rootScope.node, scopes)
  ) {
    return null;
  }
  const mutations = getSymbolMutationInspector(scopes);
  const scalarReadsOnly = stateSymbol.references.every((reference) => {
    const access = mutations.getOutermostTarget(reference.identifier);
    return (
      reference.flag === "read" &&
      getOwnScalarBase(access, record) === reference.identifier &&
      !isWithinAssignmentTarget(access)
    );
  });
  return scalarReadsOnly ? record : null;
};

export const getOwnedStructuredCloneWrites = (
  updater: EsTreeNode,
  setterCall: EsTreeNodeOfType<"CallExpression">,
  scopes: ScopeAnalysis,
): ReadonlySet<EsTreeNode> | null => {
  const callback = setterCall.arguments[0];
  if (
    !callback ||
    setterCall.optional ||
    setterCall.arguments.length !== 1 ||
    stripParenExpression(callback) !== updater ||
    !isFunctionLike(updater) ||
    updater.async ||
    updater.generator ||
    !isNodeOfType(updater.body, "BlockStatement")
  ) {
    return null;
  }
  const [declaration, ...remainder] = updater.body.body;
  if (
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.kind !== "const" ||
    declaration.declarations.length !== 1
  ) {
    return null;
  }
  const value = declaration.declarations[0];
  const clone = value.init && stripParenExpression(value.init);
  const replacement = remainder.pop();
  if (
    !isNodeOfType(value.id, "Identifier") ||
    !isNodeOfType(clone, "CallExpression") ||
    clone.optional ||
    clone.arguments.length !== 1 ||
    !isNodeOfType(replacement, "ReturnStatement") ||
    !replacement.argument ||
    remainder.length === 0
  ) {
    return null;
  }
  const callee = stripParenExpression(clone.callee);
  const cloneSymbol = scopes.symbolFor(value.id);
  const returned = stripParenExpression(replacement.argument);
  if (
    !isNodeOfType(callee, "Identifier") ||
    callee.name !== "structuredClone" ||
    !scopes.isGlobalReference(callee) ||
    !cloneSymbol ||
    !isNodeOfType(returned, "Identifier") ||
    scopes.symbolFor(returned)?.id !== cloneSymbol.id ||
    !hasClosedCloneRuntime(callee, scopes)
  ) {
    return null;
  }

  const input = stripParenExpression(clone.arguments[0]);
  const [previous] = updater.params;
  const previousSymbol = isNodeOfType(previous, "Identifier") ? scopes.symbolFor(previous) : null;
  const record =
    isNodeOfType(input, "Identifier") &&
    previousSymbol &&
    scopes.symbolFor(input)?.id === previousSymbol.id
      ? getClosedStateShape(setterCall, scopes)
      : readPlainRecord(input);
  if (!record) return null;

  const writes = new Set<EsTreeNode>();
  // Only scalar writes to existing fields preserve the record for the next render.
  for (const statement of remainder) {
    if (!isNodeOfType(statement, "ExpressionStatement")) return null;
    const write = stripParenExpression(statement.expression);
    if (
      !isNodeOfType(write, "AssignmentExpression") ||
      write.operator !== "=" ||
      !isScalarLiteral(write.right)
    ) {
      return null;
    }
    const base = getOwnScalarBase(write.left, record);
    if (!base || scopes.symbolFor(base)?.id !== cloneSymbol.id) return null;
    writes.add(write);
  }
  return writes;
};
