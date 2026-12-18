# Tasker API

## Core API

| Export                                                      | Purpose                                                                                |
|-------------------------------------------------------------|----------------------------------------------------------------------------------------|
| `TaskService`                                               | Holds task configs, polls storage, claims and runs due tasks.                          |
| `TaskServiceOptions`                                        | `{ storage, checkInterval?, logger? }`                                                 |
| `TaskConfig`                                                | `{ taskId, frequency, timeout?, nextRun?, run() }`                                     |
| `TaskStorage`                                               | Interface: `init`, `addTask`, `setNextRun`, `claimTask`, `releaseTask`, `clearExpired` |
| `KnexTaskStorage`                                           | SQL storage via Knex. Options `{ knex, tableName? = "_tasks" }`.                       |
| `MemoryTaskStorage`                                         | In-process `Map` storage for tests / single-process apps.                              |
| `TaskerNothingToClaimError`                                 | Thrown by `claimTask` when the task isn't due or is already claimed.                   |
| `Duration` / `CronDuration`                                 | `date-fns` `Duration` (`{ minutes: 5 }`) / `{ cron: "*/5 * * * *" }`.                  |
| `TaskClaim`, `Logger`, `KnexTaskRecord`, `MemoryTaskRecord` | Supporting types.                                                                      |

## `TaskService`

- `new TaskService({ storage, checkInterval = { seconds: 5 }, logger = no-op })`.
- `add(task)` — registers the config in memory (re-adding the same `taskId`
  replaces it). The storage row is created lazily via
  `storage.addTask({ taskId, nextRun })` on the task's first `runTask`.
- `start()` — every `checkInterval`: `storage.clearExpired()` then `runAll()`.
  The first tick is after one interval, not immediately. `stop()` clears the
  timer (doesn't wait for running tasks). Polling errors are passed to
  `logger.error`.
- `runAll()` — runs every registered task in parallel; per-task errors go to
  `logger.error(err)`.
- `runTask(taskId)` — claim → `run()` → `setNextRun` → `releaseTask`. Returns
  silently when there's nothing to claim; rethrows errors from `run()` (after
  still scheduling the next run and releasing); throws `Error("Task not found")`
  for unregistered ids.

## `TaskConfig`

- `frequency`: a `Duration` added to *now* after each run, or `{ cron }` (next
  cron occurrence after now, parsed by `cron-parser`).
- `timeout` (default `{ minutes: 15 }`): how long the claim lasts. It does
  **not** abort `run()`; it only lets `clearExpired()` free the claim if a
  worker died mid-run. Set it longer than the longest expected run, or another
  worker may start a second copy.
- `nextRun`: first run date used when the storage row is created (default: now,
  i.e. run on the next tick). Ignored if the row already exists from a previous
  boot.

## `Logger`

`{ debug(msg), info(msg), warn(msg), error(err: Error) }` — note `error` takes
an `Error`, unlike most loggers. Wrap your logger:
`error: (err) => log.error(err.message, { err })`.
