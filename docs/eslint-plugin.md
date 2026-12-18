# @cptn-fizzbin/eslint-plugin

Shared ESLint 9 flat-config presets and custom rules. A single `configFactory()` call builds a complete config array,
auto-detecting TypeScript, React, Prettier, path aliases, and the module type
from the nearest `package.json`. The individual presets and the custom
`@cptn-fizzbin/no-as-unknown-as` rule are also exported for manual composition.

Source: `packages/@cptn-fizzbin/eslint-plugin`

## Installation

```sh
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

| Peer dependency | Version  |
|-----------------|----------|
| `eslint`        | `^9.0.0` |

Third-party plugins (`typescript-eslint`, `eslint-plugin-import-x`,
`@stylistic/eslint-plugin`, `eslint-plugin-react`, `eslint-plugin-react-hooks`,
`eslint-plugin-check-file`, `@dword-design/eslint-plugin-import-alias`) are
regular dependencies and install automatically. Node `^24.22.1 || >=26.12.1`
is required.

## Getting started

```ts
// eslint.config.ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default fizzbin.configFactory()
```

Force a feature and add project overrides:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default fizzbin.configFactory({ react: true }, [
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
      "max-classes-per-file": "off",
    },
  },
])
```

## Concepts

**Flat config arrays.** Every preset is a `readonly ConfigObject[]`. The
factory concatenates them in a fixed order, then appends your `additional`
configs so they win.

**Project detection.** Unset flags are resolved by inspecting the nearest
`package.json` above `process.cwd()` (and the `tsconfig.json` beside it). Run
ESLint from the package directory so detection sees the right project.

**ESM-aware globals.** `recommended` bans `__dirname`/`__filename` only in
files that actually run as ESM: always `.mjs`/`.mts`; plain `.js/.jsx/.ts/.tsx`
only when `"type": "module"`; never `.cjs`/`.cts`.

**Custom rules.** The plugin object exposes `no-as-unknown-as`, which reports
`x as unknown as T` double assertions. It is registered under the
`@cptn-fizzbin` prefix and enabled as `error` by the `typescript` preset.

## API overview

| Export | Kind | Description |
|--------|------|-------------|
| `default` (`fizzbin`) | `FizzbinEslintPlugin` | `{ configFactory, configs, plugin }` |
| `configFactory(additional?)` / `configFactory(options, additional?)` | function | Returns a composed `Linter.Config[]` |
| `ConfigFactoryOptions` | interface | Feature flags (below) |
| `configs` | object | Individual presets (below) |
| `plugin` | `ESLint.Plugin` | Custom rules (`no-as-unknown-as`) |
| `createRecommendedConfig(moduleType?)` | function | `recommended` for an explicit module type |
| `detectTypescript(cwd?)` | function | `typescript` dep or sibling `tsconfig.json` |
| `detectReact(cwd?)` | function | `react` dep |
| `detectPrettier(cwd?)` | function | `prettier` dep, `"prettier"` key, or Prettier config file |
| `detectPathAliases(cwd?)` | function | `#` keys in `package.json` `imports` or non-empty `tsconfig` `paths` |
| `detectModuleType(cwd?)` | function | `"module"` or `"commonjs"` |
| `ModuleType` | type | `"commonjs" \| "module"` |

### Presets (`configs`)

| Preset | Included by factory | Summary |
|--------|---------------------|---------|
| `recommended` | `recommend` (default `true`) | Ignores `dist`, `types`, `node_modules`; `@eslint/js` recommended; camelCase TS filenames; `eqeqeq`, `no-console`, `no-eval`, `no-shadow`, `max-depth` 4, `max-classes-per-file` 1, `default-case`, ESM globals ban |
| `typescript` | `typescript` (detected) | typescript-eslint recommended, type-aware via `projectService`, consistent type imports/exports, exhaustive switches, `_`-prefixed unused vars allowed, `@cptn-fizzbin/no-as-unknown-as` |
| `imports` | `imports` (default `true`) | import-x with TS resolver; ordered/alphabetized groups, no cycles, no duplicates, required file extensions |
| `pathAliases` | `pathAliases` (detected) | `@dword-design/import-alias/prefer-alias` using aliases from `package.json` `imports` / `tsconfig` `paths` |
| `codestyle` | `codestyle` (on unless Prettier detected) | `@stylistic`: 2 spaces, double quotes, no semicolons, 1tbs |
| `react` | `react` (detected) | react + react-hooks recommended, React 19 JSX transform |
| `browser` | never | Browser globals + `projectService` |
| `node` | never | Node.js globals |

## Configuration

| Option | Type | Default |
|--------|------|---------|
| `recommend` | `boolean` | `true` |
| `typescript` | `boolean` | auto-detected |
| `imports` | `boolean` | `true` |
| `pathAliases` | `boolean` | auto-detected |
| `codestyle` | `boolean` | `true` unless Prettier is detected |
| `react` | `boolean` | auto-detected |
| `moduleType` | `"commonjs" \| "module"` | auto-detected |

Scope `browser` and `node` to file globs yourself. Each is a one-element array:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

const [browser] = fizzbin.configs.browser
const [node] = fizzbin.configs.node

export default [
  ...fizzbin.configFactory(),
  { ...browser, files: ["src/client/**"] },
  { ...node, files: ["src/server/**", "*.config.ts"] },
]
```

**Path aliases.** Aliases come from `#`-prefixed `package.json` `imports` and
`tsconfig.json` `compilerOptions.paths`; `package.json` wins on conflicts.
Define them in `package.json` only.

**Type-aware linting.** `typescript` and `browser` set `projectService: true`,
so each linted TypeScript file must be part of a `tsconfig.json`.

## Testing

The package has no unit tests yet. Its own `eslint.config.ts` uses
`configFactory()`, and every workspace in the repo lints with it, so
`yarn eslint` (per package) or `yarn lint` (root) exercises the presets.
