import type { SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { hasPossibleStaticPropertyMutationOrEscape } from "../../../utils/has-static-property-write-before.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { walkAst } from "../../../utils/walk-ast.js";
import type { EffectStateWriteSite } from "./collect-effect-state-write-facts.js";

const isDirectReactImport = (
  callee: EsTreeNode,
  name: "useEffect" | "useState",
  context: RuleContext,
): boolean => {
  if (!isNodeOfType(callee, "Identifier")) return false;
  const symbol = context.scopes.symbolFor(callee);
  if (
    !symbol ||
    !isNodeOfType(symbol.declarationNode, "ImportSpecifier") ||
    !isSymbolReadOnly(symbol)
  ) {
    return false;
  }
  const api = resolveImportedApiReference(callee, context.scopes);
  return api?.source === "react" && api.importedName === name;
};

const writesTrue = (
  node: EsTreeNode | null | undefined,
  setter: SymbolDescriptor,
  context: RuleContext,
): boolean =>
  isNodeOfType(node, "CallExpression") &&
  !node.optional &&
  isNodeOfType(node.callee, "Identifier") &&
  context.scopes.symbolFor(node.callee) === setter &&
  node.arguments.length === 1 &&
  isNodeOfType(node.arguments[0], "Literal") &&
  node.arguments[0].value === true;

const hasOpenReactStateProvider = (context: RuleContext): boolean => {
  let isOpen = false;
  walkAst(context.scopes.rootScope.node, (node) => {
    if (isOpen) return false;
    if (
      isNodeOfType(node, "WithStatement") ||
      (isNodeOfType(node, "Identifier") &&
        (node.name === "eval" ||
          (["require", "globalThis", "global"].includes(node.name) &&
            context.scopes.isGlobalReference(node))))
    ) {
      isOpen = true;
      return false;
    }
    if (!isNodeOfType(node, "ImportDeclaration") || node.importKind === "type") return;
    if (node.source.value !== "react") return;
    isOpen = node.specifiers.some((specifier) => {
      const symbol = context.scopes.symbolFor(specifier.local);
      const api = resolveImportedApiReference(specifier.local, context.scopes);
      return (
        symbol?.kind === "import" &&
        (!isNodeOfType(specifier, "ImportSpecifier") || api?.importedName === "default") &&
        (hasPossibleStaticPropertyMutationOrEscape(specifier.local, "useState", context.scopes) ||
          hasPossibleStaticPropertyMutationOrEscape(specifier.local, "useEffect", context.scopes))
      );
    });
  });
  return isOpen;
};

const isReturnedValue = (value: EsTreeNode, owner: EsTreeNode): boolean => {
  let current = value;
  while (
    isNodeOfType(current.parent, "Property") &&
    current.parent.kind === "init" &&
    (current.parent.value === current ||
      (current.parent.shorthand && current.parent.key === current)) &&
    isNodeOfType(current.parent.parent, "ObjectExpression")
  ) {
    current = current.parent.parent;
  }
  const result = current.parent;
  return (
    isNodeOfType(result, "ReturnStatement") &&
    result.argument === current &&
    findEnclosingFunction(result) === owner
  );
};

const isReturnedMarkerHandler = (
  writer: EsTreeNode,
  owner: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (isReturnedValue(writer, owner)) return true;
  let value = writer;
  const invocation = writer.parent;
  if (isNodeOfType(invocation, "CallExpression") && !invocation.optional) {
    const imported = isNodeOfType(invocation.callee, "Identifier")
      ? context.scopes.symbolFor(invocation.callee)
      : null;
    const api = resolveImportedApiReference(invocation.callee, context.scopes);
    const [callback, delay] = invocation.arguments;
    if (
      !imported ||
      !isNodeOfType(imported.declarationNode, "ImportDefaultSpecifier") ||
      !isSymbolReadOnly(imported) ||
      api?.source !== "lodash/debounce" ||
      api.importedName !== "default" ||
      callback !== writer ||
      invocation.arguments.length !== 2 ||
      !isNodeOfType(delay, "Literal") ||
      typeof delay.value !== "number" ||
      !Number.isFinite(delay.value) ||
      delay.value <= 0
    ) {
      return false;
    }
    value = invocation;
    if (isReturnedValue(value, owner)) return true;
  }
  const declarator = value.parent;
  if (
    !isNodeOfType(declarator, "VariableDeclarator") ||
    declarator.init !== value ||
    !isNodeOfType(declarator.id, "Identifier") ||
    findEnclosingFunction(declarator) !== owner
  ) {
    return false;
  }
  const handler = context.scopes.symbolFor(declarator.id);
  return (
    !!handler &&
    handler.kind === "const" &&
    handler.references.length > 0 &&
    hasCompleteSymbolReferences(handler, context.scopes.rootScope.node, context.scopes) &&
    handler.references.every(
      ({ identifier, flag }) => flag === "read" && isReturnedValue(identifier, owner),
    )
  );
};

export const isPrivateInitializationFlagWrite = (
  write: EffectStateWriteSite,
  effect: EsTreeNode,
  context: RuleContext,
): boolean => {
  if (
    !isNodeOfType(write.node, "CallExpression") ||
    !isNodeOfType(write.value, "Literal") ||
    write.value.value !== true ||
    !isNodeOfType(effect, "CallExpression") ||
    effect.optional ||
    !isDirectReactImport(effect.callee, "useEffect", context)
  ) {
    return false;
  }
  const callback = effect.arguments[0];
  const owner = findEnclosingFunction(effect);
  if (
    !isFunctionLike(callback) ||
    callback.async ||
    callback.generator ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    !isFunctionLike(owner) ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    !isNodeOfType(effect.parent, "ExpressionStatement") ||
    effect.parent.parent !== owner.body
  ) {
    return false;
  }
  const statement = write.node.parent;
  const block = statement?.parent;
  const guard = block?.parent;
  if (
    !isNodeOfType(statement, "ExpressionStatement") ||
    !isNodeOfType(block, "BlockStatement") ||
    block.body[0] !== statement ||
    !isNodeOfType(guard, "IfStatement") ||
    guard.consequent !== block ||
    guard.parent !== callback.body
  ) {
    return false;
  }
  const pair = resolveReactUseStatePair(write.setter, context.scopes);
  if (
    !pair?.stateSymbol ||
    pair.stateSymbol.kind !== "const" ||
    pair.setterSymbol.kind !== "const" ||
    pair.declarator.parent?.parent !== owner.body ||
    pair.declarator.range[0] >= effect.range[0] ||
    !isNodeOfType(pair.declarator.id, "ArrayPattern") ||
    pair.declarator.id.elements.length !== 2 ||
    !isNodeOfType(pair.declarator.init, "CallExpression") ||
    pair.declarator.init.optional ||
    !isDirectReactImport(pair.declarator.init.callee, "useState", context) ||
    pair.declarator.init.arguments.length !== 1 ||
    !isNodeOfType(pair.declarator.init.arguments[0], "Literal") ||
    pair.declarator.init.arguments[0].value !== false ||
    !writesTrue(write.node, pair.setterSymbol, context)
  ) {
    return false;
  }
  const { stateSymbol, setterSymbol } = pair;
  const program = context.scopes.rootScope.node;
  if (
    !hasCompleteSymbolReferences(stateSymbol, program, context.scopes) ||
    !hasCompleteSymbolReferences(setterSymbol, program, context.scopes)
  ) {
    return false;
  }
  const writes = new Set<EsTreeNode>([write.node]);
  let guardReads = 0;
  for (const { identifier, flag } of stateSymbol.references) {
    const negation = identifier.parent;
    if (
      flag !== "read" ||
      !isNodeOfType(negation, "UnaryExpression") ||
      negation.operator !== "!" ||
      negation.argument !== identifier
    ) {
      return false;
    }
    // A test containing || can still enter the block after the flag is set.
    let test: EsTreeNode = negation;
    while (isNodeOfType(test.parent, "LogicalExpression") && test.parent.operator === "&&") {
      test = test.parent;
    }
    if (test === guard.test) {
      guardReads += 1;
      continue;
    }
    const update = negation.parent;
    if (
      !isNodeOfType(update, "LogicalExpression") ||
      update.operator !== "&&" ||
      update.left !== negation ||
      !isNodeOfType(update.parent, "ExpressionStatement") ||
      !writesTrue(update.right, setterSymbol, context)
    ) {
      return false;
    }
    const writer = findEnclosingFunction(update);
    if (!writer || !isReturnedMarkerHandler(writer, owner, context)) return false;
    writes.add(update.right);
  }
  return (
    guardReads === 1 &&
    writes.size > 1 &&
    setterSymbol.references.length === writes.size &&
    setterSymbol.references.every(
      ({ identifier, flag }) =>
        flag === "read" &&
        isNodeOfType(identifier.parent, "CallExpression") &&
        identifier.parent.callee === identifier &&
        writes.has(identifier.parent),
    ) &&
    !hasOpenReactStateProvider(context)
  );
};
