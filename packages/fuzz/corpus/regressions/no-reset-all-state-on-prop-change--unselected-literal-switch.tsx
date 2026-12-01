// rule: no-reset-all-state-on-prop-change
// weakness: switch reachability
// source: authored regression
// verdict: pass

import { useEffect, useState } from "react";

export const Editor = ({ id }: { id: string }) => {
  const [draft, setDraft] = useState(false);
  useEffect(() => {
    switch ("layout") {
      case "layout":
        break;
      case "data":
        setDraft(false);
        break;
    }
  }, [id]);
  return <div>{draft ? id : null}</div>;
};
