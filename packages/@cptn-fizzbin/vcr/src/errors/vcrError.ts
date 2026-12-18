/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Base class for all errors thrown by the VCR library.
 *
 * @public
 */
export class VcrError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "VcrError"
  }
}

/**
 * Returns `true` when `error` is an instance of {@link VcrError} or any of its
 * subclasses, narrowing the type accordingly.
 *
 * @public
 */
export function isVcrError(error: unknown): error is VcrError {
  return error instanceof VcrError
}
