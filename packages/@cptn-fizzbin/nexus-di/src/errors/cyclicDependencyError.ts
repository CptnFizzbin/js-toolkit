/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** @public */
export class CyclicDependencyError extends Error {
  constructor(serviceId: string, chain: Set<string>) {
    super(
      `Circular dependency detected while resolving service: ${serviceId}. `
      + "Dependency chain: " + [...chain, serviceId].join(" -> ") + ". ",
    )
  }
}
