/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { DialogCtrl } from "./dialogCtrl.ts"

/**
 * Props shared by all controlled dialog components.
 * Extend this instead of declaring your own `ctrl` and `onClose` props.
 *
 * @example
 * ```tsx
 * interface ConfirmDialogProps extends ControlledDialogProps<boolean> {
 *   title?: ReactNode
 *   body: ReactNode
 * }
 * ```
 *
 * @public
 */
export interface ControlledDialogProps<TReturn = void> {
  ctrl: DialogCtrl<TReturn>
  /**
   * Override the default close-on-backdrop / escape behaviour.
   * - Omit (or `undefined`) — `ctrl.close()` is called (default).
   * - `false` — backdrop / escape key do not close the dialog.
   * - Function — called instead of `ctrl.close()`; useful when you want to
   *   close with a specific value or run side-effects before closing.
   */
  onClose?: false | ((value?: TReturn) => void)
}
