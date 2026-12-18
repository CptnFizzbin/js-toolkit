# Configly API

All exports are named; a default export `Configly` (type `ConfiglyInstance`)
bundles the loader functions, built-in plugins and default logger.

| Export                                                       | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                         |
|--------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `loadConfig(options)`                                        | Read + merge YAML files, run plugins, validate. Returns `Promise<TOutput>`.                                                                                                                                                                                                                                                                                                                                                                     |
| `parseData(options)`                                         | Same pipeline for already-parsed `JsonObject[]` (`data`), no file I/O.                                                                                                                                                                                                                                                                                                                                                                          |
| `readRawConfig(files)`                                       | Raw read + deep-merge of config files (no plugins, tokens or validation). Returns `Promise<JsonObject>`; for logger factories.         |
| `loadMergedConfig(files)`                                    | **Deprecated** alias of `readRawConfig` (also `Configly.loadMergedConfig`).                                                             |
| `plugins.envVariables(opts?)` / `envVariables`               | Configure the built-in `env` provider (`$VAR`, `${VAR}`, `$!env{VAR}`).                                                                                                                                                                                                                                                                                                                                                                         |
| `plugins.serviceOverrides({ service })` / `serviceOverrides` | Pick a per-service value from `{ $svcA: …, $svcB: … }` maps.                                                                                                                                                                                                                                                                                                                                                                                    |
| `plugins.resolveFilepath(opts?)` / `resolveFilepath`         | Turn relative paths into absolute paths.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `RESOLVE_CONFIG_FILE`, `RESOLVE_WORKING_DIR`                 | `relativeTo` constants for `resolveFilepath`.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `defaultIgnoredKeys`                                         | `['$file', '$url']` — keys `serviceOverrides` skips by default.                                                                                                                                                                                                                                                                                                                                                                                 |
| Types                                                        | `LoaderOptions`, `ParseObjectOptions`, `ConfigFileRef`, `ResolvedConfigFile`, `ConfiglyPlugin`, `ConfiglyPluginObject`, `ConfiglyPluginFactory`, `PluginContext`, `ConfiglyInstance`, `ConfiglyProvider`, `ConfiglyProviderContext`, `ConfiglyContext`, `ConfiglyLogger`, `ConfiglyLoggerFactory`, `ConfiglyLoggerFactoryContext`, `EnvVariablesOptions`, `ServiceOverridesOptions`, `ResolveFilepathOptions`, `ResolveKey`, `ResolutionOptions`, `ResolvePathOption` |

## `LoaderOptions<TOutput>`

| Option                                             | Default                 | Notes                                                                                                                                                                     |
|----------------------------------------------------|-------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `configFiles: ConfigFileRef[]`                     | — (required, non-empty) | `'path'` or `{ required: 'path' }` throws if missing; `{ optional: 'path' }` is skipped.                                                                                  |
| `plugins?: (ConfiglyPlugin \| false \| null \| undefined)[]` | `[]`        | Hooks run in array order. A factory `({ configly, logger }) => ConfiglyPluginObject` is called once. `false`/`null`/`undefined` entries are skipped, so `FEATURE_ENABLED && myPlugin(...)` works. |
| `middleware?: (ConfiglyPlugin \| false \| null \| undefined)[]` | `[]`                    | **Deprecated** alias of `plugins`; applied after `plugins`. Deprecated type/export aliases: `ConfiglyMiddleware`, `MiddlewareFactory`, `MiddlewareContext`, `middleware`. |
| `schema?: StandardSchemaV1<JsonObject, TOutput>` | none                    | Without it, result is `JsonObject`.                                                      |
| `logger?: ConfiglyLogger\| ConfiglyLoggerFactory` | no-op                   | `info`/`debug`/`warn` take a message; `error` also takes an `Error`. A factory is called once, before any file loads.                                                     |
| `emptyStringAsUndefined?: boolean`                 | `false`                 | `''` values become `undefined` after plugins run.                                                                                                                         |

`parseData` takes the same options minus `configFiles`, plus
`data: JsonObject[]`.

## Logger

`ConfiglyLogger` is `{ info, debug, warn, error }`, each
`(message: string) => void`. `console` satisfies it. Configly logs
`Loading config file: <path>` at `info`, `resolveFilepath` decisions at
`debug`, and validation failures at `error`. The default logger is a no-op.

### Logger factory

`logger` may be a `ConfiglyLoggerFactory`:
`({ configFiles }) => ConfiglyLogger | Promise<ConfiglyLogger>`, called once per
load before any file is read. `configFiles` is `{ path (absolute), required }[]`
in load order (empty for `parseData`), so the logger can bootstrap itself from
those files before the rest of the config is merged. `readRawConfig(files)`
is exported for that: raw read + deep-merge, with no plugins, tokens or
validation. It accepts `ConfigFileRef`s or the factory's `configFiles`, and skips
missing optional files. Example with winston, reading `logging.level` from the
files:

```ts
import winston from "winston"
import {
  type ConfiglyLoggerFactory,
  loadConfig,
  readRawConfig,
} from "@cptn-fizzbin/configly"

const winstonLogger: ConfiglyLoggerFactory = async({ configFiles }) => {
  type LoggingConfig = {
    logging?: {
      level?: string
    }
  }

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
  configFiles: ["base.yaml", { optional: "local.yaml" }],
  logger: winstonLogger,
})
```

## Errors thrown

| Message                                                   | Cause                                                                                    |
|-----------------------------------------------------------|------------------------------------------------------------------------------------------|
| `At least one config file must be provided`               | `configFiles: []`                                                                        |
| `Required config file not found: <path>`                  | `ENOENT` on a string / `{ required }` entry                                              |
| `Config file <path> does not contain a valid YAML object` | Root is a scalar, array or empty                                                         |
| `Config validation failed:\n- <path>: <message>`          | Schema issues (`$root` when no path)                                                     |
| `Cannot resolve config value at "<key path>": …`          | Token failed: missing value, bad cast, unknown provider, malformed token, provider error |

Other filesystem or YAML parse errors are re-thrown unchanged.
