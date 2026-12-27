---
order: 2
---

# Concepts

Part of [`@cptn-fizzbin/eslint-plugin`](index.md).

**Flat config arrays.** Every preset is a `readonly ConfigObject[]`. Spread the
ones you want into your config array; later entries win, so put your own
overrides last. Nothing is auto-selected for you.

**Project detection.** `recommended` (module type), `imports` and `pathAliases` (the latter two read path
aliases) read the
nearest `package.json` above `process.cwd()` (and the `tsconfig.json` beside it)
when loaded. Run ESLint from the package directory so detection sees the right
project. The `detect*` helpers are exported for deciding what to include.

**ESM-aware globals.** `recommended` bans `__dirname`/`__filename` only in
files that actually run as ESM: always `.mjs`/`.mts`; plain `.js/.jsx/.ts/.tsx`
only when `"type": "module"`; never `.cjs`/`.cts`.

**Custom rules.** The plugin object exposes `no-as-unknown-as`, which reports
`x as unknown as T` double assertions. It is registered under the
`@cptn-fizzbin` prefix and enabled as `error` by the `typescript` preset.

**Oxlint hybrid.** When `oxlint` is a dependency of the nearest `package.json`
or any `package.json` above it, `recommended` becomes the `format` preset:
`@stylistic` formatting and import ordering only, with no lint rules, so
ESLint formats and [Oxlint](../oxlint-plugin/index.md) lints. Override with
`customize({ oxlint: true | false })`.
