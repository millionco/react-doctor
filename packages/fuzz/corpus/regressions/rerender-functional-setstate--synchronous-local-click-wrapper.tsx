// rule: rerender-functional-setstate
// verdict: pass
// weakness: control-flow
// source: synthetic audit regression
// fixture-context: isolated
import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  const then = (callback: () => void) => callback();
  return <button onClick={() => then(() => setCount(count + 1))}>{count}</button>;
}
