---
"react-doctor": patch
"eslint-plugin-react-doctor": patch
"oxlint-plugin-react-doctor": patch
---

Avoid warning on a UI state reset when a rendered button starts a request with its own cleanup dependencies. Keep warning when the component can lose its pending request controller or the cleanup and reset have the same dependencies.
