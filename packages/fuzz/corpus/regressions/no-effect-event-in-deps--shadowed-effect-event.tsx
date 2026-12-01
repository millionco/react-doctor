// rule: no-effect-event-in-deps
// weakness: name-heuristic
// source: synthetic Effect Event binding regression
// verdict: pass

import { useEffect, useEffectEvent } from "react";

export const Selection = ({ onSelection }: { onSelection: () => void }) => {
  const onCommit = useEffectEvent(() => console.log("Selection committed"));
  useEffect(() => onCommit(), []);
  {
    const onCommit = onSelection;
    useEffect(() => onCommit(), [onCommit]);
  }
  return null;
};
