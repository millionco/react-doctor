// rule: no-ref-callback-cleanup-before-react-19
// weakness: unreachable-ref-cleanup-return
// source: synthetic audit regression
import * as React from "react";

export function Item({ remove }: { remove: (item: HTMLDivElement | null) => void }) {
  return (
    <div
      ref={(node) => {
        while (false) {
          return () => remove(node);
        }
      }}
    />
  );
}
