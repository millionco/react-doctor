// rule: no-broken-image-source
// verdict: pass
// weakness: missing-source-alternative
// source: synthetic

export const Tile = () => (
  <img srcSet="/tiles,regular.png 1x, /tiles,large.png 2x" alt="Tile preview" />
);
