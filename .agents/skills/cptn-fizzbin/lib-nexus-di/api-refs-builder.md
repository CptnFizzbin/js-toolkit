# Creating service refs — `createServiceRef`

| Call form                                         | Result                                                        |
|---------------------------------------------------|---------------------------------------------------------------|
| `createServiceRef<T>("id")`                       | Token only (global scope). Register with a provider/instance. |
| `createServiceRef<T, "request">({ id, scope })`   | Token only, in a custom scope.                                |
| `createServiceRef({ id, scope?, factory })`       | Self-registering; `factory(ctx)`.                             |
| `createServiceRef({ id, scope?, deps, factory })` | Self-registering; `factory(resolvedDeps, ctx)`, deps typed.   |
| `createServiceRef({ id, ..., cleanup })`          | Any form with a `factory` may add `cleanup(service)`.         |
| `createServiceRef("id", factory)`                 | **Deprecated** — use `{ id, factory }`.                       |

- Prefer `deps` over calling `ctx.resolve()` inside a factory: deps are typed,
  scope-checked at compile time and at `add()`, and `build()` fails fast with
  `MissingDependenciesError` listing every unregistered dep without
  constructing anything.
- `ref.factory` is always `(ctx) => service`, even for refs created with `deps`
  (it resolves them itself), so `UserService.ref.factory(testCtx)` works in
  tests.
- Never write `createServiceRef("id", { factory })` — the two-argument form
  treats the second argument as the factory function itself. Always use the
  single options object.
- `UnwrapServiceRef<typeof dbRef>` gives the service type of a ref.
- Define refs adjacent to the class/interface they are for, or in a `*.ref.ts`
  file, and name them `*Ref` (e.g. `fooBarRef`, `fooBarServiceRef`).
- A bare string id (`createServiceRef("id")`) always creates a global ref; use
  the options form to set a scope (see [scopes.md](scopes.md)).

## Registering — `ContextBuilder.add()`

| Overload                 | Use when                                                              |
|--------------------------|-----------------------------------------------------------------------|
| `add(ref)`               | The ref has a bundled `factory` (the normal case).                    |
| `add(ref, (ctx) => svc)` | The ref is a bare token, or you need to override construction.        |
| `add(ref, instance)`     | The object is built outside the container (config, 3rd-party client). |

- Same id twice → `ServiceAlreadyRegisteredError`. A token ref with no 2nd
  argument → `Error`.
- Supplying a provider/instance replaces the bundled factory, so the ref's
  `deps` are **not** checked by `build()` or scope-validated.
- `build()` copies the registrations; the builder stays usable and later
  `add()`s don't affect already-built contexts. `clone()` gives an independent
  copy.
- `new ContextBuilder({ logger })` accepts a `Logger`
  (`error/warn/info/debug(message: string)`); the default `defaultLogger` is a
  no-op.

## Grouping — `ContextProvider`

```ts
import type { ContextProvider } from "@cptn-fizzbin/nexus-di"

export const userServices: ContextProvider<"global"> = (builder) => {
  builder.add(dbRef).add(UserService.ref)
}

const builder = new ContextBuilder()
userServices(builder)
```

There is no `builder.use()` (removed in 0.3.0); call the provider with the
builder.
