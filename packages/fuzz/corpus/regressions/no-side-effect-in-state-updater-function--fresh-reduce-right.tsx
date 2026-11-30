/**
 * Rule: no-side-effect-in-state-updater-function
 * Weakness: ownership
 * Source: Authored regression for private reverse reducer state construction.
 */
import { useState } from "react";

export const RefreshLabel = () => {
  const [{ text }, setLabel] = useState({ text: "", ready: false });
  const refresh = () => {
    setLabel(() => {
      const rows = [
        { key: "text", value: "First" },
        { key: "text", value: "Last" },
      ] as const;
      const next = rows.reduceRight(
        (record, row) => {
          record[row.key] = row.value;
          return record;
        },
        { text: "", ready: false },
      );
      next.ready = true;
      return next;
    });
  };
  return <button onClick={refresh}>{text}</button>;
};
