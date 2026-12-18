/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { REDACTED } from "#/lib/redacted.ts"
import { sanitizeValue } from "#/lib/sanitizer.ts"

import { defaultSanitizers } from "./defaultSanitizers.ts"

describe("defaultSanitizers", () => {
  it("redacts common secret keys at any depth, including embedded JSON", () => {
    const result = sanitizeValue({
      user: "ada",
      password: "hunter2",
      nested: [{ apiKey: "k", accessToken: "t", keep: 1 }],
      body: JSON.stringify({ client_secret: "s", ok: true }),
      header: "Bearer abc.def",
      emptyToken: null,
    }, defaultSanitizers)

    expect(result).toEqual({
      user: "ada",
      password: REDACTED,
      nested: [{ apiKey: REDACTED, accessToken: REDACTED, keep: 1 }],
      body: JSON.stringify({ client_secret: REDACTED, ok: true }),
      header: `Bearer ${REDACTED}`,
      emptyToken: null,
    })
  })
})
