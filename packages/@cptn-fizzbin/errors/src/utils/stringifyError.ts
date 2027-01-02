import type { ErrorLike } from "#/types.ts"

import { isErrorLike } from "./isErrorLike.ts"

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
 * @public
 */
export function stringifyError(error: ErrorLike, options: StringifyErrorOptions = {}): string {
  const { includeStack = true, includeCauses = true } = options

  const summary = `${error.name}: ${error.message}`
  const parts = [includeStack ? (error.stack ?? summary) : summary]

  if (includeCauses) {
    if (isErrorLike(error.cause)) {
      parts.push(`Caused by: ${stringifyError(error.cause, options)}`)
    } else if (error.cause !== undefined) {
      // eslint-disable-next-line typescript/no-base-to-string -- a cause can be any value; this is best-effort text for logs
      parts.push(`Caused by: ${String(error.cause)}`)
    }
  }

  return parts.join("\n")
}
