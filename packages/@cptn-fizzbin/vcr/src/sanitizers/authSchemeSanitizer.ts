import { REDACTED } from "#/lib/redacted.ts"
import type { SanitizerFactory } from "#/lib/sanitizer.ts"

/**
 * Redacts the credential portion of `Bearer ...` / `Basic ...` strings.
 *
 * @public
 */
export const authSchemeSanitizer: SanitizerFactory = {
  create: () => ({
    sanitize: (value) => {
      if (typeof value !== "string") return value
      return value.replace(/\b(Bearer|Basic)\s+[\w\-.~+/]+=*/gi, `$1 ${REDACTED}`)
    },
  }),
}
