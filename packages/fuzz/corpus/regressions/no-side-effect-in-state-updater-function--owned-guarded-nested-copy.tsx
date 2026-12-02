// rule: no-side-effect-in-state-updater-function
// weakness: copy-tracking
// source: authored guarded React updater ownership regression
// react-major: 18

import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";

function Panel() {
  const [state, setState] = useState(() => ({
    ready: true,
    items: { open: false, closed: false },
  }));
  function toggle() {
    setState((previous) => {
      let next = previous;
      if (next === previous) next = { ...previous, items: { ...previous.items } };

      next.items.open = true;
      return next;
    });
  }
  return createElement("button", { onClick: toggle }, state.items.open ? "open" : "closed");
}

export function mount(node: Element) {
  const root = createRoot(node);
  root.render(createElement(Panel, {}));
  return () => root.unmount();
}
