---
"oxlint-plugin-react-doctor": patch
"react-doctor": patch
---

Avoid an exhaustive-deps warning for a live field read in a callback when a private React ref keeps the same guarded object across renders. Preserve warnings for snapshots, effect setup reads, and unproven ref initialization.
