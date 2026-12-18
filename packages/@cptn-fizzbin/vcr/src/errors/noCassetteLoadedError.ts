/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
