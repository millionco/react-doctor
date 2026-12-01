// rule: no-effect-with-fresh-deps
// weakness: control-flow
// source: synthetic dependency assignment regression
// verdict: pass

import { useEffect } from "react";

const stableOptions = { mode: "auto" };

export const Panel = () => {
  let options = { mode: "manual" };
  options = stableOptions;
  useEffect(() => console.log(options.mode), [options]);
  return null;
};
