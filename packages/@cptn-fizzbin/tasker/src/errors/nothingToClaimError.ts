/** @public */
export class TaskerNothingToClaimError extends Error {
  constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = "TaskerNothingToClaimError"
  }
}
