// rule: no-array-index-deref-without-bounds-or-empty-guard
// weakness: value-proof
// source: synthetic audit regression
export const readRole = (input: unknown) => {
  const label = input;
  if (typeof label !== "string") return "";
  const text = `role::${label}::suffix`;
  return text.split("::")[2].trim();
};
