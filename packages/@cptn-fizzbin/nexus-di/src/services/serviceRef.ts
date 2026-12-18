/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Context } from "#/context/context.ts"

/** @public */
export const SCOPE_GLOBAL = "global"

/** @public */
export type GlobalScope = typeof SCOPE_GLOBAL

/**
 * The scope of services that live for the lifetime of the process, shared by every context.
 * @public
 */
export const SCOPE_SINGLETON = "singleton"

/** @public */
export type SingletonScope = typeof SCOPE_SINGLETON

/**
 * The scopes every {@link ContextBuilder} and {@link Context} has by default.
 * @public
 */
export type DefaultScopes = GlobalScope | SingletonScope

/**
 * The scopes a service in `TScope` may depend on. Scopes are layered
 * `singleton -> global -> custom`: a singleton may only depend on singletons, a global service on
 * global and singleton services, and a custom-scoped service on its own scope, global and
 * singleton services.
 * @public
 */
export type DependencyScopes<TScope extends string> =
  string extends TScope ? TScope
    : [TScope] extends [SingletonScope] ? SingletonScope
      : [TScope] extends [GlobalScope | SingletonScope] ? GlobalScope | SingletonScope
      : TScope | GlobalScope | SingletonScope

/**
 * The context passed to a service living in `TScope`. It can resolve the scopes in
 * {@link DependencyScopes}.
 * @public
 */
export type ScopedContext<TScope extends string = GlobalScope> = Context<DependencyScopes<TScope>>

/**
 * Releases the resources held by a service instance (closing connections, stopping timers, ...).
 * Declared on the ref and called by `Context.cleanup()` with the instance the context holds.
 * @public
 */
export type ServiceCleanup<TService extends object> = (service: TService) => Promise<void>

/**
 * A {@link ServiceCleanup} for any service.
 * @public
 */
export type AnyServiceCleanup = ServiceCleanup<any>

/** @public **/
export type ServiceFactory<TService extends object, TScope extends string = GlobalScope> =
  (ctx: ScopedContext<TScope>) => TService

/**
 * A {@link ServiceFactory} for any service in any scope. The form in which a {@link Context}
 * stores registered services.
 * @public
 */
export type AnyServiceFactory = ServiceFactory<any, any>

/**
 * A typed service token that identifies a service by a stable string ID.
 * @public
 */
export type BasicServiceRef<TService extends object, TScope extends string = GlobalScope> = {
  name: string
  serviceId?: string
  serviceScope?: TScope
  deps?: ServiceDeps<any>

  /**
   * Called by `Context.cleanup()` for the instance a context holds. Not allowed on
   * `"singleton"`-scope refs: singletons are shared by every context, so no single context may
   * clean them up.
   */
  cleanup?(service: TService): Promise<void>

  /** Type-only branding of the reference */
  readonly $__type: "serviceRef"

  /** Type-only marker so `TService` can be inferred from the ref */
  readonly $__serviceType?: TService
}

/**
 * A {@link BasicServiceRef} with its `serviceId` and `serviceScope` set. Returned by
 * `createServiceRef` when no `factory` is provided.
 * @public
 */
export type IdentifiedServiceRef<TService extends object, TScope extends string = GlobalScope> =
  & BasicServiceRef<TService, TScope>
  & { serviceId: string; serviceScope: TScope }

/**
 * Service deps of any scope, for constraints that must accept `ServiceDeps<TScope>` for every scope.
 * @public
 */
export type AnyServiceDeps = Record<string, ServiceRef<any, string>>

/**
 * The services a factory depends on, keyed by a name of the caller's choosing. A service in
 * `TScope` may depend on the scopes in {@link DependencyScopes}.
 * @public
 */
export type ServiceDeps<TScope extends string = GlobalScope> =
  Record<string, ServiceRef<any, DependencyScopes<TScope>>>

/**
 * A typed service token with a bundled factory. Returned by `createServiceRef` when a `factory`
 * argument is provided. Pass directly to `ContextBuilder.add` — no separate provider is needed.
 *
 * `deps` declares the services the factory resolves, so `ContextBuilder.build` can verify they are
 * all registered without constructing anything. `factory` always takes only the context; when the
 * ref was created with `deps`, it resolves them and passes them to the user-supplied factory.
 * @public
 */
export type FactoryServiceRef<TService extends object, TScope extends string = GlobalScope> =
  & BasicServiceRef<TService, TScope>
  & { factory: (ctx: ScopedContext<any>) => TService; deps?: ServiceDeps<any> }

/** @public */
export type ServiceRef<TService extends object, TScope extends string = GlobalScope> =
  | BasicServiceRef<TService, TScope>
  | FactoryServiceRef<TService, TScope>

/** @public */
export type UnwrapServiceRef<TRef extends ServiceRef<any, any>> =
  TRef extends ServiceRef<infer TService, infer _>
    ? TService
    : never

/** @public */
export type ServiceRefScope<TRef extends ServiceRef<any, any>> =
  TRef extends ServiceRef<infer _, infer TScope>
    ? TScope
    : never

/**
 * The resolved service instances for a {@link ServiceDeps} record, under the same keys.
 * @public
 */
export type ResolvedDeps<TDeps extends AnyServiceDeps> = {
  [K in keyof TDeps]: UnwrapServiceRef<TDeps[K]>
}

/**
 * A factory for a service that declares `deps`. Receives the resolved dependencies first and the
 * scoped context second.
 * @public
 */
export type DepsServiceFactory<
  TService extends object,
  TDeps extends AnyServiceDeps,
  TScope extends string = GlobalScope,
> = (deps: ResolvedDeps<TDeps>, ctx: ScopedContext<TScope>) => TService

/**
 * Maps each entry of `TDeps` to itself when a service in `TScope` may depend on it, or to a
 * descriptive message when it may not. Used to give a readable compile error that names the
 * offending dependency and both scopes.
 * @public
 */
export type ValidatedServiceDeps<TDeps extends AnyServiceDeps, TScope extends string> = {
  [K in keyof TDeps]: TDeps[K] extends ServiceRef<any, infer TDepScope>
    ? [TDepScope] extends [DependencyScopes<TScope>]
        ? TDeps[K]
        : `Dependency "${K & string}" has scope "${TDepScope}", but a "${TScope}" service can only depend on ${
          [TScope] extends [SingletonScope] ? `"${SingletonScope}"`
            : [TScope] extends [GlobalScope] ? `"${GlobalScope}" or "${SingletonScope}"`
              : `"${TScope}", "${GlobalScope}" or "${SingletonScope}"`
        } services`
    : TDeps[K]
}

/** @public */
export interface ServiceRefOptions<TService extends object, TScope extends string = GlobalScope> {
  id: string
  scope?: TScope
  factory?: ServiceFactory<TService, TScope>
  /** Called by `Context.cleanup()` with the instance the context holds. Not allowed on singletons. */
  cleanup?: ServiceCleanup<TService>
}

/**
 * Options for a ref with a bundled factory that declares the services it depends on. The factory
 * receives the resolved dependencies first and the context second, and `ContextBuilder.build`
 * verifies every dependency is registered.
 * @public
 */
export interface DepsServiceRefOptions<
  TService extends object,
  TScope extends string = GlobalScope,
  TDeps extends AnyServiceDeps = ServiceDeps<TScope>,
> {
  id: string
  scope?: TScope
  // Scope compatibility is checked by ValidatedServiceDeps rather than TDeps' constraint so the
  // compile error names the offending dependency instead of reporting a generic mismatch.
  deps: TDeps & ValidatedServiceDeps<TDeps, NoInfer<TScope>>
  factory: DepsServiceFactory<TService, TDeps, TScope>
  cleanup?: ServiceCleanup<TService>
}

// Overload order matters:
// - The deps overload must be last: when no overload matches, TypeScript may report only the last
//   overload's error, and this one carries ValidatedServiceDeps' readable message.
// - The earlier overloads declare `deps?: undefined` so a call with `deps` is rejected by a plain
//   type mismatch. Relying on the excess-property check instead lets TypeScript get far enough to
//   fix a destructured factory parameter to `ScopedContext`, breaking `({ db }) => ...`.
/**
 * Creates a typed service ref with a bundled factory. Can be passed directly to
 * `ContextBuilder.add`. The scope defaults to `"global"`.
 *
 * @public
 */
export function createServiceRef<TService extends object, TScope extends string = GlobalScope>(
  options: ServiceRefOptions<TService, TScope> & {
    factory: ServiceFactory<TService, TScope>
    deps?: undefined
  },
): IdentifiedServiceRef<TService, TScope> & FactoryServiceRef<TService, TScope>

/**
 * Creates a typed service ref that identifies a service by a stable string ID. Register it with
 * `ContextBuilder.add(ref, providerOrInstance)`. A bare string ID always creates a `"global"` ref;
 * use the options form to set a scope.
 *
 * @public
 */
export function createServiceRef<TService extends object, TScope extends string = GlobalScope>(
  idOrOptions:
    | ([TScope] extends [GlobalScope] ? string : never)
    | (ServiceRefOptions<TService, TScope> & { factory?: undefined; deps?: undefined }),
): IdentifiedServiceRef<TService, TScope>

/**
 * Creates a typed service ref with a bundled factory and its declared dependencies. The factory
 * receives the resolved `deps` and the context. `ContextBuilder.build` verifies every entry in
 * `deps` is registered without constructing any services. The scope defaults to `"global"`.
 *
 * @public
 */
export function createServiceRef<
  TService extends object,
  TScope extends string = GlobalScope,
  TDeps extends AnyServiceDeps = ServiceDeps<TScope>,
>(
  options: DepsServiceRefOptions<TService, TScope, TDeps>,
): IdentifiedServiceRef<TService, TScope> & FactoryServiceRef<TService, TScope>

/**
 * Creates a typed service ref with a bundled factory. Can be passed directly to
 * `ContextBuilder.add`. The ref is always `"global"`;
 * use the options form to set a scope.
 *
 * @deprecated Pass an options object instead: `createServiceRef({ id: serviceId, factory })`.
 * @public
 */
export function createServiceRef<TService extends object>(
  serviceId: string,
  factory: ServiceFactory<TService>,
): IdentifiedServiceRef<TService> & FactoryServiceRef<TService>

/** @public */
export function createServiceRef(
  ...args:
    | [string]
    | [string, AnyServiceFactory]
    | [ServiceRefOptions<any, any>]
    | [DepsServiceRefOptions<any, any, any>]
    | [string | ServiceRefOptions<any, any>]
): ServiceRef<any, any> {
  const options = normalizeOptions(args)

  const ref = {
    name: options.id,
    serviceId: options.id,
    serviceScope: options.scope ?? SCOPE_GLOBAL,
    ...(options.cleanup && { cleanup: options.cleanup }),
  } as BasicServiceRef<any, any>

  const { deps, factory } = options

  if (!factory) {
    return ref
  }

  if (!deps) {
    return { ...ref, factory } as FactoryServiceRef<any, any>
  }

  // Stored as a plain `(ctx) => service` factory so the builder, Context and TestContext can call
  // every factory the same way, regardless of whether it declares deps.
  return {
    ...ref,
    deps,
    factory: (ctx: Context<any>) => factory(resolveDeps(deps, ctx), ctx),
  } as FactoryServiceRef<any, any>
}

interface NormalizedServiceRefOptions {
  id: string
  scope?: string
  deps?: ServiceDeps<any>
  factory?: (...factoryArgs: any[]) => object
  cleanup?: AnyServiceCleanup
}

/**
 * Converts every supported `createServiceRef` call form into a single options object.
 */
function normalizeOptions(
  args:
    | [string]
    | [string, AnyServiceFactory]
    | [ServiceRefOptions<any, any>]
    | [DepsServiceRefOptions<any, any, any>]
    | [string | ServiceRefOptions<any, any>],
): NormalizedServiceRefOptions {
  if (args.length === 2) {
    const [id, factory] = args
    return { id, factory }
  }

  const [idOrOptions] = args
  return typeof idOrOptions === "string" ? { id: idOrOptions } : idOrOptions
}

function resolveDeps<TDeps extends AnyServiceDeps>(
  deps: TDeps,
  ctx: Context<any>,
): ResolvedDeps<TDeps> {
  return Object.fromEntries(
    Object.entries(deps).map(([key, ref]) => [key, ctx.resolve(ref)]),
  ) as ResolvedDeps<TDeps>
}

/**
 * Options for `createSingletonRef`. A singleton ref always has the `"singleton"` scope, so
 * there is no `scope` option. There is no `cleanup` option either: singletons are shared by every
 * context, so no single context may clean them up.
 * @public
 */
export interface SingletonRefOptions<TService extends object> {
  id: string
  factory: ServiceFactory<TService, SingletonScope>
  deps?: undefined
  cleanup?: undefined
}

/**
 * Options for `createSingletonRef` with declared dependencies. Singletons may only depend on
 * other singletons.
 * @public
 */
export interface DepsSingletonRefOptions<
  TService extends object,
  TDeps extends AnyServiceDeps = ServiceDeps<SingletonScope>,
> {
  id: string
  deps: TDeps & ValidatedServiceDeps<TDeps, SingletonScope>
  factory: DepsServiceFactory<TService, TDeps, SingletonScope>
  cleanup?: undefined
}

/**
 * Creates a ref in the `"singleton"` scope. The factory runs at most once per ref, on first
 * resolve, and the instance is cached in the ref itself, so it is shared by every context the ref
 * is registered in. A singleton may only depend on other singletons, and has no `cleanup` hook.
 *
 * @public
 */
export function createSingletonRef<TService extends object>(
  options: SingletonRefOptions<TService>,
): IdentifiedServiceRef<TService, SingletonScope> & FactoryServiceRef<TService, SingletonScope>

/**
 * Creates a singleton ref that declares its dependencies. The factory receives the resolved `deps`
 * and the context.
 *
 * @public
 */
export function createSingletonRef<
  TService extends object,
  TDeps extends AnyServiceDeps = ServiceDeps<SingletonScope>,
>(
  options: DepsSingletonRefOptions<TService, TDeps>,
): IdentifiedServiceRef<TService, SingletonScope> & FactoryServiceRef<TService, SingletonScope>

/** @public */
export function createSingletonRef(
  options: SingletonRefOptions<any> | DepsSingletonRefOptions<any, any>,
): ServiceRef<any, SingletonScope> {
  const { factory } = options
  let created = false
  let instance: object | undefined

  const cachedFactory = (...args: any[]): object => {
    if (!created) {
      instance = factory(...(args as [any, any]))
      created = true
    }
    return instance!
  }

  return createServiceRef<any, SingletonScope, any>({
    id: options.id,
    scope: SCOPE_SINGLETON,
    deps: options.deps,
    factory: cachedFactory,
  } as DepsServiceRefOptions<any, SingletonScope, any>)
}
