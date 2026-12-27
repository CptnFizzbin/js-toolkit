---
order: 3
---

# Plugins

Part of [`@cptn-fizzbin/configly`](index.md).

A plugin is an object implementing any of these optional, possibly async,
hooks (`ConfiglyPluginObject`):

| Hook | Called | Purpose |
|---|---|---|
| `onFileLoaded(config, ctx & { filePath })` | Once per file, before merging | Mutate the file's object; knows which file it came from. |
| `afterMerged(config, ctx)` | Once, after merging | Mutate the merged object. |
| `parseValue(value, ctx & { path })` | For every node, root first | Return a replacement value. `path` is the config key path, e.g. `db.hosts[0]`. |

`ctx` is a `ConfiglyContext`: `{ logger, emptyStringAsUndefined }`.

A plugin may also carry `providers` (see [Provider tokens](provider-tokens.md)).

`plugins` is an array whose entries may also be factories
`(ctx: PluginContext) => ConfiglyPluginObject` (`ConfiglyPluginFactory`). Each
factory is called once
with `{ configly, logger }` (the `Configly` object and the logger in use,
defaults applied), so the logger can be passed down:

```ts
plugins: [plugins.envVariables(), ({ logger }) => myPlugin({ logger })]
```

## Built-in plugins

The built-ins are also available grouped as `plugins.envVariables()`,
`plugins.serviceOverrides()` and `plugins.resolveFilepath()`.

#### `envVariables(options?)`

Configures the built-in `env` provider, which is always registered. These are
equivalent: `$!env{VAR}`, `${VAR}` and `$VAR`. `${VAR:-default}` and
`${VAR:!default}` follow the [provider token table](provider-tokens.md).

| Option | Default | Description |
|---|---|---|
| `processEnv` | `process.env` | Variable source; override in tests. |
| `throwWhenUndefined` | `true` | A missing variable (or an empty one without a default) throws. When `false`, a missing variable resolves to `''`. |

Notes:

- `$VAR` only matches upper-case names (`[A-Z_][A-Z0-9_]*`); `${…}` and
  `$!env{…}` accept any variable name.
- Resolved values are strings unless cast; use `|int` / `|bool` or
  `z.coerce.number()`.
- `$!name{…}` is a reserved prefix: write `\$!name{…}` for literal text.

#### `serviceOverrides({ service, ignoreKeys? })`

Lets one shared file carry different values per service. Any object whose
keys start with `$` is treated as a map of service name → value:

```yaml
timeout:
  $gateway: 5000
  $dashboard: 30000
```

With `serviceOverrides({ service: 'gateway' })`, `timeout` becomes `5000`.
If the service has no entry the value becomes `undefined`. Mixing `$service`
keys and normal keys in one object throws. `ignoreKeys` defaults to
`defaultIgnoredKeys` (`['$file', '$url']`). Runs per file in `onFileLoaded`.

#### `resolveFilepath(options?)`

Converts relative paths into absolute paths, by default relative to the YAML
file that defined them.

| Option | Default | Description |
|---|---|---|
| `relativeTo` | `RESOLVE_CONFIG_FILE` | `RESOLVE_CONFIG_FILE`, `RESOLVE_WORKING_DIR`, or a base directory path. |
| `requireAbsolutePath` | `false` | Throw if a value is not already absolute. |
| `resolveKeys` | `[]` | Dot-notation keys (`'server.tls.certPath'`) or `{ key, relativeTo?, requireAbsolutePath? }` objects. |
| `autoResolvePrefix` | `['file:', '@file:']` | Values starting with a prefix are resolved (prefix stripped). |
| `autoResolveKey` | `['$file']` | `{ logFile: { $file: './logs' } }` becomes `{ logFile: '/abs/logs' }`. |

`serviceOverrides` and `resolveFilepath` act on `onFileLoaded`, so they have
no effect when using `parseData`.
