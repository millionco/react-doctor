// rule: rules-of-hooks
// weakness: private-member
// source: independently authored private instance field renderer regression

import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";

class Provider {
  render = () => {
    const [size] = useState(12);
    return createElement("svg", { width: size });
  };
}
const provider = new Provider();
createRoot(document.body).render(createElement(provider.render, {}));
