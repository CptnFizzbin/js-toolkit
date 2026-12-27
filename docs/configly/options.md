---
order: 5
---

# Loader options

Part of [`@cptn-fizzbin/configly`](index.md).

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
