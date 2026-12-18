/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** History state an open dialog's back-button guard entry carries. @public */
export const dialogBackGuardState = { dialogBackGuard: true }

/**
 * Whether a history entry's `state` marks it as the entry an open dialog pushed to catch the
 * browser's back button, rather than a real navigation.
 *
 * @param state - the history entry's state object
 * @returns `true` for a dialog's back-button guard entry
 *
 * @public
 */
export const isDialogBackGuardState = (state: object): boolean => {
  return "dialogBackGuard" in state && state.dialogBackGuard === true
}
