import { useEffect, useState } from "react";

interface SummaryStatusProps {
  recordId: string;
  loadSummary: (recordId: string) => Promise<string>;
}

export const SummaryStatus = ({ recordId, loadSummary }: SummaryStatusProps) => {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let retired = false;
    void (async () => {
      setLoading(true);
      try {
        await loadSummary(recordId);
      } finally {
        if (!retired) setLoading(false);
      }
    })();
    return () => {
      retired = true;
    };
  }, [recordId, loadSummary]);

  return <div aria-busy={loading}>{recordId}</div>;
};
