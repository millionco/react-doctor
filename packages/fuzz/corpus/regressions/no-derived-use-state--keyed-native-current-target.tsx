// rule: no-derived-useState
// verdict: pass
// weakness: copy-tracking
// source: synthetic
// fixture-context: isolated
import { useState } from "react";

interface Entry {
  id: string;
  description: string;
}

const EditDescription = ({ entry }: { entry: Entry }) => {
  const [description, setDescription] = useState(entry.description);
  return (
    <textarea value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
  );
};

export const EntryScreen = ({ entry }: { entry: Entry }) => (
  <EditDescription key={entry.id} entry={entry} />
);
