---
order: 1
---

# `@cptn-fizzbin/nexus-di`

Nexus DI is a lightweight, type-safe dependency injection container for Node.
Services are described once as typed **service refs** (optionally bundling
their factory and declared dependencies), registered on a `ContextBuilder`,
and resolved from the built `Context`. Each service is constructed lazily on
first use and cached as a singleton for the lifetime of that context. Optional
**scopes** (e.g. `"request"`) stop long-lived services from depending on
short-lived ones, checked at both compile time and runtime. For Express
integration see [`@cptn-fizzbin/nexus-di-express`](express/index.md).

## Installation

```sh
yarn add @cptn-fizzbin/nexus-di
```

Requires Node `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Getting started

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"

const dbRef = createServiceRef({
  id: "db",
  factory: () => new Database(process.env.DATABASE_URL),
})

class UserService {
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
  .add(dbRef)
  .add(UserService.ref)
  .build()

ctx.resolve(UserService.ref).findAll()
```

## Concepts

| Concept           | Description                                                                                            |
|-------------------|--------------------------------------------------------------------------------------------------------|
| Service ref       | A typed token with a stable string id, created by `createServiceRef`. May bundle a factory and `deps`. |
| `ContextBuilder`  | Registers refs with `.add()` and produces a `Context` with `.build()`.                                 |
| `Context`         | The container. `.resolve(ref)` returns the instance cached for that context.                           |
| Scope             | A label on a ref (default `"global"`). Builders and contexts only accept refs in their scopes.         |
| `ContextProvider` | A function `(builder) => void` that registers a group of related services.                             |

## Guides

- [Service refs and registration](service-refs.md)
- [Scopes](scopes.md)
- [Cleaning up](cleanup.md)
- [Testing](testing.md)
- [Express integration](express/index.md)
