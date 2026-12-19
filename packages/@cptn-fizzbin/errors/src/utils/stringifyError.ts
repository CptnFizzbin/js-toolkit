import type { ErrorLike } from "#/types.ts"

import { isErrorLike } from "./isErrorLike.ts"

/**
 * Renders an {@link ErrorLike} as a single human-readable string, following
 * the `cause` chain and preferring `stack` over `name`/`message` when a
 * stack trace is available. Intended for logging and diagnostic output
 * rather than for parsing.
 *
 * @public
 */
export function stringifyError(error: ErrorLike): string {
  const parts = [error.stack ?? `${error.name}: ${error.message}`]

  if (isErrorLike(error.cause)) {
    parts.push(`Caused by: ${stringifyError(error.cause)}`)
  } else if (error.cause !== undefined) {
    parts.push(`Caused by: ${String(error.cause)}`)
  }

  return parts.join("\n")
}
