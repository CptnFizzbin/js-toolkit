/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { TaskerNothingToClaimError } from "../errors/nothingToClaimError.ts"
import type { TaskClaim } from "../lib/taskClaim.ts"
import type { TaskStorage } from "../lib/taskStorage.ts"

/** @public */
export interface MemoryTaskRecord {
  taskId: string
  nextRun: Date
  ticket: string | null
  ticketExpiresAt: Date | null
}

/**
 * An in-memory {@link TaskStorage} implementation. Useful for tests and for
 * single-process deployments that don't need claims to survive a restart.
 *
 * @public
 */
export class MemoryTaskStorage implements TaskStorage {
  private readonly tasks = new Map<string, MemoryTaskRecord>()

  public async init(): Promise<void> {}

  public async addTask(options: { taskId: string; nextRun?: Date }): Promise<void> {
    if (this.tasks.has(options.taskId)) return

    this.tasks.set(options.taskId, {
      taskId: options.taskId,
      nextRun: options.nextRun ?? new Date(),
      ticket: null,
      ticketExpiresAt: null,
    })
  }

  public async setNextRun(options: { taskId: string; nextRun: Date }): Promise<void> {
    const record = this.tasks.get(options.taskId)
    if (!record) return

    record.nextRun = options.nextRun
  }

  public async claimTask(options: { taskId: string; expiresAt: Date }): Promise<TaskClaim> {
    const record = this.tasks.get(options.taskId)

    if (!record || record.ticket || record.nextRun > new Date()) {
      throw new TaskerNothingToClaimError()
    }

    record.ticket = crypto.randomUUID()
    record.ticketExpiresAt = options.expiresAt

    return { taskId: options.taskId, ticket: record.ticket }
  }

  public async releaseTask(options: { claim: TaskClaim }): Promise<void> {
    const record = this.tasks.get(options.claim.taskId)
    if (!record || record.ticket !== options.claim.ticket) return

    record.ticket = null
    record.ticketExpiresAt = null
  }

  public async clearExpired(): Promise<void> {
    const now = new Date()

    for (const record of this.tasks.values()) {
      if (record.ticketExpiresAt && record.ticketExpiresAt <= now) {
        record.ticket = null
        record.ticketExpiresAt = null
      }
    }
  }
}
