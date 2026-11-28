import * as path from "node:path";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { findEnclosingFunction } from "./find-enclosing-function.js";
import {
  getReactDoctorArraySetting,
  getReactDoctorStringSetting,
} from "./get-react-doctor-setting.js";
import { getFunctionBindingSymbols } from "./get-function-binding-symbols.js";
import { findExportedValue } from "./find-exported-value.js";
import { hasCompleteSymbolReferences } from "./has-complete-symbol-references.js";
import { isFunctionLike } from "./is-function-like.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPathInside } from "./is-path-inside.js";
import { isWithinAssignmentTarget } from "./is-within-assignment-target.js";
import type { RuleContext } from "./rule-context.js";
import { walkAst } from "./walk-ast.js";

const getStaticMemberName = (node: EsTreeNodeOfType<"MemberExpression">): string | null =>
  !node.computed && !node.optional && isNodeOfType(node.property, "Identifier")
    ? node.property.name
    : null;

const isOtherPropRead = (reference: EsTreeNode, selectedPath: ReadonlyArray<string>): boolean => {
  let current = reference;
  for (const selectedProperty of selectedPath) {
    const next = current.parent;
    if (!isNodeOfType(next, "MemberExpression") || next.object !== current) return false;
    const property = getStaticMemberName(next);
    if (property === null) return false;
    if (property !== selectedProperty) return !isWithinAssignmentTarget(next);
    current = next;
  }
  return false;
};

export const isConfiguredFixedIndexKeyList = (
  receiver: EsTreeNodeOfType<"MemberExpression">,
  call: EsTreeNodeOfType<"CallExpression">,
  context: RuleContext,
): boolean => {
  const entries = getReactDoctorArraySetting(context.settings, "fixedIndexKeyLists");
  if (entries.length === 0) return false;
  const rootDirectory = getReactDoctorStringSetting(context.settings, "rootDirectory");
  const filename = context.filename;
  if (!rootDirectory || !filename || !path.isAbsolute(rootDirectory) || !path.isAbsolute(filename))
    return false;
  if (!isPathInside(filename, rootDirectory)) return false;
  const relativeFile = path.relative(rootDirectory, filename).split(path.sep).join("/");

  const propPath: string[] = [];
  let root: EsTreeNode = receiver;
  while (isNodeOfType(root, "MemberExpression")) {
    const property = getStaticMemberName(root);
    if (property === null) return false;
    propPath.unshift(property);
    root = root.object;
  }
  if (!isNodeOfType(root, "Identifier")) return false;

  const owner = findEnclosingFunction(call);
  if (
    !isFunctionLike(owner) ||
    owner.async ||
    owner.generator ||
    owner.params[0]?.type !== "Identifier"
  )
    return false;

  const scopes = context.scopes;
  const program = scopes.rootScope.node;
  if (!isNodeOfType(program, "Program") || program.sourceType !== "module") return false;
  const component = getFunctionBindingSymbols(owner, scopes).find(
    (binding) => binding.scope === scopes.rootScope,
  );
  const props = scopes.symbolFor(root);
  if (!component || !props || props.bindingIdentifier !== owner.params[0]) return false;
  if (
    !entries.some((entry) => {
      if (
        typeof entry !== "object" ||
        entry === null ||
        !("file" in entry) ||
        entry.file !== relativeFile ||
        !("propPath" in entry) ||
        !("componentExport" in entry) ||
        typeof entry.componentExport !== "string"
      )
        return false;
      const configuredPath = entry.propPath;
      return (
        Array.isArray(configuredPath) &&
        configuredPath.length === propPath.length &&
        propPath.every((property, index) => configuredPath[index] === property) &&
        findExportedValue(program, entry.componentExport) === owner
      );
    })
  )
    return false;

  if (
    !hasCompleteSymbolReferences(component, program, scopes) ||
    !hasCompleteSymbolReferences(props, program, scopes)
  )
    return false;
  if (
    !component.references.every(({ identifier, flag }) => {
      const parent = identifier.parent;
      return (
        flag === "read" &&
        (isNodeOfType(parent, "ExportDefaultDeclaration") ||
          isNodeOfType(parent, "ExportSpecifier") ||
          ((isNodeOfType(parent, "JSXOpeningElement") ||
            isNodeOfType(parent, "JSXClosingElement")) &&
            parent.name === identifier))
      );
    })
  )
    return false;

  let exposesArguments = false;
  walkAst(owner, (node) => {
    if (
      isNodeOfType(node, "Identifier") &&
      node.name === "arguments" &&
      scopes.isGlobalReference(node)
    )
      exposesArguments = true;
    return !exposesArguments;
  });
  return (
    !exposesArguments &&
    props.references.every(
      ({ identifier, flag }) =>
        flag === "read" && (identifier === root || isOtherPropRead(identifier, propPath)),
    )
  );
};
