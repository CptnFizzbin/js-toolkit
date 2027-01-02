import type { ErrorLike } from "#/types.ts"

import { isErrorLike } from "./isErrorLike.ts"
import { CYCLICAL_REFERENCE, stringifyUnknown } from "./stringifyUnknown.ts"

/**
 * Renders an {@link ErrorLike} as a single human-readable string, following
 * the `cause` chain and preferring `stack` over `name`/`message` when a
 * stack trace is available. Intended for logging and diagnostic output
 * rather than for parsing. A `cause` that refers back to an error already in
 * the chain is rendered as `[cyclical reference]`, and a cause that is not
 * error-like is rendered with its `toString()`, or as JSON when that only
 * yields `[object Object]`.
 *
 * @public
 */
export function stringifyError(error: ErrorLike): string {
  const parts = [stringifyHeadline(error)]
  const seen = new Set<unknown>([error])
  let cause = error.cause

  while (isErrorLike(cause)) {
    if (seen.has(cause)) {
      parts.push(`Caused by: ${CYCLICAL_REFERENCE}`)
      return parts.join("\n")
    }

    seen.add(cause)
    parts.push(`Caused by: ${stringifyHeadline(cause)}`)
    cause = cause.cause
  }

  if (cause !== undefined) {
    parts.push(`Caused by: ${stringifyUnknown(cause)}`)
  }

  return parts.join("\n")
}

function stringifyHeadline(error: ErrorLike): string {
  return error.stack ?? `${error.name}: ${error.message}`
}
