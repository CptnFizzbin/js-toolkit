import type { ErrorLike } from "#/types.ts"

import { isErrorLike } from "./isErrorLike.ts"
import { CYCLICAL_REFERENCE, stringifyUnknown } from "./stringifyUnknown.ts"

/** @public */
export interface StringifyErrorOptions {
  /**
   * Render each error's `stack` when it has one, instead of `name: message`.
   *
   * @defaultValue `true`
   */
  includeStack?: boolean
  /**
   * Append a `Caused by: …` line for each entry in the `cause` chain.
   *
   * @defaultValue `true`
   */
  includeCauses?: boolean
}

/**
 * Renders an {@link ErrorLike} as a single human-readable string. By default
 * it follows the `cause` chain and prefers `stack` over `name`/`message` when
 * a stack trace is available; use `options` to turn either off. Intended for
 * logging and diagnostic output rather than for parsing.
 *
 * A `cause` that refers back to an error already in the chain is rendered as
 * `[cyclical reference]`, and a cause that is not error-like is rendered with
 * its `toString()`, or as JSON when that only yields `[object Object]`.
 *
 * @public
 */
export function stringifyError(error: ErrorLike, options: StringifyErrorOptions = {}): string {
  const { includeStack = true, includeCauses = true } = options

  const parts = [stringifyHeadline(error, includeStack)]
  if (!includeCauses) {
    return parts.join("\n")
  }

  const seen = new Set<unknown>([error])
  let cause = error.cause

  while (isErrorLike(cause)) {
    if (seen.has(cause)) {
      parts.push(`Caused by: ${CYCLICAL_REFERENCE}`)
      return parts.join("\n")
    }

    seen.add(cause)
    parts.push(`Caused by: ${stringifyHeadline(cause, includeStack)}`)
    cause = cause.cause
  }

  if (cause !== undefined) {
    parts.push(`Caused by: ${stringifyUnknown(cause)}`)
  }

  return parts.join("\n")
}

function stringifyHeadline(error: ErrorLike, includeStack: boolean): string {
  const summary = `${error.name}: ${error.message}`
  return includeStack ? (error.stack ?? summary) : summary
}
