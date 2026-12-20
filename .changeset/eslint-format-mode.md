---
"@cptn-fizzbin/eslint-plugin": minor
---

`recommended` switches to a formatting-only mode (the new `format` config) when `oxlint` is a dependency, so ESLint formats and `@cptn-fizzbin/oxlint-plugin` lints. Add `customize({ oxlint })` to force it.
