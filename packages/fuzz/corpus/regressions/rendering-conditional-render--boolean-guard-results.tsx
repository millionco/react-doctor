// rule: rendering-conditional-render
// verdict: pass
// weakness: expression-results
// source: synthetic audit regression

export const RowList = ({ ready, count }: { ready: boolean; count: number }) => {
  const rowCount = ready ? count > 0 : false;
  return <section>{rowCount && <p>Rows available</p>}</section>;
};
