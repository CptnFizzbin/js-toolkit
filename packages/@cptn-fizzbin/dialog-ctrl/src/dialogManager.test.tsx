/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { act, render, renderHook, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"

import { DialogCtrlProvider, useDialogManager, useIsAnyDialogOpen, useOpenDialogCount } from "./dialogManager.tsx"
import { useDialog } from "./useDialog.tsx"
import { useDialogCtrl } from "./useDialogCtrl.ts"

describe("DialogCtrlProvider", () => {
  it("counts the dialogs opened by controllers below it", () => {
    // Arrange
    const { result } = renderHook(
      () => ({ ctrl: useDialogCtrl<void>(), count: useOpenDialogCount(), anyOpen: useIsAnyDialogOpen() }),
      { wrapper: ({ children }) => <DialogCtrlProvider>{children}</DialogCtrlProvider> },
    )

    // Act
    act(() => {
      result.current.ctrl.open()
    })

    // Assert
    expect(result.current.count).toBe(1)
    expect(result.current.anyOpen).toBe(true)

    // Act
    act(() => {
      result.current.ctrl.close()
    })

    // Assert
    expect(result.current.count).toBe(0)
    expect(result.current.anyOpen).toBe(false)
  })

  it("calls the configured callbacks as dialogs open and close", () => {
    // Arrange
    const onDialogOpened = vi.fn()
    const onDialogClosed = vi.fn()
    const { result } = renderHook(() => useDialogCtrl<void>(), {
      wrapper: ({ children }) => (
        <DialogCtrlProvider onDialogOpened={onDialogOpened} onDialogClosed={onDialogClosed}>{children}</DialogCtrlProvider>
      ),
    })

    // Act
    act(() => {
      result.current.open()
      result.current.close()
    })

    // Assert
    expect(onDialogOpened).toHaveBeenCalledOnce()
    expect(onDialogClosed).toHaveBeenCalledOnce()
  })

  it("calls onAllDialogsClosed only when the last open dialog closes", () => {
    // Arrange
    const events: string[] = []
    const { result } = renderHook(
      () => ({ first: useDialogCtrl<void>(), second: useDialogCtrl<void>() }),
      {
        wrapper: ({ children }) => (
          <DialogCtrlProvider
            onDialogClosed={() => events.push("closed")}
            onAllDialogsClosed={() => events.push("all closed")}
          >
            {children}
          </DialogCtrlProvider>
        ),
      },
    )
    act(() => {
      result.current.first.open()
      result.current.second.open()
    })

    // Act
    act(() => result.current.first.close())
    const eventsAfterFirstClose = [...events]
    act(() => result.current.second.close())

    // Assert
    expect(eventsAfterFirstClose).toEqual(["closed"])
    expect(events).toEqual(["closed", "closed", "all closed"])
  })

  it("calls onAllDialogsClosed when the owner unmounts with a dialog still open", () => {
    // Arrange
    const onAllDialogsClosed = vi.fn()
    const { result, unmount } = renderHook(() => useDialogCtrl<void>(), {
      wrapper: ({ children }) => <DialogCtrlProvider onAllDialogsClosed={onAllDialogsClosed}>{children}</DialogCtrlProvider>,
    })
    act(() => {
      result.current.open()
    })

    // Act
    unmount()

    // Assert
    expect(onAllDialogsClosed).toHaveBeenCalledOnce()
  })

  it("keeps separate providers' counts apart", () => {
    // Arrange
    const first = renderHook(() => ({ ctrl: useDialogCtrl<void>(), count: useOpenDialogCount() }), {
      wrapper: ({ children }) => <DialogCtrlProvider>{children}</DialogCtrlProvider>,
    })
    const second = renderHook(() => useOpenDialogCount(), {
      wrapper: ({ children }) => <DialogCtrlProvider>{children}</DialogCtrlProvider>,
    })

    // Act
    act(() => {
      first.result.current.ctrl.open()
    })

    // Assert
    expect(first.result.current.count).toBe(1)
    expect(second.result.current).toBe(0)
  })
})

describe("useDialogManager", () => {
  const wrapper = ({ children }: { children: ReactNode }) => <DialogCtrlProvider>{children}</DialogCtrlProvider>

  it("returns the same object across renders and as dialogs open and close", () => {
    // Arrange
    const { result, rerender } = renderHook(() => ({ root: useDialogManager(), ctrl: useDialogCtrl<void>() }), { wrapper })
    const initialRoot = result.current.root

    // Act
    act(() => {
      result.current.ctrl.open()
    })
    rerender()
    act(() => {
      result.current.ctrl.close()
    })

    // Assert
    expect(result.current.root).toBe(initialRoot)
  })

  it("does not rerender its caller when dialogs open and close, yet reads the live count", async () => {
    // Arrange
    let rootRenders = 0
    let liveCount = -1
    function RootReader() {
      rootRenders++
      const dialogManager = useDialogManager()
      liveCount = dialogManager.getOpenCount()
      return <button onClick={() => (liveCount = dialogManager.getOpenCount())}>read</button>
    }
    function Opener() {
      const ctrl = useDialogCtrl<void>()
      return <button onClick={() => void ctrl.open()}>open</button>
    }
    render(<DialogCtrlProvider><RootReader /><Opener /></DialogCtrlProvider>)
    const rendersBefore = rootRenders

    // Act
    await act(() => screen.getByRole("button", { name: "open" }).click())
    await act(() => screen.getByRole("button", { name: "read" }).click())

    // Assert
    expect(rootRenders).toBe(rendersBefore)
    expect(liveCount).toBe(1)
  })

  it("reads the current count and any-open state when called", () => {
    // Arrange
    const { result } = renderHook(() => ({ root: useDialogManager(), ctrl: useDialogCtrl<void>() }), { wrapper })

    // Act
    const before = [result.current.root.getOpenCount(), result.current.root.isAnyDialogOpen()]
    act(() => {
      result.current.ctrl.open()
    })
    const whileOpen = [result.current.root.getOpenCount(), result.current.root.isAnyDialogOpen()]

    // Assert
    expect(before).toEqual([0, false])
    expect(whileOpen).toEqual([1, true])
  })

  it("notifies subscribers when the count changes, and exposes the configured history", () => {
    // Arrange
    const history = { push: vi.fn(), back: vi.fn(), subscribeToBack: vi.fn(() => () => {}) }
    const { result } = renderHook(() => ({ root: useDialogManager(), ctrl: useDialogCtrl<void>() }), {
      wrapper: ({ children }) => <DialogCtrlProvider history={history}>{children}</DialogCtrlProvider>,
    })
    const listener = vi.fn()
    const unsubscribe = result.current.root.subscribe(listener)

    // Act
    act(() => {
      result.current.ctrl.open()
      result.current.ctrl.close()
    })
    unsubscribe()

    // Assert
    expect(listener).toHaveBeenCalledTimes(2)
    expect(result.current.root.history).toBe(history)
  })
})

describe("useDialog outlet", () => {
  function Opener() {
    const dialog = useDialog<void>(() => <span>content</span>)
    return (
      <>
        <button onClick={() => dialog.open()}>open</button>
        {dialog.outlet}
      </>
    )
  }

  function OpenCount() {
    return <output>{useOpenDialogCount()}</output>
  }

  const renderApp = (showOpener: boolean) => (
    <DialogCtrlProvider>
      <OpenCount />
      {showOpener && <Opener />}
    </DialogCtrlProvider>
  )

  it("stops counting an open dialog when the component that rendered the outlet unmounts", async () => {
    // Arrange
    const { rerender } = render(renderApp(true))
    await act(() => {
      screen.getByRole("button", { name: "open" }).click()
    })
    expect(screen.getByRole("status").textContent).toBe("1")

    // Act
    rerender(renderApp(false))

    // Assert
    expect(screen.getByRole("status").textContent).toBe("0")
  })
})
