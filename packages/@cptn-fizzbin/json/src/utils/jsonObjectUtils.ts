import type { JsonObject, JsonValue } from "../types.ts"

/** @public */
export const JsonObjectUtils = {
  /** Reads a nested value by dot-separated path; returns undefined if any segment is missing. */
  dotNotation: (data: JsonObject, path: string): JsonValue | undefined => {
    let cur: JsonValue | undefined = data
    for (const key of path.split(".")) {
      if (cur === null || typeof cur !== "object") return undefined
      cur = (cur as Record<string, JsonValue>)[key]
    }
    return cur
  },
}
