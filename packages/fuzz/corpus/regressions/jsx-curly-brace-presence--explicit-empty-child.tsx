// rule: jsx-curly-brace-presence
// weakness: wrapper-transparency
// source: synthetic
// verdict: pass
const EmptyLabel = ({ children }: { children?: string }) => (
  <label>{children === "" ? "Explicit empty label" : children}</label>
);

export const Example = () => <EmptyLabel>{""}</EmptyLabel>;
