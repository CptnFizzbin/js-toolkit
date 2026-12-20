# @cptn-fizzbin/oxlint-plugin

Oxlint port of [`@cptn-fizzbin/eslint-plugin`](eslint-plugin.md): shared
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

## Concepts

**Config objects.** Each preset is one Oxlint config object; combine them via
`extends`, later entries win. `fizzbin.customize({...})` builds `recommended`
with profiles forced on/off or configured.

**Project detection.** Same as the ESLint plugin: `typescript`, `react`,
`pathAliases` and the ESM module type are detected from the nearest
`package.json` (and sibling `tsconfig.json`) above `process.cwd()`.

**JS plugins.** `no-as-unknown-as` and `prefer-alias` run as Oxlint JS plugins
(alpha upstream), referenced by package specifier so configs can be `extend`ed.

## Presets

| Preset | Summary |
|--------|---------|
| `recommended` | `base` + `esm` + `imports`, plus `typescript`, `filenames`, `react`, `pathAliases` when detected |
| `base` | Ignores build output; `correctness` category; `eqeqeq`, `no-console`, `no-eval`, `no-shadow`, `max-depth` 4, `max-classes-per-file` 1, `default-case` |
| `esm` | Bans `__dirname`/`__filename` in ESM files |
| `typescript` | `typescript` plugin, type-aware (`switch-exhaustiveness-check`, `consistent-type-exports`), consistent type imports, `_`-prefixed unused vars allowed, `@cptn-fizzbin/no-as-unknown-as` |
| `filenames` | camelCase `.ts`/`.tsx` filenames via `unicorn/filename-case`, `**/routes/**` exempt |
| `imports` | `import` plugin: no cycles, no duplicates, extensions, first/newline-after-import |
| `pathAliases` | `prefer-alias` from `package.json` `imports` / `tsconfig` `paths` |
| `react` | `react` plugin incl. hooks rules, React 19 |
| `browser`, `node` | Environment globals (`browser` also enables type-aware linting) |

## Hybrid with ESLint

`codeStyle` (`@stylistic`), `import-x/order` and `eslint-plugin-package-json`
have no Oxlint equivalent. They stay in ESLint: when `oxlint` is a dependency,
[`@cptn-fizzbin/eslint-plugin`](eslint-plugin.md)'s `recommended` switches to a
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
