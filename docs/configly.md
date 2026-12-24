# @cptn-fizzbin/configly

Configly is a YAML configuration loader for Node services. It reads one or
more YAML files, deep-merges them so later files override earlier ones, runs a
pipeline of plugins (environment-variable substitution, per-service
overrides, file-path resolution, or your own hooks), and optionally validates
and types the result with any [Standard Schema v1](https://github.com/standard-schema/standard-schema)
library such as Zod.

**Source:** `packages/@cptn-fizzbin/configly`

## Installation

```bash
yarn add @cptn-fizzbin/configly
```

- **Peer dependencies:** none.
- **Runtime dependencies:** `@cptn-fizzbin/json`, `@standard-schema/spec`, `ts-deepmerge`, `yaml`.
- **Optional:** a Standard Schema library for validation, e.g. `yarn add zod`.
- **Node:** `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Getting started

A typical layout is a committed `config.yaml` plus an optional, git-ignored
`config.local.yaml` for developer overrides:

```yaml
# config.yaml
db:
  url: postgres://db.example.com
  port: 5432
  username: $!?env{DB_USERNAME}
  password: $!?env{DB_PASSWORD}

vcr:
  mode: ${VCR_MODE:-playback}
```

```yaml
# config.local.yaml
vcr:
  mode: ${VCR_MODE:-update}
```

```ts
import * as path from 'node:path';
import { loadConfig, plugins } from '@cptn-fizzbin/configly';
import { z } from 'zod';

const rootDir = path.resolve(import.meta.dirname, '..');

export const loadAppConfig = () =>
  loadConfig({
    configFiles: [
      path.resolve(rootDir, 'config.yaml'),
      { optional: path.resolve(rootDir, 'config.local.yaml') },
    ],
    plugins: [plugins.envVariables()],
    schema: z.object({
      db: z.object({
        url: z.string(),
        port: z.number().optional(),
        username: z.string().optional(),
        password: z.string().optional(),
      }),
      vcr: z.object({ mode: z.enum(['playback', 'record', 'update']) }),
    }),
  });
```

`loadAppConfig()` resolves to an object typed from the schema.

## Concepts

### Loading pipeline

```
read each file → onFileLoaded → deep-merge → afterMerged → parseValue (every node) → schema
```

1. Each entry in `configFiles` is read and parsed as YAML. The document root
   must be a mapping.
2. Each plugin's `onFileLoaded` hook runs for every file (it may mutate
   the parsed object).
3. All file objects are deep-merged; later files win.
4. Each `afterMerged` hook runs once on the merged object.
5. The merged tree is walked from the root down; every `parseValue` hook runs
   on every node, in registration order, each receiving the previous result.
6. With `emptyStringAsUndefined: true`, empty strings become `undefined`.
7. If a `schema` is given, it validates the result and its output is returned.

`parseData` runs steps 3–7 on objects you already have in memory.

### Config file references

| Entry | Missing file |
|---|---|
| `'config.yaml'` | Throws `Required config file not found: <path>` |
| `{ required: 'config.yaml' }` | Same as a plain string |
| `{ optional: 'config.local.yaml' }` | Skipped |

Relative paths resolve against the process working directory, so prefer
absolute paths built from `import.meta.dirname`.

### Merging

Merging uses [`ts-deepmerge`](https://github.com/voodoocreation/ts-deepmerge)
defaults: objects merge recursively, scalars and `null` from later files
replace earlier values, and **arrays are concatenated with duplicates
removed** rather than replaced.

### Plugins

A plugin is an object implementing any of these optional, possibly async,
hooks (`ConfiglyPluginObject`):

| Hook | Called | Purpose |
|---|---|---|
| `onFileLoaded(config, ctx & { filePath })` | Once per file, before merging | Mutate the file's object; knows which file it came from. |
| `afterMerged(config, ctx)` | Once, after merging | Mutate the merged object. |
| `parseValue(value, ctx & { path })` | For every node, root first | Return a replacement value. `path` is the config key path, e.g. `db.hosts[0]`. |

`ctx` is a `ConfiglyContext`: `{ logger, emptyStringAsUndefined }`.

A plugin may also carry `providers` (see [Provider tokens](#provider-tokens)).

`plugins` is an array whose entries may also be factories
`(ctx: PluginContext) => ConfiglyPluginObject` (`ConfiglyPluginFactory`). Each
factory is called once
with `{ configly, logger }` (the `Configly` object and the logger in use,
defaults applied), so the logger can be passed down:

```ts
plugins: [plugins.envVariables(), ({ logger }) => myPlugin({ logger })]
```

### Provider tokens

String values can reference external sources with `$!provider{ref}` tokens.
Configly owns the grammar; a provider only turns a `ref` into a string.

```
token   ::= "$!" "?"? provider "{" ref default? cast? "}"
alias   ::= "${" ref default? cast? "}"      (same as $!env{…})
legacy  ::= "$" NAME                         (same as $!env{NAME}; no default/cast)
default ::= ":-" text | ":!" text
cast    ::= "|" ( "int" | "bool" | "string" )
```

| Provider returns | `$!p{r}` | `$!?p{r}` | `$!p{r:-d}` | `$!p{r:!d}` |
|---|---|---|---|---|
| nullish (`null`/`undefined`) | throws | `undefined`, or `''` when embedded | `d` | `d` |
| `''` | throws | `''` | `d` | `''` |
| `v` | `v` | `v` | `v` | `v` |

- `:-` applies to nullish **or empty** values; `:!` only to nullish ones.
- A cast converts a whole-value token (`$!secret{db#port:-5432|int}` → number);
  a cast on a token embedded in a larger string is an error. Defaults are cast
  too.
- Defaults cover only "missing". Auth, permission and network failures always
  throw.
- Inside a token body `\` escapes the next character (`\}`, `\|`, `\:`, `\\`).
  A literal token is written `\$!secret{x#y}` or `\${VAR}`; `\\` before a token
  gives a literal backslash and the token still resolves. YAML double-quoted
  scalars need `"\\$!…"`.
- A malformed `$!name{…}` (bad cast, unknown provider, unterminated, …) throws
  and names the config key path. A bare `$!` stays literal. Error messages
  never contain secret values.
- Tokens resolve **after** every `parseValue` plugin, regardless of order,
  so tokens produced by other plugins resolve too. Only string values (not
  keys) are scanned, resolution is sequential in config order, and resolved
  values are never re-scanned.

#### Writing a provider

Register providers through plugins; names must be unique (a provider named
`env` replaces the built-in one).

```ts
import type { ConfiglyPluginObject } from '@cptn-fizzbin/configly';

const secretsFile = (secrets: Record<string, string>): ConfiglyPluginObject => ({
  providers: [{
    name: 'secrets',
    // string | null | undefined (or a promise of one); null/undefined = missing
    resolve: (ref, { path, logger }) => secrets[ref],
    beforeResolve: () => {/* once per load, before any value */},
    afterResolve: () => {/* once per load, in a finally block */},
  }],
});
```

`resolve` throws for anything other than "missing". Never log or throw secret
values.

### Built-in plugins

The built-ins are also available grouped as `plugins.envVariables()`,
`plugins.serviceOverrides()` and `plugins.resolveFilepath()`.

#### `envVariables(options?)`

Configures the built-in `env` provider, which is always registered. These are
equivalent: `$!env{VAR}`, `${VAR}` and `$VAR`. `${VAR:-default}` and
`${VAR:!default}` follow the table above.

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

## API overview

| Export | Kind | Purpose |
|---|---|---|
| `loadConfig` | function | Load, merge, transform and validate YAML files. |
| `parseData` | function | Run the merge/transform/validate pipeline on in-memory objects. |
| `readRawConfig` | function | Read and deep-merge raw config files (no plugins, tokens or validation); for logger factories that need to bootstrap early. |
| `loadMergedConfig` | function | **Deprecated** alias of `readRawConfig`. |
| `plugins` | object | `{ envVariables, serviceOverrides, resolveFilepath }`. Deprecated alias: `middleware`. |
| `envVariables` | function | Configures the built-in `env` provider. |
| `serviceOverrides` | function | Per-service value selection plugin. |
| `resolveFilepath` | function | Relative-to-absolute path plugin. |
| `RESOLVE_CONFIG_FILE` / `RESOLVE_WORKING_DIR` | constants | Base-path choices for `resolveFilepath`. |
| `defaultIgnoredKeys` | constant | Keys ignored by `serviceOverrides` by default. |
| `Configly` (also default export) | object | Bundles `loadConfig`, `readRawConfig`, `parseData`, `plugins` (deprecated alias `middleware`) and `defaultLogger`; typed `ConfiglyInstance`. |
| `LoaderOptions`, `ParseObjectOptions`, `ConfigFileRef`, `ResolvedConfigFile` | types | Loader inputs. |
| `ConfiglyPlugin`, `ConfiglyPluginObject`, `ConfiglyPluginFactory`, `PluginContext`, `ConfiglyContext`, `ConfiglyLogger`, `ConfiglyLoggerFactory`, `ConfiglyLoggerFactoryContext` | types | Writing custom plugins/loggers. Deprecated aliases: `ConfiglyMiddleware`, `MiddlewareFactory`, `MiddlewareContext`. |
| `ConfiglyProvider`, `ConfiglyProviderContext` | types | Writing token providers. |
| `EnvVariablesOptions`, `ServiceOverridesOptions`, `ResolveFilepathOptions`, `ResolveKey`, `ResolutionOptions`, `ResolvePathOption` | types | Plugin options. |

## Configuration

`LoaderOptions<TOutput>`:

| Option | Required | Default | Description |
|---|---|---|---|
| `configFiles` | ✅ | — | Ordered `ConfigFileRef[]`; must not be empty. |
| `plugins` | — | `[]` | Plugins run in order; entries may be `ConfiglyPluginFactory` functions. |
| `middleware` | — | `[]` | **Deprecated** alias of `plugins`; entries are applied after `plugins`. |
| `schema` | — | — | Standard Schema v1 used to validate and type the result. |
| `logger` | — | no-op | `ConfiglyLogger` (`info`, `debug`, `warn`, `error`; `console` works) or a `ConfiglyLoggerFactory` `({ configFiles }) => ConfiglyLogger \| Promise<ConfiglyLogger>`, called once before any file is loaded with `{ path (absolute), required }[]` (empty for `parseData`). See the package README for a winston example. |
| `emptyStringAsUndefined` | — | `false` | Convert empty strings to `undefined` after plugins. |

`ParseObjectOptions<TOutput>` is the same without `configFiles`, plus
`data: JsonObject[]`.

Validation failures throw `Config validation failed:` followed by one
`- <path>: <message>` line per issue, and are also logged with `logger.error`.

## Testing

- Pass `processEnv` to `envVariables` instead of mutating `process.env`.
- Test custom providers with `parseData` and `plugins: [{ providers: [...] }]`.
- Use `parseData` to test merging and schema logic without touching the file
  system.
- To exercise file-level plugins, write YAML fixtures to a temporary
  directory and call `loadConfig`.
- The package's own tests use `writeConfigFixture` and `mocks` helpers from
  its `test-utils` folder; these are not currently part of the published
  package exports.

## Related

- [@cptn-fizzbin/json](json.md) — the `JsonObject` / `JsonValue` types used by plugins.
