import { hash } from "node:crypto";
import * as path from "node:path";

const REACT_RELEASE = {
  sha256: "d949f1c3687aedadcedac85261865f29b17cd273997e7f6b2bfc53b2f9d4c4dd",
  sri: "sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z",
};
const REACT_DOM_RELEASE = {
  sha256: "35f4f974f4b2bcd44da73963347f8952e341f83909e4498227d4e26b98f66f0d",
  sri: "sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1",
};
const MAX_HTML_BYTES = 16_384;
const pathComponent = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/u;

interface BrowserEntryRoles {
  readonly mountId: string;
  readonly entry: string;
  readonly react: string;
  readonly renderer: string;
  readonly reactFacade: string;
  readonly rendererFacade: string;
}

const toRelativeBrowserPath = (url: unknown, suffix: string): string | null => {
  if (typeof url !== "string" || !url.startsWith("./") || !url.endsWith(suffix)) return null;
  const relative = url.slice(2);
  return relative.split("/").every((part) => pathComponent.test(part)) ? relative : null;
};

// Recognize the supported native HTML bootstrap. Unknown scripts, extra
// attributes, import-map scopes, and transformed bootstraps keep diagnostics.
const HTML_ENTRY =
  /^\s*(?:<!doctype html>\s*)?<div id="([a-zA-Z][\w-]*)"><\/div>\s*<script src="([^"]+)" integrity="([^"]+)"><\/script>\s*<script src="([^"]+)" integrity="([^"]+)"><\/script>\s*<script type="importmap">([^<]+)<\/script>\s*<script type="module" src="([^"]+)"><\/script>\s*$/u;

export const readDelegatedIntervalBrowserRoles = (
  html: string | null | undefined,
): BrowserEntryRoles | null => {
  if (!html || html.length > MAX_HTML_BYTES) return null;
  const match = HTML_ENTRY.exec(html);
  if (!match) return null;
  const [, mountId, reactUrl, reactIntegrity, rendererUrl, rendererIntegrity, importMap, entryUrl] =
    match;
  if (reactIntegrity !== REACT_RELEASE.sri || rendererIntegrity !== REACT_DOM_RELEASE.sri)
    return null;
  try {
    const map = JSON.parse(importMap) as { imports?: Record<string, unknown> } | null;
    if (
      !map ||
      typeof map !== "object" ||
      Object.keys(map).length !== 1 ||
      !map.imports ||
      typeof map.imports !== "object" ||
      Object.keys(map.imports).length !== 2
    )
      return null;
    const react = toRelativeBrowserPath(reactUrl, ".js");
    const renderer = toRelativeBrowserPath(rendererUrl, ".js");
    const entry = toRelativeBrowserPath(entryUrl, ".mjs");
    const reactFacade = toRelativeBrowserPath(map.imports.react, ".mjs");
    const rendererFacade = toRelativeBrowserPath(map.imports["react-dom/client"], ".mjs");
    if (!react || !renderer || !entry || !reactFacade || !rendererFacade || entry.includes("/"))
      return null;
    if (new Set([react, renderer, entry, reactFacade, rendererFacade]).size !== 5) return null;
    return { mountId, entry, react, renderer, reactFacade, rendererFacade };
  } catch {
    return null;
  }
};

export const getDelegatedIntervalBrowserPaths = (
  roles: BrowserEntryRoles,
): ReadonlyArray<string> => [
  "index.html",
  roles.entry,
  roles.react,
  roles.renderer,
  roles.reactFacade,
  roles.rendererFacade,
];

const DIRECT_ENTRY =
  /^\s*import\s*\{\s*([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?\s*\}\s*from\s*"(\.\/[^"\n]+)"\s*;\s*const\s+([\w$]+)\s*=\s*([\w$]+)\s*\(\s*document\.getElementById\(\s*"([\w-]+)"\s*\)\s*\)\s*;\s*window\.addEventListener\(\s*"pagehide"\s*,\s*([\w$]+)\s*,\s*\{\s*once\s*:\s*true\s*\}\s*\)\s*;\s*$/u;
const REACT_FACADE =
  /^\s*export const\s*\{\s*Component\s*,\s*createElement\s*\}\s*=\s*globalThis\.React\s*;\s*$/u;
const RENDERER_FACADE =
  /^\s*export const\s*\{\s*createRoot\s*\}\s*=\s*globalThis\.ReactDOM\s*;\s*$/u;

export const readDelegatedIntervalBrowserEntry = (
  sourceBasename: string,
  selected: ReadonlyMap<string, string | null>,
): { readonly paths: ReadonlyArray<string>; readonly exportName: string } | null => {
  if (!pathComponent.test(sourceBasename) || !sourceBasename.endsWith(".jsx")) return null;
  const roles = readDelegatedIntervalBrowserRoles(selected.get("index.html"));
  if (!roles) return null;
  const entry = DIRECT_ENTRY.exec(selected.get(roles.entry) ?? "");
  if (!entry) return null;
  const [, exportName, importedBinding, source, disposer, activation, mountId, callback] = entry;
  if (
    source !== `./${sourceBasename}` ||
    activation !== (importedBinding ?? exportName) ||
    mountId !== roles.mountId ||
    disposer !== callback
  )
    return null;
  const react = selected.get(roles.react);
  const renderer = selected.get(roles.renderer);
  if (
    !react ||
    hash("sha256", react) !== REACT_RELEASE.sha256 ||
    !renderer ||
    hash("sha256", renderer) !== REACT_DOM_RELEASE.sha256 ||
    !REACT_FACADE.test(selected.get(roles.reactFacade) ?? "") ||
    !RENDERER_FACADE.test(selected.get(roles.rendererFacade) ?? "")
  )
    return null;
  const paths = getDelegatedIntervalBrowserPaths(roles);
  return new Set([...paths, sourceBasename]).size === paths.length + 1
    ? { paths, exportName }
    : null;
};

export const getAllowedDelegatedIntervalBrowserFiles = (
  sourceBasename: string,
  roles: ReadonlyArray<string>,
): ReadonlySet<string> => new Set([sourceBasename, ...roles, "package.json", ".gitignore"]);

export const toBrowserTreePath = (filename: string): string => filename.split(path.sep).join("/");
