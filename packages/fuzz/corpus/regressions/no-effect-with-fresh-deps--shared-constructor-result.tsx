// rule: no-effect-with-fresh-deps
// weakness: alias-guard
// source: synthetic shared constructor result regression
// verdict: pass

import { useEffect } from "react";

const sharedOptions = { mode: "auto" };

function Options() {
  return sharedOptions;
}

export const Panel = () => {
  const options = new Options();
  useEffect(() => console.log(options.mode), [options]);
  return null;
};
