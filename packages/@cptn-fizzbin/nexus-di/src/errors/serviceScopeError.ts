/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** @public */
export class ServiceScopeError extends Error {
  public readonly serviceId: string
  public readonly serviceScope: string
  public readonly allowedScopes: string[]

  constructor(serviceId: string, serviceScope: string, allowedScopes: Iterable<string>) {
    const allowed = Array.from(allowedScopes)

    super(
      `Service ${serviceId} has scope "${serviceScope}", which is not available in this context. `
      + `Available scopes: ${allowed.join(", ")}.`,
    )

    this.serviceId = serviceId
    this.serviceScope = serviceScope
    this.allowedScopes = allowed
  }
}
