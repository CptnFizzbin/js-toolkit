---
order: 2
---

# Concepts

Part of [`@cptn-fizzbin/tasker`](index.md).

## Run cycle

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

## Frequency and timeout

- `frequency` is either a `Duration` such as `{ hours: 1 }` (next run = now + duration) or
  `{ cron: "*/5 * * * *" }` (next occurrence after now).
- `timeout` (default 15 minutes) is the lifetime of a claim. It does not cancel `run()`; it allows
  `clearExpired()` to release claims left behind by crashed workers. Choose a value longer than the
  task's longest expected run.

## Storage

| Backend             | Notes                                                                              |
|---------------------|------------------------------------------------------------------------------------|
| `KnexTaskStorage`   | Table `_tasks` by default (`task_id`, `next_run`, `ticket`, `ticket_expires_at`), created by `init()`. Claims use `UPDATE ... RETURNING`, so a dialect with `RETURNING` support is required. |
| `MemoryTaskStorage` | In-process `Map`. Not shared between processes. |

Both backends' `addTask` is idempotent and defaults `nextRun` to now. Custom backends implement
`TaskStorage`; `addTask` must be idempotent and `claimTask` must throw `TaskerNothingToClaimError`
when a task cannot be claimed.
