---
order: 1
---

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

## Guides

- [Concepts](concepts.md)
- [API overview](api.md)
