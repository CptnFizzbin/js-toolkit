/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Thrown when a singleton-scope ref declares a `cleanup` hook. Singletons are shared by every
 * context, so no single context may clean them up.
 * @public
 */
export class SingletonCleanupError extends Error {
  public readonly serviceId: string

  constructor(serviceId: string) {
    super(
      `Singleton service ${serviceId} declares a cleanup hook, which is not allowed: `
      + "singletons are shared by every context, so no context may clean them up.",
    )

    this.serviceId = serviceId
  }
}
