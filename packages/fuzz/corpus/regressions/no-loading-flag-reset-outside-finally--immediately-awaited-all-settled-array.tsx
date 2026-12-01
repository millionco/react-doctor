// rule: no-loading-flag-reset-outside-finally
// weakness: iterable-protocol
// source: authored regression
// verdict: pass

import { useState } from "react";

export const TaskLoader = () => {
  const [loading, setLoading] = useState(false);
  const load = async () => {
    setLoading(true);
    const tasks = [Promise.resolve("ready"), Promise.reject("unavailable")];
    await Promise.allSettled(tasks);
    setLoading(false);
  };
  return (
    <button disabled={loading} onClick={load}>
      Refresh
    </button>
  );
};
