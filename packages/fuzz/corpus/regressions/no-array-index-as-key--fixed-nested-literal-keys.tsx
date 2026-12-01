// rule: no-array-index-as-key
// verdict: pass
// file-path: /react-doctor-fixtures/fixed-nested-literal-keys.tsx
// weakness: copy-tracking
// source: synthetic fixed nested collection with stock JSX
const entries = [
  { title: "February", changes: ["Updated the menu", "Added controls"] },
  { title: "January", changes: ["Added the menu"] },
];
const Changes = () => (
  <section>
    {entries.map(({ title, changes }) => (
      <article key={title}>
        <h2>{title}</h2>
        {changes.map((change, index) => (
          <p key={index}>{change}</p>
        ))}
      </article>
    ))}
  </section>
);
export function App() {
  return <Changes />;
}
