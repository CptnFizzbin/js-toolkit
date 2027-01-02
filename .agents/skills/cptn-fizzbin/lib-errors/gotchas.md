# Errors gotchas

Pitfalls when using `@cptn-fizzbin/errors`.

- `stringifyError` takes an `ErrorLike`, not `unknown` — wrap with
  `toErrorLike(thrown)` first.
- `stringifyError` prefers `stack`, which already starts with
  `Name: message`; don't prepend the message yourself.
- `toError` on a plain error-like object creates a **new** `Error`, so its
  `stack` points at the `toError` call, not the original throw site. The
  original object's `stack` is not copied.
- Non-error objects become `UnknownError`, with their `toString()` as the
  message, or JSON if that only yields `[object Object]`, e.g.
  `toErrorLike({ code: 'ECONNRESET' }).message === '{"code":"ECONNRESET"}'`.
  `undefined` becomes the message `'undefined'`.
- `isErrorLike` is structural: `{ name: 'x', message: 'y' }` passes, but an
  object with only `message` does not.
- `stringifyError` ends a circular cause chain with
  `Caused by: [cyclical reference]`. The error object itself is not modified,
  so other code that walks `cause` still needs its own cycle check.
