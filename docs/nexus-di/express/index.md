---
order: 6
navLabel: Nexus DI Express
---

# `@cptn-fizzbin/nexus-di-express`

Express middleware that builds a [Nexus DI](../index.md) `Context` for every request and attaches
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

## Guides

- [Requests and scopes](request-scopes.md)
- [Testing](testing.md)
- [API overview](api.md)

## Source

[`packages/@cptn-fizzbin/nexus-di-express`](https://github.com/CptnFizzbin/js-toolkit/tree/main/packages/@cptn-fizzbin/nexus-di-express)

Related: [`@cptn-fizzbin/nexus-di`](../index.md)
