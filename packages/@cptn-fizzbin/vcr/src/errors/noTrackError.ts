/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
