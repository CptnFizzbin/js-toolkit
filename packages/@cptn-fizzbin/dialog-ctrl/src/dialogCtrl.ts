/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { DialogAlreadyOpenError } from "./dialogAlreadyOpenError.ts"
import type { DialogManager } from "./dialogManager.tsx"
import { getFallbackManager } from "./dialogManager.tsx"
import { DialogOpenStore } from "./dialogOpenStore.ts"

/**
 * Controls the lifecycle of a single dialog. Created locally via `useDialogCtrl()`
 * (or internally by `useDialog()`) and handed to the dialog component, which reads its open
 * state with `useIsDialogOpen(ctrl)` or `useDialogProps(ctrl)`.
 *
 * @public
 */
export class DialogCtrl<TReturn> {
  /** Reactive store tracking whether the dialog is currently open. */
  readonly store = new DialogOpenStore()

  private promise: Promise<TReturn | undefined>
  private resolve: (value: TReturn | undefined) => void
  private savedValue: TReturn | undefined = undefined

  /**
   * @param manager - the manager this dialog reports opening and closing to; defaults to the shared
   *   one used outside a `DialogCtrlProvider`
   */
  constructor(private readonly manager: DialogManager = getFallbackManager()) {
    const { promise, resolve } = Promise.withResolvers<TReturn | undefined>()
    this.promise = promise
    this.resolve = resolve
  }

  /**
   * Open the dialog. Resets the result promise and transitions `store.open` to `true`.
   * Returns a promise that resolves when the dialog is closed.
   *
   * @throws DialogAlreadyOpenError if the dialog is already open. The call is ignored: the open
   *   dialog and its pending result are left as they were.
   */
  open(): Promise<TReturn | undefined> {
    if (this.store.getState().open) {
      throw new DialogAlreadyOpenError()
    }
    const { promise, resolve } = Promise.withResolvers<TReturn | undefined>()
    this.promise = promise
    this.resolve = resolve
    this.savedValue = undefined
    this.manager.reportOpened()
    this.store.setOpen(true)
    return this.promise
  }

  /**
   * Save a return value without closing the dialog. Call before `close()` to
   * stage a result, then call `close()` to resolve it.
   */
  save(value: TReturn): void {
    this.savedValue = value
  }

  /**
   * Close the dialog. Resolves the result promise with any staged or explicit
   * value and sets `store.open` to `false` to trigger the exit animation.
   *
   * Safe to call multiple times — the promise resolves only once.
   */
  close(value?: TReturn): void {
    if (value !== undefined) {
      this.savedValue = value
    }
    this.resolve(this.savedValue)
    if (this.store.getState().open) {
      this.manager.reportClosed()
    }
    this.store.setOpen(false)
  }

  /** Resolves when the dialog is closed. */
  result(): Promise<TReturn | undefined> {
    return this.promise
  }

  /**
   * Stop counting the dialog as open, without resolving the result promise: the manager's open
   * count drops and `onDialogClosed` fires. Call from an unmount cleanup so a dialog torn down
   * without an explicit `close()` (e.g. its page unmounts from navigating away) doesn't stay
   * counted as "open".
   */
  dispose(): void {
    if (this.store.getState().open) {
      this.manager.reportClosed()
    }
  }
}

/** @public */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- intentionally matches any controller
export type AnyDialogCtrl = DialogCtrl<any>
