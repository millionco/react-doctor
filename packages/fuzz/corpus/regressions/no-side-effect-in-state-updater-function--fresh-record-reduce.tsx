/**
 * Rule: no-side-effect-in-state-updater-function
 * Weakness: ownership
 * Source: Authored regression for reducer-local state construction.
 *
 * Every updater invocation builds a separate record. The reducer writes to
 * its seed, returns it, and the updater finalizes the record before returning.
 */
import { useState } from "react";

export function RefreshLabel() {
  const [{ text }, setLabel] = useState({ text: "", ready: false });
  const refresh = () => {
    setLabel(() => {
      const rows = [{ key: "text", value: "Ready" }] as const;
      const next = rows.reduce(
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
}
