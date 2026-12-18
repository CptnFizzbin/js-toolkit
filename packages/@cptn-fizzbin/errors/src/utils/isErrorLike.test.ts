/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { isErrorLike } from "./isErrorLike.ts"

describe.concurrent("isErrorLike", () => {
  it("returns true for a native Error", () => {
    expect(isErrorLike(new Error("boom"))).toBe(true)
  })

  it("returns true for a plain object with name and message strings", () => {
    expect(isErrorLike({ name: "TypeError", message: "boom" })).toBe(true)
  })

  it("returns false for null", () => {
    expect(isErrorLike(null)).toBe(false)
  })

  it("returns false for a string", () => {
    expect(isErrorLike("boom")).toBe(false)
  })

  it("returns false for an object missing message", () => {
    expect(isErrorLike({ name: "TypeError" })).toBe(false)
  })

  it("returns false for an object missing name", () => {
    expect(isErrorLike({ message: "boom" })).toBe(false)
  })

  it("returns false when name is not a string", () => {
    expect(isErrorLike({ name: 1, message: "boom" })).toBe(false)
  })
})
