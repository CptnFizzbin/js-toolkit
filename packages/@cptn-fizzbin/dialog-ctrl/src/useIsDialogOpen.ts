/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useSyncExternalStore } from "react"

import type { AnyDialogCtrl } from "./dialogCtrl.ts"

/**
 * Reactive read of whether `ctrl`'s dialog is open; re-renders the caller when it opens or closes.
 *
 * @param ctrl - the dialog's controller
 * @returns `true` while the dialog is open
 *
 * @public
 */
export function useIsDialogOpen(ctrl: AnyDialogCtrl): boolean {
  return useSyncExternalStore(ctrl.store.subscribe, () => ctrl.store.getState().open)
}
