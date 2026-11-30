import { useCallback, useSyncExternalStore } from "react";

const subscribers = new Set<() => void>();
let currentCount = 0;

const store = {
  subscribe(listener: () => void) {
    subscribers.add(listener);
    return { unsubscribe: () => subscribers.delete(listener) };
  },
};

const getCount = () => currentCount;

export const updateCount = (count: number) => {
  currentCount = count;
  for (const notify of [...subscribers]) notify();
};

export const useCount = () => {
  const subscribe = useCallback((notify: () => void) => {
    const { unsubscribe: dispose } = store.subscribe(notify);
    return dispose;
  }, []);
  return useSyncExternalStore(subscribe, getCount, getCount);
};
