/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { toError } from "./toError.ts"

describe.concurrent("toError", () => {
  it("returns a native Error unchanged", () => {
    const error = new Error("boom")
    expect(toError(error)).toBe(error)
  })

  it("returns a subclass of Error unchanged", () => {
    const error = new TypeError("boom")
    expect(toError(error)).toBe(error)
  })

  it("wraps a string in a new Error", () => {
    const error = toError("boom")
    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe("boom")
  })

  it("preserves the name from an error-like object", () => {
    const error = toError({ name: "CustomError", message: "boom" })
    expect(error.name).toBe("CustomError")
    expect(error.message).toBe("boom")
  })

  it("preserves the cause from an error-like object", () => {
    const cause = new Error("root cause")
    const error = toError({ name: "Error", message: "boom", cause })
    expect(error.cause).toBe(cause)
  })
})
