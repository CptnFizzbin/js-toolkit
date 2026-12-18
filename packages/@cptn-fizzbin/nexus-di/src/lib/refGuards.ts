/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type {
  FactoryServiceRef,
  IdentifiedServiceRef,
  ServiceRef,
  SingletonScope,
} from "#/services/serviceRef.ts"
import { SCOPE_SINGLETON } from "#/services/serviceRef.ts"
import { getServiceScope } from "#/services/serviceUtils.ts"

/**
 * Narrows a ref to one with a bundled `factory`, i.e. one that `ContextBuilder.add` accepts on its
 * own and a dynamic `Context` can resolve without registration.
 * @public
 */
export function isFactoryRef<TService extends object, TScope extends string>(
  ref: ServiceRef<TService, TScope>,
): ref is FactoryServiceRef<TService, TScope> {
  return "factory" in ref && typeof ref.factory === "function"
}

/**
 * Narrows a ref to one with an explicit `serviceId` string (as returned by `createServiceRef`),
 * rather than one identified only by its `name`.
 * @public
 */
export function isIdentifiedRef<TService extends object, TScope extends string>(
  ref: ServiceRef<TService, TScope>,
): ref is ServiceRef<TService, TScope> & IdentifiedServiceRef<TService, TScope> {
  return typeof ref.serviceId === "string"
}

/**
 * Narrows a ref to one that declares `deps`.
 * @public
 */
export function hasDeps<TService extends object, TScope extends string>(
  ref: ServiceRef<TService, TScope>,
): ref is ServiceRef<TService, TScope> & { deps: NonNullable<ServiceRef<TService, TScope>["deps"]> } {
  return ref.deps !== undefined
}

/**
 * Narrows a ref to the given scope. Refs without a `serviceScope` are global.
 * @public
 */
export function isRefInScope<TService extends object, TScope extends string, TTarget extends string>(
  ref: ServiceRef<TService, TScope>,
  scope: TTarget,
): ref is ServiceRef<TService, TScope & TTarget> {
  return getServiceScope(ref) === scope
}

/**
 * Narrows a ref to the `"singleton"` scope.
 * @public
 */
export function isSingletonRef<TService extends object, TScope extends string>(
  ref: ServiceRef<TService, TScope>,
): ref is ServiceRef<TService, TScope & SingletonScope> {
  return getServiceScope(ref) === SCOPE_SINGLETON
}
