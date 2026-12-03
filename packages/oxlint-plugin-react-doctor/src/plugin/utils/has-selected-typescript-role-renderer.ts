import { hash } from "node:crypto";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";
import { analyzeScopes } from "../semantic/scope-analysis.js";
import { HTML_TAGS } from "../constants/html-tags.js";
import {
  buildSourceProjectIndex,
  readSelectedTypedSourceClosure,
  type SourceProjectModule,
  type SourceProjectTypedEdgeReader,
} from "./build-source-project-index.js";
import {
  recordContentProbe,
  recordDirectoryProbe,
  recordExistenceProbe,
  recordRealpathProbe,
} from "./cross-file-probe-recorder.js";
import type { EsTreeNode } from "./es-tree-node.js";
import { getImportDeclarationForSymbol } from "./get-import-declaration-for-symbol.js";
import { getImportedName } from "./get-imported-name.js";
import { getStaticPropertyKeyName } from "./get-static-property-key-name.js";
import { hasClosedStockReactObjectReferences } from "./has-closed-stock-react-object-references.js";
import { hasJsxRuntimePragma } from "./has-jsx-runtime-pragma.js";
import {
  findNearestPackageDirectory,
  readPackageManifest,
} from "./read-nearest-package-manifest.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { isPathInside } from "./is-path-inside.js";
import { isTypeOnlyImport } from "./is-type-only-import.js";
import { parseSourceText } from "./parse-source-file.js";
import { stripParenExpression } from "./strip-paren-expression.js";
import { walkAst } from "./walk-ast.js";

const LOCKED_PROVIDERS = {
  react: {
    version: "18.3.1",
    integrity:
      "sha512-wS+hAgJShR0KhEvPJArfuPVN1+Hz1t0Y6n5jLrGQbkb4urgPE/0Rve+1kMB1v/oWgHgm4WIcV+i7F2pTVj+2iQ==",
  },
  "react-dom": {
    version: "18.3.1",
    integrity:
      "sha512-5m4nQKp+rZRb09LNH59GM4BxTh9251/ylbKIbpe7TpGxfJ+9kv6BLkLBXIjjspbgbnIBNqlI23tRnTWT0snUIw==",
  },
  scheduler: {
    version: "0.23.2",
    integrity:
      "sha512-UOShsPwz7NrMUqhR6t0hWjFduvOzbtv7toDH1/hIrfRNIDBnnBWd0CwJTGvTpngVlmwGCdP9/Zl/tVrDqcuYzQ==",
  },
  typescript: {
    version: "5.9.3",
    integrity:
      "sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==",
  },
} as const;

const SERVER_MEMBERS = {
  "package.json": "d2f29e31bd48b833e48cd7bbf41f192e8ee4ff8da249fdbe10d4ac4114b8b12e",
  "server.node.js": "a0f7a56527b73f95ac283578815fad4a4e5e849f451267fb7a0d7b347453727c",
  "cjs/react-dom-server-legacy.node.development.js":
    "a1ece181be0c98e5449cfd6c89f27f4d0b8ace7745566fb09ece37d79f1084d4",
  "cjs/react-dom-server-legacy.node.production.min.js":
    "570b36574af19640e243c8296257f3bad0fb41d84cc7f273bf752ccdf86b5b60",
  "cjs/react-dom-server.node.development.js":
    "6979be97ff88b4959a02c7af65a83f37084e1dd91cb59f95d9a6e8c3e039fbb6",
  "cjs/react-dom-server.node.production.min.js":
    "967e9ceae29baf904e504b102061ca072015678e4e07121f212d5da23a1400af",
} as const;

const stat = (name: string) => {
  recordExistenceProbe(name);
  return fs.lstatSync(name, { throwIfNoEntry: false });
};

const readPhysicalFile = (filename: string, limit: number): Buffer | null => {
  recordRealpathProbe(filename);
  const file = stat(filename);
  if (!file?.isFile() || file.size > limit || fs.realpathSync(filename) !== filename) return null;
  recordContentProbe(filename);
  return fs.readFileSync(filename);
};

const hasStockRoleLock = (root: string): boolean => {
  const lockFile = readPhysicalFile(path.join(root, "package-lock.json"), 65_536);
  if (!lockFile) return false;
  const lock = JSON.parse(lockFile.toString("utf8"));
  if (lock?.lockfileVersion !== 3 || !lock.packages) return false;
  const rootPackage = lock.packages[""];
  const manifest = readPackageManifest(root);
  if (
    manifest?.dependencies?.react !== LOCKED_PROVIDERS.react.version ||
    manifest?.dependencies?.["react-dom"] !== LOCKED_PROVIDERS["react-dom"].version ||
    rootPackage?.dependencies?.react !== LOCKED_PROVIDERS.react.version ||
    rootPackage?.dependencies?.["react-dom"] !== LOCKED_PROVIDERS["react-dom"].version ||
    rootPackage?.devDependencies?.typescript !== LOCKED_PROVIDERS.typescript.version
  )
    return false;
  return Object.entries(LOCKED_PROVIDERS).every(([name, expected]) => {
    const release = lock.packages["node_modules/" + name];
    return (
      !Object.keys(lock.packages).some((location) => location.endsWith("/node_modules/" + name)) &&
      release?.version === expected.version &&
      release.integrity === expected.integrity &&
      release.resolved === `https://registry.npmjs.org/${name}/-/${name}-${expected.version}.tgz` &&
      release.link === undefined
    );
  });
};

const hasStockServerRenderer = (
  root: string,
  entry: string,
  importers: readonly string[],
): boolean => {
  const resolve = createRequire(entry).resolve;
  const directory = path.join(root, "node_modules", "react-dom");
  const serverEntrypoint = path.join(directory, "server.node.js");
  if (
    resolve("react-dom/server") !== serverEntrypoint ||
    importers.some(
      (filename) =>
        resolve("react/jsx-runtime") !== createRequire(filename).resolve("react/jsx-runtime"),
    ) ||
    resolve("react") !== createRequire(serverEntrypoint).resolve("react")
  ) {
    return false;
  }
  recordDirectoryProbe(path.join(directory, "cjs"));
  return (
    !stat(path.join(directory, "cjs", "package.json")) &&
    Object.entries(SERVER_MEMBERS).every(([relative, digest]) => {
      const bytes = readPhysicalFile(path.join(directory, relative), 1_048_576);
      return bytes !== null && hash("sha256", bytes) === digest;
    })
  );
};

const isErasedStatement = (node: EsTreeNode): boolean =>
  isNodeOfType(node, "TSInterfaceDeclaration") ||
  isNodeOfType(node, "TSTypeAliasDeclaration") ||
  (isNodeOfType(node, "ImportDeclaration") && isTypeOnlyImport(node)) ||
  ((isNodeOfType(node, "ExportNamedDeclaration") || isNodeOfType(node, "ExportAllDeclaration")) &&
    node.exportKind === "type");

const hasInertJsx = (node: EsTreeNode, module: SourceProjectModule): boolean => {
  let closed = true;
  walkAst(node, (child) => {
    if (!closed) return false;
    if (isNodeOfType(child, "TSAsExpression")) {
      closed = hasInertJsx(child.expression, module);
      return false;
    }
    if (isNodeOfType(child, "Identifier")) {
      closed = child.name === "undefined" && module.scopes.isGlobalReference(child);
      return;
    }
    if (isNodeOfType(child, "Property")) {
      const key = getStaticPropertyKeyName(child);
      closed =
        !child.computed &&
        !child.method &&
        child.kind === "init" &&
        Boolean(key) &&
        key !== "__proto__" &&
        hasInertJsx(child.value, module);
      return false;
    }
    if (isNodeOfType(child, "JSXSpreadAttribute") || isNodeOfType(child, "SpreadElement")) {
      const value = stripParenExpression(child.argument);
      closed = isNodeOfType(value, "ObjectExpression") && hasInertJsx(value, module);
      return false;
    }
    if (isNodeOfType(child, "JSXOpeningElement") || isNodeOfType(child, "JSXClosingElement")) {
      closed = isNodeOfType(child.name, "JSXIdentifier") && HTML_TAGS.has(child.name.name);
      if (isNodeOfType(child, "JSXOpeningElement")) {
        closed &&= child.attributes.every(
          (attribute) =>
            !isNodeOfType(attribute, "JSXAttribute") ||
            (isNodeOfType(attribute.name, "JSXIdentifier") && attribute.name.name !== "ref"),
        );
      }
      return;
    }
    closed =
      isNodeOfType(child, "JSXElement") ||
      isNodeOfType(child, "JSXFragment") ||
      isNodeOfType(child, "JSXOpeningFragment") ||
      isNodeOfType(child, "JSXClosingFragment") ||
      isNodeOfType(child, "JSXAttribute") ||
      isNodeOfType(child, "JSXIdentifier") ||
      isNodeOfType(child, "JSXText") ||
      isNodeOfType(child, "JSXExpressionContainer") ||
      isNodeOfType(child, "ObjectExpression") ||
      isNodeOfType(child, "Literal");
  });
  return closed;
};

const readInertComponent = (module: SourceProjectModule): string | null => {
  const emitted = module.programNode.body.filter((node) => !isErasedStatement(node));
  if (emitted.length !== 1) return null;
  const [statement] = emitted;
  if (
    !isNodeOfType(statement, "ExportNamedDeclaration") ||
    statement.source ||
    !isNodeOfType(statement.declaration, "VariableDeclaration") ||
    statement.declaration.kind !== "const" ||
    statement.declaration.declarations.length !== 1
  )
    return null;
  const [declaration] = statement.declaration.declarations;
  const value = declaration.init;
  return isNodeOfType(declaration.id, "Identifier") &&
    isNodeOfType(value, "ArrowFunctionExpression") &&
    !value.async &&
    value.params.length === 0 &&
    isNodeOfType(stripParenExpression(value.body), "JSXElement") &&
    hasInertJsx(stripParenExpression(value.body), module)
    ? declaration.id.name
    : null;
};

const readEmittedTargets =
  (sourceDirectory: string, root: string): SourceProjectTypedEdgeReader =>
  (issuer, node, request) => {
    if (!request) return null;
    if (!isNodeOfType(node, "ImportDeclaration")) return { kind: "opaque" };
    if (request === "react-dom/server") return { kind: "external" };
    if (!/^\.\.?\/(?:[\w-]+\/)*[\w-]+\.js$/u.test(request)) return { kind: "opaque" };
    const filename = path.resolve(path.dirname(issuer.filePath), request);
    const stem = filename.slice(0, -3);
    if (!isPathInside(filename, sourceDirectory)) return { kind: "opaque" };
    const sources = [stem + ".tsx", stem + ".ts"].filter((source) => stat(source) !== undefined);
    return sources.length === 1 && findNearestPackageDirectory(sources[0]) === root
      ? { kind: "file", filename: sources[0] }
      : { kind: "opaque" };
  };

export const hasSelectedTypeScriptRoleRenderer = (
  root: string,
  filename: string,
  installedRoot = root,
): boolean => {
  try {
    const sourceDirectory = path.join(root, "src");
    const entry = path.join(sourceDirectory, "main.tsx");
    if (
      !hasStockRoleLock(root) ||
      !isPathInside(filename, sourceDirectory) ||
      filename === entry ||
      stat(path.join(sourceDirectory, "main.ts")) !== undefined ||
      findNearestPackageDirectory(entry) !== root
    ) {
      return false;
    }
    const readSource = (source: string) =>
      readPhysicalFile(source, 65_536)?.toString("utf8") ?? null;
    const entryText = readSource(entry);
    if (entryText === null) return false;
    const entryProgram = parseSourceText({ filename: entry, sourceText: entryText });
    if (!isNodeOfType(entryProgram, "Program")) return false;
    const entryScopes = analyzeScopes(entryProgram);
    const index = buildSourceProjectIndex({
      rootDirectory: sourceDirectory,
      currentFilePath: entry,
      currentProgramNode: entryProgram,
      currentScopes: entryScopes,
      currentSourceText: entryText,
      bounds: { maximumFiles: 32, maximumEntries: 192, maximumDepth: 6, maximumBytes: 524_288 },
      includeTestlikeSources: true,
      readTypedRuntimeEdge: readEmittedTargets(sourceDirectory, root),
      readEmittedSource: readSource,
    });
    if (!index) return false;
    const closure = readSelectedTypedSourceClosure(index, [entry]);
    if (
      !closure?.reachable.has(filename) ||
      closure.opaqueIssuers.size ||
      closure.externalRuntimeSources.size !== 1 ||
      !closure.externalRuntimeSources.has("react-dom/server")
    ) {
      return false;
    }
    const componentNames = new Map<string, string>();
    for (const source of closure.reachable) {
      const module = index.modulesByFilePath.get(source);
      if (
        !module?.sourceText ||
        findNearestPackageDirectory(source) !== root ||
        hasJsxRuntimePragma({
          program: module.programNode,
          filename: source,
          sourceText: module.sourceText,
        }) ||
        !hasClosedStockReactObjectReferences(module.programNode, module.scopes)
      ) {
        return false;
      }
      if (source !== entry) {
        const name = readInertComponent(module);
        if (!name) return false;
        componentNames.set(source, name);
      }
    }
    const app = index.modulesByFilePath.get(entry);
    if (!app) return false;
    const entryStatements = app.programNode.body.filter((node) => !isErasedStatement(node));
    const runtime = entryStatements.filter((node) => !isNodeOfType(node, "ImportDeclaration"));
    if (runtime.length !== 1 || !isNodeOfType(runtime[0], "ExpressionStatement")) return false;
    const log = runtime[0].expression;
    if (
      !isNodeOfType(log, "CallExpression") ||
      log.optional ||
      log.arguments.length !== 1 ||
      !isNodeOfType(log.callee, "MemberExpression") ||
      log.callee.computed ||
      log.callee.optional ||
      !isNodeOfType(log.callee.object, "Identifier") ||
      log.callee.object.name !== "console" ||
      !app.scopes.isGlobalReference(log.callee.object) ||
      !isNodeOfType(log.callee.property, "Identifier") ||
      log.callee.property.name !== "log"
    )
      return false;
    const [render] = log.arguments;
    if (
      !isNodeOfType(render, "CallExpression") ||
      render.optional ||
      !isNodeOfType(render.callee, "Identifier") ||
      render.arguments.length !== 1
    )
      return false;
    const renderBinding = app.scopes.symbolFor(render.callee);
    if (
      !renderBinding ||
      !isNodeOfType(renderBinding.declarationNode, "ImportSpecifier") ||
      getImportedName(renderBinding.declarationNode) !== "renderToStaticMarkup" ||
      getImportDeclarationForSymbol(renderBinding)?.source.value !== "react-dom/server"
    )
      return false;
    const [jsx] = render.arguments;
    if (
      !isNodeOfType(jsx, "JSXElement") ||
      !isNodeOfType(jsx.openingElement.name, "JSXIdentifier") ||
      jsx.openingElement.name.name !== "main" ||
      jsx.openingElement.attributes.length
    )
      return false;
    const rendered = new Set<string>();
    for (const child of jsx.children) {
      if (isNodeOfType(child, "JSXText") && !child.value.trim()) continue;
      if (
        !isNodeOfType(child, "JSXElement") ||
        !child.openingElement.selfClosing ||
        child.openingElement.attributes.length ||
        !isNodeOfType(child.openingElement.name, "JSXIdentifier")
      )
        return false;
      const binding = app.scopes.symbolFor(child.openingElement.name);
      if (!binding || !isNodeOfType(binding.declarationNode, "ImportSpecifier")) return false;
      const declaration = getImportDeclarationForSymbol(binding);
      const member = declaration && index.resolvedSourcePathByNode.get(declaration);
      if (!member || componentNames.get(member) !== getImportedName(binding.declarationNode))
        return false;
      rendered.add(member);
    }
    return (
      rendered.has(filename) &&
      hasStockServerRenderer(
        installedRoot,
        path.join(installedRoot, path.relative(root, entry)),
        [...closure.reachable].map((source) =>
          path.join(installedRoot, path.relative(root, source)),
        ),
      )
    );
  } catch {
    return false;
  }
};
