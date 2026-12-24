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

## Concepts

### Run cycle

`start()` sets a timer that, every `checkInterval` (default 5 seconds), calls
`storage.clearExpired()` and then `runAll()`; failures are passed to `logger.error`. `runAll()`
calls `runTask()` for every registered task in parallel and passes any errors to `logger.error`.
`runTask(taskId)`:

1. On the task's first run in this process, registers it with `storage.addTask`.
2. Claims the task with `storage.claimTask({ taskId, expiresAt: now + timeout })`. If the task is
   not due or already claimed, storage throws `TaskerNothingToClaimError` and the run is skipped.
3. Calls `task.run()`.
4. Whether `run()` succeeded or failed, stores the next run date and releases the claim. Errors from
   `run()` are then rethrown.

### Frequency and timeout

- `frequency` is either a `Duration` such as `{ hours: 1 }` (next run = now + duration) or
  `{ cron: "*/5 * * * *" }` (next occurrence after now).
- `timeout` (default 15 minutes) is the lifetime of a claim. It does not cancel `run()`; it allows
  `clearExpired()` to release claims left behind by crashed workers. Choose a value longer than the
  task's longest expected run.

### Storage

| Backend             | Notes                                                                              |
|---------------------|------------------------------------------------------------------------------------|
| `KnexTaskStorage`   | Table `_tasks` by default (`task_id`, `next_run`, `ticket`, `ticket_expires_at`), created by `init()`. Claims use `UPDATE ... RETURNING`, so a dialect with `RETURNING` support is required. |
| `MemoryTaskStorage` | In-process `Map`. Not shared between processes. |

Both backends' `addTask` is idempotent and defaults `nextRun` to now. Custom backends implement
`TaskStorage`; `addTask` must be idempotent and `claimTask` must throw `TaskerNothingToClaimError`
when a task cannot be claimed.

## API overview

| Export                      | Purpose                                                                       |
|-----------------------------|-------------------------------------------------------------------------------|
| `TaskService`               | Registers tasks (`add`), runs them (`runTask`, `runAll`) and polls (`start`, `stop`). |
| `TaskServiceOptions`        | `storage`, `checkInterval?` (default `{ seconds: 5 }`), `logger?`.           |
| `TaskConfig`                | `taskId`, `frequency`, `timeout?`, `nextRun?`, `run()`.                       |
| `TaskStorage`               | Storage interface: `init`, `addTask`, `setNextRun`, `claimTask`, `releaseTask`, `clearExpired`. |
| `KnexTaskStorage`           | SQL storage backed by Knex.                                                   |
| `KnexTaskStorageOptions`    | `knex`, `tableName?` (default `"_tasks"`).                                    |
| `KnexTaskRecord`            | Row shape of the Knex tasks table.                                            |
| `MemoryTaskStorage`         | In-memory storage.                                                            |
| `MemoryTaskRecord`          | Record shape used by `MemoryTaskStorage`.                                     |
| `TaskClaim`                 | `{ taskId, ticket }` returned by `claimTask`.                                 |
| `TaskerNothingToClaimError` | Signals that a task is not due or is already claimed.                         |
| `Duration`, `CronDuration`  | Interval (`date-fns` `Duration`) and `{ cron }` frequency types.              |
| `Logger`                    | `debug`, `info`, `warn` take a message; `error` takes an `Error`.             |

## Configuration

| Option                   | Default            | Description                                         |
|--------------------------|--------------------|-----------------------------------------------------|
| `checkInterval`          | `{ seconds: 5 }`   | How often `start()` polls for due tasks.            |
| `logger`                 | no-op              | Receives debug messages, per-task and polling errors. |
| `TaskConfig.timeout`     | `{ minutes: 15 }`  | Claim lifetime.                                     |
| `TaskConfig.nextRun`     | now                | First run date, used only when the storage row is created. |
| `KnexTaskStorageOptions.tableName` | `"_tasks"` | Table used by `KnexTaskStorage`.                  |

## Testing

Use `MemoryTaskStorage` and invoke `runTask` or `runAll` directly rather than `start()`:

```ts
import { MemoryTaskStorage, TaskService } from "@cptn-fizzbin/tasker"

const service = new TaskService({ storage: new MemoryTaskStorage() })
const run = vi.fn(async () => {})

service.add({ taskId: "report", frequency: { minutes: 1 }, run })

await service.runTask("report")

expect(run).toHaveBeenCalledOnce()
```

To test polling, use fake timers (`vi.useFakeTimers()` and `vi.advanceTimersByTimeAsync()`).

## Source

[`packages/@cptn-fizzbin/tasker`](https://github.com/CptnFizzbin/js-toolkit/tree/main/packages/@cptn-fizzbin/tasker)
