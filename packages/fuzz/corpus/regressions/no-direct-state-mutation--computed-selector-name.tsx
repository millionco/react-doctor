// rule: no-direct-state-mutation
// weakness: dynamic-computed
// source: authored false-positive audit regression
import { useState } from "react";

export function List() {
  const [items, setItems] = useState([1, 2, 3]);
  const push = "slice";
  const trim = () => setItems(items[push](1));
  return <button onClick={trim}>{items.length}</button>;
}
