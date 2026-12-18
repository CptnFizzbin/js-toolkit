import { describe, expect, it } from "vitest"

import { REDACTED } from "#/lib/redacted.ts"
import { sanitizeValue } from "#/lib/sanitizer.ts"

import { sensitiveKeySanitizer } from "./sensitiveKeySanitizer.ts"

describe("sensitiveKeySanitizer", () => {
  it("supports custom patterns and redact", () => {
    const sanitizer = sensitiveKeySanitizer.create(
      { patterns: ["pin", /^x_/], redact: (key, value) => `${key}:${value.length}` },
    )

    expect(sanitizeValue({ PIN: "1234", x_id: "ab", token: "t", n: 1 }, [sanitizer]))
      .toEqual({ PIN: "PIN:4", x_id: "x_id:2", token: "t", n: 1 })
  })

  it("redacts non-string sensitive values with the default marker", () => {
    expect(sanitizeValue({ token: 5, password: { a: 1 } }, [sensitiveKeySanitizer.create()]))
      .toEqual({ token: REDACTED, password: REDACTED })
  })
})
