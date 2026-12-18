import type { CronDuration, Duration } from "./duration.ts"

/** @public */
export interface TaskConfig {
  taskId: string
  frequency: Duration | CronDuration
  timeout?: Duration
  nextRun?: Date

  run(): void | Promise<void>
}
