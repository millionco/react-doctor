// rule: effect-needs-cleanup
// weakness: cleanup-provenance
// source: synthetic native listener cleanup regression
import { useEffect } from "react";

export const ViewportListener = () => {
  useEffect(() => {
    const eventNames = ["resize", "orientationchange"];
    const reportResize = () => undefined;
    const disposers = eventNames.map((eventName) => {
      window.addEventListener(eventName, reportResize);
      return () => window.removeEventListener(eventName, reportResize);
    });
    return () => disposers.forEach((dispose) => dispose());
  }, []);
  return null;
};
