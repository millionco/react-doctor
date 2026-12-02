// rule: no-mutating-array-method-on-prop-or-hook-result
// verdict: pass
// source: authored private dispatcher argument regression

function RemoveFirst(data) {
  data.values.splice(0, 1);
}
var operations;
operations = [RemoveFirst];
export function applyToLocalData() {
  var run;
  run = operations[0];
  if (!run) return;
  run({ values: [] });
}
