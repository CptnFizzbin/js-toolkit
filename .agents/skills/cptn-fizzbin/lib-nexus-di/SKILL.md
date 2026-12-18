---
name: lib-nexus-di
description: Type-safe dependency injection for Node using @cptn-fizzbin/nexus-di (service refs, a context builder, lazy singletons, scopes) and @cptn-fizzbin/nexus-di-express (per-request `req.ctx` middleware). Use when wiring services, registering or resolving dependencies, adding request scopes, attaching DI to Express routes, or writing tests with stubbed services — i.e. when working with createServiceRef, ContextBuilder, Context, ContextProvider, ScopedContext, TestContext, nexusDiContext or NexusDiExpress.RequestContext.
---

# Nexus DI

Nexus DI is a small, fully typed DI container. You describe each service once as
a **service ref**
(a typed token, optionally with its factory and declared deps), register refs on
a
`ContextBuilder`, call `build()`, then `resolve()` from the resulting `Context`.
Services are
constructed lazily on first resolve and cached as singletons **per `Context`**.

```
createServiceRef → ContextBuilder.add() → build() → ctx.resolve(ref)
```

```sh
yarn add @cptn-fizzbin/nexus-di
yarn add @cptn-fizzbin/nexus-di-express   # Express integration (peer deps: express ^5, nexus-di)
```

## Quick start

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"

export const configRef = createServiceRef({
  id: "config",
  factory: () => ({ databaseUrl: process.env.DATABASE_URL ?? "" }),
})

export const dbRef = createServiceRef({
  id: "db",
  deps: { config: configRef },
  factory: ({ config }) => new Database(config.databaseUrl),
})

export class UserService {
  static readonly ref = createServiceRef({
    id: "service.users",
    deps: { db: dbRef },
    factory: (deps) => new UserService(deps),
  })

  private readonly db: Database

  constructor(deps: { db: Database }) {
    this.db = deps.db
  }

  findAll() {
    return this.db.query("SELECT * FROM users")
  }
}

const ctx = new ContextBuilder()
  .add(configRef)
  .add(dbRef)
  .add(UserService.ref)
  .build()

const users = ctx.resolve(UserService.ref).findAll()
```

## When to read what

- [api-refs-builder.md](api-refs-builder.md) — load when creating refs with `createServiceRef`, registering with `ContextBuilder.add()`, or grouping registrations with `ContextProvider`.
- [api-context.md](api-context.md) — load for `Context` resolution behavior, `resolveAll`, cleanup/`asyncDispose`, and the error types table.
- [scopes.md](scopes.md) — load when adding request (or other) scopes and scope/dependency validation.
- [express.md](express.md) — load when attaching DI to Express with `nexusDiContext`, typing `req.ctx`, or sharing app-wide singletons.
- [testing.md](testing.md) — load when writing tests with `TestContext` and stubbed services.
- [gotchas.md](gotchas.md) — load when debugging duplicate registrations, per-request caching, or migrating from pre-0.3.0 APIs. Key rule: never inject or store the `Context` in a service; declare `deps` instead.
