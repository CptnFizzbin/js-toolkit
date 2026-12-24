# `@cptn-fizzbin/nexus-di`

Nexus DI is a lightweight, type-safe dependency injection container for Node.
Services are described once as typed **service refs** (optionally bundling
their factory and declared dependencies), registered on a `ContextBuilder`,
and resolved from the built `Context`. Each service is constructed lazily on
first use and cached as a singleton for the lifetime of that context. Optional
**scopes** (e.g. `"request"`) stop long-lived services from depending on
short-lived ones, checked at both compile time and runtime. For Express
integration see [`@cptn-fizzbin/nexus-di-express`](../nexus-di-express.md).

## Installation

```sh
yarn add @cptn-fizzbin/nexus-di
```

Requires Node `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Getting started

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"

const dbRef = createServiceRef({
  id: "db",
  factory: () => new Database(process.env.DATABASE_URL),
})

class UserService {
  static readonly ref = createServiceRef({
    id: "service.users",
    deps: { db: dbRef },
    factory: (deps) => new UserService(deps),
  })

  private readonly db: Database

  constructor(deps: { db: Database }) {
    this.db = deps.db
  }

  findAll() {
    return this.db.query("SELECT * FROM users")
  }
}

const ctx = new ContextBuilder()
  .add(dbRef)
  .add(UserService.ref)
  .build()

ctx.resolve(UserService.ref).findAll()
```

## Concepts

| Concept           | Description                                                                                            |
|-------------------|--------------------------------------------------------------------------------------------------------|
| Service ref       | A typed token with a stable string id, created by `createServiceRef`. May bundle a factory and `deps`. |
| `ContextBuilder`  | Registers refs with `.add()` and produces a `Context` with `.build()`.                                 |
| `Context`         | The container. `.resolve(ref)` returns the instance cached for that context.                           |
| Scope             | A label on a ref (default `"global"`). Builders and contexts only accept refs in their scopes.         |
| `ContextProvider` | A function `(builder) => void` that registers a group of related services.                             |

## Guides

A ref may declare `cleanup(service): Promise<void>` next to its factory.
`ctx.cleanup()` calls it for every service the context has instantiated,  
dependents before their dependencies, and never constructs anything new.
Cleaned services are evicted, so resolving one again builds a fresh instance.
Every hook runs even if one fails; the failures are then thrown as an
`AggregateError` (or rethrown as-is when there is only one).

Singleton-scope refs are shared by every context, so they may not declare
`cleanup`: it is a type error for `createSingletonRef`, and registering one
(`ContextBuilder.add()`) throws `SingletonCleanupError` for any singleton-scope
ref that has one. They are never cleaned up by a context. A hook also runs on an
instance registered with `add(ref, instance)`, so don't register a shared
instance of a ref that declares `cleanup` in a context you intend to clean up.

### Cleaning up

```ts
const dbRef = createServiceRef({
  id: "db",
  factory: () => new Db(),
  cleanup: (db) => db.close(),
})

await ctx.cleanup()
```

A ref may declare `cleanup(service): Promise<void>` next to its factory.
`ctx.cleanup()` calls it for every service the context has instantiated,
dependents before their dependencies, and never constructs anything new. Cleaned
services are evicted, so resolving one again builds a fresh instance. Every hook
runs even if one fails; the failures are then thrown as an`AggregateError`(or
rethrown as-is when there is only one).

`Context` implements `Symbol.asyncDispose`, so `await using ctx = 
builder.build()` runs `ctx.cleanup()` when the scope exits.

Contexts returned by `ContextBuilder.build()` are also cleaned up automatically on the
process's `beforeExit` event, unless `cleanup()` was already called. Subscribe with
`ctx.on(ContextEvent.cleanup, handler)` to run code at cleanup; it returns an unsubscribe function.

Singleton-scope refs are shared by every context, so they may not declare
`cleanup`: it is a type error for `createSingletonRef`, and
`ContextBuilder.add()` throws`SingletonCleanupError` for any singleton-scope ref
that has one. They are never cleaned up by a context. A hook also runs on an
instance registered with `add(ref, instance)`, so don't register a shared
instance of a ref that declares `cleanup` in a context you intend to clean up.

### Scopes

```ts
const ctx = new ContextBuilder() // ContextBuilder<"global">
  .scope("request") // same builder, retyped: ContextBuilder<"global" | "request">
  .add(dbRef)
  .add(requestInfoRef, { id: "abc" })
  .build() // Context<"global" | "request">
```

- `.scope(...scopes)` modifies the builder in place and returns it; `.clone()` first to keep the original unchanged.
- A factory for a ref in scope `S` receives a `ScopedContext<S>`
  (`Context<S | "global">`).
- A ref's `deps` may only be in its own scope or `"global"`. This is a compile
  error, and
  `ContextBuilder.add()` throws `DependencyScopeError` for callers that bypass
  the type system.
- `ContextBuilder.add()` and `Context.resolve()` throw `ServiceScopeError` for
  refs whose scope is
  not available.

### Grouping registrations

```ts
import type { ContextProvider } from "@cptn-fizzbin/nexus-di"

export const userServices: ContextProvider<"global"> = (builder) => {
  builder.add(dbRef).add(UserService.ref)
}

const builder = new ContextBuilder()
userServices(builder)
```

## Configuration

`ContextBuilder` takes an optional logger, used for warnings such as a ref
without a `serviceId`:

```ts
const builder = new ContextBuilder({ logger: { error, warn, info, debug } })
```

## Testing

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
