# @cptn-fizzbin/oxlint-plugin

An [Oxlint](https://oxc.rs/docs/guide/usage/linter) port of
[`@cptn-fizzbin/eslint-plugin`](../eslint-plugin): the same profiles
(`base`, `esm`, `typescript`, `imports`, `filenames`, `react`, `pathAliases`,
`browser`, `node`), the same project auto-detection, and the same custom
`no-as-unknown-as` rule, expressed as Oxlint configs.

## Installation

```sh
yarn add -D @cptn-fizzbin/oxlint-plugin oxlint oxlint-tsgolint
```

`oxlint-tsgolint` is optional; it is only needed for type-aware rules
(`switch-exhaustiveness-check`, `consistent-type-exports`).

## Quick Start

```ts
// oxlint.config.ts
import fizzbin from "@cptn-fizzbin/oxlint-plugin"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [
    fizzbin.configs.recommended, // also enables typescript, filenames, react and pathAliases as detected
  ],
})
```

Every config is a single Oxlint config object, so list the ones you want in
`extends` (later entries win) and put project-specific rules after it.
Requires `oxlint.config.ts`; JS plugins and `extends` of config objects are not
available from `.oxlintrc.json`.

## Configs

| Config        | Description                                                                          |
|---------------|--------------------------------------------------------------------------------------|
| `recommended` | Auto-configured set of the profiles below, chosen from `package.json`. Use first   |
| `base`        | Ignores `dist`/`types`/`node_modules`, `correctness` category + baseline rules       |
| `esm`         | Restricts `__dirname`/`__filename` in ESM files                                      |
| `typescript`  | Oxlint `typescript` plugin, type-aware rules, consistent type imports, `no-as-unknown-as` |
| `filenames`   | camelCase `.ts`/`.tsx` filenames (`**/routes/**` is exempt) via `unicorn/filename-case` |
| `codeStyle`   | Your `@stylistic` rules and import order, run inside Oxlint as JS plugins (no ESLint needed). Skipped when Prettier or `@cptn-fizzbin/eslint-plugin` is detected |
| `imports`     | Oxlint `import` plugin: cycles, duplicates, extensions, import hygiene               |
| `pathAliases` | Enforces aliases from `package.json` `imports` / `tsconfig.json` `paths`. Only include when the project defines aliases |
| `react`       | Oxlint `react` plugin (includes hooks rules), React 19 JSX transform                 |
| `browser`     | Browser globals and type-aware linting                                               |
| `node`        | Node.js globals and the `node` plugin                                                |

`recommended` includes `base`, `esm`, `imports`, and, when detected:
`codeStyle` (unless Prettier or `@cptn-fizzbin/eslint-plugin` is a dependency), `typescript`
(a `typescript` dependency or sibling `tsconfig.json`), `filenames` (same as
`typescript`), `react` (a `react` dependency) and `pathAliases` (aliases defined).
Customize it with `fizzbin.customize({ typescript: { typeAware: false }, react: false })`.

### Scoping `browser` / `node`

Use `overrides` to scope globals to part of a project:

```ts
export default defineConfig({
  extends: [fizzbin.configs.recommended],
  overrides: [
    { files: ["src/client/**"], env: { browser: true } },
    { files: ["src/server/**", "*.config.ts"], env: { node: true } },
  ],
})
```

## Formatting with `codeStyle` (Oxlint only)

Oxlint has no formatting rules of its own, but it can run ESLint plugins. The
`codeStyle` config loads `@stylistic/eslint-plugin` with the same settings as
the ESLint plugin (2-space indent, double quotes, no semicolons, `1tbs`,
operator line breaks) as an Oxlint JS plugin, so rule names keep their
`@stylistic/` prefix and existing disable comments carry over. Import order
uses `perfectionist/sort-imports`, configured to match `import-x/order`
(builtin, external, internal aliases, parent/sibling/index, blank lines
between groups, alphabetized). Run `oxlint --fix` twice for fixes that overlap.
Pass `codeStyle: { sortImports: false }` to `customize` to skip the import order.

Not covered: `package.json` style (`eslint-plugin-package-json`).

## `package.json` style

Oxlint only lints JavaScript and TypeScript, so `package.json` is linted by
ESLint with [`eslint-plugin-package-json`](https://github.com/michaelfaith/eslint-plugin-package-json)'s
`recommended` rules (required and valid fields, sorted collections, no
redundant entries) and `stylistic` rules (property order, script name casing,
`bin` name casing, `exports` subpath style). Install `eslint` alongside this package, then:

```ts
// eslint.config.ts
export { default } from "@cptn-fizzbin/oxlint-plugin/package-json"
```

```jsonc
// package.json
{
  "scripts": {
    "package-json": "eslint package.json",
    "package-json:fix": "yarn package-json --fix",
    "package-json:lint": "yarn package-json"
  }
}
```

In a monorepo, one `eslint.config.ts` at the root covers every workspace.

## Hybrid with ESLint for formatting

If you would rather keep ESLint as the formatter, `codeStyle` is skipped automatically once
`@cptn-fizzbin/eslint-plugin` is a dependency. Pair it with
`@cptn-fizzbin/eslint-plugin`, which switches itself to a formatting-only
mode whenever `oxlint` is a dependency, so each tool does one job:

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

```ts
// eslint.config.ts: becomes formatting-only because oxlint is installed
import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [...fizzbin.configs.recommended]
```

The root `lint` / `fix` scripts (`npm-run-all '*:lint'` / `'*:fix'`) pick up
`format:*` and `code:*` automatically. `yarn ci:check-packages` requires this
script set instead of `eslint*` for packages that depend on `oxlint`.

## Differences from the ESLint plugin

| ESLint plugin                           | Oxlint port                                                            |
|-----------------------------------------|------------------------------------------------------------------------|
| `codeStyle` (`@stylistic`)              | `codeStyle`: the same rules via JS plugin                              |
| `import-x/order` (alphabetized groups)  | `perfectionist/sort-imports` configured to match                       |
| `eslint-plugin-package-json`            | `./package-json`, run by ESLint (Oxlint cannot lint JSON)              |
| `check-file/filename-naming-convention` | `unicorn/filename-case`: only camel/pascal/snake/kebab; also enables unicorn's `correctness` rules |
| `typescript-eslint` recommended         | Oxlint `typescript` `correctness` rules (stricter: includes type-checked ones), plus `no-explicit-any`, `no-namespace` and others |
| `eslint-plugin-react` + hooks           | Oxlint `react` plugin (hooks rules are built in)                       |
| `eslint-plugin-n`                       | Oxlint `node` plugin                                                   |
| `@typescript-eslint/no-unused-vars`     | Core `no-unused-vars` with the same `_` ignore patterns                |

Oxlint JS plugins (`@cptn-fizzbin/no-as-unknown-as` and
`@dword-design/import-alias/prefer-alias`) are in alpha upstream.

## Custom rules

| Rule                             | Description                                                                                    |
|----------------------------------|------------------------------------------------------------------------------------------------|
| `@cptn-fizzbin/no-as-unknown-as` | Disallows `x as unknown as T` assertions, which bypass type checking. Enabled in `typescript`. |

To use it without the `typescript` config:

```ts
export default defineConfig({
  jsPlugins: [{ name: "@cptn-fizzbin", specifier: "@cptn-fizzbin/oxlint-plugin/plugin" }],
  rules: { "@cptn-fizzbin/no-as-unknown-as": "error" },
})
```

## Detection helpers

`detectModuleType`, `detectTypescript`, `detectReact` and `detectPathAliases` are
exported. Detection reads the nearest `package.json` above `process.cwd()`, so run
Oxlint from the package directory.

## Peer Dependencies

- `oxlint` >=1.98.0
- `eslint` ^10 (optional, only for `./package-json`)
- `oxlint-tsgolint` (optional, for type-aware rules)

## License

Licensed under the [MIT License](LICENSE).
