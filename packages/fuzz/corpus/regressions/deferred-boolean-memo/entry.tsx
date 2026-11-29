// rule: exhaustive-deps
// weakness: cross-file
// source: authored
// file-path: corpus/regressions/deferred-boolean-memo/entry.tsx
import { useMemo } from "react";
import { deferRender } from "./defer-render";

export const DocumentActions = ({ available }: { available: boolean }) => {
  const deferred = useMemo(() => {
    if (!available) return;
    return deferRender(() => null);
  }, [available ? true : false]);
  return <aside />;
};
