// rule: no-reset-all-state-on-prop-change
// weakness: control-flow
// source: synthetic unreachable effect setter

import { useEffect, useState } from "react";

export function Editor({
  documentId,
  readDocument,
}: {
  documentId: string;
  readDocument: (id: string) => void;
}) {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    readDocument(documentId);
    return;
    setDirty(false);
  }, [documentId, readDocument]);

  return <button onClick={() => setDirty(true)}>{dirty ? "Edited" : "Ready"}</button>;
}
