// rule: no-derived-state,no-derived-state-effect
// weakness: library-idiom
// verdict: fail
// source: synthetic
// fixture-context: isolated
import { useEffect, useRef, useState } from "react";

export const Sidebar = ({ selected }) => {
  const [expanded, setExpanded] = useState(selected);
  const writeExpanded = (next) => setExpanded(next);
  const latest = useRef({ writeExpanded });
  // oxlint-disable-next-line react/refs -- regression requires writer storage
  latest.current = { writeExpanded };
  const toggle = (event) => {
    event.preventDefault();
    writeExpanded(!expanded);
  };
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- regression requires prop reseeding
    setExpanded(selected);
  }, [selected]);
  return (
    <button type="button" onDoubleClick={toggle}>
      {expanded ? "Expanded" : "Collapsed"}
    </button>
  );
};
