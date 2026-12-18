import type { Sanitizer } from "#/lib/sanitizer.ts"

import { authSchemeSanitizer } from "./authSchemeSanitizer.ts"
import { embeddedJsonSanitizer } from "./embeddedJsonSanitizer.ts"
import { sensitiveKeySanitizer } from "./sensitiveKeySanitizer.ts"

/**
 * Sanitizers that redact common secrets: sensitive property names
 * (password, token, apiKey, ...), auth-scheme strings, and the same inside
 * JSON embedded in strings.
 *
 * @public
 */
export const defaultSanitizers: readonly Sanitizer[] = [
  embeddedJsonSanitizer.create(),
  sensitiveKeySanitizer.create(),
  authSchemeSanitizer.create(),
]
