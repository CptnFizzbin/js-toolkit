import { faker } from "@faker-js/faker"
import type { Mock } from "vitest"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { TaskConfig } from "./lib/taskConfig.ts"
import { MemoryTaskStorage } from "./storage/memoryTaskStorage.ts"
import { TaskService } from "./taskService.ts"

// `run` as a mock property rather than a method, so assertions can reference it on its own
type MockTask = Omit<TaskConfig, "run"> & { run: Mock<TaskConfig["run"]> }

function createTask(overrides: Partial<Omit<TaskConfig, "run">> & Partial<Pick<MockTask, "run">> = {}): MockTask {
  return {
    taskId: "task-1",
    frequency: { minutes: 1 },
    run: vi.fn(async () => {}),
    ...overrides,
  }
}

function pastDate(): Date {
  return faker.date.recent()
}

describe("TaskService", () => {
  describe("runTask", () => {
    it("throws when the task has not been registered", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })

      // Assert
      await expect(service.runTask("missing")).rejects.toThrow("Task not found")
    })

    it("claims the task, runs it, then releases the claim and schedules the next run", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })
      await storage.addTask({ taskId: "task-1", nextRun: pastDate() })

      const task = createTask()
      service.add(task)

      const claimTask = vi.spyOn(storage, "claimTask")
      const setNextRun = vi.spyOn(storage, "setNextRun")
      const releaseTask = vi.spyOn(storage, "releaseTask")

      // Act
      await service.runTask(task.taskId)

      // Assert
      expect(claimTask).toHaveBeenCalledWith(
        expect.objectContaining({ taskId: task.taskId }),
      )
      expect(task.run).toHaveBeenCalledOnce()
      expect(setNextRun).toHaveBeenCalledWith(
        expect.objectContaining({ taskId: task.taskId }),
      )
      expect(releaseTask).toHaveBeenCalledWith({
        claim: expect.objectContaining({ taskId: task.taskId }),
      })
    })

    it("registers the task in storage using its configured nextRun", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })
      const nextRun = faker.date.soon()
      const task = createTask({ nextRun })
      service.add(task)

      const addTask = vi.spyOn(storage, "addTask")

      // Act
      await service.runTask(task.taskId)
      await service.runTask(task.taskId)

      // Assert
      expect(addTask).toHaveBeenCalledExactlyOnceWith({ taskId: task.taskId, nextRun })
      expect(task.run).not.toHaveBeenCalled()
    })

    it("runs a task registered without nextRun immediately", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })
      const task = createTask()
      service.add(task)

      // Act
      await service.runTask(task.taskId)

      // Assert
      expect(task.run).toHaveBeenCalledOnce()
    })

    it("swallows TaskerNothingToClaimError without running the task", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })
      const task = createTask({ nextRun: faker.date.soon() })
      service.add(task)

      const setNextRun = vi.spyOn(storage, "setNextRun")
      const releaseTask = vi.spyOn(storage, "releaseTask")

      // Act
      await expect(service.runTask(task.taskId)).resolves.toBeUndefined()

      // Assert
      expect(task.run).not.toHaveBeenCalled()
      expect(setNextRun).not.toHaveBeenCalled()
      expect(releaseTask).not.toHaveBeenCalled()
    })

    it("releases the claim and rethrows when the task fails", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })

      await storage.addTask({ taskId: "task-1", nextRun: pastDate() })

      const failure = new Error("boom")
      const task = createTask({
        run: vi.fn().mockThrow(failure),
      })

      service.add(task)

      const setNextRun = vi.spyOn(storage, "setNextRun")
      const releaseTask = vi.spyOn(storage, "releaseTask")

      // Act
      await expect(service.runTask(task.taskId)).rejects.toThrow(failure)

      // Assert
      expect(setNextRun).toHaveBeenCalled()
      expect(releaseTask).toHaveBeenCalledWith({
        claim: expect.objectContaining({ taskId: task.taskId }),
      })
    })

    it("rethrows unexpected claim errors", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })

      const task = createTask()
      service.add(task)

      const failure = new Error("boom")
      vi.spyOn(storage, "claimTask").mockThrow(failure)

      // Act
      await expect(service.runTask(task.taskId)).rejects.toThrow(failure)

      // Assert
      expect(task.run).not.toHaveBeenCalled()
    })

    it("uses the cron expression to compute the next run when scheduled by cron", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      await storage.addTask({ taskId: "task-1", nextRun: pastDate() })
      const task = createTask({ frequency: { cron: "*/5 * * * *" } })
      const service = new TaskService({ storage })
      service.add(task)

      const setNextRun = vi.spyOn(storage, "setNextRun")

      // Act
      await service.runTask(task.taskId)

      // Assert
      const [{ nextRun }] = setNextRun.mock.calls[0]
      expect(nextRun).toBeInstanceOf(Date)
      expect(nextRun.getTime()).toBeGreaterThan(Date.now())
    })
  })

  describe("runAll", () => {
    it("runs every registered task", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const service = new TaskService({ storage })

      const taskOne = createTask({ taskId: "one" })
      service.add(taskOne)
      await storage.addTask({ taskId: "one", nextRun: pastDate() })

      const taskTwo = createTask({ taskId: "two" })
      service.add(taskTwo)
      await storage.addTask({ taskId: "two", nextRun: pastDate() })

      // Act
      await service.runAll()

      // Assert
      expect(taskOne.run).toHaveBeenCalledOnce()
      expect(taskTwo.run).toHaveBeenCalledOnce()
    })
  })

  describe("start/stop", () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it("polls storage on the configured interval until stopped", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const clearExpired = vi.spyOn(storage, "clearExpired")
      const service = new TaskService({ storage, checkInterval: { seconds: 5 } })

      // Act
      service.start()
      await vi.advanceTimersByTimeAsync(5000)

      // Assert
      expect(clearExpired).toHaveBeenCalledTimes(1)

      // Act
      service.stop()
      await vi.advanceTimersByTimeAsync(10000)

      // Assert
      expect(clearExpired).toHaveBeenCalledTimes(1)
    })

    it("logs polling failures instead of leaking unhandled rejections", async () => {
      // Arrange
      const storage = new MemoryTaskStorage()
      const failure = new Error("db down")
      vi.spyOn(storage, "clearExpired").mockRejectedValue(failure)
      const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }
      const service = new TaskService({ storage, logger, checkInterval: { seconds: 5 } })

      // Act
      service.start()
      await vi.advanceTimersByTimeAsync(5000)
      service.stop()

      // Assert
      expect(logger.error).toHaveBeenCalledWith(failure)
    })
  })
})
