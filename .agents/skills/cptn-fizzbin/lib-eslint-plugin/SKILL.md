---
name: lib-eslint-plugin
description: Shared ESLint 10 flat-config presets and custom rules via @cptn-fizzbin/eslint-plugin, exported as plain flat configs. Use when creating or editing an eslint.config.ts, composing configs from fizzbin.recommended/typescript/react/node/browser/imports/codeStyle/pathAliases, overriding rules, debugging why a rule is (not) applied, or handling the @cptn-fizzbin/no-as-unknown-as rule.
---

# @cptn-fizzbin/eslint-plugin

Flat-config presets for ESLint 10. Each preset is a plain `ConfigObject[]`
exported on the default export (`fizzbin.recommended`, `fizzbin.typescript`,
`fizzbin.codeStyle`, ...). There is no config factory and nothing is
auto-selected: spread the presets your project needs.

## Installation

```sh
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

Peer dependency: `eslint` `^10.0.0`. All third-party plugins (typescript-eslint,
import-x, stylistic, react, react-hooks, import-alias) are regular
dependencies of this package — do not install them separately.

## Quick start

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

Add `...fizzbin.pathAliases` for projects that define aliases, `...fizzbin.react`
for React projects, and project overrides last. Skip `codeStyle` when using
Prettier.

## When to read what

- [api-configs.md](api-configs.md) — load to see what each preset enables,
  recommended ordering, or to combine `browser`/`node` configs with `files`.
- [api-detection.md](api-detection.md) — load for `detect*` helpers,
  `createRecommendedConfig` and the full export list.
- [rule-no-as-unknown-as.md](rule-no-as-unknown-as.md) — load when handling the
  `@cptn-fizzbin/no-as-unknown-as` rule or using the plugin standalone.
- [gotchas.md](gotchas.md) — load when a rule is (not) applied unexpectedly,
  or for cwd, projectService, filename and Prettier pitfalls.
