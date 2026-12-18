/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { MissingDependency } from "#/errors/missingDependenciesError.ts"
import { MissingDependenciesError } from "#/errors/missingDependenciesError.ts"
import { ServiceAlreadyRegisteredError } from "#/errors/serviceAlreadyRegisteredError.ts"
import { SingletonCleanupError } from "#/errors/singletonCleanupError.ts"
import { isFactoryRef } from "#/lib/refGuards.ts"
import type {
  AnyServiceCleanup,
  AnyServiceFactory,
  DefaultScopes,
  FactoryServiceRef,
  ServiceDeps,
  ServiceFactory,
  ServiceRef,
} from "#/services/serviceRef.ts"
import { SCOPE_GLOBAL, SCOPE_SINGLETON } from "#/services/serviceRef.ts"
import {
  assertDependencyScopes,
  assertServiceScope,
  getServiceId,
  getServiceScope,
} from "#/services/serviceUtils.ts"

/**
 * Owns the service registrations shared by {@link ContextBuilder} and {@link Context}: which scopes
 * are accepted, which provider backs each service ID, and which dependencies each registered
 * factory declares. Validation of refs (scope, dependency scopes, duplicates) lives here so both
 * registering through a builder and registering dynamically on a context behave identically.
 *
 * It never constructs services; that is the {@link Context}'s job.
 * @public
 */
export class ServiceRegistry<TScopes extends string = DefaultScopes> {
  private readonly scopes: Set<string>
  private readonly services: Map<string, AnyServiceFactory>
  private readonly dependencies: Map<string, ServiceDeps<string>>
  private readonly cleanups: Map<string, AnyServiceCleanup>
  private readonly dynamic: boolean

  public constructor(options: {
    services?: Map<string, AnyServiceFactory>
    scopes?: Iterable<string>
    dependencies?: Map<string, ServiceDeps<string>>
    cleanups?: Map<string, AnyServiceCleanup>
    /**
     * When true (the default), {@link ServiceRegistry.get} registers a never-registered
     * {@link FactoryServiceRef} (and its declared deps, transitively) instead of returning
     * `undefined`. Pass `false` for a strict registry.
     */
    dynamic?: boolean
  } = {}) {
    this.services = options.services ?? new Map()
    this.scopes = new Set(options.scopes ?? [SCOPE_GLOBAL, SCOPE_SINGLETON])
    this.dependencies = options.dependencies ?? new Map()
    this.cleanups = options.cleanups ?? new Map()
    this.dynamic = options.dynamic ?? true
  }

  public get serviceIds(): string[] {
    return Array.from(this.services.keys())
  }

  public get availableScopes(): ReadonlySet<string> {
    return this.scopes
  }

  /** A copy of the service ID to provider map. */
  public entries(): Map<string, AnyServiceFactory> {
    return new Map(this.services)
  }

  public has(serviceId: string): boolean {
    return this.services.has(serviceId)
  }

  /**
   * Accepts extra scopes on this registry, in place.
   */
  public addScopes(...extraScopes: string[]): void {
    for (const scope of extraScopes) {
      this.scopes.add(scope)
    }
  }

  /**
   * Returns an independent copy of this registry, optionally accepting extra scopes.
   */
  public clone(...extraScopes: string[]): ServiceRegistry<TScopes> {
    return new ServiceRegistry<TScopes>({
      services: new Map(this.services),
      scopes: [...this.scopes, ...extraScopes],
      dependencies: new Map(this.dependencies),
      cleanups: new Map(this.cleanups),
      dynamic: this.dynamic,
    })
  }

  /**
   * Throws {@link ServiceScopeError} if the scope of `serviceRef` is not accepted by this registry.
   */
  public assertScope<TService extends object>(serviceRef: ServiceRef<TService, TScopes>): void {
    assertServiceScope(serviceRef, this.scopes)
  }

  /**
   * Registers a ref: its bundled factory when neither `serviceOrProvider` is given, a provider
   * function, or a pre-built instance. The ref's `cleanup` hook, if any, is kept for
   * {@link ServiceRegistry.cleanupFor}. Throws {@link ServiceScopeError},
   * {@link DependencyScopeError} (bundled factories only), {@link ServiceAlreadyRegisteredError}
   * or {@link SingletonCleanupError}.
   */
  public register<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    serviceOrProvider?: TService | ServiceFactory<TService, TScopes>,
    options: {
      /**
       * Replace an existing registration of the same service ID (including its declared deps and
       * cleanup hook) instead of throwing. Other services' registrations are untouched.
       */
      replace?: boolean
    } = {},
  ): void {
    this.assertScope(serviceRef)

    const serviceId = getServiceId(serviceRef)

    if (this.services.has(serviceId) && !options.replace) {
      throw new ServiceAlreadyRegisteredError(serviceId)
    }

    if (getServiceScope(serviceRef) === SCOPE_SINGLETON && typeof serviceRef.cleanup === "function") {
      throw new SingletonCleanupError(serviceId)
    }

    if (options.replace) {
      this.dependencies.delete(serviceId)
      this.cleanups.delete(serviceId)
    }

    if (typeof serviceOrProvider === "undefined") {
      if (!isFactoryRef(serviceRef)) {
        throw new Error("No provider or instance provided for service " + serviceId)
      }

      assertDependencyScopes(serviceRef)

      const factory = serviceRef.factory
      this.services.set(serviceId, factory as AnyServiceFactory)

      if (serviceRef.deps) {
        this.dependencies.set(serviceId, serviceRef.deps)
      }
    } else if (typeof serviceOrProvider === "function") {
      this.services.set(serviceId, serviceOrProvider)
    } else {
      this.services.set(serviceId, () => serviceOrProvider)
    }

    if (serviceRef.cleanup) {
      this.cleanups.set(serviceId, serviceRef.cleanup)
    }
  }

  /** The `cleanup` hook declared by the ref registered under `serviceId`, if any. */
  public cleanupFor(serviceId: string): AnyServiceCleanup | undefined {
    return this.cleanups.get(serviceId)
  }

  /**
   * Sets the provider for a service ID, replacing any existing one and skipping the declared-deps
   * bookkeeping. Meant for test doubles, so the replaced ref's `cleanup` hook is dropped too.
   */
  public override(serviceId: string, provider: AnyServiceFactory): void {
    this.services.set(serviceId, provider)
    this.cleanups.delete(serviceId)
  }

  /**
   * Returns the provider for `serviceRef`. In a dynamic registry, an unregistered factory ref is
   * registered first, along with its declared deps. Returns `undefined` when nothing is registered.
   */
  public get<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
  ): AnyServiceFactory | undefined {
    const serviceId = getServiceId(serviceRef)

    if (!this.services.has(serviceId) && this.dynamic && isFactoryRef(serviceRef)) {
      this.register(serviceRef)
      this.registerMissingDependencies()
    }

    return this.services.get(serviceId)
  }

  /**
   * Registers every unregistered dependency that carries a bundled factory, transitively. Refs
   * without a factory are left for {@link ServiceRegistry.assertDependenciesRegistered} to report.
   */
  public registerMissingDependencies(): void {
    // Map iteration also visits entries added during the loop, which covers transitive deps.
    for (const deps of this.dependencies.values()) {
      for (const dep of Object.values(deps)) {
        if (isFactoryRef(dep) && !this.services.has(getServiceId(dep))) {
          this.register(dep as FactoryServiceRef<object, TScopes>)
        }
      }
    }
  }

  /**
   * Throws {@link MissingDependenciesError} if any declared dependency is not registered.
   */
  public assertDependenciesRegistered(): void {
    const missing: MissingDependency[] = []

    for (const [serviceId, deps] of this.dependencies) {
      for (const dep of Object.values(deps)) {
        const dependencyId = getServiceId(dep)

        if (!this.services.has(dependencyId)) {
          missing.push({ serviceId, dependencyId })
        }
      }
    }

    if (missing.length > 0) {
      throw new MissingDependenciesError(missing)
    }
  }
}
