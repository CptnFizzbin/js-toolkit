/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { isError } from "./isError.ts"

describe.concurrent("isError", () => {
  it("returns true for a native Error", () => {
    expect(isError(new Error("boom"))).toBe(true)
  })

  it("returns true for a subclass of Error", () => {
    expect(isError(new TypeError("boom"))).toBe(true)
  })

  it("returns false for an error-shaped plain object", () => {
    expect(isError({ name: "Error", message: "boom" })).toBe(false)
  })

  it("returns false for undefined", () => {
    expect(isError(undefined)).toBe(false)
  })
})
