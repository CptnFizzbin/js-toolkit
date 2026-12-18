# Built-in plugin options

## `envVariables(options?)`

Configures the always-registered `env` provider (`$!env{VAR}`, `${VAR}`,
`$VAR`).

| Option               | Default       |                                                                        |
|----------------------|---------------|------------------------------------------------------------------------|
| `processEnv`         | `process.env` | Source of variables.                                                   |
| `throwWhenUndefined` | `true`        | When `false`, a missing variable resolves to `''` instead of throwing. |

- `$NAME` only matches `[A-Z_][A-Z0-9_]*`; `${…}` / `$!env{…}` accept any name.
- Only `string` values are touched; numbers, booleans, `null`, keys are not.
- Substitution happens on the whole string, so `url: http://${HOST}:${PORT}`
  works.

## `serviceOverrides({ service, ignoreKeys? })`

```yaml
timeout:
  $gateway: 5000
  $dashboard: 30000
```

```ts
plugins: [plugins.serviceOverrides({ service: 'gateway' })] // timeout → 5000
```

- Runs in `onFileLoaded`, i.e. per file, before merging.
- An object is a *service map* when it contains at least one key starting
  with `$` that is not in `ignoreKeys` (default `defaultIgnoredKeys` =
  `['$file', '$url']`).
- A service map is replaced by the value at `$<service>`, or `undefined` if
  absent. Nested values in non-map objects are scanned recursively; the
  selected value itself is not re-scanned.
- A service map that also has non-`$` keys throws
  `Invalid config value: object contains both regular keys (...) and service override keys (...)`.
- If you pass a custom `ignoreKeys`, include `'$file'` when you also use
  `resolveFilepath`'s default `autoResolveKey`, otherwise `{ $file: ... }` is
  treated as a service map.

## `resolveFilepath(options?)`

Default `relativeTo` is the config file's directory.

```yaml
tls:
  certPath: ./certs/server.pem   # resolved via resolveKeys
logDir: file:./logs              # resolved via autoResolvePrefix (default ['file:', '@file:'])
cache:
  $file: ./cache                 # resolved via autoResolveKey (default ['$file']); promoted to `cache`
```

```ts
import { plugins, RESOLVE_WORKING_DIR } from '@cptn-fizzbin/configly';

plugins: [
  plugins.resolveFilepath({
    resolveKeys: [
      'tls.certPath',
      { key: 'other.path', relativeTo: RESOLVE_WORKING_DIR }],
  }),
]
```

| Option                | Default                                     | Meaning                                                                                                                                                                             |
|-----------------------|---------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `relativeTo`          | `RESOLVE_CONFIG_FILE` (`'__config_file__'`) | Base dir: the YAML file's directory, `RESOLVE_WORKING_DIR` (`'__working_dir__'`, `process.cwd()`), or any other string (resolved with `path.resolve`).                              |
| `requireAbsolutePath` | `false`                                     | Throw `Value must be an absolute path, but got "..."` for relative values.                                                                                                          |
| `resolveKeys`         | `[]`                                        | Dot-notation keys (`'server.tls.certPath'`) or `ResolveKey` objects `{ key, relativeTo?, requireAbsolutePath? }` for per-key overrides. Array indices use numbers: `'list.0.path'`. |
| `autoResolvePrefix`   | `['file:', '@file:']`                       | String values starting with a prefix are resolved after the prefix is stripped.                                                                                                     |
| `autoResolveKey`      | `['$file']`                                 | An object containing a sentinel key with a string value is replaced by the resolved path: `{ logFile: { $file: './x' } }` → `{ logFile: '/abs/x' }`.                                |

- Paths already absolute are returned unchanged.
- Marking happens in `onFileLoaded` (so the base dir is the file that defined
  the value); resolution happens in `parseValue`. Under `parseData` nothing
  is marked, so nothing is resolved.
