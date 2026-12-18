/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { createBrowserHistory } from "./browserHistory.ts"
import { useManagerInstance } from "./dialogManager.tsx"

/**
 * The slice of the browser history that dialogs use to close on the browser's back button.
 * Dialogs use `window.history` unless an app supplies a router-backed implementation through
 * `DialogCtrlProvider`.
 *
 * @public
 */
export interface DialogHistory {
  /**
   * Pushes a new entry for the current location, carrying `state`. The entry must be in the
   * browser's history by the time this returns.
   *
   * @param state - the history state the new entry carries
   */
  push: (state: object) => void
  /** Steps back one entry, as the browser's back button does. */
  back: () => void
  /**
   * Registers `listener` to be called whenever history steps back a single entry, whether by the
   * browser's back button or by `back()`. Jumps of more than one entry are not reported.
   *
   * @param listener - called after each back navigation
   * @returns a function that unregisters `listener`
   */
  subscribeToBack: (listener: () => void) => () => void
}

// Shared so every dialog guards through one adapter, and so one guard stack, on `window.history`.
let browserHistory: DialogHistory | undefined

/**
 * The history the surrounding `DialogCtrlProvider` configures, or one on `window.history`.
 * `undefined` where there is no `window`.
 */
export const useDialogHistory = (): DialogHistory | undefined => {
  const configured = useManagerInstance().history
  if (configured) return configured
  if (typeof window === "undefined") return undefined
  return (browserHistory ??= createBrowserHistory())
}
