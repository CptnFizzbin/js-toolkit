# Nexus DI Express (`@cptn-fizzbin/nexus-di-express`)

Express middleware that attaches a [Nexus DI](../nexus-di/README.md) `Context` to every
request as `req.ctx`, so route handlers can resolve services without reaching
for a global container.

## Installation

```sh
yarn add @cptn-fizzbin/nexus-di-express
```

## Quick start

Pass a provider function to `nexusDiContext()` and register it as middleware.
The provider is called on every request and must build a fresh `Context`,
which is then set as `req.ctx`:

```ts
import { ContextBuilder } from "@cptn-fizzbin/nexus-di"
import { nexusDiContext } from "@cptn-fizzbin/nexus-di-express"
import express from "express"

const app = express()
app.use(nexusDiContext(() => {
  return new ContextBuilder()
    .add(UserService.ref)
    .build()
}))

app.get("/users", (req, res) => {
  const users = req.ctx.resolve(UserService.ref).findAll()
  res.json(users)
})
```

Construct a new `ContextBuilder` inside the provider rather than closing over
one created outside it. Per-request `add()` calls on a shared builder would
throw `ServiceAlreadyRegisteredError` on the second request.

Because the `Context` is rebuilt per request, services registered on the
builder are singletons for the lifetime of a single request, not across the
whole app — each request resolves its own instance.

## Building the context with request data

The provider function receives the triggering request, so it can use request
data — e.g. a header — while constructing the `Context`:

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"
import { nexusDiContext } from "@cptn-fizzbin/nexus-di-express"

const requestIdRef = createServiceRef<{ id: string | undefined }>("request.id")

app.use(nexusDiContext((req) => {
  return new ContextBuilder()
    .add(requestIdRef, () => ({ id: req.get("x-request-id") }))
    .add(UserService.ref)
    .build()
}))
```

Use this whenever a service in the graph needs data from the request itself
to be constructed correctly.

## `req.ctx`

The middleware augments the Express `Request` type globally, so `req.ctx` is
typed in any handler once this package is imported anywhere in the app. By
default it is a `Context<"global">`, and the provider must return a context
with at least the global scope.

### Request scopes

To make services in other scopes available through `req.ctx`, declare the
scope on the global `NexusDiExpress.RequestContext` interface:

```ts
declare global {
  namespace NexusDiExpress {
    interface RequestContext {
      scope: "request" // or a union, e.g. "request" | "session"
    }
  }
}
```

`req.ctx` is then a `Context<"global" | "request">`, and the provider must
return a context with those scopes:

```ts
const requestInfoRef = createServiceRef<{ id: string | undefined }, "request">({
  id: "request.info",
  scope: "request",
})

app.use(nexusDiContext((req) => {
  return new ContextBuilder()
    .scope("request")
    .add(requestInfoRef, { id: req.get("x-request-id") })
    .add(UserService.ref)
    .build()
}))

app.get("/me", (req, res) => {
  res.json(req.ctx.resolve(requestInfoRef))
})
```

Returning `new ContextBuilder().build()` from the provider is then a type
error, because that context only has the global scope.

The derived scope type is exported as `RequestContextScope`, and the provider
type as `RequestContextProvider`.

## License

Licensed under [MPL 2.0](LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!
