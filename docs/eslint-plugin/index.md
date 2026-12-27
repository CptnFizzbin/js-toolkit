---
order: 1
---

# @cptn-fizzbin/eslint-plugin

Shared ESLint 9 flat-config presets and custom rules. Each preset is exported
as a plain flat config array (`fizzbin.recommended`, `fizzbin.typescript`,
`fizzbin.codeStyle`, ...) that you spread into your `eslint.config.ts`, along
with the custom `@cptn-fizzbin/no-as-unknown-as` rule.

Source: `packages/@cptn-fizzbin/eslint-plugin`

## Installation

```sh
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

| Peer dependency | Version  |
|-----------------|----------|
| `eslint`        | `^9.0.0` |

Third-party plugins (`typescript-eslint`, `eslint-plugin-import-x`,
`@stylistic/eslint-plugin`, `eslint-plugin-react`, `eslint-plugin-react-hooks`,
`eslint-plugin-check-file`, `@dword-design/eslint-plugin-import-alias`) are
regular dependencies and install automatically. Node `^22.24.0 || ^24.22.1 || >=26.12.1`
is required.

## Getting started

```ts
// eslint.config.ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.codeStyle,
]
```

Add presets as needed and put project overrides last:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.codeStyle,
  ...fizzbin.react,
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
      "max-classes-per-file": "off",
    },
  },
]
```

## Guides

- [Concepts](concepts.md)
- [Configuration](configuration.md)
- [API and presets](api.md)
