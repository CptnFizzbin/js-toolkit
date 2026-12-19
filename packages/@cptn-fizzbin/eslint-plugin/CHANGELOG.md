# @cptn-fizzbin/eslint-plugin

## 0.1.0

### Minor Changes

- 1b24700: Breaking: remove `configFactory`, `ConfigFactoryOptions` and the `configs` object. The flat configs are now exported directly on the default export and as named exports: `recommended`, `typescript`, `imports`, `pathAliases`, `codeStyle` (renamed from `codestyle`), `react`, `browser` and `node`. Spread the ones you need into your `eslint.config.ts`.
- a28a808: `imports` now reads the `#`-prefixed path aliases from the project's `package.json` `imports` (and `tsconfig.json` `paths`) and configures `import-x` to treat them as internal imports, ordering them with the `internal` group.
- 1b24700: `recommended` now registers `eslint-plugin-check-file` and enforces camelCase filenames for `.ts` and `.tsx` files, as documented. Override `check-file/filename-naming-convention` in a later config to change or disable it.

### Patch Changes

- b229051: Update dependencies
- a28a808: Update to use common eslint package
