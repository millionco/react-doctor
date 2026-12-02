export const mayUseDeferredDocumentListener = (source: string): boolean =>
  source.includes("import") &&
  ((source.includes("setTimeout") && source.includes("addEventListener")) || source.includes("\\"));
