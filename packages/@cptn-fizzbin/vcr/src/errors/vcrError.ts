/**
 * Base class for all errors thrown by the VCR library.
 *
 * @public
 */
export class VcrError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "VcrError"
  }
}

/**
 * Returns `true` when `error` is an instance of {@link VcrError} or any of its
 * subclasses, narrowing the type accordingly.
 *
 * @public
 */
export function isVcrError(error: unknown): error is VcrError {
  return error instanceof VcrError
}
