---
order: 3
---

# Presets

Part of [`@cptn-fizzbin/oxlint-plugin`](index.md).

| Preset | Summary |
|--------|---------|
| `recommended` | `base` + `esm` + `imports`, plus `typescript`, `filenames`, `react`, `pathAliases` when detected |
| `base` | Ignores build output; `correctness` category; the `@eslint/js` rules outside `correctness` (`no-empty`, `no-var`, `prefer-const`, ...), `eqeqeq`, `no-console`, `no-eval`, `no-shadow`, `max-depth` 4, `max-classes-per-file` 1, `default-case` |
| `esm` | Bans `__dirname`/`__filename` in ESM files |
| `typescript` | `typescript` plugin, type-aware (`switch-exhaustiveness-check`, `consistent-type-exports`), consistent type imports, `no-explicit-any` and the other typescript-eslint recommended rules, `_`-prefixed unused vars allowed, all `correctness` rules on (including `no-floating-promises` and other type-checked ones), `@cptn-fizzbin/no-as-unknown-as` |
| `filenames` | camelCase `.ts`/`.tsx` filenames via `unicorn/filename-case`, `**/routes/**` exempt |
| `codeStyle` | Your `@stylistic` rules + import order via JS plugins (`@stylistic/eslint-plugin`, `perfectionist`); off when Prettier or `@cptn-fizzbin/eslint-plugin` is detected |
| `imports` | `import` plugin: no cycles, no duplicates, extensions, first/newline-after-import |
| `pathAliases` | `prefer-alias` from `package.json` `imports` / `tsconfig` `paths` |
| `react` | `react` plugin incl. hooks rules, React 19 |
| `browser`, `node` | Environment globals (`browser` also enables type-aware linting) |
