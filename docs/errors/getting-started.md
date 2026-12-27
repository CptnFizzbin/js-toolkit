---
order: 1
---

# Getting started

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
