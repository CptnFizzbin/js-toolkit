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
