---
order: 3
---

# Testing

Part of [`@cptn-fizzbin/nexus-di-express`](index.md).

The provider passed to `nexusDiContext` can return a `TestContext` from `@cptn-fizzbin/nexus-di/test-utils`, which lets tests
stub services without building the full graph:

```ts
import { TestContext } from "@cptn-fizzbin/nexus-di/test-utils"

app.use(nexusDiContext(() => new TestContext().add(dbRef, fakeDb)))
```
