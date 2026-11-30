// rule: rules-of-hooks
// weakness: privately-mounted-component
// source: authored private function rendered through a named React DOM root
// verdict: safe
import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";

function _3D() {
  const [size] = useState(12);
  return createElement("svg", { width: size });
}

createRoot(document.body).render(createElement(_3D, {}));
