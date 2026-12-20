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
| `imports`     | Oxlint `import` plugin: cycles, duplicates, extensions, import hygiene               |
| `pathAliases` | Enforces aliases from `package.json` `imports` / `tsconfig.json` `paths`. Only include when the project defines aliases |
| `react`       | Oxlint `react` plugin (includes hooks rules), React 19 JSX transform                 |
| `browser`     | Browser globals and type-aware linting                                               |
| `node`        | Node.js globals and the `node` plugin                                                |

`recommended` includes `base`, `esm`, `imports`, and, when detected: `typescript`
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

## Hybrid with ESLint for formatting

Oxlint does not format code or order imports. Pair it with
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
| `codeStyle` (`@stylistic`)              | Not ported. Stays in ESLint, which runs formatting-only (see above)    |
| `import-x/order` (alphabetized groups)  | Not ported. Stays in ESLint's formatting-only mode                     |
| `eslint-plugin-package-json`            | Not ported                                                             |
| `check-file/filename-naming-convention` | `unicorn/filename-case`: only camel/pascal/snake/kebab; also enables unicorn's `correctness` rules |
| `typescript-eslint` recommended         | Oxlint `typescript` plugin `correctness` rules                         |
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
- `oxlint-tsgolint` (optional, for type-aware rules)

## License

Licensed under the [MIT License](LICENSE).
