/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonObject } from "@cptn-fizzbin/json"
import { isJsonObject } from "@cptn-fizzbin/json"

import { REDACTED } from "#/lib/redacted.ts"
import type { SanitizerFactory } from "#/lib/sanitizer.ts"

/**
 * Property names to redact. A string matches a key exactly
 * (case-insensitively); a RegExp is tested against the key.
 *
 * @public
 */
export const defaultSensitiveKeyPatterns: readonly (string | RegExp)[] = [
  /pass(word|wd|phrase)?$/i,
  /secret/i,
  /token/i,
  /api[-_]?key/i,
  /auth(orization)?$/i,
  /credential/i,
  /private[-_]?key/i,
  /cookie/i,
  /session[-_]?id/i,
]

/** @public */
export interface SensitiveKeySanitizerOptions {
  /** Keys to redact; strings match exactly (case-insensitive), RegExps are tested. Defaults to {@link defaultSensitiveKeyPatterns}. */
  patterns?: readonly (string | RegExp)[]

  /**
   * Computes the replacement for a sensitive string value (e.g. to keep a
   * hash or the length). Non-string values are always replaced with
   * {@link REDACTED}. Defaults to returning {@link REDACTED}.
   */
  redact?: (key: string, value: string) => string
}

/**
 * Creates a sanitizer that replaces the value of any object property whose
 * key matches one of `patterns` with {@link REDACTED}. `null` and `undefined`
 * values are left alone.
 *
 * @public
 */
export const sensitiveKeySanitizer: SanitizerFactory<SensitiveKeySanitizerOptions> = {
  create: ({ patterns = defaultSensitiveKeyPatterns, redact = () => REDACTED } = {}) => {
    const matches = (key: string) => patterns.some((pattern) => {
      return typeof pattern === "string"
        ? pattern.toLowerCase() === key.toLowerCase()
        : pattern.test(key)
    })

    return {
      sanitize: (value) => {
        if (!isJsonObject(value)) return value

        const out: JsonObject = {}
        for (const [key, item] of Object.entries(value)) {
          if (item === null || item === undefined || !matches(key)) {
            out[key] = item
          } else {
            out[key] = typeof item === "string" ? redact(key, item) : REDACTED
          }
        }
        return out
      },
    }
  },
}
