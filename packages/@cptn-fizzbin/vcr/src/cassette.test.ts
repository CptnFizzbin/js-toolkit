/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

import { Cassette } from "./cassette.ts"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const cassettesDir = path.resolve(__dirname, "__cassettes__")
const recordedCassetteFile = path.join(cassettesDir, "cassette.json")

describe("Cassette", () => {
  it("replays recorded values from __cassettes__ in order", async () => {
    const cassette = await Cassette.load(recordedCassetteFile)

    expect(cassette.getNext("request")).toEqual({
      method: "GET",
      path: "/alpha",
      status: 200,
    })

    expect(cassette.getNext("request")).toEqual({
      method: "GET",
      path: "/beta",
      status: 201,
    })
  })

  it("rewinds playback state for the same cassette instance", async () => {
    const cassette = await Cassette.load(recordedCassetteFile)

    expect(cassette.getNext("request")).toEqual({
      method: "GET",
      path: "/alpha",
      status: 200,
    })

    cassette.rewind()

    expect(cassette.getNext("request")).toEqual({
      method: "GET",
      path: "/alpha",
      status: 200,
    })
  })

  it("records values into a __cassettes__ file when saving", async () => {
    const tempRoot = await mkdtemp(path.join(os.tmpdir(), "cptn-fizzbin-vcr-"))
    const cassetteFile = path.join(tempRoot, "__cassettes__", "recorded.json")

    try {
      await mkdir(path.dirname(cassetteFile), { recursive: true })

      const cassette = await Cassette.load(cassetteFile)
      cassette.setNext("response", {
        body: "created",
        status: 201,
      })
      cassette.setNext("response", {
        body: "updated",
        status: 200,
      })

      await cassette.save()

      expect(JSON.parse(await readFile(cassetteFile, "utf-8"))).toEqual({
        response: [
          { body: "created", status: 201 },
          { body: "updated", status: 200 },
        ],
      })
    } finally {
      await rm(tempRoot, { recursive: true, force: true })
    }
  })

  it("throws when a key has no recorded values", async () => {
    const cassette = await Cassette.load(recordedCassetteFile)

    expect(() => cassette.getNext("missing")).toThrow("No cassette data for key: missing")
  })

  describe("setNext", () => {
    it("does not write to disk", async () => {
      const tempRoot = await mkdtemp(path.join(os.tmpdir(), "cptn-fizzbin-vcr-"))
      const cassetteFile = path.join(tempRoot, "__cassettes__", "no-write.json")

      try {
        const cassette = await Cassette.load(cassetteFile)
        cassette.setNext("key", "value")

        expect(await cassette.exists()).toBe(false)
      } finally {
        await rm(tempRoot, { recursive: true, force: true })
      }
    })

    it("does not modify an existing cassette file on disk", async () => {
      const tempRoot = await mkdtemp(path.join(os.tmpdir(), "cptn-fizzbin-vcr-"))
      const cassetteFile = path.join(tempRoot, "__cassettes__", "existing.json")

      try {
        await mkdir(path.dirname(cassetteFile), { recursive: true })

        const seed = await Cassette.load(cassetteFile)
        seed.setNext("original", "first")
        await seed.save()

        const onDiskBefore = await readFile(cassetteFile, "utf-8")

        const cassette = await Cassette.load(cassetteFile)
        cassette.setNext("original", "second")

        expect(await readFile(cassetteFile, "utf-8")).toBe(onDiskBefore)
      } finally {
        await rm(tempRoot, { recursive: true, force: true })
      }
    })

    it("makes the value available in memory via getNext without saving", async () => {
      const tempRoot = await mkdtemp(path.join(os.tmpdir(), "cptn-fizzbin-vcr-"))
      const cassetteFile = path.join(tempRoot, "__cassettes__", "in-memory.json")

      try {
        const cassette = await Cassette.load(cassetteFile)
        cassette.setNext("item", { value: 1 })
        cassette.setNext("item", { value: 2 })

        cassette.rewind()

        expect(cassette.getNext("item")).toEqual({ value: 1 })
        expect(cassette.getNext("item")).toEqual({ value: 2 })
        expect(await cassette.exists()).toBe(false)
      } finally {
        await rm(tempRoot, { recursive: true, force: true })
      }
    })
  })
})
