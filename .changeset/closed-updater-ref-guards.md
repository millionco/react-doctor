---
"oxlint-plugin-react-doctor": patch
"eslint-plugin-react-doctor": patch
"react-doctor": patch
---

Avoid reporting unreachable side effects when a state updater and a helper check opposite values on the same private React ref. Keep reporting reachable side effects and cases where a redirected React import or a runtime write invalidates the ref proof.
