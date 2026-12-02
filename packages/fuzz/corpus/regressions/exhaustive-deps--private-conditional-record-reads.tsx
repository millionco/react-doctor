// rule: exhaustive-deps
// weakness: alias-guard
// source: authored private record projection regression
import { useMemo } from "react";

export const useCardSummary = (
  large: boolean,
  primary: string,
  alternate: string,
  rank: number,
) => {
  const card = large ? { label: primary, rank } : { label: alternate, rank: 0 };
  return useMemo(() => [card.label, card.rank], [large, primary, alternate, rank]);
};
