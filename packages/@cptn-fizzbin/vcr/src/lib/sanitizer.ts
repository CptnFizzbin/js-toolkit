/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonObject, JsonValue } from "@cptn-fizzbin/json"
import { isJsonArray, isJsonObject } from "@cptn-fizzbin/json"

/**
 * Context passed to {@link Sanitizer.sanitize}.
 *
 * @public
 */
export interface SanitizerContext {
  /** Path of the value being sanitized (object keys and array indexes), `[]` for the root. */
  path: string[]

  /**
   * Runs this sanitizer over `value` as if it were located at `options.path`
   * (defaults to the current path) and returns the result. Useful for
   * sanitizing data embedded in another representation, e.g.
   * `JSON.parse`, then `subValue`, then `JSON.stringify`.
   */
  subValue: (value: JsonValue, options?: { path?: string[] }) => JsonValue
}

/**
 * Pluggable sanitizer applied to recorded values. `sanitize` is invoked for
 * every node of the value, starting at the root. When it returns an array
 * or object, sanitization continues into the children of the returned value.
 *
 * @public
 */
export interface Sanitizer {
  sanitize: (value: JsonValue, context: SanitizerContext) => JsonValue
}

/**
 * Standard shape for configurable sanitizers: `create` builds a
 * {@link Sanitizer} from optional, factory-specific options.
 *
 * @public
 */
export interface SanitizerFactory<TOptions = void> {
  create: (options?: TOptions) => Sanitizer
}

/**
 * Applies `sanitizers` in order over the whole of `value`, returning the
 * sanitized value. The input is not mutated by the traversal.
 *
 * @public
 */
export const sanitizeValue = <TData>(value: TData, sanitizers: readonly Sanitizer[]): TData => {
  if (sanitizers.length === 0) return value
  return walk(sanitizers, value as JsonValue, []) as TData
}

// Each node passes through every sanitizer in order; `subValue` re-enters the
// full chain so embedded data is sanitized by all sanitizers.
const walk = (sanitizers: readonly Sanitizer[], value: JsonValue, path: string[]): JsonValue => {
  let result = value
  for (const sanitizer of sanitizers) {
    result = sanitizer.sanitize(result, {
      path,
      subValue: (subValue, options) => walk(sanitizers, subValue, options?.path ?? path),
    })
  }

  if (isJsonArray(result)) {
    return result.map((item, index) => walk(sanitizers, item, [...path, String(index)]))
  }

  if (isJsonObject(result)) {
    const out: JsonObject = {}
    for (const [key, item] of Object.entries(result)) {
      out[key] = walk(sanitizers, item, [...path, key])
    }
    return out
  }

  return result
}
