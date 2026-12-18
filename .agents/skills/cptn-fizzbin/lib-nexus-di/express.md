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

app.use(nexusDiContext((req) => new ContextBuilder()
  .add(requestIdRef, { id: req.get("x-request-id") })
  .add(dbRef)
  .add(UserService.ref)
  .build()))

app.get("/users", (req, res) => {
  res.json(req.ctx.resolve(UserService.ref).findAll())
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

Each request gets a new `Context` with its own cache, so registering `dbRef` by
factory in the provider creates a new database client per request. Resolve
expensive globals once and register the instances on a reusable base builder:

```ts
const appCtx = new ContextBuilder()
  .add(configRef)
  .add(dbRef)
  .build()
  .resolveAll()

const requestBase = new ContextBuilder()
  .scope("request")
  .add(dbRef, appCtx.resolve(dbRef))
  .add(UserService.ref)
  .add(auditRef)

// clone() so per-request add() calls don't collide on the shared builder.
app.use(nexusDiContext((req) => requestBase
  .clone()
  .add(requestInfoRef, { id: req.get("x-request-id") })
  .build()))

app.get("/me", (req, res) => {
  res.json(req.ctx.resolve(requestInfoRef))
})
```

Caveat: `req.ctx.cleanup()` runs per request, and hooks also run on instances
passed to `add(ref, instance)`. If `dbRef` declares `cleanup`, this shared
instance would be closed after the first request, and again on exit even with
`skipCleanup`. Don't register such refs this way; give the shared resource's ref
no `cleanup` hook and manage its lifecycle outside the context; see
[api-context.md](api-context.md).

See [scopes.md](scopes.md) for request scopes.
