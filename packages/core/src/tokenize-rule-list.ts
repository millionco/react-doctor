// HACK: ESLint convention — text after ` -- ` on a disable comment is a
// human-readable description, not part of the rule list. Strip it before
// tokenizing so trailing prose like `-- read in render via useDebounce;
// user can type before commit` doesn't pollute rule matching (#159).
const stripDescriptionTail = (ruleList: string): string => {
  const descriptionIndex = ruleList.search(/(?:^|\s)--\s/);
  return descriptionIndex === -1 ? ruleList : ruleList.slice(0, descriptionIndex);
};

// Splits the rule-id section of a `*-disable*` comment into individual
// rule-key tokens, dropping the optional ` -- description` tail. Returns
// an empty array for an absent / whitespace-only / description-only list
// (which callers treat as "applies to every rule").
export const tokenizeRuleList = (ruleList: string | undefined): string[] => {
  const trimmed = ruleList?.trim();
  if (!trimmed) return [];
  const ruleSection = stripDescriptionTail(trimmed).trim();
  if (!ruleSection) return [];
  return ruleSection.split(/[,\s]+/).filter(Boolean);
};
