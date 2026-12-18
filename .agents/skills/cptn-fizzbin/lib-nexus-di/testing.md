# Testing — `TestContext`

> Examples assume the refs from the Quick start in [SKILL.md](SKILL.md) and
> [scopes.md](scopes.md).

`import { TestContext } from "@cptn-fizzbin/nexus-di/test-utils"` — a `Context`
subclass. No builder/`build()` needed.

| Member                                 | Behaviour                                                                   |
|----------------------------------------|-----------------------------------------------------------------------------|
| `new TestContext(services?, scopes?)`  | Empty by default; accepts **any** scope unless `scopes` is given.           |
| `.add(ref, valueOrProvider)`           | Value or `(ctx) => value`; may be `Partial<T>`; returns `this`.             |
| re-`add()` same ref                    | Replaces the provider; throws once that service has been resolved.          |
| `.clone()`                             | Same providers and scope rules, fresh cache.                                |
| `TestContext.wrap(ctx)`                | Copies an existing `Context`'s registrations and keeps its scopes.          |

```ts
import { TestContext } from "@cptn-fizzbin/nexus-di/test-utils"
import { describe, expect, it, vi } from "vitest"

describe("UserService", () => {
  it("queries users", () => {
    const query = vi.fn(() => [{ id: "1" }])
    const ctx = new TestContext().add(dbRef, { query })

    // Calling the real factory keeps the test honest about which deps it needs.
    const service = UserService.ref.factory(ctx)

    expect(service.findAll()).toEqual([{ id: "1" }])
  })
})
```

Override one service in a fully wired production context:

```ts
const ctx = TestContext.wrap(buildAppContext()).add(dbRef, fakeDb)
```

Express handlers: return a `TestContext` from the provider (it satisfies
`Context<RequestContextScope>`), e.g.
`nexusDiContext(() => new TestContext().add(dbRef, fakeDb))`.
