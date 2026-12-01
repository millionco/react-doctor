import type { RuleContext } from "./rule-context.js";
import { functionHasReactComponentEvidence } from "./function-has-react-component-evidence.js";
import { getRuntimeStaticDependencySource } from "./get-runtime-static-dependency-source.js";
import { isReactHookName } from "./is-react-hook-name.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import { findProgramRoot } from "./find-program-root.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const hasDynamicBindings = (program: EsTreeNode): boolean => {
  let dynamic = false;
  walkAst(program, (node) => {
    if (dynamic) return false;
    if (isNodeOfType(node, "WithStatement")) dynamic = true;
    if (isNodeOfType(node, "CallExpression")) {
      const callee = stripParenExpression(node.callee);
      if (isNodeOfType(callee, "Identifier") && callee.name === "eval") dynamic = true;
    }
  });
  return dynamic;
};

const hasRuntimeModuleMarker = (program: EsTreeNodeOfType<"Program">): boolean =>
  program.body.some((statement) => {
    if (getRuntimeStaticDependencySource(statement)) return true;
    if (!isNodeOfType(statement, "ExportNamedDeclaration") || statement.exportKind === "type") {
      return false;
    }
    if (isNodeOfType(statement.declaration, "FunctionDeclaration")) {
      return Boolean(statement.declaration.body && !statement.declaration.declare);
    }
    if (statement.declaration || statement.source) return false;
    return (
      !statement.specifiers.length ||
      statement.specifiers.some(
        (specifier) =>
          isNodeOfType(specifier, "ExportSpecifier") && specifier.exportKind !== "type",
      )
    );
  });

const hasImplicitFunctionBinding = (functionNode: EsTreeNode): boolean => {
  let found = false;
  walkAst(functionNode, (node) => {
    if (found) return false;
    if (
      isNodeOfType(node, "ThisExpression") ||
      (isNodeOfType(node, "Identifier") && node.name === "arguments")
    )
      found = true;
  });
  return found;
};

export const getClosedDispatchTableCalls = (
  functionNode: EsTreeNode,
  context: RuleContext,
): ReadonlyArray<EsTreeNodeOfType<"CallExpression">> | null => {
  if (!isNodeOfType(functionNode, "FunctionDeclaration")) return null;
  const { scopes } = context;
  const program = findProgramRoot(functionNode);
  if (!program || functionNode.parent !== program || program.sourceType !== "module") return null;
  if (
    !hasRuntimeModuleMarker(program) ||
    !functionNode.id ||
    functionNode.params.length !== 1 ||
    !isNodeOfType(functionNode.params[0], "Identifier") ||
    isReactHookName(functionNode.id.name) ||
    functionNode.async ||
    functionNode.generator ||
    functionHasReactComponentEvidence(functionNode, scopes, context.cfg) ||
    hasImplicitFunctionBinding(functionNode)
  )
    return null;

  const bindings = getFunctionBindingSymbols(functionNode, scopes);
  const [entry] = bindings;
  if (
    bindings.length !== 1 ||
    entry.declarationNode !== functionNode ||
    entry.references.length !== 1
  )
    return null;
  const [entryReference] = entry.references;
  const table = entryReference.identifier.parent;
  const tableWrite = table?.parent;
  const tableStatement = tableWrite?.parent;
  if (
    entryReference.flag !== "read" ||
    !isNodeOfType(entryReference.identifier, "Identifier") ||
    !isNodeOfType(table, "ArrayExpression") ||
    !isNodeOfType(tableWrite, "AssignmentExpression") ||
    tableWrite.operator !== "=" ||
    tableWrite.right !== table ||
    !isNodeOfType(tableWrite.left, "Identifier") ||
    !isNodeOfType(tableStatement, "ExpressionStatement") ||
    tableStatement.parent !== program
  )
    return null;

  const tableBinding = scopes.symbolFor(tableWrite.left);
  const tableDeclaration = tableBinding?.declarationNode;
  const tableDeclarationStatement = tableDeclaration?.parent;
  if (
    !tableBinding ||
    !isNodeOfType(tableDeclaration, "VariableDeclarator") ||
    tableDeclaration.init ||
    !isNodeOfType(tableDeclarationStatement, "VariableDeclaration") ||
    tableDeclarationStatement.parent !== program ||
    tableBinding.references.length !== 2
  )
    return null;
  const tableRead = tableBinding.references.find((reference) => reference.flag === "read");
  const selection = tableRead?.identifier.parent;
  const aliasWrite = selection?.parent;
  if (
    !tableRead ||
    !tableBinding.references.some(
      (reference) => reference.flag === "write" && reference.identifier === tableWrite.left,
    ) ||
    !isNodeOfType(selection, "MemberExpression") ||
    selection.object !== tableRead.identifier ||
    !selection.computed ||
    selection.optional ||
    !isNodeOfType(selection.property, "Literal") ||
    typeof selection.property.value !== "number" ||
    !Number.isInteger(selection.property.value) ||
    selection.property.value < 0 ||
    table.elements[selection.property.value] !== entryReference.identifier ||
    table.elements
      .slice(0, selection.property.value)
      .some((element) => isNodeOfType(element, "SpreadElement")) ||
    !isNodeOfType(aliasWrite, "AssignmentExpression") ||
    aliasWrite.operator !== "=" ||
    aliasWrite.right !== selection ||
    !isNodeOfType(aliasWrite.left, "Identifier") ||
    !isNodeOfType(aliasWrite.parent, "ExpressionStatement")
  )
    return null;

  const dispatcher = findEnclosingFunction(aliasWrite);
  const alias = scopes.symbolFor(aliasWrite.left);
  if (
    !alias ||
    !dispatcher ||
    alias.initializer ||
    findEnclosingFunction(alias.declarationNode) !== dispatcher
  )
    return null;
  if (
    ![entry, tableBinding, alias].every((symbol) =>
      hasCompleteSymbolReferences(symbol, program, scopes),
    )
  )
    return null;
  const calls: EsTreeNodeOfType<"CallExpression">[] = [];
  for (const reference of alias.references) {
    const identifier = reference.identifier;
    if (identifier === aliasWrite.left && reference.flag === "write") continue;
    if (reference.flag !== "read" || findEnclosingFunction(identifier) !== dispatcher) return null;
    const parent = identifier.parent;
    if (
      isNodeOfType(parent, "UnaryExpression") &&
      parent.operator === "!" &&
      parent.argument === identifier
    )
      continue;
    if (
      !isNodeOfType(parent, "CallExpression") ||
      parent.callee !== identifier ||
      parent.optional ||
      !isNodeOfType(parent.parent, "ExpressionStatement")
    )
      return null;
    calls.push(parent);
  }
  return calls.length && !hasDynamicBindings(program) ? calls : null;
};
