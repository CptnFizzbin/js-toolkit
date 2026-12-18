/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/* eslint-disable @typescript-eslint/no-explicit-any */
import { Context } from "#/context/context.ts"
import type { ServiceRegistry } from "#/context/serviceRegistry.ts"
import { isFactoryRef } from "#/lib/refGuards.ts"
import type { AnyServiceFactory, FactoryServiceRef, ServiceRef } from "#/services/serviceRef.ts"
import { SCOPE_GLOBAL, SCOPE_SINGLETON } from "#/services/serviceRef.ts"
import { getServiceId } from "#/services/serviceUtils.ts"

/**
 * A {@link Context} subclass for tests. Lets you register stub or mock providers directly —
 * without going through {@link ContextBuilder} — so a test can build only the slice of the
 * dependency graph a unit under test actually needs.
 *
 * @example
 * ```ts
 * import { TestContext } from '@cptn-fizzbin/nexus-di/test-utils'
 *
 * const ctx = new TestContext()
 *   .add(dbRef, () => ({ query: () => 'stubbed' }))
 *
 * // run the real factory against the stubbed dependencies
 * const userService = UserService.ref.factory(ctx)
 * ```
 *
 * By default a `TestContext` accepts refs of any scope. Pass `scopes` (or use
 * {@link TestContext.wrap}) to restrict `add` and `resolve` to the global scope plus the given
 * scopes, throwing {@link ServiceScopeError} for anything else.
 * @public
 */
export class TestContext<TScopes extends string = any> extends Context<TScopes> {
  private readonly unrestricted: boolean

  constructor(
    services: Map<string, AnyServiceFactory> = new Map(),
    scopes?: Iterable<string>,
  ) {
    super({ services, scopes: new Set([SCOPE_GLOBAL, SCOPE_SINGLETON, ...(scopes ?? [])]) })

    this.unrestricted = scopes === undefined
    this.add = this.add.bind(this)
  }

  protected override assertScope<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
  ): void {
    if (!this.unrestricted) {
      super.assertScope(serviceRef)
    }
  }

  /**
   * Takes an existing Context and opens it up for modifications in tests. The returned context
   * keeps the scopes of `ctx`.
   *
   * @param ctx
   */
  static wrap<TScopes extends string = string>(ctx: Context<TScopes>): TestContext<TScopes> {
    // @ts-expect-error -- Allow access to the protected field
    const registry: ServiceRegistry<TScopes> = ctx.registry

    return new TestContext<TScopes>(registry.entries(), registry.availableScopes)
  }

  /**
   * Registers a provider for `Service` on this context. Unlike {@link ContextBuilder.add}, this
   * allows re-registering the service.
   *
   * Once a service is instantiated, the provider cannot be changed, as that can easily introduce
   * subtle errors in tests. You can `.clone()` the TestContext to get a fresh context
   * with the same providers.
   *
   * The provider may return a {@link Partial} of the service to limit the scope of a test
   */
  public add<TService extends object>(
    service: FactoryServiceRef<TService, TScopes>,
  ): this
  public add<TService extends object>(
    service: ServiceRef<TService, TScopes>,
    value: TService | Partial<TService>,
  ): this
  public add<TService extends object>(
    service: ServiceRef<TService, TScopes>,
    provider: (ctx: Context<TScopes>) => TService | Partial<TService>,
  ): this
  public add<TService extends object>(
    service: ServiceRef<TService, TScopes>,
    valueOrProvider?:
      | (TService | Partial<TService>)
      | ((ctx: Context<TScopes>) => TService | Partial<TService>),
  ): this {
    this.assertScope(service)

    const serviceId = getServiceId(service)

    if (this.cache.has(serviceId)) {
      throw new Error(
        "Cannot change the provider for service that has already been instantiated. "
        + "You can `clone()` this context to get a fresh cache with the same providers.",
      )
    }

    if (valueOrProvider === undefined) {
      if (!isFactoryRef(service)) {
        throw new Error("No provider or instance provided for service " + serviceId)
      }

      const factory = service.factory
      this.registry.override(serviceId, (ctx) => factory(ctx))
    } else if (typeof valueOrProvider === "function") {
      const provider = valueOrProvider
      this.registry.override(serviceId, (ctx) => provider(ctx))
    } else {
      const value = valueOrProvider
      this.registry.override(serviceId, () => value)
    }

    return this
  }

  /**
   * Returns a new {@link TestContext} with the same providers as this one, but with a fresh cache.
   */
  public clone(): TestContext<TScopes> {
    return new TestContext<TScopes>(
      this.registry.entries(),
      this.unrestricted ? undefined : this.registry.availableScopes,
    )
  }
}
