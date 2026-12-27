---
order: 6
---

# Getting started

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
