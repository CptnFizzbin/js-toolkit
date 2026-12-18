import type { TaskClaim } from "./taskClaim.ts"

/** @public */
export interface TaskStorage {
  /**
   * Registers a task row if it does not already exist. Must be idempotent so
   * every process can register its tasks on startup without clobbering the
   * schedule persisted by other instances.
   */
  addTask(options: {
    taskId: string
    nextRun?: Date
  }): Promise<void>

  setNextRun(options: {
    taskId: string
    nextRun: Date
  }): Promise<void>

  claimTask(options: {
    taskId: string
    expiresAt: Date
  }): Promise<TaskClaim>

  releaseTask(options: {
    claim: TaskClaim
  }): Promise<void>

  clearExpired(): Promise<void>

  init(): Promise<void>
}
