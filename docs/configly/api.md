---
order: 7
---

# API overview

Part of [`@cptn-fizzbin/configly`](index.md).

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

## Related

- [@cptn-fizzbin/json](../json/index.md) — the `JsonObject` / `JsonValue` types used by plugins.
