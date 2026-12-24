# @cptn-fizzbin/eslint-plugin

Shared ESLint 9 flat-config presets and custom rules. Each preset is exported
as a plain flat config array (`fizzbin.recommended`, `fizzbin.typescript`,
`fizzbin.codeStyle`, ...) that you spread into your `eslint.config.ts`, along
with the custom `@cptn-fizzbin/no-as-unknown-as` rule.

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
regular dependencies and install automatically. Node `^22.24.0 || ^24.22.1 || >=26.12.1`
is required.

## Getting started

```ts
// eslint.config.ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.codeStyle,
]
```

Add presets as needed and put project overrides last:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.codeStyle,
  ...fizzbin.react,
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
      "max-classes-per-file": "off",
    },
  },
]
```

## Concepts

**Flat config arrays.** Every preset is a `readonly ConfigObject[]`. Spread the
ones you want into your config array; later entries win, so put your own
overrides last. Nothing is auto-selected for you.

**Project detection.** `recommended` (module type), `imports` and `pathAliases` (the latter two read path
aliases) read the
nearest `package.json` above `process.cwd()` (and the `tsconfig.json` beside it)
when loaded. Run ESLint from the package directory so detection sees the right
project. The `detect*` helpers are exported for deciding what to include.

**ESM-aware globals.** `recommended` bans `__dirname`/`__filename` only in
files that actually run as ESM: always `.mjs`/`.mts`; plain `.js/.jsx/.ts/.tsx`
only when `"type": "module"`; never `.cjs`/`.cts`.

**Custom rules.** The plugin object exposes `no-as-unknown-as`, which reports
`x as unknown as T` double assertions. It is registered under the
`@cptn-fizzbin` prefix and enabled as `error` by the `typescript` preset.

**Oxlint hybrid.** When `oxlint` is a dependency of the nearest `package.json`
or any `package.json` above it, `recommended` becomes the `format` preset:
`@stylistic` formatting and import ordering only, with no lint rules, so
ESLint formats and [Oxlint](oxlint-plugin.md) lints. Override with
`customize({ oxlint: true | false })`.

## API overview

| Export | Kind | Description |
|--------|------|-------------|
| `default` (`fizzbin`) | `FizzbinEslintPlugin` | `{ recommended, typescript, imports, pathAliases, codeStyle, react, browser, node, plugin }` |
| `recommended`, `typescript`, `imports`, `pathAliases`, `codeStyle`, `react`, `browser`, `node` | `readonly ConfigObject[]` | Presets (below); also named exports |
| `plugin` | `ESLint.Plugin` | Custom rules (`no-as-unknown-as`) |
| `createRecommendedConfig(moduleType?)` | function | `recommended` for an explicit module type |
| `detectTypescript(cwd?)` | function | `typescript` dep or sibling `tsconfig.json` |
| `detectReact(cwd?)` | function | `react` dep |
| `detectPrettier(cwd?)` | function | `prettier` dep, `"prettier"` key, or Prettier config file |
| `detectPathAliases(cwd?)` | function | `#` keys in `package.json` `imports` or non-empty `tsconfig` `paths` |
| `detectModuleType(cwd?)` | function | `"module"` or `"commonjs"` |
| `ModuleType` | type | `"commonjs" \| "module"` |

### Presets

| Preset | Summary |
|--------|---------|
| `recommended` | Ignores `dist`, `types`, `node_modules`; `@eslint/js` recommended; camelCase TS filenames; `eqeqeq`, `no-console`, `no-eval`, `no-shadow`, `max-depth` 4, `max-classes-per-file` 1, `default-case`, ESM globals ban |
| `typescript` | typescript-eslint recommended, type-aware via `projectService`, consistent type imports/exports, exhaustive switches, `_`-prefixed unused vars allowed, `@cptn-fizzbin/no-as-unknown-as` |
| `imports` | import-x with TS resolver; ordered/alphabetized groups (`#`-prefixed aliases from `package.json` `imports` are treated as internal), no cycles, no duplicates, required file extensions |
| `pathAliases` | `@dword-design/import-alias/prefer-alias` using aliases from `package.json` `imports` / `tsconfig` `paths`; only include when the project defines aliases |
| `codeStyle` | `@stylistic`: 2 spaces, double quotes, no semicolons, 1tbs; skip when using Prettier |
| `react` | react + react-hooks recommended, React 19 JSX transform |
| `format` | Formatting only: `codeStyle` + import ordering/spacing, TypeScript parser without type info. Used by `recommended` when `oxlint` is detected |
| `browser` | Browser globals + `projectService` |
| `node` | Node.js globals |

## Configuration

There are no options. To change a preset, add a config after it, or call
`createRecommendedConfig(moduleType)` instead of spreading `recommended` to
force the module type.

Scope `browser` and `node` to file globs yourself. Each is a one-element array:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

const [browser] = fizzbin.browser
const [node] = fizzbin.node

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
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
the presets, and every workspace in the repo lints with it, so
`yarn eslint` (per package) or `yarn lint` (root) exercises the presets.
