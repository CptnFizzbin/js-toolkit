# Project detection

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

Default export `fizzbin` = `{ configFactory, configs, plugin }`. Named:
`configFactory`, `configs`, `plugin`, `createRecommendedConfig`,
`detectModuleType`, `detectPathAliases`, `detectPrettier`, `detectReact`,
`detectTypescript`; types `ConfigFactoryOptions`, `ModuleType`,
`FizzbinEslintPlugin`.
