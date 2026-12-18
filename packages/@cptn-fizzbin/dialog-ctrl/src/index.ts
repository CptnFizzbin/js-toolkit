/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export type { ControlledDialogProps } from "./controlledDialogProps.ts"
export { dialogBackGuardState, isDialogBackGuardState } from "./dialogBackGuard.ts"
export type { AnyDialogCtrl } from "./dialogCtrl.ts"
export { DialogAlreadyOpenError } from "./dialogAlreadyOpenError.ts"
export { DialogCtrl } from "./dialogCtrl.ts"
export type { DialogHistory } from "./dialogHistory.tsx"
export type { DialogCtrlConfig, DialogManagerHandle } from "./dialogManager.tsx"
export { DialogCtrlProvider, DialogManager, useDialogManager, useIsAnyDialogOpen, useOpenDialogCount } from "./dialogManager.tsx"
export { useCloseOnBrowserBack } from "./useCloseOnBrowserBack.ts"
export { useDialog } from "./useDialog.tsx"
export { useDialogCtrl } from "./useDialogCtrl.ts"
export { useDialogProps } from "./useDialogProps.ts"
export { useIsDialogOpen } from "./useIsDialogOpen.ts"
