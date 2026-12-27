---
order: 1
---

# `@cptn-fizzbin/tasker`

Tasker is a small scheduler for recurring background tasks in Node applications. Tasks run on a
fixed interval (a `date-fns` duration) or a cron expression. Before each run, the task is
**claimed** in a shared storage backend, so when several application instances share a database
only one of them runs a given task at a time. Storage is pluggable: `KnexTaskStorage` persists
schedules and claims in a SQL table, and `MemoryTaskStorage` keeps them in memory for tests and
single-process apps.

## Installation

```sh
yarn add @cptn-fizzbin/tasker
```

`KnexTaskStorage` needs `knex` (an optional peer dependency) plus a driver, e.g. `yarn add knex pg`.
Requires Node `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Getting started

```ts
import knex from "knex"
import { KnexTaskStorage, TaskService } from "@cptn-fizzbin/tasker"

const db = knex({ client: "pg", connection: process.env.DATABASE_URL })

const storage = new KnexTaskStorage({ knex: db })
await storage.init()

const tasks = new TaskService({ storage, checkInterval: { seconds: 30 } })

tasks.add({
  taskId: "nightly-report",
  frequency: { cron: "0 2 * * *" },
  timeout: { minutes: 30 },
  run: async () => {
    await generateNightlyReport()
  },
})

tasks.start()
process.on("SIGTERM", () => tasks.stop())
```

Before a task's first run, `TaskService` creates its storage row with `storage.addTask({ taskId,
nextRun })`. `addTask` is idempotent, so on later boots (or other instances) the persisted schedule
is kept.

## Guides

- [Concepts](concepts.md)
- [Configuration](configuration.md)
- [Testing](testing.md)
- [API overview](api.md)

## Source

[`packages/@cptn-fizzbin/tasker`](https://github.com/CptnFizzbin/js-toolkit/tree/main/packages/@cptn-fizzbin/tasker)
