// rule: no-effect-chain
// weakness: control-flow

import { useEffect, useState } from "react";

export function ReportHeading({ length }: { length: number }) {
  const [options, setOptions] = useState({ group: "all", density: "compact", length: 0 });
  const [heading, setHeading] = useState("");

  useEffect(() => setOptions((previous) => ({ ...previous, length })), [length]);
  useEffect(
    () => setHeading(options.group + " / " + options.density),
    [options.group, options.density],
  );

  return (
    <h2>
      {heading} ({options.length})
    </h2>
  );
}
