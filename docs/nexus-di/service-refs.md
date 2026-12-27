---
order: 2
---

# Service refs and registration

Part of [`@cptn-fizzbin/nexus-di`](index.md).

## Service refs

```ts
// Token only — register with a provider or instance.
const repoRef = createServiceRef<UserRepository>("repo.users")

// Bundled factory; receives the context.
const clockRef = createServiceRef({
  id: "clock",
  factory: () => ({ now: () => new Date() }),
})

// Bundled factory with declared deps; receives the resolved deps, then the context.
const reportRef = createServiceRef({
  id: "service.reports",
  deps: { repo: repoRef, clock: clockRef },
  factory: ({ repo, clock }, ctx) => new ReportService(repo, clock),
})

// A scoped token (scopes require the options form).
const requestInfoRef = createServiceRef<RequestInfo, "request">({
  id: "request.info",
  scope: "request",
})
```

Define refs either adjacent to the class or interface they are for, or in a
`*.ref.ts` file, and name them `*Ref` (e.g. `fooBarRef`, `fooBarServiceRef`).

Declaring `deps` is preferred over calling `ctx.resolve()` inside a factory:
dependencies are fully typed, their scopes are validated, and
`ContextBuilder.build()` throws a `MissingDependenciesError` listing **every**
unregistered dependency without constructing any services. The `factory` stored
on a ref always has the signature `(ctx) => service`, even when created
with `deps`.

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
`ContextBuilder.addOrReplace(...)` overrides a single ref without replacing its
dependencies.

## Grouping registrations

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
without a `serviceId`, and for failed cleanup on process exit:

```ts
const builder = new ContextBuilder({ logger: { error, warn, info, debug } })
```
