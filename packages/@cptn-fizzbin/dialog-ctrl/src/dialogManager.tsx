/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { FC, PropsWithChildren } from "react"
import { createContext, useContext, useLayoutEffect, useState, useSyncExternalStore } from "react"

import type { DialogHistory } from "./dialogHistory.tsx"

/** Everything a `DialogCtrlProvider` configures. Every field is optional. @public */
export interface DialogCtrlConfig {
  /**
   * The history dialogs use to close on the browser's back button. Needed only when a router owns
   * the browser history; dialogs default to `window.history`. Keep its identity stable, since
   * every open dialog re-registers when it changes.
   */
  history?: DialogHistory
  /** Called each time a dialog goes from closed to open. */
  onDialogOpened?: () => void
  /** Called each time a dialog goes from open to closed, including one disposed while open. */
  onDialogClosed?: () => void
  /**
   * Called each time the last open dialog closes, so no dialog is open any more. Runs after
   * `onDialogClosed` for that dialog.
   */
  onAllDialogsClosed?: () => void
}

/**
 * A read-only view of the dialogs under one `DialogCtrlProvider`. The object is the same for the
 * provider's whole life, so holding or passing it never causes a rerender; its methods read the
 * current state when called.
 *
 * @public
 */
export interface DialogManagerHandle {
  /** The configured history, if any. */
  readonly history: DialogHistory | undefined
  /** The number of dialogs open right now. */
  getOpenCount: () => number
  /** Whether at least one dialog is open right now. */
  isAnyDialogOpen: () => boolean
  /**
   * Registers `listener` to be called after every change of the open count.
   *
   * @param listener - called with no arguments; read the new count with `getOpenCount`
   * @returns a function that unregisters `listener`
   */
  subscribe: (listener: () => void) => () => void
}

/**
 * Tracks every dialog under one `DialogCtrlProvider`: how many are open, and the configuration
 * they share. Controllers report to it; apps read it through the hooks.
 *
 * @public
 */
export class DialogManager implements DialogManagerHandle {
  private config: DialogCtrlConfig
  private state = { openCount: 0 }
  private readonly listeners = new Set<() => void>()

  constructor(config: DialogCtrlConfig = {}) {
    this.config = config
  }

  /** The configured history, if any. */
  get history(): DialogHistory | undefined {
    return this.config.history
  }

  /** Replaces the configuration; the provider re-applies its props here whenever they change. */
  configure(config: DialogCtrlConfig): void {
    this.config = config
  }

  getOpenCount(): number {
    return this.state.openCount
  }

  isAnyDialogOpen(): boolean {
    return this.state.openCount > 0
  }

  /** Reports that a dialog opened. Called by controllers. */
  reportOpened(): void {
    this.setOpenCount(this.state.openCount + 1)
    this.config.onDialogOpened?.()
  }

  /** Reports that a dialog closed. Called by controllers. */
  reportClosed(): void {
    const wasOpen = this.state.openCount > 0
    this.setOpenCount(Math.max(0, this.state.openCount - 1))
    this.config.onDialogClosed?.()
    if (wasOpen && this.state.openCount === 0) this.config.onAllDialogsClosed?.()
  }

  readonly getSnapshot = (): number => this.state.openCount

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private setOpenCount(openCount: number): void {
    this.state = { openCount }
    for (const listener of this.listeners) listener()
  }
}

const DialogManagerContext = createContext<DialogManager | undefined>(undefined)

// Used by dialogs rendered outside any provider, so they work with no setup.
let fallbackManager: DialogManager | undefined

/**
 * The surrounding provider's full manager, for the library's own hooks.
 *
 * @returns the manager of the surrounding provider, or a shared default outside one
 */
export const useManagerInstance = (): DialogManager => {
  const provided = useContext(DialogManagerContext)
  return provided ?? getFallbackManager()
}

/**
 * The shared manager for dialogs created outside any provider.
 *
 * @returns the default manager
 */
export const getFallbackManager = (): DialogManager => (fallbackManager ??= new DialogManager())

/**
 * Top-level configuration for every dialog below it: back-button history, and callbacks for
 * dialogs opening and closing. Dialogs work without one; render it once near the root to
 * configure them. It renders no dialogs itself.
 *
 * @example
 * ```tsx
 * <DialogCtrlProvider history={routerHistory} onDialogOpened={pauseGestures} onDialogClosed={resumeGestures}>
 *   <App />
 * </DialogCtrlProvider>
 * ```
 *
 * @public
 */
export const DialogCtrlProvider: FC<PropsWithChildren<DialogCtrlConfig>> = ({
  children,
  history,
  onDialogOpened,
  onDialogClosed,
  onAllDialogsClosed,
}) => {
  // Built from the first props so children's mount effects, which run before this component's,
  // already see the configuration; later prop changes are applied in the layout effect below.
  const [manager] = useState(() => new DialogManager({ history, onDialogOpened, onDialogClosed, onAllDialogsClosed }))

  useLayoutEffect(() => {
    manager.configure({ history, onDialogOpened, onDialogClosed, onAllDialogsClosed })
  }, [manager, history, onDialogOpened, onDialogClosed, onAllDialogsClosed])

  return <DialogManagerContext value={manager}>{children}</DialogManagerContext>
}

/**
 * The surrounding provider's manager handle, for reading dialog state without subscribing to it.
 * The handle is stable, so reading it never rerenders the caller; use `useOpenDialogCount` or
 * `useIsAnyDialogOpen` when the caller should rerender as dialogs open and close.
 *
 * @returns the provider's handle, or a shared default outside a provider
 *
 * @example
 * ```tsx
 * const dialogManager = useDialogManager()
 * const handleKeyDown = () => {
 *   if (dialogManager.isAnyDialogOpen()) return
 *   // ...
 * }
 * ```
 *
 * @public
 */
export const useDialogManager = (): DialogManagerHandle => useManagerInstance()

/**
 * Reactive count of the dialogs currently open under the surrounding provider.
 *
 * @returns how many dialogs are open
 *
 * @public
 */
export function useOpenDialogCount(): number {
  const manager = useManagerInstance()
  return useSyncExternalStore(manager.subscribe, manager.getSnapshot)
}

/**
 * Reactive read of whether any dialog is open under the surrounding provider.
 *
 * @returns `true` while at least one dialog is open
 *
 * @public
 */
export const useIsAnyDialogOpen = (): boolean => useOpenDialogCount() > 0
