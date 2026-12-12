// rule: no-decorative-pulse
// verdict: pass
// weakness: owned-async-placeholder-copy
// source: synthetic

import { useEffect, useState } from "react";
import { loadPreview } from "./preview-provider";

export function PreviewPane() {
  const [pending, setPending] = useState(true);
  const [result, setResult] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await loadPreview();
        setResult(data);
      } finally {
        setPending(false);
      }
    };
    void load();
  }, []);

  return <section>{pending ? <span className="animate-pulse">Thinking…</span> : result}</section>;
}
