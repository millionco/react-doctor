// rule: no-side-effect-in-state-updater-function
// weakness: alias-guard
// source: synthetic private Map updater
import { useState } from "react";

export const Screen = ({ keyName }: { keyName: string }) => {
  const [values, setValues] = useState(() => new Map<string, boolean>());
  const update = () =>
    setValues((previous) => {
      let next = null;
      if (previous.get(keyName)) {
        next = next || new Map(previous);
        next.set(keyName, false);
      }
      return next || previous;
    });
  return <button onClick={update}>{String(values.get(keyName))}</button>;
};
