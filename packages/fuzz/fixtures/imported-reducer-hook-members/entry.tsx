import { useEffect } from "react";
import { useCounterDispatch } from "./support/use-counter-dispatch.js";

export const Counter = () => {
  const { count, increment } = useCounterDispatch();
  useEffect(() => {
    increment(1);
  }, []);
  return <output>{count}</output>;
};
