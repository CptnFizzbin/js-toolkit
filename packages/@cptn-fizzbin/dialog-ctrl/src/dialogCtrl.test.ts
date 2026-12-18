/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { DialogAlreadyOpenError } from "./dialogAlreadyOpenError.ts"
import { DialogCtrl } from "./dialogCtrl.ts"
import { DialogManager } from "./dialogManager.tsx"

describe.concurrent("DialogCtrl", () => {
  it("result() resolves with the value passed to close()", async () => {
    const ctrl = new DialogCtrl<string>()

    ctrl.close("hello")

    await expect(ctrl.result()).resolves.toBe("hello")
  })

  it("result() resolves with undefined when close() is called with no arguments", async () => {
    const ctrl = new DialogCtrl<string>()

    ctrl.close()

    await expect(ctrl.result()).resolves.toBeUndefined()
  })

  it("sets store.open to true on open() and false on close()", () => {
    const ctrl = new DialogCtrl<number>()

    ctrl.open()
    expect(ctrl.store.getState().open).toBe(true)

    ctrl.close(42)
    expect(ctrl.store.getState().open).toBe(false)
  })

  it("notifies store subscribers when the open state changes, but not on a redundant close()", () => {
    // Arrange
    const ctrl = new DialogCtrl<void>()
    const notifiedOpenStates: boolean[] = []
    ctrl.store.subscribe(() => notifiedOpenStates.push(ctrl.store.getState().open))

    // Act
    ctrl.open()
    ctrl.close()
    ctrl.close()

    // Assert
    expect(notifiedOpenStates).toEqual([true, false])
  })

  it("result() resolves only once even if close() is called multiple times", async () => {
    const ctrl = new DialogCtrl<string>()

    ctrl.close("first")
    ctrl.close("second")

    await expect(ctrl.result()).resolves.toBe("first")
  })

  it("result() resolves with the value stored by save() when close() is called without a value", async () => {
    const ctrl = new DialogCtrl<string>()

    ctrl.save("saved")
    ctrl.close()

    await expect(ctrl.result()).resolves.toBe("saved")
  })

  it("save() followed by close(value) uses the explicit close value", async () => {
    const ctrl = new DialogCtrl<string>()

    ctrl.save("from-save")
    ctrl.close("from-close")

    await expect(ctrl.result()).resolves.toBe("from-close")
  })

  it("calling close() after close() is already called is a safe no-op", async () => {
    const ctrl = new DialogCtrl<string>()
    ctrl.save("first")
    ctrl.close()

    ctrl.close()

    await expect(ctrl.result()).resolves.toBe("first")
    expect(ctrl.store.getState().open).toBe(false)
  })
})

describe("DialogCtrl reporting to a DialogManager", () => {
  const trackedManager = () => {
    const events: string[] = []
    const manager = new DialogManager({
      onDialogOpened: () => events.push("opened"),
      onDialogClosed: () => events.push("closed"),
    })
    return { manager, events }
  }

  it("counts a dialog as open from open() until close(), calling the configured callbacks", () => {
    // Arrange
    const { manager, events } = trackedManager()
    const ctrl = new DialogCtrl<void>(manager)

    // Act
    ctrl.open()
    const countWhileOpen = manager.getOpenCount()
    ctrl.close()

    // Assert
    expect(countWhileOpen).toBe(1)
    expect(manager.getOpenCount()).toBe(0)
    expect(events).toEqual(["opened", "closed"])
  })

  it("counts several open dialogs separately", () => {
    // Arrange
    const { manager } = trackedManager()
    const first = new DialogCtrl<void>(manager)
    const second = new DialogCtrl<void>(manager)

    // Act
    first.open()
    second.open()
    first.close()

    // Assert
    expect(manager.getOpenCount()).toBe(1)
  })

  it("does not report again when close() repeats, or when a second open() is ignored", () => {
    // Arrange
    const { manager, events } = trackedManager()
    const ctrl = new DialogCtrl<void>(manager)

    // Act
    ctrl.open()
    expect(() => ctrl.open()).toThrow(DialogAlreadyOpenError)
    ctrl.close()
    ctrl.close()

    // Assert
    expect(events).toEqual(["opened", "closed"])
  })

  it("dispose() stops counting a dialog left open", () => {
    // Arrange
    const { manager, events } = trackedManager()
    const ctrl = new DialogCtrl<void>(manager)
    ctrl.open()

    // Act
    ctrl.dispose()

    // Assert
    expect(manager.getOpenCount()).toBe(0)
    expect(events).toEqual(["opened", "closed"])
  })

  it("dispose() reports nothing for a dialog that is already closed", () => {
    // Arrange
    const { manager, events } = trackedManager()
    const ctrl = new DialogCtrl<void>(manager)
    ctrl.open()
    ctrl.close()

    // Act
    ctrl.dispose()

    // Assert
    expect(events).toEqual(["opened", "closed"])
  })
})

describe.concurrent("DialogCtrl opened twice", () => {
  it("throws DialogAlreadyOpenError on the second open()", () => {
    // Arrange
    const ctrl = new DialogCtrl<string>()
    ctrl.open()

    // Act
    const openAgain = () => ctrl.open()

    // Assert
    expect(openAgain).toThrow(DialogAlreadyOpenError)
  })

  it("ignores the second open(): the first promise stays pending and resolves with the close value", async () => {
    // Arrange
    const ctrl = new DialogCtrl<string>()
    const first = ctrl.open()
    let settled = false
    void first.then(() => {
      settled = true
    })

    // Act
    expect(() => ctrl.open()).toThrow()
    await Promise.resolve()
    const settledAfterSecondOpen = settled
    ctrl.close("answer")

    // Assert
    expect(settledAfterSecondOpen).toBe(false)
    await expect(first).resolves.toBe("answer")
    await expect(ctrl.result()).resolves.toBe("answer")
  })

  it("keeps a value saved for the open dialog when the second open() is ignored", async () => {
    // Arrange
    const ctrl = new DialogCtrl<string>()
    const first = ctrl.open()
    ctrl.save("kept")

    // Act
    expect(() => ctrl.open()).toThrow()
    ctrl.close()

    // Assert
    await expect(first).resolves.toBe("kept")
  })

  it("leaves the dialog open, with no change notification, when the second open() is ignored", () => {
    // Arrange
    const ctrl = new DialogCtrl<void>()
    ctrl.open()
    let notifications = 0
    ctrl.store.subscribe(() => notifications++)

    // Act
    expect(() => ctrl.open()).toThrow()

    // Assert
    expect(ctrl.store.getState().open).toBe(true)
    expect(notifications).toBe(0)
  })

  it("counts the dialog once, and releases it with a single close()", () => {
    // Arrange
    const manager = new DialogManager()
    const ctrl = new DialogCtrl<void>(manager)
    ctrl.open()

    // Act
    expect(() => ctrl.open()).toThrow()
    const countWhileOpen = manager.getOpenCount()
    ctrl.close()

    // Assert
    expect(countWhileOpen).toBe(1)
    expect(manager.getOpenCount()).toBe(0)
  })

  it("can be opened again after closing, with a fresh result each time", async () => {
    // Arrange
    const ctrl = new DialogCtrl<string>()
    const firstRound = ctrl.open()
    ctrl.close("one")

    // Act
    const secondRound = ctrl.open()
    ctrl.close("two")

    // Assert
    await expect(firstRound).resolves.toBe("one")
    await expect(secondRound).resolves.toBe("two")
  })
})
