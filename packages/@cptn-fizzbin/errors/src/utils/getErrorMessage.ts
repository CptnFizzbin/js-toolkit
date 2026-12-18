/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { toErrorLike } from "./toErrorLike.ts"

/**
 * Extracts a human-readable message from an arbitrary thrown value,
 * normalizing non-error values (strings, objects, `undefined`, etc.) via
 * {@link toErrorLike} so callers never need to guard against non-`Error`
 * throws in a `catch` block.
 *
 * @public
 */
export function getErrorMessage(value: unknown): string {
  return toErrorLike(value).message
}
