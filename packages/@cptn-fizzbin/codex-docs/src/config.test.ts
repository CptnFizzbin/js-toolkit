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
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await mkdir(resolve(dir, "pages"))
    await writeFile(resolve(dir, "docs.config.yaml"), "paths:\n  /: ./pages/\nbase: project\n")

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.content).toBe(resolve(dir, "pages"))
    expect(config.outDir).toBe(resolve(dir, "build/docs"))
    expect(config.base).toBe("/project/")
  })

  it("expands path prefixes in nav and api models", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), [
      "paths:",
      "  ~package/: ./packages/@scope/",
      "nav:",
      "  - /index.md",
      "  - label: Utilities",
      "    items:",
      "      - page: ~package/json/README.md",
      "      - directory: ~package/",
      "  - guides",
      "api:",
      "  models: [\"~package/*/package.api.json\"]",
    ].join("\n"))

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.content).toBe(resolve(dir, "docs"))
    expect(config.paths["~package/"]).toBe(resolve(dir, "packages/@scope"))
    expect(config.nav).toEqual([
      "index.md",
      {
        label: "Utilities",
        items: [{ page: "../packages/@scope/json/README.md" }, { directory: "../packages/@scope" }],
      },
      "guides",
    ])
    expect(config.api?.models).toEqual(["packages/@scope/*/package.api.json"])
  })

  it("reads the server and footer settings", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "server:\n  port: 3010\nfooter:\n  license: MPL-2.0\n")

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.server).toEqual({ port: 3010, host: "localhost" })
    expect(config.footer).toEqual({ license: "MPL-2.0" })
  })

  it("rejects a path prefix without a trailing slash", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "paths:\n  ~package: ./packages\n")

    await expect(loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })).rejects.toThrow("Invalid config")
  })

  it("rejects unknown keys", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "titel: typo\n")

    await expect(loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })).rejects.toThrow("titel")
  })
})
