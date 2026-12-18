/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { afterEach, describe, expect, it, vi } from "vitest"

import { parseData } from "#/loader.ts"

import { envVariables } from "./envVariables.ts"

const run = (value: string, options?: Parameters<typeof envVariables>[0]) =>
  parseData({ data: [{ v: value }], middleware: options ? [envVariables(options)] : [] })
    .then((r) => (r as { v: unknown }).v)

describe("envVariables middleware", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("aliases $VAR, ${VAR} and $!env{VAR} to the same source", async () => {
    // Arrange
    vi.stubEnv("EXAMPLE_VAR", "foobar")

    // Act
    const bare = await run("$EXAMPLE_VAR")
    const braced = await run("${EXAMPLE_VAR}")
    const provider = await run("$!env{EXAMPLE_VAR}")

    // Assert
    expect(bare).toBe("foobar")
    expect(braced).toBe("foobar")
    expect(provider).toBe("foobar")
  })

  it("reads from the supplied processEnv", async () => {
    // Arrange
    const options = { processEnv: { X: "custom" } }

    // Act
    const result = await run("$X", options)

    // Assert
    expect(result).toBe("custom")
  })

  it("throws for a missing variable by default", async () => {
    // Arrange
    const value = "$MISSING_VAR"

    // Act
    const act = run(value)

    // Assert
    await expect(act).rejects.toThrow(/Cannot resolve config value at "v"/)
  })

  it("resolves a missing variable to '' when throwWhenUndefined is false", async () => {
    // Arrange
    const options = { throwWhenUndefined: false }

    // Act
    const result = await run("a${MISSING_VAR}b", options)

    // Assert
    expect(result).toBe("ab")
  })

  it("uses the inline default for missing and empty variables", async () => {
    // Arrange
    vi.stubEnv("EMPTY_VAR", "")

    // Act
    const missing = await run("${MISSING_VAR:-d}")
    const empty = await run("${EMPTY_VAR:-d}")
    const emptyKept = await run("${EMPTY_VAR:!d}")

    // Assert
    expect(missing).toBe("d")
    expect(empty).toBe("d")
    expect(emptyKept).toBe("")
  })

  it("replaces several variables in a single string", async () => {
    // Arrange
    vi.stubEnv("PROTO", "https")
    vi.stubEnv("HOST", "example.com")
    vi.stubEnv("PORT", "443")

    // Act
    const result = await run("$PROTO://$HOST:${PORT}")

    // Assert
    expect(result).toBe("https://example.com:443")
  })
})
