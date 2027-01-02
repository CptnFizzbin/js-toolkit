import type { ErrorLike } from "#/types.ts"

import { isErrorLike } from "./isErrorLike.ts"
import { stringifyUnknown } from "./stringifyUnknown.ts"

/**
 * Normalizes an arbitrary thrown value into an {@link ErrorLike}. Values that
 * already satisfy {@link isErrorLike} are returned as-is; everything else
 * (strings, numbers, plain objects, `undefined`, etc.) is wrapped so that
 * downstream error handling can rely on a consistent shape regardless of
 * what was actually thrown. A wrapped object's message is its `toString()`, or
 * JSON when that only yields `[object Object]`, with circular references
 * rendered as `[cyclical reference]`.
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

  return { name: "UnknownError", message: stringifyUnknown(value) }
}
