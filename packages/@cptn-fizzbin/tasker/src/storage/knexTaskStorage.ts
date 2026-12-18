/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Knex } from "knex"

import { TaskerNothingToClaimError } from "../errors/nothingToClaimError.ts"
import type { TaskClaim } from "../lib/taskClaim.ts"
import type { TaskStorage } from "../lib/taskStorage.ts"

/** @public */
export interface KnexTaskStorageOptions {
  knex: Knex
  tableName?: string
}

/** @public */
export interface KnexTaskRecord {
  task_id: string
  next_run: Date
  ticket: string | null
  ticket_expires_at: Date | null
}

/** @public */
export class KnexTaskStorage<_TRecord extends KnexTaskRecord = KnexTaskRecord> implements TaskStorage {
  private readonly knex: Knex
  private readonly tasksTable: string

  public constructor(options: KnexTaskStorageOptions) {
    this.knex = options.knex
    this.tasksTable = options.tableName ?? "_tasks"
  }

  public async init(): Promise<void> {
    await this.knex.schema.createTableIfNotExists(this.tasksTable, (t) => {
      t.string("task_id").primary()
      t.dateTime("next_run", { useTz: true }).notNullable()
      t.string("ticket").nullable()
      t.dateTime("ticket_expires_at", { useTz: true }).nullable()
    })
  }

  public async addTask(options: { taskId: string; nextRun?: Date }): Promise<void> {
    await this.query()
      .insert({
        task_id: options.taskId,
        next_run: options.nextRun ?? new Date(),
      })
      .onConflict("task_id")
      .ignore()
  }

  public async setNextRun(options: { taskId: string; nextRun: Date }): Promise<void> {
    await this.query()
      .update({ next_run: options.nextRun })
      .where("task_id", options.taskId)
  }

  public async claimTask(options: {
    taskId: string
    expiresAt: Date
  }): Promise<TaskClaim> {
    const taskId = options.taskId

    const [saved] = await this.query()
      .update({ ticket: crypto.randomUUID(), ticket_expires_at: options.expiresAt })
      .where("task_id", options.taskId)
      .where("ticket", null)
      .where("next_run", "<=", new Date())
      .returning("*")

    if (!saved || !saved.ticket) throw new TaskerNothingToClaimError()

    return { taskId, ticket: saved.ticket }
  }

  public async releaseTask(options: { claim: TaskClaim }): Promise<void> {
    await this.query()
      .update({ ticket: null, ticket_expires_at: null })
      .where("task_id", options.claim.taskId)
      .where("ticket", options.claim.ticket)
  }

  public async clearExpired() {
    await this.query()
      .update({ ticket: null, ticket_expires_at: null })
      .where("ticket_expires_at", "<=", new Date())
  }

  private query() {
    return this.knex<KnexTaskRecord>(this.tasksTable)
  }
}
