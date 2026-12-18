/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** Thrown by `DialogCtrl.open()` when the dialog is already open. @public */
export class DialogAlreadyOpenError extends Error {
  constructor() {
    super("DialogCtrl.open() was called while the dialog is already open")
    this.name = "DialogAlreadyOpenError"
  }
}
