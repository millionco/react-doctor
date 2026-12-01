import type { EsTreeNode } from "../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../utils/es-tree-node-of-type.js";
import { getValuePositionChildKeys } from "../utils/get-value-position-child-keys.js";
import { hasExplicitRuntimeModuleSyntax } from "../utils/has-explicit-runtime-module-syntax.js";
import { pushChildNodesInReverse } from "../utils/push-child-nodes-in-reverse.js";
import { isAstNode } from "../utils/is-ast-node.js";
import { isFunctionLike } from "../utils/is-function-like.js";
import { isNodeOfType } from "../utils/is-node-of-type.js";
import { isErasedTypeScriptBinding } from "../utils/is-erased-typescript-binding.js";

// Scope analyzer — per-file walker building a scope tree, symbol
// table, and identifier reference resolution. Mirrors the subset of
// `oxc_semantic` (binder + scoping) we need for our rules. Two
// passes:
//
//   1. Walk the AST collecting declarations (binding to the right
//      scope per JS hoisting rules) and references (parked on the
//      enclosing scope at the time of visit).
//   2. Resolve each reference: walk up from the ref's location scope
//      until the name is found.

export type SymbolKind =
  | "var"
  | "let"
  | "const"
  | "using"
  | "function"
  | "class"
  | "parameter"
  | "import"
  | "ts-import-equals"
  | "ts-enum"
  | "ts-type-alias"
  | "ts-interface"
  | "ts-module"
  | "catch-clause-parameter";

export type ScopeKind =
  | "module"
  | "function"
  | "arrow-function"
  | "function-body"
  | "method"
  | "block"
  | "class"
  | "catch"
  | "for"
  | "switch"
  | "with"
  | "ts-module"
  | "ts-enum";

export interface SymbolDescriptor {
  readonly id: number;
  readonly name: string;
  readonly kind: SymbolKind;
  // The Identifier (or other binding-position node) that introduces
  // the binding.
  readonly bindingIdentifier: EsTreeNode;
  // The full declaration node (VariableDeclarator / FunctionDeclaration
  // / ImportSpecifier / ...) that introduces this binding.
  readonly declarationNode: EsTreeNode;
  readonly scope: ScopeDescriptor;
  // VariableDeclarator init, function/class node itself, import
  // specifier, etc. — null when there's no expression-shape value.
  readonly initializer: EsTreeNode | null;
  // Mutable list filled in during reference resolution.
  readonly references: ReferenceDescriptor[];
}

export type ReferenceFlag = "read" | "write" | "read-write";

export interface ReferenceDescriptor {
  readonly id: number;
  readonly identifier: EsTreeNode;
  // Set during resolution. null means unresolved → global / external.
  resolvedSymbol: SymbolDescriptor | null;
  readonly flag: ReferenceFlag;
  readonly scope: ScopeDescriptor;
}

export interface ScopeDescriptor {
  readonly id: number;
  readonly kind: ScopeKind;
  readonly node: EsTreeNode;
  readonly parent: ScopeDescriptor | null;
  readonly children: ScopeDescriptor[];
  readonly symbols: SymbolDescriptor[];
  readonly references: ReferenceDescriptor[];
  // Direct lookup index for the `name → symbol` resolution step.
  readonly symbolsByName: Map<string, SymbolDescriptor>;
}

export interface ScopeAnalysis {
  readonly rootScope: ScopeDescriptor;
  readonly scopeFor: (node: EsTreeNode) => ScopeDescriptor;
  // For function-like / class / block / etc. nodes that OPEN a scope,
  // returns the scope they open. Returns null for nodes that don't
  // open a scope. Note `scopeFor` returns the ENCLOSING scope (where
  // the node lives), which for a FunctionDeclaration is the parent
  // scope, NOT the function's own scope. Functions with parameter
  // expressions open a separate child scope for their block body.
  readonly ownScopeFor: (node: EsTreeNode) => ScopeDescriptor | null;
  readonly symbolFor: (identifier: EsTreeNode) => SymbolDescriptor | null;
  readonly referenceFor: (identifier: EsTreeNode) => ReferenceDescriptor | null;
  readonly isGlobalReference: (identifier: EsTreeNode) => boolean;
}

const isHoistedBindingKind = (kind: SymbolKind): boolean => kind === "var" || kind === "function";

// Returns the nearest enclosing function-or-program scope for hoisting
// `var` / function declarations.
const findHoistTargetScope = (scope: ScopeDescriptor): ScopeDescriptor => {
  let current: ScopeDescriptor | null = scope;
  while (current) {
    if (
      current.kind === "module" ||
      current.kind === "function" ||
      current.kind === "arrow-function" ||
      current.kind === "function-body" ||
      current.kind === "method"
    ) {
      return current;
    }
    current = current.parent;
  }
  // Should be unreachable — every reachable scope chains up to the
  // module scope.
  return scope;
};

interface BuilderState {
  readonly hasExplicitRuntimeModuleSyntax: boolean;
  nextScopeId: number;
  nextSymbolId: number;
  nextReferenceId: number;
  currentScope: ScopeDescriptor;
  scopeStack: ScopeDescriptor[];
  rootScope: ScopeDescriptor;
  // Map every visited AST node → the innermost scope it lives in, for
  // post-walk lookups via scopeFor().
  nodeScope: WeakMap<EsTreeNode, ScopeDescriptor>;
  // Map each scope-opening node → the scope it opens (function body,
  // block, class, etc.). For nodes that don't open a scope, no entry.
  ownScopeForNode: WeakMap<EsTreeNode, ScopeDescriptor>;
  // Map each binding identifier (or full declaration node) → its symbol.
  symbolByBindingIdentifier: WeakMap<EsTreeNode, SymbolDescriptor>;
  // Map each reference identifier → the reference record.
  referenceByIdentifier: WeakMap<EsTreeNode, ReferenceDescriptor>;
}

const createScope = (
  kind: ScopeKind,
  node: EsTreeNode,
  parent: ScopeDescriptor | null,
  state: BuilderState,
): ScopeDescriptor => {
  const scope: ScopeDescriptor = {
    id: state.nextScopeId++,
    kind,
    node,
    parent,
    children: [],
    symbols: [],
    references: [],
    symbolsByName: new Map(),
  };
  if (parent) parent.children.push(scope);
  return scope;
};

const pushScope = (kind: ScopeKind, node: EsTreeNode, state: BuilderState): ScopeDescriptor => {
  const scope = createScope(kind, node, state.currentScope, state);
  state.scopeStack.push(scope);
  state.currentScope = scope;
  state.ownScopeForNode.set(node, scope);
  return scope;
};

const popScope = (state: BuilderState): void => {
  state.scopeStack.pop();
  const previous = state.scopeStack[state.scopeStack.length - 1];
  if (!previous) {
    throw new Error("scope stack underflow");
  }
  state.currentScope = previous;
};

const recordSymbol = (
  scope: ScopeDescriptor,
  state: BuilderState,
  options: {
    name: string;
    kind: SymbolKind;
    bindingIdentifier: EsTreeNode;
    declarationNode: EsTreeNode;
    initializer: EsTreeNode | null;
  },
): SymbolDescriptor => {
  const symbol: SymbolDescriptor = {
    id: state.nextSymbolId++,
    name: options.name,
    kind: options.kind,
    bindingIdentifier: options.bindingIdentifier,
    declarationNode: options.declarationNode,
    scope,
    initializer: options.initializer,
    references: [],
  };
  scope.symbols.push(symbol);
  // The most recent declaration with this name wins for `symbolsByName`
  // (overwriting earlier ones is fine since JS doesn't allow re-bind in
  // strict mode for let/const; for var, the redeclaration is harmless).
  scope.symbolsByName.set(options.name, symbol);
  state.symbolByBindingIdentifier.set(options.bindingIdentifier, symbol);
  return symbol;
};

// Gathers every Identifier introduced by a destructuring pattern, with
// their per-element default expression (the right side of an
// AssignmentPattern in destructure position) — used for jsx-no-new-*-as-prop
// to flag `({ x = [] }) => …` as an object-producing render-local
// binding.
const visitDestructuringDeclarations = (
  pattern: EsTreeNode,
  baseInitializer: EsTreeNode | null,
  scope: ScopeDescriptor,
  state: BuilderState,
  symbolKind: SymbolKind,
  declarationNode: EsTreeNode,
): void => {
  if (isNodeOfType(pattern, "TSParameterProperty")) {
    visitDestructuringDeclarations(
      pattern.parameter,
      baseInitializer,
      scope,
      state,
      symbolKind,
      declarationNode,
    );
    return;
  }
  if (isNodeOfType(pattern, "Identifier")) {
    recordSymbol(scope, state, {
      name: pattern.name,
      kind: symbolKind,
      bindingIdentifier: pattern,
      declarationNode,
      initializer: baseInitializer,
    });
    return;
  }
  if (isNodeOfType(pattern, "ObjectPattern")) {
    for (const property of pattern.properties) {
      if (isNodeOfType(property as EsTreeNode, "Property")) {
        const propertyValue = (property as { value: EsTreeNode }).value;
        // `{ x = 1 }` → AssignmentPattern: .right is the per-element
        // default; propagate it as initializer.
        // For shorthand / non-default destructure, the binding's
        // semantic initializer is the destructure SOURCE (the
        // Right side of `=`). We pass `baseInitializer` through so
        // rules can chase the source of a destructured name. (Not
        // semantically equivalent — `{ x } = obj` doesn't make `x`
        // === obj — but accurate enough for "did this name come
        // from React?" lookups.)
        const elementInit = isNodeOfType(propertyValue, "AssignmentPattern")
          ? (propertyValue.right as EsTreeNode)
          : baseInitializer;
        visitDestructuringDeclarations(
          propertyValue,
          elementInit,
          scope,
          state,
          symbolKind,
          declarationNode,
        );
      } else if (isNodeOfType(property as EsTreeNode, "RestElement")) {
        visitDestructuringDeclarations(
          (property as { argument: EsTreeNode }).argument,
          baseInitializer,
          scope,
          state,
          symbolKind,
          declarationNode,
        );
      }
    }
    return;
  }
  if (isNodeOfType(pattern, "ArrayPattern")) {
    for (const element of pattern.elements) {
      if (!element) continue;
      const elementInit = isNodeOfType(element as EsTreeNode, "AssignmentPattern")
        ? ((element as { right: EsTreeNode }).right ?? null)
        : baseInitializer;
      visitDestructuringDeclarations(
        element as EsTreeNode,
        elementInit,
        scope,
        state,
        symbolKind,
        declarationNode,
      );
    }
    return;
  }
  if (isNodeOfType(pattern, "AssignmentPattern")) {
    visitDestructuringDeclarations(
      pattern.left as EsTreeNode,
      (pattern.right as EsTreeNode) ?? null,
      scope,
      state,
      symbolKind,
      declarationNode,
    );
    return;
  }
  if (isNodeOfType(pattern, "RestElement")) {
    visitDestructuringDeclarations(
      pattern.argument as EsTreeNode,
      null,
      scope,
      state,
      symbolKind,
      declarationNode,
    );
  }
};

const recordReference = (
  state: BuilderState,
  identifier: EsTreeNode,
  flag: ReferenceFlag,
): void => {
  const reference: ReferenceDescriptor = {
    id: state.nextReferenceId++,
    identifier,
    resolvedSymbol: null,
    flag,
    scope: state.currentScope,
  };
  state.currentScope.references.push(reference);
  state.referenceByIdentifier.set(identifier, reference);
};

// Function body blocks use the scope selected by the function handler.
const isFunctionBodyBlock = (block: EsTreeNode): boolean => {
  if (!block.parent) return false;
  return isFunctionLike(block.parent);
};

// True for AST node types where the .body is a catch-clause body
// block. Same reasoning — the catch clause already pushed its own
// scope.
const isCatchClauseBlock = (block: EsTreeNode): boolean =>
  block.parent !== null && block.parent !== undefined && block.parent.type === "CatchClause";

const handleVariableDeclaration = (declaration: EsTreeNode, state: BuilderState): void => {
  if (!isNodeOfType(declaration, "VariableDeclaration")) return;
  const symbolKind: SymbolKind =
    declaration.kind === "var"
      ? "var"
      : declaration.kind === "let"
        ? "let"
        : declaration.kind === "const"
          ? "const"
          : "using";
  const targetScope = isHoistedBindingKind(symbolKind)
    ? findHoistTargetScope(state.currentScope)
    : state.currentScope;
  for (const declarator of declaration.declarations) {
    const declaratorNode = declarator as EsTreeNode;
    const init = (declarator as { init: EsTreeNode | null }).init ?? null;
    visitDestructuringDeclarations(
      (declarator as { id: EsTreeNode }).id,
      init,
      targetScope,
      state,
      symbolKind,
      declaratorNode,
    );
  }
};

const handleFunctionDeclaration = (fn: EsTreeNode, state: BuilderState): void => {
  if (!isNodeOfType(fn, "FunctionDeclaration")) return;
  if (fn.id) {
    const isLexicalBlockFunction =
      state.hasExplicitRuntimeModuleSyntax &&
      state.currentScope.kind === "block" &&
      fn.parent === state.currentScope.node &&
      state.scopeStack.every(
        (scope) =>
          !["class", "method", "catch", "switch", "with", "ts-module", "ts-enum"].includes(
            scope.kind,
          ) &&
          !("declare" in scope.node && scope.node.declare) &&
          scope.node.parent?.type !== "TSDeclareFunction",
      );
    const target = isLexicalBlockFunction
      ? state.currentScope
      : findHoistTargetScope(state.currentScope);
    recordSymbol(target, state, {
      name: fn.id.name,
      kind: "function",
      bindingIdentifier: fn.id as EsTreeNode,
      declarationNode: fn,
      initializer: fn,
    });
  }
};

const handleClassDeclaration = (cls: EsTreeNode, state: BuilderState): void => {
  if (!isNodeOfType(cls, "ClassDeclaration")) return;
  if (cls.id) {
    recordSymbol(state.currentScope, state, {
      name: cls.id.name,
      kind: "class",
      bindingIdentifier: cls.id as EsTreeNode,
      declarationNode: cls,
      initializer: cls,
    });
  }
};

const handleImportDeclaration = (importDeclaration: EsTreeNode, state: BuilderState): void => {
  if (!isNodeOfType(importDeclaration, "ImportDeclaration")) return;
  const target = findHoistTargetScope(state.currentScope);
  for (const specifier of importDeclaration.specifiers) {
    const local = (specifier as { local: EsTreeNode }).local;
    if (!isNodeOfType(local, "Identifier")) continue;
    recordSymbol(target, state, {
      name: local.name,
      kind: "import",
      bindingIdentifier: local,
      declarationNode: specifier as EsTreeNode,
      initializer: specifier as EsTreeNode,
    });
  }
};

const handleTsDeclarations = (node: EsTreeNode, state: BuilderState): void => {
  if (
    node.type !== "TSImportEqualsDeclaration" &&
    node.type !== "TSEnumDeclaration" &&
    node.type !== "TSTypeAliasDeclaration" &&
    node.type !== "TSInterfaceDeclaration" &&
    node.type !== "TSModuleDeclaration"
  ) {
    return;
  }
  const idNode = (node as { id?: EsTreeNode }).id;
  if (!idNode || !isNodeOfType(idNode, "Identifier")) return;
  const kind: SymbolKind =
    node.type === "TSImportEqualsDeclaration"
      ? "ts-import-equals"
      : node.type === "TSEnumDeclaration"
        ? "ts-enum"
        : node.type === "TSTypeAliasDeclaration"
          ? "ts-type-alias"
          : node.type === "TSInterfaceDeclaration"
            ? "ts-interface"
            : "ts-module";
  const target = findHoistTargetScope(state.currentScope);
  recordSymbol(target, state, {
    name: idNode.name,
    kind,
    bindingIdentifier: idNode,
    declarationNode: node,
    initializer: null,
  });
};

const handleFunctionParameters = (
  params: ReadonlyArray<EsTreeNode>,
  scope: ScopeDescriptor,
  state: BuilderState,
): void => {
  for (const param of params) {
    visitDestructuringDeclarations(param, null, scope, state, "parameter", param);
  }
};

// Determines whether a BlockStatement should open its own scope. The
// rule: a block opens a new scope EXCEPT when it's the body of a
// function (function scope already pushed), the body of a CatchClause
// (catch scope already pushed), or the body of a TS module (ts-module
// scope already pushed).
const shouldPushBlockScope = (block: EsTreeNode): boolean => {
  if (!isNodeOfType(block, "BlockStatement")) return false;
  if (isFunctionBodyBlock(block)) return false;
  if (isCatchClauseBlock(block)) return false;
  if (block.parent && block.parent.type === "TSModuleDeclaration") return false;
  return true;
};

// True if an Identifier sits in a position where it's the property
// name of a non-computed MemberExpression / Property / etc. — not a
// reference to a variable. e.g. in `obj.foo`, `foo` is property
// access, not a reference. Same for the `key` of a non-computed
// Property in an ObjectExpression.
// True when the JSXIdentifier `node` actually resolves through the
// binding scope chain — i.e. it's a real reference, not just a syntax
// fragment. Carves out:
//   - `<div />` — lowercase tag name is the HTML string "div", not
//     a binding lookup.
//   - `<obj.Foo />` — `Foo` is the JSXMemberExpression.property, an
//     attribute-like name. Only `obj` (the .object end of the chain)
//     resolves through scope.
//   - `<svg:rect />` — JSXNamespacedName parts are syntax fragments.
const isJsxIdentifierBindingReference = (
  identifier: EsTreeNodeOfType<"JSXIdentifier">,
): boolean => {
  const parent = identifier.parent;
  if (!parent) return false;
  if (parent.type === "JSXMemberExpression") {
    // Only the leftmost (.object) of the chain is a reference.
    return parent.object === identifier;
  }
  if (parent.type === "JSXNamespacedName") return false;
  // JSXOpeningElement / JSXClosingElement: lowercase first char is
  // an HTML tag string, not a binding.
  const ASCII_LOWERCASE_A = 97;
  const ASCII_LOWERCASE_Z = 122;
  const firstCharCode = identifier.name.charCodeAt(0);
  if (firstCharCode >= ASCII_LOWERCASE_A && firstCharCode <= ASCII_LOWERCASE_Z) {
    return false;
  }
  return true;
};

const isNonReferencePosition = (identifier: EsTreeNode): boolean => {
  const parent = identifier.parent;
  if (!parent) return false;
  switch (parent.type) {
    case "MemberExpression":
      // `obj.foo` — property is non-reference unless computed.
      return parent.property === identifier && !parent.computed;
    case "Property":
      // `{ foo: 1 }` — key is non-reference unless computed AND value
      // shorthand. Shorthand `{ foo }` IS a reference (foo is both key
      // and value); for non-shorthand non-computed key it's not.
      return parent.key === identifier && !parent.computed && !parent.shorthand;
    case "MethodDefinition":
    case "PropertyDefinition":
      return parent.key === identifier && !parent.computed;
    case "JSXAttribute":
      return parent.name === identifier;
    case "ImportSpecifier":
      // `import { foo as bar }` — `foo` (imported) is non-reference.
      return parent.imported === identifier;
    case "ExportSpecifier":
      // `export { foo as bar }` — both are non-reference at the
      // ID-resolution level (they're module symbols), but `foo` may
      // resolve to a local binding. For our purposes, treat `foo`
      // (local) as a reference and `bar` (exported) as non-reference.
      return parent.exported === identifier && parent.local !== parent.exported;
    case "LabeledStatement":
    case "BreakStatement":
    case "ContinueStatement":
      return parent.label === identifier;
    default:
      return false;
  }
};

// True if the identifier's parent indicates a write context. Best-effort:
// AssignmentExpression.left, UpdateExpression.argument, ForInStatement.left.
const inferReferenceFlag = (identifier: EsTreeNode): ReferenceFlag => {
  const parent = identifier.parent;
  if (!parent) return "read";
  switch (parent.type) {
    case "AssignmentExpression":
      if (parent.left === identifier) {
        return parent.operator === "=" ? "write" : "read-write";
      }
      return "read";
    case "UpdateExpression":
      return "read-write";
    case "ForInStatement":
    case "ForOfStatement":
      return parent.left === identifier ? "write" : "read";
    default:
      return "read";
  }
};

const setNodeScope = (node: EsTreeNode, state: BuilderState): void => {
  state.nodeScope.set(node, state.currentScope);
};

// Pushes a scope for `node` and tags the node with that new scope.
const openScope = (kind: ScopeKind, node: EsTreeNode, state: BuilderState): ScopeDescriptor => {
  const scope = pushScope(kind, node, state);
  setNodeScope(node, state);
  return scope;
};

const walkBindingPatternReferences = (
  pattern: EsTreeNode,
  state: BuilderState,
  inheritedScope: ScopeDescriptor,
): boolean => {
  if (pattern.type === "TSParameterProperty") {
    return walkBindingPatternReferences(pattern.parameter, state, inheritedScope);
  }
  if (pattern.type === "AssignmentPattern") {
    walkBindingPatternReferences(pattern.left as EsTreeNode, state, inheritedScope);
    const defaultValue = (pattern.right as EsTreeNode | null) ?? null;
    if (defaultValue) walk(defaultValue, state, inheritedScope);
    return true;
  }
  if (pattern.type === "ObjectPattern") {
    let hasParameterExpressions = false;
    for (const property of pattern.properties) {
      const propertyNode = property as EsTreeNode;
      if (propertyNode.type === "RestElement") {
        if (
          walkBindingPatternReferences(
            (propertyNode as { argument: EsTreeNode }).argument,
            state,
            inheritedScope,
          )
        )
          hasParameterExpressions = true;
        continue;
      }
      if (propertyNode.type !== "Property") continue;
      const propertyDetail = propertyNode as {
        computed?: boolean;
        key: EsTreeNode;
        value: EsTreeNode;
      };
      if (propertyDetail.computed) {
        walk(propertyDetail.key, state, inheritedScope);
        hasParameterExpressions = true;
      }
      if (walkBindingPatternReferences(propertyDetail.value, state, inheritedScope))
        hasParameterExpressions = true;
    }
    return hasParameterExpressions;
  }
  if (pattern.type === "ArrayPattern") {
    let hasParameterExpressions = false;
    for (const element of pattern.elements) {
      if (element && walkBindingPatternReferences(element as EsTreeNode, state, inheritedScope))
        hasParameterExpressions = true;
    }
    return hasParameterExpressions;
  }
  if (pattern.type === "RestElement") {
    return walkBindingPatternReferences(pattern.argument as EsTreeNode, state, inheritedScope);
  }
  return false;
};

// Single-pass walker. For each node we:
//   1) Open a scope if appropriate.
//   2) Bind any declarations to the active scope (with hoisting).
//   3) Recurse into children. Scope-opening nodes are always tagged in
//      the WeakMap; other nodes are tagged only when their scope differs
//      from `inheritedScope` — the scope `scopeFor` would resolve for
//      them by walking `parent` links (null when unknown) — so the
//      common case costs no WeakMap write.
//   4) Record references for non-binding-position Identifiers.
//   5) Close the scope.
const walk = (
  node: EsTreeNode,
  state: BuilderState,
  inheritedScope: ScopeDescriptor | null,
  pendingValuePositionNodes?: EsTreeNode[],
): void => {
  // Special-case structural nodes that open scopes BEFORE they bind
  // their own children. Keep these in source order to match JS scope
  // semantics.

  // Parameters bind before any separate body scope opens.
  if (
    node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionExpression" ||
    node.type === "FunctionDeclaration"
  ) {
    // FunctionDeclaration's name is bound in the PARENT (hoisted)
    // scope BEFORE we push the function's own scope.
    if (node.type === "FunctionDeclaration" && node.id) {
      handleFunctionDeclaration(node, state);
    }
    // The function NODE belongs to the parent scope; its body belongs
    // to the function's own scope. Map the node before pushing.
    const functionParams = (node as { params: ReadonlyArray<EsTreeNode> }).params ?? [];
    const enclosingScope = state.currentScope;
    for (const param of functionParams) {
      if (!("decorators" in param) || !Array.isArray(param.decorators)) continue;
      for (const decorator of param.decorators) {
        if (isAstNode(decorator)) walk(decorator, state, enclosingScope);
      }
    }
    setNodeScope(node, state);
    const kind: ScopeKind = node.type === "ArrowFunctionExpression" ? "arrow-function" : "function";
    const functionEntryScope = pushScope(kind, node, state);
    // FunctionExpression name is visible only inside the function (not in
    // the parent). FunctionDeclaration name is ALSO visible inside the
    // body for recursive calls — bind it in the inner scope too.
    if ((node.type === "FunctionExpression" || node.type === "FunctionDeclaration") && node.id) {
      recordSymbol(functionEntryScope, state, {
        name: node.id.name,
        kind: "function",
        bindingIdentifier: node.id as EsTreeNode,
        declarationNode: node,
        initializer: node,
      });
    }
    handleFunctionParameters(functionParams, functionEntryScope, state);
    // Record references inside parameter default values and computed
    // destructuring keys (the handler above binds names but doesn't walk
    // these reference-bearing sub-expressions).
    let hasParameterExpressions = false;
    for (const param of functionParams) {
      if (walkBindingPatternReferences(param, state, enclosingScope))
        hasParameterExpressions = true;
    }
    // Parameter expressions cannot see declarations in the body.
    const body = (node as { body: EsTreeNode }).body;
    const hasSeparateBodyScope = hasParameterExpressions && body?.type === "BlockStatement";
    if (hasSeparateBodyScope) pushScope("function-body", body, state);
    if (body) walk(body, state, enclosingScope);
    if (hasSeparateBodyScope) popScope(state);
    popScope(state);
    return;
  }

  if (node.type === "ClassDeclaration" || node.type === "ClassExpression") {
    // Bind the ClassDeclaration name in the parent scope BEFORE
    // pushing the class's own scope.
    if (node.type === "ClassDeclaration" && node.id) {
      handleClassDeclaration(node, state);
    }
    // Decorators live in the enclosing scope but hang off the class node,
    // which is tagged with the class scope below — so tag them explicitly.
    if (Array.isArray(node.decorators)) {
      for (const decorator of node.decorators) {
        if (isAstNode(decorator)) walk(decorator, state, null);
      }
    }
    // Class scope is its own — class methods see the class name
    // (FunctionExpression-like for ClassExpression).
    const classScope = openScope("class", node, state);
    if (node.type === "ClassExpression" && node.id) {
      // ClassExpression name visible only inside the class body.
      recordSymbol(classScope, state, {
        name: node.id.name,
        kind: "class",
        bindingIdentifier: node.id as EsTreeNode,
        declarationNode: node,
        initializer: node,
      });
    }
    if (node.superClass) walk(node.superClass as EsTreeNode, state, classScope);
    if (node.body) walk(node.body as EsTreeNode, state, classScope);
    popScope(state);
    return;
  }

  if (node.type === "CatchClause") {
    const catchScope = openScope("catch", node, state);
    if (node.param) {
      visitDestructuringDeclarations(
        node.param as EsTreeNode,
        null,
        catchScope,
        state,
        "catch-clause-parameter",
        node as EsTreeNode,
      );
      walkBindingPatternReferences(node.param, state, catchScope);
    }
    if (node.body) walk(node.body as EsTreeNode, state, catchScope);
    popScope(state);
    return;
  }

  if (
    node.type === "ForStatement" ||
    node.type === "ForInStatement" ||
    node.type === "ForOfStatement"
  ) {
    // For-statement gets its own scope; `for(let i …)` puts i in this
    // scope, NOT in the body block.
    openScope("for", node, state);
    walkValuePositionChildren(node, state);
    popScope(state);
    return;
  }

  if (node.type === "SwitchStatement") {
    const switchScope = openScope("switch", node, state);
    if (node.discriminant) walk(node.discriminant as EsTreeNode, state, switchScope);
    for (const switchCase of node.cases) walk(switchCase as EsTreeNode, state, switchScope);
    popScope(state);
    return;
  }

  if (node.type === "TSModuleDeclaration") {
    const moduleScope = openScope("ts-module", node, state);
    if (node.id && isNodeOfType(node.id as EsTreeNode, "Identifier")) {
      const identifier = node.id as { name: string } & EsTreeNode;
      // Bind the module name in BOTH the parent (so external uses
      // resolve) and the module's own scope.
      const target = findHoistTargetScope(moduleScope.parent ?? state.currentScope);
      recordSymbol(target, state, {
        name: identifier.name,
        kind: "ts-module",
        bindingIdentifier: identifier,
        declarationNode: node,
        initializer: null,
      });
    }
    if (node.body) walk(node.body as EsTreeNode, state, moduleScope);
    popScope(state);
    return;
  }

  if (node.type === "TSEnumDeclaration") {
    handleTsDeclarations(node, state);
    const enumScope = openScope("ts-enum", node, state);
    const members = node.body.members;
    for (const member of members) {
      let memberName: string | null = null;
      if (isNodeOfType(member.id, "Identifier")) memberName = member.id.name;
      else if (isNodeOfType(member.id, "Literal") && typeof member.id.value === "string")
        memberName = member.id.value;
      if (memberName === null) continue;
      recordSymbol(enumScope, state, {
        name: memberName,
        kind: "ts-enum",
        bindingIdentifier: member.id,
        declarationNode: member,
        initializer: member.initializer ?? null,
      });
    }
    for (const member of members) {
      if (member.initializer) walk(member.initializer, state, enumScope);
    }
    popScope(state);
    return;
  }

  if (node.type === "BlockStatement" && shouldPushBlockScope(node)) {
    const blockScope = openScope("block", node, state);
    for (const statement of node.body) walk(statement as EsTreeNode, state, blockScope);
    popScope(state);
    return;
  }

  // Below this point, `node` doesn't open a scope of its own; just
  // process its declarations and recurse.

  if (state.currentScope !== inheritedScope) setNodeScope(node, state);

  switch (node.type) {
    case "VariableDeclaration":
      handleVariableDeclaration(node, state);
      break;
    case "ImportDeclaration":
      handleImportDeclaration(node, state);
      break;
    case "TSImportEqualsDeclaration":
    case "TSTypeAliasDeclaration":
    case "TSInterfaceDeclaration":
      handleTsDeclarations(node, state);
      break;
  }

  // Reference recording. An identifier without a symbol is not a binding
  // position and is therefore a reference unless its parent excludes it.
  if (
    (node.type === "Identifier" || node.type === "JSXIdentifier") &&
    !state.symbolByBindingIdentifier.has(node) &&
    !isNonReferencePosition(node)
  ) {
    // JSXIdentifier needs an extra filter: tag-position lowercase
    // names like `div` / `span` are HTML strings, not bindings, and
    // a JSXMemberExpression's `.property` (the `Foo` in `<obj.Foo />`)
    // is an attribute-like name, not a reference. Only the FIRST
    // segment of a JSXMemberExpression chain (the `obj`) and a
    // standalone uppercase tag name (`<Component />`) actually
    // resolve through the scope chain.
    if (node.type === "JSXIdentifier") {
      if (isJsxIdentifierBindingReference(node)) {
        recordReference(state, node, inferReferenceFlag(node));
      }
    } else {
      recordReference(state, node, inferReferenceFlag(node));
    }
  }

  walkValuePositionChildren(node, state, pendingValuePositionNodes);
};

// Children of `node` resolve to `state.currentScope` through `scopeFor`'s
// parent walk, because `node` is either tagged with it or inherits it.
const walkValuePositionChildren = (
  node: EsTreeNode,
  state: BuilderState,
  pendingValuePositionNodes?: EsTreeNode[],
): void => {
  const pendingNodes = pendingValuePositionNodes ?? [];
  pushChildNodesInReverse(node, pendingNodes, getValuePositionChildKeys(node));
  if (pendingValuePositionNodes !== undefined) return;
  const childScope = state.currentScope;
  while (pendingNodes.length > 0) {
    const child = pendingNodes.pop();
    if (child) walk(child, state, childScope, pendingNodes);
  }
};

// Resolve runtime values first, retaining the nearest erased binding
// when the scope chain contains no runtime value with that name.
const resolveReferences = (rootScope: ScopeDescriptor): void => {
  const runtimeSymbolsByScope = new Map<ScopeDescriptor, Map<string, SymbolDescriptor>>();
  const visitScope = (scope: ScopeDescriptor): void => {
    const runtimeSymbols = new Map<string, SymbolDescriptor>();
    for (const symbol of scope.symbols) {
      if (!isErasedTypeScriptBinding(symbol)) runtimeSymbols.set(symbol.name, symbol);
    }
    runtimeSymbolsByScope.set(scope, runtimeSymbols);
    for (const reference of scope.references) {
      const name = (reference.identifier as { name?: string }).name;
      if (typeof name !== "string") continue;
      let lookup: ScopeDescriptor | null = scope;
      let nearestErasedSymbol: SymbolDescriptor | null = null;
      while (lookup) {
        const found = runtimeSymbolsByScope.get(lookup)?.get(name);
        if (found) {
          reference.resolvedSymbol = found;
          found.references.push(reference);
          break;
        }
        nearestErasedSymbol ??= lookup.symbolsByName.get(name) ?? null;
        lookup = lookup.parent;
      }
      if (!reference.resolvedSymbol && nearestErasedSymbol) {
        reference.resolvedSymbol = nearestErasedSymbol;
        nearestErasedSymbol.references.push(reference);
      }
    }
    for (const child of scope.children) visitScope(child);
  };
  visitScope(rootScope);
};

// Public entry point. Builds the scope tree, pushes the module scope
// on entry, walks the program, then resolves references.
export const analyzeScopes = (program: EsTreeNode): ScopeAnalysis => {
  const rootScope: ScopeDescriptor = {
    id: 0,
    kind: "module",
    node: program,
    parent: null,
    children: [],
    symbols: [],
    references: [],
    symbolsByName: new Map(),
  };
  const state: BuilderState = {
    hasExplicitRuntimeModuleSyntax: hasExplicitRuntimeModuleSyntax(program),
    nextScopeId: 1,
    nextSymbolId: 0,
    nextReferenceId: 0,
    currentScope: rootScope,
    scopeStack: [rootScope],
    rootScope,
    nodeScope: new WeakMap(),
    ownScopeForNode: new WeakMap(),
    symbolByBindingIdentifier: new WeakMap(),
    referenceByIdentifier: new WeakMap(),
  };
  state.nodeScope.set(program, rootScope);
  state.ownScopeForNode.set(program, rootScope);
  // Walk the program's statements directly (skip the `walk(program)`
  // entry which would treat program as a generic node).
  if (program.type === "Program") {
    for (const statement of program.body) walk(statement as EsTreeNode, state, rootScope);
  } else {
    walk(program, state, rootScope);
  }
  resolveReferences(rootScope);

  const scopeFor = (node: EsTreeNode): ScopeDescriptor => {
    let current: EsTreeNode | null | undefined = node;
    while (current) {
      const scope = state.nodeScope.get(current);
      if (scope) return scope;
      current = current.parent ?? null;
    }
    return rootScope;
  };
  const symbolFor = (identifier: EsTreeNode): SymbolDescriptor | null => {
    const reference = state.referenceByIdentifier.get(identifier);
    if (reference) return reference.resolvedSymbol;
    // Maybe it's a binding identifier itself.
    const symbolForBinding = state.symbolByBindingIdentifier.get(identifier);
    if (symbolForBinding) return symbolForBinding;
    return null;
  };
  const referenceFor = (identifier: EsTreeNode): ReferenceDescriptor | null => {
    return state.referenceByIdentifier.get(identifier) ?? null;
  };
  const isGlobalReference = (identifier: EsTreeNode): boolean => {
    const reference = state.referenceByIdentifier.get(identifier);
    if (!reference) return false;
    return reference.resolvedSymbol === null;
  };

  const ownScopeFor = (node: EsTreeNode): ScopeDescriptor | null => {
    return state.ownScopeForNode.get(node) ?? null;
  };

  return {
    rootScope,
    scopeFor,
    ownScopeFor,
    symbolFor,
    referenceFor,
    isGlobalReference,
  };
};

// Helper to know if `inner` is a descendant of `outer` in the scope
// tree (or equal). Used by closure-captures; exported because rules
// also benefit.
export const isDescendantScope = (inner: ScopeDescriptor, outer: ScopeDescriptor): boolean => {
  let current: ScopeDescriptor | null = inner;
  while (current) {
    if (current === outer) return true;
    current = current.parent;
  }
  return false;
};
