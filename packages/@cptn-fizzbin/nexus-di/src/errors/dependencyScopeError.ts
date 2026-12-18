/**
 * Thrown when a service declares a dependency in a scope it cannot see. A service may only depend
 * on services in its own scope, the global scope or the singleton scope; a singleton may only
 * depend on other singletons.
 * @public
 */
export class DependencyScopeError extends Error {
  public readonly serviceId: string
  public readonly serviceScope: string
  public readonly dependencyId: string
  public readonly dependencyScope: string

  constructor(
    serviceId: string,
    serviceScope: string,
    dependencyId: string,
    dependencyScope: string,
  ) {
    super(
      `Service ${serviceId} has scope "${serviceScope}" but depends on ${dependencyId}, `
      + `which has scope "${dependencyScope}". A service may only depend on services in its own `
      + "scope, the global scope or the singleton scope (singletons may only depend on singletons).",
    )

    this.serviceId = serviceId
    this.serviceScope = serviceScope
    this.dependencyId = dependencyId
    this.dependencyScope = dependencyScope
  }
}
