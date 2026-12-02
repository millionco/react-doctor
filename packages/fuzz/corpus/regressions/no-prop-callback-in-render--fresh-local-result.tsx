// rule: no-prop-callback-in-render
// weakness: alias-guard
// source: authored regression
const makePanelOperations = (_onSelect: () => void) => ({ prepare: () => 0 });

export const Panel = ({ onSelect }: { onSelect: () => void }) => {
  const { prepare } = makePanelOperations(onSelect);
  prepare();
  return <section />;
};

export const InlinePanel = ({ onSelect }: { onSelect: () => void }) => {
  const { prepare, forwarded } = { prepare: () => {}, forwarded: onSelect };
  prepare();
  forwarded();
  return <section />;
};
