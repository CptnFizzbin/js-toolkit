# `configFactory`

Two overloads, both returning `Linter.Config[]`:

```ts
configFactory(additional?: Linter.Config[])
configFactory(options: ConfigFactoryOptions, additional?: Linter.Config[])
```

`additional` is appended **last**, so it overrides anything generated.

| Option        | Default               | Adds                                                      |
|---------------|-----------------------|-----------------------------------------------------------|
| `recommend`   | `true`                | `recommended` (via `createRecommendedConfig(moduleType)`) |
| `typescript`  | `detectTypescript()`  | `typescript`                                              |
| `imports`     | `true`                | `imports`                                                 |
| `pathAliases` | `detectPathAliases()` | `pathAliases`                                             |
| `codestyle`   | `!detectPrettier()`   | `codestyle`                                               |
| `react`       | `detectReact()`       | `react`                                                   |
| `moduleType`  | `detectModuleType()`  | scopes the `__dirname`/`__filename` ban                   |

Output order: recommended → typescript → imports → pathAliases → codestyle →
react → `additional`. `browser` and `node` are **never** added by the factory.

## Example with options and overrides

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default fizzbin.configFactory({ react: true }, [
  {
    files: ["scripts/**/*.ts"],
    rules: {
      "no-console": "off",
    },
  },
])
```

See [api-detection.md](api-detection.md) for how the defaults are detected.
