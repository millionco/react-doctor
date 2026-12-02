// rule: no-side-effect-in-state-updater-function
// weakness: data-flow
import { useState } from "react";

export function Settings() {
  const [settings, setSettings] = useState({ panel: { expanded: false } });
  const expand = () => {
    setSettings((previous) => {
      const next = structuredClone(previous);
      next.panel.expanded = true;
      return next;
    });
  };
  return <button onClick={expand}>{String(settings.panel.expanded)}</button>;
}
