/** @public */
export class CyclicDependencyError extends Error {
  constructor(serviceId: string, chain: Set<string>) {
    super(
      `Circular dependency detected while resolving service: ${serviceId}. `
      + "Dependency chain: " + [...chain, serviceId].join(" -> ") + ". ",
    )
  }
}
