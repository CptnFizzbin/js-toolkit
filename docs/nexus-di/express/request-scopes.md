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

app.use(nexusDiContext((req) => {
  return new ContextBuilder()
    .scope("request")
    .add(requestInfoRef, { id: req.get("x-request-id") })
    .add(userServiceRef)
    .build()
}))
```

## Sharing app-wide singletons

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
    .build()
}))
```

A singleton may only depend on other singletons, and it can't declare `cleanup`, so closing a request
context leaves it open. Close shared resources yourself when the app shuts down.
