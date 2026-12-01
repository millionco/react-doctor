// rule: no-pass-live-state-to-parent
// verdict: safe
// weakness: control-flow
// source: synthetic live-state payload branch regression

import { useState, useEffect } from "react";
export function Cart({ onChange, enabled }) {
  const [amount] = useState(0);
  useEffect(() => {
    onChange(false ? amount : "ready");
  }, [amount, onChange]);
  return null;
}
