import { VcrError } from "./vcrError.ts"

/**
 * Thrown when {@link Cassette.getNext} is called for a key whose recorded
 * values have all been consumed and the playback position is past the end.
 *
 * @public
 */
export class EndOfTapeError extends VcrError {
  constructor(key: string) {
    super(`No more cassette data for key: ${key}`)
    this.name = "EndOfTapeError"
  }
}
