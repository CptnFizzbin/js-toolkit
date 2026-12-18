/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { REDACTED } from "#/lib/redacted.ts"
import { sanitizeValue } from "#/lib/sanitizer.ts"

import { embeddedJsonSanitizer } from "./embeddedJsonSanitizer.ts"
import { sensitiveKeySanitizer } from "./sensitiveKeySanitizer.ts"

describe("embeddedJsonSanitizer", () => {
  const sanitizers = [embeddedJsonSanitizer.create(), sensitiveKeySanitizer.create()]

  it("sanitizes JSON objects embedded in strings", () => {
    const body = JSON.stringify({ password: "p", ok: true })

    expect(sanitizeValue({ body }, sanitizers))
      .toEqual({ body: JSON.stringify({ password: REDACTED, ok: true }) })
  })

  it("sanitizes JSON arrays embedded in strings, tolerating surrounding whitespace", () => {
    const body = `  ${JSON.stringify([{ token: "t" }, { n: 1 }])}\n`

    expect(sanitizeValue(body, sanitizers))
      .toBe(JSON.stringify([{ token: REDACTED }, { n: 1 }]))
  })

  it("sanitizes nested embedded JSON", () => {
    const inner = JSON.stringify({ secret: "s" })
    const outer = JSON.stringify({ inner })

    expect(sanitizeValue(outer, sanitizers))
      .toBe(JSON.stringify({ inner: JSON.stringify({ secret: REDACTED }) }))
  })

  it("leaves non-JSON strings, invalid JSON and JSON scalars unchanged", () => {
    const values = ["plain text", "{not json", "[1,", "\"password\"", "123", "true"]

    expect(sanitizeValue(values, sanitizers)).toEqual(values)
  })

  it("leaves non-string values unchanged", () => {
    expect(sanitizeValue({ n: 1, b: false, z: null }, [embeddedJsonSanitizer.create()]))
      .toEqual({ n: 1, b: false, z: null })
  })
})
