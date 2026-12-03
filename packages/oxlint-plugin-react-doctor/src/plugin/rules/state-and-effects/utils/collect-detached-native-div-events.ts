import type { SymbolDescriptor } from "../../../semantic/scope-analysis.js";
import type { EsTreeNode } from "../../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../../utils/find-enclosing-function.js";
import { getDirectConstInitializer } from "../../../utils/get-direct-const-initializer.js";
import { getUninterruptedConstInitializer } from "../../../utils/get-uninterrupted-const-initializer.js";
import { hasCompleteSymbolReferences } from "../../../utils/has-complete-symbol-references.js";
import { isProvenUnmodifiedGlobalNamespaceReference } from "../../../utils/is-proven-unmodified-global-namespace-reference.js";
import { isDirectNamedReactHookCall } from "../../../utils/is-direct-named-react-hook-call.js";
import { isFunctionLike } from "../../../utils/is-function-like.js";
import { isNodeOfType } from "../../../utils/is-node-of-type.js";
import type { RuleContext } from "../../../utils/rule-context.js";
import { walkAst } from "../../../utils/walk-ast.js";
import { walkOwnFunctionScope } from "../../../utils/walk-own-function-scope.js";

const EMPTY_EVENTS: ReadonlySet<EsTreeNode> = new Set();
const MAX_DIV_ALIASES = 7;
const PASSIVE_CSS_FIELDS = new Set([
  "display",
  "height",
  "left",
  "opacity",
  "pointerEvents",
  "position",
  "top",
  "transform",
  "width",
  "zIndex",
]);
const DOM_REALM_REFERENCES = new Set([
  "document",
  "window",
  "self",
  "globalThis",
  "top",
  "parent",
  "frames",
  "opener",
  "Document",
  "HTMLDocument",
  "HTMLDivElement",
  "HTMLElement",
  "Element",
  "Node",
  "EventTarget",
  "CSSStyleDeclaration",
  "CSSStyleProperties",
  "customElements",
  "CustomElementRegistry",
  "Object",
  "Reflect",
  "Proxy",
  "Function",
  "eval",
  "require",
]);
const LINKED_REACT_NAMES = new Set(["useEffect", "useLayoutEffect", "useState"]);

const isDirectMember = (
  expression: EsTreeNode | null | undefined,
): expression is EsTreeNodeOfType<"MemberExpression"> =>
  isNodeOfType(expression, "MemberExpression") &&
  !expression.computed &&
  !expression.optional &&
  isNodeOfType(expression.property, "Identifier");

const isLiteralString = (
  node: EsTreeNode | null | undefined,
): node is EsTreeNodeOfType<"Literal"> & { value: string } =>
  isNodeOfType(node, "Literal") && typeof node.value === "string";

const readAllocation = (node: EsTreeNode): EsTreeNodeOfType<"CallExpression"> | null => {
  if (!isNodeOfType(node, "VariableDeclarator") || !isNodeOfType(node.id, "Identifier"))
    return null;
  const call = node.init;
  if (
    !isNodeOfType(call, "CallExpression") ||
    call.optional ||
    !isDirectMember(call.callee) ||
    call.callee.property.type !== "Identifier" ||
    call.callee.property.name !== "createElement" ||
    !isNodeOfType(call.callee.object, "Identifier") ||
    call.callee.object.name !== "document" ||
    call.arguments.length !== 1 ||
    !isLiteralString(call.arguments[0]) ||
    call.arguments[0].value !== "div"
  ) {
    return null;
  }
  return call;
};

const hasClosedBrowserSource = (
  documentReference: EsTreeNode,
  worker: EsTreeNodeOfType<"FunctionDeclaration">,
  context: RuleContext,
  mayReenter: (node: EsTreeNode) => boolean,
): boolean => {
  const program = context.scopes.rootScope.node;
  if (!isNodeOfType(program, "Program")) return false;
  if (
    !isProvenUnmodifiedGlobalNamespaceReference(
      documentReference,
      "document",
      context.scopes,
      "createElement",
      true,
    )
  ) {
    return false;
  }
  const effect = findEnclosingFunction(worker);
  if (
    !worker.id ||
    !effect ||
    !isFunctionLike(effect) ||
    effect.body !== worker.parent ||
    !isNodeOfType(effect.parent, "CallExpression") ||
    effect.parent.arguments[0] !== effect ||
    (!isDirectNamedReactHookCall(effect.parent, "useEffect", context.scopes) &&
      !isDirectNamedReactHookCall(effect.parent, "useLayoutEffect", context.scopes))
  ) {
    return false;
  }
  const workerBinding = context.scopes.ownScopeFor(effect)?.symbolsByName.get(worker.id.name);
  const recursiveBinding = context.scopes.ownScopeFor(worker)?.symbolsByName.get(worker.id.name);
  if (
    workerBinding?.declarationNode !== worker ||
    !hasCompleteSymbolReferences(workerBinding, program, context.scopes)
  ) {
    return false;
  }
  if (
    recursiveBinding &&
    recursiveBinding !== workerBinding &&
    (recursiveBinding.declarationNode !== worker ||
      recursiveBinding.references.length !== 0 ||
      !hasCompleteSymbolReferences(recursiveBinding, program, context.scopes))
  ) {
    return false;
  }
  const references = workerBinding.references.filter(
    (reference) => reference.identifier !== worker.id,
  );
  if (references.length !== 1 || references[0].flag !== "read") return false;
  const invokedWorker = references[0].identifier.parent;
  if (
    !isNodeOfType(invokedWorker, "CallExpression") ||
    invokedWorker.optional ||
    invokedWorker.callee !== references[0].identifier ||
    invokedWorker.arguments.length !== 0 ||
    findEnclosingFunction(invokedWorker) !== effect
  ) {
    return false;
  }

  // The host must supply an ordinary, unmodified HTML realm and resolve
  // the named React imports to the actual React runtime.
  let unsafe = false;
  walkAst(program, (node) => {
    if (unsafe) return false;
    if (isNodeOfType(node, "ImportDeclaration") && node.importKind !== "type") {
      unsafe =
        node.source.value !== "react" ||
        node.specifiers.length === 0 ||
        node.specifiers.some(
          (item) =>
            !isNodeOfType(item, "ImportSpecifier") ||
            !isNodeOfType(item.imported, "Identifier") ||
            !LINKED_REACT_NAMES.has(item.imported.name),
        );
    }
    if (
      node !== documentReference &&
      isNodeOfType(node, "Identifier") &&
      DOM_REALM_REFERENCES.has(node.name) &&
      context.scopes.isGlobalReference(node)
    ) {
      unsafe = true;
    }
    if (
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "ExportAllDeclaration") ||
      (isNodeOfType(node, "ExportNamedDeclaration") && node.source) ||
      node.type === "TSImportEqualsDeclaration" ||
      isNodeOfType(node, "WithStatement")
    ) {
      unsafe = true;
    }
    return !unsafe;
  });
  if (unsafe) return false;
  walkAst(program, (node) => {
    if (unsafe || node === worker) return false;
    if (
      isFunctionLike(node) &&
      node.params.some((parameter) => !isNodeOfType(parameter, "Identifier"))
    ) {
      unsafe = true;
      return false;
    }
    if (isNodeOfType(node, "CallExpression")) {
      unsafe =
        node !== invokedWorker &&
        node !== effect.parent &&
        !isDirectNamedReactHookCall(node, "useState", context.scopes);
      return !unsafe;
    }
    if (
      isNodeOfType(node, "VariableDeclarator") &&
      isNodeOfType(node.id, "ArrayPattern") &&
      node.id.elements.length === 2 &&
      node.id.elements.every((element) => isNodeOfType(element, "Identifier")) &&
      isDirectNamedReactHookCall(node.init, "useState", context.scopes)
    ) {
      return;
    }
    unsafe =
      isNodeOfType(node, "ClassExpression") ||
      isNodeOfType(node, "ClassDeclaration") ||
      isNodeOfType(node, "AwaitExpression") ||
      mayReenter(node);
    return !unsafe;
  });
  return !unsafe;
};

const collectKnownDivWrites = (reference: EsTreeNode, events: Set<EsTreeNode>): boolean => {
  const member = reference.parent;
  if (
    !isDirectMember(member) ||
    member.object !== reference ||
    member.property.type !== "Identifier"
  ) {
    return false;
  }
  const consumer = member.parent;
  if (member.property.name === "setAttribute") {
    if (
      !isNodeOfType(consumer, "CallExpression") ||
      consumer.callee !== member ||
      consumer.optional ||
      consumer.arguments.length !== 2 ||
      !isLiteralString(consumer.arguments[0]) ||
      !/^(?:aria|data)-[a-z][a-z0-9-]*$/u.test(consumer.arguments[0].value) ||
      !isLiteralString(consumer.arguments[1])
    ) {
      return false;
    }
    events.add(member);
    events.add(consumer);
    return true;
  }
  if (
    member.property.name !== "style" ||
    !isDirectMember(consumer) ||
    consumer.object !== member ||
    consumer.property.type !== "Identifier" ||
    !PASSIVE_CSS_FIELDS.has(consumer.property.name)
  ) {
    return false;
  }
  const assignment = consumer.parent;
  if (
    !isNodeOfType(assignment, "AssignmentExpression") ||
    assignment.operator !== "=" ||
    assignment.left !== consumer ||
    !isLiteralString(assignment.right)
  ) {
    return false;
  }
  events.add(member);
  events.add(consumer);
  events.add(assignment);
  return true;
};

const collectPrivateDivReferences = (
  initial: SymbolDescriptor,
  owner: EsTreeNode,
  context: RuleContext,
  events: Set<EsTreeNode>,
): boolean => {
  const pending = [initial];
  const complete = new Set<SymbolDescriptor>();
  const program = context.scopes.rootScope.node;
  while (pending.length) {
    const symbol = pending.pop()!;
    if (complete.has(symbol)) continue;
    if (
      complete.size > MAX_DIV_ALIASES ||
      !hasCompleteSymbolReferences(symbol, program, context.scopes)
    ) {
      return false;
    }
    const initializer = getDirectConstInitializer(symbol);
    if (!initializer) return false;
    complete.add(symbol);
    for (const reference of symbol.references) {
      const node = reference.identifier;
      if (node === symbol.bindingIdentifier) continue;
      if (
        reference.flag !== "read" ||
        findEnclosingFunction(node) !== owner ||
        getUninterruptedConstInitializer(node, context) !== initializer
      ) {
        return false;
      }
      const parent = node.parent;
      if (
        isNodeOfType(parent, "VariableDeclarator") &&
        parent.init === node &&
        isNodeOfType(parent.id, "Identifier")
      ) {
        const alias = context.scopes.symbolFor(parent.id);
        if (!alias || getDirectConstInitializer(alias) !== node) return false;
        pending.push(alias);
      } else if (!collectKnownDivWrites(node, events)) {
        return false;
      }
    }
  }
  return true;
};

export const collectDetachedNativeDivEvents = (
  owner: EsTreeNode,
  context: RuleContext,
  mayReenter: (node: EsTreeNode) => boolean,
): ReadonlySet<EsTreeNode> => {
  if (
    !isNodeOfType(owner, "FunctionDeclaration") ||
    owner.generator ||
    !owner.async ||
    owner.params.length !== 0
  ) {
    return EMPTY_EVENTS;
  }
  let allocation: EsTreeNodeOfType<"CallExpression"> | null = null;
  let binding: SymbolDescriptor | null = null;
  let multiple = false;
  walkOwnFunctionScope(owner, (node) => {
    if (!isNodeOfType(node, "VariableDeclarator")) return;
    const next = readAllocation(node);
    if (!next) return;
    if (allocation) multiple = true;
    allocation = next;
    binding = context.scopes.symbolFor(node.id);
  });
  if (!allocation || !binding || multiple) return EMPTY_EVENTS;
  const call: EsTreeNodeOfType<"CallExpression"> = allocation;
  if (
    !isDirectMember(call.callee) ||
    getDirectConstInitializer(binding) !== call ||
    !hasClosedBrowserSource(call.callee.object, owner, context, mayReenter)
  ) {
    return EMPTY_EVENTS;
  }

  const events = new Set<EsTreeNode>([call.callee, call]);
  if (!collectPrivateDivReferences(binding, owner, context, events)) return EMPTY_EVENTS;
  const lastEnd = Math.max(...[...events].map((node) => node.range[1]));
  let unsafePrefix = false;
  walkOwnFunctionScope(owner, (node) => {
    if (unsafePrefix) return false;
    if (events.has(node) || node.range[0] >= lastEnd) return;
    if (isNodeOfType(node, "AwaitExpression")) {
      // Reject Promise/thenable evaluation from outside the checked corridor.
      unsafePrefix = !isNodeOfType(node.argument, "Literal") || "regex" in node.argument;
    } else if (
      isNodeOfType(node, "CallExpression") ||
      isNodeOfType(node, "ClassExpression") ||
      isNodeOfType(node, "ClassDeclaration") ||
      isNodeOfType(node, "ImportExpression") ||
      (isNodeOfType(node, "AssignmentExpression") && !isNodeOfType(node.left, "Identifier")) ||
      mayReenter(node)
    ) {
      unsafePrefix = true;
    }
    return !unsafePrefix;
  });
  return unsafePrefix ? EMPTY_EVENTS : events;
};
