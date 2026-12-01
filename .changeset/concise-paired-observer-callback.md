---
"oxlint-plugin-react-doctor": patch
---

Recognize paired native observer cleanup when a concise mutation callback calls its owned refresh helper under stock React and JSX bindings. Keep reporting when scope disposal or a cleanup parameter can interrupt teardown.
