/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { CassetteInUseError } from "./cassetteInUseError.ts"
import { EndOfTapeError } from "./endOfTapeError.ts"
import { NoCassetteLoadedError } from "./noCassetteLoadedError.ts"
import { NoTrackError } from "./noTrackError.ts"
import { VcrError, isVcrError } from "./vcrError.ts"

describe("isVcrError", () => {
  it("returns true for a VcrError instance", () => {
    expect(isVcrError(new VcrError("oops"))).toBe(true)
  })

  it("returns true for CassetteInUseError", () => {
    expect(isVcrError(new CassetteInUseError())).toBe(true)
  })

  it("returns true for EndOfTapeError", () => {
    expect(isVcrError(new EndOfTapeError("key"))).toBe(true)
  })

  it("returns true for NoCassetteLoadedError", () => {
    expect(isVcrError(new NoCassetteLoadedError())).toBe(true)
  })

  it("returns true for NoTrackError", () => {
    expect(isVcrError(new NoTrackError("key"))).toBe(true)
  })

  it("returns false for a plain Error", () => {
    expect(isVcrError(new Error("oops"))).toBe(false)
  })

  it("returns false for a string", () => {
    expect(isVcrError("oops")).toBe(false)
  })

  it("returns false for null", () => {
    expect(isVcrError(null)).toBe(false)
  })

  it("returns false for undefined", () => {
    expect(isVcrError(undefined)).toBe(false)
  })

  it("returns false for a plain object", () => {
    expect(isVcrError({ message: "oops" })).toBe(false)
  })
})
