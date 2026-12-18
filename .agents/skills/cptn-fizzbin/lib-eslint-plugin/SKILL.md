---
name: lib-eslint-plugin
description: Shared ESLint 9 flat-config presets and custom rules via @cptn-fizzbin/eslint-plugin, with auto-detection of TypeScript, React, Prettier, and path aliases. Use when creating or editing an eslint.config.ts, composing configs with configFactory or configs.recommended/typescript/react/node/browser/imports/codestyle/pathAliases, overriding rules, debugging why a rule is (not) applied, or handling the @cptn-fizzbin/no-as-unknown-as rule.
---

# @cptn-fizzbin/eslint-plugin

Flat-config presets for ESLint 9. One call to `configFactory()` returns a
`Linter.Config[]` tuned to the project it runs in (detected from the nearest
`package.json` found by walking up from `process.cwd()`).

## Installation

```sh
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

Peer dependency: `eslint` `^9.0.0`. All third-party plugins (typescript-eslint,
import-x, stylistic, react, react-hooks, import-alias) are regular
dependencies of this package — do not install them separately.

## Quick start

```ts
// eslint.config.ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default fizzbin.configFactory()
```

For options and overrides, see the example in
[api-config-factory.md](api-config-factory.md#example-with-options-and-overrides).

## When to read what

- [api-config-factory.md](api-config-factory.md) — load for `configFactory`
  options, defaults, output order, and an override example.
- [api-configs.md](api-configs.md) — load to see what each `configs.*` preset
  enables, or to combine `browser`/`node` configs with `files`.
- [api-detection.md](api-detection.md) — load for `detect*` helpers,
  `createRecommendedConfig` and the full export list.
- [rule-no-as-unknown-as.md](rule-no-as-unknown-as.md) — load when handling the
  `@cptn-fizzbin/no-as-unknown-as` rule or using the plugin standalone.
- [gotchas.md](gotchas.md) — load when a rule is (not) applied unexpectedly,
  or for cwd, projectService, filename and Prettier pitfalls.
