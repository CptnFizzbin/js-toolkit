/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useEffect, useState } from "react"

import { DialogCtrl } from "./dialogCtrl.ts"
import { useManagerInstance } from "./dialogManager.tsx"

/**
 * Creates a controller that stays the same across renders. When the component using it unmounts,
 * a dialog left open stops counting as open.
 *
 * @returns a controller for one dialog
 *
 * @public
 */
export function useDialogCtrl<TReturn>(): DialogCtrl<TReturn> {
  const manager = useManagerInstance()
  const [ctrl] = useState(() => new DialogCtrl<TReturn>(manager))
  useEffect(() => () => ctrl.dispose(), [ctrl])
  return ctrl
}
