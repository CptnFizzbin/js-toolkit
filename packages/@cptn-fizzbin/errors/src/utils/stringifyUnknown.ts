export const CYCLICAL_REFERENCE = "[cyclical reference]"

/**
 * Renders any value as text. Strings are returned as-is and everything else as
 * JSON, with references back to a containing object replaced by
 * {@link CYCLICAL_REFERENCE}. Values JSON cannot represent use `String()`.
 */
export function stringifyUnknown(value: unknown): string {
  if (typeof value === "string") {
    return value
  }

  try {
    return JSON.stringify(value, createCycleReplacer()) ?? String(value)
  } catch {
    return String(value)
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
