/**
 * Rule: effect-needs-cleanup
 * Weakness: ownership
 * Source: Authored regression for an immutable local external-store disposer.
 */
import { useCallback, useSyncExternalStore } from "react";

const subscribers = new Set<() => void>();
let count = 0;

const store = {
  subscribe(listener: () => void) {
    subscribers.add(listener);
    const unsubscribe = () => subscribers.delete(listener);
    return { unsubscribe };
  },
};

const readCount = () => count;

export const updateCount = (nextCount: number) => {
  count = nextCount;
  for (const notify of [...subscribers]) notify();
};

export const useCount = () => {
  const subscribe = useCallback((notify: () => void) => {
    const { unsubscribe: dispose } = store.subscribe(notify);
    return dispose;
  }, []);
  return useSyncExternalStore(subscribe, readCount, readCount);
};
