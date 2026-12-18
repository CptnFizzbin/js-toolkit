/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdtemp, readFile, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { REDACTED } from "#/lib/redacted.ts"
import type { Sanitizer } from "#/lib/sanitizer.ts"
import { sanitizeValue } from "#/lib/sanitizer.ts"
import { VCR } from "#/vcr.ts"
import { VcrModes } from "#/vcrMode.ts"

import { defaultSanitizers } from "./defaultSanitizers.ts"
import { sensitiveKeySanitizer } from "./sensitiveKeySanitizer.ts"

describe("sanitizeValue", () => {
  it("visits every node with its path and continues into returned objects", () => {
    const paths: string[] = []
    const sanitizer: Sanitizer = {
      sanitize: (value, { path: nodePath }) => {
        paths.push(nodePath.join("."))
        return value
      },
    }

    sanitizeValue({ a: [1, { b: 2 }] }, [sanitizer])

    expect(paths).toEqual(["", "a", "a.0", "a.1", "a.1.b"])
  })

  it("supports subValue for embedded data", () => {
    const sanitizer: Sanitizer = {
      sanitize: (value, { path: nodePath, subValue }) => {
        if (nodePath.at(-1) === "body" && typeof value === "string") {
          return JSON.stringify(subValue(JSON.parse(value)))
        }
        return typeof value === "number" ? 0 : value
      },
    }

    expect(sanitizeValue({ body: "{\"n\":5}", n: 7 }, [sanitizer])).toEqual({ body: "{\"n\":0}", n: 0 })
  })

  it("supports custom patterns and redact", () => {
    const sanitizer = sensitiveKeySanitizer.create(
      { patterns: ["pin", /^x_/], redact: (key, value) => `${key}:${value.length}` },
    )

    expect(sanitizeValue({ PIN: "1234", x_id: "ab", token: "t", n: 1 }, [sanitizer]))
      .toEqual({ PIN: "PIN:4", x_id: "x_id:2", token: "t", n: 1 })
  })

  it("redacts non-string sensitive values with the default marker", () => {
    expect(sanitizeValue({ token: 5, password: { a: 1 } }, defaultSanitizers))
      .toEqual({ token: REDACTED, password: REDACTED })
  })

  it("does not mutate the input", () => {
    const input = { password: "x" }
    sanitizeValue(input, defaultSanitizers)
    expect(input.password).toBe("x")
  })
})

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

describe("VCR sanitizers and live data", () => {
  let cassettesDir: string

  beforeEach(async () => {
    cassettesDir = await mkdtemp(path.join(os.tmpdir(), "vcr-sanitizer-"))
  })

  afterEach(async () => {
    await rm(cassettesDir, { recursive: true, force: true })
  })

  const run = async (options: { passthroughDuringUpdate?: boolean; wrapPassthroughDuringUpdate?: boolean }) => {
    const vcr = new VCR({
      cassettesDir,
      mode: VcrModes.Update,
      sanitizers: defaultSanitizers,
      passthroughDuringUpdate: options.passthroughDuringUpdate,
    })
    const handle = await vcr.use("c.json")
    const result = vcr.wrap(
      "k",
      () => ({ password: "p" }),
      { passthroughDuringUpdate: options.wrapPassthroughDuringUpdate },
    )
    await handle.done()
    const recorded = JSON.parse(await readFile(path.join(cassettesDir, "c.json"), "utf-8"))
    return { result, recorded }
  }

  it("returns the sanitized value by default but records sanitized data", async () => {
    const { result, recorded } = await run({})
    expect(result).toEqual({ password: REDACTED })
    expect(recorded).toEqual({ k: [{ password: REDACTED }] })
  })

  it("applies defaultSanitizers when no sanitizers are passed, and none when empty", async () => {
    const record = async (name: string, sanitizers?: Sanitizer[]) => {
      const vcr = new VCR({ cassettesDir, mode: VcrModes.Update, sanitizers })
      const handle = await vcr.use(name)
      vcr.wrap("k", () => ({ password: "p" }))
      await handle.done()
      return JSON.parse(await readFile(path.join(cassettesDir, name), "utf-8"))
    }

    expect(await record("default.json")).toEqual({ k: [{ password: REDACTED }] })
    expect(await record("none.json", [])).toEqual({ k: [{ password: "p" }] })
  })

  it("returns live data in update mode while recording sanitized data", async () => {
    const { result, recorded } = await run({ passthroughDuringUpdate: true })
    expect(result).toEqual({ password: "p" })
    expect(recorded).toEqual({ k: [{ password: REDACTED }] })
  })

  it("lets a per-call option override the VCR option", async () => {
    const { result } = await run({ passthroughDuringUpdate: true, wrapPassthroughDuringUpdate: false })
    expect(result).toEqual({ password: REDACTED })
  })
})
