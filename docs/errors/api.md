---
order: 3
---

# API overview

| Export | Kind | Purpose |
|---|---|---|
| `ErrorLike` | type | Structural shape of an error. |
| `isError(value)` | function | Type guard for native `Error` instances (including subclasses). |
| `isErrorLike(value)` | function | Type guard for objects with string `name` and `message`. |
| `toErrorLike(value)` | function | Normalize any value into an `ErrorLike`. |
| `toError(value)` | function | Normalize any value into a native `Error`. |
| `getErrorMessage(value)` | function | Extract a message string from any value. |
| `stringifyError(error, options?)` | function | Render an `ErrorLike` and its cause chain as text. |
| `StringifyErrorOptions` | type | `includeStack` and `includeCauses` flags for `stringifyError`, both `true` by default. |
| `ErrorUtils` | object | Namespace bundling all of the functions above. |

## Notes

- `stringifyError` accepts an `ErrorLike`; wrap unknown values with
  `toErrorLike` first.
- When `toError` wraps a non-`Error` value, the new error's stack trace points
  to the `toError` call rather than the original throw site.
- Circular references are rendered as `[cyclical reference]`, both in `cause`
  chains and inside objects converted to text.
