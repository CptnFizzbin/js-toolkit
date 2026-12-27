---
order: 1
---

# @cptn-fizzbin/oxlint-plugin

Oxlint port of [`@cptn-fizzbin/eslint-plugin`](../eslint-plugin/index.md): shared
Oxlint configs and the custom `@cptn-fizzbin/no-as-unknown-as` rule.

Source: `packages/@cptn-fizzbin/oxlint-plugin`

## Installation

```sh
yarn add -D @cptn-fizzbin/oxlint-plugin oxlint oxlint-tsgolint
```

| Peer dependency   | Version                                  |
|-------------------|------------------------------------------|
| `oxlint`          | `>=1.98.0`                               |
| `oxlint-tsgolint` | `>=7.0.2008` (optional, type-aware rules) |

## Getting started

```ts
// oxlint.config.ts
import fizzbin from "@cptn-fizzbin/oxlint-plugin"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [fizzbin.configs.recommended],
})
```

## Guides

- [Concepts](concepts.md)
- [Presets](presets.md)
- [Formatting](formatting.md)
