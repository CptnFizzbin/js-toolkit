import type { AnyDialogCtrl } from "./dialogCtrl.ts"
import { useIsDialogOpen } from "./useIsDialogOpen.ts"

/**
 * Reactive `{ open, onClose }` for spreading onto a modal component that takes those props.
 * Back-button handling belongs to the modal component (see `useCloseOnBrowserBack`).
 * Override `onClose` after the spread for a non-default close value.
 *
 * @param ctrl - the dialog's controller
 * @returns the dialog's current `open` state and an `onClose` that closes it with no result
 *
 * @public
 */
export function useDialogProps(ctrl: AnyDialogCtrl): { open: boolean; onClose: () => void } {
  const open = useIsDialogOpen(ctrl)
  return { open, onClose: () => ctrl.close() }
}
