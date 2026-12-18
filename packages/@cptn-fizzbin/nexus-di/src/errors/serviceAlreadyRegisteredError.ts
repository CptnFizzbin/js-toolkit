/** @public */
export class ServiceAlreadyRegisteredError extends Error {
  constructor(serviceId: string) {
    super(
      `Service already registered in context: ${serviceId}. `
      + "Did you forget to use a unique serviceId?",
    )
  }
}
