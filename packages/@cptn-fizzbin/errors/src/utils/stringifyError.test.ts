/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
})
