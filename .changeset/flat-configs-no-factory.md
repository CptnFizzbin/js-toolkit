---
"@cptn-fizzbin/eslint-plugin": minor
---

Breaking: remove `configFactory`, `ConfigFactoryOptions` and the `configs` object. The flat configs are now exported directly on the default export and as named exports: `recommended`, `typescript`, `imports`, `pathAliases`, `codeStyle` (renamed from `codestyle`), `react`, `browser` and `node`. Spread the ones you need into your `eslint.config.ts`.
