# Individual configs (`fizzbin.configs.*`)

Each is a `readonly ConfigObject[]` — spread it into your array.

| Config        | What it does                                                                                                                                                                                                                                                                                                                                                  |
|---------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `recommended` | Global ignores (`**/dist/**`, `**/types/**`, `**/node_modules/**`); `@eslint/js` recommended; `eqeqeq`, `no-console`, `no-eval`, `no-shadow`, `max-depth` 4, `max-classes-per-file` 1, `default-case`, `default-case-last`, `no-inner-declarations`, `unicode-bom`; bans `__dirname`/`__filename` in ESM files |
| `typescript`  | typescript-eslint recommended scoped to `**/*.ts`/`**/*.tsx`; `projectService: true` (type-aware); `consistent-type-imports`/`-exports`; `switch-exhaustiveness-check`; `no-unused-vars` ignoring `^_`; registers the `@cptn-fizzbin` plugin and enables `@cptn-fizzbin/no-as-unknown-as`                                                                     |
| `imports`     | import-x recommended + TypeScript resolver; `import-x/order` (alphabetized groups, `#…` aliases as `internal`, blank line between groups), `no-cycle`, `no-duplicates`, `extensions` (`ignorePackages`, auto-fix), `first`, `newline-after-import`, top-level type specifiers                                                                                 |
| `pathAliases` | `@dword-design/import-alias/prefer-alias` with aliases from `package.json` `#` imports and `tsconfig.json` `compilerOptions.paths`                                                                                                                                                                                                                |
| `codestyle`   | `@stylistic` preset: 2-space indent, double quotes, no semicolons, 1tbs, arrow parens; operators break *before* the line (assignments after); no delimiters in multiline type members                                                                                                                                                                         |
| `react`       | eslint-plugin-react + react-hooks recommended; React version pinned to `19.0`; disables `react-in-jsx-scope`, `prop-types`, `no-children-prop`, `no-unescaped-entities`                                                                                                                                                                                       |
| `browser`     | `globals.browser` + `projectService: true`                                                                                                                                                                                                                                                                                                                    |
| `node`        | `globals.node`                                                                                                                                                                                                                                                                                                                                                |

`browser`/`node` are arrays with one object — destructure before adding `files`:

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
