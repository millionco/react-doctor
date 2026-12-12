// rule: no-effect-with-fresh-deps
// weakness: shared-class-constructor-result
// source: synthetic audit regression
import { useEffect } from "react";

const shared = { name: "shared" };

class Session {
  constructor() {
    return shared;
  }
}

export function Panel() {
  useEffect(() => observe(), [new Session()]);
  return null;
}
