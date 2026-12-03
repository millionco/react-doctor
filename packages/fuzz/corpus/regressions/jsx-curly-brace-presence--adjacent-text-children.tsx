// rule: jsx-curly-brace-presence
// weakness: wrapper-transparency
// source: synthetic
// verdict: pass
const Label = ({ children }: { children: React.ReactNode }) => (
  <output>{Array.isArray(children) ? children.length : 1}</output>
);

export const Example = () => <Label>left{"right"}</Label>;
