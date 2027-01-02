export const CYCLICAL_REFERENCE = "[cyclical reference]"

const DEFAULT_OBJECT_STRING = "[object Object]"

/**
 * Renders any value as text using its `toString()`. Arrays, and objects whose
 * `toString()` is missing, throws or only yields `[object Object]`, are
 * rendered as JSON instead, with references back to a containing object
 * replaced by {@link CYCLICAL_REFERENCE}.
 */
export function stringifyUnknown(value: unknown): string {
  // Array's toString() drops the structure of nested values, so arrays always use JSON.
  const text = Array.isArray(value) ? DEFAULT_OBJECT_STRING : tryToString(value)
  return text === DEFAULT_OBJECT_STRING ? tryToJson(value) : text
}

function tryToString(value: unknown): string {
  try {
    return String(value)
  } catch {
    return DEFAULT_OBJECT_STRING
  }
}

function tryToJson(value: unknown): string {
  try {
    return JSON.stringify(value, createCycleReplacer()) ?? DEFAULT_OBJECT_STRING
  } catch {
    return DEFAULT_OBJECT_STRING
  }
}

function createCycleReplacer() {
  // Tracks only the containing objects, so a value repeated in sibling positions is not a cycle.
  const ancestors: unknown[] = []

  return function (this: unknown, _key: string, value: unknown): unknown {
    if (typeof value !== "object" || value === null) {
      return value
    }

    while (ancestors.length > 0 && ancestors.at(-1) !== this) {
      ancestors.pop()
    }

    if (ancestors.includes(value)) {
      return CYCLICAL_REFERENCE
    }

    ancestors.push(value)
    return value
  }
}
