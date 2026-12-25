---
"@cptn-fizzbin/eslint-plugin": minor
"@cptn-fizzbin/oxlint-plugin": minor
---

Ship ESM only. The CommonJS build is removed: it could not be loaded where it
reached a dependency that uses top-level `await`.
