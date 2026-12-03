// rule: checked-requires-onchange-or-readonly
// verdict: pass
// fixture-context: isolated
// weakness: library-idiom
// source: synthetic uncontrolled checkbox with an explicitly undefined checked prop

import React from "react";

export function Field() {
  return <input type="checkbox" checked={void 0} defaultChecked />;
}
