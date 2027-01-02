---
"@cptn-fizzbin/errors": patch
---

Circular references are now rendered as `[cyclical reference]`:

- `stringifyError` no longer overflows the stack on a self-referencing or circular `cause`.
- `toErrorLike`, `toError` and `getErrorMessage` keep the rest of a circular object in the message instead of falling back to `[object Object]`.

`stringifyError` also renders plain object causes as JSON instead of `[object Object]`.
