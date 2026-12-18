/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { VCR } from "./vcr.ts"
import { VcrModes } from "./vcrMode.ts"

class DummyService {
  public addCalls = 0
  public greetCalls = 0
  public repeatCalls = 0
  public shoutCalls = 0

  public add(left: number, right: number): number {
    this.addCalls += 1
    return left + right
  }

  public greet(name: string): Promise<string> {
    this.greetCalls += 1
    return Promise.resolve(`hello ${name}`)
  }

  public* repeat(value: string): Generator<string, void, unknown> {
    this.repeatCalls += 1
    yield value
    yield `${value}!`
  }

  public async* shout(value: string): AsyncGenerator<string, void, unknown> {
    this.shoutCalls += 1
    yield value.toUpperCase()
    yield `${value.toUpperCase()}!`
  }
}

async function createTempVcr(mode: typeof VcrModes[keyof typeof VcrModes]) {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "cptn-fizzbin-vcr-"))
  const cassettesDir = path.join(tempRoot, "__cassettes__")

  await mkdir(cassettesDir, { recursive: true })

  return {
    cassettesDir,
    tempRoot,
    vcr: new VCR({ cassettesDir, mode }),
  }
}

async function collectAsync<T>(items: AsyncIterable<T>): Promise<T[]> {
  const values: T[] = []

  for await (const value of items) {
    values.push(value)
  }

  return values
}

describe("VCR", () => {
  let service: DummyService
  let cassettesDir: string
  let tempRoot: string
  let vcr: VCR

  beforeEach(async () => {
    service = new DummyService()

    const temp = await createTempVcr(VcrModes.Update)

    cassettesDir = temp.cassettesDir
    tempRoot = temp.tempRoot
    vcr = temp.vcr
  })

  afterEach(async () => {
    await rm(tempRoot, { recursive: true, force: true })
  })

  describe("#wrap", () => {
    it("wraps synchronous calls", async () => {
      const cassettePath = path.join(cassettesDir, "sync.json")
      const updateHandle = await vcr.use("sync.json")

      expect(vcr.wrap("add", () => service.add(2, 3))).toBe(5)
      expect(service.addCalls).toBe(1)
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        add: [5],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("sync.json")
      const playbackService = new DummyService()

      expect(playback.wrap("add", () => playbackService.add(100, 200))).toBe(5)
      expect(playbackService.addCalls).toBe(0)
      await playbackHandle.done()
    })

    it("returns distinct values for repeated calls with the same key", async () => {
      const cassettePath = path.join(cassettesDir, "sync-repeat.json")
      const updateHandle = await vcr.use("sync-repeat.json")

      const first = vcr.wrap("add", () => service.add(1, 1))
      const second = vcr.wrap("add", () => service.add(2, 2))

      expect(first).toBe(2)
      expect(second).toBe(4)
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        add: [2, 4],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("sync-repeat.json")
      const playbackService = new DummyService()

      const firstReplay = playback.wrap("add", () => playbackService.add(100, 100))
      const secondReplay = playback.wrap("add", () => playbackService.add(200, 200))

      expect(firstReplay).toBe(2)
      expect(secondReplay).toBe(4)
      expect(playbackService.addCalls).toBe(0)
      await playbackHandle.done()
    })

    it("records the sanitized value instead of the raw return value", async () => {
      const cassettePath = path.join(cassettesDir, "sync-sanitize.json")
      const updateHandle = await vcr.use("sync-sanitize.json")

      const result = vcr.wrap("token", () => "super-secret-token", {
        sanitizer: (value: string) => value.replace("secret", "REDACTED"),
      })

      expect(result).toBe("super-REDACTED-token")
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        token: ["super-REDACTED-token"],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("sync-sanitize.json")

      expect(playback.wrap("token", () => "unused")).toBe("super-REDACTED-token")
      await playbackHandle.done()
    })
  })

  describe("#wrapAsync", () => {
    it("wraps async calls", async () => {
      const cassettePath = path.join(cassettesDir, "async.json")
      const updateHandle = await vcr.use("async.json")

      await expect(vcr.wrapAsync("greet", () => service.greet("Ada"))).resolves.toBe("hello Ada")
      expect(service.greetCalls).toBe(1)
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        greet: ["hello Ada"],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("async.json")
      const playbackService = new DummyService()

      await expect(playback.wrapAsync("greet", () => playbackService.greet("ignored"))).resolves.toBe("hello Ada")
      expect(playbackService.greetCalls).toBe(0)
      await playbackHandle.done()
    })

    it("returns distinct values for repeated calls with the same key", async () => {
      const cassettePath = path.join(cassettesDir, "async-repeat.json")
      const updateHandle = await vcr.use("async-repeat.json")

      const first = await vcr.wrapAsync("greet", () => service.greet("Ada"))
      const second = await vcr.wrapAsync("greet", () => service.greet("Grace"))

      expect(first).toBe("hello Ada")
      expect(second).toBe("hello Grace")
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        greet: ["hello Ada", "hello Grace"],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("async-repeat.json")
      const playbackService = new DummyService()

      const firstReplay = await playback.wrapAsync("greet", () => playbackService.greet("ignored"))
      const secondReplay = await playback.wrapAsync("greet", () => playbackService.greet("ignored"))

      expect(firstReplay).toBe("hello Ada")
      expect(secondReplay).toBe("hello Grace")
      expect(playbackService.greetCalls).toBe(0)
      await playbackHandle.done()
    })

    it("records the sanitized value instead of the raw resolved value", async () => {
      const cassettePath = path.join(cassettesDir, "async-sanitize.json")
      const updateHandle = await vcr.use("async-sanitize.json")

      const result = await vcr.wrapAsync("greet", () => service.greet("Ada"), {
        sanitizer: (value: string) => value.replace("Ada", "REDACTED"),
      })

      expect(result).toBe("hello REDACTED")
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        greet: ["hello REDACTED"],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("async-sanitize.json")
      const playbackService = new DummyService()

      await expect(playback.wrapAsync("greet", () => playbackService.greet("ignored")))
        .resolves.toBe("hello REDACTED")
      await playbackHandle.done()
    })
  })

  describe("#wrapGenerator", () => {
    it("wraps sync generators", async () => {
      const cassettePath = path.join(cassettesDir, "generator.json")
      const updateHandle = await vcr.use("generator.json")

      expect(Array.from(vcr.wrapGenerator("repeat", () => service.repeat("echo")))).toEqual(["echo", "echo!"])
      expect(service.repeatCalls).toBe(1)
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        repeat: [
          ["echo", "echo!"],
        ],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("generator.json")
      const playbackService = new DummyService()

      expect(Array.from(playback.wrapGenerator("repeat", () => playbackService.repeat("ignored"))))
        .toEqual(["echo", "echo!"])
      expect(playbackService.repeatCalls).toBe(0)
      await playbackHandle.done()
    })

    it("returns distinct sequences for repeated invocations with the same key", async () => {
      const cassettePath = path.join(cassettesDir, "generator-repeat.json")
      const updateHandle = await vcr.use("generator-repeat.json")

      const first = Array.from(vcr.wrapGenerator("repeat", () => service.repeat("a")))
      const second = Array.from(vcr.wrapGenerator("repeat", () => service.repeat("b")))

      expect(first).toEqual(["a", "a!"])
      expect(second).toEqual(["b", "b!"])
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        repeat: [
          ["a", "a!"],
          ["b", "b!"],
        ],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("generator-repeat.json")
      const playbackService = new DummyService()

      const firstReplay = Array.from(playback.wrapGenerator("repeat", () => playbackService.repeat("ignored")))
      const secondReplay = Array.from(playback.wrapGenerator("repeat", () => playbackService.repeat("ignored")))

      expect(firstReplay).toEqual(["a", "a!"])
      expect(secondReplay).toEqual(["b", "b!"])
      expect(playbackService.repeatCalls).toBe(0)
      await playbackHandle.done()
    })

    it("records the sanitized value for each yielded item", async () => {
      const cassettePath = path.join(cassettesDir, "generator-sanitize.json")
      const updateHandle = await vcr.use("generator-sanitize.json")

      const result = Array.from(vcr.wrapGenerator("repeat", () => service.repeat("echo"), {
        sanitizer: (value: string) => value.toUpperCase(),
      }))

      expect(result).toEqual(["ECHO", "ECHO!"])
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        repeat: [
          ["ECHO", "ECHO!"],
        ],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("generator-sanitize.json")
      const playbackService = new DummyService()

      expect(Array.from(playback.wrapGenerator("repeat", () => playbackService.repeat("ignored"))))
        .toEqual(["ECHO", "ECHO!"])
      await playbackHandle.done()
    })
  })

  describe("#wrapAsyncGenerator", () => {
    it("wraps async generators", async () => {
      const cassettePath = path.join(cassettesDir, "async-generator.json")
      const updateHandle = await vcr.use("async-generator.json")

      await expect(collectAsync(vcr.wrapAsyncGenerator("shout", () => service.shout("hey"))))
        .resolves
        .toEqual(["HEY", "HEY!"])
      expect(service.shoutCalls).toBe(1)
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        shout: [
          ["HEY", "HEY!"],
        ],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("async-generator.json")
      const playbackService = new DummyService()

      await expect(collectAsync(playback.wrapAsyncGenerator("shout", () => playbackService.shout("ignored"))))
        .resolves
        .toEqual(["HEY", "HEY!"])
      expect(playbackService.shoutCalls).toBe(0)
      await playbackHandle.done()
    })

    it("returns distinct sequences for repeated invocations with the same key", async () => {
      const cassettePath = path.join(cassettesDir, "async-generator-repeat.json")
      const updateHandle = await vcr.use("async-generator-repeat.json")

      const first = await collectAsync(vcr.wrapAsyncGenerator("shout", () => service.shout("a")))
      expect(first).toEqual(["A", "A!"])

      const second = await collectAsync(vcr.wrapAsyncGenerator("shout", () => service.shout("b")))
      expect(second).toEqual(["B", "B!"])

      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        shout: [
          ["A", "A!"],
          ["B", "B!"],
        ],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("async-generator-repeat.json")
      const playbackService = new DummyService()

      const firstReplay = await collectAsync(
        playback.wrapAsyncGenerator("shout", () => playbackService.shout("ignored")),
      )
      expect(firstReplay).toEqual(["A", "A!"])

      const secondReplay = await collectAsync(
        playback.wrapAsyncGenerator("shout", () => playbackService.shout("ignored")),
      )
      expect(secondReplay).toEqual(["B", "B!"])

      expect(playbackService.shoutCalls).toBe(0)
      await playbackHandle.done()
    })

    it("records the sanitized value for each yielded item", async () => {
      const cassettePath = path.join(cassettesDir, "async-generator-sanitize.json")
      const updateHandle = await vcr.use("async-generator-sanitize.json")

      const result = await collectAsync(vcr.wrapAsyncGenerator("shout", () => service.shout("hey"), {
        sanitizer: (value: string) => value.toLowerCase(),
      }))

      expect(result).toEqual(["hey", "hey!"])
      await updateHandle.done()

      expect(JSON.parse(await readFile(cassettePath, "utf-8"))).toEqual({
        shout: [
          ["hey", "hey!"],
        ],
      })

      const playback = new VCR({ cassettesDir, mode: VcrModes.Playback })
      const playbackHandle = await playback.use("async-generator-sanitize.json")
      const playbackService = new DummyService()

      await expect(collectAsync(playback.wrapAsyncGenerator("shout", () => playbackService.shout("ignored"))))
        .resolves
        .toEqual(["hey", "hey!"])
      await playbackHandle.done()
    })
  })
})
