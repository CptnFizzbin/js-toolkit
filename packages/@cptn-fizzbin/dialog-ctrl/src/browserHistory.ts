/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { DialogHistory } from "./dialogHistory.tsx"

// Each pushed entry is stamped with its depth so a pop can be told apart from a forward or
// multi-entry jump, which `DialogHistory.subscribeToBack` must not report.
const positionKey = "dialogHistoryPosition"

const positionOf = (state: unknown): number => {
  if (typeof state === "object" && state !== null && positionKey in state && typeof state[positionKey] === "number") {
    return state[positionKey]
  }
  return 0
}

/**
 * Builds a `DialogHistory` on the browser's own `window.history`, for apps with no router that
 * owns the history.
 *
 * @returns a history adapter; every call yields an independent adapter
 */
export function createBrowserHistory(): DialogHistory {
  const listeners = new Set<() => void>()
  let knownPosition = positionOf(window.history.state)

  const handlePopState = () => {
    const position = positionOf(window.history.state)
    const steppedBackOne = position === knownPosition - 1
    knownPosition = position
    if (steppedBackOne) for (const listener of listeners) listener()
  }

  return {
    push: (state) => {
      knownPosition = positionOf(window.history.state) + 1
      window.history.pushState({ ...state, [positionKey]: knownPosition }, "")
    },
    back: () => window.history.back(),
    subscribeToBack: (listener) => {
      if (listeners.size === 0) window.addEventListener("popstate", handlePopState)
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) window.removeEventListener("popstate", handlePopState)
      }
    },
  }
}
