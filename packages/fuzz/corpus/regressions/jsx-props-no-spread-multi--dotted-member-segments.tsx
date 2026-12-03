// rule: jsx-props-no-spread-multi
// weakness: name-heuristic
// source: synthetic
// verdict: pass
const attributes = {
  "data.label": { id: "flat" },
  data: { label: { title: "nested" } },
};
export const field = <div {...attributes["data.label"]} {...attributes.data.label} />;
