// rule: exhaustive-deps
// verdict: safe
import { useEffect, useMemo, useRef } from "react";

const defer = (read, delay = 50) => {
  let timer;
  return (value) => {
    clearTimeout(timer);
    timer = setTimeout(() => read(value), delay);
  };
};

export const useSelectionPreview = ({ preview }) => {
  const latest = useRef(preview);
  useEffect(() => {
    latest.current = preview;
  }, [preview]);
  return useMemo(
    () => (preview ? defer((value) => latest.current?.(value)) : undefined),
    [Boolean(preview)],
  );
};
