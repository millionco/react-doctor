// rule: no-array-index-deref-without-bounds-or-empty-guard
// source: synthetic private regex ownership regression
const headerMarker = /^[=>]+/;
const prefixTag = /^#+/;

export const countPrefixIndent = (input: string) => {
  const leading = input.slice(0, 12);
  if (typeof leading !== "string") return 0;

  headerMarker.test(leading);
  const remaining = leading.replace(prefixTag, "");
  return /^ */.exec(remaining)![0].length;
};
