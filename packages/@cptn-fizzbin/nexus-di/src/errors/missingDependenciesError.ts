/**
 * A declared dependency of a registered service that is not itself registered.
 * @public
 */
export interface MissingDependency {
  serviceId: string
  dependencyId: string
}

/**
 * Thrown by `ContextBuilder.build` when services declare `deps` that were never registered. Lists
 * every missing dependency at once rather than only the first.
 * @public
 */
export class MissingDependenciesError extends Error {
  public readonly missing: MissingDependency[]

  constructor(missing: MissingDependency[]) {
    super(
      "Missing service dependencies:\n"
      + missing.map(({ serviceId, dependencyId }) => `  ${serviceId} -> ${dependencyId}`).join("\n")
      + "\nDid you forget to add them to the context builder?",
    )

    this.missing = missing
  }
}
