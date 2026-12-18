/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
