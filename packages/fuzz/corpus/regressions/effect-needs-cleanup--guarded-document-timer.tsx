// rule: effect-needs-cleanup
// weakness: cleanup-provenance
import { useEffect } from "react";

export const Panel = ({ enabled }: { enabled: boolean }) => {
  useEffect(() => {
    if (enabled) {
      const onResize = () => {};
      const timer = setTimeout(() => {
        document.addEventListener("resize", onResize);
      }, 20);
      return () => {
        clearTimeout(timer);
        document.removeEventListener("resize", onResize);
      };
    }
  }, [enabled]);
  return null;
};
