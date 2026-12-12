// rule: no-effect-event-in-deps
// verdict: pass
// weakness: control-flow
// source: synthetic replacement with an ordinary callback before the dependency list

import { useEffect, useEffectEvent } from "react";

const fallback = () => {};

export function Panel() {
  let stored = useEffectEvent(() => {});
  stored = fallback;
  useEffect(() => stored(), [stored]);
  return <div />;
}
