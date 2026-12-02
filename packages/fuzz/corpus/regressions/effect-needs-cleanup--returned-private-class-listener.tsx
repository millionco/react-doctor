// rule: effect-needs-cleanup
// weakness: cleanup-provenance
import { useEffect, useState } from "react";

export const Panel = () => {
  const [pressed, setPressed] = useState(false);
  const listener = () => setPressed(true);
  class Registration {
    watch() {
      document.addEventListener("keydown", listener);
      return () => document.removeEventListener("keydown", listener);
    }
  }
  useEffect(() => new Registration().watch(), []);
  return <output>{String(pressed)}</output>;
};
