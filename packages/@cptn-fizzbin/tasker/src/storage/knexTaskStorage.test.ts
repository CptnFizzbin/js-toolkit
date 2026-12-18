/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { faker } from "@faker-js/faker"
import type { Knex } from "knex"
import { describe, expect, it, vi } from "vitest"

import { TaskerNothingToClaimError } from "../errors/nothingToClaimError.ts"
import { KnexTaskStorage } from "./knexTaskStorage.ts"
/**
 * Minimal stand-in for a knex query builder. Only implements the chain of
 * calls exercised by KnexTaskStorage, and is thenable so awaiting a chain
 * that never calls `.returning()` resolves like the real query builder does.
 */
class FakeQueryBuilder {
  public readonly inserted: unknown[] = []
  public readonly updates: unknown[] = []
  public readonly wheres: unknown[][] = []
  public readonly conflicts: unknown[] = []
  public ignored = false
  constructor(private readonly returningValue: unknown[] = []) {}
  insert(data: unknown) {
    this.inserted.push(data)
    return this
  }

  onConflict(column: unknown) {
    this.conflicts.push(column)
    return this
  }

  ignore() {
    this.ignored = true
    return this
  }

  update(data: unknown) {
    this.updates.push(data)
    return this
  }

  where(...args: unknown[]) {
    this.wheres.push(args)
    return this
  }

  returning() {
    return Promise.resolve(this.returningValue)
  }

  then(onFulfilled: (value: undefined) => unknown, onRejected?: (reason: unknown) => unknown) {
    return Promise.resolve(undefined).then(onFulfilled, onRejected)
  }
}
function createFakeKnex(returningValue: unknown[] = []) {
  const builder = new FakeQueryBuilder(returningValue)
  const createTableIfNotExists = vi.fn(
    async (_tableName: string, callback: (table: Record<string, (...args: unknown[]) => unknown>) => void) => {
      const tableBuilder: Record<string, (...args: unknown[]) => unknown> = {
        string: vi.fn(() => tableBuilder),
        dateTime: vi.fn(() => tableBuilder),
        primary: vi.fn(() => tableBuilder),
        notNullable: vi.fn(() => tableBuilder),
        nullable: vi.fn(() => tableBuilder),
      }
      callback(tableBuilder)
    },
  )
  // eslint-disable-next-line @cptn-fizzbin/no-as-unknown-as -- knex's callable + namespaced type can't be satisfied by a plain object without an unknown bridge
  const fakeKnex = Object.assign(
    vi.fn(() => builder),
    { schema: { createTableIfNotExists } },
  ) as unknown as Knex
  return { fakeKnex, builder, createTableIfNotExists }
}
describe("KnexTaskStorage", () => {
  it("creates the tasks table with the configured name", async () => {
    // Arrange
    const { fakeKnex, createTableIfNotExists } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex, tableName: "custom_tasks" })
    // Act
    await storage.init()
    // Assert
    expect(createTableIfNotExists).toHaveBeenCalledWith("custom_tasks", expect.any(Function))
  })
  it("defaults the table name to _tasks", async () => {
    // Arrange
    const { fakeKnex, createTableIfNotExists } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    // Act
    await storage.init()
    // Assert
    expect(createTableIfNotExists).toHaveBeenCalledWith("_tasks", expect.any(Function))
  })
  it("inserts a new task row", async () => {
    // Arrange
    const { fakeKnex, builder } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    const nextRun = faker.date.soon()
    // Act
    await storage.addTask({ taskId: "task-1", nextRun })
    // Assert
    expect(builder.inserted).toEqual([{ task_id: "task-1", next_run: nextRun }])
    expect(builder.conflicts).toEqual(["task_id"])
    expect(builder.ignored).toBe(true)
  })
  it("defaults next_run to now when inserting without nextRun", async () => {
    // Arrange
    const { fakeKnex, builder } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    const before = new Date()
    // Act
    await storage.addTask({ taskId: "task-1" })
    // Assert
    const [row] = builder.inserted as { next_run: Date }[]
    expect(row.next_run).toBeInstanceOf(Date)
    expect(row.next_run.getTime()).toBeGreaterThanOrEqual(before.getTime())
  })
  it("releases a claim by task_id and ticket", async () => {
    // Arrange
    const { fakeKnex, builder } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    // Act
    await storage.releaseTask({ claim: { taskId: "task-1", ticket: "ticket-1" } })
    // Assert
    expect(builder.updates).toEqual([{ ticket: null, ticket_expires_at: null }])
    expect(builder.wheres).toEqual([["task_id", "task-1"], ["ticket", "ticket-1"]])
  })
  it("updates the next run date for a task", async () => {
    // Arrange
    const { fakeKnex, builder } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    const nextRun = faker.date.soon()
    // Act
    await storage.setNextRun({ taskId: "task-1", nextRun })
    // Assert
    expect(builder.updates).toEqual([{ next_run: nextRun }])
    expect(builder.wheres).toEqual([["task_id", "task-1"]])
  })
  it("returns a claim when a task row is available", async () => {
    // Arrange
    const { fakeKnex } = createFakeKnex([{ task_id: "task-1", ticket: "generated-ticket" }])
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    // Act
    const claim = await storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() })
    // Assert
    expect(claim).toEqual({ taskId: "task-1", ticket: "generated-ticket" })
  })
  it("throws TaskerNothingToClaimError when no row is claimed", async () => {
    // Arrange
    const { fakeKnex } = createFakeKnex([])
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    // Act
    // Assert
    await expect(
      storage.claimTask({ taskId: "task-1", expiresAt: faker.date.soon() }),
    ).rejects.toThrow(TaskerNothingToClaimError)
  })
  it("clears the ticket for expired claims", async () => {
    // Arrange
    const { fakeKnex, builder } = createFakeKnex()
    const storage = new KnexTaskStorage({ knex: fakeKnex })
    // Act
    await storage.clearExpired()
    // Assert
    expect(builder.updates).toEqual([{ ticket: null, ticket_expires_at: null }])
  })
})
