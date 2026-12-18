import { VcrError } from "./vcrError.ts"

/**
 * Thrown when {@link Cassette.getNext} is called for a key that has no
 * recorded values in the loaded cassette.
 *
 * @public
 */
export class NoTrackError extends VcrError {
  constructor(key: string) {
    super(`No cassette data for key: ${key}`)
    this.name = "NoTrackError"
  }
}
