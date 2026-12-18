/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { getErrorMessage } from "./getErrorMessage.ts"

describe.concurrent("getErrorMessage", () => {
  it("returns the message of a native Error", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("boom")
  })

  it("returns the message of an error-like object", () => {
    expect(getErrorMessage({ name: "TypeError", message: "boom" })).toBe("boom")
  })

  it("returns a string thrown value as-is", () => {
    expect(getErrorMessage("boom")).toBe("boom")
  })

  it("returns a stringified message for a non-error value", () => {
    expect(getErrorMessage(42)).toBe("42")
  })
})
