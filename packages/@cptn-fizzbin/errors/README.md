# @cptn-fizzbin/errors

Minimal TypeScript package providing types and utilities for working with
errors and other thrown values in Node.js.

---

## Installation

```bash
yarn add @cptn-fizzbin/errors
```

---

## Types

### `ErrorLike`

A structural interface matching the shape of a native `Error`. Native
`Error` instances satisfy this interface, as do plain objects deserialized
from JSON or received across a worker/IPC boundary.

```ts
interface ErrorLike {
  name: string;
  message: string;
  stack?: string;
  cause?: unknown;
}
```

---

## Type guards

### `isErrorLike(value)`

Returns `true` and narrows to `ErrorLike` when `value` has string `name` and
`message` properties.

```ts
import { isErrorLike } from '@cptn-fizzbin/errors';

if (isErrorLike(value)) {
  console.log(value.message);
}
```

### `isError(value)`

Returns `true` and narrows to `Error` when `value` is a native `Error`
instance (including subclasses such as `TypeError` or custom error classes).

```ts
import { isError } from '@cptn-fizzbin/errors';

if (isError(value)) {
  console.log(value.stack);
}
```

---

## Utilities

### `toErrorLike(value)`

Normalizes an arbitrary thrown value into an `ErrorLike`. Values that already
satisfy `isErrorLike` are returned as-is; everything else (strings, numbers,
plain objects, `undefined`, etc.) is wrapped so downstream error handling can
rely on a consistent shape regardless of what was actually thrown. A
wrapped object's message is its `toString()`, or JSON when that only yields
`[object Object]`. Arrays always use JSON. Circular references appear in the
JSON as `[cyclical reference]`.

```ts
import { toErrorLike } from '@cptn-fizzbin/errors';

try {
  doSomething();
} catch (thrown) {
  const error = toErrorLike(thrown);
  logger.error(error.message);
}
```

### `toError(value)`

Normalizes an arbitrary thrown value into a native `Error` instance. `Error`
instances are returned unchanged; everything else is converted via
`toErrorLike` and wrapped in a new `Error` with its `name` and `cause`
preserved.

```ts
import { toError } from '@cptn-fizzbin/errors';

try {
  doSomething();
} catch (thrown) {
  throw toError(thrown);
}
```

### `getErrorMessage(value)`

Extracts a human-readable message from an arbitrary thrown value, so callers
never need to guard against non-`Error` throws in a `catch` block.

```ts
import { getErrorMessage } from '@cptn-fizzbin/errors';

try {
  doSomething();
} catch (thrown) {
  console.error(getErrorMessage(thrown));
}
```

### `stringifyError(error, options?)`

Renders an `ErrorLike` as a single human-readable string, following the
`cause` chain and preferring `stack` over `name`/`message` when a stack trace
is available. A `cause` that refers back to an error already in the chain is
rendered as `[cyclical reference]`, and a cause that is not error-like is
converted to text the same way as in `toErrorLike`. Intended for logging and
diagnostic output rather than for parsing.

```ts
import { stringifyError, toErrorLike } from '@cptn-fizzbin/errors';

try {
  doSomething();
} catch (thrown) {
  console.error(stringifyError(toErrorLike(thrown)));
}
```

Both parts of the output can be turned off:

| Option | Default | Effect |
|---|---|---|
| `includeStack` | `true` | Render `stack` when present; `false` always renders `name: message`. |
| `includeCauses` | `true` | Append a `Caused by: …` line for each entry in the `cause` chain. |

```ts
stringifyError(error, { includeStack: false });
// Error: outer
// Caused by: Error: inner
```

---

### `ErrorUtils`

A namespace object bundling all of the above for consumers who prefer a
single import:

```ts
import { ErrorUtils } from '@cptn-fizzbin/errors';

try {
  doSomething();
} catch (thrown) {
  console.error(ErrorUtils.stringifyError(ErrorUtils.toErrorLike(thrown)));
}
```

## License

Licensed under [MPL 2.0](LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!
