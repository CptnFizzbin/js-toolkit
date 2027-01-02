# @cptn-fizzbin/oxlint-plugin

## 0.1.1

### Patch Changes

- aad442e: chore(deps-dev): Bump the dev-dependencies group across 1 directory with 6 updates
- aad442e: chore(deps): Bump the production-dependencies group across 1 directory with 12 updates

## 0.1.0

### Minor Changes

- 46e3788: Add `@cptn-fizzbin/oxlint-plugin`, an Oxlint port of `@cptn-fizzbin/eslint-plugin` with the same profiles, project detection and `no-as-unknown-as` rule.
- 54ce0c8: Ship ESM only. The CommonJS build is removed: it could not be loaded where it
  reached a dependency that uses top-level `await`.
- 46e3788: Add a `codeStyle` config that runs the ESLint plugin's `@stylistic` rules and a matching `perfectionist` import order inside Oxlint as JS plugins. Off by default when Prettier or `@cptn-fizzbin/eslint-plugin` is detected.
- 86c0000: Add `./package-json`, an ESLint config for `package.json` recommended and style rules (`eslint-plugin-package-json`), since Oxlint cannot lint JSON. Also enable the `@eslint/js` and `typescript-eslint` recommended rules that Oxlint keeps outside its `correctness` category (`no-explicit-any`, `no-empty`, `prefer-const`, ...).

### Patch Changes

- 9613e9b: Bump the production-dependencies group across 1 directory with 5 updates
- 86c0000: Declare `author` and `"sideEffects": false` in `package.json`, so bundlers can drop unused modules.
- 54ce0c8: Support Node 22 (`^22.24.0`) again alongside Node 24 and 26.
