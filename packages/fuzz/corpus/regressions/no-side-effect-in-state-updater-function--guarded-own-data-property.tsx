// rule: no-side-effect-in-state-updater-function
// verdict: safe
import { useState } from "react";

export const Playlist = ({ changes }) => {
  const [, setState] = useState({ filters: {} });
  setState((previous) => {
    const original = previous.filters || {};
    const key = "visible";
    let draft = original;
    for (const visible of changes) {
      if (draft === original) draft = { ...original, visible: true };
      draft[key] = visible;
    }
    return { ...previous, filters: draft };
  });
};
