import type { ScopeAnalysis, SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getRuntimeStaticDependencySource } from "../../../utils/get-runtime-static-dependency-source.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import {
  hasAlternateInstalledReactProvider,
  hasStockBatchedReactDomClient,
} from "../../../utils/has-alternate-installed-react-provider.js";
import { hasConfiguredReactImportOverride } from "../../../utils/has-configured-react-import-override.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import { isSymbolReadOnly } from "../../../utils/is-symbol-read-only.js";
import { readNearestPackageManifest } from "../../../utils/read-nearest-package-manifest.js";
import { resolveImportedApiReference } from "../../../utils/resolve-imported-api-reference.js";
import { resolveReactUseStatePair } from "../../../utils/resolve-react-use-state-pair.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { stripParenExpression } from "../../../utils/strip-paren-expression.js";
import type { EffectStateWriteFact } from "./collect-effect-state-write-facts.js";

interface NumericAlternatives {
  readonly matched: number;
  readonly unmatched: number;
}

const lookupSymbol = (node: EsTreeNode | null | undefined, scopes: ScopeAnalysis) =>
  isNodeOfType(node, "Identifier") ? scopes.symbolFor(node) : null;

const hasClosedReferences = (symbol: SymbolDescriptor, scopes: ScopeAnalysis) =>
  isSymbolReadOnly(symbol) && hasCompleteSymbolReferences(symbol, scopes.rootScope.node, scopes);

const isNamedReactImport = (callee: EsTreeNode, name: string, scopes: ScopeAnalysis) => {
  const symbol = lookupSymbol(callee, scopes);
  if (!isNodeOfType(symbol?.declarationNode, "ImportSpecifier")) return false;
  const binding = resolveImportedApiReference(callee, scopes);
  return binding?.source === "react" && binding.importedName === name;
};

const readFiniteLiteral = (expression: EsTreeNode | null | undefined): number | null => {
  if (!expression) return null;
  const value = stripParenExpression(expression);
  if (isNodeOfType(value, "Literal") && typeof value.value === "number") {
    return Number.isFinite(value.value) ? value.value : null;
  }
  if (
    !isNodeOfType(value, "UnaryExpression") ||
    (value.operator !== "+" && value.operator !== "-")
  ) {
    return null;
  }
  const operand = stripParenExpression(value.argument);
  if (
    !isNodeOfType(operand, "Literal") ||
    typeof operand.value !== "number" ||
    !Number.isFinite(operand.value)
  ) {
    return null;
  }
  return value.operator === "-" ? -operand.value : operand.value;
};

const readNumericAlternatives = (
  expression: EsTreeNode | null,
  parameter: SymbolDescriptor,
  scopes: ScopeAnalysis,
): NumericAlternatives | null => {
  if (!expression || !isNodeOfType(expression, "ConditionalExpression")) return null;
  const condition = stripParenExpression(expression.test);
  if (
    !isNodeOfType(condition, "BinaryExpression") ||
    condition.operator !== "===" ||
    !isNodeOfType(condition.right, "Literal") ||
    condition.right.value !== "number"
  ) {
    return null;
  }
  const kind = stripParenExpression(condition.left);
  if (
    !isNodeOfType(kind, "UnaryExpression") ||
    kind.operator !== "typeof" ||
    lookupSymbol(stripParenExpression(kind.argument), scopes) !== parameter
  ) {
    return null;
  }
  const matched = readFiniteLiteral(expression.consequent);
  const unmatched = readFiniteLiteral(expression.alternate);
  return matched === null || unmatched === null ? null : { matched, unmatched };
};

const hasDifferentCommittedHistories = (
  initial: number,
  steps: NumericAlternatives,
  limits: NumericAlternatives | null,
): boolean => {
  const advance = (previous: number, inputKind: keyof NumericAlternatives) => {
    const next = previous + steps[inputKind];
    const limit = limits?.[inputKind];
    return limit !== undefined && next > limit ? limit : next;
  };
  const firstMatching = advance(initial, "matched");
  const firstNonmatching = advance(initial, "unmatched");
  return (
    !Object.is(firstMatching, advance(advance(firstMatching, "unmatched"), "matched")) ||
    !Object.is(firstNonmatching, advance(advance(firstNonmatching, "matched"), "unmatched"))
  );
};

const readClampLimit = (
  statement: EsTreeNode,
  next: SymbolDescriptor,
  setter: SymbolDescriptor,
  scopes: ScopeAnalysis,
): SymbolDescriptor | null => {
  if (
    !isNodeOfType(statement, "IfStatement") ||
    statement.alternate ||
    !isNodeOfType(statement.test, "BinaryExpression") ||
    statement.test.operator !== ">" ||
    lookupSymbol(statement.test.left, scopes) !== next ||
    !isNodeOfType(statement.consequent, "BlockStatement") ||
    statement.consequent.body.length !== 2
  )
    return null;
  const limit = lookupSymbol(statement.test.right, scopes);
  const [write, exit] = statement.consequent.body;
  return limit &&
    isNodeOfType(write, "ExpressionStatement") &&
    isNodeOfType(write.expression, "CallExpression") &&
    !write.expression.optional &&
    lookupSymbol(write.expression.callee, scopes) === setter &&
    write.expression.arguments.length === 1 &&
    lookupSymbol(write.expression.arguments[0], scopes) === limit &&
    isNodeOfType(exit, "ReturnStatement") &&
    isNodeOfType(exit.argument, "Literal") &&
    exit.argument.value === false
    ? limit
    : null;
};

const isSoleRuntimeExport = (owner: EsTreeNode, program: EsTreeNode): boolean => {
  const declaration = owner.parent;
  if (
    !isNodeOfType(owner, "ArrowFunctionExpression") ||
    !isNodeOfType(declaration, "VariableDeclarator") ||
    declaration.init !== owner ||
    !isNodeOfType(declaration.id, "Identifier") ||
    !isNodeOfType(declaration.parent, "VariableDeclaration") ||
    declaration.parent.kind !== "const" ||
    declaration.parent.declarations.length !== 1 ||
    !isNodeOfType(declaration.parent.parent, "ExportNamedDeclaration") ||
    !isNodeOfType(program, "Program")
  )
    return false;
  const exported = declaration.parent.parent;
  return (
    exported.parent === program &&
    program.body.every((statement) => {
      if (statement === exported) return true;
      if (isNodeOfType(statement, "ImportDeclaration")) {
        const source = getRuntimeStaticDependencySource(statement);
        return (
          source === null ||
          (source === "react" &&
            statement.specifiers.length > 0 &&
            statement.specifiers.every((specifier) => isNodeOfType(specifier, "ImportSpecifier")))
        );
      }
      return (
        isNodeOfType(statement, "TSTypeAliasDeclaration") ||
        isNodeOfType(statement, "TSInterfaceDeclaration") ||
        (isNodeOfType(statement, "ExpressionStatement") &&
          isNodeOfType(statement.expression, "Literal") &&
          typeof statement.expression.value === "string")
      );
    })
  );
};

export const isStateHistoryAccumulation = (
  context: RuleContext,
  effect: EsTreeNode,
  fact: EffectStateWriteFact,
): boolean => {
  const { scopes, filename } = context;
  const write = fact.callExpression;
  if (
    fact.isDeferred ||
    fact.isForwardedWrite ||
    fact.hasIndependentWriter ||
    !isNodeOfType(effect, "CallExpression") ||
    effect.optional ||
    !isNamedReactImport(effect.callee, "useEffect", scopes) ||
    !isNodeOfType(effect.parent, "ExpressionStatement") ||
    !isNodeOfType(write, "CallExpression") ||
    write.optional ||
    !isNodeOfType(write.parent, "ExpressionStatement") ||
    write.arguments.length !== 1 ||
    effect.arguments.length !== 2
  )
    return false;

  const owner = findEnclosingFunction(effect);
  const [setup, dependencies] = effect.arguments;
  if (
    !isFunctionLike(owner) ||
    owner.async ||
    owner.generator ||
    !isNodeOfType(owner.body, "BlockStatement") ||
    effect.parent.parent !== owner.body ||
    owner.params.length !== 1 ||
    !isNodeOfType(setup, "ArrowFunctionExpression") ||
    setup.async ||
    setup.params.length !== 0 ||
    !isNodeOfType(setup.body, "BlockStatement") ||
    setup.body.body.length !== 1 ||
    !isNodeOfType(dependencies, "ArrayExpression") ||
    dependencies.elements.length !== 1
  )
    return false;
  const [setupStatement] = setup.body.body;
  if (
    !isNodeOfType(setupStatement, "ExpressionStatement") ||
    !isNodeOfType(setupStatement.expression, "CallExpression") ||
    setupStatement.expression.optional ||
    setupStatement.expression.arguments.length !== 1
  )
    return false;
  const invocation = setupStatement.expression;
  const parameter = lookupSymbol(owner.params[0], scopes);
  const helper = lookupSymbol(invocation.callee, scopes);
  const writeOwner = findEnclosingFunction(write);
  const step = lookupSymbol(invocation.arguments[0], scopes);
  if (
    !parameter ||
    parameter.kind !== "parameter" ||
    !step ||
    !helper ||
    helper.references.length !== 1 ||
    !isNodeOfType(writeOwner, "ArrowFunctionExpression") ||
    writeOwner.async ||
    getDirectConstInitializer(helper) !== writeOwner ||
    writeOwner.params.length !== 1 ||
    !isNodeOfType(writeOwner.body, "BlockStatement") ||
    (writeOwner.body.body.length !== 2 && writeOwner.body.body.length !== 3) ||
    writeOwner.body.body.at(-1) !== write.parent
  )
    return false;
  const dependency = lookupSymbol(dependencies.elements[0], scopes);
  if (dependency !== parameter && dependency !== step) return false;

  const pair = resolveReactUseStatePair(write.callee, scopes);
  if (
    !pair?.stateSymbol ||
    pair.declarator !== fact.stateDeclarator ||
    lookupSymbol(write.callee, scopes) !== pair.setterSymbol ||
    !isNodeOfType(pair.declarator.init, "CallExpression") ||
    pair.declarator.init.optional ||
    !isNamedReactImport(pair.declarator.init.callee, "useState", scopes) ||
    pair.declarator.init.arguments.length !== 1 ||
    !isNodeOfType(pair.declarator.id, "ArrayPattern") ||
    pair.declarator.id.elements.length !== 2
  )
    return false;
  const initial = readFiniteLiteral(pair.declarator.init.arguments[0]);
  const steps = readNumericAlternatives(getDirectConstInitializer(step), parameter, scopes);
  if (
    initial === null ||
    !steps ||
    (dependency === step && Object.is(steps.matched, steps.unmatched))
  )
    return false;

  const next = lookupSymbol(write.arguments[0], scopes);
  const increment = lookupSymbol(writeOwner.params[0], scopes);
  const sum = next ? getDirectConstInitializer(next) : null;
  const [declareNext, possibleClamp] = writeOwner.body.body;
  if (
    !next ||
    !increment ||
    !isNodeOfType(sum, "BinaryExpression") ||
    sum.operator !== "+" ||
    lookupSymbol(sum.left, scopes) !== pair.stateSymbol ||
    lookupSymbol(sum.right, scopes) !== increment ||
    next.declarationNode.parent !== declareNext ||
    !isNodeOfType(declareNext, "VariableDeclaration") ||
    declareNext.declarations.length !== 1
  )
    return false;

  const expectedSetters = writeOwner.body.body.length - 1;
  if (pair.setterSymbol.references.length !== expectedSetters) return false;
  const limit =
    expectedSetters === 2 ? readClampLimit(possibleClamp, next, pair.setterSymbol, scopes) : null;
  const limits =
    limit && readNumericAlternatives(getDirectConstInitializer(limit), parameter, scopes);
  if (expectedSetters === 2 && !limits) return false;

  const result = owner.body.body.at(-1);
  if (
    !isNodeOfType(result, "ReturnStatement") ||
    lookupSymbol(result.argument, scopes) !== pair.stateSymbol ||
    !hasDifferentCommittedHistories(initial, steps, limits)
  )
    return false;
  const stableDeclarations = [step, ...(limit ? [limit] : []), pair.stateSymbol, helper];
  const preceding = stableDeclarations.map((symbol) => symbol.declarationNode.parent);
  const declared = new Set(preceding);
  if (
    preceding.some(
      (statement) =>
        !isNodeOfType(statement, "VariableDeclaration") ||
        statement.kind !== "const" ||
        statement.declarations.length !== 1,
    ) ||
    declared.size !== preceding.length ||
    owner.body.body.length !== declared.size + 2 ||
    !owner.body.body.slice(0, -2).every((statement) => declared.has(statement)) ||
    owner.body.body.at(-2) !== effect.parent ||
    !declared.has(pair.declarator.parent)
  )
    return false;

  return (
    [
      parameter,
      helper,
      step,
      pair.stateSymbol,
      pair.setterSymbol,
      next,
      increment,
      ...(limit ? [limit] : []),
    ].every((symbol) => hasClosedReferences(symbol, scopes)) &&
    isSoleRuntimeExport(owner, scopes.rootScope.node) &&
    Boolean(
      filename &&
      readNearestPackageManifest(filename) &&
      !hasConfiguredReactImportOverride(filename, "react") &&
      !hasAlternateInstalledReactProvider(filename) &&
      hasStockBatchedReactDomClient(filename),
    )
  );
};
