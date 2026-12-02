// rule: effect-needs-cleanup
// weakness: cleanup-provenance
// source: authored shared window timer lifecycle regression
// react-major: 18

import { createElement, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

function TimerPanel({ report }: { report: (name: string) => void }) {
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let handle: ReturnType<typeof setTimeout>;
    const onFocus = () => {
      clearTimeout(handle);
      handle = setTimeout(() => report("focus"), 20);
      setPending(true);
    };
    const onBlur = () => {
      clearTimeout(handle);
      handle = setTimeout(() => report("blur"), 20);
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    return () => {
      clearTimeout(handle);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
    };
  }, [report]);
  return pending ? null : createElement("div", {}, "waiting");
}

export function mount(container: Element, report: (name: string) => void) {
  const root = createRoot(container);
  root.render(createElement(TimerPanel, { report }));
  return () => root.unmount();
}
