import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findTransparentExpressionRoot } from "./find-transparent-expression-root.js";
import { getRuntimeStaticDependencySource } from "./get-runtime-static-dependency-source.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { getStaticPropertyName } from "./get-static-property-name.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

interface LiteralRecord {
  readonly entries: ReadonlyMap<string, EsTreeNodeOfType<"Literal">>;
  readonly hasNullPrototype: boolean;
}

interface ReduceWriteProof {
  readonly write: EsTreeNodeOfType<"AssignmentExpression">;
  readonly seed: LiteralRecord;
  readonly method: "reduce" | "reduceRight";
  readonly receiver: EsTreeNodeOfType<"ArrayExpression">;
}

const NATIVE_ARRAY_OBSERVERS = new Set([
  "Array",
  "Object",
  "Reflect",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "Symbol",
  "Function",
  "eval",
  "globalThis",
  "global",
  "window",
  "self",
  "document",
  "contentWindow",
  "defaultView",
  "frames",
  "parent",
  "top",
  "process",
  "module",
  "require",
  "setTimeout",
  "setInterval",
]);
const PROTOTYPE_KEYS = new Set(["constructor", "prototype", "__proto__"]);
const stockArrayByProgram = new WeakMap<EsTreeNode, boolean>();

const canAssumeStockArray = (program: EsTreeNode): boolean => {
  const cached = stockArrayByProgram.get(program);
  if (cached !== undefined) return cached;
  if (!isNodeOfType(program, "Program") || program.sourceType !== "module") return false;
  let stock = true;
  walkAst(program, (node) => {
    if (!stock) return false;
    const imported = getRuntimeStaticDependencySource(node, { verbatimModuleSyntax: true });
    if (
      (imported !== null && (imported !== "react" || !isNodeOfType(node, "ImportDeclaration"))) ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "TSImportEqualsDeclaration") ||
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "ThisExpression") ||
      (isNodeOfType(node, "Identifier") && NATIVE_ARRAY_OBSERVERS.has(node.name))
    ) {
      stock = false;
      return false;
    }
    if (isNodeOfType(node, "Property") && isNodeOfType(node.parent, "ObjectPattern")) {
      const key = getStaticPropertyKeyName(node, { allowComputedString: true });
      if (key === null || PROTOTYPE_KEYS.has(key) || NATIVE_ARRAY_OBSERVERS.has(key)) {
        stock = false;
        return false;
      }
    }
    if (!isNodeOfType(node, "MemberExpression")) return;
    const key = getStaticPropertyName(node);
    if (key !== null && (PROTOTYPE_KEYS.has(key) || NATIVE_ARRAY_OBSERVERS.has(key))) {
      stock = false;
      return false;
    }
    if (key !== null || !node.computed) return;
    const root = findTransparentExpressionRoot(node);
    const use = root.parent;
    if (!isNodeOfType(use, "AssignmentExpression") || use.operator !== "=" || use.left !== root) {
      stock = false;
      return false;
    }
  });
  stockArrayByProgram.set(program, stock);
  return stock;
};

const isPrimitiveLiteral = (
  expression: EsTreeNode | null | undefined,
): expression is EsTreeNodeOfType<"Literal"> =>
  isNodeOfType(expression, "Literal") &&
  (expression.value === null ||
    typeof expression.value === "boolean" ||
    typeof expression.value === "number" ||
    typeof expression.value === "string" ||
    typeof expression.value === "bigint");

const readLiteralRecord = (expression: EsTreeNode | undefined): LiteralRecord | null => {
  if (!isNodeOfType(expression, "ObjectExpression")) return null;
  const entries = new Map<string, EsTreeNodeOfType<"Literal">>();
  let hasNullPrototype = false;
  for (const property of expression.properties) {
    if (!isNodeOfType(property, "Property") || property.kind !== "init" || property.method)
      return null;
    const key = getStaticPropertyKeyName(property, { allowComputedString: true });
    const value = stripParenExpression(property.value);
    if (key === null || !isPrimitiveLiteral(value) || entries.has(key)) return null;
    if (key === "__proto__") {
      if (property.computed || property.shorthand || value.value !== null || hasNullPrototype)
        return null;
      hasNullPrototype = true;
      continue;
    }
    entries.set(key, value);
  }
  return { entries, hasNullPrototype };
};

const readPrivateArray = (
  expression: EsTreeNode,
  statement: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"ArrayExpression"> | null => {
  const receiver = stripParenExpression(expression);
  if (isNodeOfType(receiver, "ArrayExpression")) return receiver;
  if (!isNodeOfType(receiver, "Identifier")) return null;
  const binding = scopes.symbolFor(receiver);
  const declarator = binding?.declarationNode;
  const declaration = declarator?.parent;
  if (
    binding?.kind !== "const" ||
    !binding.initializer ||
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.id !== binding.bindingIdentifier ||
    declarator.init !== binding.initializer ||
    !isNodeOfType(declaration, "VariableDeclaration") ||
    declaration.parent !== statement.parent ||
    declaration.range[0] >= statement.range[0] ||
    binding.references.length !== 1 ||
    binding.references[0].identifier !== receiver ||
    binding.references[0].flag !== "read" ||
    !hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes)
  ) {
    return null;
  }
  const value = stripParenExpression(binding.initializer);
  return isNodeOfType(value, "ArrayExpression") ? value : null;
};

const getComputedMemberValues = (
  expression: EsTreeNode,
  item: EsTreeNode,
  records: ReadonlyArray<LiteralRecord>,
  scopes: ScopeAnalysis,
): ReadonlyArray<EsTreeNodeOfType<"Literal">> | null => {
  const value = stripParenExpression(expression);
  if (isPrimitiveLiteral(value)) return [value];
  if (
    !isNodeOfType(value, "MemberExpression") ||
    value.optional ||
    !isNodeOfType(value.object, "Identifier") ||
    scopes.symbolFor(value.object) !== scopes.symbolFor(item)
  ) {
    return null;
  }
  const key = getStaticPropertyName(value);
  if (key === null) return null;
  const values = records.map(({ entries }) => entries.get(key));
  return values.every(isPrimitiveLiteral) ? values : null;
};

const getAssignment = (statement: EsTreeNode | undefined) => {
  if (!isNodeOfType(statement, "ExpressionStatement")) return null;
  const expression = stripParenExpression(statement.expression);
  return isNodeOfType(expression, "AssignmentExpression") && expression.operator === "="
    ? expression
    : null;
};

const proveReduceWrite = (
  call: EsTreeNodeOfType<"CallExpression">,
  statement: EsTreeNode,
  scopes: ScopeAnalysis,
): ReduceWriteProof | null => {
  const callee = stripParenExpression(call.callee);
  if (
    call.optional ||
    call.arguments.length !== 2 ||
    !isNodeOfType(callee, "MemberExpression") ||
    callee.optional
  ) {
    return null;
  }
  const method = getStaticPropertyName(callee);
  if (method !== "reduce" && method !== "reduceRight") return null;
  const receiver = readPrivateArray(callee.object, statement, scopes);
  if (!receiver?.elements.length) return null;
  const records = receiver.elements.map((element) => readLiteralRecord(element ?? undefined));
  if (!records.every((record): record is LiteralRecord => record !== null)) return null;
  const [reducerArgument, seedArgument] = call.arguments;
  const reducer = stripParenExpression(reducerArgument);
  const seed = readLiteralRecord(stripParenExpression(seedArgument));
  if (
    !seed ||
    !isNodeOfType(reducer, "ArrowFunctionExpression") ||
    reducer.async ||
    reducer.params.length !== 2 ||
    !isNodeOfType(reducer.body, "BlockStatement") ||
    reducer.body.body.length !== 2
  ) {
    return null;
  }
  const [accumulator, item] = reducer.params;
  if (!isNodeOfType(accumulator, "Identifier") || !isNodeOfType(item, "Identifier")) return null;
  const write = getAssignment(reducer.body.body[0]);
  const ret = reducer.body.body[1];
  if (!write || !isNodeOfType(ret, "ReturnStatement") || !ret.argument) return null;
  const target = stripParenExpression(write.left);
  const returned = stripParenExpression(ret.argument);
  if (
    !isNodeOfType(target, "MemberExpression") ||
    !isNodeOfType(target.object, "Identifier") ||
    !isNodeOfType(returned, "Identifier")
  ) {
    return null;
  }
  const accumulatorBinding = scopes.symbolFor(accumulator);
  if (
    !accumulatorBinding ||
    scopes.symbolFor(returned) !== accumulatorBinding ||
    scopes.symbolFor(target.object) !== accumulatorBinding ||
    accumulatorBinding.references.length !== 2 ||
    accumulatorBinding.references.some(
      ({ identifier, flag }) =>
        flag !== "read" || (identifier !== target.object && identifier !== returned),
    ) ||
    !hasCompleteSymbolReferences(accumulatorBinding, scopes.rootScope.node, scopes)
  ) {
    return null;
  }
  const itemBinding = scopes.symbolFor(item);
  if (!itemBinding || !hasCompleteSymbolReferences(itemBinding, scopes.rootScope.node, scopes))
    return null;
  const key = getStaticPropertyName(target);
  const keys =
    key === null && target.computed
      ? getComputedMemberValues(target.property, item, records, scopes)?.map((value) => value.value)
      : [key];
  if (
    !keys?.length ||
    !keys.every(
      (value) =>
        typeof value === "string" &&
        !PROTOTYPE_KEYS.has(value) &&
        (seed.hasNullPrototype || seed.entries.has(value)),
    ) ||
    !getComputedMemberValues(write.right, item, records, scopes) ||
    !canAssumeStockArray(scopes.rootScope.node)
  ) {
    return null;
  }
  return { write, seed, method, receiver };
};

const getPrivateResultWrites = (
  result: EsTreeNodeOfType<"Identifier">,
  statements: ReadonlyArray<EsTreeNode>,
  start: number,
  seed: LiteralRecord,
  scopes: ScopeAnalysis,
  requireClosedUpdater: boolean,
  hasClosedPrefix: boolean,
): ReadonlyArray<EsTreeNodeOfType<"AssignmentExpression">> | null => {
  const binding = scopes.symbolFor(result);
  if (!binding) return null;
  const writes: Array<EsTreeNodeOfType<"AssignmentExpression">> = [];
  const allowedReferences = new Set<EsTreeNode>();
  for (let index = start; index < statements.length; index++) {
    const write = getAssignment(statements[index]);
    if (!write || !isPrimitiveLiteral(stripParenExpression(write.right))) break;
    const target = stripParenExpression(write.left);
    if (
      !isNodeOfType(target, "MemberExpression") ||
      !isNodeOfType(target.object, "Identifier") ||
      scopes.symbolFor(target.object) !== binding
    ) {
      break;
    }
    const key = getStaticPropertyName(target);
    if (
      key === null ||
      PROTOTYPE_KEYS.has(key) ||
      (!seed.hasNullPrototype && !seed.entries.has(key))
    )
      break;
    writes.push(write);
    allowedReferences.add(target.object);
  }
  if (!requireClosedUpdater && writes.length === 0) return null;

  const terminalIndex = start + writes.length;
  const terminal = statements[terminalIndex];
  const returned =
    isNodeOfType(terminal, "ReturnStatement") && terminal.argument
      ? stripParenExpression(terminal.argument)
      : null;
  const returnedBinding = isNodeOfType(returned, "Identifier") ? scopes.symbolFor(returned) : null;
  if (
    (requireClosedUpdater || writes.length > 1) &&
    (!hasClosedPrefix ||
      (terminal &&
        (!isNodeOfType(terminal, "ReturnStatement") ||
          terminalIndex !== statements.length - 1 ||
          (returned && !returnedBinding && !isPrimitiveLiteral(returned)))))
  ) {
    return null;
  }
  if (returned && returnedBinding === binding) {
    allowedReferences.add(returned);
  }
  if (
    binding.references.length !== allowedReferences.size ||
    binding.references.some(
      ({ identifier, flag }) => flag !== "read" || !allowedReferences.has(identifier),
    ) ||
    !hasCompleteSymbolReferences(binding, scopes.rootScope.node, scopes)
  ) {
    return null;
  }
  return writes;
};

export const getOwnedReduceAccumulatorWrites = (
  updater: EsTreeNode,
  scopes: ScopeAnalysis,
): ReadonlySet<EsTreeNode> => {
  const writes = new Set<EsTreeNode>();
  if (!isFunctionLike(updater) || !isNodeOfType(updater.body, "BlockStatement")) return writes;
  const hasClosedActivation =
    !updater.async &&
    (isNodeOfType(updater, "ArrowFunctionExpression") || !updater.generator) &&
    updater.params.every(
      (parameter) =>
        isNodeOfType(parameter, "Identifier") ||
        (isNodeOfType(parameter, "AssignmentPattern") &&
          isNodeOfType(parameter.left, "Identifier") &&
          isPrimitiveLiteral(stripParenExpression(parameter.right))),
    );
  const statements = updater.body.body;
  for (const [index, statement] of statements.entries()) {
    if (!isNodeOfType(statement, "VariableDeclaration") || statement.kind !== "const") continue;
    if (statement.declarations.length !== 1) continue;
    const [declaration] = statement.declarations;
    if (!isNodeOfType(declaration.id, "Identifier") || !declaration.init) continue;
    const call = stripParenExpression(declaration.init);
    if (!isNodeOfType(call, "CallExpression")) continue;
    const proof = proveReduceWrite(call, statement, scopes);
    if (!proof) continue;
    const isReverse = proof.method === "reduceRight";
    const receiverDeclaration = findTransparentExpressionRoot(proof.receiver).parent?.parent;
    const hasClosedPrefix =
      hasClosedActivation &&
      (index === 0 ||
        (index === 1 &&
          receiverDeclaration === statements[0] &&
          isNodeOfType(receiverDeclaration, "VariableDeclaration") &&
          receiverDeclaration.declarations.length === 1));
    const resultWrites = getPrivateResultWrites(
      declaration.id,
      statements,
      index + 1,
      proof.seed,
      scopes,
      isReverse,
      hasClosedPrefix,
    );
    if (isReverse && !resultWrites) continue;
    writes.add(proof.write);
    for (const resultWrite of resultWrites ?? []) writes.add(resultWrite);
  }
  return writes;
};
