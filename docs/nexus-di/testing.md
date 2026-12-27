---
order: 5
---

# Testing

Part of [`@cptn-fizzbin/nexus-di`](index.md).

`TestContext` is a `Context` subclass for unit tests. Register stubs directly —
no builder or `build()` step — then resolve or call a ref's real factory
against them.

```ts
import { TestContext } from "@cptn-fizzbin/nexus-di/test-utils"

const ctx = new TestContext().add(dbRef, { query: () => [] })

const service = UserService.ref.factory(ctx)
```

- `add(ref, valueOrProvider)` accepts a value or `(ctx) => value`, and the value
  may be a `Partial` of the service type.
- Re-registering a service is allowed until it has been resolved; `clone()`
  returns a copy with a fresh cache.
- `TestContext.wrap(ctx)` opens up an existing `Context` (keeping its scopes)
  for overrides.
- A `TestContext` accepts refs of any scope unless constructed with
  `new TestContext(services, scopes)`.
