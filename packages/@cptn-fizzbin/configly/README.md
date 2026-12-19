# @cptn-fizzbin/configly

A YAML configuration loader and validator.

Configly loads one or more YAML files, deep-merges them (later files win), runs
any plugins you register, and optionally validates the result against a
[Standard Schema](https://github.com/standard-schema/standard-schema) (e.g.
Zod).

---

## Installation

```bash
yarn add @cptn-fizzbin/configly
```

---

## Quick start

```ts
import Configly from '@cptn-fizzbin/configly';

const config = await Configly.loadConfig({
  configFiles: [
    'config/base.yaml',
    { optional: 'config/local.yaml' }, // silently skipped if missing
  ],
});
```

---

## API

### `loadConfig(options)`

Loads, merges, and validates configuration from one or more YAML files.

```ts
import { loadConfig } from '@cptn-fizzbin/configly';

const config = await loadConfig(options);
```

#### `LoaderOptions<TOutput>`

| Property                 | Type                                      | Required | Description                                                                                     |
|--------------------------|-------------------------------------------|----------|-------------------------------------------------------------------------------------------------|
| `configFiles`            | `ConfigFileRef[]`                         | ✅       | Ordered list of YAML files to load and merge. Later files take precedence.                      |
| `plugins`                | `ConfiglyPlugin[]`                        | —        | Plugins to run at each stage of loading; factories receive `{ configly, logger }`.              |
| `middleware`             | `ConfiglyPlugin[]`                        | —        | **Deprecated** alias of `plugins`; entries are applied after `plugins`.                         |
| `schema`                 | `StandardSchemaV1`                        | —        | Schema to validate the merged config (Standard Schema v1 — compatible with Zod, Valibot, etc.). |
| `logger`                 | `ConfiglyLogger \| ConfiglyLoggerFactory` | —        | Custom logger, or a factory given the resolved config files. Defaults to a no-op logger.        |
| `emptyStringAsUndefined` | `boolean`                                 | —        | Treat empty strings as `undefined` during loading. Defaults to `false`.                         |

#### `ConfigFileRef`

Each entry in `configFiles` can be a plain string path or an object with either
a `required` or `optional` key containing the path:

```ts
type ConfigFileRef =
  | string
  | { required: string }   // throws if the file does not exist (explicit)
  | { optional: string };  // silently skipped if the file does not exist
```

Plain string paths are **required** by default. Use `{ optional: '...' }` for
local developer overrides that may not be present.

---

### `parseData(options)`

Merges and validates pre-parsed `JsonObject` values without reading any files.
Accepts the same options as `loadConfig` minus `configFiles`, plus a `data`
array of objects to merge.

```ts
import { parseData } from '@cptn-fizzbin/configly';

const config = await parseData({
  data: [baseConfig, localOverrides],
  schema: AppConfigSchema,
});
```

#### `ParseObjectOptions<TOutput>`

Extends `LoaderOptions` (omitting `configFiles`) and adds:

| Property | Type           | Required | Description                                                        |
|----------|----------------|----------|--------------------------------------------------------------------|
| `data`   | `JsonObject[]` | ✅       | Pre-parsed config objects to merge. Later entries take precedence. |

---

## Plugins

Plugins let you hook into the loading pipeline at three points.

```ts
import { JsonObject, JsonValue } from '@cptn-fizzbin/json';
import { ConfiglyPluginObject } from '@cptn-fizzbin/configly';

const examplePlugin: ConfiglyPluginObject = {
  // Called once per file, immediately after it is parsed.
  onFileLoaded(
    config: JsonObject,
    ctx: { logger: ConfiglyLogger; filePath: string },
  ): void | Promise<void> {
    ctx.logger.debug(`Loaded ${ctx.filePath}`);
  },

  // Called once, after all files have been deep-merged.
  afterMerged(
    config: JsonObject,
    ctx: { logger: ConfiglyLogger; },
  ): void | Promise<void> {
    ctx.logger.debug('Merge complete');
  },

  // Called recursively for every scalar / array / object value.
  // `ctx.path` is the config key path, e.g. `db.hosts[0]`.
  parseValue(
    value: JsonValue,
    ctx: { logger: ConfiglyLogger; path: string },
  ): JsonValue | Promise<JsonValue> {
    if (typeof value !== 'string') return value;
    return value.trim();
  },
};
```

Plugin hooks are called in the order they are registered and can be `async`.

`plugins` entries may also be factories
`({ configly, logger }) => ConfiglyPluginObject`
(`ConfiglyPluginFactory`, context type `PluginContext`), each called once with
the `Configly` object and the logger in use, so the logger can be passed down
into plugins.

> **Deprecated aliases:** the `middleware` option, the `middleware` export and
> `Configly.middleware` (aliases of `plugins`), and the `ConfiglyMiddleware`,
> `MiddlewareFactory` and `MiddlewareContext` types.
>
> `loadMergedConfig` (and `Configly.loadMergedConfig`) is a deprecated alias of
> `readRawConfig`.

### Provider tokens

String values can reference external sources with `$!provider{ref}` tokens.
Configly owns the grammar; a *provider* only turns `ref` into a string.
`env` is built in; other providers can be registered as plugins.

```
$!provider{ref}            required (throws when missing or empty)
$!?provider{ref}           optional (undefined when whole value, '' when embedded)
$!provider{ref:-default}   default when missing or empty
$!provider{ref:!default}   default only when missing (empty string is kept)
$!provider{ref|int}        cast: int, bool or string (whole-value tokens only)
```

- `${VAR}` and `$VAR` are aliases of `$!env{VAR}` (`${VAR:-d}`, `${VAR:!d}`,
  `${VAR|int}` work too; `$VAR` takes no default or cast).
- Inside a token `\` escapes the next character (`\}`, `\|`, `\:`, `\\`).
  Write `\$!secret{x#y}` or `\${VAR}` for literal text; `\\` before a token is a
  literal backslash and the token still resolves. In YAML double-quoted
  scalars use `"\\$!…"`.
- Defaults only cover "missing"; auth, permission and network failures always
  throw. A malformed `$!name{…}` or an unknown provider throws with the config
  key path (never a secret value); a bare `$!` is literal.
- Tokens resolve after all `parseValue` plugins regardless of order, in
  config order, and resolved values are never re-scanned.

#### Writing a provider

Register providers on any plugin with `providers`. Names must be unique (a
provider named `env` replaces the built-in).

```ts
const secrets: ConfiglyPluginObject = {
  providers: [
    {
      name: 'secrets',
      resolve: (ref, { path }) => lookup(ref), // string | null | undefined
      beforeResolve: () => {},                 // once per load
      afterResolve: () => {},                  // once per load, in `finally`
    }],
};
```

### Built-in plugins

Also available grouped as `plugins.envVariables()`, `plugins.serviceOverrides()`
and
`plugins.resolveFilepath()`.

#### `envVariables(options?)`

Configures the built-in `env` provider (always registered): `$!env{VAR}`,
`${VAR}` and `$VAR`. A missing variable throws unless it has a default or is
optional (`$!?env{VAR}`).

```ts
import { loadConfig, envVariables } from '@cptn-fizzbin/configly';

const config = await loadConfig({
  configFiles: ['config.yaml'],
  plugins: [
    envVariables({ processEnv: process.env }),
  ],
});
```

**Example YAML:**

```yaml
database:
  host: ${DB_HOST:-localhost}
  port: ${DB_PORT:-5432|int}
  url: postgresql://${DB_USER}:${DB_PASS}@${DB_HOST:-localhost}/${DB_NAME}
```

##### `EnvVariablesOptions`

| Property             | Type                 | Default       | Description                                                            |
|----------------------|----------------------|---------------|------------------------------------------------------------------------|
| `processEnv`         | `typeof process.env` | `process.env` | Environment variables source. Override in tests.                       |
| `throwWhenUndefined` | `boolean`            | `true`        | When `false`, a missing variable resolves to `''` instead of throwing. |

---

#### `serviceOverrides(options)`

Resolves service-specific values from a shared config object. When a config
value is a plain object whose keys all start with `$`, it is treated as a map
of service names to values and the entry for the current service is extracted.

```ts
import { loadConfig, serviceOverrides } from '@cptn-fizzbin/configly';

const config = await loadConfig({
  configFiles: ['config.yaml'],
  plugins: [
    serviceOverrides({ service: 'gateway', default: null }),
  ],
});
```

**Example YAML:**

```yaml
timeout:
  $gateway: 5000
  $dashboard: 30000
```

When loaded by the `gateway` service, `timeout` resolves to `5000`. An
object that mixes regular keys with `$`-prefixed keys throws an error.

##### `serviceOverrides` options

| Property     | Type                | Required | Description                                                                                |
|--------------|---------------------|----------|--------------------------------------------------------------------------------------------|
| `service`    | `string`            | ✅       | The name of the current service.                                                           |
| `ignoreKeys` | `readonly string[]` | —        | Keys to skip when scanning for `$`-prefixed service maps. Defaults to `['$file', '$url']`. |

---

#### `resolveFilepath(options?)`

Resolves relative path strings in config values to absolute paths. Paths can be
resolved relative to the config file that defined them (`RESOLVE_CONFIG_FILE`)
or relative to the current working directory (`RESOLVE_WORKING_DIR`).

```ts
import {
  loadConfig,
  resolveFilepath,
  RESOLVE_CONFIG_FILE
} from '@cptn-fizzbin/configly';

const config = await loadConfig({
  configFiles: ['config.yaml'],
  plugins: [
    resolveFilepath({
      relativeTo: RESOLVE_CONFIG_FILE,
      resolveKeys: ['certPath', 'keyPath'],
    }),
  ],
});
```

##### `ResolveFilepathOptions`

| Property              | Type                                               | Description                                                                                                                 |
|-----------------------|----------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------|
| `relativeTo`          | `'__config_file__' \| '__working_dir__' \| string` | Base for resolution. Use the exported constants `RESOLVE_CONFIG_FILE` or `RESOLVE_WORKING_DIR`, or supply an absolute path. |
| `requireAbsolutePath` | `boolean`                                          | Throw when a resolved path is not absolute.                                                                                 |
| `resolveKeys`         | `(string \| ResolveKey)[]`                         | Explicit keys (or `ResolveKey` objects with per-key resolution options) to resolve.                                         |
| `autoResolveKey`      | `string[]`                                         | Resolve any key whose name matches one of these strings, regardless of nesting depth.                                       |
| `autoResolvePrefix`   | `string[]`                                         | Resolve any key whose name starts with one of these prefixes.                                                               |

---

## Schema validation

Pass
any [Standard Schema v1](https://github.com/standard-schema/standard-schema)
compatible schema to validate and type the merged config.

```ts
import { z } from 'zod';
import { loadConfig } from '@cptn-fizzbin/configly';

const AppConfigSchema = z.object({
  host: z.string(),
  port: z.number(),
});

const config = await loadConfig({
  configFiles: ['config.yaml'],
  schema: AppConfigSchema,
});
// config is typed as { host: string; port: number }
```

---

## Custom logger

Provide any object that satisfies `ConfiglyLogger` (e.g. a logger from Winston)
to redirect log output:

```ts
import winston from 'winston';
import { loadConfig } from '@cptn-fizzbin/configly';

const logger = winston.createLogger({ /* ... */ });

const config = await loadConfig({ configFiles: ['config.yaml'], logger });
```

`logger` may also be a (sync or async) factory. It is called once per load with
the resolved config files, before any are read, so the logger can bootstrap
itself (e.g. read its own settings from those files):

```ts
const config = await loadConfig({
  configFiles: ['base.yaml', { optional: 'local.yaml' }],
  logger: async({ configFiles }) => {
    // configFiles: { path: string (absolute); required: boolean }[]
    return createLoggerFrom(configFiles);
  },
});
```

`parseData` calls the factory with an empty `configFiles` list.

### Example: winston logger bootstrapped from the config files

The factory runs before the config is loaded, so it uses `readRawConfig`
(raw read + deep-merge of the files, no plugins or token resolution) to read
the `logging` section and builds the logger from it:

```ts
import winston from "winston"
import {
  type ConfiglyLoggerFactory,
  loadConfig,
  readRawConfig,
} from "@cptn-fizzbin/configly"

const winstonLogger: ConfiglyLoggerFactory = async({ configFiles }) => {
  type LoggingConfig = { logging?: { level?: string } }
  const config = await readRawConfig<LoggingConfig>(configFiles)

  return winston.createLogger({
    level: config?.logging?.level ?? "info",
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json(),
    ),
    transports: [
      new winston.transports.Console(),
    ],
  })
}

const config = await loadConfig({
  configFiles: [
    "base.yaml",
    { optional: "local.yaml" },
  ],
  logger: winstonLogger,
})
```

---

## Test utilities

The `/test-utils` export provides helpers for writing tests against code that
uses Configly.

```ts
import { writeConfigFixture, mocks } from '@cptn-fizzbin/configly/test-utils';

it('loads config', async() => {
  const filePath = await writeConfigFixture({ host: 'localhost', port: 3000 });
  const options = mocks.loaderOptions({ configFiles: [filePath] });
  const result = await loadConfig(options);
  expect(result).toEqual({ host: 'localhost', port: 3000 });
});
```

### `writeConfigFixture(data, prefix?)`

Serializes `data` as YAML to a temporary file and returns the file path.

### `mocks`

| Helper                         | Description                                                             |
|--------------------------------|-------------------------------------------------------------------------|
| `mocks.loaderOptions(partial)` | Returns a `LoaderOptions` with a no-op logger pre-filled.               |
| `mocks.context(partial)`       | Returns a `ConfiglyContext` with a no-op logger pre-filled.             |
| `mocks.logger(partial)`        | Returns a no-op `ConfiglyLogger`. Individual methods can be overridden. |

---

## Merging behaviour

Files are deep-merged
using [ts-deepmerge](https://github.com/voodoocreation/ts-deepmerge).
Later entries in `configFiles` take precedence over earlier ones.

```yaml
# base.yaml
db:
  name: mydb
  port: 5432
---
# local.yaml
db:
  port: 5433
```

Result:

```json
{
  "db": {
    "name": "mydb",
    "port": 5433
  }
}
```

## License

Licensed under [MPL 2.0](LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!
