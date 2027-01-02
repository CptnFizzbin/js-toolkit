# @cptn-fizzbin/eslint-plugin

## 0.2.2

### Patch Changes

- aad442e: chore(deps-dev): Bump the dev-dependencies group across 1 directory with 6 updates
- aad442e: chore(deps): Bump the production-dependencies group across 1 directory with 12 updates

## 0.2.1

### Patch Changes

- a08bacc: The README names the ESLint version the package requires, `^10.0.0`.

## 0.2.0

### Minor Changes

- 46e3788: `recommended` switches to a formatting-only mode (the new `format` config) when `oxlint` is a dependency, so ESLint formats and `@cptn-fizzbin/oxlint-plugin` lints. Add `customize({ oxlint })` to force it.
- 54ce0c8: Ship ESM only. The CommonJS build is removed: it could not be loaded where it
  reached a dependency that uses top-level `await`.
- 3e446d0: Require ESLint 10. The plugin builds on `@eslint/js` 10, so ESLint 9 is no longer a supported peer.
  
  The `react` config wraps `eslint-plugin-react` with `@eslint/compat`, because some of its rules crash on ESLint 10.

### Patch Changes

- 9613e9b: Bump the production-dependencies group across 1 directory with 5 updates
- 3c86366: Update Eslint
- 86c0000: Declare `author` and `"sideEffects": false` in `package.json`, so bundlers can drop unused modules.
- 54ce0c8: Support Node 22 (`^22.24.0`) again alongside Node 24 and 26.

## 0.1.1

### Patch Changes

- Testing automatic publishing

## 0.1.0

### Minor Changes

- 074d909: Initial Release
