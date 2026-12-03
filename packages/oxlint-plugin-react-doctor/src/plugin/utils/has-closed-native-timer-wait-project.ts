import * as path from "node:path";
import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { getClosedGlobalTimerCall } from "./get-closed-global-timer-call.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { getReactDoctorStringSetting } from "./get-react-doctor-setting.js";
import { hasUnsafeArrayIterationIntrinsics } from "./has-unsafe-array-iteration-intrinsics.js";
import { isErasedTypeScriptBinding } from "./is-erased-typescript-binding.js";
import { isErasedTypeScriptNamespace } from "./is-erased-typescript-namespace.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPathInside } from "./is-path-inside.js";
import { isTypeOnlyImport } from "./is-type-only-import.js";
import { isTypeScriptTypePosition } from "./is-typescript-type-position.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import { readVerifiedStockViteBrowserProject } from "./read-verified-stock-vite-browser-project.js";
import type { RuleContext } from "./rule-context.js";
import { walkAst } from "./walk-ast.js";

const reactHooks = new Set(["useEffect", "useLayoutEffect", "useState", "startTransition"]);
const safeHostTags = new Set(["button", "div", "main", "output", "p", "section", "span"]);
const safeMembers = new Set([
  "abort",
  "aborted",
  "addEventListener",
  "clearTimeout",
  "createRoot",
  "getElementById",
  "removeEventListener",
  "render",
  "setTimeout",
]);
const reflectiveBindings = new Set([
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "__proto__",
  "constructor",
  "defaultView",
  "ownerDocument",
  "prototype",
]);
const stockImports = new Set(["react", "react-dom", "react-dom/client"]);
const projectProofByContext = new WeakMap<RuleContext, boolean>();

const isDirectCall = (node: EsTreeNode): boolean =>
  isNodeOfType(node.parent, "CallExpression") &&
  node.parent.callee === node &&
  !node.parent.optional;

const isKnownRuntimeReference = (node: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (!isNodeOfType(node, "Identifier")) return true;
  const reference = scopes.referenceFor(node);
  if (!reference || isTypeScriptTypePosition(node)) return true;
  const binding = reference.resolvedSymbol;
  if (binding) {
    // Ambient declarations and erased types do not own the emitted value.
    return (
      !isErasedTypeScriptBinding(binding) &&
      !isNodeOfType(binding.declarationNode, "TSDeclareFunction")
    );
  }
  if (reference.flag !== "read") return false;
  const parent = node.parent;
  if (node.name === "AbortController" || node.name === "Promise")
    return isNodeOfType(parent, "NewExpression") && parent.callee === node;
  if (node.name === "queueMicrotask") return isDirectCall(node);
  if (node.name === "document") {
    return (
      isNodeOfType(parent, "MemberExpression") &&
      parent.object === node &&
      !parent.computed &&
      !parent.optional &&
      isNodeOfType(parent.property, "Identifier") &&
      parent.property.name === "getElementById" &&
      isDirectCall(parent)
    );
  }
  const invocation =
    node.name === "window" && isNodeOfType(parent, "MemberExpression") && parent.object === node
      ? parent.parent
      : parent;
  return (
    isNodeOfType(invocation, "CallExpression") &&
    (invocation.callee === node || invocation.callee === parent) &&
    getClosedGlobalTimerCall(invocation, scopes) !== null
  );
};

// Selected modules may use the native scheduler and React but cannot acquire
// an opaque receiver, pass browser globals around or patch a shared object.
const hasClosedRuntimeReferences = (program: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  if (hasUnsafeArrayIterationIntrinsics(program, scopes)) return false;
  let closed = true;
  walkAst(program, (node) => {
    if (!closed) return false;
    if (
      isNodeOfType(node, "ImportDeclaration") &&
      !isTypeOnlyImport(node) &&
      typeof node.source.value === "string" &&
      stockImports.has(node.source.value)
    ) {
      const source = node.source.value;
      closed =
        node.specifiers.length > 0 &&
        node.specifiers.every((specifier) => {
          if (source === "react-dom/client")
            return isNodeOfType(specifier, "ImportDefaultSpecifier");
          return (
            isNodeOfType(specifier, "ImportSpecifier") &&
            isNodeOfType(specifier.imported, "Identifier") &&
            (source === "react"
              ? reactHooks.has(specifier.imported.name)
              : specifier.imported.name === "flushSync")
          );
        });
    }
    if (isNodeOfType(node, "MemberExpression"))
      closed &&=
        !node.computed &&
        !node.optional &&
        !isWithinAssignmentTarget(node) &&
        isNodeOfType(node.property, "Identifier") &&
        safeMembers.has(node.property.name);
    if (isNodeOfType(node, "Property")) {
      const key = getStaticPropertyKeyName(node);
      closed &&=
        !node.computed && node.kind === "init" && key !== null && !reflectiveBindings.has(key);
    }
    if (isNodeOfType(node, "JSXOpeningElement"))
      closed &&=
        isNodeOfType(node.name, "JSXIdentifier") &&
        (safeHostTags.has(node.name.name) ||
          (/^[A-Z]/u.test(node.name.name) && scopes.symbolFor(node.name) !== null)) &&
        node.attributes.every(
          (attribute) =>
            isNodeOfType(attribute, "JSXAttribute") &&
            isNodeOfType(attribute.name, "JSXIdentifier") &&
            !/^(?:on|ref$|dangerouslySetInnerHTML$)/iu.test(attribute.name.name),
        );
    if (
      isNodeOfType(node, "WithStatement") ||
      isNodeOfType(node, "MetaProperty") ||
      isNodeOfType(node, "ImportExpression") ||
      isNodeOfType(node, "ThisExpression") ||
      isNodeOfType(node, "ClassDeclaration") ||
      isNodeOfType(node, "ClassExpression") ||
      isNodeOfType(node, "TSEnumDeclaration") ||
      isNodeOfType(node, "TSExportAssignment") ||
      (isNodeOfType(node, "TSImportEqualsDeclaration") && node.importKind !== "type") ||
      (isNodeOfType(node, "TSModuleDeclaration") && !isErasedTypeScriptNamespace(node))
    ) {
      closed = false;
    }
    closed &&= isKnownRuntimeReference(node, scopes);
  });
  return closed;
};

export const hasClosedNativeTimerWaitProject = (context: RuleContext): boolean => {
  if (getReactDoctorStringSetting(context.settings, "nativeTimerWaitProjectScope") !== "full")
    return false;
  const cached = projectProofByContext.get(context);
  if (cached !== undefined) return cached;
  const projectRoot = getReactDoctorStringSetting(context.settings, "rootDirectory");
  const source = context.getSourceText?.();
  const program = context.scopes.rootScope.node;
  if (
    !projectRoot ||
    !path.isAbsolute(projectRoot) ||
    !context.filename ||
    !source ||
    !isNodeOfType(program, "Program")
  )
    return false;
  const filename = path.resolve(projectRoot, context.filename);
  if (!isPathInside(filename, projectRoot)) return false;
  const qualified =
    readVerifiedStockViteBrowserProject({
      projectRoot,
      filename,
      program,
      scopes: context.scopes,
      inspectProject: ({ appEntry, closure, index, readSource }) => {
        if (
          readSource(filename) !== source ||
          [...closure.externalRuntimeSources].some((name) => !stockImports.has(name))
        )
          return null;
        const sources = [filename, appEntry];
        for (const file of closure.reachable) {
          const module = index.modulesByFilePath.get(file);
          if (!module) {
            if (!file.endsWith(".css")) return null;
            continue;
          }
          if (!hasClosedRuntimeReferences(module.programNode, module.scopes)) return null;
          sources.push(file);
        }
        return [...new Set(sources)];
      },
    }) !== null;
  projectProofByContext.set(context, qualified);
  return qualified;
};
