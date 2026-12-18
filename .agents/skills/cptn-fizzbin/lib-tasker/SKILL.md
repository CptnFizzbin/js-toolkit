---
name: lib-tasker
description: Schedule and run recurring background tasks in Node with @cptn-fizzbin/tasker — interval or cron frequencies, claim/ticket locking so only one worker runs a task at a time, and pluggable storage (Knex SQL or in-memory). Use when adding periodic jobs, cron jobs, scheduled cleanups or polling workers, or when working with TaskService, TaskConfig, TaskStorage, KnexTaskStorage, MemoryTaskStorage or TaskerNothingToClaimError.
---

# Tasker

Tasker runs registered tasks on a schedule. Each run is guarded by a **claim**:
storage hands out a ticket only when the task is due and unclaimed, so multiple
app instances sharing a database won't run the same task concurrently. After a
run (success or failure) the next run date is stored and the claim released.

```
storage.init() → service.add(taskConfig) → service.start()
```

```sh
yarn add @cptn-fizzbin/tasker
yarn add knex pg   # only for KnexTaskStorage; knex is an optional peer dependency
```

## Quick start

```ts
import knex from "knex"
import { KnexTaskStorage, TaskService } from "@cptn-fizzbin/tasker"

const db = knex({ client: "pg", connection: process.env.DATABASE_URL })
const storage = new KnexTaskStorage({ knex: db })
await storage.init()

const tasks = new TaskService({ storage, checkInterval: { seconds: 30 } })

const purgeSessions = {
  taskId: "purge-expired-sessions",
  frequency: { hours: 1 },
  timeout: { minutes: 5 },
  run: async() => {
    await db("sessions").where("expires_at", "<", new Date()).delete()
  },
}

tasks.add(purgeSessions)

tasks.start()
process.on("SIGTERM", () => tasks.stop())
```

`TaskService` registers each task in storage before its first run
(idempotently — an existing row keeps its persisted schedule).

## When to read what

- [api.md](api.md) — load for the export table, `TaskService` methods,
  `TaskConfig` fields (frequency, timeout, nextRun) and the `Logger` shape.
- [storage.md](storage.md) — load when choosing or configuring Knex/memory
  storage, supported SQL dialects, or implementing a custom `TaskStorage`
  (including throwing `TaskerNothingToClaimError` from `claimTask`).
- [gotchas-testing.md](gotchas-testing.md) — load when debugging
  missed/duplicate runs or writing tests with `MemoryTaskStorage`.
