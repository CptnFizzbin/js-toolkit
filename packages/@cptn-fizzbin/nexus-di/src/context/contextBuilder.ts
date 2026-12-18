/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Logger } from "#/lib/logger.ts"
import { defaultLogger } from "#/lib/logger.ts"
import type { DefaultScopes, FactoryServiceRef, ServiceFactory, ServiceRef } from "#/services/serviceRef.ts"

import { Context } from "./context.ts"
import { ContextEvent } from "./contextEvent.ts"
import { ServiceRegistry } from "./serviceRegistry.ts"

/**
 * Registers services and builds a {@link Context}.
 *
 * Call `add` one or more times to register services, then call {@link ContextBuilder.build} to get
 * a resolved {@link Context}. All registered services are singletons — each is constructed at most
 * once and cached for the lifetime of the context.
 *
 * `TScopes` is the set of scopes this builder accepts. A new builder has only the `"global"`
 * scope; use {@link ContextBuilder.scope} to add more. `add` only accepts refs whose scope is in
 * `TScopes`, which is checked both by the type checker and at runtime.
 * @public
 */
export class ContextBuilder<TScopes extends string = DefaultScopes> {
  private readonly logger: Logger
  private registry = new ServiceRegistry<TScopes>()

  constructor(options: {
    logger?: Logger
    /** Start from this registry instead of an empty one. It is used as-is, not copied. */
    registry?: ServiceRegistry<TScopes>
  } = {}) {
    this.logger = options.logger ?? defaultLogger
    if (options.registry) {
      this.registry = options.registry
    }

    this.add = this.add.bind(this)
    this.addOrReplace = this.addOrReplace.bind(this)
    this.build = this.build.bind(this)
  }

  /**
   * Returns a new builder seeded with a copy of `ctx`'s registrations and scopes. Instances
   * already created by `ctx` are not carried over, and neither is affected by later changes to
   * the other.
   * @public
   */
  public static from<TScopes extends string>(
    ctx: Context<TScopes>,
    options: { logger?: Logger } = {},
  ): ContextBuilder<TScopes> {
    return new ContextBuilder<TScopes>({
      ...options,
      // Bracket access reaches the protected registry without widening Context's public API.
      registry: ctx["registry"].clone(),
    })
  }

  /**
   * Makes this builder also accept refs in the given scopes and returns it, retyped to include
   * them. The builder is modified in place; use {@link ContextBuilder.clone} first to keep the
   * original scopes.
   * @public
   */
  public scope<TAddedScopes extends string>(
    ...scopes: TAddedScopes[]
  ): ContextBuilder<TScopes | TAddedScopes> {
    this.registry.addScopes(...scopes)
    return this as ContextBuilder<TScopes | TAddedScopes>
  }

  /** Alias of {@link ContextBuilder.scope}. */
  public addScope<TAddedScopes extends string>(
    ...scopes: TAddedScopes[]
  ): ContextBuilder<TScopes | TAddedScopes> {
    return this.scope(...scopes)
  }

  /**
   * Returns an independent copy of this builder with the same scopes and registered services.
   * @public
   */
  public clone(): ContextBuilder<TScopes> {
    const cloned = new ContextBuilder<TScopes>({ logger: this.logger })
    cloned.registry = this.registry.clone()
    return cloned
  }

  /**
   * Registers a service with the container. All overloads return `this` for chaining. Only refs
   * whose scope is in `TScopes` are accepted.
   *
   * - `add(factoryRef)` — registers a self-describing {@link FactoryServiceRef} whose bundled
   *   factory is called on first resolve. Its `deps`, if any, are checked by `build`.
   * - `add(ref, provider)` — registers with an explicit provider function that receives the
   *   built {@link Context}. The ref's `deps` are not checked, since the provider replaces the
   *   factory they describe.
   * - `add(ref, instance)` — registers a pre-built instance. The ref's `deps` are not checked.
   *
   * Throws {@link ServiceScopeError} if the ref's scope is not available on this builder,
   * {@link DependencyScopeError} if a bundled factory declares a dependency outside the ref's own
   * scope and the global scope, and {@link ServiceAlreadyRegisteredError} if the `serviceId` is
   * already registered.
   * @public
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
    provider: ServiceFactory<TService, TScopes>,
  ): this

  public add<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    serviceOrProvider?: TService | ServiceFactory<TService, TScopes>,
  ): this {
    this.registry.register(serviceRef, serviceOrProvider)

    return this
  }

  /**
   * Like `add` (same overloads), but replaces the service if it is already
   * registered instead of throwing. Only this ref is overridden: when it is a factory ref, its
   * declared deps are registered if missing but never replace existing registrations.
   * @public
   */
  public addOrReplace<TService extends object>(
    serviceRef: FactoryServiceRef<TService, TScopes>,
  ): this

  public addOrReplace<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    instance: TService,
  ): this

  public addOrReplace<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    provider: ServiceFactory<TService, TScopes>,
  ): this

  public addOrReplace<TService extends object>(
    serviceRef: ServiceRef<TService, TScopes>,
    serviceOrProvider?: TService | ServiceFactory<TService, TScopes>,
  ): this {
    this.registry.register(serviceRef, serviceOrProvider, { replace: true })

    return this
  }

  /**
   * Builds a new {@link Context} from the services registered so far. The context gets its own copy
   * of the registrations, so services added to the builder afterwards do not appear in it. The
   * builder can keep being used to build further contexts.
   *
   * Declared `deps` that are not registered but carry a bundled factory are registered
   * automatically, transitively, in the built context only. Throws
   * {@link MissingDependenciesError} if any declared `deps` remain unregistered (refs with no
   * factory). No services are constructed by this check.
   *
   * The returned context is cleaned up automatically on the process's `beforeExit` event unless
   * {@link Context.cleanup} ran first. Failures are logged to the builder's logger.
   * @public
   */
  public build(): Context<TScopes> {
    // Auto-registration happens on a copy so the builder itself is left untouched and a later
    // explicit `add` of the same dependency still works.
    const registry = this.registry.clone()
    registry.registerMissingDependencies()
    registry.assertDependenciesRegistered()

    const ctx = new Context<TScopes>({ registry })

    const logger = this.logger
    const entry = (): Promise<void> => ctx.cleanup().catch((error: unknown) => {
      logger.error(`Context cleanup on exit failed: ${error instanceof Error ? error.message : String(error)}`)
    })
    liveContexts.add(entry)
    ensureExitListener()
    ctx.on(ContextEvent.cleanup, () => void liveContexts.delete(entry))

    return ctx
  }
}

const liveContexts = new Set<() => Promise<void>>()
let exitListenerInstalled = false

interface ExitCapableProcess {
  on?: (event: "beforeExit", listener: () => void) => unknown
}

// A single shared listener avoids MaxListeners warnings. `beforeExit` allows async work, but it
// does not fire on `process.exit()` or fatal signals. No-op outside Node.
function ensureExitListener(): void {
  if (exitListenerInstalled) {
    return
  }
  const proc = (globalThis as { process?: ExitCapableProcess }).process
  if (typeof proc?.on !== "function") {
    return
  }
  exitListenerInstalled = true
  proc.on("beforeExit", () => {
    void Promise.all(Array.from(liveContexts, (cleanup) => cleanup()))
  })
}
