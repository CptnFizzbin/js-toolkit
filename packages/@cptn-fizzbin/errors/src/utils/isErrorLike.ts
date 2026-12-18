/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ErrorLike } from "../types.ts"

/**
 * Checks whether a value structurally matches {@link ErrorLike} — i.e. it has
 * string `name` and `message` properties. Native `Error` instances satisfy
 * this check, as do plain objects shaped like errors (e.g. deserialized from
 * JSON or received across a worker/IPC boundary).
 *
 * @public
 */
export function isErrorLike(value: unknown): value is ErrorLike {
  if (typeof value !== "object" || value === null) {
    return false
  }

  const candidate = value as Record<string, unknown>
  return typeof candidate.name === "string" && typeof candidate.message === "string"
}
