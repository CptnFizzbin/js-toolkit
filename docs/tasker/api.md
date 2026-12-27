---
order: 5
---

# API overview

Part of [`@cptn-fizzbin/tasker`](index.md).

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
