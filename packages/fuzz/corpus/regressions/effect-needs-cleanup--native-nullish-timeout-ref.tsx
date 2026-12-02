// rule: effect-needs-cleanup
// weakness: alias-guard
// source: authored
// verdict: pass
import { useEffect, useRef } from "react";

export const TimerPreview = ({ refresh }: { refresh: (signal: AbortSignal) => void }) => {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const request = new AbortController();
    timer.current = setTimeout(() => refresh(request.signal), 250);
    return () => {
      request.abort();
      clearTimeout(timer.current ?? undefined);
    };
  }, [refresh]);
  return null;
};
