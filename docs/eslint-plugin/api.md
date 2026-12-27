---
order: 4
---

# API and presets

Part of [`@cptn-fizzbin/eslint-plugin`](index.md).

| Export | Kind | Description |
|--------|------|-------------|
| `default` (`fizzbin`) | `FizzbinEslintPlugin` | `{ recommended, typescript, imports, pathAliases, codeStyle, react, browser, node, plugin }` |
| `recommended`, `typescript`, `imports`, `pathAliases`, `codeStyle`, `react`, `browser`, `node` | `readonly ConfigObject[]` | [Presets](#presets); also named exports |
| `plugin` | `ESLint.Plugin` | Custom rules (`no-as-unknown-as`) |
| `createRecommendedConfig(moduleType?)` | function | `recommended` for an explicit module type |
| `detectTypescript(cwd?)` | function | `typescript` dep or sibling `tsconfig.json` |
| `detectReact(cwd?)` | function | `react` dep |
| `detectPrettier(cwd?)` | function | `prettier` dep, `"prettier"` key, or Prettier config file |
| `detectPathAliases(cwd?)` | function | `#` keys in `package.json` `imports` or non-empty `tsconfig` `paths` |
| `detectModuleType(cwd?)` | function | `"module"` or `"commonjs"` |
| `ModuleType` | type | `"commonjs" \| "module"` |

## Presets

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
