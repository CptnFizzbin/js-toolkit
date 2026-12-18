import type { JsonArray, JsonObject, JsonValue } from "../types.ts"
import { isJsonArray, isJsonObject } from "../types.ts"

/** @public */
export interface DeepForEachData {
  key: string
  fullKey: string
  parent?: JsonObject | JsonArray
}

/** @public */
export const deepForEach = (
  obj: JsonValue,
  callback: (value: JsonValue, data: DeepForEachData) => void,
  data?: DeepForEachData,
) => {
  const fullKey = data?.fullKey || ""

  callback(obj, {
    key: data?.key || "",
    fullKey: data?.fullKey || "",
    parent: data?.parent,
  })

  if (isJsonArray(obj)) {
    obj.forEach((value, index) => {
      const key = index.toString()
      const childKey = fullKey ? `${fullKey}.${index}` : key
      deepForEach(value, callback, {
        key: key,
        fullKey: childKey,
        parent: obj,
      })
    })
  } else if (isJsonObject(obj)) {
    for (const key in obj) {
      const childKey = fullKey ? `${fullKey}.${key}` : key
      deepForEach(obj[key], callback, {
        key: key,
        fullKey: childKey,
        parent: obj,
      })
    }
  }
}
