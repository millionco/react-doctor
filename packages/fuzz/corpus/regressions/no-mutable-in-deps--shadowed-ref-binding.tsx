// rule: no-mutable-in-deps
// weakness: name-heuristic
// source: synthetic binding identity regression
// verdict: pass

import { useEffect, useRef } from "react";

export const Snapshot = () => {
  const counter = useRef(0);

  function Counter({ counter }: { counter: { current: number } }) {
    useEffect(() => console.log(counter.current), [counter.current]);
    return null;
  }

  return <Counter counter={counter} />;
};
