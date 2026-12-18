import type { JsonArray, JsonObject, JsonValue } from "../types.ts"
import { isJsonArray, isJsonObject } from "../types.ts"

/** @public */
export interface DeepMapData {
  key: string
  fullKey: string
  parent?: JsonObject | JsonArray
}

/**
 * Recursively walks a JSON value and produces a new value by applying `mapper`
 * to every node in pre-order. When `mapper` returns the same reference it
 * received, the function recurses into that node's children and returns a new
 * container with the mapped results. When `mapper` returns a different
 * reference, that value is used as-is and no further recursion occurs for that
 * branch.
 *
 * @public
 */
export const deepMap = (
  obj: JsonValue,
  mapper: (value: JsonValue, data: DeepMapData) => JsonValue,
  data?: DeepMapData,
): JsonValue => {
  const fullKey = data?.fullKey || ""

  const mapped = mapper(obj, {
    key: data?.key || "",
    fullKey,
    parent: data?.parent,
  })

  if (mapped !== obj) return mapped

  if (isJsonArray(obj)) {
    return obj.map((value, index) => {
      const key = index.toString()
      const childKey = fullKey ? `${fullKey}.${index}` : key
      return deepMap(value, mapper, { key, fullKey: childKey, parent: obj })
    })
  }

  if (isJsonObject(obj)) {
    const result: JsonObject = {}
    for (const key in obj) {
      const childKey = fullKey ? `${fullKey}.${key}` : key
      result[key] = deepMap(obj[key], mapper, { key, fullKey: childKey, parent: obj })
    }
    return result
  }

  return mapped
}
