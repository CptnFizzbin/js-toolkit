/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ErrorLike } from "../types.ts"
import { isErrorLike } from "./isErrorLike.ts"

/**
 * Normalizes an arbitrary thrown value into an {@link ErrorLike}. Values that
 * already satisfy {@link isErrorLike} are returned as-is; everything else
 * (strings, numbers, plain objects, `undefined`, etc.) is wrapped so that
 * downstream error handling can rely on a consistent shape regardless of
 * what was actually thrown.
 *
 * @public
 */
export function toErrorLike(value: unknown): ErrorLike {
  if (isErrorLike(value)) {
    return value
  }

  if (typeof value === "string") {
    return { name: "Error", message: value }
  }

  return { name: "UnknownError", message: safeStringifyUnknown(value) }
}

function safeStringifyUnknown(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}
