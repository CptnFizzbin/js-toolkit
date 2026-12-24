import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import { loadDocsConfig } from "./config.ts"

describe("loadDocsConfig", () => {
  let dir: string | undefined

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true })
  })

  it("resolves paths against the config file and normalizes the base", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codeco-"))
    await mkdir(resolve(dir, "pages"))
    await writeFile(resolve(dir, "docs.config.yaml"), "content: pages\nbase: project\n")

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.content).toBe(resolve(dir, "pages"))
    expect(config.outDir).toBe(resolve(dir, "build/docs"))
    expect(config.base).toBe("/project/")
  })

  it("rejects unknown keys", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codeco-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "titel: typo\n")

    await expect(loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })).rejects.toThrow("titel")
  })
})
