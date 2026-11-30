// rule: no-adjust-state-on-prop-change
// weakness: duplicate-warnings
// source: authored example of one write reached by multiple effects
// verdict: fail
import { useCallback, useEffect, useState } from "react";
function Cursor({ active, expanded }) {
  const [index, setIndex] = useState(-1);
  const resetIndex = useCallback(() => {
    setIndex(0);
  }, []);
  useEffect(() => {
    if (active) resetIndex();
  }, [active, resetIndex]);
  useEffect(() => {
    if (expanded) resetIndex();
  }, [expanded, resetIndex]);
  return <button onClick={() => setIndex(1)}>{index}</button>;
}
