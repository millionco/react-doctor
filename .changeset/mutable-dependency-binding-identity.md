---
"oxlint-plugin-react-doctor": patch
"eslint-plugin-react-doctor": patch
"react-doctor": patch
---

Resolve the actual bindings in `no-mutable-in-deps` so local values that share a browser global or React ref name do not trigger the rule.

Respect lexical shadowing in `no-effect-event-in-deps` so a regular callback can share an Effect Event's name without inheriting its diagnostic.
