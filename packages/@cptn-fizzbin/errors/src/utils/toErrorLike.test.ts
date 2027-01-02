import { describe, expect, it } from "vitest"

import { toErrorLike } from "./toErrorLike.ts"

describe.concurrent("toErrorLike", () => {
  it("returns a native Error unchanged", () => {
    const error = new Error("boom")
    expect(toErrorLike(error)).toBe(error)
  })

  it("returns an already error-like object unchanged", () => {
    const errorLike = { name: "TypeError", message: "boom" }
    expect(toErrorLike(errorLike)).toBe(errorLike)
  })

  it("wraps a string as the message", () => {
    expect(toErrorLike("boom")).toEqual({ name: "Error", message: "boom" })
  })

  it("wraps a number using its JSON representation as the message", () => {
    expect(toErrorLike(42)).toEqual({ name: "UnknownError", message: "42" })
  })

  it("wraps undefined without throwing", () => {
    expect(toErrorLike(undefined)).toEqual({ name: "UnknownError", message: "undefined" })
  })

  it("wraps a plain object missing name/message using its JSON representation", () => {
    expect(toErrorLike({ code: "ECONNRESET" })).toEqual({
      name: "UnknownError",
      message: JSON.stringify({ code: "ECONNRESET" }),
    })
  })

  it("wraps an object with a custom toString() using that text", () => {
    expect(toErrorLike({ code: 1, toString: () => "custom text" })).toEqual({
      name: "UnknownError",
      message: "custom text",
    })
  })

  it("replaces cyclical references in the JSON representation", () => {
    const circular: Record<string, unknown> = { code: "ECONNRESET" }
    circular.self = circular
    expect(toErrorLike(circular)).toEqual({
      name: "UnknownError",
      message: "{\"code\":\"ECONNRESET\",\"self\":\"[cyclical reference]\"}",
    })
  })

  it("wraps a value that cannot be JSON-stringified using String()", () => {
    expect(toErrorLike(10n)).toEqual({ name: "UnknownError", message: "10" })
  })
})
