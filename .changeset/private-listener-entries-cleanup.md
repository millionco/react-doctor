---
"oxlint-plugin-react-doctor": patch
"eslint-plugin-react-doctor": patch
---

Avoid an `effect-needs-cleanup` false positive when an effect registers and removes native event listeners from the same private snapshot of event names and functions.
