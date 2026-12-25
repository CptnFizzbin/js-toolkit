# @cptn-fizzbin/errors

`@cptn-fizzbin/errors` is a small, dependency-free set of types and helpers for
dealing with thrown values. JavaScript lets code throw anything — strings,
plain objects, `undefined` — so a `catch` block receives `unknown`. These
helpers narrow, normalize and format such values so logging and rethrowing
are safe and consistent.

**Source:** `packages/@cptn-fizzbin/errors`

## Installation

```bash
yarn add @cptn-fizzbin/errors
```

- **Peer dependencies:** none.
- **Runtime dependencies:** none.
- **Node:** `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Getting started

```ts
import { getErrorMessage, stringifyError, toError, toErrorLike } from '@cptn-fizzbin/errors';

try {
  await syncUsers();
} catch (thrown) {
  logger.error(stringifyError(toErrorLike(thrown)));
  throw new Error(`User sync failed: ${getErrorMessage(thrown)}`, { cause: toError(thrown) });
}
```

All functions are also available on the `ErrorUtils` namespace object:

```ts
import { ErrorUtils } from '@cptn-fizzbin/errors';

console.error(ErrorUtils.stringifyError(ErrorUtils.toErrorLike(thrown)));
```

## Concepts

### `Error` vs. `ErrorLike`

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

### Normalization rules

| Input | `toErrorLike` result | `toError` result |
|---|---|---|
| `Error` instance | Same object | Same object |
| Error-like object | Same object | New `Error` with same `name`, `message`, `cause` |
| String `s` | `{ name: 'Error', message: s }` | `new Error(s)` |
| Anything else | `{ name: 'UnknownError', message: JSON.stringify(value) }` (or `String(value)` if that fails/returns `undefined`) | New `Error` named `UnknownError` |

`getErrorMessage(value)` returns the `message` from `toErrorLike(value)`.

### Formatting

`stringifyError(error)` returns the `stack` when present (otherwise
`name: message`) followed by one `Caused by: …` line per entry in the `cause`
chain. Non-error causes are rendered with `String()`. The output is intended
for logs, not for parsing.

```text
Error: outer
Caused by: Error: middle
Caused by: Error: inner
```

## API overview

| Export | Kind | Purpose |
|---|---|---|
| `ErrorLike` | type | Structural shape of an error. |
| `isError(value)` | function | Type guard for native `Error` instances (including subclasses). |
| `isErrorLike(value)` | function | Type guard for objects with string `name` and `message`. |
| `toErrorLike(value)` | function | Normalize any value into an `ErrorLike`. |
| `toError(value)` | function | Normalize any value into a native `Error`. |
| `getErrorMessage(value)` | function | Extract a message string from any value. |
| `stringifyError(error)` | function | Render an `ErrorLike` and its cause chain as text. |
| `ErrorUtils` | object | Namespace bundling all of the functions above. |

## Notes

- `stringifyError` accepts an `ErrorLike`; wrap unknown values with
  `toErrorLike` first.
- When `toError` wraps a non-`Error` value, the new error's stack trace points
  to the `toError` call rather than the original throw site.
- `stringifyError` does not detect circular `cause` chains.
