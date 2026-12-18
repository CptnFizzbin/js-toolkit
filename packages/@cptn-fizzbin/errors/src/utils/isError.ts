/**
 * Checks whether a value is a native `Error` instance (including subclasses
 * such as `TypeError`, `RangeError`, or custom error classes).
 *
 * @public
 */
export function isError(value: unknown): value is Error {
  return value instanceof Error
}
