# `@cptn-fizzbin/nexus-di-express`

Express middleware that builds a [Nexus DI](nexus-di/index.md) `Context` for every request and attaches
it as `req.ctx`, so route handlers resolve services from the request instead of a global container.
The `Express.Request` type is augmented globally, and the scopes available on `req.ctx` can be
configured with a single type declaration.

## Installation

```sh
yarn add @cptn-fizzbin/nexus-di-express @cptn-fizzbin/nexus-di express
```

Peer dependencies: `@cptn-fizzbin/nexus-di` and `express` `^5.0.0`.

## Getting started

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"
import { nexusDiContext } from "@cptn-fizzbin/nexus-di-express"
import express from "express"

const requestIdRef = createServiceRef<{ id: string | undefined }>("request.id")

const app = express()

app.use(nexusDiContext((req) => new ContextBuilder()
  .add(requestIdRef, { id: req.get("x-request-id") })
  .add(dbRef)
  .add(UserService.ref)
  .build()))

app.get("/users", (req, res) => {
  res.json(req.ctx.resolve(UserService.ref).findAll())
})
```

## Concepts

- **Per-request context.** The provider passed to `nexusDiContext` is called for every request and
  its result is assigned to `req.ctx` before `next()` is called. If the provider throws, the error
  propagates and `next()` is not called.
- **Per-request singletons.** Each request gets its own `Context` and cache, so services built by
  factories in the provider are singletons for that request only.
- **Don't reuse a builder by mutating it.** Calling `add()` on a shared builder inside the provider
  throws `ServiceAlreadyRegisteredError` on the second request. Create a builder in the provider, or
  derive one from a shared base with `clone()` or `scope()`.

### Request scopes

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

### Sharing app-wide singletons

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

## API overview

| Export                   | Purpose                                                                         |
|--------------------------|---------------------------------------------------------------------------------|
| `nexusDiContext`         | `(provider, options?) => RequestHandler`; builds a context per request, sets `req.ctx` and calls `ctx.cleanup()` when the response closes. |
| `NexusDiContextOptions`  | `{ getLogger?, skipCleanup? }` — `getLogger(req)` supplies the logger for cleanup failures (defaults to `console`); `skipCleanup: true` disables the per-request `ctx.cleanup()` on response close (the context is still cleaned up on process exit). |
| `RequestContextProvider` | `(req: Request) => Context<RequestContextScope>` — the provider type.           |
| `RequestContextScope`    | `"global"` plus the `scope` declared on `NexusDiExpress.RequestContext`.        |
| `NexusDiExpress.RequestContext` | Global interface to augment with `scope` to configure `req.ctx`.         |
| `Express.Request.ctx`    | Global augmentation: `ctx: Context<RequestContextScope>`.                       |

## Testing

The provider can return a `TestContext` from `@cptn-fizzbin/nexus-di/test-utils`, which lets tests
stub services without building the full graph:

```ts
import { TestContext } from "@cptn-fizzbin/nexus-di/test-utils"

app.use(nexusDiContext(() => new TestContext().add(dbRef, fakeDb)))
```

## Source

[`packages/@cptn-fizzbin/nexus-di-express`](https://github.com/CptnFizzbin/js-toolkit/tree/main/packages/@cptn-fizzbin/nexus-di-express)

Related: [`@cptn-fizzbin/nexus-di`](nexus-di/index.md)
