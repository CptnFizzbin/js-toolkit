/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it, vi } from "vitest"

import { createBrowserHistory } from "./browserHistory.ts"

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

describe("createBrowserHistory", () => {
  it("pushes the given state as a new window.history entry", () => {
    // Arrange
    const history = createBrowserHistory()
    const lengthBefore = window.history.length

    // Act
    history.push({ marker: true })

    // Assert
    expect(window.history.length).toBe(lengthBefore + 1)
    expect(window.history.state).toMatchObject({ marker: true })
  })

  it("notifies listeners when history steps back off an entry it pushed", async () => {
    // Arrange
    const history = createBrowserHistory()
    const listener = vi.fn()
    const unsubscribe = history.subscribeToBack(listener)
    history.push({ marker: true })

    // Act
    history.back()
    await settle()
    unsubscribe()

    // Assert
    expect(listener).toHaveBeenCalledOnce()
  })

  it("stops notifying a listener once it unsubscribes", async () => {
    // Arrange
    const history = createBrowserHistory()
    const listener = vi.fn()
    history.subscribeToBack(listener)()
    history.push({ marker: true })

    // Act
    history.back()
    await settle()

    // Assert
    expect(listener).not.toHaveBeenCalled()
  })
})
