---
"oxlint-plugin-react-doctor": patch
---

Resolve computed array method names before reporting direct mutation of React state. Read-only calls through constant keys stay quiet, and statically known mutating keys still report.
