import { VcrError } from "./vcrError.ts"

/**
 * Thrown when a VCR operation is attempted but no cassette has been loaded
 * into the active session.
 *
 * @public
 */
export class NoCassetteLoadedError extends VcrError {
  constructor(message?: string) {
    super("No cassette loaded" + (message ? `: ${message}` : ""))
    this.name = "NoCassetteLoadedError"
  }
}
