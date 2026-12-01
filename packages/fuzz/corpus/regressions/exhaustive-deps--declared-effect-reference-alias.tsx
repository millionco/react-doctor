// rule: exhaustive-deps
// weakness: alias-guard
// source: authored effect dependency reference-identity regression
// verdict: pass

import { useEffect } from "react";

export function Panel({
  model,
  onRead,
}: {
  model: { name: string };
  onRead: (name: string) => void;
}) {
  const view = model;
  useEffect(() => onRead(view.name), [model, onRead]);
  return null;
}
