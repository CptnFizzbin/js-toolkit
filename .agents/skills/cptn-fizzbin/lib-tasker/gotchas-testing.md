# Tasker gotchas and testing

## Gotchas

- Forgetting `storage.init()` (Knex) → the table doesn't exist and every run
  fails.
- Changing `nextRun` in code doesn't move an already-persisted schedule; use
  `storage.setNextRun`.
- Failed runs are not retried early: the next run is scheduled from `frequency`
  as usual.
- Always pass a `logger` — otherwise task and polling failures are silently
  swallowed.

## Testing

Use `MemoryTaskStorage` and call `runTask` / `runAll` directly instead of
`start()`:

```ts
import { MemoryTaskStorage, TaskService } from "@cptn-fizzbin/tasker"
import { expect, it, vi } from "vitest"

it("runs a due task", async() => {
  const service = new TaskService({ storage: new MemoryTaskStorage() })
  const run = vi.fn(async() => {})

  service.add({ taskId: "report", frequency: { minutes: 1 }, run })

  await service.runTask("report")

  expect(run).toHaveBeenCalledOnce()
})
```

For `start()`/`stop()`, use `vi.useFakeTimers()` and
`await vi.advanceTimersByTimeAsync(ms)`.
