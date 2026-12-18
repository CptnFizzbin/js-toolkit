/**
 * Thrown when a singleton-scope ref declares a `cleanup` hook. Singletons are shared by every
 * context, so no single context may clean them up.
 * @public
 */
export class SingletonCleanupError extends Error {
  public readonly serviceId: string

  constructor(serviceId: string) {
    super(
      `Singleton service ${serviceId} declares a cleanup hook, which is not allowed: `
      + "singletons are shared by every context, so no context may clean them up.",
    )

    this.serviceId = serviceId
  }
}
