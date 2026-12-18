/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** @public */
export class ServiceNotFoundError extends Error {
  public readonly serviceId: string

  constructor(serviceId: string, options?: ErrorOptions) {
    super(
      `Service not found in context: ${serviceId}. `
      + "Did you forget to add it to the context builder?",
      options,
    )

    this.serviceId = serviceId
  }
}
