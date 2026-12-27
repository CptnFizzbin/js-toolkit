---
order: 4
---

# Testing

Part of [`@cptn-fizzbin/tasker`](index.md).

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
