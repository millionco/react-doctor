// rule: no-render-return-value
// weakness: closed-local-render-facade
// source: synthetic audit regression
const ReactDOM = { render: () => 17 };

export const label = ReactDOM.render(<span>preview</span>, root);
