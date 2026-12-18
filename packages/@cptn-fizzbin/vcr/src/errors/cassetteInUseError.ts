import { VcrError } from "./vcrError.ts"

/**
 * Thrown when an operation attempts to load or assign a cassette that is
 * already in use by an active VCR session.
 *
 * @public
 */
export class CassetteInUseError extends VcrError {
  constructor(message?: string) {
    super("Cassette in use" + (message ? `: ${message}` : ""))
    this.name = "CassetteInUseError"
  }
}
