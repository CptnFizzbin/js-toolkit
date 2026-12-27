---
order: 4
---

# Formatting

Part of [`@cptn-fizzbin/oxlint-plugin`](index.md).

`codeStyle` runs the ESLint plugin's `@stylistic` rules and an equivalent
import order (`perfectionist/sort-imports`) inside Oxlint, so no ESLint is
needed. It is how this repository is linted and formatted.

## `package.json` style

Oxlint cannot lint JSON. `@cptn-fizzbin/oxlint-plugin/package-json` is an ESLint
flat config with `eslint-plugin-package-json`'s `recommended` and `stylistic`
rules; this repo uses it in the root `eslint.config.ts` and each workspace runs
`eslint package.json`.

## Hybrid with ESLint

Some teams prefer ESLint as the formatter. `codeStyle` turns itself off when
`@cptn-fizzbin/eslint-plugin` is a dependency, and instead
[`@cptn-fizzbin/eslint-plugin`](../eslint-plugin/index.md)'s `recommended` switches to a
formatting-only mode. Use these scripts (the root `lint`/`fix` pick them up
through `*:lint` / `*:fix`):

```jsonc
{
  "format": "eslint .",
  "format:fix": "yarn format --fix",
  "format:lint": "yarn format",
  "code:fix": "oxlint --fix",
  "code:lint": "oxlint"
}
```
