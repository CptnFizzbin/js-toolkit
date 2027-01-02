---
order: 2
---

# Concepts

## `Error` vs. `ErrorLike`

`ErrorLike` is a structural type:

```ts
interface ErrorLike {
  name: string;
  message: string;
  stack?: string;
  cause?: unknown;
}
```

Native `Error` instances satisfy it, and so do plain objects that lost their
prototype — for example errors deserialized from JSON or received over a
worker/IPC boundary. Use `isError` when you need a real `Error` instance and
`isErrorLike` when the shape is enough.

## Normalization rules

| Input | `toErrorLike` result | `toError` result |
|---|---|---|
| `Error` instance | Same object | Same object |
| Error-like object | Same object | New `Error` with same `name`, `message`, `cause` |
| String `s` | `{ name: 'Error', message: s }` | `new Error(s)` |
| Anything else | `{ name: 'UnknownError', message: JSON.stringify(value) }` (or `String(value)` if that fails/returns `undefined`) | New `Error` named `UnknownError` |

`getErrorMessage(value)` returns the `message` from `toErrorLike(value)`.

## Formatting

`stringifyError(error)` returns the `stack` when present (otherwise
`name: message`) followed by one `Caused by: …` line per entry in the `cause`
chain. Non-error causes are rendered with `String()`. The output is intended
for logs, not for parsing.

```text
Error: outer
Caused by: Error: middle
Caused by: Error: inner
```

Pass `includeStack: false` to render `name: message` for every error in the
chain, or `includeCauses: false` to leave the chain out. Both default to `true`.

```ts
stringifyError(error, { includeStack: false, includeCauses: false });
// Error: outer
```
