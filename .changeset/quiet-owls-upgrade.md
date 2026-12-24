---
"@cptn-fizzbin/eslint-plugin": minor
---

Require ESLint 10. The plugin builds on `@eslint/js` 10, so ESLint 9 is no longer a supported peer.

The `react` config wraps `eslint-plugin-react` with `@eslint/compat`, because some of its rules crash on ESLint 10.
