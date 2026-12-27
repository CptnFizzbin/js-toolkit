---
order: 1
---

# Getting started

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
