# @cptn-fizzbin/eslint-plugin

Common ESLint rules and configs. Provides a
`configFactory` function that composes a flat ESLint config array from a set of
feature flags, plus individual named configs for more granular control.

## Installation

```sh
npm install --save-dev @cptn-fizzbin/eslint-plugin eslint
# or
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

## Quick Start

```ts
// eslint.config.ts
import plugin from "@cptn-fizzbin/eslint-plugin"

export default plugin.configFactory()
```

This applies the default set of configs: `recommended`, `typescript`, `imports`,
and (unless Prettier is detected) `codestyle`.

## `configFactory(options?, additional?)`

Builds a composed ESLint flat config array. `typescript`, `pathAliases`,
`codestyle`, and `react` are auto-detected from the nearest
`package.json`/`tsconfig.json` when omitted — pass an explicit `true`/`false`
to override detection.

```ts
import plugin from "@cptn-fizzbin/eslint-plugin"

export default plugin.configFactory(
  {
    recommend: true,       // default: true
    typescript: true,      // default: auto-detected
    imports: true,         // default: true
    codestyle: true,       // default: auto-detected
    pathAliases: false,    // default: auto-detected
    react: false,          // default: auto-detected
  },
  [
    // Optional: append project-specific overrides
  ],
)
```

### Flags

`recommend` (default: `true`)
: Applies `@eslint/js` recommended rules plus curated baseline correctness rules
(`eqeqeq`, `no-eval`, `no-shadow`, `max-depth`, etc.) and camelCase filename
conventions for `.ts`/`.tsx` files (`check-file`)

`typescript` (default: auto-detected)
: Enables `typescript-eslint` recommended rules, the TypeScript parser,
type-aware linting, consistent type imports/exports, exhaustive switch
checking, and this package's own [`@cptn-fizzbin/no-as-unknown-as`](#custom-rules)
rule. Detected from a `tsconfig.json` next to the nearest `package.json`, or
a `typescript` dependency

`imports` (default: `true`)
: Enforces import ordering and grouping (`import-x`), circular dependency
detection, and file extension requirements

`codestyle` (default: auto-detected)
: Applies opinionated formatting via `@stylistic/eslint-plugin`: 2-space indent,
double quotes, no semicolons, 1tbs braces. Disabled automatically when Prettier
is detected (a `prettier` dependency, a `"prettier"` field in `package.json`, or
a Prettier config file next to the nearest `package.json`), to avoid conflicting
with Prettier's formatting

`pathAliases` (default: auto-detected)
: Enforces use of path aliases defined as `#`-prefixed keys in the nearest
`package.json` `imports` field and/or `compilerOptions.paths` in the
`tsconfig.json` next to it (`package.json` wins on conflicts). Detected when
either source defines at least one alias

`react` (default: auto-detected)
: Applies `eslint-plugin-react` and `eslint-plugin-react-hooks` recommended
rules, pre-configured for React 19 with the JSX transform. Detected from a
`react` dependency in the nearest `package.json`

`moduleType` (default: auto-detected)
: Overrides whether `__dirname`/`__filename` are restricted (they don't exist in
ESM). Auto-detected from the nearest `package.json`'s `"type"` field — `.mjs`/
`.mts` files are always covered, `.cjs`/`.cts` never are

### Detection helpers

Each auto-detected flag has a corresponding standalone function, useful when
composing configs manually or checking what would be detected:

```ts
import {
  detectModuleType,
  detectPathAliases,
  detectPrettier,
  detectReact,
  detectTypescript
} from "@cptn-fizzbin/eslint-plugin"

detectModuleType()  // "module" | "commonjs"
detectTypescript()  // boolean
detectPathAliases() // boolean
detectPrettier()    // boolean
detectReact()       // boolean
```

All accept an optional `cwd` argument (defaults to `process.cwd()`) and walk
upward to the nearest `package.json`.

### `__dirname` / `__filename` in ESM

The `recommended` config restricts `__dirname` and `__filename` (via
`no-restricted-globals`) since they're `undefined` in native ESM. This is
scoped automatically so it doesn't misfire on CommonJS projects:

- `.mjs`/`.mts` files are always restricted — they're ESM regardless of
  `package.json`.
- `.cjs`/`.cts` files are never restricted — they're CommonJS regardless of
  `package.json`.
- Plain `.js`/`.jsx`/`.ts`/`.tsx` files follow the nearest `package.json`'s
  `"type"` field,
  detected automatically at config-load time.

Pass `moduleType: "module" | "commonjs"` to `configFactory` to override
detection, or call `createRecommendedConfig(moduleType)` directly when
composing configs manually.

### `additional` parameter

Pass an array of `Linter.Config` objects as the second argument to append
project-specific overrides after the generated configs:

```ts
export default plugin.configFactory({}, [
  {
    files: ["src/**/*.ts"],
    rules: {
      "no-console": "warn",
    },
  },
])
```

## Individual Configs

All configs are also exported individually from `configs` for manual
composition:

```ts
import plugin from "@cptn-fizzbin/eslint-plugin"

const {
  recommended,
  typescript,
  imports,
  codestyle,
  pathAliases,
  react,
  browser,
  node
} = plugin.configs
```

| Config        | Description                                                                          |
|---------------|--------------------------------------------------------------------------------------|
| `recommended` | Base JS recommended rules + correctness rules + filename conventions. Use first      |
| `typescript`  | TypeScript parser, plugin, and type-aware rules (incl. `no-as-unknown-as`)           |
| `imports`     | Import ordering, cycle detection, and file extension rules                           |
| `codestyle`   | `@stylistic` formatting rules                                                        |
| `pathAliases` | Enforces path alias usage via `@dword-design/import-alias`                           |
| `react`       | React and React Hooks recommended rules (React 19, JSX transform)                    |
| `browser`     | Sets browser globals for files running in a browser context                          |
| `node`        | Sets Node.js globals for config files, build scripts, and server-side entry points   |

> **Note:** `browser` and `node` are only available via individual export — they
> are not included in `configFactory`. Apply them with scoped `files` globs to
> the appropriate parts of your project. Like every entry in `configs`, they are
> **arrays** of config objects, so map over them to add `files`.

### Example: Node + Browser project

```ts
import plugin from "@cptn-fizzbin/eslint-plugin"

const { browser, node } = plugin.configs

export default [
  ...plugin.configFactory(),
  ...browser.map((config) => ({ ...config, files: ["src/client/**"] })),
  ...node.map((config) => ({ ...config, files: ["src/server/**", "*.config.ts"] })),
]
```

## Custom rules

The package's ESLint plugin object is exported as `plugin` (also available as
`plugin.plugin` on the default export) and is registered under the
`@cptn-fizzbin` namespace by the `typescript` config.

| Rule                             | Description                                                                                        |
|----------------------------------|----------------------------------------------------------------------------------------------------|
| `@cptn-fizzbin/no-as-unknown-as` | Disallows `x as unknown as T` assertions, which bypass type checking. Enabled in `typescript`. |

To use the rule without the `typescript` config, register the plugin yourself:

```ts
import { plugin } from "@cptn-fizzbin/eslint-plugin"

export default [
  {
    plugins: { "@cptn-fizzbin": plugin },
    rules: { "@cptn-fizzbin/no-as-unknown-as": "error" },
  },
]
```

## Peer Dependencies

- `eslint` ^9.0.0

## License

Licensed under the [MIT License](LICENSE).
