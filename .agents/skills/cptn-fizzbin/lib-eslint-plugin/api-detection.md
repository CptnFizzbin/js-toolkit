# Project detection

The presets do not auto-select themselves; these helpers are exported so you can
decide what to include programmatically. `recommended` and `pathAliases` also
read the project at `process.cwd()` when loaded.

All detectors take an optional `cwd` (default `process.cwd()`) and walk up to
the nearest `package.json`; `tsconfig.json` and `.prettierrc*` are looked up
beside it.

| Function              | Result                                                                                                                        |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------|
| `detectTypescript()`  | `true` if `typescript` is in deps/devDeps/peerDeps, or `tsconfig.json` sits beside `package.json`                 |
| `detectReact()`       | `true` if `react` is in deps/devDeps/peerDeps                                                                                 |
| `detectPrettier()`    | `true` if `prettier` dep, a `"prettier"` key in `package.json`, or `.prettierrc*` / `prettier.config.*` beside it |
| `detectPathAliases()` | `true` if `package.json` `imports` has `#`-prefixed keys, or `tsconfig.json` `compilerOptions.paths` is non-empty |
| `detectModuleType()`  | `"module"` if `"type": "module"`, otherwise `"commonjs"`                                                                      |

`createRecommendedConfig(moduleType?)` builds `recommended` for an explicit
module type. The ESM ban covers `**/*.{js,jsx,mjs,ts,tsx,mts}` for `"module"`
and only `**/*.{mjs,mts}` for `"commonjs"`.

## Exports

Default export `fizzbin` = `{ recommended, typescript, imports, pathAliases,
codeStyle, react, browser, node, plugin }`. Named: the same presets and
`plugin`, plus `createRecommendedConfig`, `detectModuleType`,
`detectPathAliases`, `detectPrettier`, `detectReact`, `detectTypescript`; types
`ModuleType`, `FizzbinEslintPlugin`.
