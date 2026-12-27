---
order: 2
---

# Service refs and registration

## Service refs

Define refs either adjacent to the class or interface they are for, or in a
`*.ref.ts` file, and name them `*Ref` (e.g. `fooBarRef`, `fooBarServiceRef`).
For most services, give the ref a factory and declare its dependencies.

### With a factory and dependencies (recommended)

The factory receives the resolved `deps`, then the context. `repoRef` and
`clockRef` are defined in the sections below.

```ts
const reportRef = createServiceRef({
  id: "service.reports",
  deps: { repo: repoRef, clock: clockRef },
  factory: ({ repo, clock }) => new ReportService(repo, clock),
})
```

Declaring `deps`, instead of calling `ctx.resolve()` inside the factory, gives
you:

- **Typed arguments:** the factory receives the resolved services, under the
  names used in `deps`.
- **Scope checks:** a ref can't depend on a service in a scope it can't reach.
- **Early failure:** `ContextBuilder.build()` throws a `MissingDependenciesError`
  that lists every unregistered dependency, before any service is constructed.

You call a ref's factory the same way with or without `deps`: `ref.factory(ctx)`
resolves any declared dependencies from `ctx` for you.

### With a factory

For a service with no dependencies. The factory receives the context.

```ts
const clockRef = createServiceRef({
  id: "clock",
  factory: () => ({ now: () => new Date() }),
})
```

### Token only

A ref without a factory names a service that you supply when you register it,
as a provider or an instance.

```ts
const repoRef = createServiceRef<UserRepository>("repo.users")
```

### Singleton refs

`createSingletonRef` makes a ref whose instance is shared by every context. The
factory runs at most once. A singleton may only depend on other singletons, and
can't declare `cleanup`.

```ts
const configRef = createSingletonRef({
  id: "config",
  factory: () => loadConfig(),
})

const dbRef = createSingletonRef({
  id: "db",
  deps: { config: configRef },
  factory: ({ config }) => new Database(config.databaseUrl),
})
```

### Scoped refs

A ref with a `scope` can only be used where that scope is available. Scopes need
the options form. See [Scopes](scopes.md).

```ts
const requestInfoRef = createServiceRef<RequestInfo, "request">({
  id: "request.info",
  scope: "request",
})
```

## Registering services

`ContextBuilder.add()` has three overloads, all returning the builder for
chaining:

```ts
builder.add(reportRef)                      // bundled factory
builder.add(repoRef, () => createService()) // explicit provider
builder.add(repoRef, existingRepo)          // pre-built instance
```

Registering the same id twice throws `ServiceAlreadyRegisteredError`. When a
provider or instance is supplied, the ref's declared `deps` are not checked,
because the bundled factory is not used.

To override a registration on purpose, use `ContextBuilder.addOrReplace()`:

```ts
builder.addOrReplace(repoRef, fakeRepo)
```

It takes the same arguments as `add()`, and registers the ref if it isn't
registered yet. It replaces only that ref: the `deps` of a factory ref are
registered if missing, and existing registrations of them are kept.

`build()` copies the registrations into the new context; the builder can keep
being used and `clone()` returns an independent copy.

## Resolving services

`ctx.resolve(ref)` constructs the service on first call and returns the cached
instance afterwards. It throws `ServiceNotFoundError`, `CyclicDependencyError`
or `ServiceScopeError` as appropriate. `ctx.resolveAll()` eagerly constructs
every registered service — useful at startup to fail fast. `new Context()` is
dynamic by default, as are built and test contexts (`dynamic: false` opts out): it resolves factory refs (and
their deps) without registering them first, equivalent to
`new ContextBuilder().add(ref).build()`, and
refs without a factory still throw. `ContextBuilder.from(ctx)` returns a `ContextBuilder`
seeded from the context, e.g. `ContextBuilder.from(ctx).addScope("request").add(ref).build()`.

## Grouping registrations

```ts
import type { ContextProvider } from "@cptn-fizzbin/nexus-di"

export const userServices: ContextProvider<"global"> = (builder) => {
  builder.add(dbRef).add(userServiceRef)
}

const builder = new ContextBuilder()
userServices(builder)
```

## Configuration

`ContextBuilder` takes an optional logger, used for warnings such as a ref
without a `serviceId`, and for failed cleanup on process exit:

```ts
const builder = new ContextBuilder({ logger: { error, warn, info, debug } })
```
