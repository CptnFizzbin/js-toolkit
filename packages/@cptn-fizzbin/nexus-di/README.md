# Nexus DI (`@cptn-fizzbin/nexus-di`)

A lightweight, type-safe dependency injection (DI) framework for Node.
Services are registered once at startup, resolved lazily on first use, and
cached as singletons for the lifetime of the context.

## Installation

```sh
yarn add @cptn-fizzbin/nexus-di
```

## Core Concepts

| Concept           | Purpose                                                                         |
|-------------------|---------------------------------------------------------------------------------|
| `ContextBuilder`  | Fluent builder — register services with `.add()`, then call `.build()`          |
| `Context`         | The resolved container — call `.resolve()` to get a service instance            |
| `ServiceRef`      | A typed token that identifies a service, created with `createServiceRef`        |
| Scope             | A label on a `ServiceRef` (default `"global"`) that controls where it is usable |
| `ContextProvider` | A registration callback — `(builder: ContextBuilder<TScopes>) => void`          |

### `ServiceRef`

A typed token that identifies a service by a stable string ID. Every service is
registered and resolved through a `ServiceRef`. When a factory is provided, the
ref is self-describing — it carries its own construction logic and can be
registered without any extra arguments.

```ts
// token only — registration must supply a factory or instance
const myRef = createServiceRef<MyService>('my-service')

// token + bundled factory — self-registering
const dbRef = createServiceRef({ id: 'db', factory: () => new Database(config) })

// token + bundled factory + declared dependencies
const repoRef = createServiceRef({
  id: 'repo.users',
  deps: { db: dbRef },
  factory: ({ db }) => new UserRepository(db),
})

// token + scope
const requestInfoRef = createServiceRef({
  id: 'request.info',
  scope: 'request',
  factory: () => ({ startedAt: Date.now() }),
})
```

> `createServiceRef(id, factory)` (a bare factory function as the second
> argument) is deprecated. Use the options form,
> `createServiceRef({ id, factory })`, instead. A factory, `deps` or `scope`
> can only be supplied through the options object.

### Where to define refs

Prefer one of these two placements, and name the ref `<name>Ref`
(e.g. `fooBarRef`, `fooBarServiceRef`):

- **Adjacent to the class or interface it is for**, in the same file.
- **In a dedicated `*.ref.ts` file** (e.g. `foo-bar.ref.ts`), useful for
  interface-only services or to avoid circular imports.

```ts
// user-repository.ts
export interface UserRepository { find(id: string): User }
export const userRepositoryRef = createServiceRef<UserRepository>('repo.users')
```

### Declaring dependencies

`deps` lists the refs a factory needs. When `deps` is set, the factory receives
the resolved dependencies as its first argument, under the same keys and fully
typed, and the context as its second:

```ts
const reportRef = createServiceRef({
  id: 'service.reports',
  deps: { repo: repoRef, db: dbRef },
  factory: ({ repo, db }, ctx) => new ReportService(repo, db),
})
```

Without `deps`, the factory receives only the context: `(ctx) => service`.

`ContextBuilder.build()` automatically registers any declared dependency that
is not yet registered and has a bundled factory, transitively. Explicit
registrations (including instances and providers) always win. Dependencies
without a factory cannot be auto-registered, so `build()` throws a
`MissingDependenciesError` listing all the gaps — without constructing any
services. This catches wiring mistakes at startup without the cost or side
effects of `resolveAll()`.

```ts
new ContextBuilder()
  .add(repoRef)
  .build() // ✅ `db` is auto-registered when dbRef has a factory
// ❌ MissingDependenciesError: repo.users -> db, if dbRef has no factory
```

A service may only depend on refs in its own scope, the global scope or the
singleton scope (a singleton may only depend on other singletons). This is
checked at compile time, and again at runtime by `ContextBuilder.add()`, which
throws a `DependencyScopeError` (with `serviceId`, `serviceScope`,
`dependencyId` and `dependencyScope`) for refs that bypass the type system.
Deps are only checked when the ref is registered with its bundled factory —
supplying your own provider or instance to `add()` replaces the factory, so its
declared deps no longer apply.

`new Context()`, `ContextBuilder.build()` and `TestContext` are all dynamic by default (pass `dynamic: false` to `new Context()` to opt out): a factory ref (and its
deps) is registered on its first `resolve`, so it behaves like a context built
with `ContextBuilder.add(ref).build()`. Refs without a bundled factory still
throw `ServiceNotFoundError`, and scope checks still apply (only global and
singleton unless you pass `scopes`).

```ts
const ctx = new Context({ dynamic: true })
ctx.resolve(repoRef) // same as new ContextBuilder().add(repoRef).build().resolve(repoRef)
```

`ContextBuilder.from(ctx)` returns a `ContextBuilder` seeded with a copy of the context's
registrations and scopes (cached instances are not carried over, and neither
affects the other), e.g. `ContextBuilder.from(ctx).addScope('request').add(ref).build()`.
`ContextBuilder.addScope()` is an alias of `scope()`.
`builder.addOrReplace(ref, ...)` takes the same
arguments as `add()` but overrides an existing registration of that ref instead
of throwing; the ref's dependencies are only registered if missing, never
replaced.

Type guards narrow a ref to what it carries: `isFactoryRef`, `isIdentifiedRef`,
`hasDeps`, `isRefInScope(ref, scope)` and `isSingletonRef`.

The `factory` stored on the ref always takes just the context and resolves the
deps itself, so `ref.factory(ctx)` works the same for every ref (e.g. with
`TestContext`).

### Class-based services

Define a `*Ref` beside the class that declares the class's dependencies and passes
them to the constructor.

```ts
class UserService {
  private readonly db: Database

  constructor(deps: { db: Database }) {
    this.db = deps.db
  }

  findAll() { return this.db.query('SELECT * FROM users') }
}

const userServiceRef = createServiceRef({
  id: 'service.users',
  deps: { db: dbRef },
  factory: (deps) => new UserService(deps),
})
```

## Quick start

```ts
import { ContextBuilder, createServiceRef } from '@cptn-fizzbin/nexus-di'

// 1. Create a ref for a third-party value
const dbRef = createServiceRef({ id: 'db', factory: () => new Database(config) })

// 2. Define a sibling ref for each class-based service (see `userServiceRef` above)

// 3. Build the context
const ctx = new ContextBuilder()
  .add(dbRef)
  .add(userServiceRef)
  .build()

// 4. Resolve
const users = ctx.resolve(userServiceRef).findAll()
```

---

## Registering services

`ContextBuilder.add()` has three overloads. All return `this` for chaining.
Registering the same `serviceId` twice throws `ServiceAlreadyRegisteredError`.

### 1. Self-describing ref with a factory

```ts
const dbRef = createServiceRef({ id: 'db', factory: (ctx) => new Database(config) })

builder.add(dbRef)
```

The factory stored on the ref is invoked on first `resolve()`.

### 2. Explicit provider function

```ts
const repoRef = createServiceRef<UserRepository>('repo.users')

builder.add(repoRef, (ctx) => new UserRepository(ctx.resolve(dbRef)))
```

Use this when the ref has no factory, or to override construction for a
particular context.

### 3. Pre-built instance

```ts
builder.add(repoRef, existingRepoInstance)
```

Use this when the object is constructed outside the container (e.g. a
third-party client that requires configuration passed directly).

---

## Resolving services

```ts
const userService = ctx.resolve(userServiceRef)
const db = ctx.resolve(dbRef)
```

Every service is a **singleton within the context** — `resolve()` constructs the
instance on the first call and returns the same object on every subsequent call.

Throws `ServiceNotFoundError` (`Service not found in context: <serviceId>`) if
the service was not registered, and `CyclicDependencyError` if services depend
on each other in a cycle.

### Resolving all services eagerly

```ts
ctx.resolveAll()
```

Forces construction of every registered service immediately, instead of lazily
on first `resolve()`. Use this at application startup to fail fast if the
dependency graph is broken, rather than discovering a missing or cyclic
service mid-request.

Throws an `Error` listing every unresolved service ID if any registrations are
missing. Other errors (e.g. a cyclic dependency) are thrown as soon as they're
encountered.

### Cleaning up

```ts
await ctx.cleanup()
```

Declare the hook on the ref, next to the factory:

```ts
const dbRef = createServiceRef({
  id: 'db',
  factory: () => new Db(),
  cleanup: (db) => db.close(),
})
```

`ctx.cleanup()` calls each ref's `cleanup(service): Promise<void>` for every
service this context has instantiated, dependents before their dependencies.
Refs without a `cleanup` are skipped, and uninstantiated services are never
constructed. Singleton-scope refs are shared between contexts, may not declare
`cleanup`, and are never cleaned up. Cleaned services are evicted, so
resolving one again builds a fresh instance. Every hook runs even if one fails; failures are then thrown together
as an `AggregateError` (or rethrown as-is if there was only one).

`Context` also implements `Symbol.asyncDispose`, so `await using ctx = builder.build()` runs
`ctx.cleanup()` when the scope exits.

Contexts from `build()` are also cleaned up automatically on the process's `beforeExit`
event unless `ctx.cleanup()` already ran. `beforeExit` does not fire on `process.exit()` or
fatal signals, so call `ctx.cleanup()` yourself in signal handlers. Failures go to the
builder's `logger`.

---

## Scopes

Every `ServiceRef` has a scope. It defaults to `"global"`; set another with the
options form of `createServiceRef`. A builder only accepts refs whose scope it
has, and the resulting `Context` only resolves refs whose scope it has. Both
are checked **at compile time**.

```ts
const requestInfoRef = createServiceRef<RequestInfo, 'request'>({
  id: 'request.info',
  scope: 'request',
})

new ContextBuilder()            // ContextBuilder<"global" | "singleton">
  .add(dbRef)                   // ✅ global
  .add(requestInfoRef, info)    // ❌ type error — "request" is not available

new ContextBuilder()
  .scope('request')             // ContextBuilder<"global" | "singleton" | "request">
  .add(dbRef)                   // ✅ global
  .add(requestInfoRef, info)    // ✅ request
  .build()                      // Context<"global" | "singleton" | "request">
```

`.scope(...scopes)` adds the scopes to the builder **in place** and returns the
same builder, retyped to include them. Call `.clone()` first to keep the
original unchanged. It accepts several scopes at once, e.g.
`.scope('request', 'session')`.

### The singleton scope

Scopes are layered `singleton -> global -> custom`. Every builder has the
`"singleton"` and `"global"` scopes by default (`ContextBuilder<"global" |
"singleton">`). Any service may depend on `"singleton"` or `"global"` services,
but a `"singleton"` may only depend on other singletons.

Use `createSingletonRef` for process-wide services. It takes the same options as
`createServiceRef` (`id`, `factory`, optional `deps`) but has no `scope` option,
and the factory is run at most once and cached in the ref, so the instance is
shared by every context the ref is registered in (e.g. per-request contexts).

A singleton ref may **not** declare `cleanup`: it is shared by every
context, so no single context may tear it down. This is a type error for
`createSingletonRef`, and registering one (`ContextBuilder.add`) throws a
`SingletonCleanupError` for any singleton-scope ref with a `cleanup` (e.g. via `createServiceRef`).
Manage the lifecycle of such resources outside the context
(for example, close the pool on process shutdown).

```ts
const configRef = createSingletonRef({
  id: 'config',
  factory: () => loadConfig(),
})

const poolRef = createSingletonRef({
  id: 'pool',
  deps: { config: configRef },
  factory: ({ config }) => new Pool(config.db),
})
```

### Scopes in factories

A factory for a ref in scope `S` receives a `ScopedContext<S>`, which is
`Context<S | "global" | "singleton">` (a singleton only sees singletons). A global
factory therefore cannot resolve request-scoped services:

```ts
createServiceRef({
  id: 'service.audit',
  factory: (ctx) => {
    return new AuditService({ // ctx: Context<"global">
      db: ctx.resolve(dbRef),            // ✅
      info: ctx.resolve(requestInfoRef), // ❌ type error
    })
  },
})

createServiceRef({
  id: 'service.request-audit',
  scope: 'request',
  factory: (ctx) => {
    return new AuditService({ // ctx: Context<"global" | "request">
      db: ctx.resolve(dbRef),            // ✅
      info: ctx.resolve(requestInfoRef), // ✅
    })
  },
})
```

A context with more scopes can be used wherever one with fewer is expected
(`Context<"global" | "request">` is assignable to `Context<"global">`), but not
the other way round.

Scopes are also checked at runtime: `ContextBuilder.add()` and
`Context.resolve()` throw a `ServiceScopeError` (with `serviceId`,
`serviceScope` and `allowedScopes`) when a ref's scope is not available. This
catches mistakes that bypass the type system, such as `as any` casts or
untyped JavaScript callers. Refs without a `serviceScope` are treated as
global.

---

## Grouping registrations with `ContextProvider`

A `ContextProvider<TScopes>` is a plain function that registers a group of
related services on a builder. Call it with the builder:

```ts
import type { ContextProvider } from '@cptn-fizzbin/nexus-di'

// feature module
export const userServices: ContextProvider<'global'> = (builder) => {
  builder
    .add(dbRef)
    .add(userRepositoryRef)
    .add(userServiceRef)
}

// root composition
const builder = new ContextBuilder()
userServices(builder)
orderServices(builder)

const context = builder.build()
```

---

## Custom logger

`ContextBuilder` accepts an optional `Logger` so container warnings (e.g. a
ref without a `serviceId`) are surfaced through your application's logging
infrastructure.

```ts
import type { Logger } from '@cptn-fizzbin/nexus-di'

const logger: Logger = {
  error: (msg) => console.error(msg),
  warn: (msg) => console.warn(msg),
  info: (msg) => console.info(msg),
  debug: (msg) => console.debug(msg),
}

const ctx = new ContextBuilder({ logger }).add(userServiceRef).build()
```

## Patterns to avoid

**Storing the `Context` in a service** — resolve dependencies in the ref's
factory and pass them to the constructor. This keeps the dependency surface
explicit and lets tests construct the class without a container.

---

## Testing with `TestContext`

`@cptn-fizzbin/nexus-di/test-utils` exports `TestContext`, a `Context`
subclass for unit tests. It lets you register stub providers directly — no
`ContextBuilder`, no `build()` step — so a test can easily wire up only the
slice of the dependency graph the unit under test actually needs, and allow
tests to replace providers with stubs or mocks without having to re-register the
entire graph.

```ts
import { TestContext } from '@cptn-fizzbin/nexus-di/test-utils'

const ctx = new TestContext()
  .add(dbRef, () => ({ query: () => 'stubbed' }))

// run the real factory against the stubbed dependencies
const userService = userServiceRef.factory(ctx)
```

`TestContext.wrap(ctx)` opens up an existing `Context` for modification in
tests, and `.clone()` returns a copy with the same providers and a fresh cache.

By default a `TestContext` accepts refs of any scope. A wrapped context keeps
the scopes of the context it wraps, and `new TestContext(services, ['request'])`
restricts it to the global scope plus the given scopes; refs outside them
throw a `ServiceScopeError`.

Differences from `ContextBuilder`:

|                                 | `ContextBuilder.add()`                 | `TestContext.add()`                                        |
|---------------------------------|----------------------------------------|------------------------------------------------------------|
| Overloads                       | ref, with or without provider/instance | ref with a provider or instance                            |
| Re-registering the same service | throws `ServiceAlreadyRegisteredError` | allowed — replaces the provider until it has been resolved |
| Build step                      | `build()` required before resolving    | none — resolve immediately after `add()`                   |
| Provider return shape           | must match `TService` exactly          | may return a `Partial<TService>`                           |

The `Partial<TService>` allowance means a stub only needs to implement the
members the code under test actually touches:

```ts
interface UserRepository {
  find: (id: string) => User
  save: (user: User) => void
}

const repoRef = createServiceRef<UserRepository>('repo.users')

const ctx = new TestContext()
  .add(repoRef, () => ({ find: () => testUser })) // `save` omitted — fine for this test
```

## License

Licensed under [MPL 2.0](LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!
