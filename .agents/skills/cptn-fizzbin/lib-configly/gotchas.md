# Configly gotchas and common patterns

## Gotchas

- **Unset variables throw by default.** `${VAR}` / `$VAR` / `$!env{VAR}` with
  no value (or an empty one) throws `Cannot resolve config value at "<key>"`.
  Use `${VAR:-x}` (also covers empty), `${VAR:!x}` (only unset), `$!?env{VAR}`
  (optional → `undefined`), or `envVariables({ throwWhenUndefined: false })`.
- **Resolved values are strings** unless cast: `${PORT:-8080|int}`, `|bool`.
  Casts are only allowed on whole-value tokens.
- **`$NAME` only matches UPPER_SNAKE** (`[A-Z_][A-Z0-9_]*`) and takes no
  default/cast; `${…}` and `$!env{…}` accept any name.
- **`$!name{…}` is reserved.** Escape literal text as `\$!name{…}` / `\${VAR}`
  (in YAML double quotes: `"\\$!…"`). A malformed `$!name{…}` or an unknown
  provider throws; a bare `$!` is literal.
- Tokens resolve after all `parseValue` plugins regardless of order, are
  never re-scanned, and error messages never contain secret values.
- **Arrays are concatenated (and de-duplicated) across files, not replaced** —
  merging uses `ts-deepmerge` defaults. Keep a list in a single file.
- `serviceOverrides` and `resolveFilepath` work in `onFileLoaded`, so they do
  **nothing under `parseData`** (no files are loaded).
- `serviceOverrides` returns `undefined` when the current service has no
  entry; in a later file that **overrides** an earlier file's value. Objects
  mixing `$service` keys with normal keys throw.
- A required file that is missing throws
  `Required config file not found: <path>`.
  YAML parse errors and non-object YAML roots always throw, even for optional
  files.
- Relative `configFiles` paths resolve against `process.cwd()`; build absolute
  paths from `import.meta.dirname` for predictable behaviour.
- Schema failures throw `Error('Config validation failed:\n- a.b: message …')`
  and are also sent to `logger.error`.
- The default logger is a **no-op**; pass `logger: console` to debug loading.

## Common patterns

**Optional secrets that may be unset** — mark them optional so Zod
`.optional()` / `.default()` apply:

```yaml
db:
  password: $!?env{DB_PASSWORD}   # undefined when unset
```

```ts
await loadConfig({
  configFiles: ['config.yaml'],
  plugins: [plugins.envVariables()],
  schema: z.object({
    db: z.object({ url: z.string(), password: z.string().optional() }),
  }),
});
```

(`emptyStringAsUndefined: true` additionally turns `''` into `undefined`.)

**Tolerate missing env vars** —
`plugins.envVariables({ throwWhenUndefined: false })` resolves them to `''`.

**One shared file, many services** and **paths relative to the YAML file**:
see [plugins.md](plugins.md).
