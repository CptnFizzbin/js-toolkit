# Tasker storage

- `addTask` is idempotent in both bundled storages: an existing row is left
  untouched, so restarts and multiple instances don't reset the schedule.
  `nextRun` defaults to now.
- `KnexTaskStorage.init()` creates the table if missing: `task_id` (PK),
  `next_run`, `ticket`, `ticket_expires_at`. Columns are snake_case
  (`KnexTaskRecord`).
- `claimTask` uses `UPDATE ... RETURNING`, so use a dialect that supports
  `RETURNING` (PostgreSQL, SQLite, MSSQL) — not MySQL.
- Custom storage: implement `TaskStorage` (`init`, `addTask`, `setNextRun`,
  `claimTask`, `releaseTask`, `clearExpired`); `addTask` must be idempotent, and
  `claimTask` must atomically claim and throw `TaskerNothingToClaimError` when
  the task isn't claimable, otherwise `TaskService` treats it as a failure.
