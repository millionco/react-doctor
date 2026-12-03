import { containsPotentialDirectEval } from "./contains-potential-direct-eval.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { findVisibleSymbol } from "./find-visible-symbol.js";
import { getValueImportDeclaration } from "./get-value-import-declaration.js";
import type { RuleContext } from "./rule-context.js";

import { getNodeEndIndex } from "./get-node-end-index.js";
import { getNodeStartIndex } from "./get-node-start-index.js";
import { hasReadonlySymbolReferences } from "./has-readonly-symbol-references.js";
import { isErasedTypeScriptBinding } from "./is-erased-typescript-binding.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { stripParenExpression } from "./strip-paren-expression.js";

const isErasedNamespaceReference = (identifier: EsTreeNode): boolean => {
  let root = identifier;
  while (isNodeOfType(root.parent, "TSQualifiedName")) root = root.parent;
  const owner = root.parent;
  return (
    isNodeOfType(owner, "TSTypeQuery") ||
    isNodeOfType(owner, "TSTypeReference") ||
    isNodeOfType(owner, "TSInterfaceHeritage") ||
    isNodeOfType(owner, "TSClassImplements")
  );
};

const followsNamespaceInitialization = (
  reference: EsTreeNode,
  program: EsTreeNode,
  namespace: EsTreeNode,
): boolean => {
  let statement = reference;
  while (statement.parent && statement.parent !== program) statement = statement.parent;
  const namespaceEnd = getNodeEndIndex(namespace);
  if (
    statement.parent !== program ||
    namespaceEnd < 0 ||
    getNodeStartIndex(statement) < namespaceEnd
  ) {
    return false;
  }

  // A later initializer or expression can create its closures only after the
  // namespace runs. A hoisted declaration can be invoked from earlier code.
  const evaluated = isNodeOfType(statement, "ExportNamedDeclaration")
    ? statement.declaration
    : statement;
  return (
    isNodeOfType(evaluated, "VariableDeclaration") || isNodeOfType(evaluated, "ExpressionStatement")
  );
};

const isTypeScriptNamespaceMemberBound = (
  reference: EsTreeNode,
  factory: string,
  context: RuleContext,
  factoryKind: "element" | "fragment",
): boolean => {
  const [name, member, nested] = factory.split(".");
  if (!name || !member || nested !== undefined) return false;
  const { scopes } = context;
  const program = scopes.rootScope.node;
  const symbol = findVisibleSymbol(reference, scopes, {
    name,
    accept: (candidate) => !isErasedTypeScriptBinding(candidate),
  });
  const declaration = symbol?.declarationNode;
  if (
    symbol?.kind !== "ts-module" ||
    !isNodeOfType(declaration, "TSModuleDeclaration") ||
    declaration.kind !== "namespace" ||
    declaration.parent !== program ||
    declaration.declare ||
    !isNodeOfType(declaration.body, "TSModuleBlock") ||
    symbol.scope.symbols.filter(({ name: boundName }) => boundName === name).length !== 1 ||
    symbol.references.some(({ identifier }) => !isErasedNamespaceReference(identifier)) ||
    !isNodeOfType(program, "Program") ||
    !program.body.some(
      (statement) =>
        isNodeOfType(statement, "ImportDeclaration") ||
        isNodeOfType(statement, "ExportNamedDeclaration") ||
        isNodeOfType(statement, "ExportDefaultDeclaration") ||
        isNodeOfType(statement, "ExportAllDeclaration") ||
        isNodeOfType(statement, "TSExportAssignment") ||
        (isNodeOfType(statement, "TSImportEqualsDeclaration") &&
          isNodeOfType(statement.moduleReference, "TSExternalModuleReference")),
    ) ||
    !followsNamespaceInitialization(reference, program, declaration) ||
    containsPotentialDirectEval(program)
  ) {
    return false;
  }

  return declaration.body.body.some((statement) => {
    if (!isNodeOfType(statement, "ExportNamedDeclaration") || statement.exportKind === "type") {
      return false;
    }
    const exported = statement.declaration;
    if (isNodeOfType(exported, "FunctionDeclaration")) {
      if (!exported.id || exported.id.name !== member || exported.declare || !exported.body) {
        return false;
      }
      const exportedSymbol = scopes.symbolFor(exported.id);
      return exportedSymbol !== null && hasReadonlySymbolReferences(exportedSymbol);
    }
    return (
      isNodeOfType(exported, "VariableDeclaration") &&
      !exported.declare &&
      exported.kind === "const" &&
      exported.declarations.some(
        ({ id, init }) =>
          isNodeOfType(id, "Identifier") &&
          id.name === member &&
          init !== null &&
          init !== undefined &&
          (factoryKind === "fragment" || isFunctionLike(stripParenExpression(init))),
      )
    );
  });
};

export const isJsxFactoryBound = (
  reference: EsTreeNode,
  factory: string,
  context: RuleContext,
  usesClassicTypeScript: () => boolean,
  factoryKind: "element" | "fragment" = "element",
): boolean => {
  const [rootName] = factory.split(".");
  if (!rootName) return false;
  const ordinaryValue = findVisibleSymbol(reference, context.scopes, {
    name: rootName,
    accept: (symbol) => {
      if (symbol.kind === "import") return getValueImportDeclaration(symbol) !== null;
      if (
        symbol.kind === "ts-type-alias" ||
        symbol.kind === "ts-interface" ||
        symbol.kind === "ts-module"
      ) {
        return false;
      }
      if (
        symbol.declarationNode.type === "TSImportEqualsDeclaration" &&
        symbol.declarationNode.importKind === "type"
      ) {
        return false;
      }
      if (symbol.declarationNode.type === "TSEnumDeclaration" && symbol.declarationNode.const) {
        return false;
      }
      let declaration: EsTreeNode | null | undefined = symbol.declarationNode;
      while (declaration && declaration !== symbol.scope.node) {
        if ("declare" in declaration && declaration.declare) return false;
        declaration = declaration.parent;
      }
      return true;
    },
  });
  return (
    Boolean(ordinaryValue) ||
    (isTypeScriptNamespaceMemberBound(reference, factory, context, factoryKind) &&
      usesClassicTypeScript())
  );
};
