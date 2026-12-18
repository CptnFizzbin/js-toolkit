/** @public */
export type JsonValue = string | number | boolean | null | undefined | JsonArray | JsonObject

/** @public */
export type JsonObject = { [key: string]: JsonValue }

/** @public */
export const isJsonObject = (obj: JsonValue): obj is JsonObject => {
  return obj !== null && typeof obj === "object" && !Array.isArray(obj)
}

/** @public */
export type JsonArray = JsonValue[]

/** @public */
export const isJsonArray = (obj: JsonValue): obj is JsonArray => {
  return obj !== null && Array.isArray(obj)
}
