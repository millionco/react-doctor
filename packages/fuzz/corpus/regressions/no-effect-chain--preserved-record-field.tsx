// rule: no-effect-chain
// weakness: control-flow

import { useEffect, useState } from "react";

export const FilterResults = ({ length }: { length: number }) => {
  const [options, setOptions] = useState({ group: "all", length: 0 });
  const [heading, setHeading] = useState("");

  useEffect(() => setOptions((previous) => ({ ...previous, length })), [length]);
  useEffect(() => setHeading(options.group), [options.group]);

  return (
    <h2>
      {heading} ({options.length})
    </h2>
  );
};
