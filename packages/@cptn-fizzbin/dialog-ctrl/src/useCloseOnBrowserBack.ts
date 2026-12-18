/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useEffect, useRef } from "react"

import { dialogBackGuardState } from "./dialogBackGuard.ts"
import type { DialogHistory } from "./dialogHistory.tsx"
import { useDialogHistory } from "./dialogHistory.tsx"

/** One back-button guard entry on history, owned by at most one open dialog. */
interface GuardEntry {
  /** Closes the owning dialog; unset once that dialog has closed and the entry waits to be popped. */
  onBack: (() => void) | undefined
  /** The deferred pop scheduled when the owning dialog closed, until it runs. */
  popTimer: ReturnType<typeof setTimeout> | undefined
  /** Whether the entry's own pop has stepped back and that back navigation is still to arrive. */
  popping: boolean
}

/**
 * The guard entries on one history, oldest first, mirroring the guard entries on top of the
 * browser's history. Every back navigation removes one of them: a pop a dialog made itself is just
 * forgotten, and otherwise the topmost entry goes, closing its dialog if still open. A nested
 * dialog's own pop never reads as the back button to the dialogs beneath it.
 */
class GuardStack {
  private readonly entries: GuardEntry[] = []
  private unsubscribe: (() => void) | undefined

  constructor(private readonly history: DialogHistory) {}

  /**
   * Gives a dialog that just opened a guard entry, taking over one a just-closed dialog hasn't
   * popped yet rather than pushing another, so closing one dialog and opening the next in the same
   * tick leaves history as it was instead of adding an entry and stepping back off it.
   *
   * @param previous - the entry the same dialog held before, preferred when it is still unpopped
   * @param onBack - closes the dialog when the back button pops its entry
   * @returns the dialog's entry, to hand back to `release` when the dialog closes
   */
  acquire(previous: GuardEntry | undefined, onBack: () => void): GuardEntry {
    const reused = previous && this.isAwaitingPop(previous)
      ? previous
      : this.entries.findLast((entry) => this.isAwaitingPop(entry))

    const entry = reused ?? { onBack: undefined, popTimer: undefined, popping: false }
    if (reused) {
      clearTimeout(reused.popTimer)
      reused.popTimer = undefined
    } else {
      this.history.push(dialogBackGuardState)
      this.entries.push(entry)
      this.unsubscribe ??= this.history.subscribeToBack(this.handleBack)
    }
    entry.onBack = onBack
    return entry
  }

  /**
   * Pops a closed dialog's entry, unless a back navigation already removed it.
   *
   * @param entry - the entry `acquire` returned
   */
  release(entry: GuardEntry): void {
    entry.onBack = undefined
    if (!this.entries.includes(entry)) return

    // Deferred one tick so a dialog that opens in the same tick — this one remounting under React
    // StrictMode's dev-only double-invoke, or the next dialog in a chain — can take the entry over
    // in `acquire` instead of the pop and its push churning history.
    entry.popTimer = setTimeout(() => {
      entry.popTimer = undefined
      entry.popping = true
      this.history.back()
    }, 0)
  }

  private isAwaitingPop(entry: GuardEntry): boolean {
    return entry.popTimer !== undefined && this.entries.includes(entry)
  }

  private readonly handleBack = (): void => {
    const poppingIndex = this.entries.findLastIndex((entry) => entry.popping)
    const [entry] = this.entries.splice(poppingIndex === -1 ? -1 : poppingIndex, 1)
    if (!entry) return

    clearTimeout(entry.popTimer)
    entry.popTimer = undefined
    if (this.entries.length === 0) {
      this.unsubscribe?.()
      this.unsubscribe = undefined
    }
    if (!entry.popping) entry.onBack?.()
  }
}

const guardStacks = new WeakMap<DialogHistory, GuardStack>()

const guardStackFor = (history: DialogHistory): GuardStack => {
  let stack = guardStacks.get(history)
  if (!stack) {
    stack = new GuardStack(history)
    guardStacks.set(history, stack)
  }
  return stack
}

/**
 * Pushes a history entry while the dialog is open so that pressing the
 * browser's back button closes it instead of navigating away. The entry is
 * popped again as soon as the dialog closes by any other means (backdrop,
 * Escape, an action button, ...), so it never lingers in history. With dialogs
 * nested inside each other, the back button closes only the topmost one.
 *
 * No-ops when `onClose` is undefined — those dialogs already opt out of
 * backdrop/Escape dismissal, so back-button dismissal is skipped too. Uses
 * `window.history` unless a `DialogCtrlProvider` supplies another history.
 *
 * @public
 */
export function useCloseOnBrowserBack(open: boolean, onClose: (() => void) | undefined): void {
  const history = useDialogHistory()
  const onCloseRef = useRef(onClose)
  const entryRef = useRef<GuardEntry | undefined>(undefined)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open || !onCloseRef.current || !history) return

    const stack = guardStackFor(history)
    const entry = stack.acquire(entryRef.current, () => onCloseRef.current?.())
    entryRef.current = entry

    return () => stack.release(entry)
  }, [open, history])
}
