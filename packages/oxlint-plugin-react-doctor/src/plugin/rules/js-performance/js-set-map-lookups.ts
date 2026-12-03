import { LOOP_TYPES } from "../../constants/js.js";
import { SMALL_LITERAL_ARRAY_MAX_ELEMENTS } from "../../constants/thresholds.js";
import type { ScopeAnalysis } from "../../semantic/scope-analysis.js";
import { collectPatternNames } from "../../utils/collect-pattern-names.js";
import { defineRule } from "../../utils/define-rule.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { findEnclosingFunction } from "../../utils/find-enclosing-function.js";
import { findProgramRoot } from "../../utils/find-program-root.js";
import { findVariableInitializer } from "../../utils/find-variable-initializer.js";
import { getRangeStart } from "../../utils/get-range-start.js";
import { hasSameFunctionReturnTail } from "../../utils/has-same-function-return-tail.js";
import { isInlineFunctionExpression } from "../../utils/is-inline-function-expression.js";
import { isFunctionLike } from "../../utils/is-function-like.js";
import { isNativeObjectKeysIterationReceiver } from "../../utils/is-native-object-keys-iteration-receiver.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";
import type { RuleVisitors } from "../../utils/rule-visitors.js";
import { REACT_MARKDOWN_SINGLE_VALUE_COUNT } from "./utils/constants.js";
import { isReactMarkdownCodeClassname } from "./utils/is-react-markdown-code-classname.js";
import { isStockNodeDirectoryListing } from "./utils/is-stock-node-directory-listing.js";
import { stripParenExpression } from "../../utils/strip-paren-expression.js";
import { walkAst } from "../../utils/walk-ast.js";

// HACK: methods that ALWAYS return a string when called on a string
// receiver. Used to recognize `.toLowerCase().includes(x)` chains as
// string-on-string lookups.
const STRING_RETURNING_METHODS: ReadonlySet<string> = new Set([
  "toString",
  "toLocaleString",
  "toLowerCase",
  "toUpperCase",
  "toLocaleLowerCase",
  "toLocaleUpperCase",
  "trim",
  "trimStart",
  "trimEnd",
  "padStart",
  "padEnd",
  "normalize",
  "repeat",
  "replace",
  "replaceAll",
  "substring",
  "substr",
  "charAt",
  "join",
  "toFixed",
  "toExponential",
  "toPrecision",
  "toJSON",
]);

// HACK: DOM/built-in properties whose value is statically `string`.
const STRING_TYPED_PROPERTY_NAMES: ReadonlySet<string> = new Set([
  "textContent",
  "innerText",
  "innerHTML",
  "outerHTML",
  "nodeValue",
  "nodeName",
  "localName",
  "namespaceURI",
  "baseURI",
  "documentURI",
  "tagName",
  "className",
  "id",
  "lang",
  "dir",
  "title",
  "alt",
  "type",
  "name",
  "placeholder",
  "href",
  "src",
  "value",
  "accessKey",
  "contentEditable",
  "hash",
  "host",
  "hostname",
  "pathname",
  "port",
  "protocol",
  "search",
  "origin",
  "username",
  "password",
  "characterSet",
  "contentType",
  "charset",
  "mimeType",
  "mediaType",
  "cssText",
  "text",
  "body",
  "content",
  "message",
  "stack",
  "fileName",
  "code",
  "label",
  "slug",
  "prefix",
  "__html",
]);

// Identifier suffix conventions whose binding is overwhelmingly a
// string: `*Text` (`spanText`, `labelText`), `*Path` (`lowerPath`,
// `filePath`), `*Url` / `*Uri` / `*Href`, `*Name` (when paired with
// `.includes('literal')`), `*Pattern`, `*Tag`.
const STRING_TYPED_IDENTIFIER_SUFFIXES: ReadonlyArray<string> = [
  "Text",
  "Path",
  "Url",
  "Uri",
  "Href",
  "Pattern",
  "Suffix",
  "Prefix",
  "String",
  "Source",
  "Locale",
  "Codepoint",
  "Char",
  "Word",
  "Markdown",
  "HTML",
  "Html",
  "Css",
  "Xml",
  "Json",
  "Yaml",
  "Sql",
  "Query",
  "Line",
  "Filename",
  "Filepath",
  "Message",
];

const hasStringTypedSuffix = (name: string): boolean => {
  for (const suffix of STRING_TYPED_IDENTIFIER_SUFFIXES) {
    if (name.length > suffix.length && name.endsWith(suffix)) return true;
  }
  return false;
};

// Array names whose ELEMENTS are strings: `contentLines`, `words`,
// `tokensSplit` (a `.split()` result).
const STRING_ARRAY_TYPED_SUFFIXES: ReadonlyArray<string> = [
  "Lines",
  "Words",
  "Chars",
  "Segments",
  "Parts",
  "Split",
];

const STRING_ARRAY_TYPED_NAMES: ReadonlySet<string> = new Set([
  "lines",
  "words",
  "chars",
  "segments",
  "parts",
  "tokens",
]);

const hasStringArrayTypedName = (name: string): boolean => {
  if (STRING_ARRAY_TYPED_NAMES.has(name)) return true;
  for (const suffix of STRING_ARRAY_TYPED_SUFFIXES) {
    if (name.length > suffix.length && name.endsWith(suffix)) return true;
  }
  return false;
};

// HACK: identifier names that overwhelmingly bind to strings.
const STRING_TYPED_IDENTIFIER_NAMES: ReadonlySet<string> = new Set([
  "text",
  "string",
  "str",
  "content",
  "contents",
  "html",
  "xml",
  "json",
  "css",
  "yaml",
  "markdown",
  "md",
  "source",
  "sourceCode",
  "template",
  "raw",
  "comment",
  "description",
  "desc",
  "summary",
  "snippet",
  "url",
  "uri",
  "path",
  "filename",
  "filepath",
  "fileName",
  "filePath",
  "line",
  "char",
  "character",
  "letter",
  "word",
  "phrase",
  "sentence",
  "paragraph",
  "query",
  "search",
  "pathname",
  "href",
  "hash",
  "haystack",
  "needle",
  // A destructured `for (const [key] of Object.entries(...))` key is a
  // string; `key.includes(sep)` is a substring search (a numeric Map key
  // wouldn't have `.includes` at all), so the Set-rewrite never applies.
  "key",
  // Common string-typed naming conventions in addition to the above
  "suffix",
  "prefix",
  "extension",
  "ext",
  "tableSuffix",
  "tablePrefix",
  "filenameSuffix",
  "filenamePrefix",
  "moduleSuffix",
  "modulePrefix",
  "declaration",
  "expression",
  "statement",
  "literal",
  "alias",
  "title",
]);

const STRING_RETURNING_CALLEE_PREFIX_PATTERN = /^(?:normalize|format|stringify|serialize)/;

const FRESH_ARRAY_METHOD_NAMES: ReadonlySet<string> = new Set([
  "concat",
  "filter",
  "flat",
  "flatMap",
  "map",
  "slice",
  "split",
]);

// HACK: returns true when the receiver of `.includes()` / `.indexOf()`
// is obviously a string, so the Set rewrite suggestion doesn't apply.
const isLikelyStringReceiver = (
  receiver: EsTreeNode | null | undefined,
  scopes: ScopeAnalysis,
): boolean => {
  if (!receiver) return false;
  const unwrappedReceiver = stripParenExpression(receiver);
  if (unwrappedReceiver !== receiver) return isLikelyStringReceiver(unwrappedReceiver, scopes);
  if (isNodeOfType(receiver, "Literal") && typeof receiver.value === "string") return true;
  if (isNodeOfType(receiver, "TemplateLiteral")) return true;
  if (
    isNodeOfType(receiver, "CallExpression") &&
    isNodeOfType(receiver.callee, "Identifier") &&
    receiver.callee.name === "String" &&
    scopes.isGlobalReference(receiver.callee)
  ) {
    return true;
  }
  if (
    isNodeOfType(receiver, "CallExpression") &&
    isNodeOfType(receiver.callee, "MemberExpression") &&
    isNodeOfType(receiver.callee.property, "Identifier") &&
    STRING_RETURNING_METHODS.has(receiver.callee.property.name)
  ) {
    return true;
  }
  // `normalizeForMatch(text).includes(q)` — free functions named
  // normalize*/format*/stringify*/serialize* return strings.
  if (
    isNodeOfType(receiver, "CallExpression") &&
    isNodeOfType(receiver.callee, "Identifier") &&
    STRING_RETURNING_CALLEE_PREFIX_PATTERN.test(receiver.callee.name)
  ) {
    return true;
  }
  if (
    isNodeOfType(receiver, "CallExpression") &&
    isNodeOfType(receiver.callee, "MemberExpression") &&
    isNodeOfType(receiver.callee.property, "Identifier") &&
    (receiver.callee.property.name === "concat" || receiver.callee.property.name === "slice") &&
    isLikelyStringReceiver(receiver.callee.object, scopes)
  ) {
    return true;
  }
  if (isNodeOfType(receiver, "MemberExpression") && isNodeOfType(receiver.property, "Identifier")) {
    if (STRING_TYPED_PROPERTY_NAMES.has(receiver.property.name)) return true;
  }
  if (
    isNodeOfType(receiver, "ChainExpression") &&
    receiver.expression &&
    isLikelyStringReceiver(receiver.expression, scopes)
  ) {
    return true;
  }
  if (isNodeOfType(receiver, "Identifier")) {
    if (STRING_TYPED_IDENTIFIER_NAMES.has(receiver.name)) return true;
    if (hasStringTypedSuffix(receiver.name)) return true;
  }
  if (isNodeOfType(receiver, "MemberExpression") && isNodeOfType(receiver.property, "Identifier")) {
    if (hasStringTypedSuffix(receiver.property.name)) return true;
  }
  // `contentLines[i]` / `pathSegmentsSplit[last]` — an element of an
  // array whose name says "array of strings" is itself a string.
  if (isNodeOfType(receiver, "MemberExpression") && receiver.computed) {
    const arrayName = isNodeOfType(receiver.object, "Identifier")
      ? receiver.object.name
      : isNodeOfType(receiver.object, "MemberExpression") &&
          isNodeOfType(receiver.object.property, "Identifier")
        ? receiver.object.property.name
        : null;
    if (arrayName && hasStringArrayTypedName(arrayName)) return true;
  }
  // `a + ':' + b` — string concatenation yields a string.
  if (isNodeOfType(receiver, "BinaryExpression") && receiver.operator === "+") {
    return (
      isLikelyStringReceiver(receiver.left, scopes) ||
      isLikelyStringReceiver(receiver.right, scopes)
    );
  }
  if (isNodeOfType(receiver, "ConditionalExpression")) {
    return (
      isLikelyStringReceiver(receiver.consequent, scopes) &&
      isLikelyStringReceiver(receiver.alternate, scopes)
    );
  }
  if (isNodeOfType(receiver, "LogicalExpression")) {
    return (
      isLikelyStringReceiver(receiver.left, scopes) &&
      isLikelyStringReceiver(receiver.right, scopes)
    );
  }
  return false;
};

const isFreshArrayReceiver = (receiver: EsTreeNode, scopes: ScopeAnalysis): boolean => {
  const unwrappedReceiver = stripParenExpression(receiver);
  if (unwrappedReceiver !== receiver) return isFreshArrayReceiver(unwrappedReceiver, scopes);
  if (isStockNodeDirectoryListing(receiver, scopes)) return true;
  if (
    !isNodeOfType(receiver, "CallExpression") ||
    !isNodeOfType(receiver.callee, "MemberExpression") ||
    !isNodeOfType(receiver.callee.property, "Identifier")
  ) {
    return false;
  }
  if (!FRESH_ARRAY_METHOD_NAMES.has(receiver.callee.property.name)) return false;
  if (receiver.callee.property.name === "split") {
    return isLikelyStringReceiver(receiver.callee.object, scopes);
  }
  if (receiver.callee.property.name === "slice") return true;
  const sourceReceiver = stripParenExpression(receiver.callee.object);
  return isKnownNativeArrayReceiver(sourceReceiver) || isFreshArrayReceiver(sourceReceiver, scopes);
};

const isSmallRestHelperOmissionList = (node: EsTreeNode | undefined): boolean => {
  if (!node) return false;
  const candidate = stripParenExpression(node);
  if (!isNodeOfType(candidate, "ArrayExpression")) return false;
  const elements = candidate.elements ?? [];
  return (
    elements.length <= SMALL_LITERAL_ARRAY_MAX_ELEMENTS &&
    elements.every((element) => element === null || !isNodeOfType(element, "SpreadElement"))
  );
};

const isTypeScriptRestHelperLookup = (
  lookupCall: EsTreeNode,
  receiver: EsTreeNode,
  scopes: ScopeAnalysis,
): boolean => {
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const enclosingFunction = findEnclosingFunction(lookupCall);
  if (
    !isNodeOfType(enclosingFunction, "FunctionExpression") ||
    !isNodeOfType(enclosingFunction.params?.[1], "Identifier") ||
    enclosingFunction.params[1].name !== receiver.name
  ) {
    return false;
  }
  let bindingIdentifier: EsTreeNode | null = null;
  let ancestor: EsTreeNode | null | undefined = enclosingFunction.parent;
  while (ancestor && !isFunctionLike(ancestor)) {
    if (
      isNodeOfType(ancestor, "VariableDeclarator") &&
      isNodeOfType(ancestor.id, "Identifier") &&
      ancestor.id.name === "__rest"
    ) {
      bindingIdentifier = ancestor.id;
      break;
    }
    ancestor = ancestor.parent;
  }
  if (!bindingIdentifier) return false;
  const helperSymbol = scopes.symbolFor(bindingIdentifier);
  if (!helperSymbol || helperSymbol.references.length === 0) return false;
  return helperSymbol.references.every((reference) => {
    const callExpression = reference.identifier.parent;
    return (
      isNodeOfType(callExpression, "CallExpression") &&
      callExpression.callee === reference.identifier &&
      isSmallRestHelperOmissionList(callExpression.arguments?.[1])
    );
  });
};

// `lines[i]` / `tokens[cursor]` — indexing into an array by a numeric
// index. The result is the array's element type, which is overwhelmingly
// `string` in the cases that survive after `isLikelyStringReceiver`
// (other element types' membership tests don't even compile without
// the right operand being the same shape). We require the indexer to
// be an index-named Identifier OR a numeric literal so we don't
// accidentally pass through `record[someKey]`.
const INDEX_LIKE_IDENTIFIER_NAMES: ReadonlySet<string> = new Set([
  "i",
  "j",
  "k",
  "idx",
  "index",
  "cursor",
  "position",
  "pos",
  "lineNumber",
  "lineIndex",
  "ln",
  "row",
  "col",
  "column",
]);

const isIndexedArrayElementWithStringArgument = (
  receiver: EsTreeNode | null | undefined,
  callArgument: EsTreeNode | null | undefined,
): boolean => {
  if (!receiver || !isNodeOfType(receiver, "MemberExpression") || !receiver.computed) {
    return false;
  }
  const property = receiver.property as EsTreeNode;
  const isIndexLike =
    (isNodeOfType(property, "Identifier") && INDEX_LIKE_IDENTIFIER_NAMES.has(property.name)) ||
    (isNodeOfType(property, "Literal") &&
      typeof (property as { value?: unknown }).value === "number");
  if (!isIndexLike) return false;
  // Pair with `.includes("literal-string")` — only skip when the
  // argument is itself a string literal so we don't paper over genuine
  // `arr[i].includes(otherObj)` cases.
  if (!callArgument) return false;
  if (isNodeOfType(callArgument, "Literal") && typeof callArgument.value === "string") {
    return true;
  }
  if (isNodeOfType(callArgument, "TemplateLiteral")) return true;
  return false;
};

// `["admin", "owner"].includes(role)` — an inline literal array small
// enough that a linear scan is trivial. Building a `Set` for a handful of
// constants is pure ceremony, so skip it (same threshold the iteration-
// combination rules use). A named/large array still scans on every loop
// pass, so those stay flagged.
const isSmallInlineLiteralArray = (receiver: EsTreeNode | null | undefined): boolean => {
  if (!receiver) return false;
  // `Object.freeze(['high', 'medium', 'low'])` / `[...] as const` — the
  // frozen/const wrapper doesn't change the fixed-size nature.
  if (
    isNodeOfType(receiver, "CallExpression") &&
    isNodeOfType(receiver.callee, "MemberExpression") &&
    isNodeOfType(receiver.callee.object, "Identifier") &&
    receiver.callee.object.name === "Object" &&
    isNodeOfType(receiver.callee.property, "Identifier") &&
    receiver.callee.property.name === "freeze"
  ) {
    return isSmallInlineLiteralArray(receiver.arguments?.[0]);
  }
  if (isNodeOfType(receiver, "TSAsExpression") || isNodeOfType(receiver, "TSSatisfiesExpression")) {
    return isSmallInlineLiteralArray(receiver.expression);
  }
  // `[componentType].flat()` — the normalize-to-array idiom: the flattened
  // result's size is bounded by the tiny literal it started from.
  if (
    isNodeOfType(receiver, "CallExpression") &&
    isNodeOfType(receiver.callee, "MemberExpression") &&
    isNodeOfType(receiver.callee.property, "Identifier") &&
    receiver.callee.property.name === "flat"
  ) {
    return isSmallInlineLiteralArray(receiver.callee.object);
  }
  if (!isNodeOfType(receiver, "ArrayExpression")) return false;
  const elements = receiver.elements ?? [];
  if (elements.length === 0 || elements.length > SMALL_LITERAL_ARRAY_MAX_ELEMENTS) return false;
  return elements.every((element) => element == null || !isNodeOfType(element, "SpreadElement"));
};

// `SEVERITY_ORDER.includes(c.severity)` — a SCREAMING_SNAKE_CASE receiver
// is a module constant: a fixed allowlist whose size does not grow with
// the data being looped over, so the scan is O(1) w.r.t. input and the
// Set rewrite is ceremony.
const isScreamingSnakeCaseConstantReceiver = (receiver: EsTreeNode | null | undefined): boolean =>
  Boolean(receiver) &&
  isNodeOfType(receiver, "Identifier") &&
  receiver.name.length > 1 &&
  /^[A-Z][A-Z0-9_]*$/.test(receiver.name);

// `propSchema.enum.includes(value)` — a JSON-schema `enum` is a tiny
// per-property constant list that differs each iteration, so a hoisted
// Set cannot exist.
const SMALL_FIXED_LIST_PROPERTY_NAMES: ReadonlySet<string> = new Set(["enum"]);

const isSmallFixedListMember = (receiver: EsTreeNode | null | undefined): boolean => {
  if (!receiver) return false;
  if (isNodeOfType(receiver, "ChainExpression")) return isSmallFixedListMember(receiver.expression);
  return (
    isNodeOfType(receiver, "MemberExpression") &&
    isNodeOfType(receiver.property, "Identifier") &&
    SMALL_FIXED_LIST_PROPERTY_NAMES.has(receiver.property.name)
  );
};

interface ResolvedInitializer {
  readonly initializer: EsTreeNode;
  readonly isDefault: boolean;
}

// Follow an identifier receiver to its declaration so `const ct =
// flare.contentType; … ct.includes('json')` is recognized as the string
// lookup it is, and `const KNOWN = ['a', 'b']; … KNOWN.includes(x)` as a
// tiny fixed allowlist.
const getResolvedInitializer = (receiver: EsTreeNode): ResolvedInitializer | null => {
  if (!isNodeOfType(receiver, "Identifier")) return null;
  const binding = findVariableInitializer(receiver, receiver.name);
  const initializer = binding?.initializer ?? null;
  if (!binding || !initializer) return null;
  const isDefault = isNodeOfType(binding.bindingIdentifier.parent, "AssignmentPattern");
  // Follow one alias hop: `const supported = LOCALES;`.
  if (isNodeOfType(initializer, "Identifier")) {
    const aliased = findVariableInitializer(initializer, initializer.name);
    if (aliased?.initializer) {
      return {
        initializer: aliased.initializer,
        isDefault: isDefault || isNodeOfType(aliased.bindingIdentifier.parent, "AssignmentPattern"),
      };
    }
  }
  return { initializer, isDefault };
};

// `cookie.split(';')` produces string elements; a binding iterating over a
// split result (`for (const c of cookie.split(';'))`) is a string, so its
// `.includes` / `.indexOf` is substring matching.
const isSplitCall = (expression: EsTreeNode | null | undefined): boolean => {
  if (!expression) return false;
  if (isNodeOfType(expression, "ChainExpression")) return isSplitCall(expression.expression);
  if (!isNodeOfType(expression, "CallExpression")) return false;
  const callee = expression.callee;
  return (
    isNodeOfType(callee, "MemberExpression") &&
    isNodeOfType(callee.property, "Identifier") &&
    callee.property.name === "split"
  );
};

const resolvesToSplitCall = (expression: EsTreeNode | null | undefined): boolean => {
  if (!expression) return false;
  if (isSplitCall(expression)) return true;
  if (isNodeOfType(expression, "Identifier")) {
    const binding = findVariableInitializer(expression, expression.name);
    return isSplitCall(binding?.initializer);
  }
  return false;
};

const isStringElementOfSplitIteration = (receiver: EsTreeNode): boolean => {
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const binding = findVariableInitializer(receiver, receiver.name);
  if (!binding) return false;
  const bindingParent = binding.bindingIdentifier.parent;
  if (isNodeOfType(bindingParent, "VariableDeclarator")) {
    const declaration = bindingParent.parent;
    const forOfStatement = declaration?.parent;
    if (
      isNodeOfType(declaration, "VariableDeclaration") &&
      isNodeOfType(forOfStatement, "ForOfStatement") &&
      forOfStatement.left === declaration
    ) {
      return resolvesToSplitCall(forOfStatement.right);
    }
    return false;
  }
  if (
    isInlineFunctionExpression(bindingParent) &&
    bindingParent.params?.[0] === binding.bindingIdentifier
  ) {
    const callbackCall = bindingParent.parent;
    if (
      isNodeOfType(callbackCall, "CallExpression") &&
      isNodeOfType(callbackCall.callee, "MemberExpression")
    ) {
      return resolvesToSplitCall(callbackCall.callee.object);
    }
  }
  return false;
};

// `importClause.includes('{')` — a single-character argument is a
// substring/character search on a string receiver in practice, not an
// array membership test, so the Set rewrite never applies. Same for
// literals carrying punctuation (`'.min'`, `'file:'`, `'&lt;rss'`): no
// sane array holds those as members, but substring searches for them
// constantly.
const SUBSTRING_PUNCTUATION_PATTERN = /[^\p{L}\p{N}_-]/u;

const isSubstringSearchLiteral = (callArgument: EsTreeNode | null | undefined): boolean => {
  if (!callArgument) return false;
  if (isNodeOfType(callArgument, "TemplateLiteral")) {
    for (const quasi of callArgument.quasis ?? []) {
      const cookedText = quasi.value?.cooked ?? "";
      if (SUBSTRING_PUNCTUATION_PATTERN.test(cookedText)) return true;
    }
    return false;
  }
  if (!isNodeOfType(callArgument, "Literal")) return false;
  if (typeof callArgument.value !== "string") return false;
  if (callArgument.value.length === 1) return true;
  return callArgument.value.length > 0 && SUBSTRING_PUNCTUATION_PATTERN.test(callArgument.value);
};

const MEMBERSHIP_COMPARISON_OPERATORS: ReadonlySet<string> = new Set([
  "===",
  "!==",
  "==",
  "!=",
  ">",
  ">=",
  "<",
  "<=",
]);

const isNegativeOneLiteral = (expression: EsTreeNode | null | undefined): boolean =>
  Boolean(expression) &&
  isNodeOfType(expression, "UnaryExpression") &&
  expression.operator === "-" &&
  isNodeOfType(expression.argument, "Literal") &&
  expression.argument.value === 1;

const isZeroLiteral = (expression: EsTreeNode | null | undefined): boolean =>
  Boolean(expression) && isNodeOfType(expression, "Literal") && expression.value === 0;

const isToIntegerOrInfinityZero = (value: number): boolean =>
  Number.isNaN(value) || Math.trunc(value) === 0;

const isZeroFromIndex = (expression: EsTreeNode | null | undefined): boolean => {
  if (!expression) return false;
  const strippedExpression = stripParenExpression(expression);
  if (isNodeOfType(strippedExpression, "Literal")) {
    if (typeof strippedExpression.value === "number") {
      return isToIntegerOrInfinityZero(strippedExpression.value);
    }
    if (typeof strippedExpression.value === "string") {
      const numericValue = Number(strippedExpression.value);
      return isToIntegerOrInfinityZero(numericValue);
    }
    return strippedExpression.value === null || strippedExpression.value === false;
  }
  if (
    isNodeOfType(strippedExpression, "UnaryExpression") &&
    strippedExpression.operator === "void"
  ) {
    return true;
  }
  if (
    isNodeOfType(strippedExpression, "UnaryExpression") &&
    (strippedExpression.operator === "-" || strippedExpression.operator === "+") &&
    isNodeOfType(strippedExpression.argument, "Literal") &&
    typeof strippedExpression.argument.value === "number"
  ) {
    const numericValue =
      strippedExpression.operator === "-"
        ? -strippedExpression.argument.value
        : strippedExpression.argument.value;
    return isToIntegerOrInfinityZero(numericValue);
  }
  if (isNodeOfType(strippedExpression, "Identifier")) {
    return (
      (strippedExpression.name === "undefined" || strippedExpression.name === "NaN") &&
      findVariableInitializer(strippedExpression, strippedExpression.name) === null
    );
  }
  return (
    isNodeOfType(strippedExpression, "MemberExpression") &&
    !strippedExpression.computed &&
    isNodeOfType(strippedExpression.object, "Identifier") &&
    strippedExpression.object.name === "Number" &&
    isNodeOfType(strippedExpression.property, "Identifier") &&
    strippedExpression.property.name === "NaN" &&
    findVariableInitializer(strippedExpression.object, strippedExpression.object.name) === null
  );
};

const hasSemanticsPreservingIncludesArguments = (
  node: EsTreeNodeOfType<"CallExpression">,
): boolean => {
  if (node.arguments.length === 1) {
    return !isNodeOfType(node.arguments[0], "SpreadElement");
  }
  if (node.arguments.length !== 2) return false;
  if (
    isNodeOfType(node.arguments[0], "SpreadElement") ||
    isNodeOfType(node.arguments[1], "SpreadElement")
  ) {
    return false;
  }
  return isZeroFromIndex(node.arguments[1]);
};

const PARENT_WRAPPER_TYPES: ReadonlySet<string> = new Set([
  "ParenthesizedExpression",
  "ChainExpression",
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
]);

const isIndexOfResultUsedAsMembershipTest = (node: EsTreeNodeOfType<"CallExpression">): boolean => {
  let parent: EsTreeNode | null | undefined = node.parent;
  while (parent && PARENT_WRAPPER_TYPES.has(parent.type)) {
    parent = parent.parent;
  }
  if (!parent) return false;
  if (isNodeOfType(parent, "UnaryExpression") && parent.operator === "~") return true;
  if (!isNodeOfType(parent, "BinaryExpression")) return false;
  if (!MEMBERSHIP_COMPARISON_OPERATORS.has(parent.operator)) return false;
  const leftOperand = parent.left as EsTreeNode;
  const rightOperand = parent.right as EsTreeNode;
  const otherOperand = stripParenExpression(leftOperand) === node ? rightOperand : leftOperand;
  if (isNegativeOneLiteral(otherOperand)) return true;
  return isZeroLiteral(otherOperand) && (parent.operator === ">=" || parent.operator === "<");
};

const getTypeAnnotation = (node: EsTreeNode | null | undefined): EsTreeNode | null => {
  if (!node || !("typeAnnotation" in node)) return null;
  const annotation = node.typeAnnotation;
  if (!annotation || !isNodeOfType(annotation, "TSTypeAnnotation")) return null;
  return annotation.typeAnnotation;
};

const getDeclaredPropertyType = (
  members: ReadonlyArray<EsTreeNode>,
  propertyName: string,
): EsTreeNode | null => {
  for (const member of members) {
    if (
      isNodeOfType(member, "TSPropertySignature") &&
      isNodeOfType(member.key, "Identifier") &&
      member.key.name === propertyName
    ) {
      return getTypeAnnotation(member);
    }
  }
  return null;
};

const getArrayElementType = (typeNode: EsTreeNode | null): EsTreeNode | null => {
  if (!typeNode) return null;
  if (isNodeOfType(typeNode, "TSArrayType")) return typeNode.elementType;
  if (
    isNodeOfType(typeNode, "TSTypeReference") &&
    isNodeOfType(typeNode.typeName, "Identifier") &&
    (typeNode.typeName.name === "Array" || typeNode.typeName.name === "ReadonlyArray")
  ) {
    return typeNode.typeArguments?.params?.[0] ?? null;
  }
  if (isNodeOfType(typeNode, "TSUnionType")) {
    const arrayElementTypes: EsTreeNode[] = [];
    for (const unionMemberType of typeNode.types) {
      const arrayElementType = getArrayElementType(unionMemberType);
      if (arrayElementType) arrayElementTypes.push(arrayElementType);
    }
    return arrayElementTypes.length === 1 ? arrayElementTypes[0] : null;
  }
  return null;
};

const getDestructuredDeclaredType = (
  identifier: EsTreeNodeOfType<"Identifier">,
): EsTreeNode | null => {
  const binding = findVariableInitializer(identifier, identifier.name);
  if (!binding) return null;
  const property = binding.bindingIdentifier.parent;
  const objectPattern = property?.parent;
  if (
    !isNodeOfType(property, "Property") ||
    !isNodeOfType(property.key, "Identifier") ||
    !isNodeOfType(objectPattern, "ObjectPattern")
  ) {
    return null;
  }
  const propsType = getTypeAnnotation(objectPattern);
  if (!propsType) return null;
  if (isNodeOfType(propsType, "TSTypeLiteral")) {
    return getDeclaredPropertyType(propsType.members ?? [], property.key.name);
  }
  if (
    !isNodeOfType(propsType, "TSTypeReference") ||
    !isNodeOfType(propsType.typeName, "Identifier")
  ) {
    return null;
  }
  const program = findProgramRoot(identifier);
  if (!program) return null;
  for (const statement of program.body) {
    const declaration = isNodeOfType(statement, "ExportNamedDeclaration")
      ? statement.declaration
      : statement;
    if (
      isNodeOfType(declaration, "TSInterfaceDeclaration") &&
      isNodeOfType(declaration.id, "Identifier") &&
      declaration.id.name === propsType.typeName.name
    ) {
      return getDeclaredPropertyType(declaration.body.body, property.key.name);
    }
    if (
      isNodeOfType(declaration, "TSTypeAliasDeclaration") &&
      isNodeOfType(declaration.id, "Identifier") &&
      declaration.id.name === propsType.typeName.name &&
      isNodeOfType(declaration.typeAnnotation, "TSTypeLiteral")
    ) {
      return getDeclaredPropertyType(declaration.typeAnnotation.members ?? [], property.key.name);
    }
  }
  return null;
};

const getIdentifierDeclaredType = (
  identifier: EsTreeNodeOfType<"Identifier">,
  visitedBindingIdentifiers: Set<EsTreeNode> = new Set(),
): EsTreeNode | null => {
  const binding = findVariableInitializer(identifier, identifier.name);
  if (!binding || visitedBindingIdentifiers.has(binding.bindingIdentifier)) return null;
  visitedBindingIdentifiers.add(binding.bindingIdentifier);
  const directType = getTypeAnnotation(binding.bindingIdentifier);
  if (directType) return directType;
  const initializer = binding.initializer;
  if (
    isNodeOfType(initializer, "TSAsExpression") ||
    isNodeOfType(initializer, "TSTypeAssertion") ||
    isNodeOfType(initializer, "TSSatisfiesExpression")
  ) {
    return initializer.typeAnnotation;
  }
  const destructuredType = getDestructuredDeclaredType(identifier);
  if (destructuredType) return destructuredType;
  const declarator = binding.bindingIdentifier.parent;
  const declaration = declarator?.parent;
  const forOfStatement = declaration?.parent;
  if (
    isNodeOfType(declarator, "VariableDeclarator") &&
    isNodeOfType(declaration, "VariableDeclaration") &&
    isNodeOfType(forOfStatement, "ForOfStatement") &&
    forOfStatement.left === declaration &&
    isNodeOfType(forOfStatement.right, "Identifier")
  ) {
    return getArrayElementType(
      getIdentifierDeclaredType(forOfStatement.right, visitedBindingIdentifiers),
    );
  }
  return null;
};

const isStringType = (typeNode: EsTreeNode | null): boolean => {
  if (!typeNode) return false;
  if (isNodeOfType(typeNode, "TSStringKeyword")) return true;
  if (isNodeOfType(typeNode, "TSLiteralType")) {
    return isNodeOfType(typeNode.literal, "Literal") && typeof typeNode.literal.value === "string";
  }
  if (isNodeOfType(typeNode, "TSUnionType")) {
    return typeNode.types.length > 0 && typeNode.types.every(isStringType);
  }
  return false;
};

const isDeclaredStringReceiver = (receiver: EsTreeNode): boolean =>
  isNodeOfType(receiver, "Identifier") && isStringType(getIdentifierDeclaredType(receiver));

const isNativeIterationIndex = (identifier: EsTreeNodeOfType<"Identifier">): boolean => {
  const binding = findVariableInitializer(identifier, identifier.name);
  if (!binding) return false;
  const callback = binding.bindingIdentifier.parent;
  if (!isInlineFunctionExpression(callback)) return false;
  const callbackCall = callback.parent;
  if (
    !isNodeOfType(callbackCall, "CallExpression") ||
    !isIterationCallbackCall(callbackCall) ||
    !isNodeOfType(callbackCall.callee, "MemberExpression") ||
    !isNodeOfType(callbackCall.callee.property, "Identifier")
  ) {
    return false;
  }
  const indexParameterPosition =
    callbackCall.callee.property.name === "reduce" ||
    callbackCall.callee.property.name === "reduceRight"
      ? 2
      : 1;
  return callback.params?.[indexParameterPosition] === binding.bindingIdentifier;
};

const hasSameIdentifierBinding = (
  leftIdentifier: EsTreeNodeOfType<"Identifier">,
  rightIdentifier: EsTreeNodeOfType<"Identifier">,
): boolean => {
  if (leftIdentifier.name !== rightIdentifier.name) return false;
  const leftBinding = findVariableInitializer(leftIdentifier, leftIdentifier.name);
  const rightBinding = findVariableInitializer(rightIdentifier, rightIdentifier.name);
  return Boolean(
    leftBinding && rightBinding && leftBinding.bindingIdentifier === rightBinding.bindingIdentifier,
  );
};

const NON_NAN_RELATIONAL_OPERATORS: ReadonlySet<string> = new Set(["<", "<=", ">", ">="]);

const testProvesIdentifierIsNotNaN = (
  test: EsTreeNode | null | undefined,
  identifier: EsTreeNodeOfType<"Identifier">,
): boolean => {
  if (!test) return false;
  const strippedTest = stripParenExpression(test);
  if (isNodeOfType(strippedTest, "LogicalExpression") && strippedTest.operator === "&&") {
    return (
      testProvesIdentifierIsNotNaN(strippedTest.left, identifier) ||
      testProvesIdentifierIsNotNaN(strippedTest.right, identifier)
    );
  }
  if (
    !isNodeOfType(strippedTest, "BinaryExpression") ||
    !NON_NAN_RELATIONAL_OPERATORS.has(strippedTest.operator)
  ) {
    return false;
  }
  return (
    (isNodeOfType(strippedTest.left, "Identifier") &&
      hasSameIdentifierBinding(strippedTest.left, identifier)) ||
    (isNodeOfType(strippedTest.right, "Identifier") &&
      hasSameIdentifierBinding(strippedTest.right, identifier))
  );
};

const writeTargetContainsIdentifierBinding = (
  writeTarget: EsTreeNode,
  identifier: EsTreeNodeOfType<"Identifier">,
): boolean => {
  let containsBinding = false;
  walkAst(writeTarget, (child) => {
    if (isNodeOfType(child, "Identifier") && hasSameIdentifierBinding(child, identifier)) {
      containsBinding = true;
      return false;
    }
  });
  return containsBinding;
};

const hasWriteBeforeQuery = (
  body: EsTreeNode,
  identifier: EsTreeNodeOfType<"Identifier">,
): boolean => {
  const queryStart = getRangeStart(identifier);
  if (queryStart === null) return true;
  let hasEarlierWrite = false;
  walkAst(body, (child) => {
    if (hasEarlierWrite) return false;
    const childStart = getRangeStart(child);
    if (childStart !== null && childStart >= queryStart) return false;
    if (child !== body && isFunctionLike(child)) return false;
    const writeTarget = isNodeOfType(child, "AssignmentExpression")
      ? child.left
      : isNodeOfType(child, "UpdateExpression")
        ? child.argument
        : isNodeOfType(child, "ForInStatement") || isNodeOfType(child, "ForOfStatement")
          ? child.left
          : null;
    if (writeTarget && writeTargetContainsIdentifierBinding(writeTarget, identifier)) {
      hasEarlierWrite = true;
      return false;
    }
  });
  return hasEarlierWrite;
};

const isProtectedByRelationalLoopGuard = (identifier: EsTreeNodeOfType<"Identifier">): boolean => {
  let descendant: EsTreeNode = identifier;
  let ancestor: EsTreeNode | null | undefined = identifier.parent;
  while (ancestor) {
    if (isFunctionLike(ancestor)) return false;
    if (
      (isNodeOfType(ancestor, "ForStatement") || isNodeOfType(ancestor, "WhileStatement")) &&
      ancestor.body === descendant &&
      testProvesIdentifierIsNotNaN(ancestor.test, identifier)
    ) {
      return !hasWriteBeforeQuery(ancestor.body, identifier);
    }
    descendant = ancestor;
    ancestor = ancestor.parent;
  }
  return false;
};

const isKnownSafeIndexOfQuery = (query: EsTreeNode | null | undefined): boolean => {
  if (!query) return false;
  const strippedQuery = stripParenExpression(query);
  if (isNodeOfType(strippedQuery, "Literal")) {
    return typeof strippedQuery.value !== "number" || Number.isFinite(strippedQuery.value);
  }
  if (!isNodeOfType(strippedQuery, "Identifier")) return false;
  if (isNativeIterationIndex(strippedQuery)) return true;
  return isProtectedByRelationalLoopGuard(strippedQuery);
};

const findSameFileTypeAlias = (
  reference: EsTreeNode,
  typeName: string,
): EsTreeNodeOfType<"TSTypeAliasDeclaration"> | null => {
  const program = findProgramRoot(reference);
  if (!program) return null;
  for (const statement of program.body) {
    const declaration = isNodeOfType(statement, "ExportNamedDeclaration")
      ? statement.declaration
      : statement;
    if (
      declaration &&
      isNodeOfType(declaration, "TSTypeAliasDeclaration") &&
      isNodeOfType(declaration.id, "Identifier") &&
      declaration.id.name === typeName
    ) {
      return declaration;
    }
  }
  return null;
};

const hasDeclaredMembershipMethod = (
  members: ReadonlyArray<EsTreeNode>,
  methodName: string,
): boolean =>
  members.some(
    (member) =>
      (isNodeOfType(member, "TSMethodSignature") || isNodeOfType(member, "TSPropertySignature")) &&
      isNodeOfType(member.key, "Identifier") &&
      member.key.name === methodName,
  );

const isKnownUserlandMembershipReceiver = (receiver: EsTreeNode, methodName: string): boolean => {
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const declaredType = getIdentifierDeclaredType(receiver);
  if (!declaredType) return false;
  if (isNodeOfType(declaredType, "TSTypeLiteral")) {
    return hasDeclaredMembershipMethod(declaredType.members ?? [], methodName);
  }
  if (
    !isNodeOfType(declaredType, "TSTypeReference") ||
    !isNodeOfType(declaredType.typeName, "Identifier")
  ) {
    return false;
  }
  const typeAlias = findSameFileTypeAlias(receiver, declaredType.typeName.name);
  if (typeAlias && isNodeOfType(typeAlias.typeAnnotation, "TSTypeLiteral")) {
    return hasDeclaredMembershipMethod(typeAlias.typeAnnotation.members ?? [], methodName);
  }
  const program = findProgramRoot(receiver);
  if (!program) return false;
  for (const statement of program.body) {
    const declaration = isNodeOfType(statement, "ExportNamedDeclaration")
      ? statement.declaration
      : statement;
    if (
      declaration &&
      isNodeOfType(declaration, "TSInterfaceDeclaration") &&
      isNodeOfType(declaration.id, "Identifier") &&
      declaration.id.name === declaredType.typeName.name
    ) {
      return hasDeclaredMembershipMethod(declaration.body.body, methodName);
    }
  }
  return false;
};

const findTypeParameter = (
  reference: EsTreeNode,
  typeName: string,
): EsTreeNodeOfType<"TSTypeParameter"> | null => {
  let ancestor: EsTreeNode | null | undefined = reference.parent;
  while (ancestor) {
    if (
      isFunctionLike(ancestor) ||
      isNodeOfType(ancestor, "ClassDeclaration") ||
      isNodeOfType(ancestor, "ClassExpression")
    ) {
      const matchingTypeParameter = ancestor.typeParameters?.params?.find(
        (typeParameter) =>
          isNodeOfType(typeParameter, "TSTypeParameter") &&
          isNodeOfType(typeParameter.name, "Identifier") &&
          typeParameter.name.name === typeName,
      );
      if (matchingTypeParameter && isNodeOfType(matchingTypeParameter, "TSTypeParameter")) {
        return matchingTypeParameter;
      }
    }
    ancestor = ancestor.parent;
  }
  return null;
};

const POSSIBLY_NUMERIC_TYPE_REFERENCE_NAMES: ReadonlySet<string> = new Set([
  "NonNullable",
  "PropertyKey",
]);

const buildTypeAliasArguments = (
  typeAlias: EsTreeNodeOfType<"TSTypeAliasDeclaration">,
  typeReference: EsTreeNodeOfType<"TSTypeReference">,
  inheritedArguments: ReadonlyMap<string, EsTreeNode>,
): Map<string, EsTreeNode> => {
  const typeArguments = new Map(inheritedArguments);
  for (const [index, typeParameter] of (typeAlias.typeParameters?.params ?? []).entries()) {
    if (!isNodeOfType(typeParameter, "TSTypeParameter")) continue;
    if (!isNodeOfType(typeParameter.name, "Identifier")) continue;
    const argument = typeReference.typeArguments?.params?.[index] ?? typeParameter.default;
    if (argument) typeArguments.set(typeParameter.name.name, argument);
  }
  return typeArguments;
};

const typeCanHaveSameValueZeroDifference = (
  typeNode: EsTreeNode | null,
  reference: EsTreeNode,
  activeTypeNodes: Set<EsTreeNode>,
  typeArguments: ReadonlyMap<string, EsTreeNode> = new Map(),
): boolean => {
  if (!typeNode) return false;
  if (
    isNodeOfType(typeNode, "TSNumberKeyword") ||
    isNodeOfType(typeNode, "TSAnyKeyword") ||
    isNodeOfType(typeNode, "TSUnknownKeyword")
  ) {
    return true;
  }
  if (
    isNodeOfType(typeNode, "TSStringKeyword") ||
    isNodeOfType(typeNode, "TSBooleanKeyword") ||
    isNodeOfType(typeNode, "TSBigIntKeyword") ||
    isNodeOfType(typeNode, "TSSymbolKeyword") ||
    isNodeOfType(typeNode, "TSNullKeyword") ||
    isNodeOfType(typeNode, "TSUndefinedKeyword") ||
    isNodeOfType(typeNode, "TSObjectKeyword") ||
    isNodeOfType(typeNode, "TSLiteralType") ||
    isNodeOfType(typeNode, "TSFunctionType")
  ) {
    return false;
  }
  if (isNodeOfType(typeNode, "TSTypeLiteral")) {
    return (typeNode.members?.length ?? 0) === 0;
  }
  if (isNodeOfType(typeNode, "TSTypeOperator") && typeNode.operator === "keyof") {
    return false;
  }
  if (isNodeOfType(typeNode, "TSUnionType") || isNodeOfType(typeNode, "TSIntersectionType")) {
    return typeNode.types.some((memberType) =>
      typeCanHaveSameValueZeroDifference(memberType, reference, activeTypeNodes, typeArguments),
    );
  }
  if (isNodeOfType(typeNode, "TSOptionalType") || isNodeOfType(typeNode, "TSRestType")) {
    return typeCanHaveSameValueZeroDifference(
      typeNode.typeAnnotation,
      reference,
      activeTypeNodes,
      typeArguments,
    );
  }
  if (isNodeOfType(typeNode, "TSNamedTupleMember")) {
    return typeCanHaveSameValueZeroDifference(
      typeNode.elementType,
      reference,
      activeTypeNodes,
      typeArguments,
    );
  }
  if (!isNodeOfType(typeNode, "TSTypeReference")) {
    return true;
  }
  if (!isNodeOfType(typeNode.typeName, "Identifier")) return false;
  const substitutedType = typeArguments.get(typeNode.typeName.name);
  if (substitutedType) {
    const remainingArguments = new Map(typeArguments);
    remainingArguments.delete(typeNode.typeName.name);
    return typeCanHaveSameValueZeroDifference(
      substitutedType,
      reference,
      activeTypeNodes,
      remainingArguments,
    );
  }
  const typeParameter = findTypeParameter(reference, typeNode.typeName.name);
  if (typeParameter) {
    if (!typeParameter.constraint || activeTypeNodes.has(typeParameter)) return true;
    activeTypeNodes.add(typeParameter);
    const constraintCanDiffer = typeCanHaveSameValueZeroDifference(
      typeParameter.constraint,
      reference,
      activeTypeNodes,
      typeArguments,
    );
    activeTypeNodes.delete(typeParameter);
    return constraintCanDiffer;
  }
  const typeAlias = findSameFileTypeAlias(reference, typeNode.typeName.name);
  if (!typeAlias) {
    return (
      POSSIBLY_NUMERIC_TYPE_REFERENCE_NAMES.has(typeNode.typeName.name) ||
      /(?:number|numeric)/i.test(typeNode.typeName.name)
    );
  }
  if (activeTypeNodes.has(typeAlias)) return true;
  activeTypeNodes.add(typeAlias);
  const canDiffer = typeCanHaveSameValueZeroDifference(
    typeAlias.typeAnnotation,
    reference,
    activeTypeNodes,
    buildTypeAliasArguments(typeAlias, typeNode, typeArguments),
  );
  activeTypeNodes.delete(typeAlias);
  return canDiffer;
};

const arrayTypeCanHaveSameValueZeroDifference = (
  typeNode: EsTreeNode | null,
  reference: EsTreeNode,
  activeTypeNodes: Set<EsTreeNode>,
  typeArguments: ReadonlyMap<string, EsTreeNode> = new Map(),
): boolean => {
  if (!typeNode) return false;
  if (isNodeOfType(typeNode, "TSArrayType")) {
    return typeCanHaveSameValueZeroDifference(
      typeNode.elementType,
      reference,
      activeTypeNodes,
      typeArguments,
    );
  }
  if (isNodeOfType(typeNode, "TSTupleType")) {
    return typeNode.elementTypes.some((elementType) => {
      if (isNodeOfType(elementType, "TSRestType")) {
        return arrayTypeCanHaveSameValueZeroDifference(
          elementType.typeAnnotation,
          reference,
          activeTypeNodes,
          typeArguments,
        );
      }
      if (isNodeOfType(elementType, "TSNamedTupleMember")) {
        return typeCanHaveSameValueZeroDifference(
          elementType.elementType,
          reference,
          activeTypeNodes,
          typeArguments,
        );
      }
      return typeCanHaveSameValueZeroDifference(
        elementType,
        reference,
        activeTypeNodes,
        typeArguments,
      );
    });
  }
  if (isNodeOfType(typeNode, "TSTypeOperator")) {
    return arrayTypeCanHaveSameValueZeroDifference(
      typeNode.typeAnnotation ?? null,
      reference,
      activeTypeNodes,
      typeArguments,
    );
  }
  if (isNodeOfType(typeNode, "TSUnionType") || isNodeOfType(typeNode, "TSIntersectionType")) {
    return typeNode.types.some((memberType) =>
      arrayTypeCanHaveSameValueZeroDifference(
        memberType,
        reference,
        activeTypeNodes,
        typeArguments,
      ),
    );
  }
  if (
    !isNodeOfType(typeNode, "TSTypeReference") ||
    !isNodeOfType(typeNode.typeName, "Identifier")
  ) {
    return false;
  }
  const substitutedType = typeArguments.get(typeNode.typeName.name);
  if (substitutedType) {
    const remainingArguments = new Map(typeArguments);
    remainingArguments.delete(typeNode.typeName.name);
    return arrayTypeCanHaveSameValueZeroDifference(
      substitutedType,
      reference,
      activeTypeNodes,
      remainingArguments,
    );
  }
  if (typeNode.typeName.name === "Array" || typeNode.typeName.name === "ReadonlyArray") {
    return typeCanHaveSameValueZeroDifference(
      typeNode.typeArguments?.params?.[0] ?? null,
      reference,
      activeTypeNodes,
      typeArguments,
    );
  }
  const typeAlias = findSameFileTypeAlias(reference, typeNode.typeName.name);
  if (!typeAlias || activeTypeNodes.has(typeAlias)) return false;
  activeTypeNodes.add(typeAlias);
  const canDiffer = arrayTypeCanHaveSameValueZeroDifference(
    typeAlias.typeAnnotation,
    reference,
    activeTypeNodes,
    buildTypeAliasArguments(typeAlias, typeNode, typeArguments),
  );
  activeTypeNodes.delete(typeAlias);
  return canDiffer;
};

const isKnownArrayType = (
  typeNode: EsTreeNode | null,
  reference: EsTreeNode,
  activeTypeNodes: Set<EsTreeNode>,
  typeArguments: ReadonlyMap<string, EsTreeNode> = new Map(),
): boolean => {
  if (!typeNode) return false;
  if (isNodeOfType(typeNode, "TSArrayType") || isNodeOfType(typeNode, "TSTupleType")) return true;
  if (isNodeOfType(typeNode, "TSTypeOperator")) {
    return isKnownArrayType(
      typeNode.typeAnnotation ?? null,
      reference,
      activeTypeNodes,
      typeArguments,
    );
  }
  if (isNodeOfType(typeNode, "TSUnionType")) {
    const nonNullishTypes = typeNode.types.filter(
      (memberType) =>
        !isNodeOfType(memberType, "TSNullKeyword") &&
        !isNodeOfType(memberType, "TSUndefinedKeyword"),
    );
    return (
      nonNullishTypes.length > 0 &&
      nonNullishTypes.every((memberType) =>
        isKnownArrayType(memberType, reference, activeTypeNodes, typeArguments),
      )
    );
  }
  if (isNodeOfType(typeNode, "TSIntersectionType")) {
    return typeNode.types.some((memberType) =>
      isKnownArrayType(memberType, reference, activeTypeNodes, typeArguments),
    );
  }
  if (
    !isNodeOfType(typeNode, "TSTypeReference") ||
    !isNodeOfType(typeNode.typeName, "Identifier")
  ) {
    return false;
  }
  const substitutedType = typeArguments.get(typeNode.typeName.name);
  if (substitutedType) {
    const remainingArguments = new Map(typeArguments);
    remainingArguments.delete(typeNode.typeName.name);
    return isKnownArrayType(substitutedType, reference, activeTypeNodes, remainingArguments);
  }
  if (typeNode.typeName.name === "Array" || typeNode.typeName.name === "ReadonlyArray") return true;
  const typeParameter = findTypeParameter(reference, typeNode.typeName.name);
  if (typeParameter?.constraint) {
    if (activeTypeNodes.has(typeParameter)) return false;
    activeTypeNodes.add(typeParameter);
    const isConstraintArray = isKnownArrayType(
      typeParameter.constraint,
      reference,
      activeTypeNodes,
      typeArguments,
    );
    activeTypeNodes.delete(typeParameter);
    return isConstraintArray;
  }
  const typeAlias = findSameFileTypeAlias(reference, typeNode.typeName.name);
  if (!typeAlias || activeTypeNodes.has(typeAlias)) return false;
  activeTypeNodes.add(typeAlias);
  const isArray = isKnownArrayType(
    typeAlias.typeAnnotation,
    reference,
    activeTypeNodes,
    buildTypeAliasArguments(typeAlias, typeNode, typeArguments),
  );
  activeTypeNodes.delete(typeAlias);
  return isArray;
};

const isKnownNativeArrayReceiver = (receiver: EsTreeNode): boolean => {
  if (isNodeOfType(receiver, "ArrayExpression")) return true;
  if (
    isNodeOfType(receiver, "Identifier") &&
    isKnownArrayType(getIdentifierDeclaredType(receiver), receiver, new Set())
  ) {
    return true;
  }
  const initializer = getResolvedInitializer(receiver)?.initializer;
  if (!initializer) return false;
  const strippedInitializer = stripParenExpression(initializer);
  if (isNodeOfType(strippedInitializer, "ArrayExpression")) return true;
  if (
    isNodeOfType(strippedInitializer, "NewExpression") &&
    isNodeOfType(strippedInitializer.callee, "Identifier") &&
    strippedInitializer.callee.name === "Array" &&
    findVariableInitializer(strippedInitializer.callee, strippedInitializer.callee.name) === null
  ) {
    return true;
  }
  return (
    isNodeOfType(strippedInitializer, "CallExpression") &&
    isNodeOfType(strippedInitializer.callee, "MemberExpression") &&
    isNodeOfType(strippedInitializer.callee.object, "Identifier") &&
    strippedInitializer.callee.object.name === "Array" &&
    isNodeOfType(strippedInitializer.callee.property, "Identifier") &&
    (strippedInitializer.callee.property.name === "from" ||
      strippedInitializer.callee.property.name === "of") &&
    findVariableInitializer(
      strippedInitializer.callee.object,
      strippedInitializer.callee.object.name,
    ) === null
  );
};

const isKnownDenseArrayReceiver = (receiver: EsTreeNode): boolean => {
  const initializer = isNodeOfType(receiver, "Identifier")
    ? getResolvedInitializer(receiver)?.initializer
    : receiver;
  if (!initializer) return false;
  const strippedInitializer = stripParenExpression(initializer);
  if (isNodeOfType(strippedInitializer, "ArrayExpression")) {
    return (strippedInitializer.elements ?? []).every(
      (element) => element !== null && !isNodeOfType(element, "SpreadElement"),
    );
  }
  return (
    isNodeOfType(strippedInitializer, "CallExpression") &&
    isNodeOfType(strippedInitializer.callee, "MemberExpression") &&
    isNodeOfType(strippedInitializer.callee.object, "Identifier") &&
    strippedInitializer.callee.object.name === "Array" &&
    isNodeOfType(strippedInitializer.callee.property, "Identifier") &&
    (strippedInitializer.callee.property.name === "from" ||
      strippedInitializer.callee.property.name === "of") &&
    findVariableInitializer(
      strippedInitializer.callee.object,
      strippedInitializer.callee.object.name,
    ) === null
  );
};

const isKnownUnsafeIndexOfQuery = (
  query: EsTreeNode | null | undefined,
  receiver: EsTreeNode,
): boolean => {
  if (!query) return true;
  const strippedQuery = stripParenExpression(query);
  if (isNodeOfType(strippedQuery, "Identifier")) {
    if (
      strippedQuery.name === "undefined" &&
      findVariableInitializer(strippedQuery, strippedQuery.name) === null
    ) {
      return !isKnownDenseArrayReceiver(receiver);
    }
    if (
      strippedQuery.name === "NaN" &&
      findVariableInitializer(strippedQuery, strippedQuery.name) === null
    ) {
      return true;
    }
    return typeCanHaveSameValueZeroDifference(
      getIdentifierDeclaredType(strippedQuery),
      strippedQuery,
      new Set(),
    );
  }
  if (isNodeOfType(strippedQuery, "MemberExpression")) {
    return (
      !strippedQuery.computed &&
      isNodeOfType(strippedQuery.object, "Identifier") &&
      strippedQuery.object.name === "Number" &&
      isNodeOfType(strippedQuery.property, "Identifier") &&
      strippedQuery.property.name === "NaN" &&
      findVariableInitializer(strippedQuery.object, strippedQuery.object.name) === null
    );
  }
  return true;
};

const isKnownUnsafeIndexOfReceiver = (receiver: EsTreeNode): boolean => {
  if (!isNodeOfType(receiver, "Identifier")) return false;
  const declaredType = getIdentifierDeclaredType(receiver);
  return arrayTypeCanHaveSameValueZeroDifference(declaredType, receiver, new Set());
};

// `.filter(option => value.includes(option.value))` iterates like a loop —
// the callback runs once per element, so a linear `.includes` inside it is
// the same O(n·m) scan as inside a `for` statement.
const ITERATION_CALLBACK_METHOD_NAMES: ReadonlySet<string> = new Set([
  "forEach",
  "map",
  "flatMap",
  "filter",
  "find",
  "findIndex",
  "findLast",
  "findLastIndex",
  "some",
  "every",
  "reduce",
  "reduceRight",
]);

const isIterationCallbackCall = (node: EsTreeNodeOfType<"CallExpression">): boolean => {
  if (
    !isNodeOfType(node.callee, "MemberExpression") ||
    !isNodeOfType(node.callee.property, "Identifier")
  ) {
    return false;
  }
  if (!ITERATION_CALLBACK_METHOD_NAMES.has(node.callee.property.name)) return false;
  return isInlineFunctionExpression(node.arguments?.[0]);
};

const LOOP_CONTEXT_STATEMENT_TYPES: ReadonlySet<string> = new Set(LOOP_TYPES);

const findNearestLoopContext = (node: EsTreeNode): EsTreeNode | null => {
  let ancestor: EsTreeNode | null | undefined = node.parent;
  while (ancestor) {
    if (LOOP_CONTEXT_STATEMENT_TYPES.has(ancestor.type)) return ancestor;
    if (isNodeOfType(ancestor, "CallExpression") && isIterationCallbackCall(ancestor)) {
      return ancestor;
    }
    ancestor = ancestor.parent;
  }
  return null;
};

// A receiver freshly created inside the innermost loop iteration (`const
// tokens = raw.split('.').slice(0, 3)` in the loop body) is rebuilt every
// pass — converting it to a Set each iteration costs more than the scan,
// so hoisting advice does not apply.
const isReceiverDeclaredInNearestLoop = (receiver: EsTreeNode, lookupCall: EsTreeNode): boolean => {
  const nearestLoop = findNearestLoopContext(lookupCall);
  if (!nearestLoop) return false;
  for (const dependencyName of collectReceiverDependencyNames(receiver)) {
    const binding = findVariableInitializer(receiver, dependencyName);
    if (!binding?.initializer) continue;
    let ancestor: EsTreeNode | null | undefined = binding.bindingIdentifier;
    while (ancestor) {
      if (ancestor === nearestLoop) return true;
      ancestor = ancestor.parent;
    }
  }
  return false;
};

// `for (const [id, viewIds] of Object.entries(map)) { viewIds.includes(x) }`
// or `.filter(col => col.parentGroupIds.includes(id))` — the scanned array
// is a DIFFERENT array on every iteration and is queried once, so there is
// no repeated lookup to hoist into a Set. The owning loop may be an OUTER
// one (`items.filter((country) => regions.map((r) => country.regions
// .includes(r)))`), so every enclosing loop's bindings count.
const collectEnclosingLoopIterationBindingNames = (lookupCall: EsTreeNode): Set<string> => {
  const iterationNames = new Set<string>();
  let ancestor: EsTreeNode | null | undefined = lookupCall.parent;
  while (ancestor) {
    if (isNodeOfType(ancestor, "ForStatement")) {
      const initializer = ancestor.init;
      if (isNodeOfType(initializer, "VariableDeclaration")) {
        for (const declarator of initializer.declarations ?? []) {
          if (declarator.id) collectPatternNames(declarator.id, iterationNames);
        }
      }
    }
    if (isNodeOfType(ancestor, "ForOfStatement") || isNodeOfType(ancestor, "ForInStatement")) {
      const left = ancestor.left;
      if (isNodeOfType(left, "VariableDeclaration")) {
        for (const declarator of left.declarations ?? []) {
          if (declarator.id) collectPatternNames(declarator.id, iterationNames);
        }
      } else if (left) {
        collectPatternNames(left, iterationNames);
      }
    }
    if (isNodeOfType(ancestor, "CallExpression") && isIterationCallbackCall(ancestor)) {
      const callback = ancestor.arguments?.[0];
      if (isInlineFunctionExpression(callback)) {
        for (const param of callback.params ?? []) {
          collectPatternNames(param, iterationNames);
        }
      }
    }
    ancestor = ancestor.parent;
  }
  return iterationNames;
};

// Root identifier plus every computed-index identifier along the member
// chain: `BACKEND_URLS[key]` depends on both `BACKEND_URLS` and `key`.
const collectReceiverDependencyNames = (receiver: EsTreeNode): Set<string> => {
  const dependencyNames = new Set<string>();
  const collectFromExpression = (expression: EsTreeNode): void => {
    const current = stripParenExpression(expression);
    if (isNodeOfType(current, "Identifier")) {
      dependencyNames.add(current.name);
      return;
    }
    if (isNodeOfType(current, "MemberExpression")) {
      collectFromExpression(current.object);
      if (current.computed) collectFromExpression(current.property);
      return;
    }
    if (isNodeOfType(current, "CallExpression")) {
      collectFromExpression(current.callee);
    }
  };
  collectFromExpression(receiver);
  return dependencyNames;
};

const isPerIterationReceiver = (receiver: EsTreeNode, lookupCall: EsTreeNode): boolean => {
  const dependencyNames = collectReceiverDependencyNames(receiver);
  if (dependencyNames.size === 0) return false;
  const iterationNames = collectEnclosingLoopIterationBindingNames(lookupCall);
  for (const dependencyName of dependencyNames) {
    if (iterationNames.has(dependencyName)) return true;
  }
  return false;
};

const getIteratedCollection = (loopContext: EsTreeNode): EsTreeNode | null => {
  if (isNodeOfType(loopContext, "ForOfStatement") || isNodeOfType(loopContext, "ForInStatement")) {
    return loopContext.right as EsTreeNode;
  }
  if (
    isNodeOfType(loopContext, "CallExpression") &&
    isNodeOfType(loopContext.callee, "MemberExpression")
  ) {
    return loopContext.callee.object as EsTreeNode;
  }
  return null;
};

const isBoundedConstantCollection = (collection: EsTreeNode): boolean => {
  const stripped = stripParenExpression(collection);
  if (isScreamingSnakeCaseConstantReceiver(stripped)) return true;
  if (isSmallInlineLiteralArray(stripped)) return true;
  if (isNodeOfType(stripped, "Identifier")) {
    const resolved = getResolvedInitializer(stripped);
    if (resolved && !resolved.isDefault && isSmallInlineLiteralArray(resolved.initializer)) {
      return true;
    }
  }
  return false;
};

// `AGENT_OPTIONS.map(({ field }) => managed?.includes(field))` — when EVERY
// enclosing loop iterates a fixed module constant (SCREAMING_SNAKE_CASE
// name or a small array literal), the lookup runs a small bounded number of
// times: total work is O(k·n) for constant k, which a hoisted Set cannot
// beat — building it already costs O(n). Any unbounded enclosing loop
// (plain for/while, or iteration over data) voids the bound and keeps the
// diagnostic.
const isLookupBoundedByConstantIteration = (lookupCall: EsTreeNode): boolean => {
  let sawBoundedLoop = false;
  let ancestor: EsTreeNode | null | undefined = lookupCall.parent;
  while (ancestor) {
    const isLoopStatement = LOOP_CONTEXT_STATEMENT_TYPES.has(ancestor.type);
    const isCallbackLoop =
      isNodeOfType(ancestor, "CallExpression") && isIterationCallbackCall(ancestor);
    if (isLoopStatement || isCallbackLoop) {
      const collection = getIteratedCollection(ancestor);
      if (!collection || !isBoundedConstantCollection(collection)) return false;
      sawBoundedLoop = true;
    }
    ancestor = ancestor.parent;
  }
  return sawBoundedLoop;
};

export const jsSetMapLookups = defineRule({
  id: "js-set-map-lookups",
  title: "Array lookup inside a loop",
  tags: ["test-noise"],
  severity: "warn",
  recommendation:
    "Use a `Set` or `Map` when you check for the same items over and over. `Array.includes`/`find` scans the whole list each time",
  create: (context: RuleContext) => {
    let loopDepth = 0;
    const visitors: RuleVisitors = {};
    for (const loopType of LOOP_TYPES) {
      visitors[loopType] = () => {
        loopDepth++;
      };
      visitors[`${loopType}:exit`] = () => {
        loopDepth--;
      };
    }

    const inspectLookupCall = (node: EsTreeNodeOfType<"CallExpression">): void => {
      if (
        !isNodeOfType(node.callee, "MemberExpression") ||
        !isNodeOfType(node.callee.property, "Identifier")
      )
        return;
      const methodName = node.callee.property.name;
      if (methodName !== "includes" && methodName !== "indexOf") return;
      if (methodName === "includes" && !hasSemanticsPreservingIncludesArguments(node)) return;
      if (
        methodName === "indexOf" &&
        (node.arguments.length !== 1 ||
          isNodeOfType(node.arguments[0], "SpreadElement") ||
          !isIndexOfResultUsedAsMembershipTest(node))
      ) {
        return;
      }
      const rawReceiver = node.callee.object;
      if (!rawReceiver) return;
      const receiver = stripParenExpression(rawReceiver);
      const isKnownNativeArray = isKnownNativeArrayReceiver(receiver);
      if (isKnownUserlandMembershipReceiver(receiver, methodName)) return;
      if (methodName === "includes" && node.arguments.length === 2 && !isKnownNativeArray) return;
      const query = node.arguments[0] as EsTreeNode | undefined;
      if (
        methodName === "indexOf" &&
        !isKnownSafeIndexOfQuery(query) &&
        (isKnownUnsafeIndexOfQuery(query, receiver) || isKnownUnsafeIndexOfReceiver(receiver))
      ) {
        return;
      }
      if (isLikelyStringReceiver(receiver, context.scopes)) return;
      if (isDeclaredStringReceiver(receiver)) return;
      if (isFreshArrayReceiver(receiver, context.scopes)) return;
      if (isNativeObjectKeysIterationReceiver(receiver, context.scopes)) return;
      if (isTypeScriptRestHelperLookup(node, receiver, context.scopes)) return;
      if (isSmallInlineLiteralArray(receiver)) return;
      if (isScreamingSnakeCaseConstantReceiver(receiver)) return;
      if (isSmallFixedListMember(receiver)) return;
      if (isSubstringSearchLiteral(query)) return;
      if (isIndexedArrayElementWithStringArgument(receiver, query)) return;
      const resolvedInitializer = getResolvedInitializer(receiver);
      if (resolvedInitializer) {
        if (isLikelyStringReceiver(resolvedInitializer.initializer, context.scopes)) return;
        if (
          !resolvedInitializer.isDefault &&
          isSmallInlineLiteralArray(resolvedInitializer.initializer)
        ) {
          return;
        }
      }
      if (isStringElementOfSplitIteration(receiver)) return;
      if (isReceiverDeclaredInNearestLoop(receiver, node)) return;
      if (isPerIterationReceiver(receiver, node)) return;
      if (isLookupBoundedByConstantIteration(node)) return;
      if (hasSameFunctionReturnTail(node, loopDepth)) return;
      // `splitHotkeyBinding(b).includes(k)` — the array is rebuilt on
      // every call, so there is nothing to hoist into a Set.
      if (
        isNodeOfType(receiver, "CallExpression") &&
        isNodeOfType(receiver.callee, "Identifier") &&
        receiver.callee.name.startsWith("split")
      ) {
        return;
      }
      if (
        methodName === "includes" &&
        node.arguments.length === REACT_MARKDOWN_SINGLE_VALUE_COUNT &&
        isNodeOfType(receiver, "Identifier") &&
        isReactMarkdownCodeClassname(receiver, context.scopes)
      ) {
        return;
      }
      context.report({
        node,
        message: `This scales poorly because \`array.${methodName}()\` inside a loop scans the whole list every time. Use a Set for constant-time lookups.`,
      });
    };

    visitors.CallExpression = (node: EsTreeNodeOfType<"CallExpression">) => {
      if (isIterationCallbackCall(node)) {
        loopDepth++;
        return;
      }
      if (loopDepth > 0) inspectLookupCall(node);
    };
    visitors["CallExpression:exit"] = (node: EsTreeNodeOfType<"CallExpression">) => {
      if (isIterationCallbackCall(node)) loopDepth--;
    };

    return visitors;
  },
});
