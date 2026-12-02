---
"oxlint-plugin-react-doctor": patch
"react-doctor": patch
---

Recognize effect-owned window timeouts when a handler stores the new handle before calling a verified local React setter. Keep this result consistent across working-tree and snapshot scans.
