// rule: effect-needs-cleanup
// weakness: cleanup-provenance
// source: authored local Set-backed watcher
import { useEffect, useLayoutEffect, useState } from "react";
const useBrowserEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
interface Source {
  on: (name: string, handler: () => void) => void;
  off: (name: string, handler: () => void) => void;
}
class SubscriptionOwner {
  private current: Source | null = null;
  constructor() {
    this.current = null;
  }
  watch(next: Source | null) {
    this.current = next;
    if (this.current) {
      const source = this.current;
      const onChange = () => {};
      source.on("change", onChange);
      source.on("commit", onChange);
      return () => {
        source.off("change", onChange);
        source.off("commit", onChange);
      };
    }
    return undefined;
  }
}
export function useSubscription() {
  const listeners = new Set<() => void>();
  const source = {
    on(_event: string, fn: () => void) {
      listeners.add(fn);
    },
    off(_event: string, fn: () => void) {
      listeners.delete(fn);
    },
  };
  const [owner] = useState(() => new SubscriptionOwner());
  useBrowserEffect(() => {
    return owner.watch(source);
  }, [owner, source]);
}
