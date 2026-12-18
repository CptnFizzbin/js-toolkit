/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
