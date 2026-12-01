// rule: no-side-effect-in-state-updater-function
// weakness: copy-tracking
// source: authored private factory draft regression
import { useState } from "react";

const makeDraft = (title: string) => ({ item: { ready: false, title } });

export const useDraft = (title: string) => {
  const [, setDraft] = useState(() => makeDraft(title));
  return () =>
    setDraft(() => {
      const next = makeDraft(title);
      next.item.ready = true;
      return next;
    });
};
