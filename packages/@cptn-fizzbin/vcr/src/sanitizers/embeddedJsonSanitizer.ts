import type { JsonValue } from "@cptn-fizzbin/json"

import type { SanitizerFactory } from "#/lib/sanitizer.ts"

/**
 * Sanitizes JSON documents embedded in strings (e.g. request/response bodies)
 * by parsing, sanitizing via `subValue`, and re-serializing. Strings that are
 * not JSON objects or arrays are left unchanged.
 *
 * @public
 */
export const embeddedJsonSanitizer: SanitizerFactory = {
  create: () => ({
    sanitize: (value, { subValue }) => {
      if (typeof value !== "string") return value

      const trimmed = value.trim()
      if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return value

      let parsed: JsonValue
      try {
        parsed = JSON.parse(trimmed) as JsonValue
      } catch {
        return value
      }

      return JSON.stringify(subValue(parsed))
    },
  }),
}
