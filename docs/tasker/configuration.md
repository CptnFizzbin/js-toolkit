---
order: 3
---

# Configuration

Part of [`@cptn-fizzbin/tasker`](index.md).

| Option                   | Default            | Description                                         |
|--------------------------|--------------------|-----------------------------------------------------|
| `checkInterval`          | `{ seconds: 5 }`   | How often `start()` polls for due tasks.            |
| `logger`                 | no-op              | Receives debug messages, per-task and polling errors. |
| `TaskConfig.timeout`     | `{ minutes: 15 }`  | Claim lifetime.                                     |
| `TaskConfig.nextRun`     | now                | First run date, used only when the storage row is created. |
| `KnexTaskStorageOptions.tableName` | `"_tasks"` | Table used by `KnexTaskStorage`.                  |
