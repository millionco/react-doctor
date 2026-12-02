// rule: no-derived-state
// weakness: control-flow
// source: authored numeric history regression
import { useEffect, useState } from "react";

export const useAccumulatedPoints = (input: unknown) => {
  const step = typeof input === "number" ? 2 : 1;
  const [points, setPoints] = useState(0);
  const add = (increment: number) => {
    const next = points + increment;
    setPoints(next);
  };
  useEffect(() => {
    add(step);
  }, [input]);
  return points;
};
