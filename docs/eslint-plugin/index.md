---
order: 1
---

# @cptn-fizzbin/eslint-plugin

Shared ESLint 10 flat-config presets and custom rules. Each preset is exported
as a plain flat config array (`fizzbin.recommended`, `fizzbin.typescript`,
`fizzbin.codeStyle`, ...) that you spread into your `eslint.config.ts`, along
with the custom `@cptn-fizzbin/no-as-unknown-as` rule.

Source: `packages/@cptn-fizzbin/eslint-plugin`

## Installation

```sh
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

Requires Node `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Guides

- [Getting started](getting-started.md)
- [Concepts](concepts.md)
- [Configuration](configuration.md)
- [API and presets](api.md)
