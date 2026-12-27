# Express — `nexusDiContext`

Package: `@cptn-fizzbin/nexus-di-express`. Exports
`nexusDiContext(provider, options?)`, `RequestContextProvider`
(`(req) => Context<RequestContextScope>`), `RequestContextScope`,
`NexusDiContextOptions` and `RequestContextLogger`.

> Examples assume the refs from the Quick start in [SKILL.md](SKILL.md) and
> [scopes.md](scopes.md) (`dbRef`, `UserService`, `requestInfoRef`, …).

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"
import { nexusDiContext } from "@cptn-fizzbin/nexus-di-express"

const requestIdRef = createServiceRef<{ id: string | undefined }>("request.id")

app.use(nexusDiContext((req) => {
  return new ContextBuilder()
    .add(requestIdRef, { id: req.get("x-request-id") })
    .add(dbRef)
    .add(userServiceRef)
    .build()
}))

app.get("/users", (req, res) => {
  res.json(req.ctx.resolve(userServiceRef).findAll())
})
```

`nexusDiContext` calls `provider(req)` on **every** request, sets `req.ctx`,
then `next()`. If the provider throws, the error propagates synchronously and
`next()` is not called. `req.ctx` is typed globally.

## Options and cleanup

`options` (`NexusDiContextOptions`):

- `getLogger?: (req) => { error(message, ...data) }` — logger used to report a
  failed cleanup; defaults to `console`.
- `skipCleanup?: boolean` — default `false`. Disables only the per-request
  cleanup below; the context is still cleaned up on process `beforeExit`.

Unless `skipCleanup` is set, the middleware calls `req.ctx.cleanup()` once when
the response emits `'close'` (finished or connection dropped). Cleanup failures
are logged via `getLogger` and cannot affect the already-sent response. See
[api-context.md](api-context.md) for cleanup semantics.

## Typing `req.ctx` with extra scopes

Importing the package augments `Express.Request` with
`ctx: Context<RequestContextScope>`, which is `Context<"global">` by default.
Add scopes by augmenting `NexusDiExpress.RequestContext` once:

```ts
// src/types/nexus-di.d.ts
declare global {
  namespace NexusDiExpress {
    interface RequestContext {
      scope: "request" // or a union: "request" | "session"
    }
  }
}

export {}
```

`req.ctx` is then `Context<"global" | "request">`, and the provider **must**
return a context with those scopes — `new ContextBuilder().build()` becomes a
type error.

## Sharing app-wide singletons across requests

Each request gets a new `Context`, so a factory registered in the provider runs again for every
request. For services the whole app should share (database pools, HTTP clients), define the ref with
`createSingletonRef`. Its factory runs at most once, and every context gets the same instance:

```ts
const dbRef = createSingletonRef({
  id: "db",
  factory: () => new Database(process.env.DATABASE_URL),
})

app.use(nexusDiContext((req) => {
  return new ContextBuilder()
    .scope("request")
    .add(dbRef)
    .add(requestInfoRef, { id: req.get("x-request-id") })
    .add(userServiceRef)
    .add(auditRef)
    .build()
}))
```

A singleton may only depend on other singletons, and it can't declare `cleanup`, so closing a request
context leaves it open. Close shared resources yourself when the app shuts down.

See [scopes.md](scopes.md) for request scopes.
