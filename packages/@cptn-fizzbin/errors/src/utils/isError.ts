/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Checks whether a value is a native `Error` instance (including subclasses
 * such as `TypeError`, `RangeError`, or custom error classes).
 *
 * @public
 */
export function isError(value: unknown): value is Error {
  return value instanceof Error
}
