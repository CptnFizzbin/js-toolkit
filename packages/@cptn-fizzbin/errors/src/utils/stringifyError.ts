import type { ErrorLike } from "#/types.ts"

import { isErrorLike } from "./isErrorLike.ts"

/**
 * Renders an {@link ErrorLike} as a single human-readable string, following
 * the `cause` chain and preferring `stack` over `name`/`message` when a
 * stack trace is available. Intended for logging and diagnostic output
 * rather than for parsing. A `cause` that refers back to an error already in
 * the chain is rendered as `[cyclical reference]`.
 *
 * @public
 */
export function stringifyError(error: ErrorLike): string {
  const parts = [stringifyHeadline(error)]
  const seen = new Set<unknown>([error])
  let cause = error.cause

  while (isErrorLike(cause)) {
    if (seen.has(cause)) {
      parts.push("Caused by: [cyclical reference]")
      return parts.join("\n")
    }

    seen.add(cause)
    parts.push(`Caused by: ${stringifyHeadline(cause)}`)
    cause = cause.cause
  }

  if (cause !== undefined) {
    // eslint-disable-next-line typescript/no-base-to-string -- a cause can be any value; this is best-effort text for logs
    parts.push(`Caused by: ${String(cause)}`)
  }

  return parts.join("\n")
}

function stringifyHeadline(error: ErrorLike): string {
  return error.stack ?? `${error.name}: ${error.message}`
}
