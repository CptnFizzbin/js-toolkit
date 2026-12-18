/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CyclicDependencyError } from "#/errors/cyclicDependencyError.ts"
import { ServiceNotFoundError } from "#/errors/serviceNotFoundError.ts"
import type {
  AnyServiceFactory,
  DefaultScopes,
  FactoryServiceRef,
  ServiceFactory,
  ServiceRef,
} from "#/services/serviceRef.ts"
import { getServiceId } from "#/services/serviceUtils.ts"

import type { ContextEventEmitter, ContextEventHandler } from "./contextEvent.ts"
import { ContextEvent } from "./contextEvent.ts"
import { ServiceRegistry } from "./serviceRegistry.ts"

/**
 * The resolved dependency injection context. Returned by {@link ContextBuilder.build} and passed
 * into service constructors and provider functions.
 *
 * `TScopes` is the set of scopes whose services can be resolved. A context with more scopes can be
 * used wherever a context with fewer scopes is expected (e.g. `Context<"global" | "request">` is
 * assignable to `Context<"global">`), but not the other way round. `resolve` also checks the
 * ref's scope at runtime.
 * @public
 */
export class Context<in TScopes extends string = DefaultScopes> implements ContextEventEmitter {
  protected readonly registry: ServiceRegistry<TScopes>
  protected readonly cache: Map<string, unknown>

  private readonly resolutionStack: Set<string> = new Set()
  private readonly eventHandlers: Record<string, Set<ContextEventHandler>> = {}

  constructor(options: {
    /** An existing registry to resolve from. Takes precedence over `services`, `scopes` and `dynamic`. */
    registry?: ServiceRegistry<TScopes>
    services?: Map<string, AnyServiceFactory>
    scopes?: ReadonlySet<string>
    /**
     * When true (the default for a directly constructed `Context`), a {@link FactoryServiceRef}
     * that was never registered is registered on first `resolve`, as if it had been added through
     * ContextBuilder.add. Refs without a bundled factory still throw {@link ServiceNotFoundError}
     */
    dynamic?: boolean
  } = {}) {
    this.registry = options.registry ?? new ServiceRegistry<TScopes>({
      services: options.services,
      scopes: options.scopes,
      dynamic: options.dynamic ?? true,
    })
    this.cache = new Map<string, unknown>()
    this.resolve = this.resolve.bind(this)
  }

  public get serviceIds(): string[] {
    return this.registry.serviceIds
  }

  public on(event: string, handler: ContextEventHandler) {
    const subscriptions = this.eventHandlers[event] ??= new Set()
    subscriptions.add(handler)
    return () => subscriptions.delete(handler)
  }

  /**
   * Registers a service on this context after it was created, with the same overloads and
   * validation as ContextBuilder.add: `add(factoryRef)`, `add(ref, provider)` or
   * `add(ref, instance)`. Throws {@link ServiceAlreadyRegisteredError} if the service is already
   * registered (including dynamically, by an earlier `resolve`).
   * @deprecated Mutating a built context is discouraged; use `ContextBuilder.from(ctx)`,
   * `.add(...)` and `.build()` instead.
   */
  public add<TService extends object>(
    serviceRef: FactoryServiceRef<TService, TScopes>,
  ): this

  public add<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    instance: TService,
  ): this

  public add<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    // `any` keeps `Context`'s `in TScopes` variance valid; the provider's ctx can't be scope-typed here.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    provider: ServiceFactory<TService, any>,
  ): this

  public add<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    serviceOrProvider?: TService | ServiceFactory<TService, any>,
  ): this {
    this.registry.register(serviceRef, serviceOrProvider)

    return this
  }

  /**
   * Returns the singleton instance of the given service, constructing it on first call.
   * Throws {@link ServiceScopeError} if the ref's scope is not available in this context, and
   * {@link ServiceNotFoundError} if the service was never registered.
   */
  public resolve<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
  ): TService {
    this.assertScope(serviceRef)

    const serviceId = getServiceId(serviceRef)
    const provider = this.registry.get(serviceRef)

    if (!provider) {
      throw new ServiceNotFoundError(serviceId)
    }

    if (this.cache.has(serviceId)) {
      return this.cache.get(serviceId) as TService
    }

    if (this.resolutionStack.has(serviceId)) {
      throw new CyclicDependencyError(serviceId, this.resolutionStack)
    }

    try {
      this.resolutionStack.add(serviceId)

      const service = provider(this)
      this.cache.set(serviceId, service)

      return service as TService
    } finally {
      this.resolutionStack.delete(serviceId)
    }
  }

  /**
   * Calls the `cleanup` hook declared on the ref of every service this context has instantiated,
   * passing it the instance, in reverse order of construction so dependents are cleaned up before
   * their dependencies. Services whose ref declares no hook are skipped, and singleton-scope refs
   * cannot declare one. Cleaned services are evicted from the cache, so resolving them again
   * constructs a fresh instance.
   *
   * Calling this also removes the automatic on-exit cleanup registered by
   * {@link ContextBuilder.build}.
   *
   * Every hook runs even if an earlier one fails; failures are then thrown together as an
   * `AggregateError` (or rethrown as-is when there is only one).
   */
  public async cleanup(): Promise<void> {
    await this.emit(ContextEvent.cleanup)

    const entries = Array.from(this.cache.entries()).reverse()
    const errors: unknown[] = []

    for (const [serviceId, service] of entries) {
      this.cache.delete(serviceId)

      const hook = this.registry.cleanupFor(serviceId)
      if (hook) {
        try {
          await hook(service)
        } catch (error) {
          errors.push(error)
        }
      }
    }

    if (errors.length === 1) {
      throw errors[0]
    }
    if (errors.length > 1) {
      throw new AggregateError(errors, `Cleanup failed for ${errors.length} services`)
    }
  }

  /**
   * Enables `await using ctx = ...` by running {@link Context.cleanup} when the scope exits.
   */
  public [Symbol.asyncDispose](): Promise<void> {
    return this.cleanup()
  }

  /**
   * Eagerly resolves every service registered in the context, forcing construction
   * of all singletons up front instead of lazily on first `resolve()`. Useful for
   * fail-fast startup checks (e.g. verifying the full dependency graph is wired
   * correctly) before the application begins serving traffic.
   *
   * Throws a single aggregated `Error` listing every service ID whose registration
   * could not be found. Any other error encountered while resolving a service
   * (e.g. a `CyclicDependencyError`) is rethrown immediately.
   */
  public resolveAll() {
    const missingServices: Set<string> = new Set()

    for (const serviceId of this.registry.serviceIds) {
      try {
        const serviceRef = { serviceId } as ServiceRef<object, TScopes>
        this.resolve(serviceRef)
      } catch (error) {
        if (error instanceof ServiceNotFoundError) {
          missingServices.add(error.serviceId)
        } else {
          throw error
        }
      }
    }

    if (missingServices.size > 0) {
      throw new Error(`Missing services: ${Array.from(missingServices).join(", ")}`)
    }

    return this
  }

  /**
   * Throws {@link ServiceScopeError} if the scope of `serviceRef` is not available in this context.
   */
  protected assertScope<TService extends object>(serviceRef: ServiceRef<TService, TScopes>): void {
    this.registry.assertScope(serviceRef)
  }

  private async emit(event: ContextEvent) {
    const subscriptions = this.eventHandlers[event] ?? new Set()
    for (const subscription of subscriptions) {
      await subscription()
    }
  }
}
