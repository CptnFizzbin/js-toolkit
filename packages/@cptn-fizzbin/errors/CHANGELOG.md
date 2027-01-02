# @cptn-fizzbin/errors

## 0.2.0

### Minor Changes

- cd2cf5c: Add an optional `options` argument to `stringifyError` with `includeStack` and `includeCauses` flags. Both default to `true`, so existing output is unchanged.

### Patch Changes

- 219bffb: Circular references are now rendered as `[cyclical reference]`:
  
  - `stringifyError` no longer overflows the stack on a self-referencing or circular `cause`.
  - `toErrorLike`, `toError` and `getErrorMessage` keep the rest of a circular object in the message instead of falling back to `[object Object]`.
  
  Objects are converted to text with their `toString()`, falling back to JSON when that only yields `[object Object]`. Arrays always use JSON.
- aad442e: chore(deps-dev): Bump the dev-dependencies group across 1 directory with 6 updates

## 0.1.2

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
