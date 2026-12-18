# Gotchas

- Detection uses `process.cwd()`, not the config file's location. Run `eslint`
  from the package directory (each workspace's `yarn eslint` does), or pass
  explicit flags.
- `configs.pathAliases` and `configs.recommended` are computed from
  `process.cwd()` **when the module is imported**. When both `package.json`
  `imports` and `tsconfig.json` `paths` define an alias, `package.json` wins —
  prefer defining aliases in `package.json` only. The internal
  `FIZZBIN_PATH_ALIASES` process warning for this conflict is not emitted
  through `configFactory` or `configs.pathAliases` (both resolve with
  `warn=false`), so the conflict is silent.
- `typescript` and `browser` enable `projectService`; every linted TS file must
  be covered by a `tsconfig.json`, or ESLint reports a parsing error.
- `recommended` registers `check-file` and enforces camelCase filenames for
  `.ts`/`.tsx` files (middle extensions such as `.test` are ignored). Override
  `check-file/filename-naming-convention` in a later config to change it.
- For TS files `default-case` is off in favour of
  `@typescript-eslint/switch-exhaustiveness-check`.
- Unused vars/args/caught errors are allowed only with a `_` prefix.
- If Prettier is detected, `codestyle` is silently skipped; pass
  `codestyle: true` to force it.
