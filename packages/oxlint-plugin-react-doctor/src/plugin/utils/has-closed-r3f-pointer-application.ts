import * as fs from "node:fs";
import * as path from "node:path";
import { defaultTreeAdapter, parse } from "parse5";
import { analyzePointerBucketExpression } from "../rules/r3f/utils/analyze-pointer-bucket-expression.js";
import { analyzeScopes, type ScopeAnalysis } from "../semantic/scope-analysis.js";
import type { SourceProjectIndex, SourceProjectModule } from "./build-source-project-index.js";
import { recordContentProbe } from "./cross-file-probe-recorder.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { EsTreeNodeOfType } from "./es-tree-node-of-type.js";
import { getImportDeclarationForSymbol } from "./get-import-declaration-for-symbol.js";
import { getImportedName } from "./get-imported-name.js";
import { getNodeEndIndex } from "./get-node-end-index.js";
import { getNodeStartIndex } from "./get-node-start-index.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isTypeOnlyImport } from "./is-type-only-import.js";
import { parseSourceText } from "./parse-source-file.js";
import { stripParenExpression } from "./strip-paren-expression.js";

interface ClosedR3fPointerApplicationInput {
  readonly index: SourceProjectIndex;
  readonly entry: string;
  readonly html: string;
  readonly scene: string;
  readonly reachable: ReadonlySet<string>;
}

const isErasedStatement = (statement: EsTreeNode): boolean =>
  isNodeOfType(statement, "TSTypeAliasDeclaration") ||
  isNodeOfType(statement, "TSInterfaceDeclaration") ||
  ((isNodeOfType(statement, "ExportNamedDeclaration") ||
    isNodeOfType(statement, "ExportAllDeclaration")) &&
    statement.exportKind === "type") ||
  (isNodeOfType(statement, "ImportDeclaration") && isTypeOnlyImport(statement));

const runtimeStatements = (module: SourceProjectModule) =>
  module.programNode.body.filter((statement) => !isErasedStatement(statement));

const readNamedImport = (reference: EsTreeNode, scopes: ScopeAnalysis) => {
  const binding = scopes.symbolFor(reference);
  if (
    !binding ||
    !isNodeOfType(binding.declarationNode, "ImportSpecifier") ||
    binding.declarationNode.importKind === "type"
  )
    return null;
  const declaration = getImportDeclarationForSymbol(binding);
  const exportedName = getImportedName(binding.declarationNode);
  return declaration && declaration.importKind !== "type" && exportedName
    ? { declaration, exportedName }
    : null;
};

const readDirectCall = (expression: EsTreeNode | null | undefined, argumentCount: number) => {
  const call = expression && stripParenExpression(expression);
  return isNodeOfType(call, "CallExpression") &&
    !call.optional &&
    call.arguments.length === argumentCount
    ? call
    : null;
};

const readDirectMember = (expression: EsTreeNode, name: string) => {
  const member = stripParenExpression(expression);
  return isNodeOfType(member, "MemberExpression") &&
    !member.computed &&
    !member.optional &&
    isNodeOfType(member.property, "Identifier") &&
    member.property.name === name
    ? member
    : null;
};

const readJsxAttribute = (attribute: EsTreeNode | undefined, name: string) =>
  isNodeOfType(attribute, "JSXAttribute") &&
  isNodeOfType(attribute.name, "JSXIdentifier") &&
  attribute.name.name === name
    ? attribute.value
    : null;

const readStaticTriplet = (value: EsTreeNode): boolean =>
  isNodeOfType(value, "ArrayExpression") &&
  value.elements.length === 3 &&
  value.elements.every(
    (item) =>
      isNodeOfType(item, "Literal") &&
      typeof item.value === "number" &&
      Number.isFinite(item.value),
  );

const withoutErasedJsxText = (children: EsTreeNodeOfType<"JSXElement">["children"]) =>
  children.filter(
    (child) =>
      !isNodeOfType(child, "JSXText") ||
      !/[\r\n]/u.test(child.value) ||
      /[^ \t\r\n]/u.test(child.value),
  );

const hasStaticCanvasProps = (
  attributes: EsTreeNodeOfType<"JSXOpeningElement">["attributes"],
): boolean => {
  if (!attributes.length) return true;
  if (attributes.length !== 1) return false;
  const camera = readJsxAttribute(attributes[0], "camera");
  if (
    !isNodeOfType(camera, "JSXExpressionContainer") ||
    !isNodeOfType(camera.expression, "ObjectExpression") ||
    camera.expression.properties.length !== 1
  )
    return false;
  const [position] = camera.expression.properties;
  return (
    isNodeOfType(position, "Property") &&
    !position.computed &&
    !position.method &&
    position.kind === "init" &&
    getStaticPropertyKeyName(position) === "position" &&
    readStaticTriplet(position.value)
  );
};

const isInertBoxStyle = (style: string): boolean =>
  style.split(";").every((declaration) => {
    const value = declaration.trim();
    return !value || /^(?:width|height)\s*:\s*\d{1,5}px$/u.test(value);
  });

const hasClosedPointerHtml = (
  filename: string,
  entryFilename: string,
  mountId: string,
): boolean => {
  recordContentProbe(filename);
  const document = parse(fs.readFileSync(filename, "utf8"));
  const moduleSource =
    "/" + path.relative(path.dirname(filename), entryFilename).replaceAll("\\", "/");
  const pending: Array<
    typeof document | ReturnType<typeof defaultTreeAdapter.getChildNodes>[number]
  > = [document];
  let mounts = 0;
  let modules = 0;
  for (const node of pending) {
    if (defaultTreeAdapter.isElementNode(node)) {
      const { tagName, attrs } = node;
      if (tagName === "script") {
        if (
          ++modules > 1 ||
          attrs.length !== 2 ||
          !attrs.some(({ name, value }) => name === "type" && value === "module") ||
          !attrs.some(({ name, value }) => name === "src" && value === moduleSource) ||
          node.childNodes.some(
            (child) => !defaultTreeAdapter.isTextNode(child) || child.value.trim(),
          )
        )
          return false;
      } else if (tagName === "div" || tagName === "output") {
        for (const { name, value } of attrs) {
          if (name === "id" && /^[A-Za-z][\w-]*$/u.test(value)) {
            if (value === mountId && (tagName !== "div" || ++mounts !== 1)) return false;
          } else if (!(tagName === "div" && name === "style" && isInertBoxStyle(value)))
            return false;
        }
      } else if (!["html", "head", "body"].includes(tagName) || attrs.length) return false;
    }
    if ("childNodes" in node) pending.push(...node.childNodes);
  }
  return mounts === 1 && modules === 1;
};

const readEntry = (module: SourceProjectModule, input: ClosedR3fPointerApplicationInput) => {
  const statements = runtimeStatements(module);
  const finalStatement = statements.at(-1);
  if (!isNodeOfType(finalStatement, "ExpressionStatement")) return null;
  const render = readDirectCall(finalStatement.expression, 1);
  const renderMember = render && readDirectMember(render.callee, "render");
  const rootCall = renderMember && readDirectCall(renderMember.object, 1);
  const rootImport = rootCall && readNamedImport(rootCall.callee, module.scopes);
  if (
    rootImport?.declaration.source.value !== "react-dom/client" ||
    rootImport.exportedName !== "createRoot"
  )
    return null;
  const readMount = readDirectCall(rootCall?.arguments[0], 1);
  const mountMember = readMount && readDirectMember(readMount.callee, "getElementById");
  const mountId = readMount?.arguments[0];
  if (
    !isNodeOfType(mountMember?.object, "Identifier") ||
    mountMember.object.name !== "document" ||
    !module.scopes.isGlobalReference(mountMember.object) ||
    !isNodeOfType(mountId, "Literal") ||
    typeof mountId.value !== "string" ||
    !hasClosedPointerHtml(input.html, input.entry, mountId.value)
  )
    return null;

  const canvas = render?.arguments[0];
  if (
    !isNodeOfType(canvas, "JSXElement") ||
    !hasStaticCanvasProps(canvas.openingElement.attributes)
  )
    return null;
  const canvasImport = readNamedImport(canvas.openingElement.name, module.scopes);
  if (
    canvasImport?.declaration.source.value !== "@react-three/fiber" ||
    canvasImport.exportedName !== "Canvas"
  )
    return null;
  const children = withoutErasedJsxText(canvas.children);
  const [scene] = children;
  if (
    children.length !== 1 ||
    !isNodeOfType(scene, "JSXElement") ||
    !scene.openingElement.selfClosing ||
    scene.openingElement.attributes.length !== 0
  )
    return null;
  const sceneImport = readNamedImport(scene.openingElement.name, module.scopes);
  if (
    !sceneImport ||
    input.index.resolvedSourcePathByNode.get(sceneImport.declaration) !== input.scene
  )
    return null;

  const expected = new Set([
    rootImport.declaration,
    canvasImport.declaration,
    sceneImport.declaration,
  ]);
  for (const statement of statements.slice(0, -1)) {
    if (!isNodeOfType(statement, "ImportDeclaration")) return null;
    if (expected.has(statement) && statement.specifiers.length === 1) continue;
    const target = input.index.resolvedSourcePathByNode.get(statement);
    const module = target && input.index.modulesByFilePath.get(target);
    if (statement.specifiers.length || !module || runtimeStatements(module).length) return null;
  }
  return sceneImport.exportedName;
};

const isStaticMeshChild = (node: EsTreeNode): boolean => {
  if (!isNodeOfType(node, "JSXElement")) return false;
  const { name, attributes, selfClosing } = node.openingElement;
  if (!isNodeOfType(name, "JSXIdentifier") || !selfClosing || attributes.length !== 1) return false;
  if (name.name === "boxGeometry") {
    const args = readJsxAttribute(attributes[0], "args");
    return isNodeOfType(args, "JSXExpressionContainer") && readStaticTriplet(args.expression);
  }
  if (name.name !== "meshBasicMaterial") return false;
  const color = readJsxAttribute(attributes[0], "color");
  return isNodeOfType(color, "Literal") && typeof color.value === "string";
};

const isSameBinding = (
  reference: EsTreeNode,
  declaration: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  const binding = scopes.symbolFor(declaration);
  return binding !== null && scopes.symbolFor(reference) === binding;
};

const readClosedBucketCall = (
  callback: EsTreeNode,
  setter: EsTreeNode,
  scopes: ScopeAnalysis,
): EsTreeNodeOfType<"CallExpression"> | null => {
  if (
    !isNodeOfType(callback, "ArrowFunctionExpression") ||
    callback.async ||
    callback.params.length !== 1 ||
    !isNodeOfType(callback.params[0], "Identifier") ||
    !isNodeOfType(callback.body, "BlockStatement") ||
    callback.body.body.length !== 2
  )
    return null;
  const [helperDeclaration, statement] = callback.body.body;
  if (
    !isNodeOfType(helperDeclaration, "VariableDeclaration") ||
    helperDeclaration.kind !== "const" ||
    helperDeclaration.declarations.length !== 1 ||
    !isNodeOfType(statement, "ExpressionStatement")
  )
    return null;
  const [helper] = helperDeclaration.declarations;
  if (
    !isNodeOfType(helper.id, "Identifier") ||
    !isNodeOfType(helper.init, "ArrowFunctionExpression") ||
    helper.init.async ||
    helper.init.params.length !== 0 ||
    isNodeOfType(helper.init.body, "BlockStatement")
  )
    return null;
  const setterCall = readDirectCall(statement.expression, 1);
  const helperCall = readDirectCall(setterCall?.arguments[0], 0);
  return setterCall &&
    helperCall &&
    isNodeOfType(setterCall.callee, "Identifier") &&
    isNodeOfType(helperCall.callee, "Identifier") &&
    isSameBinding(setterCall.callee, setter, scopes) &&
    isSameBinding(helperCall.callee, helper.id, scopes) &&
    analyzePointerBucketExpression(helper.init.body, callback, scopes, new Set()) === true
    ? setterCall
    : null;
};

const readClosedSceneCall = (
  module: SourceProjectModule,
  exportedName?: string,
): EsTreeNodeOfType<"CallExpression"> | null => {
  const statements = runtimeStatements(module);
  const exported = statements.at(-1);
  if (
    !isNodeOfType(exported, "ExportNamedDeclaration") ||
    !isNodeOfType(exported.declaration, "FunctionDeclaration")
  )
    return null;
  const component = exported.declaration;
  if (
    !component.id ||
    (exportedName !== undefined && component.id.name !== exportedName) ||
    component.async ||
    component.generator ||
    component.params.length ||
    !component.body ||
    component.body.body.length !== 2
  )
    return null;
  const [state, returned] = component.body.body;
  if (
    !isNodeOfType(state, "VariableDeclaration") ||
    state.kind !== "const" ||
    state.declarations.length !== 1 ||
    !isNodeOfType(returned, "ReturnStatement") ||
    !returned.argument
  )
    return null;
  const [tuple] = state.declarations;
  if (
    !isNodeOfType(tuple.id, "ArrayPattern") ||
    tuple.id.elements.length !== 2 ||
    !isNodeOfType(tuple.id.elements[0], "Identifier") ||
    !isNodeOfType(tuple.id.elements[1], "Identifier")
  )
    return null;
  const stateCall = readDirectCall(tuple.init, 1);
  const stateImport = stateCall && readNamedImport(stateCall.callee, module.scopes);
  const initialState = stateCall?.arguments[0];
  if (
    stateImport?.declaration.source.value !== "react" ||
    stateImport.exportedName !== "useState" ||
    !isNodeOfType(initialState, "Literal") ||
    typeof initialState.value !== "number"
  )
    return null;
  for (const statement of statements.slice(0, -1)) {
    if (
      !isNodeOfType(statement, "ImportDeclaration") ||
      (statement === stateImport.declaration
        ? statement.specifiers.length !== 1
        : statement.source.value !== "@react-three/fiber" || statement.specifiers.length !== 0)
    )
      return null;
  }

  const mesh = stripParenExpression(returned.argument);
  if (
    !isNodeOfType(mesh, "JSXElement") ||
    !isNodeOfType(mesh.openingElement.name, "JSXIdentifier") ||
    mesh.openingElement.name.name !== "mesh" ||
    mesh.openingElement.attributes.length !== 1 ||
    !withoutErasedJsxText(mesh.children).every(isStaticMeshChild)
  )
    return null;
  const pointer = readJsxAttribute(mesh.openingElement.attributes[0], "onPointerMove");
  return isNodeOfType(pointer, "JSXExpressionContainer")
    ? readClosedBucketCall(pointer.expression, tuple.id.elements[1], module.scopes)
    : null;
};

export const readClosedR3fPointerApplicationCall = (
  input: ClosedR3fPointerApplicationInput,
): EsTreeNodeOfType<"CallExpression"> | null => {
  if (input.index.htmlFilePaths.some((filename) => filename !== input.html)) return null;
  const entry = input.index.modulesByFilePath.get(input.entry);
  const scene = input.index.modulesByFilePath.get(input.scene);
  if (!entry || !scene) return null;
  const exportName = readEntry(entry, input);
  const setterCall = exportName && readClosedSceneCall(scene, exportName);
  if (!setterCall) return null;
  for (const filename of input.reachable) {
    if (filename === input.entry || filename === input.scene) continue;
    const module = input.index.modulesByFilePath.get(filename);
    if (!module || runtimeStatements(module).length) return null;
  }
  return setterCall;
};

export const matchesClosedR3fPointerSceneCall = (
  filename: string,
  sourceText: string,
  offset: number,
  length: number,
): boolean => {
  const programNode = parseSourceText({ filename, sourceText });
  if (!isNodeOfType(programNode, "Program")) return false;
  const call = readClosedSceneCall({
    filePath: filename,
    programNode,
    scopes: analyzeScopes(programNode),
  });
  if (!call) return false;
  const start = getNodeStartIndex(call);
  const end = getNodeEndIndex(call);
  return (
    start >= 0 &&
    end > start &&
    Buffer.byteLength(sourceText.slice(0, start)) === offset &&
    Buffer.byteLength(sourceText.slice(start, end)) === length
  );
};
