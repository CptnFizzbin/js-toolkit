/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { DependencyScopeError } from "#/errors/dependencyScopeError.ts"
import { ServiceScopeError } from "#/errors/serviceScopeError.ts"

import type { ServiceRef } from "./serviceRef.ts"
import { SCOPE_GLOBAL, SCOPE_SINGLETON } from "./serviceRef.ts"

/**
 * Returns the `serviceId` of a service ref, falling back to its `name`.
 *
 * Throws if neither is available.
 * @public
 */
export function getServiceId<TService extends object, TScope extends string>(
  Service: ServiceRef<TService, TScope>,
): string {
  if ("serviceId" in Service && typeof Service.serviceId === "string") {
    return Service.serviceId
  }

  if (Service.name) {
    return Service.name
  }

  throw new Error("Service class must have a name or a serviceId property")
}

/**
 * Returns the scope of a service ref. Refs without a `serviceScope` are global.
 * @public
 */
export function getServiceScope<TService extends object, TScope extends string>(
  serviceRef: ServiceRef<TService, TScope>,
): string {
  return serviceRef.serviceScope ?? SCOPE_GLOBAL
}

/**
 * Throws {@link ServiceScopeError} if the scope of `serviceRef` is not in `allowedScopes`.
 * @public
 */
export function assertServiceScope<TService extends object, TScope extends string>(
  serviceRef: ServiceRef<TService, TScope>,
  allowedScopes: ReadonlySet<string>,
): void {
  const serviceScope = getServiceScope(serviceRef)

  if (!allowedScopes.has(serviceScope)) {
    throw new ServiceScopeError(getServiceId(serviceRef), serviceScope, allowedScopes)
  }
}

/**
 * Scopes are layered `singleton -> global -> custom`. A singleton may only depend on singletons, a
 * global service on global and singleton services, and a custom-scoped service on its own scope,
 * global and singleton services.
 */
function canDependOnScope(serviceScope: string, dependencyScope: string): boolean {
  if (serviceScope === SCOPE_SINGLETON) {
    return dependencyScope === SCOPE_SINGLETON
  }

  return dependencyScope === serviceScope
    || dependencyScope === SCOPE_GLOBAL
    || dependencyScope === SCOPE_SINGLETON
}

/**
 * Throws {@link DependencyScopeError} if any of the ref's declared `deps` is in a scope it may not
 * depend on (singletons may only depend on singletons; global services on global or singleton
 * services; other services on their own scope, global or singleton). Refs without `deps` always
 * pass.
 * @public
 */
export function assertDependencyScopes<TService extends object, TScope extends string>(
  serviceRef: ServiceRef<TService, TScope>,
): void {
  if (!serviceRef.deps) {
    return
  }

  const serviceScope = getServiceScope(serviceRef)

  for (const dep of Object.values(serviceRef.deps)) {
    const dependencyScope = getServiceScope(dep)

    if (!canDependOnScope(serviceScope, dependencyScope)) {
      throw new DependencyScopeError(
        getServiceId(serviceRef),
        serviceScope,
        getServiceId(dep),
        dependencyScope,
      )
    }
  }
}
