import { resolveLang } from "../plugin/utils/resolve-lang.js";
import { parseSync } from "oxc-parser";
import type { ParserOptions } from "oxc-parser";
import type { EsTreeNode } from "../plugin/utils/es-tree-node.js";
import type { RuleSourceComment } from "../plugin/utils/rule-context.js";

interface ParseFixtureOptions {
  filename?: string;
  sourceType?: ParserOptions["sourceType"];
  // HACK: The filename normally drives `lang` derivation, but tests for
  // rules like jsx-filename-extension want to parse JSX in a file named
  // `Foo.js` to reproduce the diagnostic. Setting `forceJsx: true`
  // overrides the lang derivation to always parse with TSX.
  forceJsx?: boolean;
}

export interface ParseFixtureResult {
  program: EsTreeNode;
  errors: ReadonlyArray<{ message: string }>;
  comments?: ReadonlyArray<RuleSourceComment>;
}

// Parses a code fixture using oxc-parser (the same engine oxlint uses at
// runtime) with `astType: "ts"` so the returned AST is TSESTree-shaped —
// matching the type universe our `@typescript-eslint/types`-typed rule
// visitors operate on — and `preserveParens: false` so `(a ? b : c)` never
// carries the ParenthesizedExpression wrapper production oxlint never
// emits. The default filename ends in `.tsx` so JSX always parses; pass an
// explicit filename to test `.ts` / `.js` paths.
export const parseFixture = (
  code: string,
  options: ParseFixtureOptions = {},
): ParseFixtureResult => {
  const filename = options.filename ?? "fixture.tsx";
  const lang = options.forceJsx ? "tsx" : resolveLang(filename);
  const result = parseSync(filename, code, {
    astType: "ts",
    lang,
    preserveParens: false,
    sourceType: options.sourceType,
  });
  return {
    program: result.program as unknown as EsTreeNode,
    errors: result.errors.map((parseError) => ({ message: parseError.message })),
    comments: result.comments,
  };
};
