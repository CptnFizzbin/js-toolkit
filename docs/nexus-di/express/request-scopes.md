---
order: 2
---

# Requests and scopes

Part of [`@cptn-fizzbin/nexus-di-express`](index.md).

- **Per-request context.** The provider passed to `nexusDiContext` is called for every request and
  its result is assigned to `req.ctx` before `next()` is called. If the provider throws, the error
  propagates and `next()` is not called.
- **Per-request singletons.** Each request gets its own `Context` and cache, so services built by
  factories in the provider are singletons for that request only.
- **Don't reuse a builder by mutating it.** Calling `add()` on a shared builder inside the provider
  throws `ServiceAlreadyRegisteredError` on the second request. Create a builder in the provider, or
  derive one from a shared base with `clone()` or `scope()`.

## Request scopes

`req.ctx` is a `Context<"global">` by default. To expose services in other scopes, augment the
global `NexusDiExpress.RequestContext` interface:

```ts
declare global {
  namespace NexusDiExpress {
    interface RequestContext {
      scope: "request" // or a union, e.g. "request" | "session"
    }
  }
}
```

`req.ctx` is then `Context<"global" | "request">`, and the provider must return a context with
those scopes (returning `new ContextBuilder().build()` becomes a type error):

```ts
const requestInfoRef = createServiceRef<{ id: string | undefined }, "request">({
  id: "request.info",
  scope: "request",
})

app.use(nexusDiContext((req) => new ContextBuilder()
  .scope("request")
  .add(requestInfoRef, { id: req.get("x-request-id") })
  .add(UserService.ref)
  .build()))
```

## Sharing app-wide singletons

To avoid rebuilding expensive global services (database pools, HTTP clients) on every request,
resolve them once and register the instances on a reusable base builder:

```ts
const appCtx = new ContextBuilder().add(dbRef).build()

const requestBase = new ContextBuilder()
  .scope("request")
  .add(dbRef, appCtx.resolve(dbRef))
  .add(UserService.ref)

app.use(nexusDiContext((req) => requestBase
  .clone()
  .add(requestInfoRef, { id: req.get("x-request-id") })
  .build()))
```

Registering a shared instance of a ref that declares `cleanup` means that hook runs on the shared
instance whenever the request context is cleaned up: after the first request, and again on process
exit if the context was never cleaned. `skipCleanup` only disables the per-request call. Don't
register such shared instances in request contexts; give the shared resource's ref no `cleanup`
hook and manage its lifecycle outside the context.
