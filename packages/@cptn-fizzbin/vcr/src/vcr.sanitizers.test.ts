/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdtemp, readFile, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { REDACTED } from "./lib/redacted.ts"
import type { Sanitizer } from "./lib/sanitizer.ts"
import { defaultSanitizers } from "./sanitizers/defaultSanitizers.ts"
import { VCR } from "./vcr.ts"
import { VcrModes } from "./vcrMode.ts"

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
