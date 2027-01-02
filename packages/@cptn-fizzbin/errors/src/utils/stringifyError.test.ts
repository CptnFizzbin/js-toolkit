import { describe, expect, it } from "vitest"

import { stringifyError } from "./stringifyError.ts"

describe.concurrent("stringifyError", () => {
  it("uses the stack when present", () => {
    const error = { name: "Error", message: "boom", stack: "Error: boom\n    at file.ts:1:1" }
    expect(stringifyError(error)).toBe("Error: boom\n    at file.ts:1:1")
  })

  it("falls back to name and message when stack is absent", () => {
    expect(stringifyError({ name: "TypeError", message: "boom" })).toBe("TypeError: boom")
  })

  it("appends an error-like cause on its own line", () => {
    const error = {
      name: "Error",
      message: "outer",
      cause: { name: "Error", message: "inner" },
    }
    expect(stringifyError(error)).toBe("Error: outer\nCaused by: Error: inner")
  })

  it("appends a non-error-like cause using String()", () => {
    const error = { name: "Error", message: "outer", cause: "raw reason" }
    expect(stringifyError(error)).toBe("Error: outer\nCaused by: raw reason")
  })

  it("follows a chain of nested causes", () => {
    const error = {
      name: "Error",
      message: "outer",
      cause: { name: "Error", message: "middle", cause: { name: "Error", message: "inner" } },
    }
    expect(stringifyError(error)).toBe("Error: outer\nCaused by: Error: middle\nCaused by: Error: inner")
  })

  it("omits the cause line when cause is undefined", () => {
    expect(stringifyError({ name: "Error", message: "boom" })).toBe("Error: boom")
  })

  describe("options", () => {
    const error = {
      name: "Error",
      message: "outer",
      stack: "Error: outer\n    at outer.ts:1:1",
      cause: { name: "TypeError", message: "inner", stack: "TypeError: inner\n    at inner.ts:1:1" },
    }
    const full = "Error: outer\n    at outer.ts:1:1\nCaused by: TypeError: inner\n    at inner.ts:1:1"

    it("includes stacks and causes by default", () => {
      expect(stringifyError(error)).toBe(full)
      expect(stringifyError(error, {})).toBe(full)
      expect(stringifyError(error, { includeStack: true, includeCauses: true })).toBe(full)
    })

    it("omits stacks throughout the cause chain when includeStack is false", () => {
      expect(stringifyError(error, { includeStack: false })).toBe("Error: outer\nCaused by: TypeError: inner")
    })

    it("omits the cause chain when includeCauses is false", () => {
      expect(stringifyError(error, { includeCauses: false })).toBe("Error: outer\n    at outer.ts:1:1")
    })

    it("omits non-error-like causes when includeCauses is false", () => {
      const rawCause = { name: "Error", message: "outer", cause: "raw reason" }
      expect(stringifyError(rawCause, { includeCauses: false })).toBe("Error: outer")
    })

    it("renders only name and message when both are false", () => {
      expect(stringifyError(error, { includeStack: false, includeCauses: false })).toBe("Error: outer")
    })
  })
})
