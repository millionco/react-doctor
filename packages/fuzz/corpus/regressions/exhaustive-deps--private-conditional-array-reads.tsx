// rule: exhaustive-deps
// weakness: alias-guard
// source: authored private array projection regression
import { useMemo } from "react";

export const useChoiceSummary = (enabled: boolean, selected: string, fallback: string) => {
  const choices = enabled ? [selected] : [fallback, "default"];
  return useMemo(() => [choices.length, choices[0], "choice"], [enabled, selected, fallback]);
};
