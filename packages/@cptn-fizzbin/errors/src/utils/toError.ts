/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { isError } from "./isError.ts"
import { toErrorLike } from "./toErrorLike.ts"

/**
 * Normalizes an arbitrary thrown value into a native `Error` instance.
 * `Error` instances are returned unchanged; everything else is converted
 * via {@link toErrorLike} and wrapped in a new `Error` with its `name` and
 * `cause` preserved, so callers can rethrow or pass the result to APIs that
 * require a real `Error`.
 *
 * @public
 */
export function toError(value: unknown): Error {
  if (isError(value)) {
    return value
  }

  const errorLike = toErrorLike(value)
  const error = new Error(errorLike.message, { cause: errorLike.cause })
  error.name = errorLike.name
  return error
}
