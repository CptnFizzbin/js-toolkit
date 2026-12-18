/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
