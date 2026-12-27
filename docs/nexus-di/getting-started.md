---
order: 1
---

# Getting started

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"

const dbRef = createServiceRef({
  id: "db",
  factory: () => new Database(process.env.DATABASE_URL),
})

class UserService {
  private readonly db: Database

  constructor(deps: { db: Database }) {
    this.db = deps.db
  }

  findAll() {
    return this.db.query("SELECT * FROM users")
  }
}

const userServiceRef = createServiceRef({
  id: "service.users",
  deps: { db: dbRef },
  factory: (deps) => new UserService(deps),
})

const ctx = new ContextBuilder()
  .add(dbRef)
  .add(userServiceRef)
  .build()

ctx.resolve(userServiceRef).findAll()
```
