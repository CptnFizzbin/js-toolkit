/** @public */
export class ServiceNotFoundError extends Error {
  public readonly serviceId: string

  constructor(serviceId: string, options?: ErrorOptions) {
    super(
      `Service not found in context: ${serviceId}. `
      + "Did you forget to add it to the context builder?",
      options,
    )

    this.serviceId = serviceId
  }
}
