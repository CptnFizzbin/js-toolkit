/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { faker } from "@faker-js/faker"
import { describe, expect, it } from "vitest"

import { TaskerNothingToClaimError } from "../errors/nothingToClaimError.ts"
import { MemoryTaskStorage } from "./memoryTaskStorage.ts"

describe("MemoryTaskStorage", () => {
  it("claims a task that is due to run", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })

    // Act
    const claim = await storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() })

    // Assert
    expect(claim.taskId).toBe("task-1")
    expect(claim.ticket).toEqual(expect.any(String))
  })

  it("throws TaskerNothingToClaimError for an unknown task", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()

    // Assert
    await expect(
      storage.claimTask({ taskId: "missing", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })

  it("keeps the existing schedule when a task is added again", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.soon() })

    // Act
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })

  it("throws TaskerNothingToClaimError when the task isn't due yet", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.soon() })

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })

  it("throws TaskerNothingToClaimError when the task is already claimed", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })
    await storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() })

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })

  it("allows reclaiming a task once its claim is released", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })
    const claim = await storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() })

    // Act
    await storage.releaseTask({ claim })

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).resolves.toEqual(expect.objectContaining({ taskId: "task-1" }))
  })

  it("ignores releaseTask calls for a stale or mismatched ticket", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })
    await storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() })

    // Act
    await storage.releaseTask({ claim: { taskId: "task-1", ticket: "not-the-real-ticket" } })

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })

  it("updates the next run date for a task", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    const future = faker.date.soon()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })

    // Act
    await storage.setNextRun({ taskId: "task-1", nextRun: future })

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })

  it("clears expired claims so the task can be claimed again", async () => {
    // Arrange
    const storage = new MemoryTaskStorage()
    await storage.addTask({ taskId: "task-1", nextRun: faker.date.recent() })
    await storage.claimTask({ taskId: "task-1", expiresAt: faker.date.recent() })

    // Act
    await storage.clearExpired()

    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).resolves.toEqual(expect.objectContaining({ taskId: "task-1" }))
  })
})
