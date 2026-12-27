# @cptn-fizzbin/eslint-plugin

Common ESLint rules and configs, exported as plain flat configs that you spread
into your `eslint.config.ts`. There is no config factory: pick the configs your
project needs.

## Installation

```sh
npm install --save-dev @cptn-fizzbin/eslint-plugin eslint
# or
yarn add -D @cptn-fizzbin/eslint-plugin eslint
```

## Quick Start

```ts
// eslint.config.ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended, // also enables typescript, react, codeStyle and pathAliases as detected
  ...fizzbin.imports,
]
```

Every config is an **array** of config objects, so spread it (`...`) into your
config array. Later entries win, so put project-specific overrides last.

## Configs

| Config        | Description                                                                         |
|---------------|-------------------------------------------------------------------------------------|
| `recommended` | Auto-configured list of the profiles below, chosen from `package.json`. Use first |
| `base`        | Ignores `dist`/`types`/`node_modules`, `@eslint/js` recommended + correctness rules |
| `esm`         | Restricts `__dirname`/`__filename` in ESM files                                     |
| `filenames`   | camelCase `.ts`/`.tsx` filenames (TanStack Router `**/routes/**` is exempt)         |
| `typescript`  | TypeScript parser, `typescript-eslint` recommended and type-aware rules (incl. `no-as-unknown-as`) |
| `imports`     | Import ordering (`import-x`), cycle detection, and file extension rules             |
| `codeStyle`   | `@stylistic` formatting (2 spaces, double quotes, no semicolons, 1tbs). Skip when using Prettier |
| `pathAliases` | Enforces path aliases from `package.json` `imports` / `tsconfig.json` `paths`. Only include when the project defines aliases |
| `react`       | `eslint-plugin-react` and `react-hooks` recommended rules (React 19, JSX transform) |
| `format`      | Formatting only (`codeStyle` + import ordering), no lint rules. What `recommended` becomes when `oxlint` is a dependency |
| `browser`     | Browser globals and type-aware linting, for files that run in a browser             |
| `node`        | Node.js globals, for config files, build scripts and server-side entry points       |

`recommended` is just a list of profiles, included based on `package.json`:

| Profile       | Enabled when                                                                 |
|---------------|------------------------------------------------------------------------------|
| `base`, `esm` | Always                                                                       |
| `filenames`   | Same as `typescript`                                                         |
| `typescript`  | `typescript` is a dependency, or a `tsconfig.json` sits next to `package.json` |
| `react`       | `react` is a dependency                                                      |
| `codeStyle`   | Prettier is **not** detected                                                 |
| `pathAliases` | `package.json` `imports` or `tsconfig.json` `paths` define aliases           |

`imports`, `browser` and `node` are never auto-enabled. Override any profile with
`createRecommendedConfig({ typescript: false, codeStyle: true, ... })`.
Exempt more paths from `filenames` with `createRecommendedConfig({ filenamesIgnore: ["**/generated/**"] })`
(added to the default `**/routes/**`).
`typescript` and `browser` enable `projectService`, so every linted TypeScript
file must be covered by a `tsconfig.json`.

Each config is also available as a named export
(`import { recommended, codeStyle } from "@cptn-fizzbin/eslint-plugin"`).

### Hybrid with Oxlint

When `oxlint` is a dependency (dev or peer) of the nearest `package.json`, or of
any `package.json` above it (so a workspace-root dependency counts),
`recommended` switches into **formatting-only mode**: it becomes the `format`
config (`@stylistic` code style, `package.json` style, and import ordering) and
drops every lint rule, leaving linting to
[`@cptn-fizzbin/oxlint-plugin`](../oxlint-plugin). Oxlint has no formatting
rules, and ESLint keeps your exact style (e.g. operator line breaks) that
`oxfmt` would change. The TypeScript parser is registered without type
information, so formatting stays fast.

```jsonc
// package.json
{
  "scripts": {
    "format": "eslint .",
    "format:fix": "yarn format --fix",
    "format:lint": "yarn format",
    "code:fix": "oxlint --fix",
    "code:lint": "oxlint"
  }
}
```

Force it either way with `fizzbin.customize({ oxlint: true | false })`. In
formatting mode the other profile options are ignored; `codeStyle` still
applies (and is skipped when Prettier is detected).

### Example: React project with path aliases

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.pathAliases,
  ...fizzbin.codeStyle,
  ...fizzbin.react,
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
    },
  },
]
```

### Example: Node + Browser project

`browser` and `node` are meant to be scoped to part of a project with `files`
globs. Since they are arrays, map over them:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.browser.map((config) => ({ ...config, files: ["src/client/**"] })),
  ...fizzbin.node.map((config) => ({ ...config, files: ["src/server/**", "*.config.ts"] })),
]
```

### Detection helpers

`recommended` uses these helpers to pick its profiles; they are also exported if you want to decide
programmatically what to include:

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

The `recommended` config detects the module type of the project at
`process.cwd()` when it is loaded. To override detection, spread
`createRecommendedConfig({ moduleType })` instead of `recommended`:

```ts
import fizzbin, { createRecommendedConfig } from "@cptn-fizzbin/eslint-plugin"

export default [
  ...createRecommendedConfig({ moduleType: "commonjs" }),
]
```

## Custom rules

The package's ESLint plugin object is exported as `plugin` (also available as
`fizzbin.plugin` on the default export) and is registered under the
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

- `eslint` ^10.0.0

## License

Licensed under the [MIT License](LICENSE).
