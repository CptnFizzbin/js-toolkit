/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { TaskerNothingToClaimError } from "./nothingToClaimError.ts"

describe("TaskerNothingToClaimError", () => {
  it("is an instance of Error", () => {
    // Arrange
    const error = new TaskerNothingToClaimError()
    // Assert
    expect(error).toBeInstanceOf(Error)
  })
  it("sets the name to TaskerNothingToClaimError", () => {
    // Arrange
    const error = new TaskerNothingToClaimError()
    // Assert
    expect(error.name).toBe("TaskerNothingToClaimError")
  })
  it("carries the provided message and cause", () => {
    // Arrange
    const cause = new Error("root cause")
    // Act
    const error = new TaskerNothingToClaimError("nothing to claim", { cause })
    // Assert
    expect(error.message).toBe("nothing to claim")
    expect(error.cause).toBe(cause)
  })
})
