import { describe, expect, it } from "vite-plus/test";
import { analyzeScopes } from "../semantic/scope-analysis.js";
import { attachParentReferences } from "./attach-parent-references.js";
import { getStableLexicalBindingValue } from "./get-stable-lexical-binding-value.js";
import { isNodeOfType } from "./is-node-of-type.js";
import { parseSourceText } from "./parse-source-file.js";

describe("getStableLexicalBindingValue", () => {
  it.each([
    ["export function cleanup() {}", "FunctionDeclaration"],
    ["export function cleanup() { cleanup = replacement; }", null],
    ["export function cleanup() {} cleanup = replacement;", null],
  ])("checks the runtime declaration binding in %s", (sourceText, expectedType) => {
    const program = parseSourceText({ filename: "cleanup.ts", sourceText });
    if (!isNodeOfType(program, "Program")) throw new Error("invalid test source");
    attachParentReferences(program);
    const scopes = analyzeScopes(program);
    const binding = scopes.rootScope.symbolsByName.get("cleanup");
    if (!binding) throw new Error("missing cleanup binding");
    expect(getStableLexicalBindingValue(binding, scopes)?.type ?? null).toBe(expectedType);
  });
});
