/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CronExpressionParser } from "cron-parser"
import * as dateFns from "date-fns"

import { TaskerNothingToClaimError } from "./errors/nothingToClaimError.ts"
import type { CronDuration, Duration } from "./lib/duration.ts"
import type { Logger } from "./lib/logger.ts"
import { NoopLogger } from "./lib/logger.ts"
import type { TaskClaim } from "./lib/taskClaim.ts"
import type { TaskConfig } from "./lib/taskConfig.ts"
import type { TaskStorage } from "./lib/taskStorage.ts"

/** @public */
export interface TaskServiceOptions {
  storage: TaskStorage
  checkInterval?: Duration
  logger?: Logger
}

/** @public */
export class TaskService {
  private readonly storage: TaskStorage
  private readonly registry: Map<string, TaskConfig> = new Map()
  private readonly persisted: Set<string> = new Set()
  private readonly checkInterval: Duration
  private logger: Logger

  #intervalRef: NodeJS.Timeout | null = null

  constructor(options: TaskServiceOptions) {
    this.storage = options.storage
    this.checkInterval = options.checkInterval ?? { seconds: 5 }
    this.logger = options.logger ?? NoopLogger
  }

  public add(task: TaskConfig) {
    this.registry.set(task.taskId, task)
    this.persisted.delete(task.taskId)
  }

  public start() {
    this.#intervalRef = setInterval(async () => {
      try {
        await this.storage.clearExpired()
        await this.runAll()
      } catch (err) {
        this.logger.error(err instanceof Error ? err : new Error(String(err), { cause: err }))
      }
    }, this.toMilliseconds(this.checkInterval))
  }

  public stop() {
    if (this.#intervalRef) clearInterval(this.#intervalRef)
    this.#intervalRef = null
  }

  public async runAll(): Promise<void> {
    const createWorker = async (taskId: string) => {
      try {
        return await this.runTask(taskId)
      } catch (err) {
        if (err instanceof Error) {
          return this.logger.error(err)
        } else {
          return this.logger.error(new Error(String(err), { cause: err }))
        }
      }
    }

    await Promise.all(
      Array.from(this.registry.keys()).map((taskId) => createWorker(taskId)),
    )
  }

  public async runTask(taskId: string): Promise<void> {
    const task = this.registry.get(taskId)
    if (!task) throw new Error("Task not found")

    const timeout = task.timeout ?? { minutes: 15 }

    let claim: TaskClaim | null = null
    try {
      await this.ensurePersisted(task)
      claim = await this.storage.claimTask({ taskId, expiresAt: this.getNextDate(timeout) })
      this.logger.debug(`Running task ${taskId}`)
      await task.run()
    } catch (error) {
      if (error instanceof TaskerNothingToClaimError) return
      throw error
    } finally {
      if (claim) {
        await this.storage.setNextRun({ taskId, nextRun: this.getNextDate(task.frequency) })
        await this.storage.releaseTask({ claim })
      }
    }
  }

  private async ensurePersisted(task: TaskConfig): Promise<void> {
    if (this.persisted.has(task.taskId)) return

    await this.storage.addTask({ taskId: task.taskId, nextRun: task.nextRun })
    this.persisted.add(task.taskId)
  }

  private getNextDate(frequency: Duration | CronDuration): Date {
    if ("cron" in frequency) {
      const interval = CronExpressionParser.parse(frequency.cron)
      return interval.next().toDate()
    }

    return dateFns.add(new Date(), frequency)
  }

  private toMilliseconds(duration: Duration): number {
    return dateFns.milliseconds(duration)
  }
}
